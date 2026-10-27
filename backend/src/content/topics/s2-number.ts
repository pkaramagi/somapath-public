import { ordinaryNumber, type MathTask } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, open, task } from '../s2-kit.ts';
import type { Build, ExtendedItem, GuidedItem, TopicBuilder } from '../types.ts';

type Rounding = Extract<MathTask, { skill: 'rounding' }>;
type Standard = Extract<MathTask, { skill: 'standard-form' }>;
type Indices = Extract<MathTask, { skill: 'index-laws' }>;
type Surd = Extract<MathTask, { skill: 'surd' }>;

/** A decimal string with `whole` digits before the point and `places` after, never ending in 0. */
function randomDecimal(build: Build, whole: [number, number], places: number): string {
  const integer = build.rng.int(...whole);
  const fraction = Array.from({ length: places }, (_, index) => build.rng.int(index === places - 1 ? 1 : 0, 9)).join('');
  return places ? `${integer}.${fraction}` : String(integer);
}
const sf = (n: number) => `${n} significant figure${n === 1 ? '' : 's'}`;

/* ---------- significant figures ---------- */

const MEASURES: readonly { make: (build: Build) => string; story: (p: Character, place: string, value: string, places: number) => string }[] = [
  { make: (build) => String(build.rng.int(120_000, 980_000)), story: (p, place, v, n) => `The population of a sub-county near ${place} is ${fmt(Number(v))} people. ${p.name}, a journalist at a radio station, wants to give a rounded figure that is easy to remember. Write the population correct to ${sf(n)}.` },
  { make: (build) => randomDecimal(build, [20, 95], 2), story: (p, place, v, n) => `${p.name} weighs a sack of coffee at a cooperative store in ${place}. The scale shows ${v} kg. Write this mass correct to ${sf(n)}.` },
  { make: (build) => randomDecimal(build, [10, 14], 3), story: (p, place, v, n) => `At an athletics competition in ${place}, ${p.name} runs 100 m in ${v} seconds on an electronic timer. Write the time correct to ${sf(n)}.` },
  { make: (build) => `0.0${randomDecimal(build, [1, 9], 3).replace('.', '')}`, story: (p, place, v, n) => `${p.name} measures the thickness of a sheet of paper in a science lesson in ${place}. One sheet is ${v} mm thick. Write this correct to ${sf(n)}.` },
  { make: (build) => randomDecimal(build, [1200, 9800], 1), story: (p, place, v, n) => `A surveyor in ${place}, ${p.name}, finds that a plot has an area of ${fmt(Number(v.split('.')[0]))}.${v.split('.')[1]} square metres. Write the area correct to ${sf(n)}.` },
  { make: (build) => String(build.rng.int(1200, 9800)), story: (p, place, v, n) => `A weather station near ${place} recorded ${fmt(Number(v))} mm of rain in one year. ${p.name} writes the total in a report, correct to ${sf(n)}.` },
  { make: (build) => randomDecimal(build, [2, 9], 4), story: (p, place, v, n) => `${p.name} uses a calculator in a mathematics lesson in ${place}. The display shows ${v}. Write this number correct to ${sf(n)}.` },
];
function roundingTask(build: Build, make: (build: Build) => string): Rounding {
  return checked(() => ({ skill: 'rounding', value: make(build), places: build.rng.int(build.level === 0 ? 1 : 2, build.level === 2 ? 4 : 3), mode: 'significant-figures' }));
}

/* ---------- standard form ---------- */

