import type { MathTask } from '@somapath/shared';
import type { Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, he, open, task } from '../s2-kit.ts';
import type { SkillNote } from '../topic-notes.ts';
import type { Build, ExtendedItem, GuidedItem, TopicBuilder } from '../types.ts';

/**
 * Senior 2 number outcomes: estimation (IND-A), significant figures and decimal places (IND-C),
 * index form (IND-E), powers and roots (IND-G), surds as exact lengths (SURD-A) and
 * inequalities (INEQ-A, INEQ-B, INEQ-D, INEQ-E). Every answer is calculated by the shared tasks.
 */

type Estimate = Extract<MathTask, { skill: 'estimate' }>;
type Rounding = Extract<MathTask, { skill: 'rounding' }>;
type IndexForm = Extract<MathTask, { skill: 'index-form' }>;
type PowerRoot = Extract<MathTask, { skill: 'power-root' }>;
type Surd = Extract<MathTask, { skill: 'surd' }>;
type Words = Extract<MathTask, { skill: 'inequality-words' }>;
type NumberLine = Extract<MathTask, { skill: 'number-line' }>;
type Region = Extract<MathTask, { skill: 'region' }>;
type Story<T> = (p: Character, place: string, value: T) => string;

/* ---------- small helpers ---------- */

const minus = (value: number) => (value < 0 ? `−${Math.abs(value)}` : String(value));
const pointText = ([x, y]: readonly number[]) => `(${minus(x ?? 0)}, ${minus(y ?? 0)})`;
/** Shows a decimal string with thousands separators: "1384.7" → "1,384.7". */
function show(value: string): string { const [whole, part] = value.split('.'); return `${fmt(Number(whole))}${part ? `.${part}` : ''}`; }
/** A whole number in [low, high] that is not already rounded to one figure, such as 4870 rather than 5000. */
function rough(build: Build, low: number, high: number): number {
  for (;;) { const value = build.rng.int(low, high); if (/[1-9]/.test(String(value).slice(1))) return value; }
}
/** A decimal string with `places` digits after the point, never ending in 0. */
function decimal(build: Build, low: number, high: number, places: number): string {
  const digits = Array.from({ length: places }, (_, index) => build.rng.int(index === places - 1 ? 1 : 0, 9)).join('');
  return `${build.rng.int(low, high)}.${digits}`;
}
const PHRASE = { 'at-least': 'at least', 'at-most': 'at most', 'more-than': 'more than', 'less-than': 'less than' } as const;

/* ---------- IND-A estimation ---------- */

const ESTIMATE_MULTIPLY: readonly { make: (b: Build) => [string, string]; story: Story<[string, string]> }[] = [
  { make: (b) => [decimal(b, 21, 48, 1), String(rough(b, 3_800, 5_400))], story: (p, place, [a, c]) => `${p.name}, a taxi driver in ${place}, buys ${a} litres of petrol. One litre costs ${show(c)} shillings. ${he(p)} wants a quick idea of the total cost before paying. Estimate ${a} × ${show(c)} by rounding each number to 1 significant figure.` },
  { make: (b) => [decimal(b, 31, 68, b.level === 2 ? 2 : 1), decimal(b, 18, 29, 1)], story: (p, place, [a, c]) => `A rectangular plot of land in ${place} measures ${a} m by ${c} m. ${p.name}, a surveyor, needs a rough area before measuring carefully. Estimate the area in square metres by rounding each length to 1 significant figure.` },
  { make: (b) => [String(rough(b, 212, 489)), String(rough(b, 10_600, 13_900))], story: (p, place, [a, c]) => `${p.name} keeps chickens near ${place}. This month ${p.he} sold ${a} trays of eggs at ${show(c)} shillings per tray. Estimate the money from the eggs. Round each number to 1 significant figure first.` },
  { make: (b) => [String(rough(b, 312, 689)), String(rough(b, 1_850, 2_900))], story: (p, place, [a, c]) => `The bursar of a school in ${place}, ${p.name}, orders ${a} exercise books. Each book costs ${show(c)} shillings. Is 1 million shillings enough? Estimate ${a} × ${show(c)} to decide.` },
  { make: (b) => [String(rough(b, 23, 78)), String(rough(b, 31_200, 38_900))], story: (p, place, [a, c]) => `${p.name}, a builder in ${place}, needs ${a} bags of cement for a new classroom. The hardware shop charges ${show(c)} shillings for a bag. Estimate the cost of the cement, rounding each number to 1 significant figure.` },
  { make: (b) => [decimal(b, 41, 89, 1), String(b.rng.int(27, 31))], story: (p, place, [a, c]) => `A dairy farmer near ${place}, ${p.name}, gets about ${a} litres of milk each day. ${he(p)} wants to know roughly how much milk ${p.he} gets in ${c} days. Estimate ${a} × ${c}.` },
  { make: (b) => [String(rough(b, 52, 68)), String(rough(b, 14_500, 26_500))], story: (p, place, [a, c]) => `A long-distance bus leaves ${place} with ${a} passengers. Each passenger pays ${show(c)} shillings. The conductor, ${p.name}, estimates the total fares in ${p.his} head. Estimate the total by rounding each number to 1 significant figure.` },
];
const ESTIMATE_DIVIDE: readonly { make: (b: Build) => [string, string]; story: Story<[string, string]> }[] = [
  { make: (b) => [String(rough(b, 182, 389)), decimal(b, 3, 6, 1)], story: (p, place, [a, c]) => `${p.name} drives a lorry ${a} km from ${place} to a town in the next region. The journey takes ${c} hours. Estimate the average speed in km/h by rounding each number to 1 significant figure.` },
  { make: (b) => [String(rough(b, 184_000, 989_000)), String(rough(b, 18, 48))], story: (p, place, [a, c]) => `A savings group in ${place} shares ${show(a)} shillings of profit equally among its ${c} members. ${p.name}, the treasurer, wants a quick check of each share. Estimate ${show(a)} ÷ ${c}.` },
  { make: (b) => [String(rough(b, 1_840, 9_870)), decimal(b, 18, 21, 1)], story: (p, place, [a, c]) => `A water tank at a health centre in ${place} holds ${show(a)} litres. ${p.name} fills jerrycans that hold ${c} litres each. Estimate how many jerrycans the full tank can fill, rounding each number to 1 significant figure.` },
  { make: (b) => [String(rough(b, 2_140, 8_960)), decimal(b, 47, 52, 1)], story: (p, place, [a, c]) => `${p.name} harvested ${show(a)} kg of maize on a farm near ${place}. ${he(p)} packs it into bags of ${c} kg. About how many bags does ${p.he} need? Estimate ${show(a)} ÷ ${c}.` },
  { make: (b) => [String(rough(b, 312, 689)), decimal(b, 38, 61, 1)], story: (p, place, [a, c]) => `A delivery van from ${place} travels ${a} km and uses ${c} litres of diesel. ${p.name}, the driver, wants to know roughly how far the van goes on one litre. Estimate the distance per litre.` },
  { make: (b) => [String(rough(b, 41_200, 98_800)), decimal(b, 3, 9, 1)], story: (p, place, [a, c]) => `At a butchery in ${place}, ${p.name} pays ${show(a)} shillings for ${c} kg of beef. Estimate the price of 1 kg, rounding each number to 1 significant figure.` },
  { make: (b) => [String(rough(b, 2_140, 4_870)), String(rough(b, 18, 26))], story: (p, place, [a, c]) => `A district office in ${place} sends ${show(a)} textbooks to be shared equally among ${c} schools. ${p.name} loads the lorry and wants a quick figure for each school. Estimate the number of books for each school.` },
];
function estimateTask(build: Build, operation: Estimate['operation'], make: (b: Build) => [string, string]): Estimate {
  return checked((): Estimate => ({ skill: 'estimate', operation, values: make(build) }));
}

/* ---------- IND-C significant figures and decimal places ---------- */

