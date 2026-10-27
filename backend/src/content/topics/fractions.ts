import { decimalText, fractionText, simplifyFraction, type MathTask, type Rational } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

const fmt = (value: number) => value.toLocaleString('en-UG');
const task = (value: MathTask): QuestionBody => ({ kind: 'math-task', task: value });
const ratio = (numerator: number, denominator: number): Rational => simplifyFraction(numerator, denominator);
const OPERATIONS = ['addition', 'subtraction', 'multiplication', 'division'] as const;
type Operation = typeof OPERATIONS[number];

/** A proper fraction that does not simplify to a whole number. */
function properFraction(build: Build): Rational {
  const denominator = build.rng.pick(build.level === 0 ? [2, 3, 4, 5, 6, 8] : [3, 4, 5, 6, 8, 9, 10, 12]);
  return ratio(build.rng.int(1, denominator - 1), denominator);
}
/** Decimals in quarters, tenths or hundredths, so every answer terminates. */
function decimalAmount(build: Build, low: number, high: number): Rational {
  const denominator = build.level === 0 ? 2 : build.level === 1 ? 4 : 20;
  // A whole number would not practise decimals, so keep a fractional part.
  let numerator = build.rng.int(low * denominator, high * denominator);
  for (let attempt = 0; attempt < 20 && numerator % denominator === 0; attempt++) numerator = build.rng.int(low * denominator, high * denominator);
  return ratio(numerator % denominator === 0 ? numerator + 1 : numerator, denominator);
}
const text = (value: Rational, decimal: boolean) => decimal ? decimalText(value) ?? fractionText(value) : fractionText(value);
const compare = (a: Rational, b: Rational) => a.numerator * b.denominator - b.numerator * a.denominator;
/** A round limit clearly above or below `value` (by a tenth of it, and at least 2), so a decision never rests on rounding. */
function clearTarget(value: number, above: boolean, step = 1): number {
  const gap = Math.max(2, Math.ceil(Math.abs(value) / 10));
  const below = Math.floor((value - gap) / step) * step;
  return above || below < Math.max(step, 2) ? Math.ceil((value + gap) / step) * step : below;
}

function rationalOperands(build: Build, operation: Operation, decimal: boolean): [Rational, Rational] {
  const amount = (low: number, high: number) => decimal ? decimalAmount(build, low, high) : properFraction(build);
  for (let attempt = 0; attempt < 30; attempt++) {
    if (operation === 'addition') return [amount(1, 6 + build.level * 4), amount(1, 4)];
    if (operation === 'subtraction') {
      const [left, right] = [amount(3, 8 + build.level * 4), amount(1, 3)];
      if (compare(left, right) > 0) return [left, right];
      continue;
    }
    if (operation === 'multiplication') {
      const whole = decimal || build.level === 0 || build.rng.chance(0.5);
      return [amount(1, 4), whole ? ratio(build.rng.int(2, 6), 1) : properFraction(build)];
    }
    const size = decimal ? build.rng.pick([ratio(1, 2), ratio(1, 4), ratio(1, 5)]) : build.level === 0 ? build.rng.pick([ratio(1, 2), ratio(1, 4), ratio(1, 3)]) : properFraction(build);
    const count = build.rng.int(3, 8 + build.level * 4);
    return [ratio(size.numerator * count, size.denominator), size];
  }
  return [ratio(3, 4), ratio(1, 4)];
}

type RationalUnit = Extract<MathTask, { skill: 'rational-calculation' }>['unit'];
/** A story setting that also fixes the unit of the answer, so the answer always matches the story. */
interface RationalFrame {
  unit: RationalUnit;
  story: (person: Character, place: string, left: string, right: string) => string;
  /**
   * Fraction practice uses amounts below one; decimal practice uses amounts from one to about twelve.
   * A frame marked for one kind only would be unrealistic with the other (a dairy selling 3/4 litre a day).
   */
  only?: 'fraction' | 'decimal';
}