const LARGE: readonly { exponent: [number, number]; story: (p: Character, place: string, number: string) => string }[] = [
  { exponent: [8, 8], story: (p, _place, n) => `${p.name} reads in a science book that the distance from the Earth to the Sun is about ${n} km. Write this distance in standard form.` },
  { exponent: [9, 9], story: (p, place, n) => `The budget of a district near ${place} is ${n} shillings. ${p.name}, a finance officer, must write it in standard form for a report.` },
  { exponent: [7, 7], story: (p, _place, n) => `${p.name} learns that the population of Uganda was about ${n} in a census. Express this population in standard form.` },
  { exponent: [5, 6], story: (p, place, n) => `A sugar factory near ${place} produced ${n} kilograms of sugar in a month. ${p.name} records it in standard form.` },
  { exponent: [4, 5], story: (p, place, n) => `${p.name} counts the visitors to a national park near ${place} in one year: ${n} people. Write the number of visitors in standard form.` },
  { exponent: [6, 7], story: (p, place, n) => `A mobile money agent in ${place}, ${p.name}, handled ${n} shillings in one month. Write the amount in standard form.` },
];
const SMALL: readonly { exponent: [number, number]; story: (p: Character, place: string, number: string) => string }[] = [
  { exponent: [-4, -3], story: (p, place, n) => `${p.name} measures the thickness of a leaf in a biology lesson in ${place}: ${n} m. Write this thickness in standard form.` },
  { exponent: [-6, -5], story: (p, _place, n) => `A science book tells ${p.name} that a bacterium is ${n} m long. Express this length in standard form.` },
  { exponent: [-3, -2], story: (p, place, n) => `A pharmacist in ${place}, ${p.name}, weighs a tablet. It has ${n} kg of medicine in it. Write this mass in standard form.` },
  { exponent: [-4, -2], story: (p, place, n) => `${p.name} measures the width of a hair in a science club in ${place}: ${n} m. Write this width in standard form.` },
  { exponent: [-5, -3], story: (p, place, n) => `A grain of sand from Lake Victoria near ${place} has a mass of ${n} g. ${p.name} writes the mass in standard form.` },
];
const FROM_STANDARD: readonly ((p: Character, place: string, form: string) => string)[] = [
  (p, place, form) => `A report for a town council in ${place} gives the number of trees planted as ${form}. ${p.name} wants to read it as an ordinary number. Write ${form} as an ordinary number.`,
  (p, _place, form) => `${p.name}'s calculator shows an answer of ${form}. Write the number in full, as an ordinary number.`,
  (p, place, form) => `A newspaper in ${place} says a road project cost ${form} shillings. ${p.name} wants to write the cost in figures. Write ${form} as an ordinary number.`,
  (p, place, form) => `In a science lesson in ${place}, ${p.name} learns that a dust particle is ${form} m wide. Write this width as an ordinary decimal number.`,
  (p, _place, form) => `${p.name} reads that a water tank holds ${form} litres. Write this capacity as an ordinary number.`,
];
function mantissa(build: Build): string {
  const places = build.rng.int(1, build.level === 0 ? 1 : 3);
  const digits = Array.from({ length: places }, (_, index) => build.rng.int(index === places - 1 ? 1 : 0, 9)).join('');
  return `${build.rng.int(1, 9)}.${digits}`;
}
function formText(value: Standard): string { return `${value.mantissa} × 10^${value.exponent < 0 ? `−${-value.exponent}` : value.exponent}`; }

/* ---------- laws of indices ---------- */

