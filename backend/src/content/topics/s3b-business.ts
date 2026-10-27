import { calculateMathTask, taxBandsText, type MathTask, type S3BTask } from '@somapath/shared';
import type { Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, he, open, task } from '../s2-kit.ts';
import type { SkillNote, TopicNote } from '../topic-notes.ts';
import type { Build, ExtendedItem, GuidedItem, IntegrationItem, QuestionBody, TopicBuilder } from '../types.ts';

/**
 * Senior 3 outcomes BUS3-A (multipliers for percentage change), BUS3-C (depreciation and appreciation),
 * BUS3-E (hire purchase), BUS3-G (income tax from stated bands) and RATIO-B (direct and inverse proportion).
 * Extended items follow the Ugandan paper pattern: one setting, the need stated last, and a final part
 * that asks for a decision supported by calculation. Numbers are chosen so every chain ends on whole values
 * and every decision has a clear margin.
 */

type PercentChange = Extract<S3BTask, { skill: 'percent-change' }>;
type Depreciation = Extract<S3BTask, { skill: 'depreciation' }>;
type HirePurchase = Extract<S3BTask, { skill: 'hire-purchase' }>;
type IncomeTax = Extract<S3BTask, { skill: 'income-tax' }>;
type Proportion = Extract<S3BTask, { skill: 'proportion' }>;
type Change = PercentChange['changes'][number];

const outcome = (build: Build) => /-T\d-(.+)$/.exec(build.objectiveId)?.[1] ?? '';
const money = (value: number) => `${fmt(value)} shillings`;
const num = (value: MathTask) => Number(answerOf(value));
const his = (person: Character) => person.his.charAt(0).toUpperCase() + person.his.slice(1);
const years = (n: number) => `${n} year${n === 1 ? '' : 's'}`;
/** Numbers a part depends on, as printed in the situation. */
const factsOf = (values: readonly number[]) => [...new Set(values.filter((value) => value > 1))];
/** Retries a random construction until its checks pass. */
function retry<T>(make: () => T | null, what: string): T {
  for (let attempt = 0; attempt < 200; attempt++) {
    try { const value = make(); if (value !== null) return value; } catch { /* draw again */ }
  }
  throw new Error(`Could not prepare ${what}.`);
}
const ok = (value: MathTask) => calculateMathTask(value).ok;

/* ---------- BUS3-A: multipliers for percentage change ---------- */

const up = (percent: number): Change => ({ percent, direction: 'increase' });
const down = (percent: number): Change => ({ percent, direction: 'decrease' });
const pc = (amount: number, unit: PercentChange['unit'], changes: Change[], ask: PercentChange['ask']): PercentChange => ({ skill: 'percent-change', amount, unit, changes, ask });
const mult = (changes: Change[]) => answerOf(pc(0, 'shillings', changes, 'multiplier'));
const MULTIPLIER_HINT = 'A multiplier is the single number you multiply by to make a percentage change. For an increase of r%, the multiplier is 1 + r/100. For a decrease of r%, it is 1 − r/100.';
const CHAIN_HINT = 'For one change after another, multiply the multipliers together.';

interface PercentFrame { make(build: Build): PercentChange; story(p: Character, place: string, v: PercentChange): string }
const first = (v: PercentChange) => v.changes[0] ?? up(1);
const second = (v: PercentChange) => v.changes[1] ?? down(1);
const PERCENT_FRAMES: readonly PercentFrame[] = [
  { make: (b) => pc(b.rng.int(46, 56) * 100, 'shillings', [up(b.rng.pick([2, 4, 5, 6, 8, 10]))], 'new-value'),
    story: (p, place, v) => `${p.name} works at a fuel station in ${place}. One litre of petrol costs ${money(v.amount)}. Next week the price will go up by ${first(v).percent}%. ${MULTIPLIER_HINT} Use a multiplier to find the new price of one litre.` },
  { make: (b) => pc(b.rng.int(20, 70) * 20, 'learners', [up(b.rng.pick([5, 10, 15, 20, 25]))], 'new-value'),
    story: (p, place, v) => `A day secondary school in ${place} had ${v.amount} learners last year. This year the number of learners went up by ${first(v).percent}%. ${p.name}, the deputy head teacher, must order enough textbooks. ${MULTIPLIER_HINT} How many learners does the school have this year?` },
  { make: (b) => pc(b.rng.int(8, 30) * 5000, 'shillings', [down(b.rng.pick([10, 15, 20, 25]))], 'new-value'),
    story: (p, place, v) => `${p.name} sells radios at an electronics shop in ${place}. A radio is marked at ${money(v.amount)}. In the Christmas sale, every price is reduced by ${first(v).percent}%. ${MULTIPLIER_HINT} What is the sale price of the radio?` },
  { make: (b) => pc(b.rng.int(5, 20) * 20, 'litres', [down(b.rng.pick([5, 10, 15, 20, 25]))], 'new-value'),
    story: (p, place, v) => `${p.name}, a dairy farmer near ${place}, collects ${v.amount} litres of milk a day in the rainy season. In the dry season there is less grass, and the milk falls by ${first(v).percent}%. ${MULTIPLIER_HINT} How many litres a day does ${p.he} collect in the dry season?` },
  { make: (b) => { const rate = b.rng.pick([10, 20, 25]); return pc((b.rng.int(10, 40) * 10_000 * (100 + rate)) / 100, 'shillings', [up(rate)], 'original'); },
    story: (p, place, v) => `${p.name} rents a small shop in ${place}. The owner of the building has raised the monthly rent by ${first(v).percent}%. The new rent is ${money(v.amount)}. ${MULTIPLIER_HINT} To undo a percentage change, divide by its multiplier. What was the monthly rent before the rise?` },
  { make: (b) => pc(0, 'shillings', b.level === 0 ? [up(b.rng.pick([5, 8, 12, 15]))] : [up(b.rng.pick([10, 15, 20, 25])), down(b.rng.pick([5, 10, 20]))], 'multiplier'),
    story: (p, place, v) => v.changes.length === 1
      ? `${p.name}, a tailor in ${place}, will raise the price of every school uniform by ${first(v).percent}% next year. ${he(p)} wants one number to multiply each old price by. ${MULTIPLIER_HINT} What is the multiplier?`
      : `${p.name}, a tailor in ${place}, raised the price of school uniforms by ${first(v).percent}% in January. In July, ${p.he} reduced the new prices by ${second(v).percent}% to attract more customers. ${MULTIPLIER_HINT} ${CHAIN_HINT} What single multiplier changes an old price into the July price?` },
  { make: (b) => pc(0, 'shillings', [up(b.rng.pick([10, 20, 25, 30])), down(b.rng.pick([5, 10, 15, 20]))], 'overall'),
    story: (p, place, v) => `At a hardware shop in ${place}, ${p.name} records that the price of a bag of cement rose by ${first(v).percent}% in March and then fell by ${second(v).percent}% in August. ${MULTIPLIER_HINT} ${CHAIN_HINT} Find the overall percentage change in the price of a bag of cement.` },
  { make: (b) => pc(b.rng.int(10, 60) * 20, 'visitors', [down(b.rng.pick([10, 20, 25])), up(b.rng.pick([10, 20, 25, 50]))], 'new-value'),
    story: (p, place, v) => `${p.name} manages a lodge near ${place}. The lodge had ${v.amount} visitors in March. In April the number of visitors fell by ${first(v).percent}%. In May it rose by ${second(v).percent}% compared with April. ${MULTIPLIER_HINT} ${CHAIN_HINT} How many visitors came in May?` },
];
function percentGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'percent-change', PERCENT_FRAMES);
  const value = checked(() => frame.make(build));
  return { body: task(value), story: frame.story(build.cast.person(), build.cast.place(), value) };
}
function percentExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const cost = build.rng.int(30, 90) * 10_000; const markUp = build.rng.pick([20, 25, 30, 40, 50]); const cut = build.rng.pick([5, 10, 15, 20, 25]);
    const changes = [up(markUp), down(cut)];
    const overall = ((100 + markUp) * (100 - cut) - 10_000) / 100;
    const target = build.rng.pick([5, 10, 15, 20]);
    if (overall <= 0 || Math.abs(overall - target) < 3) return null;
    const sale = num(pc(cost, 'shillings', changes, 'new-value'));
    const meets = overall >= target;
    return { title: `A sale at an electronics shop in ${place}`, facts: [cost, markUp, cut, target],
      situation: `${person.name} owns an electronics shop in ${place}. ${he(person)} buys a gas cooker from a supplier for ${money(cost)}. To set the marked price, ${person.he} increases the cost by ${markUp}%. During the end-of-year sale, ${person.he} reduces the marked price by ${cut}%. ${person.name} wants a profit of at least ${target}% of the cost on each cooker sold in the sale, but is not sure whether the sale price gives this profit.`,
      parts: [
        { body: task(pc(cost, 'shillings', [up(markUp)], 'new-value')), prompt: 'Find the marked price of the gas cooker.' },
        { body: task(pc(cost, 'shillings', changes, 'new-value')), prompt: 'Find the price of the gas cooker during the sale.' },
        { body: task(pc(0, 'shillings', changes, 'overall')), prompt: 'Calculate the overall percentage change from the cost to the sale price.' },
        { body: open(`Overall multiplier = ${mult([up(markUp)])} × ${mult([down(cut)])} = ${mult(changes)}, so the sale price is ${fmt(sale)} shillings, which is ${overall}% more than the cost.\nProfit = ${fmt(sale)} − ${fmt(cost)} = ${fmt(sale - cost)} shillings, a profit of ${overall}%.\n${meets ? `${overall}% is at least ${target}%, so the sale price gives the profit ${person.name} wants.` : `${overall}% is less than ${target}%, so the sale price does not give the profit ${person.name} wants; ${person.he} should give a smaller discount.`}\nAward scores for the profit, the comparison with ${target}% and clear advice.`),
          prompt: `Advise ${person.name} whether the sale price gives the profit ${person.he} wants. Support your advice with calculations.` },
      ] };
  }, 'a sale item');
}
function percentExtendedAlt(build: Build): ExtendedItem {
  const head = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const rise = build.rng.pick([5, 10, 15, 20, 25]); const next = build.rng.pick([4, 5, 8, 10, 12, 15, 20]);
    const learners = build.rng.int(15, 75) * 20; const changes = [up(rise), up(next)];
    if (!ok(pc(learners, 'learners', [up(rise)], 'new-value')) || !ok(pc(learners, 'learners', changes, 'new-value'))) return null;
    const expected = num(pc(learners, 'learners', changes, 'new-value'));
    const desks = expected + build.rng.pick([-1, 1]) * build.rng.int(4, 12) * 5;
    return { title: `Planning for more learners in ${place}`, facts: [learners, rise, next, desks],
      situation: `${head.name} is the head teacher of a secondary school in ${place}. In 2024 the school had ${learners} learners. In 2025 the number of learners rose by ${rise}%. The district education office expects the number to rise by a further ${next}% in 2026. The school has ${desks} desks, and each learner needs one desk. ${head.name} needs to know whether to order more desks before 2026.`,
      parts: [
        { body: task(pc(learners, 'learners', [up(rise)], 'new-value')), prompt: 'Find the number of learners in 2025.' },
        { body: task(pc(0, 'learners', changes, 'multiplier')), prompt: 'Find the single multiplier that changes the number of learners in 2024 into the number expected in 2026.' },
        { body: task(pc(learners, 'learners', changes, 'new-value')), prompt: 'Calculate the number of learners expected in 2026.' },
        { body: open(`Expected learners in 2026 = ${learners} × ${mult(changes)} = ${expected}. Desks = ${desks}.\n${desks >= expected ? `${desks} ≥ ${expected}, so no more desks are needed; ${desks - expected} desks will be spare.` : `${expected} − ${desks} = ${expected - desks}, so the school should order at least ${expected - desks} more desks.`}\nAward scores for comparing the expected number with the desks and for clear advice with the number of desks.`),
          prompt: `Advise ${head.name} whether the school needs more desks for 2026 and, if so, how many. Support your advice with calculations.` },
      ] };
  }, 'an enrolment item');
}

