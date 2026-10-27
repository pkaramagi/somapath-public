import { calculateIntegerAnswer, readIntegerAnswer, type IntegerQuestion } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

const fmt = (value: number) => value.toLocaleString('en-UG');
const floorsText = (count: number) => `${count} ${count === 1 ? 'floor' : 'floors'}`;
type Situation = Extract<IntegerQuestion, { kind: 'signed-integer' }>['situation'];
/** A round limit clearly above or below `value` (by a tenth of it, and at least 2), so a decision never rests on rounding. */
function clearTarget(value: number, above: boolean, step = 1): number {
  const gap = Math.max(2, Math.ceil(Math.abs(value) / 10));
  const below = Math.floor((value - gap) / step) * step;
  return above || below < Math.max(step, 2) ? Math.ceil((value + gap) / step) * step : below;
}

function magnitude(build: Build, situation: Situation): number {
  if (situation.startsWith('floors')) return build.rng.int(1, build.level === 0 ? 4 : 9);
  if (situation.startsWith('temperature')) return build.rng.int(1, [10, 20, 30][build.level] ?? 20);
  return build.rng.int(2, [20, 80, 400][build.level] ?? 80) * 500;
}

type Setting = (p: Character, place: string) => string;
/** Ten buildings with floors above and below the ground, and what is on each floor. */
const BUILDINGS: readonly { intro: Setting; job: string; below: string; above: string }[] = [
  { intro: (p, place) => `${p.name} works at a hospital in ${place}.`, job: 'takes medicine to', below: 'a store room', above: 'a ward' },
  { intro: (p, place) => `${p.name} works in a shopping mall in ${place}.`, job: 'delivers a parcel to', below: 'the car park', above: 'a clothes shop' },
  { intro: (p, place) => `${p.name} cleans offices in a tall building in ${place}.`, job: 'carries a mop to', below: 'the boiler room', above: 'an office' },
  { intro: (p, place) => `${p.name} is a guard at a bank in ${place}.`, job: 'checks', below: 'the strong room', above: 'the manager’s office' },
  { intro: (p, place) => `${p.name} works at a hotel in ${place}.`, job: 'takes clean towels to', below: 'the laundry', above: 'a guest room' },
  { intro: (p, place) => `${p.name} is an electrician repairing a lift in a building in ${place}.`, job: 'tests the lift at', below: 'the basement', above: 'the top landing' },
  { intro: (p, place) => `${p.name} works in the library at a university in ${place}.`, job: 'returns books to', below: 'the archive', above: 'the reading room' },
  { intro: (p, place) => `${p.name} delivers water to a block of flats in ${place}.`, job: 'carries a jerrycan to', below: 'the store', above: 'a flat' },
  { intro: (p, place) => `${p.name} works at a government office block in ${place}.`, job: 'takes files to', below: 'the records room', above: 'a meeting room' },
  { intro: (p, place) => `${p.name} works at a large supermarket in ${place}.`, job: 'moves stock to', below: 'the cold store', above: 'the staff room' },
];
/** Ten places where temperatures go above and below zero. */
const COLD_PLACES: readonly { intro: Setting; when: string }[] = [
  { intro: (p, place) => `${p.name} checks the temperature of a cold room at a fish factory in ${place}.`, when: 'At one check' },
  { intro: (p, place) => `${p.name} records the temperature of a freezer at a butchery in ${place}.`, when: 'In the evening' },
  { intro: (p, place) => `${p.name} looks after vaccines at a health centre in ${place}. The vaccines are kept in a freezer.`, when: 'On Monday' },
  { intro: (p, place) => `${p.name} works at an ice-making plant in ${place}.`, when: 'At midday' },
  { intro: (p, place) => `${p.name} checks a cold store for milk at a dairy in ${place}.`, when: 'At dawn' },
  { intro: (p, place) => `${p.name} is a climber from ${place} on the Rwenzori Mountains, where it can freeze at night.`, when: 'Near the top' },
  { intro: (p, place) => `${p.name} keeps ice cream in a freezer at a shop in ${place}.`, when: 'After a power cut' },
  { intro: (p, place) => `${p.name} tests a new fridge for a hotel kitchen in ${place}.`, when: 'In the test' },
  { intro: (p, place) => `${p.name} does a science experiment with ice and salt at a school in ${place}.`, when: 'After ten minutes' },
  { intro: (p, place) => `${p.name} checks a refrigerated lorry carrying fish from ${place}.`, when: 'On the road' },
];
/** Ten records where money held is positive and money owed is negative. */
const ACCOUNTS: readonly Setting[] = [
  (p, place) => `${p.name} belongs to a village savings group in ${place}.`,
  (p, place) => `${p.name} buys goods on credit from a shop in ${place}, and the shopkeeper keeps a record.`,
  (p, place) => `${p.name} has a mobile money account in ${place}, which also allows small loans.`,
  (p, place) => `${p.name} is a member of a farmers' SACCO in ${place}.`,
  (p, place) => `${p.name} pays school fees to a school in ${place}, which keeps a fees record.`,
  (p, place) => `${p.name} is a boda boda rider in ${place} who pays the bike owner each week.`,
  (p, place) => `${p.name} belongs to a women’s group in ${place} that lends to members.`,
  (p, place) => `${p.name} buys fertiliser on credit from a farm shop near ${place}.`,
  (p, place) => `${p.name} has an account with a water company in ${place}.`,
  (p, place) => `${p.name} is in a youth savings club at a church in ${place}.`,
];

