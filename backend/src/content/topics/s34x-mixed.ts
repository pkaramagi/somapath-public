import { functionText, type MathTask } from '@somapath/shared';
import type { Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, he, open, task } from '../s2-kit.ts';
import type { SkillNote, TopicNote } from '../topic-notes.ts';
import type { Build, ExtendedItem, GuidedItem, IntegrationItem, QuestionBody, TopicBuilder } from '../types.ts';

/** Senior 3 and Senior 4 outcomes: PROB-B, PROB-C, FUNC-A, FUNC-B, PLANE-A. */

type Probability = Extract<MathTask, { skill: 'probability' }>;
type FunctionValue = Extract<MathTask, { skill: 'function-value' }>;
type Distance3d = Extract<MathTask, { skill: 'distance-3d' }>;
type DiceKind = Probability['dice']['kind'];
type Point = [number, number, number];

const outcome = (build: Build) => /-T\d-(.+)$/.exec(build.objectiveId)?.[1] ?? '';
const signed = (value: number) => (value < 0 ? `−${-value}` : String(value));
const pointText = (point: readonly number[]) => `(${point.map(signed).join(', ')})`;
/** Numbers a checked part depends on, as printed: zero and ±1 coefficients are not written. */
const factsOf = (values: readonly number[]) => [...new Set(values.map(Math.abs).filter((value) => value > 1))];
const shuffle = <T>(build: Build, items: readonly T[]): T[] => {
  const pool = [...items]; const out: T[] = [];
  while (pool.length) out.push(pool.splice(build.rng.int(0, pool.length - 1), 1)[0] as T);
  return out;
};
const fraction = (answer: string) => { const [n = '0', d = '1'] = answer.split('/'); return { n: Number(n), d: Number(d) }; };
const fractionText = (answer: string) => answer.replace(/-/g, '−');

/* ---------- PROB-B: the probability space for two dice ---------- */

const NO_DICE: Probability['dice'] = { kind: 'double', target: 2 };
const dice = (kind: DiceKind, target = 2): Probability => ({ skill: 'probability', mode: 'dice', items: [], event: [], dice: { kind, target } });
const NEEDS: Record<DiceKind, (target: number) => string> = {
  'sum-equals': (t) => `a total of exactly ${t}`,
  'sum-at-least': (t) => `a total of ${t} or more`,
  double: () => 'a double (both dice show the same number)',
  'product-even': () => 'an even number when the two numbers are multiplied',
};
const DICE_STORIES: readonly ((p: Character, place: string, need: string) => string)[] = [
  (p, place, need) => `At a youth club in ${place}, ${p.name} plays a board game with two fair dice. On ${p.his} next turn, ${p.he} needs ${need} to win the game.`,
  (p, place, need) => `${p.name} takes part in a ludo competition at a community centre in ${place}. In this competition every player throws two fair dice. To bring a counter out of the yard, a player needs ${need}.`,
  (p, place, need) => `At a school fun day in ${place}, ${p.name} runs a game stall. A player throws two fair dice and wins a bottle of soda for ${need}.`,
  (p, place, need) => `${p.name}, a mathematics teacher in ${place}, gives each pair of learners two fair dice. Each pair throws the dice and records whether the throw gives ${need}.`,
  (p, place, need) => `On a rainy afternoon at a boarding school in ${place}, ${p.name} and a friend invent a game with two fair dice. A player scores a point for ${need}.`,
  (p, place, need) => `At an end-of-year party for a savings group in ${place}, ${p.name} runs a lucky draw with two fair dice. A member wins a prize for ${need}.`,
  (p, place, need) => `${p.name} makes a wall chart of the 36 outcomes for two fair dice for a classroom in ${place}. ${he(p)} plans to colour every outcome that gives ${need}.`,
  (p, place, need) => `In a game of snakes and ladders at a children’s home in ${place}, ${p.name} throws two fair dice. ${he(p)} reaches a long ladder with ${need}.`,
];
const SPACE_HINT = 'Each die can land on any of its six faces, so two dice give six times six, which is thirty-six, equally likely outcomes. The table of all these outcomes is called the probability space. Count the outcomes that fit, and divide by the total number of outcomes.';
function diceTask(build: Build): Probability {
  return checked((): Probability => {
    const kind = build.rng.pick(build.level === 0 ? ['sum-equals', 'sum-equals', 'double', 'sum-at-least'] as const : ['sum-equals', 'sum-at-least', 'sum-at-least', 'double', 'product-even'] as const);
    if (kind === 'sum-equals') return dice(kind, build.rng.int(build.level === 2 ? 2 : 3, build.level === 2 ? 12 : 11));
    if (kind === 'sum-at-least') return dice(kind, build.rng.int(build.level === 0 ? 9 : 5, 11));
    return dice(kind);
  });
}
function diceGuided(build: Build): GuidedItem {
  const value = diceTask(build);
  const need = NEEDS[value.dice.kind](value.dice.target);
  const story = pickFrame(build, 'dice-story', DICE_STORIES)(build.cast.person(), build.cast.place(), need);
  return { body: task(value), story: `${story} ${SPACE_HINT} What is the probability of ${need.replace(/ \(.*\)$/, '')}?` };
}
function diceExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const friend = build.cast.person(); const place = build.cast.place();
  const target = build.rng.pick([4, 5, 6, 8, 9, 10]); const jump = build.rng.pick([8, 9, 10, 11].filter((value) => value !== target));
  const seven = answerOf(dice('sum-equals', 7)); const chance = answerOf(dice('sum-equals', target));
  const sevenCount = fraction(seven).n * (36 / fraction(seven).d); const targetCount = fraction(chance).n * (36 / fraction(chance).d);
  const situation = `${person.name} organises a board game competition at a youth club in ${place}. In the final, each player throws two fair dice on every turn. A double gives the player an extra turn. A total of exactly ${target} lands a counter on the winning square. A total of ${jump} or more lets a counter jump across the river.`;
  return { title: `A board game final in ${place}`, situation, facts: [target, jump],
    parts: [
      { body: task(dice('double')), prompt: 'Find the probability that a player gets an extra turn.' },
      { body: task(dice('sum-equals', target)), prompt: 'Find the probability that a counter lands on the winning square with one throw.' },
      { body: task(dice('sum-at-least', jump)), prompt: 'Find the probability that a counter can jump across the river with one throw.' },
      { body: open(`The probability space is a 6 × 6 table of the 36 outcomes (first die, second die).\nA total of 7 comes from ${sevenCount} outcomes, so P(7) = ${fractionText(seven)}. A total of ${target} comes from ${targetCount} outcomes, so P(${target}) = ${fractionText(chance)}.\n${friend.name} is right: 7 is the most likely total of all.\nAward scores for a complete probability space, both counts and a conclusion that compares the two probabilities.`),
        prompt: `${friend.name} says that a total of 7 is more likely than a total of ${target}. Draw the probability space and decide whether ${friend.name} is right.` },
    ] };
}
function diceExtendedAlt(build: Build): ExtendedItem {
  const first = build.cast.person(); const second = build.cast.person(); const place = build.cast.place();
  const atLeast = build.rng.pick([8, 9, 10]); const bonus = build.rng.pick([3, 4, 5, 6].filter((value) => value !== atLeast)); const throws = build.rng.pick([36, 72]);
  const even = answerOf(dice('product-even')); const high = answerOf(dice('sum-at-least', atLeast));
  const expected = (answer: string) => (throws * fraction(answer).n) / fraction(answer).d;
  const situation = `During a school fun day in ${place}, ${first.name} and ${second.name} play a game with two fair dice. They throw both dice ${throws} times. ${first.name} scores a point when the product of the two numbers is even. ${second.name} scores a point when the total is ${atLeast} or more. A total of exactly ${bonus} gives both players a bonus point. The two players want to know whether the game is fair.`;
  return { title: `A dice game at a fun day in ${place}`, situation, facts: [throws, atLeast, bonus],
    parts: [
      { body: task(dice('product-even')), prompt: `Find the probability that ${first.name} scores a point on one throw.` },
      { body: task(dice('sum-at-least', atLeast)), prompt: `Find the probability that ${second.name} scores a point on one throw.` },
      { body: task(dice('sum-equals', bonus)), prompt: 'Find the probability of a bonus point on one throw.' },
      { body: open(`Expected points from the main rules: ${first.name}: ${throws} × ${fractionText(even)} = ${expected(even)}; ${second.name}: ${throws} × ${fractionText(high)} = ${expected(high)}.\nThe bonus point is the same for both, so it does not change who is favoured.\n${expected(even)} > ${expected(high)}, so the game is not fair: ${first.name} is far more likely to win, and the rules should be changed.\nAward scores for both expected numbers and a decision with a reason.`),
        prompt: `Estimate how many points each player can expect from the main rules in ${throws} throws. Is the game fair? Justify your answer.` },
    ] };
}