const LETTERS = ['x', 'y', 'm', 'n'] as const;
const INDEX_STORIES = {
  multiply: [
    (p: Character, place: string, q: string) => `${p.name} draws a rectangle in a mathematics lesson in ${place}. Its sides are written in index form, and its area is ${q}. When powers of the same letter are multiplied, the indices are added. Simplify ${q}.`,
    (p: Character, place: string, q: string) => `A mathematics club in ${place} plays an index game. ${p.name} turns over two cards and must multiply them: ${q}. Simplify the product.`,
    (p: Character, place: string, q: string) => `${p.name} is marking a classmate's homework in ${place}. One question is ${q}. Simplify it, adding the indices of the same letter.`,
  ],
  divide: [
    (p: Character, place: string, q: string) => `A rectangle drawn by ${p.name} in a lesson in ${place} has area and width written in index form. Its length is ${q}. When powers of the same letter are divided, the indices are subtracted. Simplify ${q}.`,
    (p: Character, place: string, q: string) => `In a quiz at a school in ${place}, ${p.name} must simplify ${q} as quickly as possible. Simplify the expression.`,
    (p: Character, place: string, q: string) => `${p.name} checks a step in a long calculation at a revision session in ${place}: ${q}. Simplify it.`,
  ],
  power: [
    (p: Character, place: string, q: string) => `${p.name} draws a square in a mathematics lesson in ${place}. The side is the term in the bracket, so the area is ${q}. For a power of a power, the indices are multiplied. Simplify ${q}.`,
    (p: Character, place: string, q: string) => `A cube-shaped box made by ${p.name} at a technical school in ${place} gives the expression ${q}. Simplify it, raising every factor in the bracket to the power.`,
    (p: Character, place: string, q: string) => `${p.name}, a learner in ${place}, is asked by the teacher to simplify ${q}. Simplify the expression.`,
  ],
} as const;
function indexTask(build: Build, operation: Indices['operation']): Indices {
  const letter = build.rng.pick(LETTERS);
  return checked(() => {
    if (operation === 'power') return { skill: 'index-laws', letter, operation, first: { coefficient: build.rng.int(1, 3), power: build.rng.int(2, 5) }, second: { coefficient: 1, power: build.rng.int(2, 3) } };
    const second = { coefficient: build.rng.int(1, 6), power: build.rng.int(1, 5) };
    if (operation === 'divide') return { skill: 'index-laws', letter, operation, first: { coefficient: second.coefficient * build.rng.int(1, 6), power: second.power + build.rng.int(1, 6) }, second };
    return { skill: 'index-laws', letter, operation, first: { coefficient: build.rng.int(1, 8), power: build.rng.int(1, 7) }, second };
  });
}
function indexQuestion(value: Indices): string {
  const term = (coefficient: number, power: number) => `${coefficient === 1 ? '' : coefficient}${value.letter}${power === 1 ? '' : `^${power}`}`;
  if (value.operation === 'power') return `(${term(value.first.coefficient, value.first.power)})^${value.second.power}`;
  return `${term(value.first.coefficient, value.first.power)} ${value.operation === 'multiply' ? '×' : '÷'} ${term(value.second.coefficient, value.second.power)}`;
}

/* ---------- surds ---------- */

const SURD_STORIES = {
  simplify: [
    (p: Character, place: string, n: number) => `${p.name} cuts square tiles for a floor in ${place}. Pythagoras’ theorem shows the diagonal of one tile is √${n} cm. Simplify √${n} by taking out the largest square factor.`,
    (p: Character, place: string, n: number) => `On a grid map of ${place}, ${p.name} finds that the straight distance between two points is √${n} km. Write √${n} in its simplest surd form.`,
    (p: Character, place: string, n: number) => `${p.name}, a learner in ${place}, gets √${n} as an answer and the teacher asks for the simplest form. Simplify √${n}.`,
  ],
  add: [
    (p: Character, place: string, a: number, b: number) => `A fence in ${place} has two straight sections of √${a} m and √${b} m. ${p.name} wants the total length as a single surd. Simplify √${a} + √${b}.`,
    (p: Character, place: string, a: number, b: number) => `${p.name} walks along two diagonal paths in a park in ${place}, of √${a} km and √${b} km. Simplify each surd, then add like surds. Find √${a} + √${b}.`,
  ],
  subtract: [
    (p: Character, place: string, a: number, b: number) => `${p.name} cuts a rod of length √${b} m from a metal bar of length √${a} m at a workshop in ${place}. Simplify √${a} − √${b} to find the length left.`,
    (p: Character, place: string, a: number, b: number) => `In a surds game at a school in ${place}, ${p.name} must simplify √${a} − √${b}. Simplify each surd first, then subtract.`,
  ],
  multiply: [
    (p: Character, place: string, a: number, b: number) => `A rectangular sign in ${place} measures √${a} m by √${b} m. ${p.name} needs its area. Use √a × √b = √(ab) and simplify √${a} × √${b}.`,
    (p: Character, place: string, a: number, b: number) => `${p.name}, a carpenter in ${place}, multiplies two lengths: √${a} × √${b}. Simplify the product.`,
  ],
} as const;
const SURD_BASES = [2, 3, 5, 6, 7] as const;
function surdTask(build: Build, operation: Surd['operation']): Surd {
  return checked((): Surd => {
    const base = build.rng.pick(build.level === 0 ? [2, 3] : SURD_BASES);
    const k = () => build.rng.int(2, build.level === 2 ? 7 : 5);
    if (operation === 'simplify') return { skill: 'surd', operation, values: [k() ** 2 * base, 1] };
    // A shared factor m makes the product m²uv, so there is always a square to take out.
    if (operation === 'multiply') { const m = build.rng.pick([2, 3, 5, 6, 7]); const u = build.rng.int(1, 3); return { skill: 'surd', operation, values: [m * u, m * build.rng.int(u + 1, 5)] }; }
    const [first, second] = [build.rng.int(1, 5), k()];
    return { skill: 'surd', operation, values: [first ** 2 * base, second ** 2 * base] };
  });
}

