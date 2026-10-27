import { businessCasePrompt, businessCaseStory, clockText, type BusinessCaseStudy, type MathTask } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { BUSINESSES, EVENTS, INSTITUTIONS, ROLES } from '../settings.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

const fmt = (value: number) => value.toLocaleString('en-UG');
const money = (value: number) => `${fmt(value)} shillings`;
const task = (value: MathTask): QuestionBody => ({ kind: 'math-task', task: value });
type BusinessOperation = Extract<MathTask, { skill: 'business' }>['operation'];
const BUS_A_OPERATIONS = ['profit', 'loss', 'commission', 'discount', 'insurance'] as const;

function amount(build: Build, low: number, high: number, step = 1000): number {
  return build.rng.int(Math.ceil(low / step), Math.floor(high / step)) * step;
}
function years(value: number): string { return `${value} ${value === 1 ? 'year' : 'years'}`; }
/** A round limit clearly above or below `value` (by a tenth of it, and at least 2), so a decision never rests on rounding. */
function clearTarget(value: number, above: boolean, step = 1): number {
  const gap = Math.max(2, Math.ceil(Math.abs(value) / 10));
  const below = Math.floor((value - gap) / step) * step;
  return above || below < Math.max(step, 2) ? Math.ceil((value + gap) / step) * step : below;
}

function businessTask(build: Build, operation: BusinessOperation, loss = false): Extract<MathTask, { skill: 'business' }> {
  const scale = [1, 3, 8][build.level] ?? 3;
  const cost = amount(build, 20_000 * scale, 80_000 * scale);
  const expenses = operation === 'profit-percent' ? 0 : amount(build, 2000, 6000 * scale);
  const rate = build.rng.pick(build.level === 0 ? [5, 10, 20] : [5, 10, 12, 15, 20, 25]);
  const percent = build.rng.pick([10, 20, 25, 40, 50]);
  const sellingPrice = operation === 'loss' ? cost + expenses - amount(build, 2000, 4000 * scale)
    : operation === 'profit-percent' ? cost * (loss ? 100 - percent : 100 + percent) / 100
      : cost + expenses + amount(build, 4000, 12_000 * scale);
  return { skill: 'business', operation, cost, expenses, sellingPrice, rate, years: build.rng.int(1, [3, 5, 8][build.level] ?? 5) };
}

type BusinessValue = Extract<MathTask, { skill: 'business' }>;
type BusinessFrame = (p: Character, place: string, v: BusinessValue) => string;
const he = (p: Character) => capitalise(p.he);
const outcome = (v: BusinessValue) => v.sellingPrice < v.cost ? 'loss' : 'profit';