/* ---------- PROB-C: probabilities from data ---------- */

interface DataSet {
  labels: readonly string[];
  max: number;
  list: (n: number, label: string) => string;
  event: (labels: readonly string[]) => string;
  story: (p: Character, place: string, list: string) => string;
  ask: (p: Character, event: string) => string;
  short: (list: string, event: string) => string;
}
const orList = (labels: readonly string[]) => labels.join(' or ');
const andList = (parts: readonly string[]) => parts.join(', ').replace(/, ([^,]+)$/, ' and $1');
const DATA_SETS: readonly DataSet[] = [
  { labels: ['red', 'green', 'yellow', 'orange'], max: 1,
    list: (n, label) => `${n} ${label}`, event: orList,
    story: (p, place, list) => `${p.name} buys a bag of sweets at a shop in ${place} for a class party. The bag has ${list} sweets. ${p.name} picks one sweet without looking.`,
    ask: (_p, event) => `What is the probability that the sweet is ${event}?`,
    short: (list, event) => `A bag has ${list} sweets. One sweet is picked at random. Find the probability that it is ${event}.` },
  { labels: ['on foot', 'by bicycle', 'by boda boda', 'by taxi'], max: 2,
    list: (n, label) => `${n} come ${label}`, event: (labels) => `comes ${orList(labels)}`,
    story: (p, place, list) => `${p.name}, a senior three learner at a school in ${place}, asks all the senior three learners how they travel to school. Of these learners, ${list}. One of them is chosen at random to welcome visitors on the school open day.`,
    ask: (_p, event) => `What is the probability that this learner ${event}?`,
    short: (list, event) => `In a survey of how learners travel to school, ${list}. One of these learners is chosen at random. Find the probability that the learner ${event}.` },
  { labels: ['maternity ward', 'children’s ward', 'surgical ward', 'general ward'], max: 2,
    list: (n, label) => `${n} in the ${label}`, event: (labels) => `is in the ${labels.join(' or the ')}`,
    story: (p, place, list) => `${p.name}, a nurse at a health centre in ${place}, records the patients admitted one week: ${list}. A visiting doctor picks one patient’s file at random.`,
    ask: (_p, event) => `What is the probability that the patient ${event}?`,
    short: (list, event) => `A health centre admits these patients in one week: ${list}. One patient’s file is picked at random. Find the probability that the patient ${event}.` },
  { labels: ['a strong seedling', 'a weak seedling', 'no seedling'], max: 3,
    list: (n, label) => `${n} gave ${label}`, event: (labels) => `gives ${orList(labels)}`,
    story: (p, place, list) => `${p.name}, an agricultural extension officer in ${place}, tests a packet of bean seeds in an experiment. Of the seeds planted, ${list}. Another seed from the same packet is planted. The results of the experiment give an estimate of the probability.`,
    ask: (_p, event) => `Estimate the probability that the new seed ${event}.`,
    short: (list, event) => `In an experiment with bean seeds, ${list}. Another seed from the same packet is planted. Estimate the probability that it ${event}.` },
  { labels: ['group A', 'group B', 'group AB', 'group O'], max: 2,
    list: (n, label) => `${n} are ${label}`, event: (labels) => `is ${orList(labels)}`,
    story: (p, place, list) => `At a blood donation drive in ${place}, ${p.name}, a laboratory assistant, records the blood group of each donor. Of the donors, ${list}. One donor’s record is picked at random.`,
    ask: (_p, event) => `What is the probability that the donor ${event}?`,
    short: (list, event) => `At a blood donation drive, the donors’ blood groups were recorded: ${list}. One donor is picked at random. Find the probability that the donor ${event}.` },
  { labels: ['football', 'netball', 'athletics', 'volleyball'], max: 2,
    list: (n, label) => `${n} chose ${label}`, event: (labels) => `chose ${orList(labels)}`,
    story: (p, place, list) => `${p.name}, the games captain at a school in ${place}, asks learners to name their favourite sport. Of these learners, ${list}. One of them is picked at random to speak at assembly.`,
    ask: (_p, event) => `What is the probability that the speaker ${event}?`,
    short: (list, event) => `Learners named their favourite sport: ${list}. One of these learners is picked at random. Find the probability that the learner ${event}.` },
  { labels: ['blue ink', 'black ink', 'red ink'], max: 3,
    list: (n, label) => `${n} with ${label}`, event: (labels) => `has ${orList(labels)}`,
    story: (p, place, list) => `${p.name} runs a stationery shop in ${place}. A box holds pens: ${list}. A customer takes one pen from the box without looking.`,
    ask: (_p, event) => `What is the probability that the pen ${event}?`,
    short: (list, event) => `A box holds pens: ${list}. One pen is taken at random. Find the probability that it ${event}.` },
];
const DATA_HINT = 'Each one is equally likely to be picked, so the probability is the number that fit the event divided by the total number.';
function dataSetOf(value: Probability): DataSet | undefined {
  return DATA_SETS.find((set) => value.items.some((item) => set.labels.includes(item.label)));
}
function countsTask(build: Build, set: DataSet): Probability {
  const top = ([[3, 12], [4, 25], [6, 40]] as const)[build.level];
  return checked((): Probability => {
    const labels = set.labels.length > 3 && build.rng.chance(0.4) ? set.labels.slice(0, 3) : [...set.labels];
    const items = labels.map((label) => ({ label, count: build.rng.int(top[0], top[1] * set.max) }));
    const size = build.level === 0 ? 1 : build.rng.int(1, 2);
    const event = shuffle(build, labels).slice(0, size).sort((a, b) => labels.indexOf(a) - labels.indexOf(b));
    return { skill: 'probability', mode: 'counts', items, event, dice: NO_DICE };
  });
}
const itemsText = (set: DataSet, value: Probability) => andList(value.items.map((item) => set.list(item.count, item.label)));
function countsGuided(build: Build): GuidedItem {
  const set = pickFrame(build, 'data-set', DATA_SETS);
  const value = countsTask(build, set);
  const person = build.cast.person();
  return { body: task(value), story: `${set.story(person, build.cast.place(), itemsText(set, value))} ${DATA_HINT} ${set.ask(person, set.event(value.event))}` };
}
function countsExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const [foot, bicycle, boda, taxi] = [build.rng.int(8, 20), build.rng.int(3, 10), build.rng.int(4, 12), build.rng.int(2, 8)].map((n) => n * (build.level + 1)) as [number, number, number, number];
  const school = build.rng.int(12, 24) * 50;
  const items = [{ label: 'on foot', count: foot }, { label: 'by bicycle', count: bicycle }, { label: 'by boda boda', count: boda }, { label: 'by taxi', count: taxi }];
  const make = (event: string[]): Probability => ({ skill: 'probability', mode: 'counts', items, event, dice: NO_DICE });
  const walk = answerOf(make(['on foot']));
  const estimate = Math.round((school * fraction(walk).n) / fraction(walk).d);
  const capes = estimate + build.rng.pick([-1, 1]) * 10 * Math.max(1, Math.round(estimate * build.rng.int(15, 30) / 1000));
  const enough = capes >= estimate;
  const head = build.cast.person();
  return { title: `Travelling to school in ${place}`, facts: [foot, bicycle, boda, taxi, school, capes],
    situation: `${person.name}, a senior three learner at a day school in ${place}, asks every learner in ${person.his} year how they travel to school. ${foot} learners come on foot, ${bicycle} come by bicycle, ${boda} come by boda boda and ${taxi} come by taxi. The whole school has ${fmt(school)} learners. The head teacher, ${head.name}, has ${fmt(capes)} rain capes in the school store for learners who walk to school in the rainy season. ${he(head)} is not sure whether there are enough capes.`,
    parts: [
      { body: task(make(['on foot'])), prompt: 'One learner from the survey is chosen at random. Find the probability that the learner comes on foot.' },
      { body: task(make(['by boda boda', 'by taxi'])), prompt: 'Find the probability that a learner chosen at random pays for transport by boda boda or by taxi.' },
      { body: open(`P(on foot) = ${fractionText(walk)}.\nEstimate = ${fmt(school)} × ${fractionText(walk)} ≈ ${fmt(estimate)} learners walk to school.\n${enough ? `${fmt(capes)} ≥ ${fmt(estimate)}, so the capes in the store are likely to be enough, with about ${fmt(capes - estimate)} to spare.` : `${fmt(capes)} < ${fmt(estimate)}, so the capes are not likely to be enough; about ${fmt(estimate - capes)} more are needed.`} The survey covers one year group only, so this is an estimate, not an exact count.\nAward scores for the probability, the estimate, the comparison and clear advice.`),
        prompt: `Advise ${head.name} whether the rain capes in the store are likely to be enough. Support your advice with calculations.` },
    ] };
}
function countsExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const [strong, weak, none] = [build.rng.int(20, 40), build.rng.int(4, 12), build.rng.int(3, 10)].map((n) => n * (build.level + 1)) as [number, number, number];
  const plan = build.rng.pick([500, 1000, 1500, 2000]);
  const items = [{ label: 'a strong seedling', count: strong }, { label: 'a weak seedling', count: weak }, { label: 'no seedling', count: none }];
  const make = (event: string[]): Probability => ({ skill: 'probability', mode: 'counts', items, event, dice: NO_DICE });
  const fail = answerOf(make(['no seedling']));
  return { title: `Testing bean seeds near ${place}`, facts: [strong, weak, none],
    situation: `Before the rains, ${person.name}, a farmer near ${place}, tests a packet of bean seeds in a nursery bed. After two weeks, ${strong} seeds gave a strong seedling, ${weak} gave a weak seedling and ${none} gave no seedling at all.`,
    parts: [
      { body: task(make(['a strong seedling'])), prompt: 'Estimate the probability that a seed from this packet gives a strong seedling.' },
      { body: task(make(['a strong seedling', 'a weak seedling'])), prompt: 'Estimate the probability that a seed from this packet germinates (gives any seedling).' },
      { body: open(`P(no seedling) = ${fractionText(fail)}.\nExpected seeds that fail = ${fmt(plan)} × ${fractionText(fail)} ≈ ${fmt(Math.round((plan * fraction(fail).n) / fraction(fail).d))}.\nGood advice: plant a few extra seeds, or fill the gaps later.\nAward scores for the probability, the estimate and advice linked to it.`),
        prompt: `${person.name} plans to plant ${fmt(plan)} seeds from the same packet. Estimate how many will give no seedling, and advise ${person.him} what to do.` },
    ] };
}
function countsShortPrompt(body: QuestionBody): string | undefined {
  if (body.kind !== 'math-task' || body.task.skill !== 'probability' || body.task.mode !== 'counts') return undefined;
  const value = body.task; const set = dataSetOf(value);
  return set ? set.short(itemsText(set, value), set.event(value.event)) : undefined;
}