/* ---------- builder ---------- */

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'rounding': {
      const frame = pickFrame(build, 'measure', MEASURES);
      const value = roundingTask(build, frame.make);
      return { body: task(value), story: `${frame.story(person, place, value.value, value.places)} Significant figures start at the first non-zero digit.` };
    }
    case 'standard-form': {
      if (index % 3 === 2) {
        const value = checked((): Standard => ({ skill: 'standard-form', mantissa: mantissa(build), exponent: build.rng.pick([-4, -3, 4, 5, 6, 7]), direction: 'from-standard' }));
        return { body: task(value), story: `${pickFrame(build, 'from-standard', FROM_STANDARD)(person, place, formText(value))} Standard form is A × 10^n, where 1 ≤ A < 10.` };
      }
      const frame = pickFrame(build, index % 3 === 0 ? 'large' : 'small', index % 3 === 0 ? LARGE : SMALL);
      const value = checked((): Standard => ({ skill: 'standard-form', mantissa: mantissa(build), exponent: build.rng.int(...frame.exponent), direction: 'to-standard' }));
      return { body: task(value), story: `${frame.story(person, place, ordinaryNumber(value))} Standard form is A × 10^n, where 1 ≤ A < 10.` };
    }
    case 'index-laws': {
      const operation = (['multiply', 'divide', 'power'] as const)[index % 3] ?? 'multiply';
      const value = indexTask(build, operation);
      return { body: task(value), story: pickFrame(build, `indices-${operation}`, INDEX_STORIES[operation])(person, place, indexQuestion(value)) };
    }
    case 'surd': {
      const operation = (['simplify', 'add', 'multiply', 'subtract'] as const)[index % 4] ?? 'simplify';
      const value = surdTask(build, operation);
      const [a, b] = value.values;
      const story = operation === 'simplify' ? pickFrame(build, 'surd-simplify', SURD_STORIES.simplify)(person, place, a) : pickFrame(build, `surd-${operation}`, SURD_STORIES[operation])(person, place, a, b);
      return { body: task(value), story };
    }
    default: throw new Error(`No Senior 2 number builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'rounding': {
      const people = build.rng.int(120_000, 480_000); const budget = build.rng.int(120_000_000, 980_000_000);
      const first = checked((): Rounding => ({ skill: 'rounding', value: String(people), places: 2, mode: 'significant-figures' }));
      const second = checked((): Rounding => ({ skill: 'rounding', value: String(budget), places: 3, mode: 'significant-figures' }));
      const perPerson = Math.round(budget / people);
      const estimate = Math.round(Number(answerOf(second)) / Number(answerOf(first)));
      const claim = Math.round((estimate * build.rng.pick([0.6, 1.5])) / 100) * 100;
      return { title: `A district report in ${place}`, facts: [people, budget, claim],
        situation: `${person.name}, a planning officer in ${place}, is writing a short report for a community meeting. The district has ${fmt(people)} people and a health budget of ${fmt(budget)} shillings. A speaker at the meeting says the district spends more than ${fmt(claim)} shillings on health for each person. ${person.name} wants to check this claim using rounded figures.`,
        parts: [
          { body: task(first), prompt: 'Write the number of people correct to 2 significant figures.' },
          { body: task(second), prompt: 'Write the health budget correct to 3 significant figures.' },
          { body: open(`Using rounded values: ${answerOf(second)} ÷ ${answerOf(first)} ≈ ${fmt(estimate)} shillings per person. Exact value: about ${fmt(perPerson)} shillings.\n${estimate > claim ? `${fmt(estimate)} > ${fmt(claim)}, so the speaker is right and ${person.name} should agree.` : `${fmt(estimate)} < ${fmt(claim)}, so the speaker is wrong; ${person.name} should say the district spends about ${fmt(estimate)} shillings per person.`}\nAward scores for using the rounded values, a sensible estimate, the comparison with ${fmt(claim)} and a clear conclusion.`),
            prompt: `Use your rounded figures to estimate the health budget for each person. Should ${person.name} agree with the speaker? Justify your answer.` },
        ] };
    }
    case 'standard-form': {
      const large = checked((): Standard => ({ skill: 'standard-form', mantissa: mantissa(build), exponent: build.rng.int(7, 9), direction: 'to-standard' }));
      const small = checked((): Standard => ({ skill: 'standard-form', mantissa: mantissa(build), exponent: build.rng.int(-6, -4), direction: 'to-standard' }));
      const friend = build.cast.person();
      const wrong = `${small.mantissa} × 10^${-small.exponent}`;
      return { title: `Large and small numbers in science, ${place}`, facts: [],
        situation: `The science club at a school in ${place} is making a poster. ${person.name} finds that a nearby lake holds about ${ordinaryNumber(large)} litres of water, and that a germ found in the lake is about ${ordinaryNumber(small)} m long. ${friend.name} has already written the length of the germ on the poster as ${wrong} m. ${person.name} must decide whether to keep it.`,
        parts: [
          { body: task(large), prompt: 'Write the volume of water in standard form.' },
          { body: task(small), prompt: 'Write the length of the germ in standard form.' },
          { body: open(`Length: ${ordinaryNumber(small)} m = ${formText(small)} m. It is less than 1, so the power of ten must be negative.\n${wrong} m is a very large number (${ordinaryNumber({ ...small, exponent: -small.exponent })} m), not a tiny length. ${person.name} should not keep it and should write ${formText(small)} m.\nAward scores for the correct standard form, the reason about the sign of the index and clear advice.`),
            prompt: `Should ${person.name} keep ${friend.name}'s value for the length of the germ? Justify your answer.` },
        ] };
    }
    case 'index-laws': {
      const letter = build.rng.pick(LETTERS);
      const side = { coefficient: build.rng.int(2, 4), power: build.rng.int(2, 4) };
      const width = { coefficient: build.rng.int(2, 5), power: build.rng.int(1, 3) };
      const area: Indices = { skill: 'index-laws', letter, operation: 'multiply', first: side, second: width };
      const areaTerm = answerOf(area); const parsed = /^(\d*)[a-z](?:\^(\d+))?$/.exec(areaTerm);
      const total = { coefficient: Number(parsed?.[1] || 1), power: Number(parsed?.[2] ?? 1) };
      const strip: Indices = { skill: 'index-laws', letter, operation: 'divide', first: total, second: { coefficient: side.coefficient, power: side.power } };
      const square: Indices = { skill: 'index-laws', letter, operation: 'power', first: side, second: { coefficient: 1, power: 2 } };
      const term = (t: { coefficient: number; power: number }) => `${t.coefficient === 1 ? '' : t.coefficient}${letter}${t.power === 1 ? '' : `^${t.power}`}`;
      const helper = build.cast.person();
      const wrong = term({ coefficient: side.coefficient, power: 2 * side.power });
      return { title: `Designing a garden bed in ${place}`, facts: [side.coefficient, side.power, width.coefficient, width.power].filter((value) => value > 1),
        situation: `${person.name} is designing garden beds for a school in ${place}. In the plan, a rectangular bed is ${term(side)} metres long and ${term(width)} metres wide. A square bed has sides of ${term(side)} metres. ${helper.name} has written the area of the square bed on the plan as ${wrong} square metres. ${person.name} wants to know whether the plan is correct before giving it to the builder.`,
        parts: [
          { body: task(area), prompt: 'Find an expression for the area of the rectangular bed.' },
          { body: task(strip), prompt: `The area of the rectangular bed is divided by its length, ${term(side)}. Simplify ${areaTerm.replace(/\^(\d+)/, '^$1')} ÷ ${term(side)}.` },
          { body: task(square), prompt: 'Find an expression for the area of the square bed.' },
          { body: open(`Area of the square bed = (${term(side)})^2 = ${side.coefficient}^2 × ${letter}^(${side.power} × 2) = ${answerOf(square)} square metres.\n${helper.name} wrote ${wrong}: the index is right, but ${side.coefficient} was not squared. ${person.name} should correct the plan to ${answerOf(square)} before giving it to the builder.\nAward scores for the correct area, finding the mistake and clear advice.`),
            prompt: `Should ${person.name} give the plan to the builder without changing it? Justify your answer.` },
        ] };
    }
    case 'surd': {
      const side = build.rng.int(2, 6);
      const diagonal: Surd = { skill: 'surd', operation: 'simplify', values: [2 * side * side, 1] };
      const other = build.rng.int(2, 6) === side ? side + 1 : build.rng.int(2, 6);
      const pair: Surd = checked(() => ({ skill: 'surd', operation: 'add', values: [2 * side * side, 2 * (other === side ? side + 1 : other) ** 2] }));
      const otherSide = Math.sqrt(pair.values[1] / 2);
      const total = (side + otherSide) * 1.414;
      const tape = Math.round(total) + build.rng.pick([-1, 1]) * build.rng.int(2, 3);
      return { title: `A tile mosaic in ${place}`, facts: [side, otherSide, tape],
        situation: `${person.name} is making a mosaic from small square tiles for a hall in ${place}. Small tiles have sides of ${side} cm and large tiles have sides of ${otherSide} cm. By Pythagoras’ theorem, a small tile's diagonal is √${2 * side * side} cm and a large tile's diagonal is √${pair.values[1]} cm. ${person.name} has a piece of gold tape ${tape} cm long and wants to know whether it can cover both diagonals.`,
        parts: [
          { body: task(diagonal), prompt: `Simplify √${2 * side * side}.` },
          { body: task(pair), prompt: `${capitalise(person.he)} places one small tile and one large tile corner to corner. Find the total length of the two diagonals as a single surd.` },
          { body: open(`Total = ${answerOf(pair)} cm. Using √2 ≈ 1.414: ${side + otherSide} × 1.414 ≈ ${total.toFixed(2)} cm.\nAward scores for the substitution and a sensible rounded answer.`), prompt: 'Taking √2 ≈ 1.414, estimate the total length to 2 decimal places.' },
          { body: open(`Both diagonals together are about ${total.toFixed(2)} cm; the tape is ${tape} cm.\n${tape > total ? `${tape} > ${total.toFixed(2)}, so the tape is long enough, with about ${(tape - total).toFixed(2)} cm to spare.` : `${tape} < ${total.toFixed(2)}, so the tape is too short by about ${(total - tape).toFixed(2)} cm; ${person.name} should get a longer piece.`}\nAward scores for the comparison and clear advice.`),
            prompt: `Advise ${person.name} whether the gold tape is long enough to cover both diagonals. Support your advice with your answer to (c).` },
        ] };
    }
    default: throw new Error(`No Senior 2 number builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

/** A second, different situation for each outcome, used for the second extended item. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'rounding': {
      const litres = build.rng.int(120_000, 190_000); const takings = litres * build.rng.int(4_850, 5_150) + build.rng.int(1, 999);
      const first = checked((): Rounding => ({ skill: 'rounding', value: String(litres), places: 2, mode: 'significant-figures' }));
      const second = checked((): Rounding => ({ skill: 'rounding', value: String(takings), places: 3, mode: 'significant-figures' }));
      const third = checked((): Rounding => ({ skill: 'rounding', value: String(litres), places: 3, mode: 'significant-figures' }));
      const rough = Number(answerOf(second)) / Number(answerOf(first));
      const belief = build.rng.pick([4_400, 5_600]);
      return { title: `A fuel station's month in ${place}`, facts: [litres, takings, belief],
        situation: `${person.name} manages a fuel station in ${place}. Last month the station sold ${fmt(litres)} litres of fuel and took ${fmt(takings)} shillings. The owner believes the average price was ${belief > 5_000 ? 'more' : 'less'} than ${fmt(belief)} shillings per litre. ${person.name} wants to check this quickly with rounded figures.`,
        parts: [
          { body: task(first), prompt: 'Write the number of litres sold correct to 2 significant figures.' },
          { body: task(third), prompt: 'Write the number of litres sold correct to 3 significant figures.' },
          { body: task(second), prompt: 'Write the money taken correct to 3 significant figures.' },
          { body: open(`Using the rounded values: ${fmt(Number(answerOf(second)))} ÷ ${fmt(Number(answerOf(first)))} ≈ ${fmt(Math.round(rough))} shillings per litre. Exact: ${fmt(takings)} ÷ ${fmt(litres)} ≈ ${fmt(Math.round(takings / litres))} shillings per litre.\n${belief > 5_000 ? `${fmt(Math.round(rough))} < ${fmt(belief)}, so the average price was not more than ${fmt(belief)} shillings; ${person.name} should tell the owner the belief is wrong.` : `${fmt(Math.round(rough))} > ${fmt(belief)}, so the average price was not less than ${fmt(belief)} shillings; ${person.name} should tell the owner the belief is wrong.`}\nAward scores for dividing the rounded values, a sensible price per litre, the comparison with ${fmt(belief)} and clear advice.`),
            prompt: `Use your answers to (a) and (c) to estimate the average price of one litre of fuel. Advise ${person.name} whether the owner is right.` },
        ] };
    }
    case 'standard-form': {
      const cells = checked((): Standard => ({ skill: 'standard-form', mantissa: `${build.rng.int(4, 5)}.${build.rng.int(1, 9)}`, exponent: 6, direction: 'to-standard' }));
      const width = checked((): Standard => ({ skill: 'standard-form', mantissa: `${build.rng.int(6, 8)}.${build.rng.int(1, 9)}`, exponent: -6, direction: 'from-standard' }));
      const count = Number(ordinaryNumber(cells).replace(/,/g, ''));
      const sharp = build.rng.pick([true, false]);
      const limit = sharp ? '0.000001' : '0.00002';
      return { title: `Looking at blood in a laboratory in ${place}`, facts: [count, Number(width.mantissa)],
        situation: `${person.name} is a laboratory assistant at a hospital in ${place}. ${capitalise(person.he)} reads that 1 mm³ of healthy blood holds about ${ordinaryNumber(cells)} red blood cells, and that one red blood cell is about ${formText(width)} m wide. The old microscope in the laboratory can only show objects that are at least ${limit} m wide. ${person.name} must decide whether to use it to look at red blood cells.`,
        parts: [
          { body: task(cells), prompt: 'Write the number of red blood cells in 1 mm³ in standard form.' },
          { body: task(width), prompt: 'Write the width of one red blood cell as an ordinary decimal number.' },
          { body: open(`Count: ${formText(cells)}; width: ${ordinaryNumber(width)} m.\nThe count has a positive power of ten because it is a very large number; the width has a negative power of ten because it is much smaller than 1.\nAward scores for comparing the signs of the indices and a clear reason.`), prompt: 'One number has a positive power of ten and the other has a negative power. Explain why.' },
          { body: open(`Cell width = ${ordinaryNumber(width)} m = ${formText(width)} m. Smallest width the microscope shows = ${limit} m = ${sharp ? '1 × 10^−6' : '2 × 10^−5'} m.\n${sharp ? `${formText(width)} > 1 × 10^−6, so the cells are wide enough to see; ${person.name} should use the microscope.` : `${formText(width)} < 2 × 10^−5, so the cells are too small for this microscope; ${person.name} should not use it and should find a stronger one.`}\nAward scores for writing both widths in the same form, the comparison and clear advice.`),
            prompt: `Should ${person.name} use the old microscope to look at red blood cells? Justify your answer.` },
        ] };
    }
    case 'index-laws': {
      const letter = build.rng.pick(LETTERS);
      const side = { coefficient: build.rng.int(2, 5), power: build.rng.int(2, 4) };
      const height = { coefficient: build.rng.int(2, 4), power: build.rng.int(1, 3) };
      const label = { coefficient: side.coefficient * build.rng.int(2, 4), power: side.power + build.rng.int(2, 4) };
      const term = (t: { coefficient: number; power: number }) => `${t.coefficient === 1 ? '' : t.coefficient}${letter}${t.power === 1 ? '' : `^${t.power}`}`;
      const base: Indices = { skill: 'index-laws', letter, operation: 'power', first: side, second: { coefficient: 1, power: 2 } };
      const face: Indices = { skill: 'index-laws', letter, operation: 'multiply', first: side, second: height };
      const strip: Indices = { skill: 'index-laws', letter, operation: 'divide', first: label, second: side };
      const wrong = term({ coefficient: label.coefficient / side.coefficient, power: label.power + side.power });
      return { title: `A wooden box from a workshop in ${place}`, facts: [side.coefficient, side.power, height.coefficient, height.power, label.coefficient, label.power].filter((value) => value > 1),
        situation: `${person.name}, a carpenter in ${place}, makes a box with a square base. In the plan, each side of the base is ${term(side)} cm and the height of the box is ${term(height)} cm. A rectangular label with an area of ${term(label)} cm² is stuck along one side of the base, and its length is equal to that side. An apprentice has written the width of the label on the cutting list as ${wrong} cm. ${person.name} must decide whether to cut the label to that width.`,
        parts: [
          { body: task(base), prompt: 'Find an expression for the area of the base.' },
          { body: task(face), prompt: 'Find an expression for the area of one side face of the box.' },
          { body: task(strip), prompt: 'Find an expression for the width of the label.' },
          { body: open(`Width = ${term(label)} ÷ ${term(side)} = ${label.coefficient / side.coefficient}${letter}^(${label.power} − ${side.power}) = ${answerOf(strip)} cm.\nThe apprentice wrote ${wrong}: the indices were added instead of subtracted. ${person.name} should not cut the label to that width; the cutting list should say ${answerOf(strip)} cm.\nAward scores for the correct width, finding the mistake and clear advice.`),
            prompt: `Should ${person.name} cut the label to the width on the cutting list? Justify your answer.` },
        ] };
    }
    case 'surd': {
      let path = surdTask(build, 'simplify'); let pair = surdTask(build, 'add');
      const lengths = () => [Math.sqrt(path.values[0]), Math.sqrt(pair.values[0]) + Math.sqrt(pair.values[1])] as const;
      for (let attempt = 0; attempt < 60 && Math.abs(lengths()[0] - lengths()[1]) < 0.1 * Math.max(...lengths()); attempt++) {
        path = surdTask(build, 'simplify'); pair = surdTask(build, 'add');
      }
      const sign = surdTask(build, 'multiply');
      const [a] = path.values; const [b, c] = pair.values; const [m, n] = sign.values;
      const [first, second] = lengths();
      return { title: `Paths and a sign at a school in ${place}`, facts: [a, b, c, m, n],
        situation: `${person.name} is planning a school garden in ${place}. A straight path across the garden is √${a} m long. A second path is made of two straight parts, √${b} m and √${c} m long. At the gate there is a rectangular sign √${m} m wide and √${n} m tall. ${person.name} will lay a water pipe along one of the two paths and must decide which path needs less pipe.`,
        parts: [
          { body: task(path), prompt: 'Write the length of the first path in its simplest surd form.' },
          { body: task(pair), prompt: 'Find the total length of the second path as a single surd.' },
          { body: task(sign), prompt: 'Find the area of the sign in its simplest form.' },
          { body: open(`First path = ${answerOf(path)} ≈ ${first.toFixed(2)} m. Second path = ${answerOf(pair)} ≈ ${second.toFixed(2)} m.\n${first < second ? `${first.toFixed(2)} < ${second.toFixed(2)}, so ${person.name} should lay the pipe along the first path; it saves about ${(second - first).toFixed(2)} m of pipe.` : `${second.toFixed(2)} < ${first.toFixed(2)}, so ${person.name} should lay the pipe along the second path; it saves about ${(first - second).toFixed(2)} m of pipe.`}\nAccept a comparison of the surds in the same form, such as k√r.\nAward scores for comparing the two lengths and a clear choice.`),
            prompt: `Which path should ${person.name} choose for the water pipe? Justify your answer.` },
        ] };

    }
    default: throw new Error(`No Senior 2 number builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

export const s2NumberBuilder: TopicBuilder = { guided, extended, extendedAlt };