/** Settings for each business calculation. Each one ends with its own question. */
const BUSINESS_FRAMES: Record<BusinessOperation, readonly BusinessFrame[]> = {
  profit: [
    (p, place, v) => `${p.name} buys sacks of Irish potatoes for ${money(v.cost)} at a market in ${place} and pays ${money(v.expenses)} to transport them. ${he(p)} sells all the potatoes for ${money(v.sellingPrice)}. Find ${p.his} profit.`,
    (p, place, v) => `${p.name} buys a second-hand bicycle in ${place} for ${money(v.cost)} and spends ${money(v.expenses)} repairing it. ${he(p)} sells it for ${money(v.sellingPrice)}. Find the profit.`,
    (p, place, v) => `${p.name} buys bunches of matooke for ${money(v.cost)} near ${place} and pays ${money(v.expenses)} for a boda boda to carry them. ${he(p)} sells them all for ${money(v.sellingPrice)}. Find the profit.`,
    (p, place, v) => `${p.name} buys school uniforms for ${money(v.cost)} in ${place} and pays ${money(v.expenses)} for a stall. ${he(p)} sells them all for ${money(v.sellingPrice)}. Find the profit.`,
    (p, place, v) => `${p.name} buys chickens for ${money(v.cost)} near ${place} and spends ${money(v.expenses)} on feed. ${he(p)} sells them for ${money(v.sellingPrice)}. Find the profit.`,
  ],
  loss: [
    (p, place, v) => `${p.name} buys tomatoes for ${money(v.cost)} at a market in ${place} and pays ${money(v.expenses)} for transport. Some go bad, so ${p.he} sells the rest for only ${money(v.sellingPrice)}. Find ${p.his} loss.`,
    (p, place, v) => `${p.name} buys a phone for ${money(v.cost)} in ${place} and pays ${money(v.expenses)} to repair the screen. ${he(p)} later sells it for ${money(v.sellingPrice)}. Find the loss.`,
    (p, place, v) => `${p.name} buys fish for ${money(v.cost)} at a landing site near ${place} and spends ${money(v.expenses)} on ice. Power cuts spoil some fish, and ${p.he} sells the rest for ${money(v.sellingPrice)}. Find the loss.`,
    (p, place, v) => `${p.name} buys pineapples for ${money(v.cost)} near ${place} and pays ${money(v.expenses)} for transport. Heavy rain keeps buyers away, and ${p.he} sells them for ${money(v.sellingPrice)}. Find the loss.`,
    (p, place, v) => `${p.name} buys bags of charcoal for ${money(v.cost)} in ${place} and pays ${money(v.expenses)} in market dues. ${he(p)} sells them for ${money(v.sellingPrice)}. Find the loss.`,
  ],
  commission: [
    (p, place, v) => `${p.name} is a sales agent in ${place}. ${he(p)} sells a motorcycle for a client for ${money(v.cost)} and is paid a commission of ${v.rate}% of the price. How much commission does ${p.he} earn?`,
    (p, place, v) => `${p.name} is a land broker in ${place}. ${he(p)} sells a small plot for ${money(v.cost)} and earns a commission of ${v.rate}%. Find the commission.`,
    (p, place, v) => `${p.name} sells cattle for farmers at a market near ${place}. One sale is ${money(v.cost)}, and ${p.he} keeps ${v.rate}% as commission. Find the commission.`,
  ],
  discount: [
    (p, place, v) => `A shop in ${place} marks a school bag at ${money(v.cost)}. In the back-to-school sale it gives a discount of ${v.rate}%. ${p.name} wants to know how much is taken off. Find the discount.`,
    (p, place, v) => `${p.name} wants a radio marked at ${money(v.cost)} in a shop in ${place}. The shopkeeper offers a discount of ${v.rate}% for cash. Find the discount.`,
    (p, place, v) => `A hardware shop in ${place} marks a wheelbarrow at ${money(v.cost)} and gives ${p.name} a discount of ${v.rate}%. Find the discount.`,
  ],
  insurance: [
    (p, place, v) => `${p.name} owns a hardware shop in ${place} and insures ${p.his} stock, worth ${money(v.cost)}. The premium is ${v.rate}% of the value each year. Find the premium.`,
    (p, place, v) => `${p.name} insures a taxi worth ${money(v.cost)} in ${place}. The insurance company charges ${v.rate}% of the value each year. Find the premium.`,
    (p, place, v) => `${p.name} insures ${p.his} crops near ${place}, valued at ${money(v.cost)}. The premium rate is ${v.rate}%. Find the premium.`,
  ],
  'profit-percent': [
    (p, place, v) => `${p.name} keeps goats near ${place}. At the start of the year ${p.he} paid ${money(v.cost)} for a young goat. In December a buyer offered ${money(v.sellingPrice)} for it, and ${p.name} agreed. Find ${p.his} percentage profit or loss.`,
    (p, place, v) => `When ${p.name} opened a tailoring shop in ${place}, the sewing machine cost ${money(v.cost)}. Two years later ${p.he} bought a bigger machine and sold the old one for ${money(v.sellingPrice)}. What was the percentage profit or loss on the old machine?`,
    (p, place, v) => `Beans are cheap at harvest time near ${place}. ${p.name} buys a sack for ${money(v.cost)} and stores it carefully. Three months later ${p.he} sells the sack in town for ${money(v.sellingPrice)}. Work out the percentage profit or loss.`,
    (p, place, v) => `A used phone at a shop in ${place} was bought by the shop for ${money(v.cost)}. The shop sold it to ${p.name} for ${money(v.sellingPrice)}. Calculate the shop's percentage profit or loss.`,
    (p, place, v) => `${p.name}'s family bought a calf near ${place} for ${money(v.cost)}. They looked after it for a year, then sold it at the cattle market for ${money(v.sellingPrice)}. Find the percentage profit or loss on the calf.`,
    (p, place, v) => `At the start of term, ${p.name} bought a box of storybooks in ${place} for ${money(v.cost)}. ${capitalise(p.he)} sold all the books to learners and collected ${money(v.sellingPrice)}. What percentage profit or loss did ${p.he} make?`,
    (p, place, v) => `Power came to ${p.name}'s village near ${place}, so ${p.he} no longer needed a solar panel. It had cost ${money(v.cost)}. A neighbour bought it for ${money(v.sellingPrice)}. Find the percentage profit or loss.`,
    (p, place, v) => `A lorry load of firewood costs ${p.name} ${money(v.cost)} near ${place}. ${capitalise(p.he)} cuts it into bundles and sells them all for ${money(v.sellingPrice)} in total. Calculate the percentage profit or loss.`,
    (p, place, v) => `A hostel in ${place} needs a mattress. ${p.name} has one that ${p.he} bought for ${money(v.cost)}, and the hostel pays ${money(v.sellingPrice)} for it. Find ${p.his} percentage profit or loss.`,
    (p, place, v) => `${p.name} paid ${money(v.cost)} for crates of eggs from a farm near ${place}. After selling every egg at the market, ${p.he} had ${money(v.sellingPrice)}. Work out the percentage profit or loss.`,
  ],
  'simple-interest': [
    (p, place, v) => `${p.name} joins a savings and credit cooperative (SACCO) in ${place} and saves ${money(v.cost)}. The SACCO pays simple interest at ${v.rate}% per annum. How much interest will ${p.he} earn in ${years(v.years)}?`,
    (p, place, v) => `To start a shop in ${place}, ${p.name} borrows ${money(v.cost)} from a bank. The bank charges simple interest at ${v.rate}% per annum. Find the interest ${p.he} pays over ${years(v.years)}.`,
    (p, place, v) => `A youth group in ${place} needs money for a poultry project. ${p.name} lends them ${money(v.cost)} at ${v.rate}% simple interest per annum. What interest will the group pay after ${years(v.years)}?`,
    (p, place, v) => `${p.name} puts ${money(v.cost)} on a fixed deposit at a bank in ${place}. The deposit earns ${v.rate}% simple interest per annum and is kept for ${years(v.years)}. Calculate the interest.`,
    (p, place, v) => `${p.name} wants a cow for milk. A village savings group in ${place} lends ${p.him} ${money(v.cost)} at ${v.rate}% per annum simple interest. Find the interest due after ${years(v.years)}.`,
    (p, place, v) => `Every term ${p.name} worries about school fees, so ${p.he} saves ${money(v.cost)} with a microfinance company in ${place}. It pays ${v.rate}% per annum simple interest. How much interest is earned in ${years(v.years)}?`,
    (p, place, v) => `A boda boda costs more than ${p.name} has, so ${p.he} borrows ${money(v.cost)} in ${place}. The lender charges ${v.rate}% per annum simple interest for ${years(v.years)}. Work out the interest.`,
    (p, place, v) => `The farmers' cooperative in ${place} lends ${p.name} ${money(v.cost)} to buy fertiliser. The rate is ${v.rate}% per annum simple interest, and the loan lasts ${years(v.years)}. Find the interest.`,
    (p, place, v) => `${p.name}'s grandmother keeps ${money(v.cost)} in a savings account in ${place} for ${years(v.years)}. The account pays ${v.rate}% simple interest per annum. Calculate the interest she receives.`,
    (p, place, v) => `After a storm, ${p.name} borrows ${money(v.cost)} from a relative in ${place} to repair the roof. They agree on ${v.rate}% per annum simple interest. What interest is owed after ${years(v.years)}?`,
  ],
};
/** Said once per draft, before the first story that needs the word. */
const EXPLAIN: Partial<Record<BusinessOperation, string>> = {
  'profit-percent': 'A percentage profit or loss compares the profit or loss with the cost price.',
  'simple-interest': 'Simple interest is paid only on the amount first saved or borrowed, called the principal.',
};

