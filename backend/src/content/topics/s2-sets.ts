import { setDescription, type MathTask } from '@somapath/shared';
import type { Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { checked, he, open, task } from '../s2-kit.ts';
import type { Build, ExtendedItem, GuidedItem, TopicBuilder } from '../types.ts';

type Count = Extract<MathTask, { skill: 'set-count' }>;
type TwoSets = Extract<MathTask, { skill: 'two-sets' }>;

/* ---------- counting members ---------- */

const LISTS: readonly ((p: Character, place: string, upper: number, a: string) => string)[] = [
  (p, place, upper, a) => `At a fundraising in ${place}, raffle tickets are numbered 1 to ${upper}. ${p.name} says the winning tickets are the ${a}. Let U be the set of ticket numbers and A the set of winning numbers. List the members of A and find n(A), the number of members.`,
  (p, place, upper, a) => `A bus company in ${place} numbers its seats from 1 to ${upper}. ${p.name} reserves the seats whose numbers are ${a} for school children. List the reserved seat numbers and state how many there are.`,
  (p, place, upper, a) => `${p.name} arranges ${upper} chairs, numbered 1 to ${upper}, in a church hall in ${place}. Ribbons go on the chairs numbered with ${a}. List these chair numbers. How many chairs get ribbons?`,
  (p, place, upper, a) => `Houses on a new street in ${place} are numbered 1 to ${upper}. ${p.name}, the village council secretary, visits the houses whose numbers are ${a}. List the house numbers and find how many houses ${p.he} visits.`,
  (p, place, upper, a) => `In a mathematics game at a school in ${place}, cards are numbered 1 to ${upper}. ${p.name} picks out the ${a}. Write the set of cards picked and give the number of members.`,
  (p, place, upper, a) => `A market in ${place} has ${upper} stalls numbered 1 to ${upper}. ${p.name}, the market manager, inspects the stalls with numbers that are ${a}. List the stall numbers and state how many stalls are inspected.`,
];
function countTask(build: Build): Count {
  return checked((): Count => {
    const property = build.rng.pick(['even', 'odd', 'multiple', 'square', 'prime', 'factor'] as const);
    const upper = property === 'factor' ? build.rng.pick([12, 18, 20, 24, 30, 36, 40, 48]) : build.rng.int(10, build.level === 0 ? 20 : 40);
    return { skill: 'set-count', upper, property, k: build.rng.int(3, 7) };
  });
}

/* ---------- two sets ---------- */

/** A and B, what is counted, and the plural noun for the people. */
const PAIRS: readonly { a: string; b: string; who: string; where: (place: string) => string }[] = [
  { a: 'play football', b: 'play netball', who: 'learners', where: (place) => `in an S2 class at a school in ${place}` },
  { a: 'ate chicken', b: 'ate beef', who: 'guests', where: (place) => `at a wedding reception in ${place}` },
  { a: 'study History', b: 'study Geography', who: 'learners', where: (place) => `in a senior two class in ${place}` },
  { a: 'grow maize', b: 'grow beans', who: 'farmers', where: (place) => `in a farmers' group near ${place}` },
  { a: 'listen to the morning news', b: 'listen to the evening news', who: 'traders', where: (place) => `at a market in ${place}` },
  { a: 'belong to the Science Club', b: 'belong to the Debate Club', who: 'learners', where: (place) => `at a secondary school in ${place}` },
  { a: 'like mangoes', b: 'like oranges', who: 'children', where: (place) => `at a nursery school in ${place}` },
  { a: 'use mobile money', b: 'use a bank account', who: 'shopkeepers', where: (place) => `on a street in ${place}` },
];
const PATTERNS: readonly { given: TwoSets['given']; ask: TwoSets['ask'] }[] = [
  { given: 'total-a-b-neither', ask: 'both' }, { given: 'a-b-both', ask: 'union' }, { given: 'total-a-only-a-neither', ask: 'b' },
  { given: 'total-a-b-both', ask: 'neither' }, { given: 'a-b-both', ask: 'only-a' }, { given: 'total-a-only-a-neither', ask: 'both' },
];
function twoSetTask(build: Build, pattern: typeof PATTERNS[number]): TwoSets {
  const scale = [1, 2, 5][build.level] ?? 2;
  return { skill: 'two-sets', onlyA: build.rng.int(3, 15) * scale, both: build.rng.int(2, 10) * scale, onlyB: build.rng.int(3, 15) * scale, neither: build.rng.int(1, 6) * scale, ...pattern };
}
/** The facts and question in words, using the pair's meaning of A and B. */
function twoSetStory(value: TwoSets, pair: typeof PAIRS[number], place: string, person: Character): string {
  const a = value.onlyA + value.both; const b = value.onlyB + value.both; const total = a + value.onlyB + value.neither;
  const facts = {
    'a-b-both': `${a} ${pair.who} ${pair.a}, ${b} ${pair.b}, and ${value.both} do both.`,
    'total-a-b-neither': `There are ${total} ${pair.who}. ${a} ${pair.a}, ${b} ${pair.b}, and ${value.neither} do neither.`,
    'total-a-b-both': `There are ${total} ${pair.who}. ${a} ${pair.a}, ${b} ${pair.b}, and ${value.both} do both.`,
    'total-a-only-a-neither': `There are ${total} ${pair.who}. ${a} ${pair.a}, ${value.onlyA} of them only ${pair.a.replace(/^(\w+)/, '$1')}, and ${value.neither} do neither.`,
  }[value.given];
  const question = {
    both: `How many ${pair.who} ${pair.a} and also ${pair.b}?`, union: `How many ${pair.who} ${pair.a} or ${pair.b} or both?`,
    'only-a': `How many ${pair.who} only ${pair.a}?`, 'only-b': `How many ${pair.who} only ${pair.b}?`,
    neither: `How many ${pair.who} do neither?`, b: `How many ${pair.who} ${pair.b}?`,
  }[value.ask];
  return `${person.name} carries out a survey ${pair.where(place)}. ${facts} Let A be the set of ${pair.who} who ${pair.a} and B the set who ${pair.b}. Draw a Venn diagram to help you. ${question}`;
}

/* ---------- builder ---------- */

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.skill === 'set-count') {
    const value = countTask(build);
    return { body: task(value), story: pickFrame(build, 'set-list', LISTS)(person, place, value.upper, setDescription(value)) };
  }
  const pattern = PATTERNS[index % PATTERNS.length] ?? PATTERNS[0];
  const value = twoSetTask(build, pattern ?? { given: 'a-b-both', ask: 'union' });
  return { body: task(value), story: twoSetStory(value, pickFrame(build, 'set-pair', PAIRS), place, person) };
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.skill === 'set-count') {
    const upper = build.rng.int(20, 30); const k = build.rng.int(3, 5);
    const multiples: Count = { skill: 'set-count', upper, property: 'multiple', k };
    const primes: Count = { skill: 'set-count', upper, property: 'prime', k };
    const listed = (value: Count) => Array.from({ length: upper }, (_, i) => i + 1).filter((n) => value.property === 'prime' ? n > 1 && Array.from({ length: n - 2 }, (__, j) => j + 2).every((f) => n % f !== 0) : n % k === 0);
    const both = listed(multiples).filter((n) => listed(primes).includes(n));
    const [nA, nB] = [listed(multiples).length, listed(primes).length];
    const winners = nA + nB - both.length;
    const gifts = winners + build.rng.pick([-1, 1]) * build.rng.int(3, 5);
    const enough = gifts >= winners;
    return { title: `Lucky numbers at a school fair in ${place}`, facts: [upper, k, gifts],
      situation: `At a school fair in ${place}, ${person.name} runs a game with ${upper} balls numbered 1 to ${upper}. Each player picks one ball and keeps it, so every ball is picked once. Prize A goes to a ball that is a multiple of ${k}. Prize B goes to a ball with a prime number. Every ball that wins at least one prize gets one gift. ${person.name} has ${gifts} gifts and must decide whether to buy more before the fair.`,
      parts: [
        { body: task(multiples), prompt: `List the set A of numbers that win prize A, and find n(A).` },
        { body: task(primes), prompt: 'List the set B of numbers that win prize B, and find n(B).' },
        { body: open(`A ∩ B = {${both.join(', ')}}, so n(A ∩ B) = ${both.length}. ${both.length ? `Ball ${both.join(' and ')} wins both prizes.` : 'No ball wins both prizes.'}\nAward scores for the correct intersection and its size.`), prompt: 'Which balls win both prizes? Write A ∩ B and find n(A ∩ B).' },
        { body: open(`Balls that win at least one prize: n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = ${nA} + ${nB} − ${both.length} = ${winners}.\nGifts = ${gifts}.\n${enough ? `${gifts} ≥ ${winners}, so ${person.name} has enough gifts and need not buy more; ${gifts - winners} will be left over.` : `${gifts} < ${winners}, so ${person.name} should buy ${winners - gifts} more gifts.`}\nAward scores for n(A ∪ B), the comparison with ${gifts} and clear advice.`),
          prompt: `Advise ${person.name} whether ${person.he} needs to buy more gifts. Support your advice with calculations.` },
      ] };
  }
  const value = twoSetTask(build, { given: 'total-a-only-a-neither', ask: 'both' });
  const a = value.onlyA + value.both; const total = a + value.onlyB + value.neither;
  const bTask: TwoSets = { ...value, ask: 'b' };
  const b = value.onlyB + value.both;
  const plates = b + build.rng.pick([-1, 1]) * build.rng.int(2, 4) * ([1, 2, 5][build.level] ?? 1);
  return { title: `A party in ${place}`, facts: [total, a, value.onlyA, value.neither, plates],
    situation: `${person.name} hosted a party in ${place} for ${total} guests. Chicken (C) and beef (B) were served. ${a} guests had chicken, and ${value.onlyA} guests had only chicken. ${value.neither} guests did not eat a meal. Next month ${person.name} will host the same guests again, and each guest will choose the same food. The caterer can prepare ${plates} plates of beef. ${person.name} wants to know whether this is enough.`,
    parts: [
      { body: open(`n(U) = ${total}, n(C) = ${a}, n(C only) = ${value.onlyA}, n(C ∪ B)′ = ${value.neither}.\nVenn diagram regions: C only ${value.onlyA}, both ${value.both}, B only ${value.onlyB}, neither ${value.neither}.\nAward scores for correct notation and every region filled in.`), prompt: 'Represent the information using set notation and on a Venn diagram.' },
      { body: task(value), prompt: 'How many guests ate both chicken and beef?' },
      { body: task(bTask), prompt: 'How many guests had beef?' },
      { body: open(`Guests who had beef: n(B) = ${value.both} + ${value.onlyB} = ${b}. Plates the caterer can prepare = ${plates}.\n${plates >= b ? `${plates} ≥ ${b}, so the beef is enough; ${plates - b} plates will be spare.` : `${plates} < ${b}, so the beef is not enough; ${person.name} should find ${b - plates} more plates of beef or offer those guests another dish.`}\nAward scores for n(B), the comparison with ${plates} and clear advice.`),
        prompt: `Advise ${person.name} whether ${plates} plates of beef will be enough for the next party. Support your advice with calculations.` },
    ] };
}