/* ---------- FUNC-A and FUNC-B: function notation and composite functions ---------- */

const fText = (value: FunctionValue) => `f(x) = ${functionText(value.f[0], value.f[1], value.fSquare)}`;
const gText = (value: FunctionValue) => `g(x) = ${functionText(value.g[0], value.g[1], false)}`;
const nonZero = (build: Build, low: number, high: number) => { let value = 0; while (value === 0) value = build.rng.int(low, high); return value; };
const NOTATION_HINT = (x: number) => `The notation f(${signed(x)}) means: replace x with ${signed(x)} in the rule and work it out.`;
const INVERSE_HINT = 'The inverse function, written f^-1, undoes f: it takes an output back to the input that gave it.';

interface NotationFrame {
  /** Real quantities: positive values, linear rules. */
  real: boolean;
  setup: (p: Character, place: string, f: string) => string;
  askF: (x: number) => string;
  askInverse: (y: number) => string;
  range?: { a: [number, number]; b: [number, number]; x: [number, number] };
}
const plainAsk = { askF: (x: number) => `Find f(${signed(x)}).`, askInverse: (y: number) => `Find f^-1(${signed(y)}).` };
const NOTATION_FRAMES: readonly NotationFrame[] = [
  { real: true, range: { a: [2, 3], b: [2, 6], x: [2, 12] },
    setup: (p, place, f) => `${p.name}, a boda boda rider in ${place}, uses a fare rule. For a trip of x kilometres, the fare is ${f} thousand shillings.`,
    askF: (x) => `Find f(${x}), the fare in thousands of shillings for a ${x} km trip.`,
    askInverse: (y) => `A passenger pays ${y} thousand shillings. Find f^-1(${y}), the length of the trip in kilometres.` },
  { real: true, range: { a: [2, 4], b: [10, 20], x: [1, 8] },
    setup: (p, place, f) => `${p.name} sells maize flour at a market in ${place} and weighs it on a spring balance. When x kg hangs on the balance, the spring is ${f} cm long.`,
    askF: (x) => `Find f(${x}), the length of the spring in cm when ${x} kg hangs on it.`,
    askInverse: (y) => `One reading shows the spring is ${y} cm long. Find f^-1(${y}), the mass in kg.` },
  { real: true, range: { a: [3, 6], b: [5, 15], x: [2, 6] },
    setup: (p, place, f) => `At a tree nursery in ${place}, ${p.name} measures a young mango tree every week. After x weeks, the tree is ${f} cm tall.`,
    askF: (x) => `Find f(${x}), the height of the tree in cm after ${x} weeks.`,
    askInverse: (y) => `The tree is ${y} cm tall. Find f^-1(${y}), the number of weeks it has grown.` },
  { real: true, range: { a: [2, 5], b: [5, 20], x: [2, 8] },
    setup: (p, place, f) => `${p.name}, a member of a savings group in ${place}, saves the same amount every week on top of an opening amount. After x weeks, ${p.his} savings are ${f} thousand shillings.`,
    askF: (x) => `Find f(${x}), the savings in thousands of shillings after ${x} weeks.`,
    askInverse: (y) => `The savings reach ${y} thousand shillings. Find f^-1(${y}), the number of weeks.` },
  { real: false, setup: (p, place, f) => `At a mathematics club in ${place}, ${p.name} builds a number machine from a cardboard box. When a number x goes in, the number ${f.replace(/^f\(x\) = /, '')} comes out. The machine is the function ${f}.`, ...plainAsk },
  { real: false, setup: (p, place, f) => `${p.name} writes a short computer program at a coding club in ${place}. The program takes a number x and prints f(x), where ${f}.`, ...plainAsk },
  { real: false, setup: (p, place, f) => `In an inter-school mathematics quiz in ${place}, ${p.name}’s team is given the function ${f}.`, ...plainAsk },
  { real: false, setup: (p, place, f) => `${p.name} revises for the end-of-year examinations at home in ${place}. A question in ${p.his} revision book defines the function ${f}.`, ...plainAsk },
];
function notationTask(build: Build, frame: NotationFrame, ask: 'f' | 'f-inverse'): FunctionValue {
  return checked((): FunctionValue => {
    const range = frame.range;
    if (range) {
      const a = build.rng.int(...range.a); const b = build.rng.int(...range.b); const x = build.rng.int(...range.x);
      return { skill: 'function-value', f: [a, b], fSquare: false, g: [1, 0], input: ask === 'f' ? x : Math.min(50, a * x + b), ask };
    }
    const square = ask === 'f' && build.level > 0 && build.rng.chance(0.35);
    const a = square ? nonZero(build, -3, 3) : nonZero(build, -6, 6);
    const b = nonZero(build, -12, 12); const reach = [5, 8, 12][build.level] ?? 8;
    const x = nonZero(build, -reach, reach);
    const exact = build.level < 2 || build.rng.chance(0.6);
    const input = ask === 'f' ? x : exact ? a * x + b : nonZero(build, -30, 30);
    return { skill: 'function-value', f: [a, b], fSquare: square, g: [1, 0], input: Math.max(-50, Math.min(50, input)), ask };
  });
}
function notationGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'notation-story', NOTATION_FRAMES);
  const ask = build.rng.chance(0.55) ? 'f' : 'f-inverse';
  const value = notationTask(build, frame, ask);
  const setup = frame.setup(build.cast.person(), build.cast.place(), fText(value));
  return { body: task(value), story: ask === 'f' ? `${setup} ${NOTATION_HINT(value.input)} ${frame.askF(value.input)}` : `${setup} ${INVERSE_HINT} ${frame.askInverse(value.input)}` };
}
function notationExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const a = build.rng.int(2, 3); const b = build.rng.int(3, 6);
  const trip = build.rng.int(3, [6, 10, 14][build.level] ?? 10);
  let back = trip; while (back === trip) back = build.rng.int(2, Math.floor((50 - b) / a));
  const paid = a * back + b; const budget = a * build.rng.int(4, 12) + b + build.rng.int(1, a - 1 || 1);
  const most = Math.floor((budget - b) / a);
  const home = Math.max(1, most + build.rng.pick([-1, 1]) * build.rng.int(2, 3)); const homeFare = a * home + b;
  const learner = build.cast.person();
  const value = (input: number, ask: 'f' | 'f-inverse'): FunctionValue => ({ skill: 'function-value', f: [a, b], fSquare: false, g: [1, 0], input, ask });
  return { title: `Boda boda fares in ${place}`, facts: factsOf([a, b, trip, paid, budget, home]),
    situation: `The riders at a boda boda stage in ${place} agree on a fare rule. For a trip of x kilometres, the fare is f(x) = ${functionText(a, b, false)} thousand shillings. ${person.name} carries a trader ${trip} km to the market. Later, a passenger pays ${paid} thousand shillings. A learner, ${learner.name}, has only ${budget} thousand shillings and lives ${home} km from the stage. ${he(learner)} is not sure whether the money is enough for a ride home.`,
    parts: [
      { body: task(value(trip, 'f')), prompt: `Find f(${trip}), the fare in thousands of shillings for the trader.` },
      { body: task(value(paid, 'f-inverse')), prompt: `Find f^-1(${paid}). What does this number tell you about the passenger’s trip?` },
      { body: open(`f(${home}) = ${a} × ${home} + ${b} = ${homeFare} thousand shillings.\n${homeFare <= budget ? `${homeFare} ≤ ${budget}, so the money is enough for the ride home, with ${budget - homeFare} thousand shillings left.` : `${homeFare} > ${budget}, so the money is not enough. ${learner.name} can afford at most ${most} km, because f(${most}) = ${a * most + b} ≤ ${budget} but f(${most + 1}) = ${a * (most + 1) + b} > ${budget}.`}\nAward scores for the fare home, the comparison with ${budget} thousand shillings and clear advice.`),
        prompt: `Advise ${learner.name} whether ${learner.his} money is enough for the ride home. Support your advice with calculations.` },
    ] };
}
function notationExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const a = build.rng.int(5, 9); const b = build.rng.int(15, 20);
  const minutes = build.rng.int(2, 8);
  let back = minutes; while (back === minutes) back = build.rng.int(1, Math.floor((50 - b) / a));
  const reading = a * back + b;
  const boil = (100 - b) / a; const wait = Math.round(boil) + build.rng.pick([-1, 1]) * build.rng.int(2, 4);
  const value = (input: number, ask: 'f' | 'f-inverse'): FunctionValue => ({ skill: 'function-value', f: [a, b], fSquare: false, g: [1, 0], input, ask });
  return { title: `Heating water in ${place}`, facts: factsOf([a, b, minutes, reading, wait]),
    situation: `${person.name}, a cook at a school in ${place}, heats a large saucepan of water for porridge. The temperature of the water after x minutes is f(x) = ${functionText(a, b, false)} degrees Celsius (°C). ${he(person)} checks the water after ${minutes} minutes. Earlier, a thermometer read ${reading} °C. Water boils at 100 °C. Break time starts ${wait} minutes after the heating begins, and the water must boil before then. ${person.name} must decide whether to light a second stove to heat the water faster.`,
    parts: [
      { body: task(value(minutes, 'f')), prompt: `Find f(${minutes}), the temperature when ${person.name} checks the water.` },
      { body: task(value(reading, 'f-inverse')), prompt: `Find f^-1(${reading}) and explain what it means.` },
      { body: open(`f(x) = 100 gives ${a}x + ${b} = 100, so x = ${100 - b} ÷ ${a} = ${Number(((100 - b) / a).toFixed(1))} minutes.\nAfter the water boils, its temperature stays at 100 °C, so the rule no longer fits.\nAward scores for the equation, the time and a reason why the rule stops working.`),
        prompt: 'After how many minutes does the water start to boil? Explain why the rule cannot describe the temperature after that.' },
      { body: open(`The water boils after ${Number(boil.toFixed(1))} minutes.\n${boil <= wait ? `${Number(boil.toFixed(1))} < ${wait}, so the water boils before break time. ${person.name} does not need a second stove.` : `${Number(boil.toFixed(1))} > ${wait}, so the water will not boil before break time. ${person.name} should light a second stove (or start heating earlier).`}\nAward scores for comparing the boiling time with ${wait} minutes and clear advice.`),
        prompt: `Should ${person.name} light a second stove? Justify your answer.` },
    ] };
}