function businessStory(build: Build, value: BusinessValue): string {
  const person = build.cast.person(); const place = build.cast.place();
  const key = `business-${value.operation}`;
  const explain = build.usedFrames.has(key) ? undefined : EXPLAIN[value.operation];
  const story = pickFrame(build, key, BUSINESS_FRAMES[value.operation])(person, place, value);
  return explain ? `${explain} ${story}` : story;
}

/** Exam-style short items: one setting, the checked numbers and one command, in the manner of Ugandan papers. */
/** A job or office, a business with one item, and an institution, drawn from the shared pools. */
interface Scene { role: string; business: string; item: string; institution: string }
type ShortFrame = (p: Character, place: string, v: BusinessValue, s: Scene) => string;
const SHORT_FRAMES: Record<BusinessOperation, readonly ShortFrame[]> = {
  profit: [
    (_p, _place, v) => `A trader bought goods for ${money(v.cost)} and spent ${money(v.expenses)} on transport. The goods were sold for ${money(v.sellingPrice)}. Find the profit.`,
    (p, place, v) => `${p.name} bought maize in ${place} for ${money(v.cost)} and paid ${money(v.expenses)} for milling. ${capitalise(p.he)} sold the flour for ${money(v.sellingPrice)}. Calculate ${p.his} profit.`,
    (_p, place, v) => `A carpenter in ${place} spent ${money(v.cost)} on timber and ${money(v.expenses)} on nails and varnish. The finished cupboard was sold for ${money(v.sellingPrice)}. Find the profit.`,
    (p, place, v, s) => `${p.name} runs ${s.business} in ${place}. ${capitalise(p.he)} bought stock for ${money(v.cost)} and paid ${money(v.expenses)} for transport. The stock was sold for ${money(v.sellingPrice)}. Find the profit.`,
  ],
  loss: [
    (_p, _place, v) => `A trader bought goods for ${money(v.cost)} and spent ${money(v.expenses)} on transport. The goods were sold for ${money(v.sellingPrice)}. Find the loss.`,
    (p, place, v) => `${p.name} bought onions in ${place} for ${money(v.cost)} and paid ${money(v.expenses)} for storage. Some onions rotted, and the rest were sold for ${money(v.sellingPrice)}. Calculate the loss.`,
    (_p, place, v) => `A dealer in ${place} bought a used car for ${money(v.cost)} and spent ${money(v.expenses)} on repairs. The car was sold for ${money(v.sellingPrice)}. Find the loss.`,
    (p, place, v, s) => `${p.name} runs ${s.business} in ${place}. Stock bought for ${money(v.cost)} cost a further ${money(v.expenses)} to deliver. It was sold for only ${money(v.sellingPrice)}. Find the loss.`,
  ],
  'profit-percent': [
    (p, _place, v) => `${p.name} bought a bicycle at ${money(v.cost)} and sold it at ${money(v.sellingPrice)}. Calculate ${p.his} percentage ${outcome(v)}.`,
    (_p, _place, v) => `A shopkeeper bought a radio for ${money(v.cost)} and sold it for ${money(v.sellingPrice)}. Find the percentage ${outcome(v)}.`,
    (_p, place, v) => `A farmer in ${place} sold a cow for ${money(v.sellingPrice)}. The cow had cost ${money(v.cost)}. Find the percentage ${outcome(v)}.`,
    (p, _place, v) => `${p.name} bought a phone at ${money(v.cost)}. A month later ${p.he} sold it at ${money(v.sellingPrice)}. What was ${p.his} percentage ${outcome(v)}?`,
    (_p, _place, v) => `A table made at a cost of ${money(v.cost)} was sold for ${money(v.sellingPrice)}. Calculate the percentage ${outcome(v)}.`,
    (_p, place, v) => `A plot of land in ${place} bought at ${money(v.cost)} was later sold at ${money(v.sellingPrice)}. Find the percentage ${outcome(v)}.`,
    (p, place, v, s) => `${p.name}, ${s.role} in ${place}, bought ${s.item} for ${money(v.cost)} and later sold it for ${money(v.sellingPrice)}. Find ${p.his} percentage ${outcome(v)}.`,
    (_p, place, v, s) => `${capitalise(s.business)} in ${place} bought ${s.item} at ${money(v.cost)} and sold it at ${money(v.sellingPrice)}. Calculate the percentage ${outcome(v)}.`,
    (_p, _place, v, s) => `${capitalise(s.institution)} bought a minibus for ${money(v.cost)}. Some years later it was sold for ${money(v.sellingPrice)}. Find the percentage ${outcome(v)}.`,
  ],
  commission: [
    (_p, _place, v) => `An agent sold goods worth ${money(v.cost)} and was paid a commission of ${v.rate}%. Find the commission.`,
    (p, place, v) => `${p.name} sells land in ${place} and is paid ${v.rate}% commission. Calculate the commission on a plot sold for ${money(v.cost)}.`,
    (p, place, v, s) => `${p.name} is a sales agent for ${s.business} in ${place}. In one month ${p.he} sells goods worth ${money(v.cost)} at a commission of ${v.rate}%. Calculate ${p.his} commission.`,
  ],
  discount: [
    (_p, _place, v) => `The marked price of a radio is ${money(v.cost)}. A discount of ${v.rate}% is given. Find the discount.`,
    (_p, place, v) => `A shop in ${place} gives a ${v.rate}% discount on a mattress marked at ${money(v.cost)}. How much is the discount?`,
    (_p, place, v, s) => `${capitalise(s.business)} in ${place} marks ${s.item} at ${money(v.cost)} and gives a discount of ${v.rate}%. Find the discount.`,
    (_p, _place, v, s) => `${capitalise(s.institution)} buys new office furniture marked at ${money(v.cost)} and is given a ${v.rate}% discount. How much is the discount?`,
  ],
  insurance: [
    (_p, _place, v) => `Goods worth ${money(v.cost)} are insured at a premium rate of ${v.rate}%. Find the premium.`,
    (p, _place, v) => `${p.name} insures a motorcycle worth ${money(v.cost)}. The premium is ${v.rate}% of its value. Calculate the premium.`,
    (p, place, v, s) => `${p.name} owns ${s.business} in ${place}. The stock is worth ${money(v.cost)} and is insured at ${v.rate}% per year. Find the premium.`,
    (_p, _place, v, s) => `${capitalise(s.institution)} insures its buildings, worth ${money(v.cost)}, at a premium rate of ${v.rate}%. Calculate the premium.`,
  ],
  'simple-interest': [
    (_p, _place, v) => `Find the simple interest on ${money(v.cost)} at ${v.rate}% per annum for ${years(v.years)}.`,
    (p, _place, v) => `${p.name} borrowed ${money(v.cost)} from a SACCO at ${v.rate}% simple interest per annum. How much interest did ${p.he} pay after ${years(v.years)}?`,
    (_p, _place, v) => `A bank pays simple interest at ${v.rate}% per annum. Calculate the interest on a deposit of ${money(v.cost)} for ${years(v.years)}.`,
    (p, place, v) => `${p.name} saved ${money(v.cost)} in a bank in ${place} for ${years(v.years)} at ${v.rate}% per annum. Find the simple interest.`,
    (p, place, v, s) => `${p.name}, ${s.role} in ${place}, borrowed ${money(v.cost)} at ${v.rate}% per annum simple interest for ${years(v.years)}. Find the interest.`,
    (_p, _place, v, s) => `${capitalise(s.institution)} saved ${money(v.cost)} in a bank for ${years(v.years)} at ${v.rate}% per annum. Calculate the simple interest earned.`,
  ],
};
const SHORT_TIMES: readonly ((p: Character, place: string, start: string, end: string, nextDay: boolean, s: Scene, event: string) => string)[] = [
  (_p, place, start, end, next) => `A bus left ${place} at ${start} and arrived in Kampala at ${end}${next ? ' the next day' : ''}. How long did the journey take? Give your answer in minutes.`,
  (p, _place, start, end, next) => `${p.name} started ${next ? 'a night shift' : 'work'} at ${start} and finished at ${end}${next ? ' the next morning' : ''}. For how many minutes did ${p.he} work?`,
  (_p, place, start, end, next) => `A lorry left a depot in ${place} at ${start} and reached the border at ${end}${next ? ' the next day' : ''}. Find the time taken in minutes.`,
  (_p, place, start, end, next) => `A ${next ? 'night vigil' : 'wedding ceremony'} in ${place} began at ${start} and ended at ${end}${next ? ' the next day' : ''}. How long did it last, in minutes?`,
  (_p, _place, start, end, next) => `A ferry left Bukakata for Kalangala at ${start} and docked at ${end}${next ? ' the following day' : ''}. Calculate the length of the trip in minutes.`,
  (_p, _place, start, end, next, s, event) => `${capitalise(event)} at ${s.institution} began at ${start} and ended at ${end}${next ? ' the next day' : ''}. How long did it last? Give your answer in minutes.`,
  (p, _place, start, end, next, s) => `${p.name}, ${s.role}, was on duty at ${s.institution} from ${start} to ${end}${next ? ' the next day' : ''}. How many minutes was that?`,
];