/* ---------- BUS3-C: depreciation and appreciation ---------- */

const dep = (value: number, rate: number, n: number, direction: Depreciation['direction'], ask: Depreciation['ask']): Depreciation => ({ skill: 'depreciation', value, rate, years: n, direction, ask });
const VALUE_HINT: Record<Depreciation['direction'], string> = {
  depreciation: 'Depreciation means losing value over time. When a value depreciates at r% per annum (each year), it falls by r% of the value at the start of each year, so multiply by 1 − r/100 once for every year.',
  appreciation: 'Appreciation means gaining value over time. When a value appreciates at r% per annum (each year), it rises by r% of the value at the start of each year, so multiply by 1 + r/100 once for every year.',
};
interface ValueFrame { direction: Depreciation['direction']; values: [number, number]; rates: readonly number[]; story(p: Character, place: string, v: Depreciation): string }
const valueAsk = (v: Depreciation, thing: string) => v.ask === 'value' ? `Find the value of the ${thing} after ${years(v.years)}.` : `Find the total ${v.direction} of the ${thing} in ${years(v.years)}.`;
const VALUE_FRAMES: readonly ValueFrame[] = [
  { direction: 'depreciation', values: [60, 120], rates: [10, 15, 20], story: (p, place, v) => `${p.name} runs a taxi business in ${place} and has just bought a minibus taxi for ${money(v.value)}. Because of wear and tear, its value depreciates at ${v.rate}% per annum. ${VALUE_HINT.depreciation} ${valueAsk(v, 'taxi')}` },
  { direction: 'depreciation', values: [5, 9], rates: [10, 20, 25], story: (p, place, v) => `${p.name} is a boda boda rider in ${place}. ${he(p)} bought a new motorcycle for ${money(v.value)}. Its value depreciates at ${v.rate}% per annum. ${VALUE_HINT.depreciation} ${valueAsk(v, 'motorcycle')}` },
  { direction: 'appreciation', values: [15, 60], rates: [5, 8, 10, 12, 15], story: (p, place, v) => `${p.name}, a teacher in ${place}, bought a plot of land near a new tarmac road for ${money(v.value)}. Land near the road is in demand, so its value appreciates at ${v.rate}% per annum. ${VALUE_HINT.appreciation} ${valueAsk(v, 'plot')}` },
  { direction: 'depreciation', values: [2, 6], rates: [20, 25, 30], story: (p, place, v) => `${p.name} runs a cyber café in ${place} and buys a new computer for ${money(v.value)}. Computers lose value quickly, and this one depreciates at ${v.rate}% per annum. ${VALUE_HINT.depreciation} ${valueAsk(v, 'computer')}` },
  { direction: 'depreciation', values: [60, 150], rates: [10, 12, 15], story: (p, place, v) => `A farmers' cooperative in ${place} buys a tractor for ${money(v.value)}. ${p.name}, the treasurer, records that its value depreciates at ${v.rate}% per annum. ${VALUE_HINT.depreciation} ${valueAsk(v, 'tractor')}` },
  { direction: 'appreciation', values: [80, 200], rates: [5, 6, 8, 10], story: (p, place, v) => `${p.name} owns a rental house in ${place}, valued at ${money(v.value)}. As the town grows, the value of the house appreciates at ${v.rate}% per annum. ${VALUE_HINT.appreciation} ${valueAsk(v, 'house')}` },
  { direction: 'depreciation', values: [10, 30], rates: [10, 15, 20], story: (p, place, v) => `${p.name} installs a maize mill at a trading centre in ${place}. The mill cost ${money(v.value)}, and its value depreciates at ${v.rate}% per annum. ${VALUE_HINT.depreciation} ${valueAsk(v, 'maize mill')}` },
  { direction: 'appreciation', values: [4, 12], rates: [10, 15, 20], story: (p, place, v) => `${p.name}, a farmer near ${place}, owns a young coffee garden valued at ${money(v.value)}. As the coffee trees mature and give more berries, the garden appreciates at ${v.rate}% per annum. ${VALUE_HINT.appreciation} ${valueAsk(v, 'coffee garden')}` },
];
function valueGuided(build: Build, index: number): GuidedItem {
  const frame = pickFrame(build, 'depreciation', VALUE_FRAMES);
  const [low, high] = ([[1, 2], [2, 3], [3, 4]] as const)[build.level];
  const value = checked(() => dep(build.rng.int(...frame.values) * 1_000_000, build.rng.pick(frame.rates), build.rng.int(low, high), frame.direction, index % 2 === 0 ? 'value' : 'change'));
  return { body: task(value), story: frame.story(build.cast.person(), build.cast.place(), value) };
}
function valueExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const n = build.rng.pick([2, 3]);
    const van = dep(build.rng.int(40, 90) * 1_000_000, build.rng.pick([15, 20, 25]), n, 'depreciation', 'value');
    const plot = dep(build.rng.int(20, 60) * 1_000_000, build.rng.pick([8, 10, 12, 15]), n, 'appreciation', 'value');
    const [vanLater, plotLater] = [num(van), num(plot)];
    const [low, high] = [Math.min(vanLater, plotLater), Math.max(vanLater, plotLater)];
    if (high - low < 0.25 * high) return null;
    const cost = Math.round((low + high) / 2 / 1_000_000) * 1_000_000;
    const sell = plotLater >= cost ? 'plot' : 'van';
    return { title: `Planning a cold room in ${place}`, facts: [van.value, van.rate, plot.value, plot.rate, n, cost],
      situation: `${person.name} runs a delivery business in ${place}. ${he(person)} has just bought a van for ${money(van.value)}. The value of the van depreciates at ${van.rate}% per annum. ${person.name} also owns a plot of land worth ${money(plot.value)}, and its value appreciates at ${plot.rate}% per annum. In ${n} years, ${person.name} plans to build a cold room that will cost ${money(cost)}. ${he(person)} will sell either the van or the plot to pay for it, but is not sure which one to sell.`,
      parts: [
        { body: task(van), prompt: `Find the value of the van after ${years(n)}.` },
        { body: task({ ...van, ask: 'change' }), prompt: `How much value will the van lose in ${years(n)}?` },
        { body: task(plot), prompt: `Find the value of the plot after ${years(n)}.` },
        { body: open(`After ${years(n)}: van ${fmt(vanLater)} shillings; plot ${fmt(plotLater)} shillings; cold room ${fmt(cost)} shillings.\nOnly the ${sell} is worth at least ${fmt(cost)} shillings, so ${person.name} should sell the ${sell}${sell === 'van' ? '. This also keeps the plot, which is still gaining value' : ''}.\nAward scores for comparing both values with the cost and for a clear choice with a reason.`),
          prompt: `Which one should ${person.name} sell to pay for the cold room? Give a reason based on your calculations.` },
      ] };
  }, 'a depreciation item');
}
function valueExtendedAlt(build: Build): ExtendedItem {
  const chair = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const invest = build.rng.int(10, 40) * 1_000_000; const n = build.rng.pick([2, 3]);
    const plot = dep(invest, build.rng.pick([8, 10, 12, 15]), n, 'appreciation', 'value');
    const mill = dep(invest, build.rng.pick([10, 15, 20]), n, 'depreciation', 'value');
    const [plotLater, millLater] = [num(plot), num(mill)];
    const gap = build.rng.pick([-1, 1]) * build.rng.int(10, 20) * invest / 100;
    const profit = Math.round((plotLater - millLater + gap) / n / 100_000) * 100_000;
    if (profit < 500_000) return null;
    const optionB = millLater + n * profit;
    if (Math.abs(optionB - plotLater) < 0.05 * invest) return null;
    return { title: `Investing group savings in ${place}`, facts: [invest, plot.rate, mill.rate, profit, n],
      situation: `A youth savings group in ${place} has ${money(invest)} to invest for ${years(n)}. ${chair.name}, the chairperson, presents two options to the members. Option A: buy a plot of land, which appreciates at ${plot.rate}% per annum. Option B: buy a maize mill, which depreciates at ${mill.rate}% per annum but earns the group a profit of ${money(profit)} each year. At the end of the ${years(n)}, the group will sell whatever it bought. The members want to know which option will leave them with more money.`,
      parts: [
        { body: task(plot), prompt: `Find the value of the plot after ${years(n)}.` },
        { body: task(mill), prompt: `Find the value of the maize mill after ${years(n)}.` },
        { body: task({ ...mill, ask: 'change' }), prompt: `Calculate the total depreciation of the maize mill over the ${years(n)}.` },
        { body: open(`Option A: ${fmt(plotLater)} shillings.\nOption B: ${fmt(millLater)} + ${n} × ${fmt(profit)} = ${fmt(optionB)} shillings.\nOption ${optionB > plotLater ? 'B' : 'A'} leaves ${fmt(Math.abs(optionB - plotLater))} shillings more, so the group should choose option ${optionB > plotLater ? 'B, the maize mill' : 'A, the plot'}.\nAward scores for adding the profits to the mill's value, comparing the two totals and a clear choice.`),
          prompt: 'Which option should the group choose? Support your advice with calculations.' },
      ] };
  }, 'an investment item');
}