const ADDITION: readonly RationalFrame[] = [
  { unit: 'number', story: (p, place, l, r) => `${p.name} has a garden in ${place}. ${capitalise(p.he)} plants beans on ${l} of the garden and groundnuts on ${r} of it. What fraction of the garden is planted altogether?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} buys ${l} kilograms of rice and ${r} kilograms of beans at a market in ${place}. What is the total mass of the food?` },
  { unit: 'litres', story: (p, place, l, r) => `${p.name} makes juice for a family meal in ${place}. ${capitalise(p.he)} mixes ${l} litres of mango juice with ${r} litres of passion fruit juice. How many litres of juice are there altogether?` },
  { unit: 'number', story: (p, place, l, r) => `${p.name} sprays a coffee field near ${place}. ${capitalise(p.he)} sprays ${l} of the field in the morning and ${r} of it in the afternoon. What fraction of the field is sprayed?` },
  { unit: 'litres', story: (p, place, l, r) => `${p.name} milks two cows on a farm near ${place}. One gives ${l} litres and the other gives ${r} litres. How many litres of milk is that altogether?`, only: 'decimal' },
  { unit: 'number', story: (p, place, l, r) => `${p.name} reads a story book in ${place}. ${capitalise(p.he)} reads ${l} of the book on Saturday and ${r} of it on Sunday. What fraction of the book has ${p.he} read?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} buys sugar for a shop in ${place}. ${capitalise(p.he)} buys ${l} kilograms on Monday and ${r} kilograms on Friday. How many kilograms is that altogether?` },
  { unit: 'number', story: (p, place, l, r) => `${p.name} paints a classroom in ${place}. ${capitalise(p.he)} paints ${l} of the walls on the first day and ${r} on the second day. What fraction of the walls is painted?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} weighs two sacks of groundnuts at a market in ${place}. One has ${l} kilograms and the other has ${r} kilograms. What is the total mass?`, only: 'decimal' },
  { unit: 'litres', story: (p, place, l, r) => `${p.name} buys cooking oil in ${place}: ${l} litres at one shop and ${r} litres at another. How many litres does ${p.he} buy altogether?` },
];
const SUBTRACTION: readonly RationalFrame[] = [
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} buys ${l} kilograms of sugar at a shop in ${place}. ${capitalise(p.he)} uses ${r} kilograms to make juice for a party. How many kilograms are left?` },
  { unit: 'litres', story: (p, place, l, r) => `${p.name} has ${l} litres of milk at a dairy in ${place}. ${capitalise(p.he)} sells ${r} litres in the morning. How many litres are left?`, only: 'decimal' },
  { unit: 'litres', story: (p, place, l, r) => `A boda boda in ${place} has ${l} litres of petrol in its tank. ${p.name} uses ${r} litres on a trip. How many litres are left?`, only: 'decimal' },
  { unit: 'litres', story: (p, place, l, r) => `A bottle of liquid soap at a clinic in ${place} holds ${l} litres. ${p.name} uses ${r} litres to wash hands during one morning. How many litres are left?`, only: 'fraction' },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} has ${l} kilograms of wheat flour in ${place}. ${capitalise(p.he)} uses ${r} kilograms to make mandazi. How much flour is left?` },
  { unit: 'number', story: (p, place, l, r) => `${p.name} owns a plot of land near ${place}. ${capitalise(p.he)} uses ${l} of it for farming and sells ${r} of the plot. What fraction of the plot is still farmed?` },
  { unit: 'litres', story: (p, place, l, r) => `${p.name} buys ${l} litres of paraffin for a lamp in ${place}. After a week, ${r} litres have been used. How many litres are left?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} has ${l} kilograms of rice at a school kitchen in ${place}. The cook uses ${r} kilograms for lunch. How many kilograms are left?`, only: 'decimal' },
  { unit: 'litres', story: (p, place, l, r) => `${p.name} makes ${l} litres of juice for a party in ${place}. The guests drink ${r} litres. How much juice is left?`, only: 'decimal' },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} picks ${l} kilograms of coffee near ${place}. ${capitalise(p.he)} sells ${r} kilograms at the market. How many kilograms are left?`, only: 'decimal' },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} has ${l} kilograms of salt in a tin at home in ${place}. ${capitalise(p.he)} uses ${r} kilograms to preserve fish. How many kilograms are left?`, only: 'fraction' },
];
/** Multiplication by a whole number: an amount repeated. */
const REPEATED: readonly RationalFrame[] = [
  { unit: 'litres', story: (p, place, l, r) => `${p.name} sells milk in ${place}. One customer buys ${l} litres every day. How many litres does the customer buy in ${r} days?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} cooks for a family in ${place} and uses ${l} kilograms of beans each day. How many kilograms are used in ${r} days?` },
  { unit: 'litres', story: (p, place, l, r) => `${p.name}'s boda boda uses ${l} litres of petrol for each trip from ${place}. How many litres are used for ${r} trips?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} packs bags of sugar in ${place}. Each bag holds ${l} kilograms. How many kilograms are in ${r} bags?` },
  { unit: 'litres', story: (p, place, l, r) => `${p.name} rears calves on a farm near ${place}. Each calf drinks ${l} litres of milk a day. How many litres do ${r} calves drink in a day?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} feeds chickens on a farm near ${place}, giving ${l} kilograms of feed each day. How much feed is needed for ${r} days?` },
];
/** Multiplication by a fraction: part of an amount. */
const PART_OF: readonly RationalFrame[] = [
  { unit: 'litres', story: (p, place, l, r) => `${p.name} has ${l} litres of milk at home in ${place}. ${capitalise(p.he)} uses ${r} of it to make tea. How many litres are used?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} has ${l} kilograms of maize flour in ${place}. ${capitalise(p.he)} gives ${r} of it to a neighbour. How many kilograms does ${p.he} give?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} keeps ${l} kilograms of bean seeds in a tin near ${place} and plants ${r} of them this season. How many kilograms are planted?` },
  { unit: 'litres', story: (p, place, l, r) => `${p.name} carries a water bottle that holds ${l} litres to school in ${place}. ${capitalise(p.he)} drinks ${r} of it before lunch. How many litres does ${p.he} drink?` },
  { unit: 'kilograms', story: (p, place, l, r) => `${p.name} buys ${l} kilograms of meat for a family supper in ${place}. ${r} of it is roasted. How many kilograms are roasted?` },
  { unit: 'litres', story: (p, place, l, r) => `${p.name} has ${l} litres of paint in ${place}. ${capitalise(p.he)} uses ${r} of it on a door. How many litres are used?` },
];
const DIVISION: readonly RationalFrame[] = [
  { unit: 'bottles', story: (p, place, l, r) => `${p.name} makes passion fruit juice in ${place}. ${capitalise(p.he)} has ${l} litres, and each bottle holds ${r} litres. How many bottles can ${p.he} fill?` },
  { unit: 'packets', story: (p, place, l, r) => `${p.name} packs sugar at a shop in ${place}. ${capitalise(p.he)} has ${l} kilograms, and each packet holds ${r} kilograms. How many packets can ${p.he} fill?` },
  { unit: 'bottles', story: (p, place, l, r) => `${p.name} sells honey in ${place}. ${capitalise(p.he)} has ${l} litres, and each bottle holds ${r} litres. How many bottles can ${p.he} fill?` },
  { unit: 'packets', story: (p, place, l, r) => `${p.name} packs groundnuts in ${place}. There are ${l} kilograms, and each packet takes ${r} kilograms. How many packets can be made?` },
  { unit: 'bottles', story: (p, place, l, r) => `${p.name} shares ${l} litres of cooking oil into small bottles at a market in ${place}. Each bottle holds ${r} litres. How many bottles are filled?` },
  { unit: 'packets', story: (p, place, l, r) => `${p.name} makes packets of rice for a church in ${place}. There are ${l} kilograms, and each packet holds ${r} kilograms. How many packets can be made?` },
  { unit: 'bottles', story: (p, place, l, r) => `${p.name} fills water bottles for a sports day in ${place}. There are ${l} litres, and each bottle holds ${r} litres. How many bottles can be filled?` },
  { unit: 'packets', story: (p, place, l, r) => `${p.name} weighs out tea leaves at a shop in ${place}. There are ${l} kilograms, and each packet holds ${r} kilograms. How many packets is that?` },
  { unit: 'bottles', story: (p, place, l, r) => `${p.name} makes yoghurt in ${place}. ${capitalise(p.he)} has ${l} litres, and each bottle holds ${r} litres. How many bottles can ${p.he} fill?` },
  { unit: 'packets', story: (p, place, l, r) => `${p.name} packs salt in ${place}. There are ${l} kilograms, and each packet holds ${r} kilograms. How many packets can be filled?` },
];

