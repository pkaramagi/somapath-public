import { quantityText, type MathTask } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

const task = (value: MathTask): QuestionBody => ({ kind: 'math-task', task: value });
const signed = (constant: number) => `${constant < 0 ? '−' : '+'} ${Math.abs(constant)}`;
/** A round limit clearly above or below `value` (by a tenth of it, and at least 2), so a decision never rests on rounding. */
function clearTarget(value: number, above: boolean, step = 1): number {
  const gap = Math.max(2, Math.ceil(Math.abs(value) / 10));
  const below = Math.floor((value - gap) / step) * step;
  return above || below < Math.max(step, 2) ? Math.ceil((value + gap) / step) * step : below;
}

function sequenceValues(build: Build) {
  const first = build.rng.int(2, [8, 15, 30][build.level] ?? 15);
  const step = build.rng.int(2, [4, 7, 12][build.level] ?? 7);
  return { first, step };
}
function algebraValues(build: Build) {
  return {
    coefficient: build.rng.int(2, [5, 9, 15][build.level] ?? 9),
    constant: build.level === 2 && build.rng.chance(0.4) ? -build.rng.int(1, 9) : build.rng.int(1, [6, 12, 20][build.level] ?? 12),
    value: build.rng.int(2, [9, 15, 30][build.level] ?? 15),
  };
}

/** Ten settings for "containers of x, plus some loose ones". */
const ALGEBRA_SETTINGS = [
  { unit: 'books', container: 'box', containers: 'boxes', loose: 'loose books', where: 'a school library' },
  { unit: 'chairs', container: 'stack', containers: 'stacks', loose: 'single chairs', where: 'a church hall' },
  { unit: 'bags', container: 'lorry load', containers: 'lorry loads', loose: 'extra bags', where: 'a maize store' },
  { unit: 'bottles', container: 'crate', containers: 'crates', loose: 'loose bottles', where: 'a soda depot' },
  { unit: 'packets', container: 'carton', containers: 'cartons', loose: 'loose packets', where: 'a sugar shop' },
  { unit: 'seedlings', container: 'tray', containers: 'trays', loose: 'seedlings in small pots', where: 'a tree nursery' },
  { unit: 'litres', container: 'jerrycan', containers: 'jerrycans', loose: 'litres in a basin', where: 'a water point' },
  { unit: 'kilograms', container: 'sack', containers: 'sacks', loose: 'kilograms in a basket', where: 'a coffee store' },
  { unit: 'bags', container: 'pallet', containers: 'pallets', loose: 'extra bags of cement', where: 'a hardware shop' },
  { unit: 'books', container: 'bundle', containers: 'bundles', loose: 'single exercise books', where: 'a bookshop' },
] as const;

/** Ten growing patterns: something that increases by the same amount each step. */
const PATTERNS = [
  { unit: 'chairs', item: 'chairs', step: 'row', setting: (p: Character, place: string) => `${p.name} is arranging chairs for a graduation at a school in ${place}.` },
  { unit: 'seedlings', item: 'seedlings', step: 'row', setting: (p: Character, place: string) => `${p.name} is planting rows of seedlings at a tree nursery near ${place}.` },
  { unit: 'bags', item: 'bags', step: 'layer', setting: (p: Character, place: string) => `${p.name} is stacking bags of maize in layers at a store in ${place}.` },
  { unit: 'bottles', item: 'bottles', step: 'shelf', setting: (p: Character, place: string) => `${p.name} is filling the shelves of a shop in ${place} with bottles of juice.` },
  { unit: 'books', item: 'books', step: 'shelf', setting: (p: Character, place: string) => `${p.name} is arranging books on the shelves of a library in ${place}.` },
  { unit: 'number', item: 'tiles', step: 'row', setting: (p: Character, place: string) => `${p.name} is laying a tiled pattern on a church floor in ${place}, with more tiles in each row.` },
  { unit: 'minutes', item: 'minutes', step: 'day', setting: (p: Character, place: string) => `${p.name} is training for a race in ${place} and runs a little longer each day.` },
  { unit: 'packets', item: 'packets', step: 'day', setting: (p: Character, place: string) => `${p.name} sells packets of seeds at a market in ${place}, and sales grow each day.` },
  { unit: 'points', item: 'points', step: 'round', setting: (p: Character, place: string) => `${p.name} keeps the scores at a school quiz in ${place}, where each round is worth more points.` },
  { unit: 'litres', item: 'litres', step: 'day', setting: (p: Character, place: string) => `${p.name} records the water collected in a rain tank in ${place} after each rainy day.` },
] as const;