const SIG_FIGS: readonly { make: (b: Build) => string; story: Story<{ v: string; n: number }> }[] = [
  { make: (b) => String(rough(b, 12_400, 48_900)), story: (p, place, { v, n }) => `${fmt(Number(v))} fans watched a football final at a stadium in ${place}. ${p.name}, a sports reporter, gives the crowd as a rounded number. Write ${fmt(Number(v))} correct to ${n} significant figure${n === 1 ? '' : 's'}.` },
  { make: (b) => decimal(b, 212, 689, 1), story: (p, place, { v, n }) => `After a trip from ${place}, the meter in ${p.name}'s lorry shows ${v} km. ${he(p)} writes the distance in a logbook correct to ${n} significant figure${n === 1 ? '' : 's'}.` },
  { make: (b) => decimal(b, 2, 4, 3), story: (p, place, { v, n }) => `A nurse at a health centre in ${place}, ${p.name}, weighs a newborn baby. The digital scale shows ${v} kg. Write the mass correct to ${n} significant figure${n === 1 ? '' : 's'}.` },
  { make: (b) => `0.0${b.rng.int(1, 9)}${b.rng.int(0, 9)}${b.rng.int(1, 9)}`, story: (p, place, { v, n }) => `In a physics lesson in ${place}, ${p.name} measures the diameter of a thin copper wire. It is ${v} cm. Zeros before the first non-zero digit are not significant. Write the diameter correct to ${n} significant figure${n === 1 ? '' : 's'}.` },
  { make: (b) => String(rough(b, 184_000, 968_000)), story: (p, place, { v, n }) => `A boarding school in ${place} used ${fmt(Number(v))} litres of water last month. The welfare officer, ${p.name}, reports the amount correct to ${n} significant figure${n === 1 ? '' : 's'}. What figure does ${p.he} report?` },
  { make: (b) => String(rough(b, 1_240_000, 9_870_000)), story: (p, place, { v, n }) => `A parish in ${place} spent ${fmt(Number(v))} shillings on repairing a borehole. ${p.name}, the parish chief, rounds the cost for a notice board. Round ${fmt(Number(v))} to ${n} significant figure${n === 1 ? '' : 's'}.` },
  { make: (b) => `0.${b.rng.int(1, 9)}${b.rng.int(0, 9)}${b.rng.int(0, 9)}${b.rng.int(1, 9)}`, story: (p, place, { v, n }) => `A laboratory assistant in ${place}, ${p.name}, measures ${v} litres of a solution. Write this volume correct to ${n} significant figure${n === 1 ? '' : 's'}.` },
];
const DEC_PLACES: readonly { make: (b: Build) => string; story: Story<{ v: string; n: number }> }[] = [
  { make: (b) => decimal(b, 48, 79, 4), story: (p, place, { v, n }) => `${p.name}, a teacher in ${place}, works out the class average in a mathematics test. The calculator shows ${v} marks. Write the average correct to ${n} decimal place${n === 1 ? '' : 's'}.` },
  { make: (b) => decimal(b, 10, 14, 3), story: (p, place, { v, n }) => `At an athletics competition in ${place}, an electronic timer shows that ${p.name} ran 100 m in ${v} seconds. The results board shows times correct to ${n} decimal place${n === 1 ? '' : 's'}. What time does it show?` },
  { make: (b) => decimal(b, 1, 9, 3), story: (p, place, { v, n }) => `A shopkeeper in ${place}, ${p.name}, weighs some sugar on a scale that reads ${v} kg. Decimal places are counted after the decimal point. Write the mass correct to ${n} decimal place${n === 1 ? '' : 's'}.` },
  { make: (b) => decimal(b, 1, 2, 4), story: (p, place, { v, n }) => `${p.name}, a tailor in ${place}, calculates that one school shirt needs ${v} m of cloth. Write this length correct to ${n} decimal place${n === 1 ? '' : 's'}.` },
  { make: (b) => decimal(b, 2, 9, 4), story: (p, place, { v, n }) => `A weather station near ${place} records an average daily rainfall of ${v} mm for March. ${p.name} copies it into a report. Write ${v} correct to ${n} decimal place${n === 1 ? '' : 's'}.` },
  { make: (b) => decimal(b, 19, 29, 4), story: (p, place, { v, n }) => `${p.name} records the temperature in ${place} every day for a week. The mean temperature is ${v} °C. Round the mean to ${n} decimal place${n === 1 ? '' : 's'}.` },
  { make: (b) => decimal(b, 21, 64, 3), story: (p, place, { v, n }) => `The meter on a fuel pump in ${place} shows that ${p.name} bought ${v} litres of diesel. Write the amount correct to ${n} decimal place${n === 1 ? '' : 's'}.` },
];
function roundingTask(build: Build, mode: Rounding['mode'], make: (b: Build) => string): Rounding {
  const [low, high] = mode === 'decimal-places' ? [1, build.level === 0 ? 1 : build.level === 1 ? 2 : 3] : [build.level === 0 ? 1 : 2, build.level === 2 ? 4 : 3];
  return checked((): Rounding => ({ skill: 'rounding', mode, value: make(build), places: build.rng.int(low, high) }));
}

/* ---------- IND-E index form ---------- */

function primeFactors(build: Build): number[] {
  const counts: [number, number][] = build.level === 0
    ? [[build.rng.pick([2, 3, 5]), build.rng.int(3, 5)]]
    : (() => {
      const pool = build.level === 2 ? [2, 3, 5, 7, 11] : [2, 3, 5, 7];
      const first = build.rng.pick(pool); let second = build.rng.pick(pool); while (second === first) second = build.rng.pick(pool);
      const pairs: [number, number][] = [[first, build.rng.int(2, 3)], [second, build.rng.int(1, 3)]];
      if (build.level === 2) { let third = build.rng.pick(pool); while (third === first || third === second) third = build.rng.pick(pool); pairs.push([third, build.rng.int(1, 2)]); }
      return pairs;
    })();
  return counts.flatMap(([factor, count]) => Array<number>(count).fill(factor)).sort((x, y) => x - y);
}
const product = (factors: readonly number[]) => factors.join(' × ');
const INDEX_WRITE: readonly Story<string>[] = [
  (p, place, q) => `The school hall in ${place} has a number of chairs that ${p.name} writes as a product of prime factors: ${q}. Writing the same factor many times is long. Write ${q} in index form.`,
  (p, place, q) => `In a mathematics quiz in ${place}, ${p.name} picks a card that shows ${q}. To win the point, ${p.he} must write it in index form. Write the product in index form.`,
  (p, place, q) => `At a revision class in ${place}, the teacher writes ${q} on the board. ${p.name} is asked to write it in a shorter way, using an index for each repeated factor. Write ${q} in index form.`,
  (p, place, q) => `${p.name} is marking a classmate's homework at a school in ${place}. The classmate factorised a number as ${q}. Write this answer in index form.`,
  (p, place, q) => `A carpenter in ${place}, ${p.name}, works out the number of small wooden blocks in a pile as ${q}. Show the same product in index form.`,
  (p, place, q) => `${p.name}, a learner in ${place}, finds a long multiplication in a library book: ${q}. Write the multiplication in index form.`,
];
const INDEX_EVALUATE: readonly { make: (b: Build) => [number, number]; story: Story<[number, number]> }[] = [
  { make: (b) => [2, b.rng.int(3, b.level === 0 ? 4 : 6)], story: (p, place, [base, power]) => `In a biology lesson in ${place}, ${p.name} learns that one bacterium splits into 2 every hour. After ${power} hours there are ${base}^${power} bacteria. Find the value of ${base}^${power}. Name the base and the index.` },
  { make: (b) => [b.rng.int(3, 5), b.rng.int(3, b.level === 0 ? 3 : 4)], story: (p, place, [base, power]) => `${p.name} in ${place} sends a message to ${base} friends. Each friend sends it on to ${base} new friends, and so on. In round ${power}, ${base}^${power} people receive the message. Find the value of ${base}^${power} and name its base and index.` },
  { make: (b) => [b.rng.int(3, b.level === 0 ? 5 : 8), 3], story: (p, place, [base, power]) => `A soap factory in ${place} packs bars in cube-shaped cartons with ${base} bars along each edge. One carton holds ${base}^${power} bars. ${p.name} needs the number of bars. Find the value of ${base}^${power}. Name the base and the index.` },
  { make: (b) => [b.rng.int(6, 12), 2], story: (p, place, [base, power]) => `${p.name} plants cabbage seedlings in a square bed in ${place}: ${base} rows with ${base} seedlings in each row. The number of seedlings is ${base}^${power}. Find the value of ${base}^${power}, and name the base and the index.` },
  { make: (b) => [2, b.rng.int(3, b.level === 0 ? 4 : 6)], story: (p, place, [base, power]) => `${p.name} folds a sheet of paper in half ${power} times at a science club in ${place}. The folded paper has ${base}^${power} layers. Find the value of ${base}^${power}. Which number is the base and which is the index?` },
  { make: (b) => [b.rng.int(2, b.level === 0 ? 5 : 12), b.rng.int(2, b.level === 0 ? 3 : 4)], story: (p, place, [base, power]) => `${p.name}'s calculator at a school in ${place} has a broken power key. ${he(p)} must work out ${base}^${power} by repeated multiplication. Find the value of ${base}^${power}. Name the base and the index.` },
];