/* ---------- BUS3-E: hire purchase ---------- */

const hp = (cashPrice: number, depositPercent: number, count: number, ask: HirePurchase['ask'], terms: { instalment: number } | { rate: number }): HirePurchase =>
  ({ skill: 'hire-purchase', cashPrice, depositPercent, count, plan: 'instalment' in terms ? 'instalments' : 'interest', instalment: 'instalment' in terms ? terms.instalment : 0, interestRate: 'rate' in terms ? terms.rate : 0, ask });
/** An instalment that makes the hire purchase price `extra`% above the cash price, rounded up to `step`. */
const instalmentFor = (cash: number, depositPercent: number, count: number, extra: number, step = 1000) => Math.ceil(((cash * (100 - depositPercent)) / 100) * (1 + extra / 100) / count / step) * step;
const HP_HINT = 'On hire purchase, the buyer pays a deposit (a first part payment), takes the item home, and pays the rest in equal monthly payments called instalments. The hire purchase price is the deposit plus all the instalments. It is usually more than the cash price, the price paid all at once.';
interface HireFrame { make(build: Build): HirePurchase; story(p: Character, place: string, v: HirePurchase): string }
const termsText = (v: HirePurchase) => v.plan === 'instalments'
  ? `a deposit of ${v.depositPercent}% of the cash price and ${v.count} monthly instalments of ${money(v.instalment)}`
  : `a deposit of ${v.depositPercent}% of the cash price. The balance, plus interest of ${v.interestRate}% of the balance, is paid in ${v.count} equal monthly instalments`;
const hpAsk = (v: HirePurchase) => ({ total: 'Find the hire purchase price.', extra: 'How much more than the cash price is paid on hire purchase?', instalment: 'How much is each monthly instalment?' })[v.ask];
const byInstalments = (b: Build, cash: [number, number, number], deposits: readonly number[], counts: readonly number[], ask: HirePurchase['ask']) => {
  const price = b.rng.int(cash[0], cash[1]) * cash[2]; const deposit = b.rng.pick(deposits); const count = b.rng.pick(counts);
  return hp(price, deposit, count, ask, { instalment: instalmentFor(price, deposit, count, b.rng.int(12, 30)) });
};
const byInterest = (b: Build, cash: [number, number, number], deposits: readonly number[], counts: readonly number[], rates: readonly number[], ask: HirePurchase['ask']) =>
  hp(b.rng.int(cash[0], cash[1]) * cash[2], b.rng.pick(deposits), b.rng.pick(counts), ask, { rate: b.rng.pick(rates) });
const HIRE_FRAMES: readonly HireFrame[] = [
  { make: (b) => byInstalments(b, [16, 30, 50_000], [10, 20, 25], [6, 10, 12], 'total'),
    story: (p, place, v) => `${p.name} runs a small restaurant in ${place} and needs a fridge to keep drinks cold. An electronics shop sells the fridge for a cash price of ${money(v.cashPrice)}. On hire purchase, the shop asks for ${termsText(v)}. ${HP_HINT} ${hpAsk(v)}` },
  { make: (b) => byInterest(b, [55, 80, 100_000], [10, 20, 25], [10, 12, 15, 18, 20, 24], [20, 25, 30, 40], 'instalment'),
    story: (p, place, v) => `${p.name} wants to start work as a boda boda rider in ${place}. A new motorcycle has a cash price of ${money(v.cashPrice)}. On hire purchase, the dealer asks for ${termsText(v)}. ${HP_HINT} ${hpAsk(v)}` },
  { make: (b) => byInstalments(b, [30, 60, 50_000], [20, 25, 30], [6, 8, 10], 'extra'),
    story: (p, place, v) => `A carpentry workshop in ${place} sells a sofa set for a cash price of ${money(v.cashPrice)}. ${p.name} buys it on hire purchase, with ${termsText(v)}. ${HP_HINT} ${hpAsk(v)}` },
  { make: (b) => byInstalments(b, [12, 30, 100_000], [10, 15, 20], [12, 18, 24], 'total'),
    story: (p, place, v) => `${p.name}'s family in a village near ${place} has no electricity. A solar company sells a solar home system for a cash price of ${money(v.cashPrice)}. On hire purchase, the terms are ${termsText(v)}. ${HP_HINT} ${hpAsk(v)}` },
  { make: (b) => byInterest(b, [12, 30, 50_000], [10, 20, 25], [4, 5, 6, 8, 10, 12], [10, 15, 20, 25], 'total'),
    story: (p, place, v) => `${p.name}, a tailor in ${place}, wants an electric sewing machine with a cash price of ${money(v.cashPrice)}. The shop offers hire purchase with ${termsText(v)}. ${HP_HINT} ${hpAsk(v)}` },
  { make: (b) => byInstalments(b, [12, 30, 50_000], [10, 20, 30], [4, 6, 8], 'extra'),
    story: (p, place, v) => `${p.name}, a university student from ${place}, needs a smartphone for online classes. The cash price is ${money(v.cashPrice)}. A phone shop offers hire purchase with ${termsText(v)}. ${HP_HINT} ${hpAsk(v)}` },
  { make: (b) => byInterest(b, [12, 20, 100_000], [10, 20], [6, 8, 10, 12], [15, 20, 25], 'instalment'),
    story: (p, place, v) => `${p.name}, a farmer near ${place}, wants a 5,000-litre water tank to harvest rainwater from the roof. The tank has a cash price of ${money(v.cashPrice)}. The hardware shop offers hire purchase with ${termsText(v)}. ${HP_HINT} ${hpAsk(v)}` },
  { make: (b) => byInstalments(b, [14, 40, 50_000], [10, 20, 25], [6, 10, 12], 'total'),
    story: (p, place, v) => `${p.name}, a barber in ${place}, wants a television so that customers can watch football while they wait. The television has a cash price of ${money(v.cashPrice)}. On hire purchase, the shop asks for ${termsText(v)}. ${HP_HINT} ${hpAsk(v)}` },
];
function hireGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'hire-purchase', HIRE_FRAMES);
  const value = checked(() => frame.make(build));
  return { body: task(value), story: frame.story(build.cast.person(), build.cast.place(), value) };
}
function hireExtended(build: Build): ExtendedItem {
  const tailor = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const cash = build.rng.int(12, 30) * 50_000; const depositPercent = build.rng.pick([10, 20, 25]); const count = build.rng.pick([6, 10, 12]);
    const plan = hp(cash, depositPercent, count, 'total', { instalment: instalmentFor(cash, depositPercent, count, build.rng.int(15, 30)) });
    if (!ok(plan)) return null;
    const deposit = (cash * depositPercent) / 100; const extra = num({ ...plan, ask: 'extra' });
    const months = build.rng.pick([5, 6, 8, 9, 10, 12].filter((m) => (cash - deposit) % (m * 1000) === 0));
    if (months === undefined) return null;
    const saving = (cash - deposit) / months;
    const earning = Math.round((extra / months) * build.rng.pick([0.5, 0.6, 1.5, 1.8, 2]) / 5000) * 5000;
    if (earning < 10_000 || Math.abs(months * earning - extra) < 0.2 * extra) return null;
    const buyNow = months * earning > extra;
    return { title: `A sewing machine for a tailor in ${place}`, facts: [cash, depositPercent, count, plan.instalment, deposit, saving, earning],
      situation: `${tailor.name} is a tailor in ${place}. ${he(tailor)} wants a new electric sewing machine. A shop sells it for a cash price of ${money(cash)}. On hire purchase, the shop asks for a deposit of ${depositPercent}% of the cash price and then ${count} monthly instalments of ${money(plan.instalment)}. ${tailor.name} has saved ${money(deposit)}, which is just enough for the deposit. Instead, ${tailor.he} could keep saving ${money(saving)} a month until ${tailor.he} has the cash price. With the new machine, ${tailor.he} expects to earn ${money(earning)} more each month. ${tailor.name} is not sure whether to buy now on hire purchase or to save and pay cash.`,
      parts: [
        { body: task(plan), prompt: 'Find the hire purchase price of the sewing machine.' },
        { body: task({ ...plan, ask: 'extra' }), prompt: 'How much more than the cash price does the hire purchase cost?' },
        { body: open(`Still needed = ${fmt(cash)} − ${fmt(deposit)} = ${fmt(cash - deposit)} shillings.\nMonths = ${fmt(cash - deposit)} ÷ ${fmt(saving)} = ${months} months.\nAward scores for the amount still needed, the division and the answer in months.`),
          prompt: `How many months must ${tailor.name} save before ${tailor.he} can pay the cash price?` },
        { body: open(`Buying now costs ${fmt(extra)} shillings more than cash.\nBuying now gives ${months} extra months with the machine: ${months} × ${fmt(earning)} = ${fmt(months * earning)} shillings of extra income.\n${buyNow ? `${fmt(months * earning)} > ${fmt(extra)}, so buying now on hire purchase is better by ${fmt(months * earning - extra)} shillings.` : `${fmt(months * earning)} < ${fmt(extra)}, so saving and paying cash is better by ${fmt(extra - months * earning)} shillings.`}\nAccept other advice that compares the extra cost with the extra income.`),
          prompt: `Advise ${tailor.name} whether to buy now on hire purchase or to save and pay cash. Support your advice with calculations.` },
      ] };
  }, 'a hire purchase item');
}
function hireExtendedAlt(build: Build): ExtendedItem {
  const rider = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const cash = build.rng.int(55, 80) * 100_000;
    const depositA = build.rng.pick([20, 25, 30]); const countA = build.rng.pick([10, 12]);
    const shopA = hp(cash, depositA, countA, 'total', { instalment: instalmentFor(cash, depositA, countA, build.rng.int(15, 30), 10_000) });
    const shopB = hp(cash, build.rng.pick([10, 15, 20]), build.rng.pick([12, 15, 18, 20, 24]), 'instalment', { rate: build.rng.pick([20, 25, 30, 40]) });
    if (!ok(shopA) || !ok(shopB)) return null;
    const [totalA, instalmentB, totalB] = [num(shopA), num(shopB), num({ ...shopB, ask: 'total' })];
    if (Math.abs(totalA - totalB) < 0.03 * cash) return null;
    const budget = Math.round(build.rng.int(Math.round(Math.min(shopA.instalment, instalmentB) * 0.8), Math.round(Math.max(shopA.instalment, instalmentB) * 1.2)) / 10_000) * 10_000;
    const fits = (instalment: number) => instalment <= budget;
    if ([shopA.instalment, instalmentB].some((instalment) => Math.abs(instalment - budget) < 0.1 * budget)) return null;
    const options = [{ name: 'A', total: totalA, instalment: shopA.instalment }, { name: 'B', total: totalB, instalment: instalmentB }].filter((option) => fits(option.instalment));
    const best = options.sort((a, b) => a.total - b.total)[0];
    if (!best) return null;
    return { title: `Buying a motorcycle in ${place}`, facts: [cash, depositA, countA, shopA.instalment, shopB.depositPercent, shopB.interestRate, shopB.count, budget],
      situation: `${rider.name} wants to start work as a boda boda rider in ${place}. A new motorcycle has a cash price of ${money(cash)}, but ${rider.he} cannot pay it all at once. Shop A asks for a deposit of ${depositA}% of the cash price and ${countA} monthly instalments of ${money(shopA.instalment)}. Shop B asks for a deposit of ${shopB.depositPercent}% of the cash price and charges interest of ${shopB.interestRate}% of the balance; the balance and the interest are paid in ${shopB.count} equal monthly instalments. ${rider.name} can pay at most ${money(budget)} a month. ${he(rider)} needs to decide which shop to buy from.`,
      parts: [
        { body: task(shopA), prompt: 'Find the hire purchase price at shop A.' },
        { body: task(shopB), prompt: 'Find the monthly instalment at shop B.' },
        { body: task({ ...shopB, ask: 'total' }), prompt: 'Find the hire purchase price at shop B.' },
        { body: open(`Shop A: ${fmt(totalA)} shillings in total, ${fmt(shopA.instalment)} shillings a month (${fits(shopA.instalment) ? 'affordable' : `more than ${fmt(budget)}`}).\nShop B: ${fmt(totalB)} shillings in total, ${fmt(instalmentB)} shillings a month (${fits(instalmentB) ? 'affordable' : `more than ${fmt(budget)}`}).\n${options.length === 2 ? `Both are affordable, and shop ${best.name} is cheaper by ${fmt(Math.abs(totalA - totalB))} shillings.` : `Only shop ${best.name} has instalments that ${rider.name} can pay.`} ${rider.name} should buy from shop ${best.name}.\nAward scores for checking each instalment against ${fmt(budget)}, comparing the totals and a clear choice.`),
          prompt: `Which shop should ${rider.name} buy from? Give a reason based on your calculations.` },
      ] };
  }, 'a motorcycle hire purchase item');
}