type Direction = Extract<MathTask, { skill: 'fraction-percent' }>['direction'];
/** Settings for each conversion. `share` is the fraction, decimal or percentage as written in the story. */
const CONVERSIONS: Record<Direction, readonly ((p: Character, place: string, share: string) => string)[]> = {
  'fraction-to-percent': [
    (p, place, share) => `${p.name} sits a mathematics test at a school in ${place} and gets ${share} questions right. Write the score as a percentage.`,
    (p, place, share) => `In a village near ${place}, ${share} homes have a water tank. ${p.name} wants to report this as a percentage.`,
    (p, place, share) => `${p.name} plants seeds in ${place}, and ${share} seeds grow. Write the share that grew as a percentage.`,
  ],
  'percent-to-fraction': [
    (p, place, share) => `A survey at a school in ${place} finds that ${share} of the learners walk to school. ${p.name} wants this as a fraction in its simplest form.`,
    (p, place, share) => `A shop in ${place} says that ${share} of its stock is maize flour. ${p.name} wants this as a fraction in its simplest form.`,
    (p, place, share) => `${p.name} reads that ${share} of the land near ${place} is forest. Write this as a fraction in its simplest form.`,
  ],
  'decimal-to-percent': [
    (p, place, share) => `A health report from ${place} says that ${share} of the families sleep under a mosquito net. ${p.name} wants this as a percentage.`,
    (p, place, share) => `${p.name}'s phone battery shows ${share} of its charge left in ${place}. Write this as a percentage.`,
    (p, place, share) => `A farm near ${place} has used ${share} of its fertiliser. ${p.name} wants this as a percentage.`,
  ],
  'percent-to-decimal': [
    (p, place, share) => `A savings and credit cooperative (SACCO) in ${place} pays interest of ${share} each year. ${p.name} needs this rate as a decimal for a calculator.`,
    (p, place, share) => `A shop in ${place} gives a discount of ${share}. ${p.name} wants to write the rate as a decimal.`,
    (p, place, share) => `${p.name} reads that ${share} of the votes in a school election in ${place} went to one candidate. Write this as a decimal.`,
  ],
};