interface CompositeFrame {
  /** Fixed rules for a real setting; plain frames draw any integers. */
  make?: (build: Build) => FunctionValue;
  story: (p: Character, place: string, value: FunctionValue) => string;
  ask: (value: FunctionValue) => string;
}
const plainComposite = (value: FunctionValue) => `Find ${value.ask}(${signed(value.input)}).`;
const COMPOSITE_HINT: Record<'fg' | 'gf', string> = {
  fg: 'fg(x) means f(g(x)): work out g first, then put the result into f.',
  gf: 'gf(x) means g(f(x)): work out f first, then put the result into g.',
};
const COMPOSITE_FRAMES: readonly CompositeFrame[] = [
  { make: (build) => ({ skill: 'function-value', f: [build.rng.int(2, 3), build.rng.int(5, 10)], fSquare: false, g: [1, -build.rng.int(2, 5)], input: build.rng.int(3, 15), ask: 'gf' }),
    story: (p, place, v) => `${p.name} drives a special hire taxi in ${place}. For a trip of x km, the normal fare is ${fText(v)} thousand shillings. On public holidays, ${p.he} gives a discount: a fare of x thousand shillings becomes ${gText(v)} thousand shillings.`,
    ask: (v) => `Find gf(${v.input}), the holiday fare for a ${v.input} km trip.` },
  { make: (build) => ({ skill: 'function-value', f: [build.rng.int(2, 3), -build.rng.int(10, 20)], fSquare: false, g: [build.rng.int(2, 4), 0], input: build.rng.int(10, 30), ask: 'fg' }),
    story: (p, place, v) => `${p.name} runs a bakery in ${place}. From x kg of flour, the bakery makes ${gText(v)} loaves. From x loaves, the day’s profit is ${fText(v)} thousand shillings.`,
    ask: (v) => `Find fg(${v.input}), the profit in thousands of shillings on a day when ${v.input} kg of flour is used.` },
  { make: (build) => ({ skill: 'function-value', f: [1, build.rng.int(2, 6)], fSquare: false, g: [4, 0], input: build.rng.int(8, 22), ask: 'fg' }),
    story: (p, place, v) => `${p.name}, a teacher in ${place}, marks a test out of 25. The function ${gText(v)} changes a mark out of 25 into a percentage. The function ${fText(v)} adds bonus marks for neat work.`,
    ask: (v) => `A learner scores ${v.input} out of 25. Find fg(${v.input}), the final percentage when the bonus is added after the change.` },
  { make: (build) => ({ skill: 'function-value', f: [build.rng.int(2, 3), 0], fSquare: false, g: [1, build.rng.int(2, 8)], input: build.rng.int(5, 30), ask: 'fg' }),
    story: (p, place, v) => `${p.name} runs a hardware shop in ${place}. For an item bought at x thousand shillings, ${gText(v)} adds the transport cost, and ${fText(v)} sets the selling price.`,
    ask: (v) => `An item is bought at ${v.input} thousand shillings. Find fg(${v.input}), its selling price in thousands of shillings.` },
  { story: (p, place, v) => `At a science fair in ${place}, ${p.name} joins two number machines in a row. Machine f follows ${fText(v)} and machine g follows ${gText(v)}.`, ask: plainComposite },
  { story: (p, place, v) => `${p.name} writes two functions in a computer program at a coding club in ${place}: ${fText(v)} and ${gText(v)}.`, ask: plainComposite },
  { story: (p, place, v) => `A past examination paper that ${p.name} uses for revision in ${place} gives ${fText(v)} and ${gText(v)}.`, ask: plainComposite },
  { story: (p, place, v) => `In a mathematics contest in ${place}, ${p.name}’s team must answer quickly. The question card gives ${fText(v)} and ${gText(v)}.`, ask: plainComposite },
];
function compositeTask(build: Build, frame: CompositeFrame): FunctionValue {
  return checked((): FunctionValue => {
    if (frame.make) return frame.make(build);
    const square = build.level > 0 && build.rng.chance(0.3);
    const reach = [4, 6, 9][build.level] ?? 6;
    return { skill: 'function-value', f: [square ? nonZero(build, -2, 3) : nonZero(build, -5, 5), nonZero(build, -10, 10)], fSquare: square,
      g: [nonZero(build, -4, 4), nonZero(build, -9, 9)], input: nonZero(build, -reach, reach), ask: build.rng.chance(0.5) ? 'fg' : 'gf' };
  });
}
function compositeGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'composite-story', COMPOSITE_FRAMES);
  const value = compositeTask(build, frame);
  const ask = value.ask === 'gf' ? 'gf' : 'fg';
  return { body: task(value), story: `${frame.story(build.cast.person(), build.cast.place(), value)} ${COMPOSITE_HINT[ask]} ${frame.ask(value)}` };
}
function compositeExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const a = build.rng.int(2, 3); const b = build.rng.int(5, 10); const off = build.rng.int(2, 5);
  const first = build.rng.int(4, [10, 15, 20][build.level] ?? 15);
  let second = first; while (second === first) second = build.rng.int(4, [10, 15, 20][build.level] ?? 15);
  let free = 1; for (let attempt = 0; attempt < 20 && Math.abs(a * free - off) < 2; attempt++) free = build.rng.int(1, 4);
  if (Math.abs(a * free - off) < 2) free = 4;
  const planA = (input: number): FunctionValue => ({ skill: 'function-value', f: [a, b], fSquare: false, g: [1, -off], input, ask: 'gf' });
  const planB = (input: number): FunctionValue => ({ skill: 'function-value', f: [a, b], fSquare: false, g: [1, -free], input, ask: 'fg' });
  const better = a * free > off ? 'B' : 'A';
  return { title: `Holiday taxi fares in ${place}`, facts: factsOf([a, b, off, free, first, second]),
    situation: `A special hire taxi company in ${place} charges f(x) = ${functionText(a, b, false)} thousand shillings for a trip of x km. For public holidays, the manager, ${person.name}, has two plans. Plan A: work out the normal fare, and reduce it with g(x) = x − ${off} thousand shillings, so a passenger pays gf(x). Plan B: reduce the distance charged with h(x) = x − ${free} km, and charge the fare for that distance, so a passenger pays fh(x). On Independence Day, one passenger travels ${first} km and another travels ${second} km. ${person.name} wants the plan that gives passengers the lower fare, but is not sure which one it is.`,
    parts: [
      { body: task(planA(first)), prompt: `Under plan A, find gf(${first}), the holiday fare for a ${first} km trip.` },
      { body: task(planB(second)), prompt: `Under plan B, how much, in thousands of shillings, does a passenger who travels ${second} km pay?` },
      { body: open(`gf(x) = ${functionText(a, b, false)} − ${off} = ${functionText(a, b - off, false)}.\nfh(x) = ${a}(x − ${free}) + ${b} = ${functionText(a, b - a * free, false)}.\nPlan A takes ${off} thousand shillings off every fare; plan B takes ${a} × ${free} = ${a * free} thousand shillings off every fare.\n${better === 'B' ? `${a * free} > ${off}, so plan B gives the lower fare for every trip. ${person.name} should choose plan B.` : `${off} > ${a * free}, so plan A gives the lower fare for every trip. ${person.name} should choose plan A.`}\nAward scores for both expressions, the comparison of the discounts and a clear choice.`),
        prompt: `Write gf(x) and fh(x) in terms of x. Which plan should ${person.name} choose? Justify your answer.` },
    ] };
}
function compositeExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  return checkedComposite(() => {
    const a = nonZero(build, -4, 5); const b = nonZero(build, -9, 9); const c = nonZero(build, -3, 4); const e = nonZero(build, -8, 8);
    const one = nonZero(build, -5, 6); let two = one; while (two === one) two = nonZero(build, -5, 6);
    const root = nonZero(build, -6, 6);
    const value = (input: number, ask: 'fg' | 'gf'): FunctionValue => ({ skill: 'function-value', f: [a, b], fSquare: false, g: [c, e], input, ask });
    const target = Number(answerOf(value(root, 'fg')));
    const start = nonZero(build, -5, 6); const viaG = Number(answerOf(value(start, 'fg'))); const viaF = Number(answerOf(value(start, 'gf')));
    if (Math.abs(viaG - viaF) < 2) throw new Error('The two orders give nearly the same number.');
    const visitor = build.cast.person();
    const f = `f(x) = ${functionText(a, b, false)}`; const g = `g(x) = ${functionText(c, e, false)}`;
    return { title: `Number machines at a science fair in ${place}`, facts: factsOf([a, b, c, e, one, two, start]),
      situation: `At a science fair in ${place}, ${person.name} shows two number machines. Machine f follows ${f}. Machine g follows ${g}. Visitors may feed a number into one machine and then feed the result into the other. One visitor starts with ${signed(one)} and another starts with ${signed(two)}. A prize goes to the visitor whose final number is the largest. ${visitor.name} will start with ${signed(start)}, but is not sure which machine to use first.`,
      parts: [
        { body: task(value(one, 'fg')), prompt: `The first visitor puts ${signed(one)} into machine g and the result into machine f. Find fg(${signed(one)}).` },
        { body: task(value(two, 'gf')), prompt: `The second visitor puts ${signed(two)} into machine f and the result into machine g. Find gf(${signed(two)}).` },
        { body: open(`fg(x) = f(${functionText(c, e, false)}) = ${functionText(a * c, a * e + b, false)}.\n${functionText(a * c, a * e + b, false)} = ${signed(target)} gives ${functionText(a * c, 0, false)} = ${signed(target - a * e - b)}, so x = ${signed(root)}.\nCheck: g(${signed(root)}) = ${signed(c * root + e)} and f(${signed(c * root + e)}) = ${signed(target)}.\nAward scores for the expression for fg(x), the equation and the value of x with a check.`),
          prompt: `A third visitor goes through machine g and then machine f, and gets ${signed(target)}. What number did the visitor start with?` },
        { body: open(`Machine g first: fg(${signed(start)}) = f(${signed(c * start + e)}) = ${signed(viaG)}.\nMachine f first: gf(${signed(start)}) = g(${signed(a * start + b)}) = ${signed(viaF)}.\n${viaG > viaF ? `${signed(viaG)} > ${signed(viaF)}, so ${visitor.name} should use machine g first.` : `${signed(viaF)} > ${signed(viaG)}, so ${visitor.name} should use machine f first.`}\nAward scores for both values, the comparison and a clear choice.`),
          prompt: `Which machine should ${visitor.name} use first? Justify your answer.` },
      ] };
  });
}
/** Retries until the two checked parts are valid and different. */
function checkedComposite(make: () => ExtendedItem): ExtendedItem {
  for (let attempt = 0; attempt < 40; attempt++) {
    try { return make(); } catch { /* draw again */ }
  }
  throw new Error('Could not prepare a composite-function item.');
}