/* ---------- IND-G powers and roots ---------- */

const POWER_ROOT: Record<PowerRoot['operation'], readonly Story<number>[]> = {
  square: [
    (p, place, v) => `${p.name} buys a square plot of land in ${place}. Each side is ${v} m long, so the area is ${v}^2 square metres. Find ${v}^2.`,
    (p, place, v) => `The floor of a square store in ${place} is covered with ${v} rows of ${v} tiles. ${p.name} needs the number of tiles. Find ${v}^2.`,
    (p, place, v) => `For a parade at a school in ${place}, ${p.name} arranges learners in a square: ${v} lines of ${v} learners. How many learners is that? Find ${v}^2.`,
    (p, place, v) => `A square fish pond near ${place} has sides of ${v} m. ${p.name} needs its surface area to buy a cover. Find ${v}^2.`,
  ],
  cube: [
    (p, place, v) => `${p.name} builds a cube-shaped water tank in ${place} with edges ${v} m long. Its volume is ${v}^3 cubic metres. Find ${v}^3.`,
    (p, place, v) => `A shop in ${place} stacks boxes of matches in a cube shape, ${v} boxes along each edge. ${p.name} counts the boxes. Find ${v}^3.`,
    (p, place, v) => `In a mathematics lesson in ${place}, ${p.name} builds a large cube from small cubes, ${v} along each edge. Find ${v}^3, the number of small cubes.`,
  ],
  'square-root': [
    (p, place, v) => `A square classroom in ${place} has a floor area of ${v * v} square metres. ${p.name} wants the length of one wall. Find √${v * v}.`,
    (p, place, v) => `${p.name} has ${v * v} tiles to lay in a perfect square at a church in ${place}. How many tiles go along each side? Find √${v * v}.`,
    (p, place, v) => `A square garden in ${place} covers ${v * v} square metres. ${p.name}, a gardener, needs the length of one side to plant a hedge. Find √${v * v}.`,
  ],
  'cube-root': [
    (p, place, v) => `A cube-shaped box from a factory in ${place} has a volume of ${v ** 3} cm³. ${p.name} wants the length of one edge. Find the cube root of ${v ** 3}.`,
    (p, place, v) => `${p.name} stacks ${v ** 3} small cubes into one large cube at a school in ${place}. How many small cubes are along each edge? Find the cube root of ${v ** 3}.`,
    (p, place, v) => `A cube-shaped concrete block made in ${place} has a volume of ${v ** 3} cubic decimetres. ${p.name} needs its edge length. Find the cube root of ${v ** 3}.`,
  ],
};
function powerRootTask(build: Build, operation: PowerRoot['operation']): PowerRoot {
  const range: Record<PowerRoot['operation'], [number, number][]> = {
    square: [[4, 12], [11, 25], [13, 40]], cube: [[2, 5], [3, 9], [4, 12]], 'square-root': [[4, 12], [11, 25], [13, 40]], 'cube-root': [[2, 5], [3, 9], [4, 12]],
  };
  const [low, high] = range[operation][build.level] ?? [2, 9];
  return checked((): PowerRoot => ({ skill: 'power-root', operation, value: build.rng.int(low, high) }));
}

/* ---------- SURD-A exact lengths ---------- */

const HYPOTENUSE: readonly Story<[number, number]>[] = [
  (p, place, [a, b]) => `${p.name}, a painter in ${place}, leans a ladder against a wall. The foot of the ladder is ${a} m from the wall and the top reaches ${b} m up the wall. The wall is upright on flat ground. Find the exact length of the ladder in simplest surd form.`,
  (p, place, [a, b]) => `A rectangular vegetable garden at a school in ${place} is ${a} m wide and ${b} m long. ${p.name} plans a straight path from one corner to the opposite corner. Find the exact length of the path in simplest surd form.`,
  (p, place, [a, b]) => `${p.name}, a welder in ${place}, builds a rectangular billboard frame ${a} m high and ${b} m wide beside a road. A metal brace runs from one corner of the frame to the opposite corner. Find the exact length of the brace, as a surd in simplest form.`,
  (p, place, [a, b]) => `${p.name} walks ${a} km east from a trading centre in ${place}, then ${b} km north to a borehole. Find the exact straight-line distance from the trading centre to the borehole in simplest surd form.`,
  (p, place, [a, b]) => `A builder in ${place}, ${p.name}, puts up a roof. One rafter covers a horizontal distance of ${a} m and rises ${b} m. Find the exact length of the rafter in simplest surd form.`,
  (p, place, [a, b]) => `A radio mast in ${place} is held by a wire. The wire is fixed ${b} m up the mast and pegged into the ground ${a} m from its foot. ${p.name} needs the exact length of the wire. Find it in simplest surd form.`,
  (p, place, [a, b]) => `On a grid map of ${place}, ${p.name}'s home is ${a} units across and ${b} units up from the market. Each unit is 1 km. Find the exact direct distance in km as a surd in its simplest form.`,
];
function hypotenuseTask(build: Build): Surd {
  const [low, high] = ([[2, 6], [2, 9], [3, 12]] as const)[build.level];
  return checked((): Surd => ({ skill: 'surd', operation: 'hypotenuse', values: [build.rng.int(low, high), build.rng.int(low, high)].sort((x, y) => x - y) as [number, number] }));
}

/* ---------- INEQ-A inequality words ---------- */

const WORDS: readonly { make: (b: Build) => Omit<Words, 'skill'>; story: Story<Words> }[] = [
  { make: (b) => ({ phrase: 'at-least', value: b.rng.pick([18, 18, 21, 25]), quantity: 'the age of a candidate in years' }), story: (p, place, t) => `${p.name}, an election officer in ${place}, explains the rules: a person who stands for the youth council must be ${PHRASE[t.phrase]} ${t.value} years old. Let x be the age of a candidate in years. Write an inequality for x.` },
  { make: (b) => ({ phrase: 'at-most', value: b.rng.pick([450, 630, 800, 1000]), quantity: 'the total mass of the passengers in kg' }), story: (p, place, t) => `A sign in the lift of an office block in ${place} says the total mass of the passengers must be ${PHRASE[t.phrase]} ${fmt(t.value)} kg. ${p.name}, the caretaker, explains it to visitors. Let x be the total mass of the passengers in kg. Write an inequality for x.` },
  { make: (b) => ({ phrase: 'at-least', value: b.rng.pick([40, 45, 50, 55, 60]), quantity: 'the mark of a learner who passes' }), story: (p, place, t) => `At a school in ${place}, a learner passes the end-of-term test with a mark of ${PHRASE[t.phrase]} ${t.value}. ${p.name} wants to pass. Let x be the mark of a learner who passes. Write an inequality for x.` },
  { make: (b) => ({ phrase: 'at-most', value: b.rng.pick([30, 40, 50, 60]), quantity: 'the speed of a vehicle in km/h' }), story: (p, place, t) => `Near a school in ${place}, a road sign tells drivers that their speed must be ${PHRASE[t.phrase]} ${t.value} km/h. ${p.name}, a traffic officer, checks the speed of passing cars. Let x be the speed of a vehicle in km/h. Write an inequality for x.` },
  { make: (b) => ({ phrase: 'less-than', value: b.rng.pick([5, 10, 12, 13]), quantity: 'the age of a child who pays half fare' }), story: (p, place, t) => `A bus company in ${place} charges half fare for children ${PHRASE[t.phrase]} ${t.value} years old. ${p.name}, the conductor, checks the ages. Let x be the age in years of a child who pays half fare. Write an inequality for x.` },
  { make: (b) => ({ phrase: 'less-than', value: b.rng.int(-6, 4), quantity: 'the temperature in the cold room in °C' }), story: (p, place, t) => `A fish factory in ${place} keeps the temperature of its cold room ${PHRASE[t.phrase]} ${minus(t.value)} °C so that the fish stay fresh. ${p.name} checks the thermometer every hour. Let x be the temperature in the cold room in °C. Write an inequality for x.` },
  { make: (b) => ({ phrase: 'at-most', value: b.rng.pick([3, 5, 8, 10, 12]), quantity: 'the mass of a lorry in tonnes' }), story: (p, place, t) => `A small bridge on a road near ${place} can carry a lorry with a mass of ${PHRASE[t.phrase]} ${t.value} tonnes. ${p.name} drives a lorry on this road. Let x be the mass of a lorry in tonnes. Write an inequality for x.` },
  { make: (b) => ({ phrase: 'more-than', value: b.rng.int(10, 29), quantity: 'the number of members of the group' }), story: (p, place, t) => `To register with the sub-county in ${place}, a youth group needs ${PHRASE[t.phrase]} ${t.value} members. ${p.name} is recruiting new members. Let x be the number of members of the group. Write an inequality for x.` },
  { make: (b) => ({ phrase: 'more-than', value: b.rng.pick([150, 200, 250, 300]), quantity: 'the number of guests' }), story: (p, place, t) => `${p.name} is planning a wedding reception in ${place}. The family expects ${PHRASE[t.phrase]} ${t.value} guests, so a bigger hall is needed. Let x be the number of guests. Write an inequality for x.` },
];