/** A second scenario for each case, in a different setting from `extended`. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.skill === 'set-count') {
    const upper = build.rng.pick([24, 30, 36, 40, 48]);
    const squares: Count = { skill: 'set-count', upper, property: 'square', k: 2 };
    const factors: Count = { skill: 'set-count', upper, property: 'factor', k: 2 };
    const numbers = Array.from({ length: upper }, (_, i) => i + 1);
    const isSquare = (n: number) => Number.isInteger(Math.sqrt(n));
    const both = numbers.filter((n) => isSquare(n) && upper % n === 0);
    const painted = numbers.filter((n) => isSquare(n) || upper % n === 0).length;
    const stripes = numbers.filter(isSquare).length + numbers.filter((n) => upper % n === 0).length;
    const paint = stripes + build.rng.pick([-1, 1]) * build.rng.int(3, 5);
    return { title: `Painting lockers in ${place}`, facts: [upper, paint],
      situation: `A secondary school in ${place} has ${upper} lockers numbered 1 to ${upper}. ${person.name}, the caretaker, paints a blue stripe on every locker whose number is a square number (set S). ${he(person)} paints a red stripe on every locker whose number is a factor of ${upper} (set F). ${person.name} has enough paint for ${paint} stripes in all and is not sure whether this will finish the job.`,
      parts: [
        { body: task(squares), prompt: 'List the members of S and find n(S).' },
        { body: task(factors), prompt: 'List the members of F and find n(F).' },
        { body: open(`S ∩ F = {${both.join(', ')}}, so ${both.length} ${both.length === 1 ? 'locker gets' : 'lockers get'} both stripes.\nn(S ∪ F) = n(S) + n(F) − n(S ∩ F) = ${painted}, so n(S ∪ F)′ = ${upper} − ${painted} = ${upper - painted} lockers get no stripe.\nAward scores for the correct intersection and the number of unpainted lockers.`),
          prompt: 'Which lockers get both stripes? How many lockers get no stripe at all?' },
        { body: open(`Stripes needed = n(S) + n(F) = ${stripes}, because a locker in S ∩ F gets two stripes.\nPaint is enough for ${paint} stripes.\n${paint >= stripes ? `${paint} ≥ ${stripes}, so ${person.name} has enough paint; it is enough for ${paint - stripes} more stripes.` : `${paint} < ${stripes}, so ${person.name} should buy paint for at least ${stripes - paint} more stripes.`}\nAward scores for the number of stripes, the comparison with ${paint} and clear advice.`),
          prompt: `Advise ${person.name} whether ${person.he} has enough paint for all the stripes. Support your advice with calculations.` },
      ] };
  }
  const value = twoSetTask(build, { given: 'total-a-b-neither', ask: 'both' });
  const a = value.onlyA + value.both; const b = value.onlyB + value.both; const total = a + value.onlyB + value.neither;
  const union: TwoSets = { ...value, ask: 'union' };
  const scale = [1, 2, 5][build.level] ?? 1;
  const slots = value.both > 3 * scale ? value.both + build.rng.pick([-1, 1]) * build.rng.int(2, 3) * scale : value.both + build.rng.int(2, 3) * scale;
  return { title: `A clinic day in ${place}`, facts: [total, a, b, value.neither, slots],
    situation: `On a clinic day at a health centre in ${place}, ${person.name}, the nurse in charge, sees ${total} patients. ${a} patients are tested for malaria (M) and ${b} patients have their blood pressure checked (P). ${value.neither} patients receive neither service; they only collect medicine. Every patient who receives both services needs a follow-up visit, and the centre has ${slots} follow-up places next week. ${person.name} must decide whether to ask the district for more places.`,
    parts: [
      { body: task(union), prompt: 'How many patients receive at least one of the two services?' },
      { body: task(value), prompt: 'How many patients are tested for malaria and also have their blood pressure checked?' },
      { body: open(`Regions: M only ${value.onlyA}, both ${value.both}, P only ${value.onlyB}, neither ${value.neither}.\nCheck: ${value.onlyA} + ${value.both} + ${value.onlyB} + ${value.neither} = ${total}.\nAward scores for a labelled Venn diagram with every region correct.`),
        prompt: 'Show all the information on a Venn diagram.' },
      { body: open(`Patients who need a follow-up: n(M ∩ P) = ${value.both}. Follow-up places = ${slots}.\n${slots >= value.both ? `${slots} ≥ ${value.both}, so the places are enough and ${person.name} need not ask for more; ${slots - value.both} will be free.` : `${slots} < ${value.both}, so ${person.name} should ask the district for at least ${value.both - slots} more places.`}\nAward scores for n(M ∩ P), the comparison with ${slots} and clear advice.`),
        prompt: `Should ${person.name} ask the district for more follow-up places? Give a reason based on your calculations.` },
    ] };
}

export const s2SetsBuilder: TopicBuilder = { guided, extended, extendedAlt };