/* ---------- PLANE-A: distance in three dimensions ---------- */

/** Differences whose squares add to a perfect square, so every distance is whole. */
const QUADRUPLES: readonly Point[] = [[1, 2, 2], [2, 3, 6], [1, 4, 8], [4, 4, 7], [2, 6, 9], [6, 6, 7], [3, 4, 12], [2, 5, 14], [2, 10, 11], [4, 8, 8], [8, 9, 12], [6, 10, 15], [1, 12, 12]];
const pythag = (diff: readonly number[]) => Math.sqrt(diff.reduce((sum, value) => sum + value * value, 0));
function quadruple(build: Build): Point {
  const limit = [9, 15, 21][build.level] ?? 15;
  const choices = QUADRUPLES.flatMap((q) => [1, 2, 3].map((k) => q.map((v) => v * k) as Point)).filter((q) => pythag(q) <= limit && Math.max(...q) <= 14);
  return build.rng.pick(choices);
}
const distance = (from: Point, to: Point, unit: Distance3d['unit']): Distance3d => ({ skill: 'distance-3d', from, to, unit });
const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const inRange = (point: Point) => point.every((value) => value >= -20 && value <= 20);

interface SpaceFrame {
  unit: Distance3d['unit'];
  /** Box frames run from one corner (the origin) to the opposite corner. */
  boxes?: readonly Point[];
  /** Coordinate frames: the z value of each point must be at least this. */
  ground?: boolean;
  story: (p: Character, place: string, from: Point, to: Point) => string;
}
const SPACE_FRAMES: readonly SpaceFrame[] = [
  { unit: 'm', boxes: [[12, 6, 4], [8, 8, 4], [6, 6, 3], [10, 10, 5]],
    story: (p, place, _f, [l, w, h]) => `For a class party at a school in ${place}, ${p.name} stretches a string of paper flags in a straight line across a classroom. The room is a cuboid ${l} m long, ${w} m wide and ${h} m high. Take one floor corner as the origin (0, 0, 0), so the opposite ceiling corner is at (${l}, ${w}, ${h}). The string runs from the origin to that ceiling corner. How long is the string?` },
  { unit: 'cm', boxes: [[12, 4, 3], [14, 8, 8], [12, 6, 4], [9, 6, 2], [8, 8, 4]],
    story: (p, place, _f, [l, w, h]) => `${p.name} packs geometry sets at a stationery shop in ${place}. Each box is a cuboid ${l} cm long, ${w} cm wide and ${h} cm deep. With one bottom corner at (0, 0, 0), the opposite top corner is at (${l}, ${w}, ${h}). How long is the longest straight pencil that fits in the box, from corner to corner?` },
  { unit: 'm', boxes: [[2, 2, 1], [4, 4, 2], [2, 1, 2]],
    story: (p, place, _f, [l, w, h]) => `${p.name}, a plumber in ${place}, fits a new water tank shaped like a cuboid, ${l} m long, ${w} m wide and ${h} m high. A bottom corner of the tank is at (0, 0, 0) and the opposite top corner is at (${l}, ${w}, ${h}). ${he(p)} wants the longest straight cleaning rod that fits inside. Find the distance between the two corners.` },
  { unit: 'm', boxes: [[6, 3, 2], [12, 4, 3], [12, 3, 4]],
    story: (p, place, _f, [l, w, h]) => `${p.name}, a lorry driver in ${place}, carries water pipes in a closed cargo box that is ${l} m long, ${w} m wide and ${h} m high. With one bottom corner of the box at (0, 0, 0), the opposite top corner is at (${l}, ${w}, ${h}). What is the longest straight pipe that fits, corner to corner?` },
  { unit: 'm', ground: true,
    story: (p, place, f, t) => `${p.name} flies a drone to film a football match in ${place}. The origin O(0, 0, 0) is the centre spot of the field, distances are in metres and z is the height above the ground. ${he(p)} stands at ${pointText(f)} and the drone hovers at ${pointText(t)}. How far is the drone from ${p.name}?` },
  { unit: 'm', ground: true,
    story: (p, place, f, t) => `${p.name} operates a tower crane at a building site in ${place}. The site is set out in metres, with z the height above the ground. The crane lifts a load of bricks from ${pointText(f)} to ${pointText(t)} in a straight line. How far does the load move?` },
  { unit: 'm', ground: true,
    story: (p, place, f, t) => `${p.name} watches a weaver bird in a compound in ${place}. Using metres, with z the height above the ground, the bird starts on a branch at ${pointText(f)} and flies straight to its nest at ${pointText(t)}. How far does the bird fly?` },
  { unit: 'units',
    story: (p, place, f, t) => `In a mathematics lesson in ${place}, ${p.name} builds a model of the x, y and z axes with sticks and plots the points A${pointText(f)} and B${pointText(t)}. Find the distance AB.` },
];
const DISTANCE_HINT = 'In three dimensions, the distance between two points comes from Pythagoras’ theorem: square the differences in x, y and z, add the squares, and take the square root.';
function spaceTask(build: Build, frame: SpaceFrame): { value: Distance3d; from: Point; to: Point } {
  if (frame.boxes) {
    const to = build.rng.pick(frame.boxes);
    return { value: checked(() => distance([0, 0, 0], to, frame.unit)), from: [0, 0, 0], to };
  }
  for (let attempt = 0; attempt < 80; attempt++) {
    const diff = shuffle(build, quadruple(build)) as Point;
    const reach = [6, 10, 12][build.level] ?? 10;
    const negative = build.level > 0;
    const signs = diff.map((value) => (negative && build.rng.chance(0.4) ? -value : value)) as Point;
    if (frame.ground) { signs[2] = Math.abs(signs[2]); }
    const from: Point = [build.rng.int(negative ? -reach : 0, reach), build.rng.int(negative ? -reach : 0, reach), frame.ground ? build.rng.int(0, 3) : build.rng.int(negative ? -reach : 0, reach)];
    const to = add(from, signs);
    if (!inRange(to)) continue;
    const value = distance(from, to, frame.unit);
    return { value: checked(() => value), from, to };
  }
  throw new Error('Could not place two points.');
}
function spaceGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'space-story', SPACE_FRAMES);
  const { value, from, to } = spaceTask(build, frame);
  const story = frame.story(build.cast.person(), build.cast.place(), from, to);
  return { body: task(value), story: story.replace(/\s*([^.?!]+[.?!])$/, ` ${DISTANCE_HINT} $1`) };
}
function spaceExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  for (let attempt = 0; attempt < 80; attempt++) {
    const pilot: Point = [build.rng.int(-8, 8), build.rng.int(-8, 8), 0];
    const up = shuffle(build, quadruple(build)) as Point; up[2] = Math.abs(up[2]);
    const hover = add(pilot, [up[0] * (build.rng.chance(0.5) ? 1 : -1), up[1] * (build.rng.chance(0.5) ? 1 : -1), up[2]]);
    const across = shuffle(build, quadruple(build)) as Point;
    const end = add(hover, [across[0] * (build.rng.chance(0.5) ? 1 : -1), across[1] * (build.rng.chance(0.5) ? 1 : -1), across[2] * (build.rng.chance(0.5) ? 1 : -1)]);
    if (!inRange(hover) || !inRange(end) || end[2] < 2 || hover[2] < 2) continue;
    const speed = build.rng.int(2, 5);
    const first = distance(pilot, hover, 'm'); const second = distance(hover, end, 'm');
    const total = Number(answerOf(first)) + Number(answerOf(second));
    const time = total / speed; const kickOff = Math.round(time) + build.rng.pick([-1, 1]) * Math.max(2, Math.round(time * build.rng.int(15, 30) / 100));
    if (kickOff < 2 || Math.abs(kickOff - time) < 0.1 * time) continue;
    const inTime = time <= kickOff;
    return { title: `Filming a match in ${place}`, facts: factsOf([...pilot, ...hover, ...end, speed, kickOff]),
      situation: `${person.name} flies a drone to film a football match at a stadium in ${place}. The origin O(0, 0, 0) is the centre spot of the field, distances are in metres, and z is the height above the ground. ${he(person)} stands at P${pointText(pilot)}. The drone will rise from P in a straight line to A${pointText(hover)}, and from A it will fly straight to B${pointText(end)}, above the centre circle. The drone flies at ${speed} metres per second. Kick-off is in ${kickOff} seconds, and the drone must be at B before then. ${person.name} is not sure whether there is enough time.`,
      parts: [
        { body: task(first), prompt: 'Find the distance PA.' },
        { body: task(second), prompt: 'Find the distance AB.' },
        { body: open(`Total distance = PA + AB = ${answerOf(first)} + ${answerOf(second)} = ${total} m.\nTime = ${total} ÷ ${speed} = ${Number(time.toFixed(1))} seconds.\n${inTime ? `${Number(time.toFixed(1))} < ${kickOff}, so the drone reaches B before kick-off, with ${Number((kickOff - time).toFixed(1))} seconds to spare. ${person.name} can start now.` : `${Number(time.toFixed(1))} > ${kickOff}, so the drone will not reach B before kick-off. ${person.name} should film the kick-off from A instead.`}\nAward scores for adding the two distances, dividing by the speed, the comparison with ${kickOff} seconds and clear advice.`),
          prompt: `Advise ${person.name} whether the drone will reach B before kick-off. Support your advice with calculations.` },
      ] };
  }
  throw new Error('Could not place the drone.');
}
function spaceExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const halls: readonly Point[] = [[12, 4, 3], [12, 6, 4], [8, 8, 4], [10, 10, 5], [18, 9, 6], [15, 10, 6]];
  const hall = build.rng.pick(build.level === 0 ? halls.slice(0, 4) : halls);
  for (let attempt = 0; attempt < 120; attempt++) {
    const diff = shuffle(build, quadruple(build)) as Point;
    const speaker: Point = [build.rng.int(0, hall[0]), build.rng.int(0, hall[1]), hall[2]];
    const plug = add(speaker, [diff[0] * (build.rng.chance(0.5) ? 1 : -1), diff[1] * (build.rng.chance(0.5) ? 1 : -1), -Math.abs(diff[2])]);
    if (plug.some((value, i) => value < 0 || value > (hall[i] ?? 0)) || plug[2] > 2) continue;
    const corner = distance([0, 0, 0], hall, 'm'); const cable = distance(speaker, plug, 'm');
    const diagonal = Number(answerOf(corner));
    const roll = build.rng.pick([10, 15, 20, 25].filter((length) => Math.abs(length - diagonal) >= Math.max(2, 0.1 * diagonal)));
    return { title: `Setting up a hall in ${place}`, facts: factsOf([...hall, ...speaker, ...plug, roll]),
      situation: `A school hall in ${place} is a cuboid ${hall[0]} m long, ${hall[1]} m wide and ${hall[2]} m high. ${person.name}, an electrician, takes one floor corner as O(0, 0, 0), so the opposite ceiling corner is G${pointText(hall)}. A loudspeaker hangs from the ceiling at S${pointText(speaker)}, and its amplifier stands at T${pointText(plug)}. For a prize-giving day, a straight line of decorations will hang from O to G. Decorations come in rolls of ${roll} m. ${person.name} is not sure whether one roll is enough.`,
      parts: [
        { body: task(corner), prompt: 'Find the length OG.' },
        { body: task(cable), prompt: 'A cable runs in a straight line from S to T. Find its length.' },
        { body: open(`OG = ${diagonal} m. ${diagonal <= roll ? `${diagonal} < ${roll}, so one roll of ${roll} m is enough, with ${roll - diagonal} m to spare.` : `${diagonal} > ${roll}, so one roll of ${roll} m is ${diagonal - roll} m too short. ${person.name} should buy ${Math.ceil(diagonal / roll)} rolls.`}\nAward scores for using OG, a correct comparison with the roll length and clear advice.`),
          prompt: `Advise ${person.name} whether one roll of decorations is enough for the line from O to G. Support your advice with calculations.` },
      ] };
  }
  throw new Error('Could not place the loudspeaker.');
}