/* ---------- BUS3-G: income tax from bands ---------- */

/** Invented bands for practice only; they are not Uganda's current PAYE bands. */
const BAND_SETS: readonly { limits: number[]; rates: number[] }[] = [
  { limits: [300_000, 600_000], rates: [0, 15, 25] },
  { limits: [200_000, 350_000, 600_000], rates: [0, 10, 20, 30] },
  { limits: [250_000, 400_000, 800_000], rates: [0, 10, 20, 30] },
  { limits: [220_000, 420_000, 720_000], rates: [0, 10, 20, 30] },
  { limits: [150_000, 300_000, 500_000, 1_000_000], rates: [0, 5, 15, 25, 30] },
  { limits: [180_000, 380_000, 680_000, 1_200_000], rates: [0, 10, 15, 25, 30] },
];
const bandsFor = (build: Build) => build.rng.pick(build.level === 0 ? BAND_SETS.slice(0, 3) : build.level === 1 ? BAND_SETS.slice(1, 5) : BAND_SETS.slice(3));
const tax = (income: number, allowances: number, bands: { limits: number[]; rates: number[] }, ask: IncomeTax['ask']): IncomeTax => ({ skill: 'income-tax', income, allowances, limits: bands.limits, rates: bands.rates, ask });
const bandFacts = (bands: { limits: number[]; rates: number[] }) => [...bands.limits.map((limit, i) => limit - (bands.limits[i - 1] ?? 0)), bands.limits.at(-1) ?? 0, ...bands.rates];
const TAX_HINT = 'Tax is paid only on taxable income: the gross income minus any tax-free allowances. Each part of the taxable income is taxed at the rate for its band.';
interface TaxFrame { job: (p: Character, place: string) => string; allowance: string; pay: [number, number] }
const TAX_FRAMES: readonly TaxFrame[] = [
  { job: (p, place) => `${p.name} is a nurse at a health centre in ${place}.`, allowance: 'a tax-free transport allowance', pay: [60, 140] },
  { job: (p, place) => `${p.name} teaches mathematics at a secondary school in ${place}.`, allowance: 'a tax-free housing allowance', pay: [70, 160] },
  { job: (p, place) => `${p.name} is an accounts assistant at a SACCO in ${place}.`, allowance: 'a tax-free lunch allowance', pay: [60, 130] },
  { job: (p, place) => `${p.name} works as an engineer on a water project in ${place}.`, allowance: 'a tax-free field allowance', pay: [150, 300] },
  { job: (p, place) => `${p.name} drives a bus for a transport company based in ${place}.`, allowance: 'a tax-free night allowance', pay: [50, 110] },
  { job: (p, place) => `${p.name} is a laboratory technician at a hospital in ${place}.`, allowance: 'a tax-free risk allowance', pay: [80, 170] },
  { job: (p, place) => `${p.name} is a chef at a hotel in ${place}.`, allowance: 'a tax-free meals allowance', pay: [60, 140] },
  { job: (p, place) => `${p.name} works as a bank teller in ${place}.`, allowance: 'a tax-free transport allowance', pay: [90, 180] },
];
function taxGuided(build: Build, index: number): GuidedItem {
  const frame = pickFrame(build, 'income-tax', TAX_FRAMES); const person = build.cast.person();
  const ask: IncomeTax['ask'] = build.level === 0 && index % 3 === 2 ? 'taxable' : index % 3 === 1 ? 'net' : 'tax';
  const value = checked(() => {
    const bands = bandsFor(build); const allowances = build.level === 0 && ask !== 'taxable' ? 0 : build.rng.int(5, 20) * 10_000;
    return tax(build.rng.int(...frame.pay) * 10_000 + allowances, allowances, bands, ask);
  });
  const earns = value.allowances ? `${he(person)} earns a gross salary of ${money(value.income)} a month, which includes ${frame.allowance} of ${money(value.allowances)}.` : `${his(person)} monthly taxable income is ${money(value.income)}.`;
  const question = { tax: `How much income tax does ${person.name} pay each month?`, net: `How much does ${person.name} receive each month after income tax?`, taxable: `What is ${person.name}'s monthly taxable income?` }[ask];
  return { body: task(value), story: `${frame.job(person, build.cast.place())} ${earns} ${taxBandsText(value.limits, value.rates)} ${TAX_HINT} ${question}` };
}
function taxExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const bands = build.rng.pick(BAND_SETS.slice(1)); const allowance = build.rng.int(5, 15) * 10_000;
    const salary = build.rng.int(70, 140) * 10_000 + allowance; const rise = build.rng.int(10, 30) * 10_000;
    const now = tax(salary, allowance, bands, 'tax'); const later = tax(salary + rise, allowance, bands, 'tax');
    if (!ok(now) || !ok(later)) return null;
    const netRise = rise - (num(later) - num(now));
    const rent = Math.round(netRise * (1 + build.rng.pick([-1, 1]) * build.rng.int(15, 30) / 100) / 5000) * 5000;
    if (Math.abs(rent - netRise) < 10_000) return null;
    return { title: `A promotion offer in ${place}`, facts: factsOf([salary, allowance, rise, rent, ...bandFacts(bands)]),
      situation: `${person.name} is a laboratory technician at a hospital in ${place}. ${his(person)} gross monthly salary is ${money(salary)}, which includes a tax-free allowance of ${money(allowance)}. ${taxBandsText(bands.limits, bands.rates)} ${person.name} has been offered a promotion at a hospital in another town. The promotion adds ${money(rise)} a month to the gross salary, and the allowance stays the same. If ${person.he} moves, ${person.his} monthly rent will rise by ${money(rent)}. ${person.name} wants to know whether the pay rise, after tax, will cover the extra rent.`,
      parts: [
        { body: task(tax(salary, allowance, bands, 'taxable')), prompt: `Find ${person.name}'s monthly taxable income now.` },
        { body: task(now), prompt: `Calculate the income tax ${person.name} pays each month now.` },
        { body: task(later), prompt: `Calculate the monthly income tax ${person.name} would pay after the promotion.` },
        { body: open(`Extra tax = ${fmt(num(later))} − ${fmt(num(now))} = ${fmt(num(later) - num(now))} shillings.\nPay rise after tax = ${fmt(rise)} − ${fmt(num(later) - num(now))} = ${fmt(netRise)} shillings a month.\n${netRise >= rent ? `${fmt(netRise)} ≥ ${fmt(rent)}, so the rise covers the extra rent with ${fmt(netRise - rent)} shillings to spare.` : `${fmt(netRise)} < ${fmt(rent)}, so the rise does not cover the extra rent; ${person.name} would be ${fmt(rent - netRise)} shillings a month worse off.`}\nAward scores for the extra tax, the rise after tax and advice that compares it with the rent.`),
          prompt: `Advise ${person.name} whether the pay rise covers the extra rent. Support your advice with calculations.` },
      ] };
  }, 'an income tax item');
}
function taxExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const bands = build.rng.pick(BAND_SETS.slice(1));
    const salaryA = build.rng.int(80, 160) * 10_000; const housing = build.rng.int(10, 30) * 10_000;
    const salaryB = salaryA - build.rng.int(2, 12) * 10_000;
    const offerA = tax(salaryA, 0, bands, 'tax'); const offerB = tax(salaryB, housing, bands, 'tax');
    if (!ok(offerA) || !ok(offerB) || housing >= salaryB) return null;
    const [netA, netB] = [salaryA - num(offerA), salaryB - num(offerB)];
    if (Math.abs(netA - netB) < 10_000) return null;
    const better = netB > netA ? 'B' : 'A';
    return { title: `Two job offers in ${place}`, facts: factsOf([salaryA, salaryB, housing, ...bandFacts(bands)]),
      situation: `${person.name}, a newly qualified accountant from ${place}, has two job offers. Offer A has a gross monthly salary of ${money(salaryA)}, and all of it is taxable. Offer B has a gross monthly salary of ${money(salaryB)}, which includes a tax-free housing allowance of ${money(housing)}. ${taxBandsText(bands.limits, bands.rates)} ${person.name} wants to accept the offer that leaves more money each month after income tax.`,
      parts: [
        { body: task(offerA), prompt: 'Calculate the monthly income tax under offer A.' },
        { body: task(offerB), prompt: 'Calculate the monthly income tax under offer B.' },
        { body: task({ ...offerB, ask: 'net' }), prompt: `How much would ${person.name} receive each month after tax under offer B?` },
        { body: open(`Offer A after tax: ${fmt(salaryA)} − ${fmt(num(offerA))} = ${fmt(netA)} shillings.\nOffer B after tax: ${fmt(salaryB)} − ${fmt(num(offerB))} = ${fmt(netB)} shillings.\nOffer ${better} leaves ${fmt(Math.abs(netA - netB))} shillings more each month, so ${person.name} should accept offer ${better}${better === 'B' ? ', even though its gross salary is lower, because the housing allowance is not taxed' : ''}.\nAward scores for both amounts after tax and a clear choice with a reason.`),
          prompt: `Which offer should ${person.name} accept? Give a reason based on your calculations.` },
      ] };
  }, 'a job offer item');
}