interface AmountFrame { unit: 'shillings' | 'kilograms' | 'litres' | 'bags'; story: (p: Character, place: string, amount: string, percent: number) => string }
const PERCENT_OF: readonly AmountFrame[] = [
  { unit: 'shillings', story: (p, place, a, n) => `${p.name} earns ${a} shillings a month selling chapati in ${place} and saves ${n}% of it in a savings group. How much does ${p.he} save?` },
  { unit: 'kilograms', story: (p, place, a, n) => `${p.name} harvests ${a} kilograms of coffee near ${place} and sells ${n}% of it to a cooperative. How many kilograms are sold?` },
  { unit: 'shillings', story: (p, place, a, n) => `${p.name} is the bursar of a school in ${place}. The school has a budget of ${a} shillings and spends ${n}% of it on textbooks. How much is spent on textbooks?` },
  { unit: 'litres', story: (p, place, a, n) => `${p.name} runs a dairy in ${place}. It collects ${a} litres of milk and turns ${n}% of it into yoghurt. How many litres become yoghurt?` },
  { unit: 'shillings', story: (p, place, a, n) => `${p.name} pays ${a} shillings rent for a shop in ${place}. The owner of the building raises the rent by ${n}%. How many shillings is the increase?` },
  { unit: 'bags', story: (p, place, a, n) => `${p.name} keeps a store in ${place} that holds ${a} bags of maize. ${n}% of the bags are sold this week. How many bags are sold?` },
  { unit: 'kilograms', story: (p, place, a, n) => `${p.name} grows ${a} kilograms of tomatoes near ${place}. ${n}% of them go bad before market day. How many kilograms go bad?` },
  { unit: 'shillings', story: (p, place, a, n) => `${p.name} leads a youth group in ${place}. The group makes ${a} shillings profit and gives ${n}% to a children's home. How much do they give?` },
  { unit: 'litres', story: (p, place, a, n) => `${p.name} has a tank in ${place} that holds ${a} litres of water. ${n}% of it is used for the garden. How many litres are used?` },
  { unit: 'shillings', story: (p, place, a, n) => `${p.name} sells a goat in ${place} for ${a} shillings and pays ${n}% of the price to the market agent. How much does the agent get?` },
];

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'rational-calculation': {
      const decimal = build.objectiveId.endsWith('FPD-D');
      const operation = OPERATIONS[index % 4] ?? 'addition';
      const [left, right] = rationalOperands(build, operation, decimal);
      const rightText = right.denominator === 1 ? String(right.numerator) : text(right, decimal);
      const kind = decimal ? 'decimal' : 'fraction';
      // "Part of one whole" stories (a garden, a book) only make sense when every part, and any total, is at most one.
      const total = operation === 'addition' ? ratio(left.numerator * right.denominator + right.numerator * left.denominator, left.denominator * right.denominator) : left;
      const partsOfWhole = !decimal && compare(total, ratio(1, 1)) <= 0;
      const frames = (operation === 'addition' ? ADDITION : operation === 'subtraction' ? SUBTRACTION : operation === 'division' ? DIVISION : right.denominator === 1 ? REPEATED : PART_OF)
        .filter((frame) => (frame.only ?? kind) === kind && (frame.unit !== 'number' || partsOfWhole));
      const key = operation === 'multiplication' ? (right.denominator === 1 ? 'repeated' : 'part-of') : operation;
      const frame = pickFrame(build, `rational-${key}-${kind}-${partsOfWhole}`, frames);
      const story = frame.story(person, place, text(left, decimal), rightText).replace(/(?<![\d.,/])1 (litre|kilogram)s\b/g, '1 $1');
      return { body: task({ skill: 'rational-calculation', left, right, operation, format: decimal ? 'decimal' : 'fraction', unit: frame.unit }), story };
    }
    case 'fraction-percent': {
      const direction = (['fraction-to-percent', 'percent-to-fraction', 'decimal-to-percent', 'percent-to-decimal'] as const)[index % 4] ?? 'fraction-to-percent';
      const denominator = build.rng.pick(build.level === 0 ? [2, 4, 5, 10] : build.level === 1 ? [4, 5, 20, 25] : [8, 20, 25, 40, 50]);
      const fraction = { numerator: build.rng.int(1, denominator - 1), denominator };
      const percent = decimalText(ratio(fraction.numerator * 100, denominator)) ?? '';
      const share = direction === 'fraction-to-percent' ? `${fraction.numerator} out of ${denominator}` : direction === 'decimal-to-percent' ? decimalText(fraction) ?? '' : `${percent}%`;
      const intro = 'A percentage is a number out of 100.';
      return { body: task({ skill: 'fraction-percent', fraction, direction }), story: `${pickFrame(build, direction, CONVERSIONS[direction])(person, place, share)} ${intro} The share stays the same; only the way of writing it changes.` };
    }
    case 'percentage-amount': {
      const percent = build.rng.pick([10, 20, 25, 50, 5, 15, 30, 40, 60, 75].slice(0, 4 + build.level * 3));
      const frame = pickFrame(build, 'percentage-amount', PERCENT_OF);
      const amount = frame.unit === 'shillings' ? 20_000 * build.rng.int(2, 10 + build.level * 15) : 20 * build.rng.int(2, 10 + build.level * 10);
      return { body: task({ skill: 'percentage-amount', amount, percent, unit: frame.unit }), story: frame.story(person, place, fmt(amount), percent) };
    }
    default: throw new Error(`No fractions builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const he = capitalise(person.he);
  switch (build.definition.skill) {
    case 'rational-calculation': {
      if (build.objectiveId.endsWith('FPD-D')) {
        const packet = build.level === 2 ? ratio(1, 4) : ratio(1, 2);
        const packets = build.rng.int(4, 12);
        const remaining = ratio(packet.numerator * packets, packet.denominator);
        const morning = decimalAmount(build, 1, 4); const afternoon = decimalAmount(build, 1, 3);
        const sold = ratio(morning.numerator * afternoon.denominator + afternoon.numerator * morning.denominator, morning.denominator * afternoon.denominator);
        const stock = ratio(remaining.numerator * sold.denominator + sold.numerator * remaining.denominator, remaining.denominator * sold.denominator);
        const [stockText, morningText, afternoonText, packetText] = [stock, morning, afternoon, packet].map((value) => decimalText(value) ?? '');
        const order = clearTarget(packets, build.rng.chance(0.5));
        return { title: `Selling sugar in ${place}`, facts: [...[stockText, morningText, afternoonText, packetText].map(Number), order],
          situation: `${person.name} sells sugar at a shop in ${place}. At the start of the day ${person.he} has ${stockText} kilograms of sugar. ${he} sells ${morningText} kilograms in the morning and ${afternoonText} kilograms in the afternoon. In the evening, ${person.he} packs the sugar that is left into small packets. Each packet holds ${packetText} kilograms. A school canteen has ordered ${order} packets for tomorrow. ${person.name} must decide whether to buy more sugar tonight.`,
          parts: [
            { body: task({ skill: 'rational-calculation', left: morning, right: afternoon, operation: 'addition', format: 'decimal', unit: 'kilograms' }), prompt: 'How many kilograms of sugar are sold during the day?' },
            { body: task({ skill: 'rational-calculation', left: stock, right: sold, operation: 'subtraction', format: 'decimal', unit: 'kilograms' }), prompt: 'How many kilograms are left in the evening?' },
            { body: task({ skill: 'rational-calculation', left: remaining, right: packet, operation: 'division', format: 'decimal', unit: 'packets' }), prompt: 'How many packets can be filled with the sugar that is left?' },
            { body: { kind: 'open', assessmentGuide: `Packets that can be filled (part (c)): ${packets}. Order: ${order} packets.\n${packets >= order ? `${packets} ≥ ${order}, so the order can be met, with ${packets - order} ${packets - order === 1 ? 'packet' : 'packets'} to spare. There is no need to buy more sugar.` : `${packets} < ${order}, so ${person.name} is ${order - packets} packets short. ${capitalise(person.he)} needs ${order - packets} × ${packetText} = ${decimalText(ratio((order - packets) * packet.numerator, packet.denominator))} kilograms more sugar.`}\nAward scores for using the answer to part (c), the comparison with the order and the advice.` },
              prompt: `Should ${person.name} buy more sugar tonight to meet the canteen's order? Give a reason based on your calculations.` },
          ] };
      }
      let maize = properFraction(build); let beans = properFraction(build);
      for (let attempt = 0; attempt < 30 && compare(ratio(maize.numerator * beans.denominator + beans.numerator * maize.denominator, maize.denominator * beans.denominator), ratio(1, 1)) >= 0; attempt++) { maize = properFraction(build); beans = properFraction(build); }
      if (compare(ratio(maize.numerator * beans.denominator + beans.numerator * maize.denominator, maize.denominator * beans.denominator), ratio(1, 1)) >= 0) { maize = ratio(1, 3); beans = ratio(1, 4); }
      const crops = ratio(maize.numerator * beans.denominator + beans.numerator * maize.denominator, maize.denominator * beans.denominator);
      const acres = maize.denominator * beans.denominator * build.rng.int(1, 2);
      const grass = acres * (crops.denominator - crops.numerator) / crops.denominator;
      const need = clearTarget(grass, build.rng.chance(0.5));
      return { title: `Sharing land in ${place}`, facts: [maize.numerator, maize.denominator, beans.numerator, beans.denominator, acres, need],
        situation: `${person.name} has ${acres} acres of land near ${place}. ${he} plants maize on ${fractionText(maize)} of the land and beans on ${fractionText(beans)} of the land. The rest of the land is left as grass for the cows. The cows need at least ${need} acres of grass. ${person.name} must decide whether to rent more grazing land.`,
        parts: [
          { body: task({ skill: 'rational-calculation', left: maize, right: beans, operation: 'addition', format: 'fraction', unit: 'number' }), prompt: 'What fraction of the land is planted with crops?' },
          { body: task({ skill: 'rational-calculation', left: ratio(1, 1), right: crops, operation: 'subtraction', format: 'fraction', unit: 'number' }), prompt: 'What fraction of the land is left as grass?' },
          { body: task({ skill: 'rational-calculation', left: maize, right: ratio(acres, 1), operation: 'multiplication', format: 'fraction', unit: 'acres' }), prompt: 'How many acres are planted with maize?' },
          { body: { kind: 'open', assessmentGuide: `Grass = ${fractionText(ratio(crops.denominator - crops.numerator, crops.denominator))} × ${acres} = ${grass} ${grass === 1 ? 'acre' : 'acres'}.\n${grass >= need ? `${grass} ≥ ${need}, so there is enough grass. There is no need to rent more land.` : `${grass} < ${need}, so the grass is ${need - grass} ${need - grass === 1 ? 'acre' : 'acres'} short. ${person.name} should rent more grazing land.`}\nAward scores for using the answer to part (b), the acres of grass, the comparison with ${need} and the advice.` },
            prompt: `Should ${person.name} rent more grazing land for the cows? Give a reason based on your calculations.` },
        ] };
    }
    case 'fraction-percent': {
      const total = build.rng.pick([20, 25, 40, 50]);
      const pass = build.rng.pick([40, 50, 60, 75]);
      let score = build.rng.int(Math.ceil(total * 0.4), total - 1);
      let decimal = ratio(build.rng.int(30, 95), 100);
      // The better score is at least 5 points clear of the other score and of the pass mark, so the choice never rests on rounding.
      const clear = () => { const [x, y] = [score * 100 / total, decimal.numerator * 100 / decimal.denominator]; return Math.abs(x - y) >= 5 && Math.abs(Math.max(x, y) - pass) >= 5; };
      for (let attempt = 0; attempt < 40 && !clear(); attempt++) { score = build.rng.int(Math.ceil(total * 0.4), total - 1); decimal = ratio(build.rng.int(30, 95), 100); }
      if (!clear()) { score = Math.round(total * 0.9); decimal = ratio(pass - 10, 100); }
      const other = build.cast.person();
      const first = score * 100 / total; const second = decimal.numerator * 100 / decimal.denominator;
      const [best, bestScore] = first > second ? [person.name, first] : [other.name, second];
      return { title: `Test results in ${place}`, facts: [score, total, Number(decimalText(decimal)), pass],
        situation: `Two S1 learners at a school in ${place} compare their mathematics test results. ${person.name} got ${score} out of ${total} marks. ${other.name}'s teacher wrote ${other.his} score as the decimal ${decimalText(decimal)}. The school's pass mark is ${pass}%. The school will send the learner with the better score to an inter-school mathematics contest, but only if that learner passed. The mathematics teacher must decide which learner to send.`,
        parts: [
          { body: task({ skill: 'fraction-percent', fraction: { numerator: score, denominator: total }, direction: 'fraction-to-percent' }), prompt: `Write ${person.name}'s score as a percentage.` },
          { body: task({ skill: 'fraction-percent', fraction: decimal, direction: 'decimal-to-percent' }), prompt: `Write ${other.name}'s score as a percentage.` },
          { body: task({ skill: 'fraction-percent', fraction: ratio(pass, 100), direction: 'percent-to-fraction' }), prompt: 'Write the pass mark as a fraction in its simplest form.' },
          { body: { kind: 'open', assessmentGuide: `${person.name}: ${score}/${total} × 100 = ${decimalText(ratio(score * 100, total))}%. ${other.name}: ${decimalText(decimal)} × 100 = ${decimalText(ratio(decimal.numerator * 100, decimal.denominator))}%.\n${best} has the better score.\n${bestScore >= pass ? `${decimalText(ratio(Math.round(bestScore * 100), 100))}% ≥ ${pass}%, so ${best} passed and should go to the contest.` : `${decimalText(ratio(Math.round(bestScore * 100), 100))}% < ${pass}%, so even the better score did not pass. The school should not send either learner.`}\nAward scores only when both scores are compared in the same form, and for a decision that follows the school's rule.` },
            prompt: 'Which learner, if any, should the school send to the contest? Justify your answer.' },
        ] };
    }
    case 'percentage-amount': {
      const income = 20_000 * build.rng.int(5, 15 + build.level * 10);
      const food = build.rng.pick([30, 40, 50]); const fees = build.rng.pick([15, 20, 25]);
      const saved = 100 - food - fees;
      const monthly = income * saved / 100; const months = build.rng.int(4, 8);
      const machine = clearTarget(monthly * months, build.rng.chance(0.5), 50_000);
      return { title: `Planning a monthly income in ${place}`, facts: [income, food, fees, machine, months],
        situation: `${person.name} earns ${fmt(income)} shillings each month from a tailoring business in ${place}. ${he} makes a plan for the money. ${he} will spend ${food}% on food and ${fees}% on school fees. The rest will be saved in a village savings group. ${he} wants to buy a new sewing machine that costs ${fmt(machine)} shillings with ${person.his} savings from the next ${months} months. ${person.name} is not sure whether the plan will give enough money.`,
        parts: [
          { body: task({ skill: 'percentage-amount', amount: income, percent: food, unit: 'shillings' }), prompt: 'How much money is planned for food?' },
          { body: task({ skill: 'percentage-amount', amount: income, percent: fees, unit: 'shillings' }), prompt: 'How much money is planned for school fees?' },
          { body: { kind: 'open', assessmentGuide: `Percentage saved = 100% − ${food}% − ${fees}% = ${saved}%.\nAmount saved = ${saved}/100 × ${fmt(income)} = ${fmt(monthly)} shillings.\nCheck: ${fmt(income * food / 100)} + ${fmt(income * fees / 100)} + ${fmt(monthly)} = ${fmt(income)} shillings.\nAccept subtracting parts (a) and (b) from the income.` },
            prompt: 'What percentage of the income is saved each month, and how many shillings is that?' },
          { body: { kind: 'open', assessmentGuide: `Savings in ${months} months = ${fmt(monthly)} × ${months} = ${fmt(monthly * months)} shillings.\n${monthly * months >= machine ? `${fmt(monthly * months)} ≥ ${fmt(machine)}, so the plan gives enough money, with ${fmt(monthly * months - machine)} shillings left over.` : `${fmt(monthly * months)} < ${fmt(machine)}, so the plan is ${fmt(machine - monthly * months)} shillings short. ${person.name} should save more each month or wait longer.`}\nAward scores for the savings over ${months} months, the comparison with the price and the advice.` },
            prompt: `Advise ${person.name} whether the plan will give enough money for the sewing machine in ${months} months. Support your advice with calculations.` },
        ] };
    }
    default: throw new Error(`No fractions builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

/** A second scenario per outcome, with a different setting and angle from `extended`. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const he = capitalise(person.he);
  switch (build.definition.skill) {
    case 'rational-calculation': {
      if (build.objectiveId.endsWith('FPD-D')) {
        let fuel = decimalAmount(build, 1, 3);
        for (let attempt = 0; attempt < 30 && fuel.denominator === 1; attempt++) fuel = decimalAmount(build, 1, 3);
        if (fuel.denominator === 1) fuel = ratio(3, 2);
        const trips = build.rng.int(3, 6 + build.level * 2); const extra = build.rng.int(2, 5);
        const used = ratio(fuel.numerator * trips, fuel.denominator);
        const drum = ratio(fuel.numerator * (trips + extra), fuel.denominator);
        const left = ratio(fuel.numerator * extra, fuel.denominator);
        const [fuelText, drumText] = [fuel, drum].map((value) => decimalText(value) ?? '');
        const planned = clearTarget(extra, build.rng.chance(0.5));
        return { title: `Petrol for a fishing boat in ${place}`, facts: [Number(fuelText), trips, Number(drumText), planned],
          situation: `${person.name} is a fisher with a small boat that has an engine. ${he} buys petrol for the engine at a fuel station in ${place}. Each fishing trip uses ${fuelText} litres of petrol. At the start of the week ${person.he} has ${drumText} litres of petrol in a drum. During the week ${person.he} makes ${trips} fishing trips. Next week ${person.he} plans to make ${planned} trips before ${person.he} can go back to the fuel station. ${person.name} must decide whether to buy more petrol now.`,
          parts: [
            { body: task({ skill: 'rational-calculation', left: fuel, right: ratio(trips, 1), operation: 'multiplication', format: 'decimal', unit: 'litres' }), prompt: `How many litres of petrol are used in the ${trips} trips?` },
            { body: task({ skill: 'rational-calculation', left: drum, right: used, operation: 'subtraction', format: 'decimal', unit: 'litres' }), prompt: 'How many litres of petrol are left in the drum at the end of the week?' },
            { body: task({ skill: 'rational-calculation', left, right: fuel, operation: 'division', format: 'decimal', unit: 'number' }), prompt: 'How many more trips can be made with the petrol that is left?' },
            { body: { kind: 'open', assessmentGuide: `Trips possible with the petrol left (part (c)): ${extra}. Trips planned: ${planned}.\n${extra >= planned ? `${extra} ≥ ${planned}, so the petrol is enough. There is no need to buy more now.` : `${extra} < ${planned}, so the petrol is enough for only ${extra} trips. ${person.name} needs ${planned - extra} × ${fuelText} = ${decimalText(ratio((planned - extra) * fuel.numerator, fuel.denominator))} litres more and should buy petrol now.`}\nAward scores for using the answer to part (c), the comparison with ${planned} and the advice.` },
              prompt: `Should ${person.name} buy more petrol now? Give a reason based on your calculations.` },
          ] };
      }
      const given = properFraction(build);
      const harvest = given.denominator * build.rng.int(2, 6 + build.level * 4);
      const kept = harvest - harvest * given.numerator / given.denominator;
      const bottle = build.level === 0 ? ratio(1, 2) : build.rng.pick([ratio(1, 2), ratio(1, 4)]);
      const bottles = kept * bottle.denominator / bottle.numerator;
      const empty = clearTarget(bottles, build.rng.chance(0.5), 5);
      return { title: `Honey from the hives in ${place}`, facts: [harvest, given.numerator, given.denominator, bottle.numerator, bottle.denominator, empty],
        situation: `${person.name} keeps bees on a farm near ${place}. This season ${person.he} collects ${harvest} litres of honey from the hives. ${he} gives ${fractionText(given)} of the honey to the church for a harvest celebration. ${he} pours the rest into small bottles to sell at the market. Each bottle holds ${fractionText(bottle)} litre. ${he} has ${empty} empty bottles at home and must decide whether to buy more bottles before market day.`,
        parts: [
          { body: task({ skill: 'rational-calculation', left: ratio(1, 1), right: given, operation: 'subtraction', format: 'fraction', unit: 'number' }), prompt: 'What fraction of the honey is left for selling?' },
          { body: task({ skill: 'rational-calculation', left: ratio(harvest, 1), right: given, operation: 'multiplication', format: 'fraction', unit: 'litres' }), prompt: 'How many litres of honey go to the church?' },
          { body: task({ skill: 'rational-calculation', left: ratio(kept, 1), right: bottle, operation: 'division', format: 'fraction', unit: 'bottles' }), prompt: 'How many bottles can be filled with the honey that is left?' },
          { body: { kind: 'open', assessmentGuide: `Bottles needed (part (c)): ${bottles}. Empty bottles at home: ${empty}.\n${empty >= bottles ? `${empty} ≥ ${bottles}, so there are enough bottles, with ${empty - bottles} to spare. There is no need to buy more.` : `${empty} < ${bottles}, so ${person.name} should buy ${bottles - empty} more bottles.`}\nAward scores for using the answer to part (c), the comparison with ${empty} and the advice.` },
            prompt: `Advise ${person.name} whether to buy more bottles before market day. Support your advice with calculations.` },
        ] };
    }
    case 'fraction-percent': {
      const total = build.rng.pick([20, 25, 40, 50]);
      const target = build.rng.pick([60, 80]);
      const needed = total * target / 100;
      let done = build.rng.int(Math.ceil(total * 0.5), total - 1);
      // At least two babies away from the target, so the decision never rests on one baby or on rounding.
      for (let attempt = 0; attempt < 30 && Math.abs(done - needed) < 2; attempt++) done = build.rng.int(Math.ceil(total * 0.5), total - 1);
      if (Math.abs(done - needed) < 2) done = needed - 2;
      const rate = done * 100 / total;
      return { title: `Measles vaccination in ${place}`, facts: [done, total, target],
        situation: `${person.name} is a nurse at a health centre in ${place}. In March, ${total} babies were due for the measles vaccine. ${done} of them came and were vaccinated. The district health office has set a target of ${target}% for every health centre. The office computer only accepts rates written as decimals. A health centre below the target must hold an extra vaccination day in April, and ${person.name} must decide whether to plan one.`,
        parts: [
          { body: task({ skill: 'fraction-percent', fraction: { numerator: done, denominator: total }, direction: 'fraction-to-percent' }), prompt: 'What percentage of the babies due were vaccinated in March?' },
          { body: task({ skill: 'fraction-percent', fraction: ratio(target, 100), direction: 'percent-to-decimal' }), prompt: 'Write the district target as a decimal for the office computer.' },
          { body: { kind: 'open', assessmentGuide: `Rate: ${done}/${total} × 100 = ${decimalText(ratio(done * 100, total))}%.\nTarget: ${target}% of ${total} = ${target}/100 × ${total} = ${needed} babies.\n${rate >= target ? `The health centre met the target, with ${done - needed} ${done - needed === 1 ? 'baby' : 'babies'} above the ${needed} needed. No extra vaccination day is needed.` : `The health centre did not meet the target. It needed ${needed - done} more ${needed - done === 1 ? 'baby' : 'babies'} vaccinated, so ${person.name} should plan an extra vaccination day.`}\nAward scores for comparing the rate and the target in the same form and a clear decision in the story.` },
          prompt: `Should ${person.name} plan an extra vaccination day in April? Justify your answer using the number of babies.` },
      ] };
    }
    case 'percentage-amount': {
      const last = 200 * build.rng.int(5, 15 + build.level * 10);
      const rise = build.rng.pick([10, 20, 25, 50]); const sell = build.rng.pick([10, 20, 50]);
      const increase = last * rise / 100; const harvest = last + increase; const sold = harvest * sell / 100;
      const capacity = clearTarget(harvest - sold, build.rng.chance(0.5), 500);
      return { title: `A coffee cooperative in ${place}`, facts: [last, rise, sell, capacity],
        situation: `${person.name} is the chairperson of a coffee farmers' cooperative in ${place}. Last season the members harvested ${fmt(last)} kilograms of coffee. This season, after the members planted new coffee trees, the harvest is ${rise}% bigger than last season. The cooperative sells ${sell}% of this season's harvest to an exporter. The rest stays in the cooperative store, which holds at most ${fmt(capacity)} kilograms. ${person.name} must decide whether to hire extra storage.`,
        parts: [
          { body: task({ skill: 'percentage-amount', amount: last, percent: rise, unit: 'kilograms' }), prompt: 'By how many kilograms did the harvest grow this season?' },
          { body: task({ skill: 'percentage-amount', amount: harvest, percent: sell, unit: 'kilograms' }), prompt: 'How many kilograms of coffee are sold to the exporter this season?' },
          { body: { kind: 'open', assessmentGuide: `Increase = ${rise}/100 × ${fmt(last)} = ${fmt(increase)} kilograms.\nThis season = ${fmt(last)} + ${fmt(increase)} = ${fmt(harvest)} kilograms.\nSold = ${sell}/100 × ${fmt(harvest)} = ${fmt(sold)} kilograms.\nIn the store = ${fmt(harvest)} − ${fmt(sold)} = ${fmt(harvest - sold)} kilograms (or ${100 - sell}% of ${fmt(harvest)}).\nAward scores for the new harvest, the amount sold and the amount kept, with units.` },
          prompt: 'How many kilograms of coffee stay in the cooperative store? Show your working.' },
          { body: { kind: 'open', assessmentGuide: `Coffee kept (part (c)): ${fmt(harvest - sold)} kilograms. Store space: ${fmt(capacity)} kilograms.\n${harvest - sold <= capacity ? `${fmt(harvest - sold)} ≤ ${fmt(capacity)}, so the store has room, with ${fmt(capacity - harvest + sold)} kilograms to spare. No extra storage is needed.` : `${fmt(harvest - sold)} > ${fmt(capacity)}, so ${fmt(harvest - sold - capacity)} kilograms will not fit. ${person.name} should hire extra storage.`}\nAward scores for using the answer to part (c), the comparison with ${fmt(capacity)} and the advice.` },
            prompt: `Should ${person.name} hire extra storage for the coffee? Give a reason based on your calculations.` },
      ] };
    }
    default: throw new Error(`No fractions builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

export const fractionsBuilder: TopicBuilder = {
  guided, extended, extendedAlt,
  shortBody: (body) => body.kind === 'math-task' && body.task.skill === 'rational-calculation' ? { ...body, task: { ...body.task, unit: 'number' } } : body,
};