/* ---------- builder ---------- */

const BUILDERS: Record<string, { guided(build: Build): GuidedItem; extended(build: Build): ExtendedItem; extendedAlt(build: Build): ExtendedItem }> = {
  'PROB-B': { guided: diceGuided, extended: diceExtended, extendedAlt: diceExtendedAlt },
  'PROB-C': { guided: countsGuided, extended: countsExtended, extendedAlt: countsExtendedAlt },
  'FUNC-A': { guided: notationGuided, extended: notationExtended, extendedAlt: notationExtendedAlt },
  'FUNC-B': { guided: compositeGuided, extended: compositeExtended, extendedAlt: compositeExtendedAlt },
  'PLANE-A': { guided: spaceGuided, extended: spaceExtended, extendedAlt: spaceExtendedAlt },
};
function builderFor(build: Build) {
  const builder = BUILDERS[outcome(build)];
  if (!builder) throw new Error(`No builder for ${build.objectiveId}.`);
  return builder;
}

export const s34xMixedBuilder: TopicBuilder = {
  guided: (build) => builderFor(build).guided(build),
  extended: (build) => builderFor(build).extended(build),
  extendedAlt: (build) => builderFor(build).extendedAlt(build),
  shortPrompt: countsShortPrompt,
};

/** Steps and common mistakes for each outcome, keyed by outcome code such as 'PROB-B'. */
export const s34xMixedNotes: Record<string, SkillNote> = {
  'PROB-B': {
    steps: ['Draw a 6 × 6 table: the first die across the top and the second die down the side.', 'Fill each cell with the outcome you need, such as the total of the two numbers.', 'Count the cells that fit the event.', 'Write the probability as that count over 36 and simplify the fraction.'],
    mistakes: ['Using 12 or 11 as the number of outcomes instead of 36.', 'Counting (2, 5) and (5, 2) as one outcome, when they are two different outcomes.'],
  },
  'PROB-C': {
    steps: ['Add all the counts to find the total number.', 'Add the counts that fit the event.', 'Write the probability as the event count over the total.', 'Simplify the fraction.'],
    mistakes: ['Dividing by one of the counts instead of the total.', 'Forgetting to add both counts when the event says "or".'],
  },
  'FUNC-A': {
    steps: ['Read the rule for f(x).', 'To find f(a), replace every x with a, using brackets for negative numbers.', 'Work out the value using BODMAS.', 'For f^-1(a), solve f(x) = a for x, or make x the subject of y = f(x), and check by putting the answer back into f.'],
    mistakes: ['Reading f(3) as f × 3.', 'Thinking that f^-1(x) means 1 ÷ f(x).', 'Squaring a negative number without brackets, so −3^2 becomes −9 instead of 9.'],
  },
  'FUNC-B': {
    steps: ['Read the order: fg(x) means f(g(x)), so g works first.', 'Work out the inner function at the given number.', 'Put the result into the outer function.', 'Write the final value, with units in a real situation.'],
    mistakes: ['Working out fg(x) as g(f(x)), in the wrong order.', 'Multiplying f(a) by g(a) instead of putting one into the other.'],
  },
  'PLANE-A': {
    steps: ['Write the coordinates of both points.', 'Find the difference in x, in y and in z.', 'Square each difference and add the three squares.', 'Take the square root and give the unit.'],
    mistakes: ['Using only two of the three differences, as in two dimensions.', 'Forgetting that a negative difference becomes positive when it is squared.'],
  },
};

