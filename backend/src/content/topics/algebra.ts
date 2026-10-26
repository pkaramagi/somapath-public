import { quantityText, type MathTask } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

const task = (value: MathTask): QuestionBody => ({ kind: 'math-task', task: value });
const signed = (constant: number) => `${constant < 0 ? '−' : '+'} ${Math.abs(constant)}`;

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
      situation: `${person.name} is arranging chairs for a graduation at a school in ${place}. Row 1 has ${first} chairs, row 2 has ${first + step} chairs and row 3 has ${first + 2 * step} chairs. The pattern continues in the same way. The organisers want to know how many chairs will be in row ${near} and in row ${far}. They also ask whether any row could have exactly ${target} chairs.`,
      parts: [
        { body: task({ skill: 'sequence-term', first, step, position: near, unit: 'chairs' }), prompt: `How many chairs will be in row ${near}?` },
        { body: task({ skill: 'sequence-term', first, step, position: far, unit: 'chairs' }), prompt: `How many chairs will be in row ${far}?` },
        { body: { kind: 'open', assessmentGuide: `Each row has ${step} more chairs. Row n has ${first} + (n − 1) × ${step} chairs.\n${target} − ${first} = ${target - first}. ${target - first} ÷ ${step} = ${fits ? row - 1 : `${Math.floor((target - first) / step)} remainder ${(target - first) % step}`}.\n${fits ? `So row ${row} has exactly ${target} chairs.` : `This is not a whole number of steps, so no row has exactly ${target} chairs.`}\nAward marks for the rule, the division and the conclusion.` },
          prompt: `Could any row have exactly ${target} chairs? Explain your answer.` },
      ] };
  }
  if (build.objectiveId.endsWith('ALG-D')) {
    const rate = build.rng.int(2, 5); const start = build.rng.int(1, 3);
    const short = build.rng.int(2, 6); const long = short + build.rng.int(3, 8);
    const paid = rate * build.rng.int(long + 2, long + 8) + start;
    return { title: `Boda boda charges in ${place}`, facts: [rate, start, short, long, paid],
      situation: `A boda boda rider in ${place}, ${person.name}, charges by distance. In thousands of shillings, the charge for a trip of x kilometres is ${rate}x + ${start}. For example, a charge of 10 means 10,000 shillings. Today ${person.he} makes one trip of ${short} kilometres and one trip of ${long} kilometres. Later, a passenger pays ${paid} thousand shillings for one trip.`,
      parts: [
        { body: task({ skill: 'algebra', coefficient: rate, constant: start, value: short, operation: 'evaluate', unit: 'number' }), prompt: 'Find the charge, in thousands of shillings, for the shorter trip.' },
        { body: task({ skill: 'algebra', coefficient: rate, constant: start, value: long, operation: 'evaluate', unit: 'number' }), prompt: 'Find the charge, in thousands of shillings, for the longer trip.' },
        { body: { kind: 'open', assessmentGuide: `${rate}x + ${start} = ${paid}\n${rate}x = ${paid} − ${start} = ${paid - start}\nx = ${paid - start} ÷ ${rate} = ${(paid - start) / rate} kilometres.\nCheck: ${rate} × ${(paid - start) / rate} + ${start} = ${paid}.\nAccept a correct trial-and-improvement method with a check.` },
          prompt: 'How long was the passenger’s trip? Show your working.' },
      ] };
  }
  const first = algebraValues(build); let second = algebraValues(build);
  if (second.coefficient === first.coefficient && second.value === first.value) second = { ...second, coefficient: second.coefficient + 1 };
  const other = build.cast.place();
  const firstTotal = first.coefficient * first.value + first.constant; const secondTotal = second.coefficient * second.value + second.constant;
  const looseText = (constant: number) => constant < 0 ? `after ${Math.abs(constant)} damaged books are removed` : `with ${constant} loose ${constant === 1 ? 'book' : 'books'}`;
  return { title: `Library deliveries in ${place} and ${other}`, facts: [first.coefficient, Math.abs(first.constant), firstTotal, second.coefficient, Math.abs(second.constant), secondTotal],
    situation: `${person.name} delivers books to school libraries. The books are packed in boxes. All the boxes for one school hold the same number of books. A school in ${place} receives ${first.coefficient} boxes ${looseText(first.constant)}, making ${firstTotal} books altogether. A school in ${other} receives ${second.coefficient} boxes ${looseText(second.constant)}, making ${secondTotal} books altogether.`,
    parts: [
      { body: task({ skill: 'algebra', ...first, operation: 'solve', unit: 'books' }), prompt: `Form an equation and solve it to find the number of books in one box for the school in ${place}.` },
      { body: task({ skill: 'algebra', ...second, operation: 'solve', unit: 'books' }), prompt: `Form an equation and solve it to find the number of books in one box for the school in ${other}.` },
      { body: { kind: 'open', assessmentGuide: `${place}: ${first.coefficient}x ${signed(first.constant)} = ${firstTotal}, so x = ${first.value}. Check: ${first.coefficient} × ${first.value} ${signed(first.constant)} = ${firstTotal}.\n${other}: ${second.coefficient}x ${signed(second.constant)} = ${secondTotal}, so x = ${second.value}. Check: ${second.coefficient} × ${second.value} ${signed(second.constant)} = ${secondTotal}.\n${first.value === second.value ? 'The boxes hold the same number of books.' : `The boxes for ${first.value > second.value ? place : other} hold more books.`}\nAward marks for each substitution check and the comparison.` },
        prompt: 'Which school’s boxes hold more books? Check both answers by substituting them into your equations.' },
    ] };
}

export const algebraBuilder: TopicBuilder = {
  guided, extended,
  shortBody: (body) => body.kind === 'math-task' && (body.task.skill === 'algebra' || body.task.skill === 'sequence-term') ? { ...body, task: { ...body.task, unit: 'number' } } : body,
};