/* ---------- INEQ-B number lines ---------- */

const end = (value: number, closed: boolean) => ({ value, closed });
const NUMBER_LINES: readonly { make: (b: Build) => Omit<NumberLine, 'skill'>; story: (p: Character, place: string) => string }[] = [
  { make: (b) => ({ lower: end(b.rng.int(2, 3), true), upper: end(b.rng.int(7, 8), true) }), story: (p, place) => `${p.name}, a nurse at a health centre in ${place}, checks the vaccine fridge every morning. The temperatures, in °C, that keep the vaccines safe are shown on the number line below. Let x be the temperature in °C. Write the inequality shown on the number line.` },
  { make: (b) => ({ lower: null, upper: end(b.rng.int(-6, -1), b.rng.chance(0.5)) }), story: (p, place) => `At a fish landing site in ${place}, ${p.name} keeps fish in a freezer. The number line below shows the temperatures, in °C, at which the fish stay frozen. Let x be the temperature. Write down the inequality for x.` },
  { make: (b) => ({ lower: end(b.rng.int(1, 2), false), upper: end(b.rng.int(4, 6), true) }), story: (p, place) => `${p.name}, a learner at a boarding school in ${place}, makes a revision plan. The number of hours ${p.he} plans to revise each evening is shown on the number line below. Let x be the number of hours. Which inequality does the number line show?` },
  { make: (b) => ({ lower: end(b.rng.int(-8, -3), b.rng.chance(0.5)), upper: end(b.rng.int(1, 6), b.rng.chance(0.5)) }), story: (p, place) => `${p.name}, a mountain guide from ${place}, warns hikers about cold nights near the top of a high mountain. The night temperatures there, in °C, are shown on the number line below. Let x be the temperature. Write the inequality shown.` },
  { make: (b) => ({ lower: null, upper: end(b.rng.int(5, 10), b.rng.chance(0.7)) }), story: (p, place) => `A bus company in ${place} lets each passenger carry a small bag free. The masses, in kg, of the bags allowed free are shown on the number line below. ${p.name} weighs ${p.his} bag. Let x be the mass in kg. Write the inequality for x.` },
  { make: (b) => ({ lower: end(b.rng.int(-4, -1), b.rng.chance(0.5)), upper: end(b.rng.int(1, 4), b.rng.chance(0.5)) }), story: (p, place) => `${p.name}, an engineer at a dam near ${place}, records how much the water level rises or falls each month, in metres. The number line below shows the changes recorded this year. Let x be the change in metres. Write the inequality shown on the number line.` },
  { make: (b) => ({ lower: end(b.rng.int(-3, 2), b.rng.chance(0.6)), upper: null }), story: (p, place) => `In a district football league in ${place}, a team reaches the next round if its goal difference is in the range shown on the number line below. ${p.name} is the team captain. Let x be the goal difference. Write down the inequality for x.` },
];
function numberLineTask(build: Build, make: (b: Build) => Omit<NumberLine, 'skill'>): NumberLine {
  return checked((): NumberLine => ({ skill: 'number-line', ...make(build) }));
}

/* ---------- INEQ-D and INEQ-E regions ---------- */

function linear(m: number, c: number): string {
  const x = m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '−x' : `${minus(m)}x`;
  if (!x) return minus(c);
  return c === 0 ? x : `${x} ${c < 0 ? '−' : '+'} ${Math.abs(c)}`;
}
const inequality = (t: Region) => (t.vertical ? `x ${t.symbol} ${minus(t.c)}` : `y ${t.symbol} ${linear(t.m, t.c)}`);
const line = (t: Region) => (t.vertical ? `x = ${minus(t.c)}` : `y = ${linear(t.m, t.c)}`);
const style = (t: Region) => (t.symbol === '<' || t.symbol === '>' ? 'broken' : 'solid');
function regionTask(build: Build, operation: Region['operation'], shape?: 'vertical' | 'sloped' | 'flat'): Region {
  return checked((): Region => {
    for (;;) {
      const kind = shape ?? (build.level === 0 ? build.rng.pick(['vertical', 'flat'] as const) : build.rng.chance(0.2) ? 'vertical' : 'sloped');
      const steep = build.level === 2 ? 3 : 2;
      const m = kind === 'sloped' ? build.rng.pick([-steep, -2, -1, 1, 2, steep]) : 0;
      const c = build.rng.int(-4, 4);
      const point: [number, number] = [build.rng.int(-5, 5), build.rng.int(-5, 5)];
      if (kind === 'sloped' && Math.abs(m * point[0] + c) > 7) continue;
      return { skill: 'region', operation, vertical: kind === 'vertical', m, c, symbol: build.rng.pick(['<', '>', '≤', '≥'] as const), point };
    }
  });
}
const REGION_TEST: readonly Story<Region>[] = [
  (p, place, t) => `On a grid map of a park in ${place}, the picnic area is the region ${inequality(t)}. Its boundary is the line ${line(t)}, shown on the graph below. ${p.name} sits at the point ${pointText(t.point)}. Is ${p.he} in the picnic area? Give a reason.`,
  (p, place, t) => `${p.name} keeps cattle on a farm near ${place}. On a grid map, the grazing land is the region ${inequality(t)}, with boundary line ${line(t)}. A cow is tied at the point ${pointText(t.point)}. Does the point ${pointText(t.point)} lie in the grazing region? Give a reason.`,
  (p, place, t) => `A telephone company in ${place} draws its coverage on a grid. The area with a strong signal is the region ${inequality(t)}. The boundary is the line ${line(t)}. ${p.name}'s house is at ${pointText(t.point)}. Does ${p.name}'s house get a strong signal? Give a reason.`,
  (p, place, t) => `A security light at a school in ${place} lights up the region ${inequality(t)} on a grid plan of the compound. The edge of the light is the line ${line(t)}. ${p.name}, the night guard, stands at ${pointText(t.point)}. Is ${p.he} in the lit region? Give a reason.`,
  (p, place, t) => `${p.name} sprays a coffee garden near ${place} against pests. On a grid plan, the sprayed part is the region ${inequality(t)}, bounded by the line ${line(t)}. A coffee tree stands at ${pointText(t.point)}. Was this tree sprayed? Give a reason.`,
  (p, place, t) => `At a beach in ${place}, the safe swimming zone is the region ${inequality(t)} on a grid map. Floats mark the boundary line ${line(t)}. ${p.name} is swimming at the point ${pointText(t.point)}. Is ${p.he} inside the safe zone? Give a reason.`,
  (p, place, t) => `On a grid plan of a school in ${place}, the football pitch is the region ${inequality(t)}, with edge ${line(t)}. ${p.name} places a cone at ${pointText(t.point)}. Is the cone on the football pitch? Give a reason.`,
];
const REGION_DESCRIBE: readonly Story<Region>[] = [
  (p, place, t) => `On a grid map of a farm in ${place}, the grazing area is shaded on the graph below. Its boundary is the line ${line(t)}, drawn as a ${style(t)} line. ${p.name}'s cow at the point ${pointText(t.point)} is inside the grazing area. Write the inequality that describes the grazing area.`,
  (p, place, t) => `${p.name} marks the parking area of a market in ${place} on a grid plan. The edge of the parking area is the ${style(t)} line ${line(t)}, and a parked car at ${pointText(t.point)} is inside it. Write an inequality for the parking area.`,
  (p, place, t) => `A fishing zone on a lake near ${place} is shown as a region on the graph below. Its boundary is the line ${line(t)}, drawn ${style(t)}. ${p.name}'s boat at ${pointText(t.point)} is inside the zone. Write the inequality that describes the fishing zone.`,
  (p, place, t) => `On a grid plan of a school in ${place}, ${p.name} shades the area set aside for a new garden. The boundary is the ${style(t)} line ${line(t)}. The point ${pointText(t.point)} is in the garden area. Which inequality describes the garden area?`,
  (p, place, t) => `A town planner in ${place}, ${p.name}, marks a quiet zone around a hospital on a grid map. The boundary of the zone is the ${style(t)} line ${line(t)}. The hospital gate at ${pointText(t.point)} is inside the zone. Write an inequality for the quiet zone.`,
  (p, place, t) => `${p.name} draws the area a guard dog can reach at a compound in ${place}. On the graph below, the edge of the area is the line ${line(t)}, drawn as a ${style(t)} line. The dog's kennel at ${pointText(t.point)} is inside the area. Write the inequality for this area.`,
];