function signedStory(build: Build, situation: Situation, size: number): string {
  const person = build.cast.person(); const place = build.cast.place();
  const he = capitalise(person.he);
  if (situation.startsWith('floors')) {
    const building = pickFrame(build, 'building', BUILDINGS);
    const below = situation === 'floors-below-ground';
    const room = below ? building.below : building.above;
    return `${building.intro(person, build.cast.city())} The building has floors above and below the ground. Ground level is floor 0. Floors above the ground are positive. Floors below the ground are negative. ${he} ${building.job} ${room}, ${floorsText(size)} ${below ? 'below' : 'above'} ground level. Write the floor of ${room} as a signed number.`;
  }
  if (situation.startsWith('temperature')) {
    const cold = pickFrame(build, 'cold', COLD_PLACES);
    const below = situation === 'temperature-below-zero';
    return `${cold.intro(person, place)} Temperatures above zero are positive. Temperatures below zero are negative. ${cold.when}, the thermometer shows ${size}°C ${below ? 'below' : 'above'} zero. Write this temperature as a signed number.`;
  }
  const record = `${pickFrame(build, 'account', ACCOUNTS)(person, place)} In the record, money held is positive. Money owed is negative. Zero means nothing is held or owed.`;
  return situation === 'money-held'
    ? `${record} ${person.name} has ${fmt(size)} shillings and owes nothing. Write ${person.his} balance as a signed number.`
    : `${record} ${person.name} owes ${fmt(size)} shillings. Write ${person.his} balance as a signed number.`;
}

function expressionAnswer(body: QuestionBody): number {
  if (body.kind !== 'integer-expression') throw new Error('Expected an integer expression.');
  const result = calculateIntegerAnswer({ ...body, id: 'check', prompt: 'check', expectedAnswer: '0' });
  const value = result.ok ? readIntegerAnswer(result.answer) : null;
  if (value === null) throw new Error('The prepared integer expression could not be calculated.');
  return value;
}

