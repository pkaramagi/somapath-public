import { greatestCommonFactor, numberWords, type MathTask } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

const fmt = (value: number) => value.toLocaleString('en-UG');
const task = (value: MathTask): QuestionBody => ({ kind: 'math-task', task: value });

function bigNumber(build: Build): number {
  if (build.level === 0) return build.rng.int(1, 9) * 1_000_000 + build.rng.int(1, 999) * 1000 + build.rng.int(0, 9) * 100;
  if (build.level === 1) return build.rng.int(1, 99) * 1_000_000 + build.rng.int(1, 999) * 1000 + build.rng.int(1, 999);
  return build.rng.int(1, 999) * 1_000_000_000 + build.rng.int(0, 999) * 1_000_000 + build.rng.int(1, 999) * 1000;
}

/** Two numbers with a useful common factor, not equal and not multiples of each other. */
function factorPair(build: Build): [number, number] {
  const limit = [40, 90, 180][build.level] ?? 90;
  for (let attempt = 0; attempt < 50; attempt++) {
    const common = build.rng.int(2, [6, 9, 12][build.level] ?? 9);
    const a = common * build.rng.int(2, Math.floor(limit / common)); const b = common * build.rng.int(2, Math.floor(limit / common));
    if (a !== b && a % b !== 0 && b % a !== 0 && greatestCommonFactor(a, b) > 2) return [a, b];
  }
  return [12, 18];
}

/** Timetable intervals people actually use, so "every 88 minutes" never appears. */
const INTERVALS = [10, 12, 15, 20, 25, 30, 40, 45, 50, 60, 75, 90] as const;
function intervalPair(build: Build): [number, number] {
  for (let attempt = 0; attempt < 50; attempt++) {
    const a = build.rng.pick(INTERVALS); const b = build.rng.pick(INTERVALS);
    const lcm = a * b / greatestCommonFactor(a, b);
    if (a !== b && a % b !== 0 && b % a !== 0 && lcm <= [120, 240, 360][build.level]!) return [a, b];
  }
  return [20, 30];
}

const PRIME_FACTOR_VALUES = [[12, 18, 20, 24, 28, 30, 36, 40, 45, 48], [60, 72, 84, 90, 96, 100, 108, 120, 126, 150], [180, 210, 240, 252, 300, 360, 420, 504, 540, 600]] as const;
const SET_PROPERTIES = ['natural', 'whole', 'integer'] as const;
const KIND_PROPERTIES = ['even', 'odd', 'prime', 'composite'] as const;
const NUMBER_GROUPS = 'Natural numbers are the counting numbers 1, 2, 3 and so on. Whole numbers are 0, 1, 2, 3 and so on. Integers are the whole numbers and their negatives, such as −2, −1, 0, 1 and 2.';
const NUMBER_KINDS = 'An even number divides exactly by 2. An odd number does not. A prime number has exactly two factors: 1 and itself. A composite number has more than two factors.';

function propertyValue(build: Build, sets: boolean): number {
  return sets ? build.rng.int(-[9, 20, 50][build.level]!, [9, 20, 50][build.level]!) : build.rng.int(2, [30, 100, 200][build.level] ?? 100);
}

type Frame<A extends unknown[]> = (person: Character, place: string, ...args: A) => string;