/* ---------- builder ---------- */

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const code = /-S2-T\d-(.+)$/.exec(build.objectiveId)?.[1];
  switch (code) {
    case 'IND-A': {
      const multiply = index % 2 === 0;
      const frame = pickFrame(build, multiply ? 'estimate-multiply' : 'estimate-divide', multiply ? ESTIMATE_MULTIPLY : ESTIMATE_DIVIDE);
      const value = estimateTask(build, multiply ? 'multiply' : 'divide', frame.make);
      return { body: task(value), story: frame.story(person, place, value.values) };
    }
    case 'IND-C': {
      const mode = index % 2 === 0 ? 'significant-figures' : 'decimal-places';
      const frame = pickFrame(build, mode, mode === 'significant-figures' ? SIG_FIGS : DEC_PLACES);
      const value = roundingTask(build, mode, frame.make);
      return { body: task(value), story: frame.story(person, place, { v: value.value, n: value.places }) };
    }
    case 'IND-E': {
      if (index % 2 === 0) {
        const value = checked((): IndexForm => ({ skill: 'index-form', operation: 'write', factors: primeFactors(build), base: 2, power: 2 }));
        return { body: task(value), story: pickFrame(build, 'index-write', INDEX_WRITE)(person, place, product(value.factors)) };
      }
      const frame = pickFrame(build, 'index-evaluate', INDEX_EVALUATE);
      const value = checked((): IndexForm => { const [base, power] = frame.make(build); return { skill: 'index-form', operation: 'evaluate', factors: [base, base], base, power }; });
      return { body: task(value), story: frame.story(person, place, [value.base, value.power]) };
    }
    case 'IND-G': {
      const operation = (['square', 'square-root', 'cube', 'cube-root'] as const)[index % 4] ?? 'square';
      const value = powerRootTask(build, operation);
      return { body: task(value), story: pickFrame(build, `power-${operation}`, POWER_ROOT[operation])(person, place, value.value) };
    }
    case 'SURD-A': {
      const value = hypotenuseTask(build);
      return { body: task(value), story: pickFrame(build, 'hypotenuse', HYPOTENUSE)(person, place, value.values) };
    }
    case 'INEQ-A': {
      const frame = pickFrame(build, 'inequality-words', WORDS);
      const value = checked((): Words => ({ skill: 'inequality-words', ...frame.make(build) }));
      return { body: task(value), story: frame.story(person, place, value) };
    }
    case 'INEQ-B': {
      const frame = pickFrame(build, 'number-line', NUMBER_LINES);
      return { body: task(numberLineTask(build, frame.make)), story: frame.story(person, place) };
    }
    case 'INEQ-D': {
      const value = regionTask(build, 'test-point');
      return { body: task(value), story: pickFrame(build, 'region-test', REGION_TEST)(person, place, value) };
    }
    case 'INEQ-E': {
      const value = regionTask(build, 'describe');
      return { body: task(value), story: pickFrame(build, 'region-describe', REGION_DESCRIBE)(person, place, value) };
    }
    default: throw new Error(`No Senior 2 number builder for ${build.objectiveId}.`);
  }
}