/* ---------- RATIO-B: direct and inverse proportion ---------- */

const prop = (relation: Proportion['relation'], x1: number, y1: number, x2: number, xUnit: Proportion['xUnit'], yUnit: Proportion['yUnit']): Proportion => ({ skill: 'proportion', relation, x1, y1, x2, xUnit, yUnit });
const PROPORTION_HINT: Record<Proportion['relation'], string> = {
  direct: 'Two quantities are in direct proportion when they grow together at the same rate: if one doubles, the other doubles too.',
  inverse: 'Two quantities are in inverse proportion when one goes up as the other goes down: if one doubles, the other halves, so their product stays the same.',
};
/** A second value different from the first. */
const other = (build: Build, low: number, high: number, not: number, step = 1) => { let value = not; while (value === not) value = build.rng.int(low, high) * step; return value; };
/** A new amount for direct proportion: a whole multiple of the first at the easy level. */
const scaled = (build: Build, x1: number, low: number, high: number, step = 1) => (build.level === 0 ? x1 * build.rng.int(2, 6) : other(build, low, high, x1, step));
interface ProportionFrame {
  relation: Proportion['relation']; xUnit: Proportion['xUnit']; yUnit: Proportion['yUnit'];
  make(build: Build): Proportion;
  story(p: Character, place: string, v: Proportion): string;
  short(v: Proportion): string;
}
const PROPORTION_FRAMES: readonly ProportionFrame[] = [
  { relation: 'direct', xUnit: 'learners', yUnit: 'kilograms',
    make: (b) => { const x1 = b.rng.pick([20, 25, 40, 50]); return prop('direct', x1, b.rng.int(2, 6), scaled(b, x1, 3, 30, 10), 'learners', 'kilograms'); },
    story: (p, place, v) => `${p.name}, the cook at a boarding school in ${place}, uses ${v.y1} kg of maize flour to make porridge for ${v.x1} learners. ${PROPORTION_HINT.direct} How many kilograms of maize flour does ${p.he} need for ${v.x2} learners?`,
    short: (v) => `A cook uses ${v.y1} kg of maize flour to make porridge for ${v.x1} learners. How many kilograms of maize flour are needed for ${v.x2} learners?` },
  { relation: 'direct', xUnit: 'litres', yUnit: 'shillings',
    make: (b) => { const x1 = b.rng.int(3, 10); return prop('direct', x1, x1 * b.rng.int(48, 56) * 100, other(b, 4, 40, x1), 'litres', 'shillings'); },
    story: (p, place, v) => `${p.name}, a boda boda rider in ${place}, pays ${money(v.y1)} for ${v.x1} litres of petrol. ${PROPORTION_HINT.direct} How much would ${v.x2} litres of petrol cost at the same price?`,
    short: (v) => `${v.x1} litres of petrol cost ${money(v.y1)}. Find the cost of ${v.x2} litres at the same price.` },
  { relation: 'direct', xUnit: 'kilograms', yUnit: 'loaves',
    make: (b) => { const x1 = b.rng.pick([2, 4, 5, 10]); return prop('direct', x1, x1 * b.rng.pick([6, 8, 10, 12]), other(b, 3, 50, x1), 'kilograms', 'loaves'); },
    story: (p, place, v) => `At a bakery in ${place}, ${p.name} bakes ${v.y1} loaves of bread from ${v.x1} kg of wheat flour. ${PROPORTION_HINT.direct} How many loaves can ${p.he} bake from ${v.x2} kg of flour?`,
    short: (v) => `A bakery bakes ${v.y1} loaves from ${v.x1} kg of flour. How many loaves can it bake from ${v.x2} kg of flour?` },
  { relation: 'direct', xUnit: 'kilograms', yUnit: 'chapatis',
    make: (b) => { const x1 = b.rng.pick([2, 3, 4]); return prop('direct', x1, x1 * b.rng.pick([12, 15, 16, 20]), other(b, 5, 25, x1), 'kilograms', 'chapatis'); },
    story: (p, place, v) => `${p.name} sells chapatis at a stall near a bus park in ${place}. From ${v.x1} kg of flour, ${p.he} makes ${v.y1} chapatis. ${PROPORTION_HINT.direct} How many chapatis can ${p.he} make from ${v.x2} kg of flour?`,
    short: (v) => `${v.x1} kg of flour makes ${v.y1} chapatis. How many chapatis can be made from ${v.x2} kg of flour?` },
  { relation: 'direct', xUnit: 'pages', yUnit: 'shillings',
    make: (b) => { const x1 = b.rng.int(10, 40); return prop('direct', x1, x1 * b.rng.pick([100, 150, 200]), scaled(b, x1, 2, 20, 10), 'pages', 'shillings'); },
    story: (p, place, v) => `${p.name} runs a photocopy shop near a school in ${place}. Copying ${v.x1} pages costs ${money(v.y1)}. ${PROPORTION_HINT.direct} How much does a teacher pay to copy ${v.x2} pages?`,
    short: (v) => `Copying ${v.x1} pages costs ${money(v.y1)}. Find the cost of copying ${v.x2} pages.` },
  { relation: 'direct', xUnit: 'plates', yUnit: 'kilograms',
    make: (b) => { const x1 = b.rng.pick([10, 20, 25]); return prop('direct', x1, b.rng.int(2, 5), scaled(b, x1, 6, 60, 5), 'plates', 'kilograms'); },
    story: (p, place, v) => `${p.name}, a caterer in ${place}, uses ${v.y1} kg of rice to serve ${v.x1} plates of pilau at a wedding. ${PROPORTION_HINT.direct} How many kilograms of rice are needed for ${v.x2} plates?`,
    short: (v) => `A caterer uses ${v.y1} kg of rice for ${v.x1} plates of pilau. How many kilograms of rice are needed for ${v.x2} plates?` },
  { relation: 'inverse', xUnit: 'builders', yUnit: 'days',
    make: (b) => { const x1 = b.rng.int(4, 9); return prop('inverse', x1, b.rng.int(10, 30), other(b, 3, 15, x1), 'builders', 'days'); },
    story: (p, place, v) => `${p.name}, a building contractor in ${place}, knows that ${v.x1} builders can build a classroom wall in ${v.y1} days. ${PROPORTION_HINT.inverse} All the builders work at the same rate. How many days would ${v.x2} builders take?`,
    short: (v) => `${v.x1} builders can build a wall in ${v.y1} days. Working at the same rate, how many days would ${v.x2} builders take?` },
  { relation: 'inverse', xUnit: 'km/h', yUnit: 'hours',
    make: (b) => { const x1 = b.rng.pick([40, 45, 50, 60, 80]); return prop('inverse', x1, b.rng.int(2, 6), b.rng.pick([30, 40, 48, 50, 60, 75, 80, 90, 100].filter((x) => x !== x1)), 'km/h', 'hours'); },
    story: (p, place, v) => `${p.name} drives a lorry of matooke from a farm near ${place} to a market. At an average speed of ${v.x1} km/h, the journey takes ${v.y1} hours. ${PROPORTION_HINT.inverse} How long would the same journey take at an average speed of ${v.x2} km/h?`,
    short: (v) => `At an average speed of ${v.x1} km/h, a journey takes ${v.y1} hours. How long would the same journey take at ${v.x2} km/h?` },
  { relation: 'inverse', xUnit: 'learners', yUnit: 'days',
    make: (b) => { const x1 = b.rng.int(10, 40) * 10; return prop('inverse', x1, b.rng.int(10, 60), other(b, 10, 40, x1, 10), 'learners', 'days'); },
    story: (p, place, v) => `${p.name}, the store keeper at a boarding school in ${place}, has enough maize flour to feed ${v.x1} learners for ${v.y1} days. ${PROPORTION_HINT.inverse} For how many days would the same flour feed ${v.x2} learners?`,
    short: (v) => `A store of food can feed ${v.x1} learners for ${v.y1} days. For how many days would it feed ${v.x2} learners?` },
  { relation: 'inverse', xUnit: 'taps', yUnit: 'minutes',
    make: (b) => { const x1 = b.rng.int(2, 6); return prop('inverse', x1, b.rng.pick([30, 40, 45, 60, 90, 120]), other(b, 2, 8, x1), 'taps', 'minutes'); },
    story: (p, place, v) => `At a school in ${place}, ${p.name} empties a large water tank into jerrycans. With ${v.x1} taps open, the tank empties in ${v.y1} minutes. ${PROPORTION_HINT.inverse} All the taps let out water at the same rate. How long would it take with ${v.x2} taps open?`,
    short: (v) => `With ${v.x1} identical taps open, a tank empties in ${v.y1} minutes. How long would it take with ${v.x2} taps open?` },
  { relation: 'inverse', xUnit: 'metres', yUnit: 'metres',
    make: (b) => { const area = b.rng.pick([36, 48, 60, 72, 96, 120]); const sides = Array.from({ length: area }, (_, i) => i + 1).filter((s) => area % s === 0 && s > 1 && s < area); const x1 = b.rng.pick(sides); return prop('inverse', x1, area / x1, b.rng.pick(sides.filter((s) => s !== x1)), 'metres', 'metres'); },
    story: (p, place, v) => `${p.name} is planning vegetable beds at a school garden in ${place}. Every bed must have the same area, because the manure is shared equally between the beds. One bed is ${v.x1} m long and ${v.y1} m wide. ${PROPORTION_HINT.inverse} If another bed is ${v.x2} m long, how wide must it be?`,
    short: (v) => `Rectangular beds all have the same area. One bed is ${v.x1} m long and ${v.y1} m wide. Another bed is ${v.x2} m long. Find its width.` },
  { relation: 'inverse', xUnit: 'members', yUnit: 'shillings',
    make: (b) => { const x1 = b.rng.int(10, 30); return prop('inverse', x1, b.rng.int(10, 50) * 5000, other(b, 10, 40, x1), 'members', 'shillings'); },
    story: (p, place, v) => `A savings group in ${place} shares its profit equally among its members. With ${v.x1} members, each member gets ${money(v.y1)}. ${PROPORTION_HINT.inverse} ${p.name}, the treasurer, asks how much each member would get if the group had ${v.x2} members.`,
    short: (v) => `A profit is shared equally. With ${v.x1} members, each member gets ${money(v.y1)}. How much would each member get if the same profit were shared among ${v.x2} members?` },
  { relation: 'inverse', xUnit: 'cooks', yUnit: 'minutes',
    make: (b) => { const x1 = b.rng.int(2, 5); return prop('inverse', x1, b.rng.pick([60, 90, 120, 150, 180]), other(b, 3, 8, x1), 'cooks', 'minutes'); },
    story: (p, place, v) => `${p.name} organises lunch for a church fundraising in ${place}. ${v.x1} cooks can prepare the food in ${v.y1} minutes. ${PROPORTION_HINT.inverse} All the cooks work at the same rate. How long would ${v.x2} cooks take?`,
    short: (v) => `${v.x1} cooks can prepare a meal in ${v.y1} minutes. Working at the same rate, how long would ${v.x2} cooks take?` },
];
function proportionGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'proportion', PROPORTION_FRAMES);
  const value = checked(() => frame.make(build));
  return { body: task(value), story: frame.story(build.cast.person(), build.cast.place(), value) };
}
function proportionShortPrompt(body: QuestionBody): string | undefined {
  if (body.kind !== 'math-task' || body.task.skill !== 'proportion') return undefined;
  const value = body.task;
  return PROPORTION_FRAMES.find((frame) => frame.relation === value.relation && frame.xUnit === value.xUnit && frame.yUnit === value.yUnit)?.short(value);
}
function proportionExtended(build: Build): ExtendedItem {
  const cook = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const group = build.rng.pick([20, 25, 40, 50]); const flour = build.rng.int(2, 5); const sugar = build.rng.int(1, 3);
    const learners = group * build.rng.int(6, 16);
    if (flour === sugar) return null;
    const flourPrice = build.rng.int(30, 38) * 100; const sugarPrice = build.rng.int(45, 55) * 100;
    const cooks = build.rng.int(2, 4); const time = build.rng.pick([90, 120, 150, 180]); const more = other(build, cooks + 1, 6, cooks);
    const needFlour = prop('direct', group, flour, learners, 'learners', 'kilograms'); const needSugar = prop('direct', group, sugar, learners, 'learners', 'kilograms');
    const cooking = prop('inverse', cooks, time, more, 'cooks', 'minutes');
    if (![needFlour, needSugar, cooking].every(ok) || answerOf(cooking).includes('.')) return null;
    const cost = num(needFlour) * flourPrice + num(needSugar) * sugarPrice;
    const budget = Math.round(cost * (1 + build.rng.pick([-1, 1]) * build.rng.int(8, 15) / 100) / 10_000) * 10_000;
    if (Math.abs(budget - cost) < 0.05 * cost) return null;
    return { title: `Porridge for sports day in ${place}`, facts: [group, flour, sugar, learners, flourPrice, sugarPrice, budget, cooks, time, more],
      situation: `${cook.name} is the head cook at a boarding school in ${place}. For every ${group} learners, the porridge recipe uses ${flour} kg of maize flour and ${sugar} kg of sugar. On sports day, ${learners} learners will eat porridge. Maize flour costs ${money(flourPrice)} per kilogram and sugar costs ${money(sugarPrice)} per kilogram. The school has set aside ${money(budget)} for the porridge. On a normal day, ${cooks} cooks prepare the porridge in ${time} minutes; on sports day, ${more} cooks will work at the same rate. ${cook.name} needs to know how long the cooking will take and whether the money set aside is enough.`,
      parts: [
        { body: task(needFlour), prompt: 'How many kilograms of maize flour are needed on sports day?' },
        { body: task(needSugar), prompt: 'How many kilograms of sugar are needed on sports day?' },
        { body: task(cooking), prompt: `How long will ${more} cooks take to prepare the porridge?` },
        { body: open(`Flour: ${answerOf(needFlour)} × ${fmt(flourPrice)} = ${fmt(num(needFlour) * flourPrice)} shillings. Sugar: ${answerOf(needSugar)} × ${fmt(sugarPrice)} = ${fmt(num(needSugar) * sugarPrice)} shillings.\nTotal cost = ${fmt(cost)} shillings.\n${budget >= cost ? `${fmt(budget)} ≥ ${fmt(cost)}, so the money is enough, with ${fmt(budget - cost)} shillings left.` : `${fmt(budget)} < ${fmt(cost)}, so the money is not enough; the school must add ${fmt(cost - budget)} shillings.`}\nAward scores for each cost, the total and clear advice.`),
          prompt: `Advise ${cook.name} whether the money set aside is enough for the flour and sugar. Support your advice with calculations.` },
      ] };
  }, 'a recipe item');
}
function proportionExtendedAlt(build: Build): ExtendedItem {
  const contractor = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const builders = build.rng.int(4, 8); const days = build.rng.int(12, 30); const work = builders * days;
    const deadline = build.rng.int(Math.ceil(days / 2), days - 2);
    if (work % deadline !== 0) return null;
    const needed = work / deadline;
    const team = build.rng.pick(Array.from({ length: 12 }, (_, i) => i + 3).filter((size) => work % size === 0 && size !== builders && size !== needed));
    if (team === undefined) return null;
    const wage = build.rng.int(20, 40) * 1000; const transport = build.rng.int(5, 20) * 5000;
    const extraCost = (needed - builders) * transport;
    const bonus = Math.round(extraCost * build.rng.pick([0.5, 0.6, 1.5, 2, 2.5]) / 10_000) * 10_000;
    if (bonus <= 0 || Math.abs(bonus - extraCost) < 0.2 * extraCost) return null;
    const hire = bonus > extraCost;
    return { title: `Finishing a wall on time in ${place}`, facts: [builders, days, deadline, wage, transport, bonus],
      situation: `${contractor.name}, a building contractor in ${place}, has a contract to build a wall around a school compound. A team of ${builders} builders would take ${days} days to finish it. The school wants the wall finished in ${deadline} days, before the new term begins. Each builder is paid ${money(wage)} per day. Every extra builder that ${contractor.name} hires needs a one-off payment of ${money(transport)} for transport and tools. The school will pay a bonus of ${money(bonus)} if the wall is finished within ${deadline} days. ${contractor.name} must decide whether to hire more builders.`,
      parts: [
        { body: task(prop('inverse', days, builders, deadline, 'days', 'builders')), prompt: `How many builders are needed to finish the wall in ${deadline} days?` },
        { body: task(prop('inverse', builders, days, team, 'builders', 'days')), prompt: `How many days would ${team} builders take?` },
        { body: open(`${builders} builders × ${days} days = ${work} builder-days, and ${needed} builders × ${deadline} days = ${work} builder-days.\nWage bill = ${work} × ${fmt(wage)} = ${fmt(work * wage)} shillings in both cases.\nAward scores for the builder-days, the wage bill and the conclusion that it does not change.`),
          prompt: `Show that the total wage bill is the same for ${builders} builders working ${days} days as for ${needed} builders working ${deadline} days.` },
        { body: open(`Extra builders = ${needed} − ${builders} = ${needed - builders}; one-off cost = ${needed - builders} × ${fmt(transport)} = ${fmt(extraCost)} shillings. The wage bill does not change.\n${hire ? `The bonus of ${fmt(bonus)} is more than ${fmt(extraCost)}, so ${contractor.name} should hire the extra builders and gains ${fmt(bonus - extraCost)} shillings.` : `The bonus of ${fmt(bonus)} is less than ${fmt(extraCost)}, so hiring extra builders loses ${fmt(extraCost - bonus)} shillings; ${contractor.name} should not hire them unless finishing early matters for other reasons.`}\nAccept either decision when the reason follows from correct figures.`),
          prompt: `Advise ${contractor.name} whether to hire the extra builders. Support your advice with calculations.` },
      ] };
  }, 'a building item');
}