function scene(build: Build, place: string): Scene {
  const { business, item } = pickFrame(build, 'business', BUSINESSES);
  return { role: pickFrame(build, 'role', ROLES), business, item, institution: pickFrame(build, 'institution', INSTITUTIONS)(place) };
}

function shortPrompt(body: QuestionBody, build: Build): string | undefined {
  if (body.kind !== 'math-task') return undefined;
  const person = build.cast.person(); const place = build.cast.place('Kampala');
  const s = scene(build, place);
  if (body.task.skill === 'elapsed-time') return pickFrame(build, 'short-time', SHORT_TIMES)(person, place, clockText(body.task.startMinutes), clockText(body.task.endMinutes), body.task.nextDay, s, pickFrame(build, 'event', EVENTS));
  if (body.task.skill !== 'business') return undefined;
  return pickFrame(build, `short-${body.task.operation}`, SHORT_FRAMES[body.task.operation])(person, place, body.task, s);
}

/** Ten journeys with a departure and arrival time. */
const JOURNEYS: readonly ((p: Character, place: string) => string)[] = [
  (p, place) => `${p.name} travels by bus from ${place} to Kampala to visit relatives.`,
  (p, place) => `${p.name} takes a lorry of tea leaves from ${place} to a factory.`,
  (p, place) => `${p.name} travels by taxi from ${place} to a hospital in the next town.`,
  (p, place) => `${p.name} rides with a school team from ${place} to a football match.`,
  (p, place) => `${p.name} drives a delivery van of bread from ${place} to shops in other towns.`,
  (p, place) => `${p.name} travels from ${place} to a wedding on a long-distance coach.`,
  (p, place) => `${p.name} goes on a school trip from ${place} to see a dam.`,
  (p, place) => `${p.name} takes a bus from ${place} to the border to buy stock.`,
  (p, place) => `${p.name} escorts cattle by truck from ${place} to a market.`,
  (p, place) => `${p.name} travels from ${place} to sit an exam at a college.`,
];