const SYLLABUS = (label: string) => `NCDC Mathematics syllabus (2019), ${label}, suggested learning activities`;
/** Topic explanations in the textbook-specification order (see topic-notes.ts). */
export const s34xMixedTopicNotes: Record<'probability' | 'composite-functions' | 'three-d', TopicNote> = {
  probability: {
    keyWords: [
      { term: 'Experiment', meaning: 'Something we do that has a result we cannot be sure of, such as throwing a die.' },
      { term: 'Outcome', meaning: 'One possible result of an experiment. A die has 6 outcomes: 1, 2, 3, 4, 5 and 6.' },
      { term: 'Probability space', meaning: 'The list or table of all possible outcomes. Two dice give a 6 × 6 table of 36 outcomes.' },
      { term: 'Event', meaning: 'The outcomes we are interested in, such as "the total is 7".' },
      { term: 'Probability', meaning: 'How likely an event is, from 0 (impossible) to 1 (certain), written as a fraction.' },
      { term: 'Equally likely', meaning: 'Every outcome has the same chance, as with a fair die or a coin.' },
    ],
    startingPoint: 'You already talk about chance every day: "It will probably rain this afternoon" or "Our team is likely to win." Probability puts a number on that chance. If 3 of the 10 mangoes in a basket are ripe and you pick one without looking, the chance of a ripe mango is 3 out of 10.',
    summary: [
      'Probability = number of outcomes in the event ÷ total number of equally likely outcomes.',
      'For two dice, draw the 6 × 6 probability space; it has 36 outcomes.',
      'From data or an experiment, use the counts: the event count over the total count.',
      'A probability is always between 0 and 1; simplify the fraction.',
    ],
    teacher: { opening: 'Let pairs throw two dice 36 times and record the totals. Then build the 6 × 6 table together and compare the counts from the experiment with the counts in the table.', source: SYLLABUS('Senior 3 Topic 3') },
  },
  'composite-functions': {
    keyWords: [
      { term: 'Function', meaning: 'A rule that gives exactly one output for each input, such as "double and add 3".' },
      { term: 'Function notation', meaning: 'Writing f(x) = 2x + 3; f(4) means the output when the input is 4.' },
      { term: 'Composite function', meaning: 'Two functions used one after the other. fg(x) means f(g(x)): g works first.' },
      { term: 'Inverse function', meaning: 'The function f^-1 that undoes f and takes an output back to its input.' },
      { term: 'Input and output', meaning: 'The number that goes into a function, and the number that comes out.' },
    ],
    startingPoint: 'In Senior 2 you met mappings, where each input has one output. Many everyday rules work like that: a boda boda fare depends on the distance, and a mark out of 25 can be changed into a percentage. Function notation gives each rule a short name, such as f, so we can write f(5) for the output when the input is 5.',
    summary: [
      'f(a) is found by replacing x with a in the rule.',
      'fg(x) = f(g(x)): work out g first and put the result into f; gf(x) usually gives a different answer.',
      'f^-1 undoes f: solve f(x) = a, or make x the subject of y = f(x).',
      'Check an inverse by putting the answer back into f.',
    ],
    teacher: { opening: 'Let learners act as two "machines" in a row: one doubles the number it hears and the next adds 3. Swap the order and ask whether the final number changes.', source: SYLLABUS('Senior 4 Topic 1') },
  },
  'three-d': {
    keyWords: [
      { term: 'Three dimensions', meaning: 'Length, width and height. A point in space needs three coordinates (x, y, z).' },
      { term: 'z-coordinate', meaning: 'The height of a point above (or below) the flat x–y plane.' },
      { term: 'Space diagonal', meaning: 'A line from one corner of a cuboid to the opposite corner, through the inside.' },
      { term: 'Pythagoras’ theorem', meaning: 'In a right-angled triangle, the square of the longest side equals the sum of the squares of the other two sides.' },
    ],
    startingPoint: 'You already use Pythagoras’ theorem on flat shapes, such as the diagonal of a rectangular field. Real objects also have height. A classroom is a box: a string from a floor corner to the opposite ceiling corner goes across the floor and up at the same time. Using Pythagoras’ theorem twice gives its length.',
    summary: [
      'A point in three dimensions is written (x, y, z).',
      'Distance = √((difference in x)² + (difference in y)² + (difference in z)²).',
      'For a cuboid with length l, width w and height h, the space diagonal is √(l² + w² + h²).',
      'Give the unit, and check that the answer is longer than each single difference.',
    ],
    teacher: { opening: 'Use the classroom as a model: stretch a string from a floor corner to the opposite ceiling corner, measure the room, and let learners predict the string length before measuring it.', source: SYLLABUS('Senior 4 Topic 2') },
  },
};