/* ---------- builder ---------- */

const BUILDERS: Record<string, { guided(build: Build, index: number): GuidedItem; extended(build: Build): ExtendedItem; extendedAlt(build: Build): ExtendedItem }> = {
  'BUS3-A': { guided: percentGuided, extended: percentExtended, extendedAlt: percentExtendedAlt },
  'BUS3-C': { guided: valueGuided, extended: valueExtended, extendedAlt: valueExtendedAlt },
  'BUS3-E': { guided: hireGuided, extended: hireExtended, extendedAlt: hireExtendedAlt },
  'BUS3-G': { guided: taxGuided, extended: taxExtended, extendedAlt: taxExtendedAlt },
  'RATIO-B': { guided: proportionGuided, extended: proportionExtended, extendedAlt: proportionExtendedAlt },
};
function builderFor(build: Build) {
  const builder = BUILDERS[outcome(build)];
  if (!builder) throw new Error(`No builder for ${build.objectiveId}.`);
  return builder;
}

export const s3bBusinessBuilder: TopicBuilder = {
  guided: (build, index) => builderFor(build).guided(build, index),
  extended: (build) => builderFor(build).extended(build),
  extendedAlt: (build) => builderFor(build).extendedAlt(build),
  shortPrompt: proportionShortPrompt,
};