/** Spending the same amount several times from money held. */
const PAYMENTS: readonly { intro: Setting; each: string }[] = [
  { intro: (p, place) => `${p.name} sells fruit at a market in ${place}.`, each: 'deliveries of pineapples' },
  { intro: (p, place) => `${p.name} runs a small restaurant in ${place}.`, each: 'loads of firewood' },
  { intro: (p, place) => `${p.name} is building a house in ${place}.`, each: 'wheelbarrows of sand' },
  { intro: (p, place) => `${p.name} keeps goats near ${place}.`, each: 'visits from the vet' },
  { intro: (p, place) => `${p.name} is the treasurer of a football club in ${place}.`, each: 'new footballs' },
  { intro: (p, place) => `${p.name} runs a salon in ${place}.`, each: 'boxes of hair products' },
];
/** Money earned together, a cost paid, then the rest shared. */
const SHARES: readonly { work: string; cost: string }[] = [
  { work: 'selling charcoal', cost: 'transport' },
  { work: 'weeding a farm', cost: 'hoes' },
  { work: 'washing cars', cost: 'soap' },
  { work: 'picking coffee', cost: 'lunch' },
  { work: 'selling roasted maize', cost: 'firewood' },
  { work: 'making bricks', cost: 'water' },
];
/** Several items sold, each with a price and a cost. */
const SALES: readonly { things: string; thing: string; cost: string }[] = [
  { things: 'chickens', thing: 'chicken', cost: 'cost to raise' },
  { things: 'chairs', thing: 'chair', cost: 'cost to make' },
  { things: 'dresses', thing: 'dress', cost: 'cost to sew' },
  { things: 'baskets', thing: 'basket', cost: 'cost to weave' },
  { things: 'cakes', thing: 'cake', cost: 'cost to bake' },
  { things: 'pairs of sandals', thing: 'pair', cost: 'cost to make' },
];

function expressionItem(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const he = capitalise(person.he);
  const count = build.rng.int(2, 3 + build.level);
  const cost = build.rng.int(1, 3 + build.level * 2);
  switch (index % 4) {
    case 0: {
      const held = cost * count + build.rng.int(2, 10 + build.level * 10);
      const payment = pickFrame(build, 'payment', PAYMENTS);
      return { body: { kind: 'integer-expression', values: [held, -cost, count], operations: ['addition', 'multiplication'], grouping: 'precedence', answerUnit: 'thousands-of-shillings' },
        story: `${payment.intro(person, place)} ${he} has ${fmt(held * 1000)} shillings. ${he} pays ${fmt(cost * 1000)} shillings for each of ${count} ${payment.each}. Money paid out is negative. Work in thousands of shillings, so ${fmt(cost * 1000)} shillings is written as ${cost}. How much money is left?` };
    }
    case 1: {
      const share = build.rng.int(2, 6 + build.level * 4);
      const total = cost + count * share;
      const job = pickFrame(build, 'share', SHARES);
      return { body: { kind: 'integer-expression', values: [total, -cost, count], operations: ['addition', 'division'], grouping: 'first-pair', answerUnit: 'thousands-of-shillings' },
        story: `${person.name} and ${count - 1 === 1 ? 'a friend' : `${count - 1} friends`} earn ${fmt(total * 1000)} shillings from ${job.work} in ${place}. They pay ${fmt(cost * 1000)} shillings for ${job.cost}. They share the rest equally among the ${count} of them. Work in thousands of shillings. How much does each person get?` };
    }
    case 2: {
      const start = build.rng.int(1, 4 + build.level * 3); const fall = build.rng.int(2, 6 + build.level * 2); const rise = build.rng.int(1, 8 + build.level * 2);
      const cold = pickFrame(build, 'cold', COLD_PLACES);
      return { body: { kind: 'integer-expression', values: [-start, fall, rise], operations: ['subtraction', 'addition'], grouping: 'precedence', answerUnit: 'degrees-celsius' },
        story: `${cold.intro(person, place)} ${cold.when}, the temperature is ${start}°C below zero. It falls by ${fall}°C. Then it rises by ${rise}°C. What is the new temperature?` };
    }
    default: {
      const price = cost + build.rng.int(2, 6 + build.level * 3);
      const sale = pickFrame(build, 'sale', SALES);
      return { body: { kind: 'integer-expression', values: [count, price, -cost], operations: ['multiplication', 'addition'], grouping: 'last-pair', answerUnit: 'thousands-of-shillings' },
        story: `${person.name} sells ${count} ${sale.things} in ${place}. Each ${sale.thing} brings in ${fmt(price * 1000)} shillings. Each ${sale.thing} had a ${sale.cost} of ${fmt(cost * 1000)} shillings. Work in thousands of shillings. How much money is gained from all the ${sale.things} after the costs?` };
    }
  }
}