/** Ten settings for reading and writing large amounts of money. `amount` is in figures or in words. */
const MONEY_REPORTS: readonly Frame<[string]>[] = [
  (person, place, amount) => `${person.name} is a clerk at the district office in ${place}. A report says the new road will cost ${amount} shillings.`,
  (person, place, amount) => `${person.name} is the treasurer of a savings and credit cooperative (SACCO) in ${place}. The year's statement shows savings of ${amount} shillings.`,
  (person, place, amount) => `${person.name} is the bursar of a large secondary school in ${place}. The school collected ${amount} shillings in fees this year.`,
  (person, place, amount) => `${person.name} works at a hospital in ${place}. A grant letter promises ${amount} shillings for new equipment.`,
  (person, place, amount) => `${person.name} reads a newspaper in ${place}. It says a company made a profit of ${amount} shillings last year.`,
  (person, place, amount) => `${person.name} is a water engineer in ${place}. The plan for ten new boreholes has a budget of ${amount} shillings.`,
  (person, place, amount) => `${person.name} manages a coffee cooperative near ${place}. This season's coffee sales came to ${amount} shillings.`,
  (person, place, amount) => `${person.name} works for the town council in ${place}. Building the new market will cost ${amount} shillings.`,
  (person, place, amount) => `${person.name} checks the accounts of a bus company in ${place}. Ticket sales for the year were ${amount} shillings.`,
  (person, place, amount) => `${person.name} is helping to plan a new bridge near ${place}. The engineers estimate the cost at ${amount} shillings.`,
];
/** Ten settings where a number may be negative, zero or positive. */
const SIGNED_VALUES: readonly Frame<[number]>[] = [
  (person, place, value) => `${person.name} is revising number groups with a friend in ${place}. The friend writes ${value} on a piece of paper.`,
  (person, place, value) => `${person.name} reads the thermometer in a cold store in ${place}. It shows ${value}°C.`,
  (person, place, value) => `${person.name} looks at the football league table for schools in ${place}. One team has a goal difference of ${value}.`,
  (person, place, value) => `${person.name} takes the lift in a tall building in ${place}. Ground level is floor 0, and the lift stops at floor ${value}.`,
  (person, place, value) => `${person.name} checks a quiz score sheet at a school in ${place}. Wrong answers lose points, and one team's score is ${value}.`,
  (person, place, value) => `${person.name} records the change in the water level of a dam near ${place}. This week the change is ${value} centimetres.`,
  (person, place, value) => `${person.name} plays a board game with cousins in ${place}. After a bad move, ${person.his} score is ${value}.`,
  (person, place, value) => `${person.name} checks a savings card at a village savings group in ${place}. The balance written on it is ${value} thousand shillings.`,
  (person, place, value) => `${person.name} marks a number line on the classroom floor in ${place} and stands on the mark ${value}.`,
  (person, place, value) => `${person.name} reads the change in a shop's daily stock in ${place}. The record for today shows ${value} bags.`,
];
/** Ten settings that number everyday things. */
const COUNTED_THINGS: readonly Frame<[number]>[] = [
  (person, place, value) => `${person.name} is numbering seats in a church hall in ${place}. ${capitalise(person.he)} notices seat ${value}.`,
  (person, place, value) => `${person.name} gives out jerseys to a school football team in ${place}. One jersey has the number ${value}.`,
  (person, place, value) => `${person.name} delivers letters along a street in ${place}. The next house is number ${value}.`,
  (person, place, value) => `${person.name} is waiting at a bank in ${place}. ${capitalise(person.his)} queue ticket shows the number ${value}.`,
  (person, place, value) => `${person.name} opens a textbook at a library in ${place}. The page number is ${value}.`,
  (person, place, value) => `${person.name} parks at a taxi stage in ${place}. The parking bay is number ${value}.`,
  (person, place, value) => `${person.name} checks into a hotel in ${place}. The room number is ${value}.`,
  (person, place, value) => `${person.name} buys a raffle ticket at a school fun day in ${place}. The ticket number is ${value}.`,
  (person, place, value) => `${person.name} looks for a locker at a sports club in ${place}. The free locker is number ${value}.`,
  (person, place, value) => `${person.name} counts the steps up to a hilltop church near ${place}. There are ${value} steps.`,
];
/** Ten settings where things are packed or arranged in equal groups. */
const EQUAL_GROUPS: readonly Frame<[number]>[] = [
  (person, place, value) => `${person.name} packs ${value} oranges at a market in ${place} and wants to know all the ways to pack them in equal groups.`,
  (person, place, value) => `${person.name} sets out ${value} chairs for a school assembly in ${place}. Every row must have the same number of chairs.`,
  (person, place, value) => `${person.name} ties ${value} exercise books into equal bundles at a bookshop in ${place}.`,
  (person, place, value) => `${person.name} lays ${value} square tiles on a floor in ${place}. The tiles must make a rectangle.`,
  (person, place, value) => `${person.name} stacks ${value} bags of cement at a hardware shop in ${place}. Each stack must hold the same number of bags.`,
  (person, place, value) => `${person.name} plants ${value} coffee seedlings on a farm near ${place}, in rows of equal length.`,
  (person, place, value) => `${person.name} shares ${value} sweets equally among the children at a party in ${place}.`,
  (person, place, value) => `${person.name} arranges ${value} bottles of juice in crates at a shop in ${place}. Every crate must be full.`,
  (person, place, value) => `${person.name} groups ${value} learners for a sports day in ${place}. Every team must have the same number of players.`,
  (person, place, value) => `${person.name} prints ${value} exam papers in ${place} and staples them into equal sets.`,
];
/** Ten HCF settings: sharing two kinds of item into identical packets. */
const HCF_FRAMES: readonly Frame<[number, number]>[] = [
  (person, place, a, b) => `${person.name} is preparing prize packets for a school sports day in ${place}. There are ${a} pens and ${b} pencils.`,
  (person, place, a, b) => `${person.name} is packing relief food in ${place}. There are ${a} bags of maize flour and ${b} bags of beans to share into identical packets.`,
  (person, place, a, b) => `${person.name} runs a sweet stall in ${place}. ${capitalise(person.he)} has ${a} toffees and ${b} lollipops to share into identical gift packets.`,
  (person, place, a, b) => `${person.name} prepares packets of seeds for farmers in ${place}. There are ${a} bean seeds and ${b} maize seeds.`,
  (person, place, a, b) => `${person.name} packs school supplies for a children's home in ${place}. There are ${a} exercise books and ${b} rulers.`,
  (person, place, a, b) => `${person.name} makes up first-aid packets for a clinic in ${place}. There are ${a} plasters and ${b} bandages.`,
  (person, place, a, b) => `${person.name} prepares party packets for a wedding in ${place}. There are ${a} biscuits and ${b} sweets.`,
  (person, place, a, b) => `${person.name} shares sports kits for teams in ${place}. There are ${a} socks and ${b} wristbands.`,
  (person, place, a, b) => `${person.name} packs soap for a hand-washing campaign in ${place}. There are ${a} bars of soap and ${b} small towels.`,
  (person, place, a, b) => `${person.name} packs stationery for an exam room in ${place}. There are ${a} pencils and ${b} erasers.`,
];
/** Ten LCM settings: two repeating events that start together. */
const LCM_FRAMES: readonly Frame<[number, number]>[] = [
  (person, place, a, b) => `At the bus park in ${place}, buses to Kampala leave every ${a} minutes and buses to Gulu leave every ${b} minutes. ${person.name} sees one bus to each town leave together.`,
  (person, place, a, b) => `At a school in ${place}, the bell for the main block rings every ${a} minutes and the bell for the laboratory rings every ${b} minutes. ${person.name} hears both ring together.`,
  (person, place, a, b) => `Two runners train on a track in ${place}. One finishes a lap every ${a} minutes and the other every ${b} minutes. ${person.name} sees them start together.`,
  (person, place, a, b) => `At a landing site near ${place}, one ferry leaves every ${a} minutes and another every ${b} minutes. ${person.name} sees both leave together.`,
  (person, place, a, b) => `${person.name} waters two nursery beds in ${place}. One sprinkler turns on every ${a} minutes and the other every ${b} minutes. Both turn on together now.`,
  (person, place, a, b) => `Two lights on a radio mast near ${place} flash. One flashes every ${a} minutes and the other every ${b} minutes. ${person.name} sees them flash together.`,
  (person, place, a, b) => `At a clinic in ${place}, one nurse checks patients every ${a} minutes and another every ${b} minutes. ${person.name} sees them start together.`,
  (person, place, a, b) => `Two boda boda riders carry parcels from a stage in ${place}. One returns every ${a} minutes and the other every ${b} minutes. ${person.name} sees them leave together.`,
  (person, place, a, b) => `At a factory in ${place}, one machine finishes a batch every ${a} minutes and another every ${b} minutes. ${person.name} starts both together.`,
  (person, place, a, b) => `Two taxis run between ${place} and the next town. One leaves every ${a} minutes and the other every ${b} minutes. ${person.name} sees both leave together.`,
];
/** Ten settings for packing a total into equal groups of a fixed size. */
const PACKING: readonly Frame<[string, number]>[] = [
  (person, place, count, size) => `${person.name} has ${count} exercise books to pack at a bookshop in ${place}. Each box must hold exactly ${size} books.`,
  (person, place, count, size) => `${person.name} collects ${count} eggs at a poultry farm near ${place}. Each tray must hold exactly ${size} eggs.`,
  (person, place, count, size) => `${person.name} arranges ${count} chairs for a wedding in ${place}. Each row must have exactly ${size} chairs.`,
  (person, place, count, size) => `${person.name} stores ${count} bottles of soda at a shop in ${place}. Each crate must hold exactly ${size} bottles.`,
  (person, place, count, size) => `${person.name} makes ${count} bricks near ${place}. Each stack must have exactly ${size} bricks.`,
  (person, place, count, size) => `${person.name} harvests ${count} pineapples on a farm near ${place}. Each sack must hold exactly ${size} pineapples.`,
  (person, place, count, size) => `${person.name} prints ${count} posters for a campaign in ${place}. Each bundle must have exactly ${size} posters.`,
  (person, place, count, size) => `${person.name} counts ${count} mangoes at a market in ${place}. Each heap must have exactly ${size} mangoes.`,
  (person, place, count, size) => `${person.name} packs ${count} bars of soap at a shop in ${place}. Each carton must hold exactly ${size} bars.`,
  (person, place, count, size) => `${person.name} plants ${count} tree seedlings near ${place}. Each row must have exactly ${size} seedlings.`,
];

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'number-words': {
      const value = bigNumber(build); const toWords = index % 2 === 0;
      const setting = pickFrame(build, 'number-words', MONEY_REPORTS)(person, place, toWords ? fmt(value) : `"${numberWords(value)}"`);
      return { body: task({ skill: 'number-words', value, direction: toWords ? 'to-words' : 'to-digits', unit: 'shillings' }),
        story: `${setting} ${toWords ? 'Official reports also write large amounts in words. Write this amount in words.' : 'The budget table needs the amount in figures. Write this amount in figures.'}` };
    }
    case 'number-property': {
      const sets = build.objectiveId.endsWith('INT-B');
      const property = sets ? SET_PROPERTIES[index % 3] ?? 'whole' : KIND_PROPERTIES[index % 4] ?? 'prime';
      const value = propertyValue(build, sets);
      const setting = sets ? pickFrame(build, 'number-sets', SIGNED_VALUES)(person, place, value) : pickFrame(build, 'number-kinds', COUNTED_THINGS)(person, place, value);
      return { body: task({ skill: 'number-property', value, property }), story: `${setting} ${sets ? NUMBER_GROUPS : NUMBER_KINDS} Decide whether ${value} belongs to the group named below, and give a reason.` };
    }
    case 'prime-factors': {
      const value = build.rng.pick(PRIME_FACTOR_VALUES[build.level] ?? PRIME_FACTOR_VALUES[1]);
      return { body: task({ skill: 'prime-factors', value }), story: `${pickFrame(build, 'prime-factors', EQUAL_GROUPS)(person, place, value)} Writing ${value} as prime numbers multiplied together shows every way to make equal groups. A prime number has exactly two factors: 1 and itself. Write ${value} as a product of prime factors. You may use a factor tree or repeated division.` };
    }
    case 'common-factor': {
      const hcf = index % 2 === 0; const [a, b] = hcf ? factorPair(build) : intervalPair(build);
      return { body: task({ skill: 'common-factor', values: [a, b], operation: hcf ? 'hcf' : 'lcm', unit: hcf ? 'packets' : 'minutes' }), story: hcf
        ? `${pickFrame(build, 'hcf', HCF_FRAMES)(person, place, a, b)} Every packet must be the same, and nothing may be left over. What is the greatest number of packets that can be made?`
        : `${pickFrame(build, 'lcm', LCM_FRAMES)(person, place, a, b)} After how many minutes will this happen together again?` };
    }
    case 'divisibility': {
      const divisor = build.rng.pick([2, 3, 4, 5, 6, 8, 9, 10, 11] as const);
      const value = divisor * build.rng.int([11, 30, 120][build.level] ?? 30, [40, 150, 900][build.level] ?? 150) + (index % 2 === 0 ? 0 : build.rng.int(1, divisor - 1));
      return { body: task({ skill: 'divisibility', value, divisor }), story: `${pickFrame(build, 'divisibility', PACKING)(person, place, fmt(value), divisor)} Can this be done with none left over? A divisibility test tells you whether a number divides exactly without doing the whole division. Use the test for ${divisor} and explain your answer.` };
    }
    default: throw new Error(`No number builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const he = capitalise(person.he);
  switch (build.definition.skill) {
    case 'number-words': {
      const road = bigNumber(build); let clinic = bigNumber(build);
      if (clinic === road) clinic += 1000;
      const difference = Math.abs(road - clinic);
      return { title: `A district budget in ${place}`, facts: [road],
        situation: `The district council in ${place} plans two projects. ${person.name}, the planning officer, prepares a report for the council meeting. The new road will cost ${fmt(road)} shillings. A donor letter says the health centre will cost ${numberWords(clinic)} shillings.`,
        parts: [
          { body: task({ skill: 'number-words', value: road, direction: 'to-words', unit: 'shillings' }), prompt: 'Write the cost of the road in words.' },
          { body: task({ skill: 'number-words', value: clinic, direction: 'to-digits', unit: 'shillings' }), prompt: 'Write the cost of the health centre in figures.' },
          { body: { kind: 'open', assessmentGuide: `Road: ${fmt(road)} shillings. Health centre: ${fmt(clinic)} shillings.\nThe ${road > clinic ? 'road' : 'health centre'} costs more.\nDifference = ${fmt(Math.max(road, clinic))} − ${fmt(Math.min(road, clinic))} = ${fmt(difference)} shillings.\nAward marks for comparing place values from the left and for the correct difference with units.` },
            prompt: 'Which project costs more, and by how much? Show your working.' },
        ] };
    }
    case 'number-property': {
      const sets = build.objectiveId.endsWith('INT-B');
      const values = new Set<number>();
      while (values.size < 3) values.add(propertyValue(build, sets));
      const [a, b, c] = [...values] as [number, number, number];
      if (sets) {
        const readings = [a, b, c];
        const integers = readings.join(', ');
        return { title: `Temperature readings in ${place}`, facts: readings,
          situation: `${person.name} records the temperature in a cold store in ${place} three times in one day. ${NUMBER_GROUPS} The readings are ${a}°C in the morning, ${b}°C at midday and ${c}°C in the evening.`,
          parts: [
            { body: task({ skill: 'number-property', value: a, property: 'natural' }), prompt: 'Is the morning reading a natural number? Give a reason.' },
            { body: task({ skill: 'number-property', value: b, property: 'whole' }), prompt: 'Is the midday reading a whole number? Give a reason.' },
            { body: task({ skill: 'number-property', value: c, property: 'integer' }), prompt: 'Is the evening reading an integer? Give a reason.' },
            { body: { kind: 'open', assessmentGuide: `Readings: ${integers}.\nIn order from lowest to highest: ${[...readings].sort((x, y) => x - y).join(', ')}.\nNegative numbers are below zero, so the most negative reading is the lowest.\nAward marks for the correct order and a reason that uses the number line.` },
              prompt: 'Write the three readings in order, from the lowest to the highest.' },
          ] };
      }
      const runners = [person, build.cast.person(), build.cast.person()];
      const primes = [a, b, c].filter((value) => value > 1 && Array.from({ length: value - 2 }, (_, index) => index + 2).every((divisor) => value % divisor !== 0));
      return { title: `Sports day numbers in ${place}`, facts: [a, b, c],
        situation: `At a school sports day in ${place}, each runner wears a number. ${runners[0]?.name} wears ${a}, ${runners[1]?.name} wears ${b} and ${runners[2]?.name} wears ${c}. ${NUMBER_KINDS} A small prize is given to every runner whose number is prime.`,
        parts: [
          { body: task({ skill: 'number-property', value: a, property: 'prime' }), prompt: `Is ${runners[0]?.name}'s number prime? Give a reason.` },
          { body: task({ skill: 'number-property', value: b, property: 'even' }), prompt: `Is ${runners[1]?.name}'s number even? Give a reason.` },
          { body: task({ skill: 'number-property', value: c, property: 'composite' }), prompt: `Is ${runners[2]?.name}'s number composite? Give a reason.` },
          { body: { kind: 'open', assessmentGuide: `Prime numbers among ${a}, ${b} and ${c}: ${primes.length ? primes.join(', ') : 'none'}.\nCheck each number for factors other than 1 and itself.\n${primes.length ? `Prize winners: ${runners.filter((_, index) => primes.includes([a, b, c][index] ?? 0)).map((runner) => runner.name).join(', ')}.` : 'No runner wins a prize.'}` },
            prompt: 'Which runners win a prize? Explain how you decided.' },
        ] };
    }
    case 'prime-factors': case 'common-factor': {
      const [a, b] = build.definition.skill === 'common-factor' ? intervalPair(build) : factorPair(build);
      const hcf = greatestCommonFactor(a, b); const lcm = a * b / hcf;
      if (build.definition.skill === 'prime-factors') return { title: `A tree nursery in ${place}`, facts: [a, b],
        situation: `${person.name} runs a tree nursery in ${place}. ${he} has ${a} mango seedlings and ${b} orange seedlings. ${he} wants to plant them in rows. Each row must have the same number of seedlings, and each row has only one type of tree.`,
        parts: [
          { body: task({ skill: 'prime-factors', value: a }), prompt: 'Write the number of mango seedlings as a product of prime factors.' },
          { body: task({ skill: 'prime-factors', value: b }), prompt: 'Write the number of orange seedlings as a product of prime factors.' },
          { body: { kind: 'open', assessmentGuide: `The common prime factors give the HCF: ${hcf}.\nThe greatest number of seedlings in each row is ${hcf}.\nMango rows: ${a} ÷ ${hcf} = ${a / hcf}. Orange rows: ${b} ÷ ${hcf} = ${b / hcf}. Total rows: ${a / hcf + b / hcf}.\nAward marks for using the common factors from parts (a) and (b), the HCF and the number of rows.` },
            prompt: 'Use your answers to find the greatest number of seedlings that can be planted in each row. How many rows will there be altogether?' },
        ] };
      const startHour = build.rng.int(7, 9);
      const meetMinutes = startHour * 60 + lcm;
      const clock = `${String(Math.floor(meetMinutes / 60) % 24).padStart(2, '0')}:${String(meetMinutes % 60).padStart(2, '0')}`;
      return { title: `School bells in ${place}`, facts: [a, b],
        situation: `A secondary school in ${place} has two bells. The bell for the science block rings every ${a} minutes. The bell for the library rings every ${b} minutes. On Monday both bells ring together at ${startHour}:00 a.m. The head teacher, ${person.name}, also wants to share ${a} red pens and ${b} blue pens equally among some teachers, with no pens left over.`,
        parts: [
          { body: task({ skill: 'common-factor', values: [a, b], operation: 'lcm', unit: 'minutes' }), prompt: 'After how many minutes will the two bells next ring together?' },
          { body: { kind: 'open', assessmentGuide: `The bells ring together again after ${lcm} minutes (the LCM).\n${startHour}:00 a.m. + ${lcm} minutes = ${clock} in 24-hour time.\nAward marks for the LCM, the change to hours and minutes, and the clock time.` },
            prompt: 'At what time will the bells next ring together? Give your answer using the 24-hour clock.' },
          { body: task({ skill: 'common-factor', values: [a, b], operation: 'hcf', unit: 'number' }), prompt: 'What is the greatest number of teachers who can share the pens in this way?' },
        ] };
    }
    case 'divisibility': {
      const divisors = build.rng.pick([[3, 9], [2, 4], [5, 10], [3, 6]] as const);
      const value = divisors[1] * build.rng.int([12, 40, 150][build.level] ?? 40, [60, 200, 900][build.level] ?? 200) + build.rng.pick([0, divisors[0]]);
      const full = Math.floor(value / divisors[1]); const left = value % divisors[1];
      return { title: `Packing eggs in ${place}`, facts: [value, divisors[0], divisors[1]],
        situation: `${person.name} collects ${fmt(value)} eggs at a poultry farm in ${place}. The eggs can be packed in small trays that hold ${divisors[0]} eggs, or in boxes that hold ${divisors[1]} eggs. ${he} does not want any eggs left over.`,
        parts: [
          { body: task({ skill: 'divisibility', value, divisor: divisors[0] }), prompt: `Without dividing, decide whether all the eggs can be packed in trays of ${divisors[0]}. Give a reason.` },
          { body: task({ skill: 'divisibility', value, divisor: divisors[1] }), prompt: `Without dividing, decide whether all the eggs can be packed in boxes of ${divisors[1]}. Give a reason.` },
          { body: { kind: 'open', assessmentGuide: `${fmt(value)} ÷ ${divisors[1]} = ${fmt(full)} remainder ${left}.\n${left === 0 ? `All the eggs fill ${fmt(full)} boxes exactly.` : `${fmt(full)} boxes are full and ${left} eggs are left over.`}\nAward marks for the division, the remainder and a clear statement.` },
            prompt: `How many full boxes of ${divisors[1]} can be packed? How many eggs, if any, are left over?` },
        ] };
    }
    default: throw new Error(`No number builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

export const numbersBuilder: TopicBuilder = {
  guided, extended,
  shortBody: (body) => body.kind === 'math-task' && body.task.skill === 'common-factor' ? { ...body, task: { ...body.task, unit: 'number' } } : body,
};