function timeTask(build: Build, nextDay: boolean): Extract<MathTask, { skill: 'elapsed-time' }> {
  const step = build.level === 0 ? 15 : 5;
  const start = nextDay ? build.rng.int(20 * 60 / step, 23 * 60 / step) * step : build.rng.int(6 * 60 / step, 11 * 60 / step) * step;
  const length = nextDay
    ? build.rng.int(Math.ceil((1440 - start + 30) / step), Math.floor((1440 - start + 360) / step)) * step
    : build.rng.int(Math.ceil(90 / step), Math.floor((300 + build.level * 60) / step)) * step;
  return { skill: 'elapsed-time', startMinutes: start, endMinutes: (start + length) % 1440, nextDay: start + length >= 1440 };
}

function guided(build: Build, index: number): GuidedItem {
  if (build.definition.skill === 'elapsed-time') {
    const value = timeTask(build, index % 2 === 1);
    const person = build.cast.person(); const place = build.cast.place('Kampala');
    if (!value.nextDay && index % 4 === 2) {
      const host = pickFrame(build, 'institution', INSTITUTIONS)(place);
      return { body: task(value), story: `${person.name}, ${pickFrame(build, 'role', ROLES)}, helps to run ${pickFrame(build, 'event', EVENTS)} at ${host}. It starts at ${clockText(value.startMinutes)} and ends at ${clockText(value.endMinutes)} on the same day. The times use the 24-hour clock. How long does the event last? Give your answer in minutes.` };
    }
    return { body: task(value), story: `${pickFrame(build, 'journey', JOURNEYS)(person, place)} The trip starts at ${clockText(value.startMinutes)} and ends at ${clockText(value.endMinutes)} ${value.nextDay ? 'the next day, after midnight' : 'on the same day'}. The times use the 24-hour clock. How long does the journey take? Give your answer in minutes.` };
  }
  const operation: BusinessOperation = build.objectiveId.endsWith('BUS-C') ? 'simple-interest' : build.objectiveId.endsWith('BUS-B') ? 'profit-percent' : BUS_A_OPERATIONS[index % BUS_A_OPERATIONS.length] ?? 'profit';
  // Every third percentage item is a loss, so a workbook practises both outcomes.
  const value = businessTask(build, operation, operation === 'profit-percent' && index % 3 === 1);
  return { body: task(value), story: businessStory(build, value) };
}