function guided(build: Build, index: number): GuidedItem {
  if (build.definition.kind === 'integer-expression') return expressionItem(build, index);
  const options: Situation[] = build.objectiveId.endsWith('INT-D')
    ? ['money-owed', 'money-held']
    : ['floors-below-ground', 'temperature-below-zero', 'floors-above-ground', 'temperature-above-zero'];
  const situation = options[index % options.length] ?? 'floors-below-ground';
  const size = magnitude(build, situation);
  return { body: { kind: 'signed-integer', magnitude: size, situation }, story: signedStory(build, situation, size) };
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.kind === 'integer-expression') {
    const start = build.rng.int(1, 3 + build.level * 2); const fall = build.rng.int(2, 3 + build.level); const hours = build.rng.int(2, 3 + build.level);
    const rise = build.rng.int(2, 4 + build.level); const later = build.rng.int(2, 4);
    const first: QuestionBody = { kind: 'integer-expression', values: [-start, -fall, hours], operations: ['addition', 'multiplication'], grouping: 'precedence', answerUnit: 'degrees-celsius' };
    const afterCooling = expressionAnswer(first);
    const second: QuestionBody = { kind: 'integer-expression', values: [afterCooling, rise, later], operations: ['addition', 'multiplication'], grouping: 'precedence', answerUnit: 'degrees-celsius' };
    const final = expressionAnswer(second);
    const options = [final - 3, final - 2, final + 2, final + 3].filter((value) => value <= -2);
    const limit = options.length ? build.rng.pick(options) : -build.rng.int(2, 5);
    const signedText = (value: number) => value < 0 ? `−${-value}` : String(value);
    return { title: `A cold room in ${place}`, facts: [start, fall, hours, rise, later, -limit],
      situation: `${person.name} manages a cold room at a fish factory in ${place}. At 6 a.m. the temperature is ${start}°C below zero. The cooling machine then makes the temperature fall by ${fall}°C every hour for ${hours} hours. After that, the machine is switched off. The temperature then rises by ${rise}°C every hour for ${later} hours. The fish stay fresh only while the room is at ${-limit}°C below zero or colder. ${person.name} must decide whether to move the fish to another store at the end of this time.`,
      parts: [
        { body: first, prompt: 'Find the temperature when the cooling machine is switched off.' },
        { body: second, prompt: 'Find the temperature at the end of the time when the machine is off.' },
        { body: { kind: 'open', assessmentGuide: `Part (a) is −${start} + (−${fall}) × ${hours}. Multiplication comes before addition, so first (−${fall}) × ${hours} = ${-fall * hours}, then −${start} + (${-fall * hours}) = ${afterCooling}°C.\nWorking from left to right instead gives (−${start} − ${fall}) × ${hours} = ${(-start - fall) * hours}°C, which would mean the temperature at 6 a.m. also fell ${hours} times.\nPart (b): ${afterCooling} + ${rise} × ${later} = ${final}°C.\nAccept any clear explanation that the hourly change happens ${hours} times but the starting temperature counts once.` },
          prompt: 'Explain why you must multiply before you add in part (a). Use the story in your explanation.' },
        { body: { kind: 'open', assessmentGuide: `Final temperature (part (b)): ${signedText(final)}°C. Safe limit: ${signedText(limit)}°C.\n${final > limit ? `${signedText(final)} > ${signedText(limit)}, so the room is ${final - limit}°C too warm. The fish should be moved.` : `${signedText(final)} < ${signedText(limit)}, so the room is still ${limit - final}°C colder than the limit. The fish can stay.`}\nAward scores for using the answer to part (b), comparing the signed numbers correctly and the decision.` },
          prompt: `Should ${person.name} move the fish at the end of this time? Give a reason based on your calculations.` },
      ] };
  }
  if (build.objectiveId.endsWith('INT-D')) {
    const saver = build.cast.person(); const borrower = build.cast.person();
    const saved = magnitude(build, 'money-held'); const owed = magnitude(build, 'money-owed') + 1000;
    const repaid = build.rng.chance(0.5) ? owed - 500 * build.rng.int(1, Math.max(1, owed / 1000)) : owed + 500 * build.rng.int(1, 6);
    const balance = repaid - owed;
    return { title: `A savings group record in ${place}`, facts: [saved, owed, repaid],
      situation: `${person.name} is the treasurer of a village savings group in ${place}. In the group's record, money a member has saved is positive and money a member owes is negative. ${saver.name} has saved ${fmt(saved)} shillings. ${borrower.name} owes the group ${fmt(owed)} shillings. Later, ${borrower.name} pays the group ${fmt(repaid)} shillings. The group gives a new loan only to a member whose balance is not negative. ${borrower.name} has asked for a new loan, and ${person.name} must decide whether to give it.`,
      parts: [
        { body: { kind: 'signed-integer', magnitude: saved, situation: 'money-held' }, prompt: `Write ${saver.name}'s balance as a signed number.` },
        { body: { kind: 'signed-integer', magnitude: owed, situation: 'money-owed' }, prompt: `Write ${borrower.name}'s balance before the payment as a signed number.` },
        { body: { kind: 'open', assessmentGuide: `Balance before the payment: −${owed}.\nAfter paying ${repaid}: −${owed} + ${repaid} = ${balance > 0 ? '+' : ''}${balance} shillings.\n${balance < 0 ? `${borrower.name} still owes ${fmt(-balance)} shillings.` : `${borrower.name} has now saved ${fmt(balance)} shillings.`}\nAward scores for the correct signed starting balance and the addition.` },
          prompt: `Write ${borrower.name}'s new balance as a signed number.` },
        { body: { kind: 'open', assessmentGuide: `New balance: ${balance > 0 ? '+' : ''}${balance} shillings.\n${balance < 0 ? `The balance is negative: ${borrower.name} still owes ${fmt(-balance)} shillings. The group should not give a new loan yet.` : `The balance is positive: ${borrower.name} owes nothing and has ${fmt(balance)} shillings saved. The group can give the new loan.`}\nAward scores for using the sign of the balance from part (c) and a decision that follows the group's rule.` },
          prompt: `Should the group give ${borrower.name} a new loan? Justify your answer.` },
      ] };
  }
  const below = build.rng.int(1, 3 + build.level); const above = build.rng.int(2, 6 + build.level * 2);
  const climb = above + below;
  const city = build.cast.city();
  const stairs = climb > 4 && build.rng.chance(0.5) ? climb - 2 : climb + 2;
  return { title: `The lift in a hotel in ${city}`, facts: [below, above, stairs],
    situation: `A large hotel in ${city} has floors above and below the ground. Ground level is floor 0. The kitchen is ${floorsText(below)} below ground level. The conference hall is ${floorsText(above)} above ground level. ${person.name} must carry food from the kitchen to the conference hall. Staff may carry food up the stairs for a climb of at most ${floorsText(stairs)}. For a bigger climb, they must book the service lift. ${person.name} must decide whether to book the lift.`,
    parts: [
      { body: { kind: 'signed-integer', magnitude: below, situation: 'floors-below-ground' }, prompt: 'Write the floor of the kitchen as a signed number.' },
      { body: { kind: 'signed-integer', magnitude: above, situation: 'floors-above-ground' }, prompt: 'Write the floor of the conference hall as a signed number.' },
      { body: { kind: 'open', assessmentGuide: `Kitchen: −${below}. Hall: +${above}.\nFloors moved up = ${above} − (−${below}) = ${above} + ${below} = ${climb} floors.\nAccept counting on a vertical number line from −${below} to +${above}.` },
        prompt: 'How many floors up is the conference hall from the kitchen? Show your working.' },
      { body: { kind: 'open', assessmentGuide: `The climb is ${climb} floors (part (c)). The stairs rule allows at most ${stairs} floors.\n${climb > stairs ? `${climb} > ${stairs}, so ${person.name} should book the service lift.` : `${climb} < ${stairs}, so ${person.name} may use the stairs. There is no need to book the lift.`}\nAward scores for using the answer to part (c), the comparison with ${stairs} and the decision.` },
        prompt: `Should ${person.name} book the service lift? Give a reason based on your calculations.` },
    ] };
}