/** Extended items: one situation, linked parts, and every number the checked parts use. */
function extendedFor(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const code = /-S2-T\d-(.+)$/.exec(build.objectiveId)?.[1];
  const { rng } = build;
  switch (code) {
    case 'IND-A': {
      if (!alt) {
        const fees = checked((): Estimate => ({ skill: 'estimate', operation: 'multiply', values: [String(rough(build, 42, 68)), String(rough(build, 14_200, 28_700))] }));
        const time = checked((): Estimate => ({ skill: 'estimate', operation: 'divide', values: [String(rough(build, 212, 389)), decimal(build, 43, 58, 1)] }));
        const [learners, fee] = fees.values.map(Number) as [number, number]; const [km, speed] = time.values;
        const hire = Math.round((learners * fee * rng.int(85, 115)) / 100 / 10_000) * 10_000;
        return { title: `A school trip from ${place}`, facts: [learners, fee, Number(km), Number(speed)],
          situation: `${person.name}, the bursar of a secondary school in ${place}, is planning a trip for the Senior 2 class. ${learners} learners will each pay ${fmt(fee)} shillings. The hired bus will travel ${km} km to a national park at an average speed of ${speed} km/h.`,
          parts: [
            { body: task(fees), prompt: 'Estimate the total amount of money the learners will pay. Show your rounded numbers.' },
            { body: task(time), prompt: 'Estimate the time, in hours, that the bus takes to reach the park.' },
            { body: open(`Estimate of the fees: ${fmt(Number(answerOf(fees)))} shillings. Exact total: ${learners} × ${fmt(fee)} = ${fmt(learners * fee)} shillings.\nThe bus hire is ${fmt(hire)} shillings, so the exact fees are ${learners * fee >= hire ? 'enough' : 'not enough'}. The estimate ${Number(answerOf(fees)) >= hire === learners * fee >= hire ? 'leads to the same decision' : 'leads to a different decision, because rounding changed the total a lot'}.\nAward scores for comparing the estimate with ${fmt(hire)}, checking with the exact total, and a clear decision.`), prompt: `The bus hire costs ${fmt(hire)} shillings. Will the fees cover it? Use your estimate, then check with the exact total.` },
          ] };
      }
      const cost = checked((): Estimate => ({ skill: 'estimate', operation: 'multiply', values: [String(rough(build, 3_120, 8_870)), String(rough(build, 380, 460))] }));
      const trips = checked((): Estimate => ({ skill: 'estimate', operation: 'divide', values: [cost.values[0], String(rough(build, 1_840, 2_460))] }));
      const cement = checked((): Estimate => ({ skill: 'estimate', operation: 'multiply', values: [String(rough(build, 23, 68)), String(rough(build, 31_200, 38_900))] }));
      const [bricks, price] = cost.values.map(Number) as [number, number]; const load = Number(trips.values[1]); const [bags, bagPrice] = cement.values.map(Number) as [number, number];
      return { title: `Building a classroom in ${place}`, facts: [bricks, price, load, bags, bagPrice],
        situation: `A parents' committee in ${place} is building a new classroom. ${person.name}, the chairperson, needs ${fmt(bricks)} bricks at ${price} shillings each. A lorry can carry ${fmt(load)} bricks on one trip. The builder also asks for ${bags} bags of cement at ${fmt(bagPrice)} shillings a bag.`,
        parts: [
          { body: task(cost), prompt: 'Estimate the cost of the bricks.' },
          { body: task(trips), prompt: 'Estimate the number of lorry trips needed to bring the bricks.' },
          { body: task(cement), prompt: 'Estimate the cost of the cement.' },
          { body: open(`Exact number of trips: ${fmt(bricks)} ÷ ${fmt(load)} = ${(bricks / load).toFixed(2)}, so ${Math.ceil(bricks / load)} trips are needed, because a part load still needs a full trip. The estimate was ${answerOf(trips)}.\nAward scores for the exact division, rounding up to whole trips, and a comment on whether the estimate was good enough to plan with.`), prompt: 'How many trips are really needed? Explain why the answer must be a whole number.' },
        ] };
    }
    case 'IND-C': {
      if (!alt) {
        const total = String(rough(build, 41_000, 98_000)); const average = decimal(build, 18, 46, 4);
        const a = checked((): Rounding => ({ skill: 'rounding', mode: 'significant-figures', value: total, places: 3 }));
        const b = checked((): Rounding => ({ skill: 'rounding', mode: 'decimal-places', value: average, places: 2 }));
        const c = checked((): Rounding => ({ skill: 'rounding', mode: 'significant-figures', value: average, places: 2 }));
        return { title: `A coffee cooperative report, ${place}`, facts: [Number(total), Number(average)],
          situation: `${person.name}, the secretary of a coffee cooperative in ${place}, prepares the report for the season. The members delivered ${fmt(Number(total))} kg of dried coffee. On average, each member delivered ${average} kg in a week.`,
          parts: [
            { body: task(a), prompt: 'Write the total mass of coffee correct to 3 significant figures.' },
            { body: task(b), prompt: 'Write the average mass correct to 2 decimal places.' },
            { body: task(c), prompt: 'Write the average mass correct to 2 significant figures.' },
            { body: open(`(b) ${answerOf(b)} kg keeps 2 digits after the decimal point. (c) ${answerOf(c)} kg keeps 2 figures counted from the first non-zero digit, so the decimal part is lost.\nAward scores for naming the difference between decimal places and significant figures, using these answers.`), prompt: 'Explain why your answers to (b) and (c) are different.' },
          ] };
      }
      const rain = decimal(build, 1_120, 1_680, 1); const mean = decimal(build, 21, 27, 4); const wet = decimal(build, 41, 89, 2);
      const a = checked((): Rounding => ({ skill: 'rounding', mode: 'significant-figures', value: rain, places: 3 }));
      const b = checked((): Rounding => ({ skill: 'rounding', mode: 'decimal-places', value: mean, places: 1 }));
      const c = checked((): Rounding => ({ skill: 'rounding', mode: 'decimal-places', value: wet, places: 1 }));
      const two = checked((): Rounding => ({ skill: 'rounding', mode: 'significant-figures', value: rain, places: 2 }));
      return { title: `A weather station near ${place}`, facts: [Number(rain), Number(mean), Number(wet)],
        situation: `${person.name} looks after a weather station near ${place}. Last year the total rainfall was ${show(rain)} mm and the mean daily temperature was ${mean} °C. On the wettest day, ${wet} mm of rain fell.`,
        parts: [
          { body: task(a), prompt: 'Write the total rainfall correct to 3 significant figures.' },
          { body: task(b), prompt: 'Write the mean daily temperature correct to 1 decimal place.' },
          { body: task(c), prompt: 'Write the rainfall on the wettest day correct to 1 decimal place.' },
          { body: open(`Correct to 2 significant figures, ${show(rain)} mm is ${fmt(Number(answerOf(two)))} mm, so a newspaper figure of ${fmt(Number(answerOf(two)))} mm is correct to 2 significant figures. Correct to 3 significant figures it is ${fmt(Number(answerOf(a)))} mm.\nAward scores for the 2 significant figure value and a clear statement of how many figures the newspaper used.`), prompt: `A newspaper reports the total rainfall as about ${fmt(Number(answerOf(two)))} mm. How many significant figures did it use? Is the figure correct?` },
        ] };
    }
    case 'IND-E': {
      if (!alt) {
        const power = rng.int(4, build.level === 0 ? 5 : 6);
        const write: IndexForm = { skill: 'index-form', operation: 'write', factors: Array<number>(power).fill(2), base: 2, power: 2 };
        const value: IndexForm = { skill: 'index-form', operation: 'evaluate', factors: [2, 2], base: 2, power };
        return { title: `Growing bacteria in ${place}`, facts: [2, power],
          situation: `In a biology lesson at a school in ${place}, ${person.name} studies how bacteria grow. A single bacterium splits into 2 every 20 minutes. After ${power} splits, the number of bacteria is ${product(write.factors)}.`,
          parts: [
            { body: task(write), prompt: `Write the number of bacteria after ${power} splits in index form.` },
            { body: task(value), prompt: 'Find the number of bacteria after these splits. Name the base and the index.' },
            { body: open(`After one more split: 2^${power + 1} = 2 × 2^${power} = 2 × ${2 ** power} = ${2 ** (power + 1)} bacteria. The index goes up by 1 and the number doubles.\nAward scores for the new index form, its value, and the link between adding 1 to the index and doubling.`), prompt: 'Write the number of bacteria after one more split in index form and find its value. What happens to the index?' },
          ] };
      }
      const side = rng.int(3, build.level === 0 ? 5 : 6);
      const cube: IndexForm = { skill: 'index-form', operation: 'write', factors: [side, side, side], base: 2, power: 2 };
      const count: IndexForm = { skill: 'index-form', operation: 'evaluate', factors: [2, 2], base: side, power: 3 };
      const order = checked((): IndexForm => ({ skill: 'index-form', operation: 'write', factors: primeFactors({ ...build, level: build.level === 0 ? 1 : build.level }), base: 2, power: 2 }));
      return { title: `Packing soap in ${place}`, facts: [side, ...new Set(order.factors)],
        situation: `A soap factory in ${place} packs bars in cube-shaped cartons. Each carton has ${side} bars along every edge, so it holds ${side} × ${side} × ${side} bars. ${person.name}, the manager, writes the number of cartons in a large order as ${product(order.factors)}.`,
        parts: [
          { body: task(cube), prompt: 'Write the number of bars in one carton in index form.' },
          { body: task(count), prompt: 'How many bars are in one carton? Name the base and the index.' },
          { body: task(order), prompt: 'Write the number of cartons in the large order in index form.' },
        ] };
    }
    case 'IND-G': {
      if (!alt) {
        const side = rng.int(build.level === 0 ? 11 : 12, build.level === 2 ? 35 : 25); const edge = rng.int(2, 4); const price = rng.pick([3_500, 4_000, 4_500, 5_000]);
        const root: PowerRoot = { skill: 'power-root', operation: 'square-root', value: side };
        const cubeRoot: PowerRoot = { skill: 'power-root', operation: 'cube-root', value: edge };
        return { title: `A farm near ${place}`, facts: [side * side, edge ** 3],
          situation: `${person.name}, a farmer near ${place}, owns a square plot of land with an area of ${fmt(side * side)} m². ${he(person)} also has a cube-shaped water tank that holds ${edge ** 3} m³ of water.`,
          parts: [
            { body: task(root), prompt: 'Find the length of one side of the plot.' },
            { body: task(cubeRoot), prompt: 'Find the length of one edge of the tank.' },
            { body: open(`Side = ${side} m, so the perimeter is 4 × ${side} = ${4 * side} m. Cost = ${4 * side} × ${fmt(price)} = ${fmt(4 * side * price)} shillings.\nAward scores for the perimeter, the multiplication and the answer in shillings.`), prompt: `Fencing costs ${fmt(price)} shillings per metre. Find the cost of fencing all four sides of the plot.` },
          ] };
      }
      const rows = rng.int(build.level === 0 ? 8 : 12, build.level === 2 ? 30 : 20); const stack = rng.int(3, build.level === 0 ? 5 : 8); const garden = rng.int(6, build.level === 0 ? 12 : 20);
      const tiles: PowerRoot = { skill: 'power-root', operation: 'square', value: rows };
      const cartons: PowerRoot = { skill: 'power-root', operation: 'cube', value: stack };
      const bed: PowerRoot = { skill: 'power-root', operation: 'square-root', value: garden };
      return { title: `Getting a new school block ready in ${place}`, facts: [rows, stack, garden * garden],
        situation: `${person.name} is preparing a new school block in ${place}. The floor of the hall is covered with ${rows} rows of ${rows} square tiles. In the store, cartons of exercise books are stacked in a cube, ${stack} cartons along each edge. Outside, a square flower garden has an area of ${garden * garden} m².`,
        parts: [
          { body: task(tiles), prompt: 'How many tiles cover the floor of the hall?' },
          { body: task(cartons), prompt: 'How many cartons are in the stack?' },
          { body: task(bed), prompt: 'Find the length of one side of the flower garden.' },
        ] };
    }
    case 'SURD-A': {
      const pair = (): Surd => hypotenuseTask(build);
      if (!alt) {
        const first = pair(); let second = pair(); while (second.values.join() === first.values.join()) second = pair();
        const [a1, h1] = first.values; const [a2, h2] = second.values; const length = Math.sqrt(a2 * a2 + h2 * h2);
        const shop = Math.ceil(length);
        return { title: `Ladders for a painter in ${place}`, facts: [a1, h1, a2, h2],
          situation: `${person.name}, a painter in ${place}, uses ladders that lean against walls standing upright on flat ground. For the first job, the foot of a short ladder is ${a1} m from the wall and its top reaches ${h1} m up the wall. For the second job, the foot of a long ladder is ${a2} m from the wall and its top reaches ${h2} m up the wall.`,
          parts: [
            { body: task(first), prompt: 'Find the exact length of the short ladder in simplest surd form.' },
            { body: task(second), prompt: 'Find the exact length of the long ladder in simplest surd form.' },
            { body: open(`Long ladder = ${answerOf(second)} m ≈ ${length.toFixed(2)} m. A ${shop} m ladder is longer than ${length.toFixed(2)} m, so it is long enough; a ${shop - 1} m ladder would be too short.\nAward scores for a decimal value of the surd, the comparison and a clear conclusion.`), prompt: `A shop in ${place} sells ladders in whole metres. What is the shortest ladder ${person.name} can buy for the second job? Explain.` },
          ] };
      }
      const garden = pair(); let walk = pair(); while (walk.values.join() === garden.values.join()) walk = pair();
      const [w, l] = garden.values; const [east, north] = walk.values;
      return { title: `Paths and short cuts in ${place}`, facts: [w, l, east, north],
        situation: `${person.name} is a teacher at a school in ${place}. The school garden is a rectangle ${w} m wide and ${l} m long, and a straight path will run from one corner to the opposite corner. On Saturdays, ${person.name} walks ${east} km east from the school and then ${north} km north to visit a farm.`,
        parts: [
          { body: task(garden), prompt: 'Find the exact length of the garden path in simplest surd form.' },
          { body: task(walk), prompt: 'Find the exact straight-line distance from the school to the farm in simplest surd form.' },
          { body: open(`Walking: ${east} + ${north} = ${east + north} km. Straight line: ${answerOf(walk)} ≈ ${Math.sqrt(east * east + north * north).toFixed(2)} km. Saving ≈ ${(east + north - Math.sqrt(east * east + north * north)).toFixed(2)} km.\nAward scores for the decimal value of the surd, the subtraction and the units.`), prompt: 'A new straight road is built from the school to the farm. About how many kilometres shorter is it than the walk east and then north? Give your answer to 2 decimal places.' },
        ] };
    }
    case 'INEQ-A': {
      if (!alt) {
        const seats = rng.pick([30, 40, 45, 50]); const age = rng.pick([10, 12, 13]); const bag = rng.pick([15, 20, 25]);
        const parts: Words[] = [
          { skill: 'inequality-words', phrase: 'at-most', value: seats, quantity: 'the number of passengers' },
          { skill: 'inequality-words', phrase: 'less-than', value: age, quantity: 'the age of a child who pays half fare' },
          { skill: 'inequality-words', phrase: 'at-most', value: bag, quantity: 'the mass of free luggage in kg' },
        ];
        const child = age + rng.int(-2, 1); const luggage = bag + rng.int(-4, 4);
        return { title: `Rules for a boat near ${place}`, facts: [seats, age, bag],
          situation: `A boat carries people across a lake near ${place}. ${person.name}, the captain, has three rules. The boat carries at most ${seats} passengers. Children less than ${age} years old pay half fare. Each passenger may carry at most ${bag} kg of luggage free.`,
          parts: [
            { body: task(parts[0]!), prompt: 'Let x be the number of passengers on one trip. Write an inequality for x.' },
            { body: task(parts[1]!), prompt: 'Let x be the age in years of a child who pays half fare. Write an inequality for x.' },
            { body: task(parts[2]!), prompt: 'Let x be the mass in kg of the luggage a passenger may carry free. Write an inequality for x.' },
            { body: open(`Age ${child}: ${child} < ${age} is ${child < age ? 'true, so the child pays half fare' : 'false, so the child pays full fare'}. Luggage ${luggage} kg: ${luggage} ≤ ${bag} is ${luggage <= bag ? 'true, so it is carried free' : 'false, so the child pays for the luggage'}.\nAward scores for testing each value in the right inequality and a clear conclusion for both.`), prompt: `A child aged ${child} years carries ${luggage} kg of luggage. Does the child pay half fare? Is the luggage free? Explain using your inequalities.` },
          ] };
      }
      const young = rng.int(12, 14); const old = young + rng.int(3, 5); const squad = rng.pick([18, 20, 22, 25]);
      const parts: Words[] = [
        { skill: 'inequality-words', phrase: 'at-least', value: young, quantity: 'the age of a player' },
        { skill: 'inequality-words', phrase: 'less-than', value: old, quantity: 'the age of a player' },
        { skill: 'inequality-words', phrase: 'at-most', value: squad, quantity: 'the number of players in a squad' },
      ];
      return { title: `A youth football tournament in ${place}`, facts: [young, old, squad],
        situation: `${person.name} organises a youth football tournament in ${place}. Every player must be at least ${young} years old and less than ${old} years old. Each team may bring at most ${squad} players.`,
        parts: [
          { body: task(parts[0]!), prompt: 'Let x be the age of a player in years. Write an inequality for the lowest age allowed.' },
          { body: task(parts[1]!), prompt: 'Let x be the age of a player in years. Write an inequality for the age limit at the top.' },
          { body: task(parts[2]!), prompt: 'Let x be the number of players a team brings. Write an inequality for x.' },
          { body: open(`Both conditions together: ${young} ≤ x < ${old}. A player aged ${old} is not allowed, because ${old} < ${old} is false; a player aged ${young} is allowed.\nAward scores for the combined inequality with the correct signs at each end and the check of ages ${young} and ${old}.`), prompt: `Write one combined inequality for the age of a player. Can a player aged ${old} take part? Explain.` },
        ] };
    }
    case 'INEQ-B': {
      if (!alt) {
        const fridge = numberLineTask(build, () => ({ lower: end(rng.int(2, 3), true), upper: end(rng.int(7, 8), true) }));
        const freezer = numberLineTask(build, () => ({ lower: null, upper: end(rng.int(-6, -2), rng.chance(0.5)) }));
        const reading = (fridge.upper?.value ?? 8) + rng.int(1, 2);
        return { title: `Keeping vaccines safe in ${place}`, facts: [],
          situation: `${person.name} is a nurse at a health centre in ${place}. Vaccines are kept in a fridge, and ice packs for outreach visits are kept in a freezer. The number lines below show the temperatures, in °C, allowed in each.`,
          parts: [
            { body: task(fridge), prompt: 'The first number line shows the safe temperatures for the fridge. Let x be the temperature in °C. Write the inequality shown.' },
            { body: task(freezer), prompt: 'The second number line shows the temperatures allowed in the freezer. Let x be the temperature in °C. Write the inequality shown.' },
            { body: open(`The fridge range is ${answerOf(fridge).replace(/-/g, '−')}. ${reading} °C is above ${fridge.upper?.value ?? 8} °C, so it is outside the range and the vaccines are not safe. The nurse should report it and move the vaccines to a working fridge.\nAward scores for testing ${reading} in the inequality, the conclusion and a sensible action.`), prompt: `One morning the fridge thermometer shows ${reading} °C. Is this temperature safe? Explain what the nurse should do.` },
          ] };
      }
      const revise = numberLineTask(build, () => ({ lower: end(rng.int(1, 2), false), upper: end(rng.int(3, 5), true) }));
      const sleep = numberLineTask(build, () => ({ lower: end(rng.int(7, 8), true), upper: end(rng.int(9, 10), true) }));
      const planRevise = (revise.upper?.value ?? 4) + 1; const planSleep = (sleep.lower?.value ?? 7) - 1;
      return { title: `A revision timetable in ${place}`, facts: [],
        situation: `Before the end-of-year examinations, ${person.name}, a Senior 2 learner in ${place}, writes a daily timetable with ${person.his} class teacher. The number lines below show the hours ${person.he} should spend revising and sleeping each day.`,
        parts: [
          { body: task(revise), prompt: 'The first number line shows the hours of revision. Let x be the number of hours. Write the inequality shown.' },
          { body: task(sleep), prompt: 'The second number line shows the hours of sleep. Let x be the number of hours. Write the inequality shown.' },
          { body: open(`Revision: ${planRevise} hours is more than the top value ${revise.upper?.value ?? 4}, so it is outside the range. Sleep: ${planSleep} hours is below ${sleep.lower?.value ?? 7}, so it is outside the range. The plan follows neither rule.\nAward scores for testing each value against the right inequality and a clear conclusion.`), prompt: `${person.name} plans to revise for ${planRevise} hours and sleep for ${planSleep} hours. Does this plan follow both number lines? Explain.` },
        ] };
    }
    case 'INEQ-D': {
      const sloped = (): Region => regionTask({ ...build, level: build.level === 0 ? 1 : build.level }, 'test-point', 'sloped');
      for (;;) {
        const graze = sloped(); const second = { ...graze, point: [rng.int(-5, 5), rng.int(-5, 5)] as [number, number] };
        const fence = checked((): Region => ({ skill: 'region', operation: 'test-point', vertical: true, m: 0, c: rng.int(-3, 3), symbol: rng.pick(['<', '>', '≤', '≥'] as const), point: [rng.int(-5, 5), rng.int(-5, 5)] }));
        if (answerOf(graze) === answerOf(second) || JSON.stringify(second.point) === JSON.stringify(graze.point)) continue;
        const points = [graze.point, second.point, fence.point];
        const facts = [...new Set(points.flat().map(Math.abs))];
        const label = (value: Region) => (value === graze ? 'A' : value === second ? 'B' : 'C');
        const both = (x: number, y: number) => {
          const ok = (t: Region) => { const left = t.vertical ? x : y; const right = t.vertical ? t.c : t.m * x + t.c; return { '<': left < right, '>': left > right, '≤': left <= right, '≥': left >= right }[t.symbol]; };
          return ok(graze) && !ok(fence);
        };
        const example = [...Array(13).keys()].flatMap((i) => [...Array(13).keys()].map((j) => [i - 6, j - 6] as const)).find(([x, y]) => both(x, y));
        const items = alt
          ? { title: `Lights and guard dogs at a school in ${place}`, situation: `${person.name}, the night guard at a school in ${place}, studies a grid plan of the compound. The security light lights up the region ${inequality(graze)}; its edge is the line ${line(graze)}. The guard dog can reach the region ${inequality(fence)}. Three classrooms have doors at A${pointText(graze.point)}, B${pointText(second.point)} and C${pointText(fence.point)}.`, a: 'lit by the security light', c: 'within reach of the guard dog', d: 'is lit but cannot be reached by the dog' }
          : { title: `Grazing goats near ${place}`, situation: `${person.name} keeps goats on a farm near ${place}. On a grid map of the farm, the grazing land is the region ${inequality(graze)}; its boundary is the line ${line(graze)}. The area sprayed against ticks is the region ${inequality(fence)}. Three goats are tied at A${pointText(graze.point)}, B${pointText(second.point)} and C${pointText(fence.point)}.`, a: 'on the grazing land', c: 'in the sprayed area', d: 'is on the grazing land but not in the sprayed area' };
        const what = alt ? 'door' : 'goat';
        return { title: items.title, facts, situation: items.situation,
          parts: [
            { body: task(graze), prompt: `Is ${what} ${label(graze)} ${items.a}? Give a reason.` },
            { body: task(second), prompt: `Is ${what} ${label(second)} ${items.a}? Give a reason.` },
            { body: task(fence), prompt: `Is ${what} ${label(fence)} ${items.c}? Give a reason.` },
            { body: open(`${example ? `One answer: ${pointText(example)}. Check: it satisfies ${inequality(graze)} and does not satisfy ${inequality(fence)}.` : 'No grid point works; accept a correct explanation.'} Other correct points are possible.\nAward scores for a point, substituting it into both inequalities, and a correct conclusion.`), prompt: `Give a point with whole-number coordinates that ${items.d}. Show your check.` },
          ] };
      }
    }
    case 'INEQ-E': {
      const level = build.level === 0 ? 1 : build.level;
      for (;;) {
        const first = regionTask({ ...build, level }, 'describe', 'sloped');
        const second = regionTask({ ...build, level }, 'describe', alt ? 'flat' : 'vertical');
        const facts = [...new Set([...first.point, ...second.point].map(Math.abs))];
        const [x, y] = first.point;
        const inSecond = (() => { const left = second.vertical ? x : y; const right = second.c; return { '<': left < right, '>': left > right, '≤': left <= right, '≥': left >= right }[second.symbol]; })();
        const guide = `(a) ${inequality(first)} (b) ${inequality(second)}.\nThe point ${pointText(first.point)} ${inSecond ? 'satisfies' : 'does not satisfy'} ${inequality(second)}, so it ${inSecond ? 'is' : 'is not'} in both regions.\nAward scores for substituting the point into the second inequality and a clear conclusion.`;
        if (alt) return { title: `Fishing zones on a lake near ${place}`, facts,
          situation: `${person.name} works for the fisheries office near ${place}. On a grid map of the lake, the zone for small boats is bounded by the line ${line(first)}, drawn as a ${style(first)} line, and boat P at ${pointText(first.point)} is inside it. The zone for nets is bounded by the line ${line(second)}, drawn as a ${style(second)} line, and boat Q at ${pointText(second.point)} is inside it.`,
          parts: [
            { body: task(first), prompt: 'Write the inequality that describes the zone for small boats.' },
            { body: task(second), prompt: 'Write the inequality that describes the zone for nets.' },
            { body: open(guide), prompt: `Is boat P also inside the zone for nets? Explain.` },
          ] };
        return { title: `Planning a market in ${place}`, facts,
          situation: `The town council in ${place} plans a new market on a grid map. ${person.name}, the planner, marks the food section with the boundary line ${line(first)}, drawn as a ${style(first)} line; stall P at ${pointText(first.point)} is inside it. The clothes section has the boundary line ${line(second)}, drawn as a ${style(second)} line; stall Q at ${pointText(second.point)} is inside it.`,
          parts: [
            { body: task(first), prompt: 'Write the inequality that describes the food section.' },
            { body: task(second), prompt: 'Write the inequality that describes the clothes section.' },
            { body: open(guide), prompt: `Is stall P also in the clothes section? Explain.` },
          ] };
      }
    }
    default: throw new Error(`No Senior 2 number builder for ${build.objectiveId}.`);
  }
}