function businessCase(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const bags = build.rng.pick([15, 20, 25]);
  const buyingPrice = 30_000 + build.rng.int(0, 4) * 5000;
  const transport = bags * 5000; const cost = bags * buyingPrice + transport;
  const minimumPercent = build.rng.pick([10, 15, 20]);
  const study: BusinessCaseStudy = { person: person.name, place, values: { bags, buyingPrice, transport,
    plannedPrice: (buyingPrice + 5000) * 6 / 5, minimumPercent,
    offer: cost + cost * minimumPercent / 100 + (build.rng.chance(0.5) ? -1 : 1) * bags * 500,
  } };
  const v = study.values;
  return { title: `A bean trader's decision in ${place}`, situation: businessCaseStory(study),
    facts: [v.bags, v.buyingPrice, v.transport, v.plannedPrice, v.offer, v.minimumPercent],
    parts: (['total-cost', 'planned-profit', 'decision'] as const).map((part) => ({
      body: task({ skill: 'business-case', part, values: study.values }), prompt: businessCasePrompt(part) })) };
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place('Kampala');
  const he = capitalise(person.he);
  if (build.definition.skill === 'elapsed-time') {
    const day = timeTask(build, false); let night = timeTask(build, true);
    const length = (value: typeof night) => value.endMinutes + 1440 - value.startMinutes;
    const dayLength = day.endMinutes - day.startMinutes;
    // The faster bus is at least 20 minutes faster, so the choice is clear.
    for (let attempt = 0; attempt < 30 && Math.abs(length(night) - dayLength) < 20; attempt++) night = timeTask(build, true);
    const nightLength = length(night);
    const faster = Math.abs(nightLength - dayLength) < 20 ? undefined : nightLength < dayLength ? 'night' : 'day';
    const hm = (minutes: number) => `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
    const times = [day.startMinutes, day.endMinutes, night.startMinutes, night.endMinutes];
    return { title: `Bus journeys from ${place}`, facts: times.flatMap((minutes) => [Math.floor(minutes / 60), minutes % 60]),
      situation: `${person.name} plans a trip from ${place} to Kampala and back. The day bus leaves ${place} at ${clockText(day.startMinutes)} and arrives in Kampala at ${clockText(day.endMinutes)}. For the return trip, ${person.he} takes the night bus. It leaves Kampala at ${clockText(night.startMinutes)} and arrives in ${place} at ${clockText(night.endMinutes)} the next day. All times use the 24-hour clock. Next month ${person.name} must make the same trip again. Both buses use the same road and cost the same, so ${person.he} must decide which bus spends less time on the road.`,
      parts: [
        { body: task(day), prompt: 'How long does the day bus take? Give your answer in minutes.' },
        { body: task(night), prompt: 'How long does the night bus take? Give your answer in minutes.' },
        { body: { kind: 'open', assessmentGuide: `Day bus: ${dayLength} minutes = ${hm(dayLength)}.\nNight bus: ${nightLength} minutes = ${hm(nightLength)}.\n${faster ? `The ${faster} bus is faster by ${Math.abs(nightLength - dayLength)} minutes = ${hm(Math.abs(nightLength - dayLength))}, so ${person.name} should take the ${faster} bus.` : 'The two journeys take almost the same time, so either bus can be chosen.'}\nAward scores for the difference, the change to hours and minutes and the advice.` },
          prompt: `Should ${person.name} take the day bus or the night bus next month to spend less time on the road? Justify your answer in hours and minutes.` },
      ] };
  }
  if (build.objectiveId.endsWith('BUS-B')) return businessCase(build);
  if (build.objectiveId.endsWith('BUS-C')) {
    const principal = amount(build, 200_000, [600_000, 900_000, 1_000_000][build.level] ?? 900_000, 50_000);
    const first = build.rng.pick([8, 10, 12]); const second = first + build.rng.pick([2, 3, 5]);
    const firstYears = build.rng.int(2, 4); const secondYears = firstYears - 1;
    const firstInterest = principal * first * firstYears / 100; const secondInterest = principal * second * secondYears / 100;
    return { title: `Choosing where to save in ${place}`, facts: [principal, first, firstYears, second, secondYears],
      situation: `${person.name} has ${money(principal)} to save for ${person.his} family in ${place}. A SACCO offers simple interest at ${first}% per year if the money is saved for ${years(firstYears)}. A bank offers simple interest at ${second}% per year if the money is saved for ${years(secondYears)}. ${person.name} must decide which offer to take.`,
      parts: [
        { body: task({ skill: 'business', operation: 'simple-interest', cost: principal, expenses: 0, sellingPrice: 0, rate: first, years: firstYears }), prompt: 'Find the interest that the SACCO would pay.' },
        { body: task({ skill: 'business', operation: 'simple-interest', cost: principal, expenses: 0, sellingPrice: 0, rate: second, years: secondYears }), prompt: 'Find the interest that the bank would pay.' },
        { body: { kind: 'open', assessmentGuide: `SACCO: ${fmt(principal)} × ${first} × ${firstYears} ÷ 100 = ${money(firstInterest)}. Amount = ${money(principal + firstInterest)}.\nBank: ${fmt(principal)} × ${second} × ${secondYears} ÷ 100 = ${money(secondInterest)}. Amount = ${money(principal + secondInterest)}.\n${firstInterest === secondInterest ? 'Both pay the same interest.' : `The ${firstInterest > secondInterest ? 'SACCO' : 'bank'} pays ${money(Math.abs(firstInterest - secondInterest))} more.`} A good answer also notes that the bank returns the money a year sooner.\nAward scores for both amounts, the comparison and a reasoned recommendation.` },
          prompt: `Which option should ${person.name} choose? Support your advice with calculations.` },
      ] };
  }
  const sale = businessTask(build, 'profit');
  const laptop = amount(build, 300_000, 900_000, 10_000); const rate = build.rng.pick([5, 10, 15]);
  const profit = sale.sellingPrice - sale.cost - sale.expenses; const commission = laptop * rate / 100;
  const earned = profit + commission; const cabinet = clearTarget(earned, build.rng.chance(0.5), 10_000);
  return { title: `A phone shop in ${place}`, facts: [sale.cost, sale.expenses, sale.sellingPrice, laptop, rate, cabinet],
    situation: `${person.name} runs a small phone shop in ${place}. This week ${person.he} buys phones for ${money(sale.cost)} and pays ${money(sale.expenses)} for transport. ${he} sells all the phones for ${money(sale.sellingPrice)}. ${he} also sells a customer's laptop for ${money(laptop)} and is paid a commission of ${rate}% of that price. ${he} wants to buy a glass display cabinet that costs ${money(cabinet)}, using only this week's earnings. ${person.name} is not sure whether the earnings are enough.`,
    parts: [
      { body: task(sale), prompt: 'Find the profit from the phones.' },
      { body: task({ skill: 'business', operation: 'commission', cost: laptop, expenses: 0, sellingPrice: 0, rate, years: 1 }), prompt: 'Find the commission from selling the laptop.' },
      { body: { kind: 'open', assessmentGuide: `Profit from phones = ${money(profit)}. Commission = ${money(commission)}.\nTotal earnings = ${fmt(profit)} + ${fmt(commission)} = ${money(earned)}.\n${earned >= cabinet ? `${fmt(earned)} ≥ ${fmt(cabinet)}, so ${person.name} can buy the cabinet and keep ${money(earned - cabinet)}.` : `${fmt(earned)} < ${fmt(cabinet)}, so the earnings are ${money(cabinet - earned)} short. ${person.name} should wait or save more before buying the cabinet.`}\nAward scores for the total earnings, the comparison with the price and the advice.` },
        prompt: `Advise ${person.name} whether this week's earnings are enough to buy the display cabinet. Support your advice with calculations.` },
    ] };
}