/* ---------- Situations of Integration ---------- */

const COMMON = {
  interpretation: ['Identifies what the task asks for and who the work is for.', 'Picks out the correct facts from the scenario.'],
  coherence: ['Steps follow a logical order with clear working.', 'Gives a complete answer with a conclusion or advice.'],
  excellence: ['Work is neat and organised, with units, labels and a clear final answer.'],
};
const indicators = (resources: string[]): IntegrationItem['indicators'] => ({ interpretation: COMMON.interpretation, resources, coherence: COMMON.coherence, excellence: COMMON.excellence });
/** Number of the 36 outcomes in a dice event, from the shared calculation. */
const outcomesOf = (value: Probability) => { const { n, d } = fraction(answerOf(value)); return (n * 36) / d; };

/** Situations of Integration for these topics (see s2-integration.ts for the shape). */
export const s34xMixedIntegration: Record<'probability' | 'composite-functions' | 'three-d', (build: Build) => IntegrationItem> = {
  probability: (build) => {
    const place = build.cast.place(); const leader = build.cast.person();
    const fee = build.rng.pick([500, 1000]); const plays = 360;
    const total = build.rng.pick([5, 6, 8, 9]); const high = build.rng.pick([10, 11]);
    const games = [
      { name: 'Game A', rule: `the total is exactly ${total}`, task: dice('sum-equals', total), prize: fee * build.rng.pick([4, 5, 6]) },
      { name: 'Game B', rule: 'both dice show the same number', task: dice('double'), prize: fee * build.rng.pick([3, 4, 5, 6, 8]) },
      { name: 'Game C', rule: `the total is ${high} or more`, task: dice('sum-at-least', high), prize: fee * build.rng.pick([4, 5, 6]) },
    ].map((game) => {
      const count = outcomesOf(game.task); const wins = (plays * count) / 36;
      return { ...game, count, probability: fractionText(answerOf(game.task)), wins, profit: plays * fee - wins * game.prize };
    });
    const best = games.filter((game) => game.profit > 0).sort((a, b) => b.wins - a.wins || b.profit - a.profit)[0];
    return { title: `A dice stall at a fun day in ${place}`,
      scenario: `A secondary school in ${place} holds a fun day to raise money for new library books. ${leader.name}, the leader of the mathematics club, will run one dice game. The stall must make money, but players should still win often enough to enjoy it. Each play costs ${fmt(fee)} shillings, and the player throws two fair dice. ${games.map((game) => `${game.name}: the player wins ${fmt(game.prize)} shillings if ${game.rule}.`).join(' ')} About ${plays} plays are expected during the day.`,
      support: 'List all the outcomes for two dice in a table.',
      resources: 'Knowledge of the probability space for two dice, probability as a fraction and expected numbers.',
      task: `Draw the probability space for two dice. Find the probability of winning each game. Estimate the money the stall collects and pays out for each game in ${plays} plays, and advise ${leader.name} which game to run.`,
      guide: `${games.map((game) => `${game.name}: ${game.count} of the 36 outcomes, P(win) = ${game.probability}. Expected wins = ${plays} × ${game.probability} = ${game.wins}. Collected ${fmt(plays * fee)}; paid out ${game.wins} × ${fmt(game.prize)} = ${fmt(game.wins * game.prize)}; ${game.profit >= 0 ? 'profit' : 'loss'} ${fmt(Math.abs(game.profit))} shillings.`).join('\n')}\n${best ? `Good advice: ${best.name} makes a profit and gives players the best chance of winning among the games that make money (the larger profit decides a tie).` : 'No game makes a profit, so the prizes must be reduced.'} Accept other advice that is supported by the expected profit and the chance of winning.`,
      indicators: indicators(['Draws a complete 6 × 6 probability space.', 'Uses each probability to estimate the number of wins and the profit or loss.']) };
  },
  'composite-functions': (build) => {
    const place = build.cast.place(); const owner = build.cast.person();
    const loaves = build.rng.int(2, 3); const price = build.rng.int(2, 3); const costs = build.rng.int(4, 8) * 5;
    const days = [build.rng.int(10, 20), build.rng.int(25, 40)] as const; const target = loaves * price * build.rng.int(30, 50) - costs;
    const per = loaves * price; const flour = (target + costs) / per;
    const profit = (kg: number) => per * kg - costs;
    return { title: `Planning a bakery in ${place}`,
      scenario: `${owner.name} runs a small bakery in ${place} and wants to know how much flour to buy each day so that the business makes a good profit. From x kg of flour, the bakery makes g(x) = ${loaves}x loaves. From x loaves, the day’s profit is f(x) = ${price}x − ${costs} thousand shillings, after paying for fuel and wages. On a quiet day the bakery uses ${days[0]} kg of flour; on a market day it uses ${days[1]} kg. ${owner.name} wants a profit of ${target} thousand shillings a day.`,
      support: 'The flour gives the loaves, and the loaves give the profit.',
      resources: 'Knowledge of function notation, composite functions and inverse functions.',
      task: `Find a single function for the profit from x kg of flour. Use it to find the profit on a quiet day and on a market day. Work out how much flour gives the profit ${owner.name} wants, and advise ${owner.him}.`,
      guide: `fg(x) = f(${loaves}x) = ${price}(${loaves}x) − ${costs} = ${per}x − ${costs}.\nQuiet day: fg(${days[0]}) = ${profit(days[0])} thousand shillings. Market day: fg(${days[1]}) = ${profit(days[1])} thousand shillings.\n${per}x − ${costs} = ${target} gives x = ${target + costs} ÷ ${per} = ${flour} kg of flour.\nThe order matters: gf would turn money into loaves, which makes no sense here.`,
      indicators: indicators(['Forms fg(x) in the correct order.', 'Evaluates fg for both days and solves fg(x) = target for the flour needed.']) };
  },
  'three-d': (build) => {
    const place = build.cast.place(); const planner = build.cast.person();
    const [l, w, h] = build.rng.pick([[12, 4, 3], [12, 6, 4], [8, 8, 4], [10, 10, 5]] as const);
    const out = build.rng.int(2, 3); const roll = build.rng.pick([20, 25]); const price = build.rng.int(4, 9) * 1000;
    const brace = Math.sqrt(l * l + w * w + h * h); const rope = Math.sqrt(out * out + out * out + h * h);
    const ropes = 4 * rope; const rolls = Math.ceil(ropes / roll);
    return { title: `Putting up a tent in ${place}`,
      scenario: `${planner.name} hires out tents for weddings and other events in ${place}. A customer has booked a large tent, and ${planner.name} must take enough rope and steel to put it up safely. The tent frame is a cuboid ${l} m long, ${w} m wide and ${h} m high. One steel brace runs inside the frame from a bottom corner to the opposite top corner. From each of the 4 top corners, a rope runs to a peg in the ground ${out} m out from the corner in both the length and the width directions. Rope is sold in rolls of ${roll} m at ${fmt(price)} shillings a roll.`,
      support: 'Place the origin at one bottom corner of the frame.',
      resources: 'Knowledge of coordinates in three dimensions and Pythagoras’ theorem in three dimensions.',
      task: `Choose an origin and write the coordinates of the corners and one peg. Find the length of the steel brace and of one rope. Work out how many rolls of rope ${planner.name} must buy and what they cost.`,
      guide: `With a bottom corner at (0, 0, 0), the opposite top corner is (${l}, ${w}, ${h}); brace = √(${l}^2 + ${w}^2 + ${h}^2) = √${l * l + w * w + h * h} = ${brace} m.\nTop corner (0, 0, ${h}) to peg (−${out}, −${out}, 0): rope = √(${out}^2 + ${out}^2 + ${h}^2) = √${2 * out * out + h * h} ≈ ${rope.toFixed(2)} m.\n4 ropes ≈ ${ropes.toFixed(2)} m, so ${rolls} roll${rolls === 1 ? '' : 's'} at ${fmt(price)} shillings = ${fmt(rolls * price)} shillings (allow extra rope for knots).`,
      indicators: indicators(['Sets up three-dimensional coordinates for the corners and pegs.', 'Applies Pythagoras’ theorem in three dimensions to the brace and the ropes.']) };
  },
};