export const s2xNumberBuilder: TopicBuilder = { guided, extended: (build) => extendedFor(build, false), extendedAlt: (build) => extendedFor(build, true) };

/** Steps and common mistakes for each outcome, keyed by the outcome code such as 'IND-A'. */
export const s2xNumberNotes: Record<string, SkillNote> = {
  'IND-A': {
    steps: ['Round each number to 1 significant figure.', 'Work out the calculation with the rounded numbers.', 'Write the estimate with its units.', 'Compare it with the exact answer when you have one.'],
    mistakes: ['Keep the size of each number: 4,870 rounds to 5,000, not to 5.', 'An estimate is not the exact answer; say "about" when you use it.'],
  },
  'IND-C': {
    steps: ['Decide whether the question asks for significant figures or decimal places.', 'For significant figures, start counting at the first non-zero digit. For decimal places, start counting after the decimal point.', 'Look at the next digit: 5 or more rounds up, less than 5 keeps the digit.', 'Fill any empty places before the decimal point with zeros.'],
    mistakes: ['Zeros at the start of a decimal such as 0.004 are not significant.', '2 decimal places and 2 significant figures usually give different answers.', 'Do not drop the zeros that hold the place value: 48,763 to 3 significant figures is 48,800, not 488.'],
  },
  'IND-E': {
    steps: ['Find the factor that is repeated: this is the base.', 'Count how many times it appears: this is the index.', 'Write base^index for each different factor.', 'To find the value, multiply the base by itself as many times as the index says.'],
    mistakes: ['2^5 means 2 × 2 × 2 × 2 × 2 = 32, not 2 × 5 = 10.', 'Write a factor that appears once without an index.'],
  },
  'IND-G': {
    steps: ['Read whether the question asks for a square, a cube, a square root or a cube root.', 'For a square or a cube, multiply the number by itself 2 or 3 times.', 'For a root, find the number that multiplies by itself (2 or 3 times) to give the value.', 'Check your answer by squaring or cubing it.'],
    mistakes: ['5^2 is 25, not 10.', 'The cube root of 64 is 4, because 4 × 4 × 4 = 64; it is not 64 ÷ 3.'],
  },
  'SURD-A': {
    steps: ['Square the two shorter sides and add them.', 'Write the hypotenuse as the square root of the total.', 'Find the largest square number that divides the total.', 'Take its square root outside the root sign.'],
    mistakes: ['Do not add the sides before squaring: 3^2 + 4^2 is not (3 + 4)^2.', 'Leave the answer as an exact surd; a rounded decimal is not exact.'],
  },
  'INEQ-A': {
    steps: ['Choose a letter, such as x, for the quantity.', 'Match the words to a symbol: at least ≥, at most ≤, more than >, less than <.', 'Write the letter, the symbol and the number.', 'Check with a value: does it fit the words?'],
    mistakes: ['"At least 18" includes 18, so use ≥, not >.', '"Less than" does not include the number itself.'],
  },
  'INEQ-B': {
    steps: ['Find the end numbers on the number line.', 'A filled circle means the end number is included (≤ or ≥); an open circle means it is not (< or >).', 'Follow the line or arrow to see which numbers are included.', 'Write the inequality with x in the middle when there are two ends.'],
    mistakes: ['Do not use ≤ for an open circle.', 'An arrow to the left means smaller numbers, so x is less than the end number.'],
  },
  'INEQ-D': {
    steps: ['Write down the inequality of the region.', 'Substitute the x and y of the point.', 'Decide whether the statement is true.', 'True means the point is in the region; false means it is not.'],
    mistakes: ['A point on a broken line is not in the region.', 'Substitute x and y in the right places: the first number is x.'],
  },
  'INEQ-E': {
    steps: ['Write the equation of the boundary line.', 'Substitute a point inside the region to see which side it is on.', 'Use < or > for a broken line and ≤ or ≥ for a solid line.', 'Write the inequality and check it with the point.'],
    mistakes: ['A solid line means the boundary is included, so the sign has "or equal to".', 'Above a line y = mx + c means y is greater; below means y is less.'],
  },
};