/** A second extended scenario for each case, with a different setting and angle from `extended`. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place('Kampala');
  const he = capitalise(person.he);
  if (build.definition.skill === 'elapsed-time') {
    const day = timeTask(build, false); const night = timeTask(build, true);
    const dayLength = day.endMinutes - day.startMinutes; const nightLength = night.endMinutes + 1440 - night.startMinutes;
    const total = dayLength + nightLength;
    // A whole number of hours at least 30 minutes away from the total, so the decision is clear.
    const limit = build.rng.chance(0.5) ? Math.ceil((total + 30) / 60) : Math.max(1, Math.floor((total - 30) / 60));
    const times = [day.startMinutes, day.endMinutes, night.startMinutes, night.endMinutes];
    return { title: `Duty shifts at a health centre in ${place}`, facts: [...times.flatMap((minutes) => [Math.floor(minutes / 60), minutes % 60]), limit],
      situation: `${person.name} is a nurse at a health centre in ${place}. The centre keeps a duty roster so that patients are always cared for. On Tuesday, ${person.name} works a day shift from ${clockText(day.startMinutes)} to ${clockText(day.endMinutes)}. On Friday, ${person.he} works a night shift. It starts at ${clockText(night.startMinutes)} and ends at ${clockText(night.endMinutes)} the next morning. All times use the 24-hour clock. A nurse who works more than ${limit} hours in these two shifts gets an extra day off. The nurse in charge must decide whether ${person.name} gets one.`,
      parts: [
        { body: task(day), prompt: 'How long is the Tuesday day shift? Give your answer in minutes.' },
        { body: task(night), prompt: 'How long is the Friday night shift? Give your answer in minutes.' },
        { body: { kind: 'open', assessmentGuide: `Day shift: ${dayLength} minutes.\nNight shift: ${nightLength} minutes.\nTotal = ${dayLength} + ${nightLength} = ${total} minutes.\n${total} ÷ 60 = ${Math.floor(total / 60)} remainder ${total % 60}, so the total is ${Math.floor(total / 60)} h ${total % 60} min.\n${limit} hours = ${limit * 60} minutes. ${total > limit * 60 ? `${total} > ${limit * 60}, so ${person.name} should get the extra day off.` : `${total} < ${limit * 60}, so ${person.name} does not get an extra day off.`}\nAward scores for the total in minutes, the change to hours and minutes, the comparison with ${limit} hours and the decision.` },
          prompt: `Should ${person.name} get an extra day off? Justify your answer using the total time on duty in hours and minutes.` },
      ] };
  }
  if (build.objectiveId.endsWith('BUS-B')) {
    const machine = businessTask(build, 'profit-percent'); let radio = businessTask(build, 'profit-percent', true);
    const gain = machine.sellingPrice - machine.cost;
    const netOf = (value: BusinessValue) => gain - (value.cost - value.sellingPrice);
    // The overall result is clearly a gain or a loss: at least a tenth of the larger amount, and at least 2,000 shillings.
    const clear = (value: BusinessValue) => Math.abs(netOf(value)) >= Math.max(2000, Math.max(gain, value.cost - value.sellingPrice) / 10);
    for (let attempt = 0; attempt < 30 && !clear(radio); attempt++) radio = businessTask(build, 'profit-percent', true);
    const lost = radio.cost - radio.sellingPrice; const net = gain - lost;
    return { title: `Second-hand goods at a weekend market in ${place}`, facts: [machine.cost, machine.sellingPrice, radio.cost, radio.sellingPrice],
      situation: `${person.name} buys and sells second-hand goods at a weekend market in ${place}. Last month ${person.he} bought an old sewing machine for ${money(machine.cost)}. ${he} cleaned and oiled it, and a tailor bought it for ${money(machine.sellingPrice)}. ${he} also bought a radio for ${money(radio.cost)}. The radio had a weak speaker, so ${person.he} sold it for only ${money(radio.sellingPrice)}. ${he} will keep trading in second-hand goods only if the two items together made money. ${person.name} must decide whether to continue.`,
      parts: [
        { body: task(machine), prompt: 'Find the percentage profit on the sewing machine.' },
        { body: task(radio), prompt: 'Find the percentage loss on the radio.' },
        { body: { kind: 'open', assessmentGuide: `Profit on the sewing machine = ${fmt(machine.sellingPrice)} − ${fmt(machine.cost)} = ${money(gain)}.\nLoss on the radio = ${fmt(radio.cost)} − ${fmt(radio.sellingPrice)} = ${money(lost)}.\n${net === 0 ? `The profit and the loss are equal, so ${person.name} neither gained nor lost overall and should think again before continuing.` : `Overall ${net > 0 ? 'gain' : 'loss'} = ${fmt(Math.max(gain, lost))} − ${fmt(Math.min(gain, lost))} = ${money(Math.abs(net))}, so ${person.name} ${net > 0 ? 'should keep trading' : 'should stop trading, or buy goods more carefully'}.`}\nA percentage profit and a percentage loss of different costs cannot be compared directly; the decision needs the amounts in shillings.\nAward scores for the profit and loss in shillings, the overall result and the decision.` },
          prompt: `Should ${person.name} keep trading in second-hand goods? Justify your answer using the profit and the loss in shillings.` },
      ] };
  }
  if (build.objectiveId.endsWith('BUS-C')) {
    const motorcycle = amount(build, 400_000, [700_000, 900_000, 1_000_000][build.level] ?? 900_000, 50_000);
    const fuel = amount(build, 100_000, 300_000, 50_000);
    const firstRate = build.rng.pick([10, 12, 15]); const secondRate = build.rng.pick([5, 6, 8]);
    const firstYears = build.rng.int(2, 3); const secondYears = 1;
    const firstInterest = motorcycle * firstRate * firstYears / 100; const secondInterest = fuel * secondRate * secondYears / 100;
    const repay = motorcycle + firstInterest + fuel + secondInterest;
    const income = clearTarget(repay, build.rng.chance(0.5), 50_000);
    return { title: `Loans for a boda boda business in ${place}`, facts: [motorcycle, firstRate, firstYears, fuel, secondRate, secondYears, income],
      situation: `${person.name} wants to start a boda boda business in ${place}. A microfinance company lends ${person.him} ${money(motorcycle)} to buy a used motorcycle. It charges simple interest at ${firstRate}% per annum, and the loan lasts ${years(firstYears)}. ${he} also borrows ${money(fuel)} from ${person.his} village savings group for fuel and a helmet. The group charges simple interest at ${secondRate}% per annum for ${years(secondYears)}. ${he} expects the business to bring in ${money(income)} after running costs over the next ${years(firstYears)}. ${person.name} must decide whether to take both loans.`,
      parts: [
        { body: task({ skill: 'business', operation: 'simple-interest', cost: motorcycle, expenses: 0, sellingPrice: 0, rate: firstRate, years: firstYears }), prompt: 'Find the interest on the motorcycle loan.' },
        { body: task({ skill: 'business', operation: 'simple-interest', cost: fuel, expenses: 0, sellingPrice: 0, rate: secondRate, years: secondYears }), prompt: 'Find the interest on the loan from the savings group.' },
        { body: { kind: 'open', assessmentGuide: `Motorcycle loan: ${fmt(motorcycle)} × ${firstRate} × ${firstYears} ÷ 100 = ${money(firstInterest)}. Amount = ${fmt(motorcycle)} + ${fmt(firstInterest)} = ${money(motorcycle + firstInterest)}.\nSavings group loan: ${fmt(fuel)} × ${secondRate} × ${secondYears} ÷ 100 = ${money(secondInterest)}. Amount = ${fmt(fuel)} + ${fmt(secondInterest)} = ${money(fuel + secondInterest)}.\nTotal to pay back = ${fmt(motorcycle + firstInterest)} + ${fmt(fuel + secondInterest)} = ${money(repay)}.\n${income >= repay ? `${fmt(income)} ≥ ${fmt(repay)}, so the expected income covers both loans, with ${money(income - repay)} left. ${person.name} can take the loans.` : `${fmt(income)} < ${fmt(repay)}, so the expected income is ${money(repay - income)} short. ${person.name} should not take both loans as planned.`}\nAward scores for each amount, the correct total including the money borrowed, the comparison with the expected income and the advice.` },
          prompt: `Advise ${person.name} whether to take both loans. Support your advice with calculations.` },
      ] };
  }
  const chairs = businessTask(build, 'loss');
  const stock = amount(build, 300_000, 1_000_000, 50_000); const rate = build.rng.pick([2, 4, 5]);
  const loss = chairs.cost + chairs.expenses - chairs.sellingPrice; const premium = stock * rate / 100;
  return { title: `A carpentry workshop in ${place}`, facts: [chairs.cost, chairs.expenses, chairs.sellingPrice, stock, rate],
    situation: `${person.name} makes wooden chairs at a carpentry workshop in ${place}. This month ${person.he} buys timber for ${money(chairs.cost)} and spends ${money(chairs.expenses)} on nails and varnish. Rain leaks through the roof and stains the chairs, so ${person.he} sells them all for only ${money(chairs.sellingPrice)}. An insurance company offers to cover the workshop and its stock, valued at ${money(stock)}, for a premium of ${rate}% of the value each year. ${person.name} must decide whether to buy the insurance.`,
    parts: [
      { body: task(chairs), prompt: 'Find the loss on the chairs.' },
      { body: task({ skill: 'business', operation: 'insurance', cost: stock, expenses: 0, sellingPrice: 0, rate, years: 1 }), prompt: 'Find the yearly insurance premium.' },
      { body: { kind: 'open', assessmentGuide: `Loss on the chairs = ${fmt(chairs.cost)} + ${fmt(chairs.expenses)} − ${fmt(chairs.sellingPrice)} = ${money(loss)}.\nPremium = ${fmt(stock)} × ${rate} ÷ 100 = ${money(premium)}.\n${premium === loss ? 'The premium equals the loss.' : `The premium is ${money(Math.abs(premium - loss))} ${premium < loss ? 'less' : 'more'} than the loss.`} A good answer gives advice based on this comparison, for example that insurance protects against larger losses in future.\nAward scores for both amounts, the difference and a reasoned recommendation.` },
        prompt: `Compare the premium with the loss on the chairs. Should ${person.name} buy the insurance? Give a reason.` },
    ] };
}

export const everydayMathsBuilder: TopicBuilder = { guided, extended, extendedAlt, shortPrompt };