function guided(build: Build, _index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.skill === 'sequence-term') {
    const { first, step } = sequenceValues(build);
    const position = build.rng.int(6, [10, 15, 25][build.level] ?? 15);
    const pattern = pickFrame(build, 'sequence', PATTERNS);
    const label = capitalise(pattern.step);
    return { body: task({ skill: 'sequence-term', first, step, position, unit: pattern.unit }),
      story: `${pattern.setting(person, place)} ${label} 1 has ${first} ${pattern.item}, ${pattern.step} 2 has ${first + step} and ${pattern.step} 3 has ${first + 2 * step}. Each ${pattern.step} has ${step} more than the one before. The pattern continues. How many ${pattern.item} will there be in ${pattern.step} ${position}?` };
  }
  const { coefficient, constant, value } = algebraValues(build);
  const setting = pickFrame(build, 'algebra', ALGEBRA_SETTINGS);
  const solve = build.objectiveId.endsWith('ALG-E');
  const total = coefficient * value + constant;
  const extra = constant < 0
    ? `${capitalise(person.he)} then gives away ${Math.abs(constant)} ${setting.unit}.`
    : `There ${constant === 1 ? 'is' : 'are'} also ${quantityText(constant, setting.unit)} as ${setting.loose}.`;
  return { body: task({ skill: 'algebra', coefficient, constant, value, operation: solve ? 'solve' : 'evaluate', unit: setting.unit }), story: solve
    ? `${person.name} counts ${setting.unit} at ${setting.where} in ${place}. There are ${coefficient} ${setting.containers}, each with the same number of ${setting.unit}. Let x be the number of ${setting.unit} in one ${setting.container}. ${extra} Altogether there are ${total} ${setting.unit}. This gives the equation ${coefficient}x ${signed(constant)} = ${total}. Solve the equation to find x.`
    : `${person.name} counts ${setting.unit} at ${setting.where} in ${place}. There are ${coefficient} ${setting.containers}, each with x ${setting.unit}. ${extra} So the total is ${coefficient}x ${signed(constant)}. Each ${setting.container} holds ${value} ${setting.unit}. Substitute x = ${value} to find the total number of ${setting.unit}.` };
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.skill === 'sequence-term') {
    const { first, step } = sequenceValues(build);
    const near = build.rng.int(6, 12); const far = near + build.rng.int(5, 12);
    const target = first + (build.rng.int(far + 2, far + 10) - 1) * step + (build.rng.chance(0.5) ? 0 : 1);
    const fits = (target - first) % step === 0; const row = (target - first) / step + 1;
    return { title: `Chairs for a graduation in ${place}`, facts: [first, first + step, first + 2 * step, near, far, target],
      situation: `${person.name} is arranging chairs for a graduation at a school in ${place}. Row 1 has ${first} chairs, row 2 has ${first + step} chairs and row 3 has ${first + 2 * step} chairs. The pattern continues in the same way. The organisers want to know how many chairs will be in row ${near} and in row ${far}. The families of the graduates need one row of exactly ${target} chairs. The organisers must decide whether the pattern can give them such a row, or whether they must set up a separate row.`,
      parts: [
        { body: task({ skill: 'sequence-term', first, step, position: near, unit: 'chairs' }), prompt: `How many chairs will be in row ${near}?` },
        { body: task({ skill: 'sequence-term', first, step, position: far, unit: 'chairs' }), prompt: `How many chairs will be in row ${far}?` },
        { body: { kind: 'open', assessmentGuide: `Each row has ${step} more chairs. Row n has ${first} + (n − 1) × ${step} chairs.\n${target} − ${first} = ${target - first}. ${target - first} ÷ ${step} = ${fits ? row - 1 : `${Math.floor((target - first) / step)} remainder ${(target - first) % step}`}.\n${fits ? `So row ${row} has exactly ${target} chairs. The families can use row ${row}; no separate row is needed.` : `This is not a whole number of steps, so no row has exactly ${target} chairs. The organisers should set up a separate row.`}\nAward scores for the rule, the division and the advice.` },
          prompt: `Advise the organisers whether a row in the pattern will have exactly ${target} chairs, or whether they must set up a separate row. Justify your answer.` },
      ] };
  }
  if (build.objectiveId.endsWith('ALG-D')) {
    const rate = build.rng.int(2, 5); const start = build.rng.int(1, 3);
    const short = build.rng.int(2, 6); const long = short + build.rng.int(3, 8);
    const paid = rate * build.rng.int(long + 2, long + 8) + start;
    const trip = build.rng.int(long + 1, long + 6); const charge = rate * trip + start;
    const offer = clearTarget(charge, build.rng.chance(0.5));
    return { title: `Boda boda charges in ${place}`, facts: [rate, start, short, long, paid, trip, offer],
      situation: `A boda boda rider in ${place}, ${person.name}, charges by distance. In thousands of shillings, the charge for a trip of x kilometres is ${rate}x + ${start}. For example, a charge of 10 means 10,000 shillings. Today ${person.he} makes one trip of ${short} kilometres and one trip of ${long} kilometres. Later, a passenger pays ${paid} thousand shillings for one trip. In the evening, a trader offers ${offer} thousand shillings for a trip of ${trip} kilometres, and ${person.name} must decide whether to accept the offer.`,
      parts: [
        { body: task({ skill: 'algebra', coefficient: rate, constant: start, value: short, operation: 'evaluate', unit: 'number' }), prompt: 'Find the charge, in thousands of shillings, for the shorter trip.' },
        { body: task({ skill: 'algebra', coefficient: rate, constant: start, value: long, operation: 'evaluate', unit: 'number' }), prompt: 'Find the charge, in thousands of shillings, for the longer trip.' },
        { body: { kind: 'open', assessmentGuide: `${rate}x + ${start} = ${paid}\n${rate}x = ${paid} − ${start} = ${paid - start}\nx = ${paid - start} ÷ ${rate} = ${(paid - start) / rate} kilometres.\nCheck: ${rate} × ${(paid - start) / rate} + ${start} = ${paid}.\nAccept a correct trial-and-improvement method with a check.` },
          prompt: 'How long was the passenger’s trip? Show your working.' },
        { body: { kind: 'open', assessmentGuide: `Usual charge for ${trip} kilometres: ${rate} × ${trip} + ${start} = ${charge} thousand shillings.\n${offer >= charge ? `${offer} ≥ ${charge}, so the offer is ${offer - charge} thousand shillings more than the usual charge. ${person.name} should accept it.` : `${offer} < ${charge}, so the offer is ${charge - offer} thousand shillings less than the usual charge. ${person.name} should not accept it, or should ask for ${charge} thousand.`}\nAward scores for the substitution, the comparison with the offer and the advice.` },
          prompt: `Should ${person.name} accept the trader’s offer? Give a reason based on your calculations.` },
      ] };
  }
  const first = algebraValues(build); let second = algebraValues(build);
  if (second.coefficient === first.coefficient && second.value === first.value) second = { ...second, coefficient: second.coefficient + 1 };
  const other = build.cast.place();
  const firstTotal = first.coefficient * first.value + first.constant; const secondTotal = second.coefficient * second.value + second.constant;
  const looseText = (constant: number) => constant < 0 ? `after ${Math.abs(constant)} damaged books are removed` : `with ${constant} loose ${constant === 1 ? 'book' : 'books'}`;
  const lower = Math.min(first.value, second.value); const higher = Math.max(first.value, second.value);
  const learners = lower === higher ? clearTarget(lower, build.rng.chance(0.5)) : build.rng.int(lower + 1, higher);
  const enough = (value: number) => value >= learners ? `${value} ≥ ${learners}, so one box is enough for a reading group.` : `${value} < ${learners}, so one box is not enough for a reading group.`;
  return { title: `Library deliveries in ${place} and ${other}`, facts: [first.coefficient, Math.abs(first.constant), firstTotal, second.coefficient, Math.abs(second.constant), secondTotal, learners],
    situation: `${person.name} delivers books to school libraries. The books are packed in boxes. All the boxes for one school hold the same number of books. A school in ${place} receives ${first.coefficient} boxes ${looseText(first.constant)}, making ${firstTotal} books altogether. A school in ${other} receives ${second.coefficient} boxes ${looseText(second.constant)}, making ${secondTotal} books altogether. At both schools, a reading group has ${learners} learners, and each learner needs one book. ${person.name} must decide at which school one unopened box can be given to each reading group.`,
    parts: [
      { body: task({ skill: 'algebra', ...first, operation: 'solve', unit: 'books' }), prompt: `Form an equation and solve it to find the number of books in one box for the school in ${place}.` },
      { body: task({ skill: 'algebra', ...second, operation: 'solve', unit: 'books' }), prompt: `Form an equation and solve it to find the number of books in one box for the school in ${other}.` },
      { body: { kind: 'open', assessmentGuide: `${place}: ${first.coefficient}x ${signed(first.constant)} = ${firstTotal}, so x = ${first.value}. Check: ${first.coefficient} × ${first.value} ${signed(first.constant)} = ${firstTotal}.\n${enough(first.value)}\n${other}: ${second.coefficient}x ${signed(second.constant)} = ${secondTotal}, so x = ${second.value}. Check: ${second.coefficient} × ${second.value} ${signed(second.constant)} = ${secondTotal}.\n${enough(second.value)}\nAward scores for each substitution check and a correct decision for each school.` },
        prompt: `Advise ${person.name} at which school, if either, one box can be given to each reading group. Check both answers by substituting them into your equations.` },
    ] };
}

