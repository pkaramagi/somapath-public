import { greatestCommonFactor, numberWords, type MathTask } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

const fmt = (value: number) => value.toLocaleString('en-UG');
const task = (value: MathTask): QuestionBody => ({ kind: 'math-task', task: value });
/** A round limit clearly above or below `value` (by a tenth of it, and at least 2), so a decision never rests on rounding. */
function clearTarget(value: number, above: boolean, step = 1): number {
  const gap = Math.max(2, Math.ceil(Math.abs(value) / 10));
  const below = Math.floor((value - gap) / step) * step;
  return above || below < Math.max(step, 2) ? Math.ceil((value + gap) / step) * step : below;
}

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
const NUMBER_KINDS = 'An even number is a whole number that leaves a remainder of 0 when divided by 2. An odd number is a whole number that leaves a remainder of 1 when divided by 2. A prime number is a whole number greater than 1 whose only factors are 1 and itself. A composite number has more than two factors.';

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
  (person, place, value) => `${person.name}, who lives in ${place}, visits Kampala and takes the lift in a tall building. Ground level is floor 0, and the lift stops at floor ${value}.`,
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
      return { body: task({ skill: 'prime-factors', value }), story: `${pickFrame(build, 'prime-factors', EQUAL_GROUPS)(person, place, value)} Writing ${value} as prime numbers multiplied together shows every way to make equal groups. A prime number is a whole number greater than 1 whose only factors are 1 and itself. Write ${value} as a product of prime factors. You may use a factor tree or repeated division.` };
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
      const total = road + clinic;
      const budget = clearTarget(total, build.rng.chance(0.5), build.level === 2 ? 1_000_000_000 : 1_000_000);
      return { title: `A district budget in ${place}`, facts: [road, budget],
        situation: `The district council in ${place} plans two projects. ${person.name}, the planning officer, prepares a report for the council meeting. The new road will cost ${fmt(road)} shillings. A donor letter says the health centre will cost ${numberWords(clinic)} shillings. The council has ${fmt(budget)} shillings for projects this year. The council wants to know whether it can pay for both projects this year.`,
        parts: [
          { body: task({ skill: 'number-words', value: road, direction: 'to-words', unit: 'shillings' }), prompt: 'Write the cost of the road in words.' },
          { body: task({ skill: 'number-words', value: clinic, direction: 'to-digits', unit: 'shillings' }), prompt: 'Write the cost of the health centre in figures.' },
          { body: { kind: 'open', assessmentGuide: `Road: ${fmt(road)} shillings. Health centre: ${fmt(clinic)} shillings.\nTotal = ${fmt(road)} + ${fmt(clinic)} = ${fmt(total)} shillings.\n${total <= budget ? `${fmt(total)} ≤ ${fmt(budget)}, so the council can pay for both projects, with ${fmt(budget - total)} shillings left.` : `${fmt(total)} > ${fmt(budget)}, so the council cannot pay for both projects this year. It is ${fmt(total - budget)} shillings short.`}\nAward scores for lining up the place values, the total with units, the comparison and the advice.` },
            prompt: `Advise the council whether it can pay for both projects this year. Support your advice with calculations.` },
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
        const highest = Math.max(a, b, c);
        const limit = highest + (build.rng.chance(0.5) ? 1 : -1) * build.rng.int(2, 3);
        const warmer = readings.filter((value) => value > limit);
        return { title: `Temperature readings in ${place}`, facts: [...readings, limit],
          situation: `${person.name} records the temperature in a cold store in ${place} three times in one day. ${NUMBER_GROUPS} The readings are ${signed(a)}°C in the morning, ${signed(b)}°C at midday and ${signed(c)}°C in the evening. The store must stay at ${signed(limit)}°C or colder. If any reading is warmer than that, a technician must be called. ${person.name} must decide whether to call the technician.`,
          parts: [
            { body: task({ skill: 'number-property', value: a, property: 'natural' }), prompt: 'Is the morning reading a natural number? Give a reason.' },
            { body: task({ skill: 'number-property', value: b, property: 'whole' }), prompt: 'Is the midday reading a whole number? Give a reason.' },
            { body: task({ skill: 'number-property', value: c, property: 'integer' }), prompt: 'Is the evening reading an integer? Give a reason.' },
            { body: { kind: 'open', assessmentGuide: `Readings: ${integers}.\nIn order from lowest to highest: ${[...readings].sort((x, y) => x - y).map(signed).join(', ')}.\nNegative numbers are below zero, so the most negative reading is the lowest.\nThe warmest reading is ${signed(highest)}°C and the limit is ${signed(limit)}°C.\n${warmer.length ? `${warmer.map(signed).join(' and ')} ${warmer.length === 1 ? 'is' : 'are'} warmer than ${signed(limit)}, so ${person.name} should call the technician.` : `${signed(highest)} < ${signed(limit)}, so every reading is cold enough. There is no need to call the technician.`}\nAward scores for the correct order, comparing the warmest reading with the limit on a number line, and the decision.` },
              prompt: `Write the three readings in order, from the lowest to the highest. Should ${person.name} call the technician? Justify your answer.` },
          ] };
      }
      const runners = [person, build.cast.person(), build.cast.person()];
      const primes = [a, b, c].filter((value) => value > 1 && Array.from({ length: value - 2 }, (_, index) => index + 2).every((divisor) => value % divisor !== 0));
      return { title: `Sports day numbers in ${place}`, facts: [a, b, c],
        situation: `At a school sports day in ${place}, each runner wears a number. ${runners[0]?.name} wears ${a}, ${runners[1]?.name} wears ${b} and ${runners[2]?.name} wears ${c}. ${NUMBER_KINDS} A small prize is given to every runner whose number is prime. The sports teacher must decide which of these three runners receive a prize.`,
        parts: [
          { body: task({ skill: 'number-property', value: a, property: 'prime' }), prompt: `Is ${runners[0]?.name}'s number prime? Give a reason.` },
          { body: task({ skill: 'number-property', value: b, property: 'even' }), prompt: `Is ${runners[1]?.name}'s number even? Give a reason.` },
          { body: task({ skill: 'number-property', value: c, property: 'composite' }), prompt: `Is ${runners[2]?.name}'s number composite? Give a reason.` },
          { body: { kind: 'open', assessmentGuide: `Prime numbers among ${a}, ${b} and ${c}: ${primes.length ? primes.join(', ') : 'none'}.\nCheck each number for factors other than 1 and itself.\n${primes.length ? `Prize winners: ${runners.filter((_, index) => primes.includes([a, b, c][index] ?? 0)).map((runner) => runner.name).join(', ')}.` : 'No runner wins a prize.'}\nAward scores for testing each number for factors and for naming the correct runners.` },
            prompt: 'Which runners should receive a prize? Justify your answer.' },
        ] };
    }
    case 'prime-factors': case 'common-factor': {
      const [a, b] = build.definition.skill === 'common-factor' ? intervalPair(build) : factorPair(build);
      const hcf = greatestCommonFactor(a, b); const lcm = a * b / hcf;
      const rows = a / hcf + b / hcf;
      const space = clearTarget(rows, build.rng.chance(0.5));
      if (build.definition.skill === 'prime-factors') return { title: `A tree nursery in ${place}`, facts: [a, b, space],
        situation: `${person.name} runs a tree nursery in ${place}. ${he} has ${a} mango seedlings and ${b} orange seedlings. ${he} wants to plant them in rows. Each row must have the same number of seedlings, and each row has only one type of tree. ${he} wants as few rows as possible. The nursery bed has space for ${space} rows. ${person.name} must decide whether to prepare a second bed.`,
        parts: [
          { body: task({ skill: 'prime-factors', value: a }), prompt: 'Write the number of mango seedlings as a product of prime factors.' },
          { body: task({ skill: 'prime-factors', value: b }), prompt: 'Write the number of orange seedlings as a product of prime factors.' },
          { body: { kind: 'open', assessmentGuide: `The common prime factors give the HCF: ${hcf}.\nThe greatest number of seedlings in each row is ${hcf}.\nMango rows: ${a} ÷ ${hcf} = ${a / hcf}. Orange rows: ${b} ÷ ${hcf} = ${b / hcf}. Total rows: ${rows}.\nAward scores for using the common factors from parts (a) and (b), the HCF and the number of rows.` },
            prompt: 'Using your answers, find the greatest number of seedlings that can be planted in each row. How many rows will there be altogether?' },
          { body: { kind: 'open', assessmentGuide: `Rows needed (part (c)): ${rows}. Space in the bed: ${space} rows.\n${rows <= space ? `${rows} ≤ ${space}, so one bed is enough, with space for ${space - rows} more ${space - rows === 1 ? 'row' : 'rows'}. No second bed is needed.` : `${rows} > ${space}, so the bed is ${rows - space} ${rows - space === 1 ? 'row' : 'rows'} short. ${person.name} should prepare a second bed.`}\nAward scores for using the answer to part (c), the comparison with ${space} and the advice.` },
            prompt: `Advise ${person.name} whether to prepare a second nursery bed. Support your advice with calculations.` },
        ] };
      const startHour = build.rng.int(7, 9);
      const meetMinutes = startHour * 60 + lcm;
      const clockOf = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
      const clock = clockOf(meetMinutes);
      const earlier = Math.floor((meetMinutes - 30) / 60) * 60; const later = Math.ceil((meetMinutes + 30) / 60) * 60;
      const deadline = earlier > startHour * 60 && build.rng.chance(0.5) ? earlier : later;
      return { title: `School bells in ${place}`, facts: [a, b, deadline / 60],
        situation: `A secondary school in ${place} has two bells. The bell for the science block rings every ${a} minutes. The bell for the library rings every ${b} minutes. On Monday both bells ring together at ${startHour}:00 a.m. The head teacher, ${person.name}, wants to share ${a} red pens and ${b} blue pens equally among some teachers, with no pens left over. ${capitalise(person.he)} also plans a short staff meeting to start when the two bells next ring together. The meeting must start before ${clockOf(deadline)}, and ${person.name} must decide whether this plan works.`,
        parts: [
          { body: task({ skill: 'common-factor', values: [a, b], operation: 'lcm', unit: 'minutes' }), prompt: 'After how many minutes will the two bells next ring together?' },
          { body: task({ skill: 'common-factor', values: [a, b], operation: 'hcf', unit: 'number' }), prompt: 'What is the greatest number of teachers who can share the pens in this way?' },
          { body: { kind: 'open', assessmentGuide: `The bells ring together again after ${lcm} minutes (the LCM).\n${startHour}:00 a.m. + ${lcm} minutes = ${clock} in 24-hour time.\n${meetMinutes < deadline ? `${clock} is before ${clockOf(deadline)}, so the meeting can start when the bells ring together, ${deadline - meetMinutes} minutes before the deadline.` : `${clock} is after ${clockOf(deadline)}, so the meeting would start ${meetMinutes - deadline} minutes too late. ${person.name} should choose another time.`}\nAward scores for the LCM, the change to hours and minutes, the clock time and the advice.` },
            prompt: `Advise ${person.name} whether the staff meeting can start when the bells next ring together. Support your advice with calculations.` },
        ] };
    }
    case 'divisibility': {
      const divisors = build.rng.pick([[3, 9], [2, 4], [5, 10], [3, 6]] as const);
      const value = divisors[1] * build.rng.int([12, 40, 150][build.level] ?? 40, [60, 200, 900][build.level] ?? 200) + build.rng.pick([0, divisors[0]]);
      const full = Math.floor(value / divisors[1]); const left = value % divisors[1];
      const order = clearTarget(full, build.rng.chance(0.5), 5);
      return { title: `Packing eggs in ${place}`, facts: [value, divisors[0], divisors[1], order],
        situation: `${person.name} collects ${fmt(value)} eggs at a poultry farm in ${place}. The eggs can be packed in small trays that hold ${divisors[0]} eggs, or in boxes that hold ${divisors[1]} eggs. ${he} does not want any eggs left over. A supermarket has ordered ${fmt(order)} full boxes for tomorrow. ${person.name} must decide whether to accept the whole order.`,
        parts: [
          { body: task({ skill: 'divisibility', value, divisor: divisors[0] }), prompt: `Without dividing, state whether all the eggs can be packed in trays of ${divisors[0]}. Give a reason.` },
          { body: task({ skill: 'divisibility', value, divisor: divisors[1] }), prompt: `Without dividing, state whether all the eggs can be packed in boxes of ${divisors[1]}. Give a reason.` },
          { body: { kind: 'open', assessmentGuide: `${fmt(value)} ÷ ${divisors[1]} = ${fmt(full)} remainder ${left}.\n${left === 0 ? `All the eggs fill ${fmt(full)} boxes exactly.` : `${fmt(full)} boxes are full and ${left} eggs are left over.`}\nAward scores for the division, the remainder and a clear statement.` },
            prompt: `How many full boxes of ${divisors[1]} can be packed? How many eggs, if any, are left over?` },
          { body: { kind: 'open', assessmentGuide: `Full boxes (part (c)): ${fmt(full)}. Order: ${fmt(order)} boxes.\n${full >= order ? `${fmt(full)} ≥ ${fmt(order)}, so ${person.name} can accept the whole order, with ${fmt(full - order)} full boxes to spare.` : `${fmt(full)} < ${fmt(order)}, so ${person.name} is ${fmt(order - full)} boxes short and should not accept the whole order.`}\nAward scores for using the answer to part (c), the comparison with the order and the advice.` },
            prompt: `Should ${person.name} accept the whole order from the supermarket? Give a reason based on your calculations.` },
        ] };
    }
    default: throw new Error(`No number builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

const signed = (value: number) => value < 0 ? `−${-value}` : String(value);

/** A second extended scenario per skill, so a workbook with two extended items never repeats a setting. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const he = capitalise(person.he);
  switch (build.definition.skill) {
    case 'number-words': {
      const savings = bigNumber(build); let loans = bigNumber(build);
      for (let attempt = 0; attempt < 30 && Math.abs(loans - savings) < Math.max(loans, savings) / 10; attempt++) loans = bigNumber(build);
      if (Math.abs(loans - savings) < Math.max(loans, savings) / 10) loans = savings + Math.ceil(savings / 5 / 1000) * 1000;
      const difference = Math.abs(savings - loans);
      return { title: `A SACCO annual meeting in ${place}`, facts: [savings],
        situation: `${person.name} is the secretary of a savings and credit cooperative (SACCO) in ${place}. At the annual general meeting, members read a printed summary of the year. It shows that members saved ${fmt(savings)} shillings. The chairperson reads out loud that the SACCO lent ${numberWords(loans)} shillings to members for small businesses. The SACCO rules say that the money lent in a year must not be more than the money saved. The members want to know whether the SACCO kept this rule.`,
        parts: [
          { body: task({ skill: 'number-words', value: loans, direction: 'to-digits', unit: 'shillings' }), prompt: 'Write the amount lent to members in figures.' },
          { body: task({ skill: 'number-words', value: savings, direction: 'to-words', unit: 'shillings' }), prompt: 'Write the amount saved by members in words for the notice board.' },
          { body: { kind: 'open', assessmentGuide: `Savings: ${fmt(savings)} shillings. Loans: ${fmt(loans)} shillings.\nCompare the place values from the left: ${loans <= savings ? `${fmt(loans)} < ${fmt(savings)}` : `${fmt(loans)} > ${fmt(savings)}`}.\nDifference = ${fmt(Math.max(savings, loans))} − ${fmt(Math.min(savings, loans))} = ${fmt(difference)} shillings.\n${loans <= savings ? `The SACCO kept its rule: it lent ${fmt(difference)} shillings less than members saved.` : `The SACCO broke its rule: it lent ${fmt(difference)} shillings more than members saved.`}\nAward scores for the comparison, the difference with units and the advice.` },
            prompt: 'Advise the members whether the SACCO kept its lending rule this year. Support your advice with calculations.' },
        ] };
    }
    case 'number-property': {
      const sets = build.objectiveId.endsWith('INT-B');
      const values = new Set<number>();
      while (values.size < 3) values.add(propertyValue(build, sets));
      const [a, b, c] = [...values] as [number, number, number];
      if (sets) {
        const teams = ['Red', 'Blue', 'Green'] as const;
        const [winner, other] = a > b ? [teams[0], teams[1]] : [teams[1], teams[0]];
        return { title: `A schools football league in ${place}`, facts: [a, b, c],
          situation: `${person.name} is the games teacher who keeps the table for an inter-house football league at a school in ${place}. The goal difference of a team is the goals it scored minus the goals scored against it. ${NUMBER_GROUPS} After the last match, ${teams[0]} House has a goal difference of ${signed(a)}, ${teams[1]} House has ${signed(b)} and ${teams[2]} House has ${signed(c)}. ${teams[0]} House and ${teams[1]} House finish with the same number of points, so the cup goes to the one with the higher goal difference. ${person.name} must decide which house receives the cup.`,
          parts: [
            { body: task({ skill: 'number-property', value: a, property: 'whole' }), prompt: `Is the goal difference of ${teams[0]} House a whole number? Give a reason.` },
            { body: task({ skill: 'number-property', value: b, property: 'integer' }), prompt: `Is the goal difference of ${teams[1]} House an integer? Give a reason.` },
            { body: task({ skill: 'number-property', value: c, property: 'natural' }), prompt: `Is the goal difference of ${teams[2]} House a natural number? Give a reason.` },
            { body: { kind: 'open', assessmentGuide: `${teams[0]} House: ${signed(a)}. ${teams[1]} House: ${signed(b)}.\nOn a number line, ${signed(Math.max(a, b))} is to the right of ${signed(Math.min(a, b))}, so ${signed(Math.max(a, b))} is higher.\nGap = ${signed(Math.max(a, b))} − (${signed(Math.min(a, b))}) = ${Math.abs(a - b)} ${Math.abs(a - b) === 1 ? 'goal' : 'goals'}.\n${winner} House should receive the cup, ${Math.abs(a - b)} ${Math.abs(a - b) === 1 ? 'goal' : 'goals'} ahead of ${other} House.\nAward scores for comparing the signed numbers on a number line, the gap and the decision.` },
              prompt: `Which house should receive the cup, and by how many goals is its goal difference higher? Justify your answer using a number line.` },
          ] };
      }
      const patients = [person, build.cast.person(), build.cast.person()];
      const tickets = [a, b, c].map((value, index) => ({ value, name: patients[index]?.name ?? '' }));
      const list = (group: { value: number; name: string }[]) => group.length ? group.map(({ value, name }) => `${name} (${value})`).join(', ') : 'nobody';
      return { title: `Queue tickets at a health centre in ${place}`, facts: [a, b, c],
        situation: `On a busy clinic day at a health centre in ${place}, every patient takes a queue ticket. ${patients[0]?.name} gets ticket ${a}, ${patients[1]?.name} gets ticket ${b} and ${patients[2]?.name} gets ticket ${c}. ${NUMBER_KINDS} The nurse in charge sends patients with odd ticket numbers to the left room and patients with even ticket numbers to the right room, so that both rooms stay busy. The nurse must decide where each of these three patients goes.`,
        parts: [
          { body: task({ skill: 'number-property', value: a, property: 'odd' }), prompt: `Is ${patients[0]?.name}'s ticket number odd? Give a reason.` },
          { body: task({ skill: 'number-property', value: b, property: 'composite' }), prompt: `Is ${patients[1]?.name}'s ticket number composite? Give a reason.` },
          { body: task({ skill: 'number-property', value: c, property: 'prime' }), prompt: `Is ${patients[2]?.name}'s ticket number prime? Give a reason.` },
          { body: { kind: 'open', assessmentGuide: `Even numbers leave a remainder of 0 when divided by 2; odd numbers leave a remainder of 1.\nLeft room (odd tickets): ${list(tickets.filter(({ value }) => value % 2 === 1))}.\nRight room (even tickets): ${list(tickets.filter(({ value }) => value % 2 === 0))}.\nAward scores for testing each ticket number for division by 2 and for naming the correct room for each patient.` },
            prompt: 'Which room should each patient go to? Justify your answer.' },
        ] };
    }
    case 'prime-factors': {
      const [a, b] = factorPair(build);
      const hcf = greatestCommonFactor(a, b);
      const workers = clearTarget(hcf, build.rng.chance(0.5));
      return { title: `Medicine boxes at a health centre in ${place}`, facts: [a, b, workers],
        situation: `${person.name} is the store keeper at a health centre in ${place}. ${he} has ${a} bottles of cough syrup and ${b} packets of oral rehydration salts. ${he} wants to pack all of them into identical boxes for village health workers. Every box must hold the same mix of items, and nothing may be left in the store. There are ${workers} village health workers, and each one should get a box. ${person.name} must decide whether to ask the district for more medicine.`,
        parts: [
          { body: task({ skill: 'prime-factors', value: a }), prompt: 'Write the number of bottles of cough syrup as a product of prime factors.' },
          { body: task({ skill: 'prime-factors', value: b }), prompt: 'Write the number of packets of oral rehydration salts as a product of prime factors.' },
          { body: { kind: 'open', assessmentGuide: `Multiply the prime factors that are common to both answers: HCF = ${hcf}.\nThe greatest number of identical boxes is ${hcf}.\nEach box holds ${a} ÷ ${hcf} = ${a / hcf} bottles of cough syrup and ${b} ÷ ${hcf} = ${b / hcf} packets of oral rehydration salts.\nAward scores for using the common prime factors from parts (a) and (b), the number of boxes and the contents of one box.` },
            prompt: 'Using your answers, find the greatest number of identical boxes that can be packed. What will each box contain?' },
          { body: { kind: 'open', assessmentGuide: `Boxes (part (c)): ${hcf}. Health workers: ${workers}.\n${hcf >= workers ? `${hcf} ≥ ${workers}, so every health worker can get a box. There is no need to ask for more medicine.` : `${hcf} < ${workers}, so ${workers - hcf} health ${workers - hcf === 1 ? 'worker gets' : 'workers get'} no box. ${person.name} should ask the district for more medicine.`}\nAward scores for using the answer to part (c), the comparison with ${workers} and the advice.` },
            prompt: `Should ${person.name} ask the district for more medicine? Give a reason based on your calculations.` },
        ] };
    }
    case 'common-factor': {
      const [a, b] = intervalPair(build);
      const hcf = greatestCommonFactor(a, b); const lcm = a * b / hcf;
      const times = Math.floor(360 / lcm); const spare = 360 % lcm;
      const gap = clearTarget(hcf, build.rng.chance(0.5));
      return { title: `Adverts on a radio station in ${place}`, facts: [a, b, 2, 8, gap],
        situation: `${person.name} plans the afternoon programme at a community radio station in ${place}. An advert for a farmers' SACCO plays every ${a} minutes. A health message about malaria plays every ${b} minutes. Both play together at 2:00 p.m., and the programme ends at 8:00 p.m. ${he} also has ${a} minutes of recorded music and ${b} minutes of recorded interviews to cut into short clips, all of the same length, with no time left over. Each gap between the news and the adverts is ${gap} minutes long, and ${person.name} must decide whether the longest clips will fit in a gap.`,
        parts: [
          { body: task({ skill: 'common-factor', values: [a, b], operation: 'lcm', unit: 'minutes' }), prompt: 'After how many minutes will the advert and the health message next play together?' },
          { body: { kind: 'open', assessmentGuide: `They play together every ${lcm} minutes (the LCM of ${a} and ${b}).\nFrom 2:00 p.m. to 8:00 p.m. is 6 hours = 6 × 60 = 360 minutes.\n360 ÷ ${lcm} = ${times}${spare ? ` remainder ${spare}` : ''}.\nAfter 2:00 p.m., they play together ${times} more time${times === 1 ? '' : 's'} before the programme ends.\nAward scores for the LCM, changing hours to minutes and the correct count.` },
            prompt: 'After 2:00 p.m., how many more times will the two play together before the programme ends? Show your working.' },
          { body: task({ skill: 'common-factor', values: [a, b], operation: 'hcf', unit: 'minutes' }), prompt: 'What is the longest possible length of each clip?' },
          { body: { kind: 'open', assessmentGuide: `Longest clip (part (c)): ${hcf} minutes. Each gap: ${gap} minutes.\n${hcf <= gap ? `${hcf} ≤ ${gap}, so each clip fits in a gap, with ${gap - hcf} ${gap - hcf === 1 ? 'minute' : 'minutes'} to spare.` : `${hcf} > ${gap}, so the longest clips are ${hcf - gap} minutes too long. ${person.name} should cut shorter clips, using a smaller common factor of ${a} and ${b}.`}\nAward scores for using the answer to part (c), the comparison with ${gap} and the advice.` },
            prompt: `Advise ${person.name} whether the longest possible clips will fit in the gaps. Support your advice with calculations.` },
        ] };
    }
    case 'divisibility': {
      const divisors = build.rng.pick([[3, 9], [2, 4], [5, 10], [3, 6]] as const);
      const value = divisors[1] * build.rng.int([12, 40, 150][build.level] ?? 40, [60, 200, 900][build.level] ?? 200) + build.rng.pick([0, divisors[0]]);
      const full = Math.floor(value / divisors[1]); const left = value % divisors[1];
      const more = left === 0 ? 0 : divisors[1] - left;
      const teams = Math.ceil(value / divisors[1]);
      const sets = clearTarget(teams, build.rng.chance(0.5), 5);
      return { title: `A youth sports day in ${place}`, facts: [value, divisors[0], divisors[1], sets],
        situation: `${person.name} is organising a sports day for youth groups in ${place}. ${fmt(value)} young people have registered. For the relay race, they must stand in teams of exactly ${divisors[0]}. For the tug of war, they must stand in teams of exactly ${divisors[1]}. Every person must be in a full team for each game. Each tug-of-war team needs one set of coloured bibs, and ${person.name} has ${fmt(sets)} sets. ${capitalise(person.he)} must decide whether to borrow more bibs.`,
        parts: [
          { body: task({ skill: 'divisibility', value, divisor: divisors[1] }), prompt: `Without dividing, state whether everyone can be put in tug-of-war teams of ${divisors[1]}. Give a reason.` },
          { body: task({ skill: 'divisibility', value, divisor: divisors[0] }), prompt: `Without dividing, state whether everyone can be put in relay teams of ${divisors[0]}. Give a reason.` },
          { body: { kind: 'open', assessmentGuide: `${fmt(value)} ÷ ${divisors[1]} = ${fmt(full)} remainder ${left}.\n${left === 0 ? `Everyone fits into ${fmt(full)} full tug-of-war teams, so no more people are needed.` : `${fmt(full)} teams are full and ${left} ${left === 1 ? 'person is' : 'people are'} left over. ${divisors[1]} − ${left} = ${more} more ${more === 1 ? 'person is' : 'people are'} needed to make one more full team.`}\nAward scores for the division, the remainder and the number of extra people needed.` },
            prompt: `How many more people, if any, must register so that everyone is in a full tug-of-war team of ${divisors[1]}? Show your working.` },
          { body: { kind: 'open', assessmentGuide: `When every team is full there are ${fmt(teams)} tug-of-war teams (${fmt(full)}${more ? ' + 1' : ''}). Sets of bibs: ${fmt(sets)}.\n${teams <= sets ? `${fmt(teams)} ≤ ${fmt(sets)}, so there are enough bibs, with ${fmt(sets - teams)} sets to spare. No more bibs are needed.` : `${fmt(teams)} > ${fmt(sets)}, so ${fmt(teams - sets)} more sets of bibs must be borrowed.`}\nAward scores for the number of teams, the comparison with ${fmt(sets)} and the advice.` },
            prompt: `Advise ${person.name} whether to borrow more bibs for the tug of war. Support your advice with calculations.` },
        ] };
    }
    default: throw new Error(`No number builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

export const numbersBuilder: TopicBuilder = {
  guided, extended, extendedAlt,
  shortBody: (body) => body.kind === 'math-task' && body.task.skill === 'common-factor' ? { ...body, task: { ...body.task, unit: 'number' } } : body,
};