/** Explanations for the learning guide, one per skill (simple English, one idea at a time). */
export const S3B_EXPLANATIONS: Record<S3BTask['skill'], string> = {
  'percent-change': 'A multiplier is one number that makes a percentage change in a single step. An increase of 5% keeps 100% and adds 5%, so the multiplier is 105 ÷ 100 = 1.05. A decrease of 20% leaves 80%, so the multiplier is 0.8. For one change after another, multiply the multipliers. To find the amount before a change, divide by the multiplier.',
  depreciation: 'Depreciation is a fall in value over time, as with a motorcycle or a computer. Appreciation is a rise in value over time, as with land in a growing town. Per annum means each year. Each year the change is a percentage of the value at the start of that year, so multiply by the yearly multiplier once for each year.',
  'hire-purchase': 'Hire purchase lets a buyer take an item home before paying for all of it. The buyer pays a deposit (a first part payment) and then instalments (equal regular payments). The hire purchase price is the deposit plus all the instalments. The extra paid above the cash price is the cost of buying on credit.',
  'income-tax': 'Income tax is a part of a worker’s income paid to the government. Taxable income is the gross income minus any tax-free allowances. A tax band is a range of income taxed at one rate. Split the taxable income into the bands, find the tax on each part, and add. The bands in these questions are examples for practice, not the current national rates.',
  proportion: 'Direct proportion: two quantities change by the same factor, so if one doubles, the other doubles. Inverse proportion: when one quantity is multiplied by a number, the other is divided by it, so their product stays the same. More workers on the same job means fewer days.',
};

/** Steps and common mistakes for each outcome, keyed by outcome code such as 'BUS3-A'. */
export const s3bBusinessNotes: Record<string, SkillNote> = {
  'BUS3-A': {
    steps: ['Write each percentage change as a multiplier: an increase of r% gives 1 + r/100 and a decrease of r% gives 1 − r/100.', 'For one change after another, multiply the multipliers to get one overall multiplier.', 'Multiply the original amount by the multiplier to get the new amount, or divide the new amount by it to get the original.', 'Read the overall change from the multiplier: 1.08 means an 8% increase and 0.96 means a 4% decrease.'],
    mistakes: ['Adding the percentages: a 20% increase followed by a 10% decrease is an 8% increase, not 10%.', 'Taking a percentage of the new amount when you want the original; divide by the multiplier instead.', 'Writing the multiplier for a 5% increase as 1.5 instead of 1.05.'],
  },
  'BUS3-C': {
    steps: ['Decide whether the value falls (depreciation) or rises (appreciation).', 'Write the yearly multiplier: 1 − r/100 for depreciation, 1 + r/100 for appreciation.', 'Multiply the starting value by the multiplier once for each year.', 'For the total depreciation or appreciation, find the difference between the starting value and the final value.'],
    mistakes: ['Taking off the same amount every year instead of a percentage of the new value each year.', 'Giving the final value when the question asks for the total depreciation, or the other way round.'],
  },
  'BUS3-E': {
    steps: ['Find the deposit as a percentage of the cash price.', 'Find the total of the instalments: the number of instalments × each instalment, or the balance plus the interest.', 'Hire purchase price = deposit + all the instalments.', 'Extra paid = hire purchase price − cash price.'],
    mistakes: ['Forgetting to add the deposit to the instalments.', 'Charging interest on the whole cash price instead of the balance after the deposit.', 'Dividing by the wrong number of instalments.'],
  },
  'BUS3-G': {
    steps: ['Find the taxable income: gross income minus tax-free allowances.', 'Split the taxable income into the bands, from the lowest band upwards.', 'Find the tax on each part at the rate for its band.', 'Add the taxes from all the bands. Income after tax = gross income − income tax.'],
    mistakes: ['Taxing the whole income at the highest rate it reaches.', 'Using the band limit instead of the width of the band (the next 150,000 shillings, not 350,000 shillings).', 'Forgetting to take away the tax-free allowances first.'],
  },
  'RATIO-B': {
    steps: ['Decide whether the quantities are in direct proportion (both grow together) or inverse proportion (one grows as the other falls).', 'Direct: multiply the known value by the new amount and divide by the old amount.', 'Inverse: multiply the two known values to get the constant product, then divide by the new amount.', 'Check that the answer is sensible: more workers should take fewer days.'],
    mistakes: ['Using direct proportion for workers and days, so more workers seem to take longer.', 'Giving a fraction of a person; the number of workers or learners must be whole.'],
  },
};

const SYLLABUS = (topic: string) => `NCDC Mathematics syllabus (2019), Senior 3 ${topic}, suggested learning activities`;
/** Topic explanation for ratio and proportion, in the textbook-specification order (see topic-notes.ts). */
export const s3bTopicNotes: Record<'ratio', TopicNote> = {
  ratio: {
    keyWords: [
      { term: 'Ratio', meaning: 'A comparison of two quantities of the same kind, such as 2 kg of sugar to 5 kg of flour, written 2 : 5.' },
      { term: 'Proportion', meaning: 'A relationship between two quantities that change together in a fixed way.' },
      { term: 'Direct proportion', meaning: 'Both quantities change by the same factor: twice as many learners need twice as much flour.' },
      { term: 'Inverse proportion', meaning: 'One quantity goes up as the other goes down, and their product stays the same: twice as many builders take half the time.' },
      { term: 'Constant of proportion', meaning: 'The number that stays the same: y ÷ x in direct proportion, or x × y in inverse proportion.' },
    ],
    startingPoint: 'You already scale recipes and prices in daily life: if one chapati needs a little flour, ten chapatis need ten times as much. Some quantities work the other way. If more people share the same job, each person works for a shorter time. Proportion helps you decide which way two quantities change, and by how much.',
    summary: ['Direct proportion: y ÷ x stays the same, so y₂ = y₁ × x₂ ÷ x₁.', 'Inverse proportion: x × y stays the same, so y₂ = x₁ × y₁ ÷ x₂.', 'Decide which kind before calculating, and check that the answer makes sense.', 'Counts of people or objects must be whole numbers.'],
    teacher: { opening: 'Ask groups to scale a simple recipe for the whole class, then ask how long a job such as sweeping the compound takes with more learners. Let learners explain why one answer grows and the other shrinks before naming direct and inverse proportion.', source: SYLLABUS('Ratio and proportion') },
  },
};
/** Extra key words for the business mathematics topic, merged with the compound interest and currency words. */
export const s3bBusinessKeyWords = [
  { term: 'Multiplier', meaning: 'The single number that makes a percentage change: 1.05 for a 5% increase and 0.8 for a 20% decrease.' },
  { term: 'Depreciation and appreciation', meaning: 'A fall in value over time (depreciation) or a rise in value over time (appreciation).' },
  { term: 'Hire purchase', meaning: 'Buying with a deposit now and instalments later; the hire purchase price is usually more than the cash price.' },
  { term: 'Tax band', meaning: 'A range of taxable income that is taxed at one rate.' },
];

/* ---------- Situations of Integration ---------- */

const COMMON = {
  interpretation: ['Identifies what the task asks for and who the work is for.', 'Picks out the correct facts from the scenario.'],
  coherence: ['Steps follow a logical order with clear working.', 'Gives a complete answer with a conclusion or advice.'],
  excellence: ['Work is neat and organised, with units, labels and a clear final answer.'],
};
const indicators = (resources: string[]): IntegrationItem['indicators'] => ({ interpretation: COMMON.interpretation, resources, coherence: COMMON.coherence, excellence: COMMON.excellence });