/** A second scenario per outcome, with a different setting and angle from `extended`. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const he = capitalise(person.he);
  if (build.definition.kind === 'integer-expression') {
    const owed = build.rng.int(20, 40 + build.level * 20); const pay = build.rng.int(3, 6 + build.level * 2); const weeks = build.rng.int(2, 4 + build.level);
    const borrow = build.rng.int(2, 5 + build.level); const sick = build.rng.int(2, 3);
    const first: QuestionBody = { kind: 'integer-expression', values: [-owed, pay, weeks], operations: ['addition', 'multiplication'], grouping: 'precedence', answerUnit: 'thousands-of-shillings' };
    const afterPaying = expressionAnswer(first);
    const second: QuestionBody = { kind: 'integer-expression', values: [afterPaying, -borrow, sick], operations: ['addition', 'multiplication'], grouping: 'precedence', answerUnit: 'thousands-of-shillings' };
    const final = expressionAnswer(second);
    const meaning = (value: number) => value < 0 ? `${person.name} still owes ${fmt(-value * 1000)} shillings` : value === 0 ? `${person.name} owes nothing` : `${person.name} has ${fmt(value * 1000)} shillings saved with the SACCO`;
    const debt = Math.max(0, -final);
    const limit = debt === 0 ? 5 * build.rng.int(2, 6) : clearTarget(debt, build.rng.chance(0.5), 5);
    return { title: `A boda boda loan in ${place}`, facts: [owed * 1000, pay * 1000, weeks, borrow * 1000, sick, limit * 1000],
      situation: `${person.name} is a boda boda rider in ${place}. ${he} took a loan from a SACCO to buy a motorcycle. In the SACCO record, money owed is negative and money saved is positive. At the start, ${person.name} owes ${fmt(owed * 1000)} shillings. ${he} pays back ${fmt(pay * 1000)} shillings every week for ${weeks} weeks. After that, ${person.he} falls sick and cannot ride. ${he} borrows ${fmt(borrow * 1000)} shillings more every week for ${sick} weeks to buy food. Work in thousands of shillings. When ${person.he} is well again, ${person.name} asks for money to repair the motorcycle. The SACCO lends more only to a member who owes less than ${fmt(limit * 1000)} shillings. The loans officer must decide whether to lend to ${person.name}.`,
      parts: [
        { body: first, prompt: `Find ${person.name}'s balance after the ${weeks} weeks of payments.` },
        { body: second, prompt: `Find ${person.name}'s balance at the end of the ${sick} weeks of sickness.` },
        { body: { kind: 'open', assessmentGuide: `Part (a): −${owed} + ${pay} × ${weeks} = −${owed} + ${pay * weeks} = ${afterPaying} thousand shillings.\nPart (b): ${afterPaying} + (−${borrow}) × ${sick} = ${afterPaying} + (${-borrow * sick}) = ${final} thousand shillings.\nMeaning: ${meaning(final)}.\n${debt < limit ? `${debt === 0 ? 'Nothing is owed' : `${debt} thousand shillings owed is less than ${limit} thousand`}, so the SACCO can lend to ${person.name}.` : `${debt} thousand shillings owed is more than ${limit} thousand, so the SACCO should not lend to ${person.name} yet.`}\nAward scores for the correct signs for paying and borrowing, multiplying before adding, the meaning of the final balance and a decision that follows the SACCO rule.` },
          prompt: `Should the SACCO lend more money to ${person.name}? Justify your answer using the final balance.` },
      ] };
  }
  if (build.objectiveId.endsWith('INT-D')) {
    const early = build.cast.person(); const late = build.cast.person();
    const deposit = magnitude(build, 'money-held'); const owed = magnitude(build, 'money-owed') + 1500;
    const floor = clearTarget(owed, build.rng.chance(0.5), 5000);
    return { title: `A hardware shop credit book in ${place}`, facts: [deposit, owed, floor],
      situation: `${person.name} runs a hardware shop in ${place}. ${he} keeps a credit book for customers. Money a customer has paid in advance is positive. Money a customer still owes the shop is negative. ${early.name} paid ${fmt(deposit)} shillings in advance for bags of cement that will arrive next week. ${late.name} took iron sheets home and still owes the shop ${fmt(owed)} shillings. The shop gives more goods on credit only to a customer whose balance is above −${fmt(floor)} shillings. ${late.name} now asks for nails on credit, and ${person.name} must decide whether to agree.`,
      parts: [
        { body: { kind: 'signed-integer', magnitude: deposit, situation: 'money-held' }, prompt: `Write ${early.name}'s balance in the credit book as a signed number.` },
        { body: { kind: 'signed-integer', magnitude: owed, situation: 'money-owed' }, prompt: `Write ${late.name}'s balance in the credit book as a signed number.` },
        { body: { kind: 'open', assessmentGuide: `${early.name}: +${deposit}. ${late.name}: −${owed}.\nDifference = ${deposit} − (−${owed}) = ${deposit} + ${owed} = ${fmt(deposit + owed)} shillings.\nAccept counting on a number line from −${owed} to +${deposit}.\nAward scores for both signed balances, subtracting a negative number correctly and the answer in shillings.` },
          prompt: `How many shillings apart are the two balances? Show your working.` },
        { body: { kind: 'open', assessmentGuide: `${late.name}'s balance: −${fmt(owed)}. Limit: −${fmt(floor)}.\n${owed < floor ? `−${fmt(owed)} > −${fmt(floor)}, so the balance is above the limit by ${fmt(floor - owed)} shillings. ${person.name} can give the nails on credit.` : `−${fmt(owed)} < −${fmt(floor)}, so the balance is below the limit by ${fmt(owed - floor)} shillings. ${person.name} should not give more credit.`}\nAward scores for comparing the two negative numbers correctly and a decision that follows the shop's rule.` },
          prompt: `Should ${person.name} give ${late.name} the nails on credit? Justify your answer.` },
      ] };
  }
  const cold = build.rng.int(2, 8 + build.level * 4); const warm = build.rng.int(1, 6 + build.level * 2);
  const report = clearTarget(warm + cold, build.rng.chance(0.5), 5);
  return { title: `A vaccine freezer in ${place}`, facts: [cold, warm, report],
    situation: `${person.name} is a nurse at a health centre in ${place}. Polio vaccine is kept in a freezer. Temperatures above zero are positive and temperatures below zero are negative. On Monday morning the freezer shows ${cold}°C below zero. In the afternoon there is a long power cut. By evening the freezer shows ${warm}°C above zero, so ${person.name} moves the vaccine to a cool box. The district cold-chain officer must be called if a freezer warms up by more than ${report}°C in one day. ${person.name} must decide whether to call the officer.`,
    parts: [
      { body: { kind: 'signed-integer', magnitude: cold, situation: 'temperature-below-zero' }, prompt: 'Write the morning temperature as a signed number.' },
      { body: { kind: 'signed-integer', magnitude: warm, situation: 'temperature-above-zero' }, prompt: 'Write the evening temperature as a signed number.' },
      { body: { kind: 'open', assessmentGuide: `Morning: −${cold}°C. Evening: +${warm}°C.\nRise = ${warm} − (−${cold}) = ${warm} + ${cold} = ${warm + cold}°C.\nAccept counting up a thermometer from −${cold} to +${warm}.\nAward scores for both signed temperatures, the subtraction and the answer in °C.` },
        prompt: 'By how many degrees did the temperature rise during the power cut? Show your working.' },
      { body: { kind: 'open', assessmentGuide: `The rise is ${warm + cold}°C (part (c)).\n${warm + cold > report ? `${warm + cold} > ${report}, so ${person.name} should call the cold-chain officer.` : `${warm + cold} < ${report}, so there is no need to call the cold-chain officer.`}\nAward scores for using the answer to part (c), the comparison with ${report} and the decision.` },
        prompt: `Should ${person.name} call the district cold-chain officer? Give a reason based on your calculations.` },
    ] };
}

export const integersBuilder: TopicBuilder = {
  guided, extended, extendedAlt,
  shortBody: (body) => body.kind === 'integer-expression' ? { ...body, answerUnit: 'number' } : body,
};