/** A second extended scenario per outcome, so two extended items never share a setting. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.skill === 'sequence-term') {
    const { first, step } = sequenceValues(build);
    const near = build.rng.int(5, 10); const far = near + build.rng.int(6, 14);
    const target = first + (build.rng.int(far + 2, far + 8) - 1) * step + build.rng.int(0, step - 1);
    const whole = Math.floor((target - first) / step); const week = whole + 2;
    const offered = week + (build.rng.chance(0.5) ? 1 : -1) * build.rng.int(2, 4);
    return { title: `Coffee seedlings near ${place}`, facts: [first, first + step, first + 2 * step, near, far, target, offered],
      situation: `${person.name} is a coffee farmer near ${place}. ${capitalise(person.he)} plants new coffee seedlings every week. In week 1 ${person.he} plants ${first} seedlings, in week 2 ${person.he} plants ${first + step} seedlings and in week 3 ${person.he} plants ${first + 2 * step} seedlings. The pattern continues in the same way. A farmers’ group wants to know how many seedlings ${person.he} will plant in week ${near} and in week ${far}. ${person.name} will need a second worker in the first week that ${person.he} plants more than ${target} seedlings. The group can send a worker from week ${offered} onwards. ${person.name} is not sure whether that will be soon enough.`,
      parts: [
        { body: task({ skill: 'sequence-term', first, step, position: near, unit: 'seedlings' }), prompt: `How many seedlings will ${person.name} plant in week ${near}?` },
        { body: task({ skill: 'sequence-term', first, step, position: far, unit: 'seedlings' }), prompt: `How many seedlings will ${person.name} plant in week ${far}?` },
        { body: { kind: 'open', assessmentGuide: `Week n has ${first} + (n − 1) × ${step} seedlings.\n${target} − ${first} = ${target - first}. ${target - first} ÷ ${step} = ${whole}${(target - first) % step ? ` remainder ${(target - first) % step}` : ''}.\nWeek ${whole + 1}: ${first} + ${whole} × ${step} = ${first + whole * step} seedlings, which is not more than ${target}.\nWeek ${week}: ${first} + ${whole + 1} × ${step} = ${first + (whole + 1) * step} seedlings, which is more than ${target}.\nThe second worker is needed from week ${week}.\n${offered <= week ? `Week ${offered} is not later than week ${week}, so the group's offer is soon enough.` : `Week ${offered} is ${offered - week} weeks after week ${week}, so the offer is too late. ${person.name} should find another worker.`}\nAward scores for the rule, checking the weeks on both sides of ${target}, the comparison with week ${offered} and the advice.` },
          prompt: `Advise ${person.name} whether the group's worker will come soon enough. Justify your answer.` },
      ] };
  }
  if (build.objectiveId.endsWith('ALG-D')) {
    const perTable = build.rng.int(6, 10); const top = build.rng.int(2, 6);
    const small = build.rng.int(4, 9); const large = small + build.rng.int(4, 10);
    const chairs = perTable * build.rng.int(large + 2, large + 8) + top + build.rng.int(1, perTable - 1);
    const most = Math.floor((chairs - top) / perTable);
    const booking = build.rng.chance(0.5) ? most + build.rng.int(2, 4) : most - build.rng.int(2, 4);
    const needed = perTable * booking + top;
    return { title: `A wedding reception in ${place}`, facts: [perTable, top, small, large, chairs, booking],
      situation: `${person.name} runs a hall in ${place} that is hired for weddings. Guests sit at round tables, with ${perTable} chairs at each table. There are also ${top} chairs at the high table for the bride, the groom and their families. So the number of chairs needed for x round tables is ${perTable}x + ${top}. On Saturday a small wedding uses ${small} round tables. On Sunday a larger wedding uses ${large} round tables. The hall owns ${chairs} chairs in total. A couple wants to book the hall next month with ${booking} round tables, and ${person.name} must decide whether to hire extra chairs.`,
      parts: [
        { body: task({ skill: 'algebra', coefficient: perTable, constant: top, value: small, operation: 'evaluate', unit: 'number' }), prompt: 'How many chairs are needed for the small wedding on Saturday?' },
        { body: task({ skill: 'algebra', coefficient: perTable, constant: top, value: large, operation: 'evaluate', unit: 'number' }), prompt: 'How many chairs are needed for the larger wedding on Sunday?' },
        { body: { kind: 'open', assessmentGuide: `The chairs needed must not be more than ${chairs}.\n${perTable}x + ${top} ≤ ${chairs}, so ${perTable}x ≤ ${chairs} − ${top} = ${chairs - top}.\n${chairs - top} ÷ ${perTable} = ${most} remainder ${(chairs - top) % perTable}.\nCheck: x = ${most} gives ${perTable} × ${most} + ${top} = ${perTable * most + top} chairs (enough). x = ${most + 1} gives ${perTable * (most + 1) + top} chairs (too many).\nThe greatest number of round tables is ${most}.\nAward scores for substitution, the division, the check on both sides and a whole-number answer.` },
          prompt: 'What is the greatest number of round tables the hall can set with the chairs it owns? Show your working.' },
        { body: { kind: 'open', assessmentGuide: `Chairs needed for ${booking} round tables: ${perTable} × ${booking} + ${top} = ${needed}.\n${needed <= chairs ? `${needed} ≤ ${chairs}, so the hall has enough chairs, with ${chairs - needed} to spare. No extra chairs are needed.` : `${needed} > ${chairs}, so ${person.name} should hire ${needed - chairs} extra chairs.`}\nAccept comparing ${booking} with the answer to part (c), ${most} tables.\nAward scores for the substitution, the comparison and the advice.` },
          prompt: `Advise ${person.name} whether to hire extra chairs for the booking. Support your advice with calculations.` },
      ] };
  }
  const monday = algebraValues(build); let tuesday = algebraValues(build);
  if (tuesday.coefficient === monday.coefficient && tuesday.value === monday.value) tuesday = { ...tuesday, coefficient: tuesday.coefficient + 1 };
  const mondayTotal = monday.coefficient * monday.value + monday.constant; const tuesdayTotal = tuesday.coefficient * tuesday.value + tuesday.constant;
  const lower = Math.min(monday.value, tuesday.value); const higher = Math.max(monday.value, tuesday.value);
  const least = lower === higher ? lower : build.rng.int(lower + 1, higher);
  const catchText = (constant: number, boxes: number, size: string) => constant < 0
    ? `${person.he} fills ${boxes} ${size} cool boxes, then takes ${Math.abs(constant)} kilograms out of the boxes to feed the crew, leaving`
    : `${person.he} fills ${boxes} ${size} cool boxes and puts ${constant} more kilograms in a basket, making`;
  const meets = (value: number) => value >= least ? `${value} ≥ ${least}, so these boxes can be sold to the trader.` : `${value} < ${least}, so these boxes cannot be sold to the trader.`;
  return { title: `Fish catches at a landing site in ${place}`, facts: [monday.coefficient, Math.abs(monday.constant), mondayTotal, tuesday.coefficient, Math.abs(tuesday.constant), tuesdayTotal, least],
    situation: `${person.name} catches fish from a boat at a landing site near ${place}. ${capitalise(person.he)} packs the fish in cool boxes. All the cool boxes of one colour hold the same mass of fish. On Monday ${catchText(monday.constant, monday.coefficient, 'blue')} ${mondayTotal} kilograms of fish altogether. On Tuesday ${catchText(tuesday.constant, tuesday.coefficient, 'green')} ${tuesdayTotal} kilograms of fish altogether. A trader from the town buys only the boxes that held at least ${least} kilograms each when they were filled. ${person.name} must decide which boxes to offer the trader.`,
    parts: [
      { body: task({ skill: 'algebra', ...monday, operation: 'solve', unit: 'kilograms' }), prompt: 'Form an equation and solve it to find the mass of fish in one blue cool box.' },
      { body: task({ skill: 'algebra', ...tuesday, operation: 'solve', unit: 'kilograms' }), prompt: 'Form an equation and solve it to find the mass of fish in one green cool box.' },
      { body: { kind: 'open', assessmentGuide: `Blue box: ${monday.coefficient}x ${signed(monday.constant)} = ${mondayTotal}, so x = ${monday.value} kilograms. Check: ${monday.coefficient} × ${monday.value} ${signed(monday.constant)} = ${mondayTotal}.\n${meets(monday.value)}\nGreen box: ${tuesday.coefficient}x ${signed(tuesday.constant)} = ${tuesdayTotal}, so x = ${tuesday.value} kilograms. Check: ${tuesday.coefficient} × ${tuesday.value} ${signed(tuesday.constant)} = ${tuesdayTotal}.\n${meets(tuesday.value)}\nAward scores for each check by substitution and a correct decision for each colour of box.` },
        prompt: `Advise ${person.name} which boxes to offer the trader: the blue boxes, the green boxes or both. Check your answers by substituting them into your equations.` },
    ] };
}

export const algebraBuilder: TopicBuilder = {
  guided, extended, extendedAlt,
  shortBody: (body) => body.kind === 'math-task' && (body.task.skill === 'algebra' || body.task.skill === 'sequence-term') ? { ...body, task: { ...body.task, unit: 'number' } } : body,
};