/** Situations of Integration for the business mathematics skills of these outcomes (by skill) and ratio (by topic). */
export const s3bSkillIntegration: Record<'percent-change' | 'depreciation' | 'hire-purchase' | 'income-tax', (build: Build) => IntegrationItem> = {
  'percent-change': (build) => retry(() => {
    const place = build.cast.place(); const manager = build.cast.person();
    const rise = build.rng.pick([10, 20, 25]); const cut = build.rng.pick([5, 10, 20]);
    const items = [{ name: 'a plate of rice and beans', price: build.rng.int(20, 35) * 100 }, { name: 'a cup of porridge', price: build.rng.int(4, 8) * 100 }, { name: 'a chapati', price: build.rng.int(5, 10) * 100 }];
    const after = items.map((item) => ({ ...item, january: num(pc(item.price, 'shillings', [up(rise)], 'new-value')), june: pc(item.price, 'shillings', [up(rise), down(cut)], 'new-value') }));
    if (!after.every((item) => ok(item.june))) return null;
    const plate = after[0]; if (!plate) return null;
    const limit = Math.round(num(plate.june) * (1 + build.rng.pick([-1, 1]) * 0.08) / 100) * 100;
    if (Math.abs(limit - num(plate.june)) < 100) return null;
    return { title: `A new price list for a school canteen in ${place}`,
      scenario: `${manager.name} manages the canteen at a secondary school in ${place}. The suppliers have raised their prices, so the canteen must raise its prices too. Later in the year, the school board will ask for a discount for learners. ${manager.name} wants a clear price list for each period. Current prices: ${after.map((item) => `${item.name} ${money(item.price)}`).join('; ')}. In January, every price rises by ${rise}%. In June, the board asks for a discount of ${cut}% on the January prices. Parents have asked that a plate of rice and beans should cost no more than ${money(limit)} after June.`,
      support: 'Write each percentage change as a multiplier.',
      resources: 'Knowledge of percentage increase and decrease, multipliers and combining multipliers.',
      task: `Prepare the January and June price lists for ${manager.name} using multipliers. Find the overall percentage change from the current prices to the June prices, and advise whether the parents' request is met.`,
      guide: `January multiplier ${mult([up(rise)])}; June multiplier ${mult([down(cut)])}; overall ${mult([up(rise), down(cut)])} (${answerOf(pc(0, 'shillings', [up(rise), down(cut)], 'overall'))}).\n${after.map((item) => `${item.name}: ${fmt(item.price)} → ${fmt(item.january)} → ${fmt(num(item.june))} shillings.`).join('\n')}\n${num(plate.june) <= limit ? `The plate costs ${fmt(num(plate.june))} shillings, within the limit of ${fmt(limit)}.` : `The plate costs ${fmt(num(plate.june))} shillings, more than the limit of ${fmt(limit)}, so a bigger discount is needed.`}`,
      indicators: indicators(['Writes correct multipliers for the increase and the decrease.', 'Combines multipliers and applies them correctly to every price.']) };
  }, 'a canteen price list'),
  depreciation: (build) => retry(() => {
    const place = build.cast.place(); const chair = build.cast.person();
    const old = dep(build.rng.int(40, 70) * 1_000_000, build.rng.pick([15, 20]), 2, 'depreciation', 'value');
    const fresh = dep(build.rng.int(110, 150) * 1_000_000, build.rng.pick([5, 10]), 2, 'appreciation', 'value');
    const savings = build.rng.int(30, 60) * 1_000_000; const yearly = build.rng.int(10, 25) * 1_000_000;
    const gapNow = fresh.value - old.value; const gapLater = num(fresh) - num(old);
    const now = savings >= gapNow; const later = savings + 2 * yearly >= gapLater;
    if (now === later || Math.abs(savings - gapNow) < 3_000_000 || Math.abs(savings + 2 * yearly - gapLater) < 3_000_000) return null;
    return { title: `Replacing a minibus in ${place}`,
      scenario: `A transport cooperative in ${place} runs an old minibus. ${chair.name}, the chairperson, must decide whether to sell it and buy a new minibus now, or wait for two years. The members want advice based on clear calculations. The old minibus is worth ${money(old.value)} now, and its value depreciates at ${old.rate}% per annum. A new minibus costs ${money(fresh.value)} now, and its price rises (appreciates) at ${fresh.rate}% per annum. The cooperative has savings of ${money(savings)} and can add ${money(yearly)} each year. The old minibus would be sold to help pay for the new one.`,
      support: 'Work out each value one year at a time.',
      resources: 'Knowledge of depreciation, appreciation and multipliers.',
      task: `Find the value of the old minibus and the price of a new one in two years. Work out how much money is needed now and in two years, and advise ${chair.name} when the cooperative should replace the minibus.`,
      guide: `Now: needed ${fmt(fresh.value)} − ${fmt(old.value)} = ${fmt(gapNow)} shillings; savings ${fmt(savings)} (${now ? 'enough' : 'not enough'}).\nIn two years: old minibus ${fmt(num(old))}; new minibus ${fmt(num(fresh))}; needed ${fmt(gapLater)}; savings ${fmt(savings + 2 * yearly)} (${later ? 'enough' : 'not enough'}).\n${now ? 'The cooperative can replace the minibus now.' : later ? 'The cooperative should wait two years.' : 'The cooperative cannot afford a new minibus in either case and should save more.'} Accept other advice supported by these figures.`,
      indicators: indicators(['Applies depreciation and appreciation multipliers for two years.', 'Compares the money needed with the savings at both times.']) };
  }, 'a minibus plan'),
  'hire-purchase': (build) => retry(() => {
    const place = build.cast.place(); const parent = build.cast.person();
    const cash = build.rng.int(8, 20) * 100_000; const depositPercent = build.rng.pick([10, 20]); const count = build.rng.pick([24, 30, 36]);
    const plan = hp(cash, depositPercent, count, 'total', { instalment: instalmentFor(cash, depositPercent, count, build.rng.int(20, 40)) });
    if (!ok(plan)) return null;
    const paraffin = Math.round(plan.instalment * build.rng.pick([0.7, 0.8, 1.2, 1.3]) / 1000) * 1000;
    if (Math.abs(paraffin - plan.instalment) < 5000) return null;
    const total = num(plan);
    return { title: `A solar system for a family in ${place}`,
      scenario: `${parent.name}'s family lives in a village near ${place} with no electricity. Each month they buy paraffin for lamps and pay to charge their phones at a shop. A solar company offers a solar home system on hire purchase, and ${parent.name} wants advice before signing. Cash price: ${money(cash)}. Hire purchase: a deposit of ${depositPercent}% of the cash price and ${count} monthly instalments of ${money(plan.instalment)}. The family now spends ${money(paraffin)} a month on paraffin and phone charging, which the solar system would replace.`,
      support: 'The hire purchase price is the deposit plus all the instalments.',
      resources: 'Knowledge of hire purchase, deposits and instalments.',
      task: `Find the hire purchase price and how much more it is than the cash price. Compare each instalment with what the family spends now, and advise ${parent.name} whether to buy the system on hire purchase.`,
      guide: `Deposit = ${fmt((cash * depositPercent) / 100)}; instalments = ${count} × ${fmt(plan.instalment)} = ${fmt(count * plan.instalment)}; hire purchase price = ${fmt(total)} shillings, which is ${fmt(total - cash)} shillings more than cash.\nMonthly: instalment ${fmt(plan.instalment)} against ${fmt(paraffin)} spent now: ${paraffin >= plan.instalment ? `the instalment is ${fmt(paraffin - plan.instalment)} less, so the family can pay it from what it already spends` : `the family must find ${fmt(plan.instalment - paraffin)} more each month`}.\nAccept reasoned advice supported by these figures.`,
      indicators: indicators(['Calculates the deposit, the instalments and the hire purchase price.', 'Compares the monthly instalment with current spending to support the advice.']) };
  }, 'a solar system plan'),
  'income-tax': (build) => retry(() => {
    const place = build.cast.place(); const worker = build.cast.person();
    const bands = build.rng.pick(BAND_SETS.slice(0, 4)); const allowance = build.rng.int(5, 15) * 10_000;
    const salary = build.rng.int(80, 150) * 10_000 + allowance;
    const pay = tax(salary, allowance, bands, 'tax');
    if (!ok(pay)) return null;
    const net = salary - num(pay); const spending = build.rng.int(40, 70) * 10_000; const loan = build.rng.int(10, 30) * 10_000;
    if (Math.abs(net - spending - loan) < 30_000) return null;
    return { title: `A monthly budget in ${place}`,
      scenario: `${worker.name}, a clinical officer in ${place}, wants to take a loan to build a house. The loan would be repaid in equal monthly amounts. ${worker.name} needs to know how much of the salary is left after income tax and the family's usual spending. Gross salary: ${money(salary)} a month, including a tax-free allowance of ${money(allowance)}. ${taxBandsText(bands.limits, bands.rates)} Usual spending: ${money(spending)} a month. Loan repayment: ${money(loan)} a month.`,
      support: 'Subtract the tax-free allowance before you apply the tax bands.',
      resources: 'Knowledge of taxable income, income tax bands and budgeting.',
      task: `Find ${worker.name}'s taxable income, income tax and income after tax. Advise whether the family can afford the loan repayment each month.`,
      guide: `Taxable income = ${fmt(salary)} − ${fmt(allowance)} = ${fmt(salary - allowance)}. Income tax = ${fmt(num(pay))} shillings.\nAfter tax = ${fmt(net)}; after spending = ${fmt(net - spending)} shillings.\n${net - spending >= loan ? `This covers the repayment of ${fmt(loan)}, leaving ${fmt(net - spending - loan)} shillings.` : `This is ${fmt(loan - (net - spending))} shillings short of the repayment of ${fmt(loan)}, so the loan is not affordable without cutting spending.`}`,
      indicators: indicators(['Finds the taxable income and taxes each band at its rate.', 'Uses income after tax and spending to judge the loan.']) };
  }, 'a monthly budget'),
};

export const s3bTopicIntegration: Record<'ratio', (build: Build) => IntegrationItem> = {
  ratio: (build) => retry(() => {
    const place = build.cast.place(); const host = build.cast.person();
    const group = build.rng.pick([20, 25, 50]); const rice = build.rng.int(2, 4); const beans = build.rng.int(1, 3); const guests = group * build.rng.int(8, 16);
    const ricePrice = build.rng.int(40, 50) * 100; const beansPrice = build.rng.int(45, 60) * 100;
    const cooks = build.rng.int(3, 4); const hours = build.rng.pick([6, 8]); const deadline = build.rng.pick([3, 4]);
    const needRice = prop('direct', group, rice, guests, 'learners', 'kilograms'); const needBeans = prop('direct', group, beans, guests, 'learners', 'kilograms');
    const needCooks = prop('inverse', hours, cooks, deadline, 'hours', 'cooks');
    if (![needRice, needBeans, needCooks].every(ok)) return null;
    const cost = num(needRice) * ricePrice + num(needBeans) * beansPrice;
    const budget = Math.round(cost * (1 + build.rng.pick([-1, 1]) * build.rng.int(8, 15) / 100) / 10_000) * 10_000;
    if (Math.abs(budget - cost) < 0.05 * cost) return null;
    return { title: `Food for a community day in ${place}`,
      scenario: `${host.name} is organising a community clean-up day in ${place}, with a meal for everyone who comes. ${host.name} must plan how much food to buy, check the budget and decide how many cooks to invite so that the food is ready on time. For every ${group} people, the cooks use ${rice} kg of rice and ${beans} kg of beans. ${guests} people are expected. Rice costs ${money(ricePrice)} per kilogram and beans cost ${money(beansPrice)} per kilogram. The food budget is ${money(budget)}. ${cooks} cooks take ${hours} hours to cook the food; it must be ready in ${deadline} hours.`,
      support: 'Work out how many groups of people are expected. More cooks finish the same work in less time.',
      resources: 'Knowledge of direct and inverse proportion and money calculations.',
      task: `Work out how much rice and beans to buy and what they cost. Find how many cooks are needed to finish in ${deadline} hours, and advise ${host.name} whether the budget is enough.`,
      guide: `Rice = ${rice} × ${guests} ÷ ${group} = ${answerOf(needRice)} kg; beans = ${answerOf(needBeans)} kg.\nCost = ${answerOf(needRice)} × ${fmt(ricePrice)} + ${answerOf(needBeans)} × ${fmt(beansPrice)} = ${fmt(cost)} shillings; budget ${fmt(budget)} (${budget >= cost ? `enough, ${fmt(budget - cost)} left` : `${fmt(cost - budget)} short`}).\nCooks: ${cooks} × ${hours} = ${cooks * hours} cook-hours; ${cooks * hours} ÷ ${deadline} = ${answerOf(needCooks)} cooks.`,
      indicators: indicators(['Scales the quantities in direct proportion to the number of people.', 'Uses inverse proportion for the number of cooks.']) };
  }, 'a community meal plan'),
};
