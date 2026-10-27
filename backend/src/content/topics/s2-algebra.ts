import { linearText, pairsText, type MathTask } from '@somapath/shared';
import { capitalise } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, open, task, type Setting } from '../s2-kit.ts';
import type { Build, ExtendedItem, GuidedItem, TopicBuilder } from '../types.ts';

/* ---------- mappings and relations ---------- */

/** What the first and second numbers of each pair mean. */
const RELATIONS: readonly { intro: Setting; pair: string; inputs: [number, number]; outputs: [number, number] }[] = [
  { intro: (p, place) => `${p.name} works at the taxi park in ${place}. ${capitalise(p.he)} pairs each route number with the number of stops on that route.`, pair: '(route number, number of stops)', inputs: [1, 9], outputs: [2, 12] },
  { intro: (p, place) => `At a school quiz in ${place}, ${p.name} pairs each team number with the points the team scored.`, pair: '(team number, points)', inputs: [1, 8], outputs: [5, 20] },
  { intro: (p, place) => `${p.name} runs a shop in ${place}. ${capitalise(p.he)} pairs the number of packets a customer buys with the number of free sweets given.`, pair: '(packets bought, free sweets)', inputs: [1, 9], outputs: [0, 10] },
  { intro: (p, place) => `At a market in ${place}, ${p.name} pairs each stall number with the number of baskets of tomatoes on the stall.`, pair: '(stall number, baskets)', inputs: [1, 12], outputs: [2, 15] },
  { intro: (p, place) => `A health worker in ${place}, ${p.name}, pairs each village number with the number of mosquito nets delivered there.`, pair: '(village number, nets)', inputs: [1, 9], outputs: [10, 40] },
  { intro: (p, place) => `${p.name} keeps a rain record in ${place}. ${capitalise(p.he)} pairs each day of the week, numbered 1 to 7, with the hours of rain.`, pair: '(day, hours of rain)', inputs: [1, 7], outputs: [0, 9] },
  { intro: (p, place) => `${p.name}, the games teacher at a school in ${place}, pairs each athlete's lane number with the athlete's position in a race.`, pair: '(lane number, finishing position)', inputs: [1, 8], outputs: [1, 8] },
];
function relationPairs(build: Build, inputs: [number, number], outputs: [number, number], functional: boolean): [number, number][] {
  const count = build.rng.int(4, build.level === 0 ? 4 : 5);
  const xs = new Set<number>();
  while (xs.size < count) xs.add(build.rng.int(...inputs));
  const pairs = [...xs].sort((a, b) => a - b).map((x): [number, number] => [x, build.rng.int(...outputs)]);
  if (!functional) {
    const [x, y] = build.rng.pick(pairs);
    let other = build.rng.int(...outputs); while (other === y) other = build.rng.int(...outputs);
    pairs.push([x, other]); pairs.sort((a, b) => a[0] - b[0]);
  }
  return pairs;
}
function mappingTask(build: Build, index: number): Extract<MathTask, { skill: 'mapping' }> & { frame: typeof RELATIONS[number] } {
  const frame = pickFrame(build, 'relation', RELATIONS);
  const asksFunction = build.objectiveId.endsWith('MAP-C');
  const ask = asksFunction ? 'function' : index % 2 === 0 ? 'domain' : 'range';
  const pairs = relationPairs(build, frame.inputs, frame.outputs, asksFunction ? index % 2 === 0 : build.rng.chance(0.4));
  return { skill: 'mapping', pairs, ask, frame };
}
const MAPPING_QUESTIONS = {
  domain: 'The domain is the set of first numbers (the inputs). Write down the domain of this relation.',
  range: 'The range is the set of second numbers (the outputs, or images). Write down the range of this relation.',
  function: 'A relation is a function when each first number is paired with exactly one second number. Is this relation a function? Give a reason.',
} as const;

/* ---------- tables of values ---------- */

const LINES: readonly { story: (p: Parameters<Setting>[0], place: string, m: number, c: number) => string; gradient: [number, number]; intercept: [number, number]; xs: number[] }[] = [
  { story: (p, place, m, c) => `${p.name} rides a boda boda in ${place}. ${capitalise(p.he)} charges ${c} thousand shillings to start a trip and ${m} thousand shillings for each kilometre. For x kilometres, the fare in thousands of shillings is y = ${linearText(m, c)}.`, gradient: [1, 3], intercept: [1, 4], xs: [0, 1, 2, 3, 4] },
  { story: (p, place, m, c) => `${p.name} starts a savings box in ${place} with ${c} thousand shillings and adds ${m} thousand shillings every week. After x weeks the savings, in thousands of shillings, are y = ${linearText(m, c)}.`, gradient: [2, 5], intercept: [5, 10], xs: [0, 2, 4, 6] },
  { story: (p, place, m, c) => `A water tank at a school in ${place} holds ${c} hundred litres. ${p.name} notices that it loses ${-m} hundred litres each day during the dry season. After x days it holds y = ${linearText(m, c)} hundred litres.`, gradient: [-4, -2], intercept: [9, 10], xs: [0, 1, 2, 3] },
  { story: (p, place, m, c) => `${p.name} measures a bean seedling at a school garden in ${place}. It is ${c} cm tall and grows ${m} cm each week. After x weeks its height is y = ${linearText(m, c)} centimetres.`, gradient: [1, 3], intercept: [2, 6], xs: [0, 1, 2, 3, 4, 5] },
  { story: (p, place, m, c) => `${p.name} has ${c} thousand shillings of phone credit in ${place} and uses ${-m} thousand shillings a day. After x days, y = ${linearText(m, c)} thousand shillings remain.`, gradient: [-3, -1], intercept: [8, 10], xs: [0, 1, 2, 3] },
  { story: (p, place, m, c) => `${p.name} arranges chairs for a meeting in ${place}. Row x has y = ${linearText(m, c)} chairs, because each row has ${m} more chairs than the one before.`, gradient: [2, 4], intercept: [1, 6], xs: [1, 2, 3, 4, 5] },
  { story: (p, place, m, c) => `${p.name} is learning about straight-line graphs at a school in ${place}. The teacher writes the relation y = ${linearText(m, c)} on the board, including negative values of x.`, gradient: [-3, 3], intercept: [-5, 5], xs: [-2, -1, 0, 1, 2] },
];
function lineTask(build: Build): { value: Extract<MathTask, { skill: 'table-of-values' }>; frame: typeof LINES[number] } {
  const frame = pickFrame(build, 'line', LINES);
  let gradient = build.rng.int(...frame.gradient); if (gradient === 0) gradient = 2;
  return { value: { skill: 'table-of-values', gradient, intercept: build.rng.int(...frame.intercept), xs: frame.xs }, frame };
}

/* ---------- inequalities ---------- */

type Inequality = Extract<MathTask, { skill: 'linear-inequality' }>;
const ineq = (left: [number, number], right: [number, number], symbol: Inequality['symbol']): Inequality => ({ skill: 'linear-inequality', left, right, symbol });
const ineqText = (value: Inequality) => `${linearText(...value.left)} ${value.symbol} ${linearText(...value.right)}`;

const INEQUALITY_STORIES: readonly ((build: Build) => GuidedItem)[] = [
  (build) => {
    const person = build.cast.person(); const place = build.cast.place();
    const price = build.rng.int(2, 5); const fixed = build.rng.int(1, 6); const most = build.rng.int(3, 9);
    const value = ineq([price, fixed], [0, price * most + fixed], '≤');
    return { body: task(value), story: `${person.name} has ${price * most + fixed} thousand shillings to spend at a bookshop in ${place}. Each exercise book costs ${price} thousand shillings, and ${person.he} must also buy a geometry set for ${fixed} thousand shillings. If x is the number of exercise books, the total cost must satisfy ${price}x + ${fixed} ≤ ${price * most + fixed}. Solve the inequality to find the possible numbers of books.` };
  },
  (build) => {
    const person = build.cast.person(); const place = build.cast.place();
    const a = build.rng.int(3, 6); const c = build.rng.int(1, a - 1); const k = build.rng.int(2, 8); const b = build.rng.int(1, 9); const d = (a - c) * k + b;
    return { body: task(ineq([a, b], [c, d], '<')), story: `${person.name} compares two phone plans in ${place}. Plan A costs ${b} thousand shillings to join and ${a} thousand shillings a week. Plan B costs ${d} thousand shillings to join and ${c} thousand shillings a week. For x weeks, Plan A is cheaper when ${linearText(a, b)} < ${linearText(c, d)}. Solve this inequality.` };
  },
  (build) => {
    const person = build.cast.person(); const place = build.cast.place();
    const per = build.rng.pick([5, 6, 8]); const load = build.rng.int(2, 6) * 5; const most = build.rng.int(4, 9);
    return { body: task(ineq([per, load], [0, per * most + load], '≤')), story: `A small lorry in ${place} can carry at most ${per * most + load} bags. ${person.name} has already loaded ${load} bags of cement and adds boxes of tiles that count as ${per} bags each. For x boxes, ${per}x + ${load} ≤ ${per * most + load}. Solve the inequality to find how many boxes can be added.` };
  },
  (build) => {
    const person = build.cast.person(); const place = build.cast.place();
    const score = build.rng.int(2, 4); const start = build.rng.int(5, 15); const target = start + score * build.rng.int(3, 8);
    return { body: task(ineq([score, start], [0, target], '≥')), story: `A netball team in ${place} has ${start} points. ${person.name}, the captain, says each win gives ${score} points and the team needs at least ${target} points to reach the final. For x wins, ${score}x + ${start} ≥ ${target}. Solve the inequality.` };
  },
  (build) => {
    const person = build.cast.person(); const place = build.cast.place();
    const value = checked(() => {
      const a = -build.rng.int(2, 5); const k = build.rng.int(-4, 4); const b = build.rng.int(-9, 9); const d = a * k + b;
      return ineq([a, b], [0, d], build.rng.pick(['<', '>'] as const));
    });
    return { body: task(value), story: `${person.name}, a learner in ${place}, solves an inequality where x has a negative coefficient: ${ineqText(value)}. When both sides are divided by a negative number, the inequality sign is reversed. Solve the inequality.` };
  },
  (build) => {
    const person = build.cast.person(); const place = build.cast.place();
    const value = checked(() => {
      const a = build.rng.int(2, 7); const c = build.rng.int(1, a - 1); const k = build.rng.int(-5, 6); const b = build.rng.int(-8, 8); const d = (a - c) * k + b;
      return ineq([a, b], [c, d], build.rng.pick(['<', '>', '≤', '≥'] as const));
    });
    return { body: task(value), story: `In a mathematics club in ${place}, ${person.name} writes an inequality on the board: ${ineqText(value)}. Collect the x terms on one side and the numbers on the other. Solve the inequality and show the answer on a number line.` };
  },
];

/* ---------- quadratics ---------- */

function quadraticOperation(build: Build): 'expand' | 'factorise' | 'solve' {
  return build.objectiveId.endsWith('ALG2-B') ? 'expand' : build.objectiveId.endsWith('ALG2-D') ? 'factorise' : 'solve';
}
function quadraticRoots(build: Build, index: number, operation: 'expand' | 'factorise' | 'solve'): [number, number] {
  const size = [6, 9, 12][build.level] ?? 9;
  if (operation !== 'expand' && index % 4 === 3) { const k = build.rng.int(2, size); return [k, -k]; }
  const first = build.rng.int(-size, size) || 1;
  let second = build.rng.int(-size, size) || -2;
  if (operation === 'expand' && build.level === 0) { second = -Math.abs(second); return [-Math.abs(first), second]; }
  return [first, second];
}
const QUADRATIC_STORIES = {
  expand: [
    (p: Parameters<Setting>[0], place: string, f: string) => `${p.name} plans a rectangular vegetable garden at a school in ${place}. Its sides, in metres, are written as the brackets in ${f}. Expanding the brackets gives the area as one expression. Expand ${f}.`,
    (p: Parameters<Setting>[0], place: string, f: string) => `A carpenter in ${place}, ${p.name}, is making a rectangular table top. The length and width, in centimetres, are the two brackets in ${f}. Multiply each term in the first bracket by each term in the second. Expand ${f}.`,
    (p: Parameters<Setting>[0], place: string, f: string) => `${p.name} is tiling a rectangular floor at a church in ${place}. The floor's sides are the brackets in ${f}. The area is length × width. Expand ${f} and collect like terms.`,
    (p: Parameters<Setting>[0], place: string, f: string) => `A poster for a school open day in ${place} is a rectangle. ${p.name} writes its sides as the brackets in ${f}. Expand ${f} to find an expression for its area.`,
    (p: Parameters<Setting>[0], place: string, f: string) => `${p.name} marks out a rectangular netball court in ${place}. The sides are given by ${f}. Expand the brackets to write the area as a single expression.`,
    (p: Parameters<Setting>[0], place: string, f: string) => `In an algebra lesson in ${place}, ${p.name} uses an area model: a rectangle split into four parts by the brackets in ${f}. Add the four parts to expand ${f}.`,
  ],
  factorise: [
    (p: Parameters<Setting>[0], place: string, q: string) => `The area of a rectangular plot of land in ${place} is ${q} square metres. ${p.name} wants expressions for its length and width. Factorise ${q}.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name}, a learner in ${place}, looks for two numbers that multiply to give the last term and add to give the middle coefficient. Use them to factorise ${q}.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `A rectangular fish pond in ${place} has area ${q} square metres. ${p.name} must find its sides as brackets. Factorise ${q}.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name} is checking a classmate's work in ${place}. The classmate expanded two brackets and got ${q}. Work backwards: factorise ${q}.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `A school in ${place} is building a rectangular stage with area ${q} square metres. ${p.name} needs the length and width. Factorise ${q}.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name} sorts quadratic expressions at a revision session in ${place}. One card shows ${q}. Factorise it completely.`,
  ],
  solve: [
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name} is solving a puzzle at a mathematics club in ${place}. The puzzle leads to the equation ${q} = 0. Solve the equation by factorising.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name} is designing a rectangular garden in ${place}. The width of the garden is x metres, and the design leads to the equation ${q} = 0. Solve the equation by factorising. A width cannot be negative, so only the positive solution gives the width of the garden.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name} kicks a ball up into the air during a game in ${place}. The ball lands x seconds after the kick, where ${q} = 0. Solve the equation by factorising. A time after the kick cannot be negative, so only the positive solution gives the time.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name}, a teacher in ${place}, writes ${q} = 0 on the board and asks for both solutions. Solve the equation by factorising.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `Two numbers in a riddle at a school in ${place} are the solutions of ${q} = 0. ${p.name} wants to find them. Solve the equation.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name}, a technician in ${place}, makes a frame for a solar panel. The width of the frame is x centimetres, and its measurements lead to ${q} = 0. Solve the equation by factorising. A width cannot be negative, so only the positive solution gives the width of the frame.`,
  ],
} as const;
/** Real-world "solve" stories measure a length or a time, so exactly one root may be positive. */
const PHYSICAL_SOLVE: ReadonlySet<unknown> = new Set([QUADRATIC_STORIES.solve[1], QUADRATIC_STORIES.solve[2], QUADRATIC_STORIES.solve[5]]);
function quadraticText(roots: readonly [number, number]): string { return answerOf({ skill: 'quadratic', operation: 'expand', roots: [roots[0], roots[1]] }).replace(/-/g, '−'); }
function factorsText(roots: readonly [number, number]): string { return answerOf({ skill: 'quadratic', operation: 'factorise', roots: [roots[0], roots[1]] }).replace(/-/g, '−'); }

/* ---------- builder ---------- */

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'mapping': {
      const { frame, ...value } = mappingTask(build, index);
      return { body: task(value), story: `${frame.intro(person, place)} Each pair is ${frame.pair}. The relation is ${pairsText(value.pairs)}. ${MAPPING_QUESTIONS[value.ask]}` };
    }
    case 'table-of-values': {
      const { value, frame } = lineTask(build);
      return { body: task(value), story: `${frame.story(person, place, value.gradient, value.intercept)} Copy and complete a table of values for x = ${value.xs.map((x) => (x < 0 ? `−${-x}` : x)).join(', ')}.` };
    }
    case 'linear-inequality': return pickFrame(build, 'inequality', INEQUALITY_STORIES)(build);
    case 'quadratic': {
      const operation = quadraticOperation(build);
      let roots = quadraticRoots(build, index, operation);
      const story = pickFrame(build, `quadratic-${operation}`, QUADRATIC_STORIES[operation]);
      if (PHYSICAL_SOLVE.has(story)) {
        const size = [6, 9, 12][build.level] ?? 9;
        const positive = build.rng.int(2, size); const negative = build.rng.int(1, size);
        roots = [positive, negative === positive ? -(positive + 1) : -negative];
      }
      return { body: task({ skill: 'quadratic', operation, roots }), story: story(person, place, operation === 'expand' ? factorsText(roots) : quadraticText(roots)) };
    }
    default: throw new Error(`No Senior 2 algebra builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

/** A whole-number allowance that differs from `needed` by at least `least` and by `low`–`high` per cent, either way. */
function nearby(build: Build, needed: number, least: number, low: number, high: number): number {
  const offset = Math.max(least, Math.round((needed * build.rng.int(low, high)) / 100));
  return needed + (needed - offset < 1 ? 1 : build.rng.pick([-1, 1])) * offset;
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'mapping': {
      if (build.objectiveId.endsWith('MAP-C')) {
        const functional = build.rng.chance(0.5);
        const pairs = relationPairs(build, [1, 6], [2, 9], functional);
        const repeated = pairs.find(([x], index) => pairs.findIndex(([other]) => other === x) !== index)?.[0] ?? 0;
        return { title: `Club choices in ${place}`, facts: pairs.flat(),
          situation: `At a secondary school in ${place}, ${person.name} records the clubs that some S2 learners joined. Each pair shows (learner number, club number): ${pairsText(pairs)}. The school says that each learner may join only one club. ${person.name} must decide whether the record follows this school rule.`,
          parts: [
            { body: open(`Arrow diagram: learner numbers in the first oval, club numbers in the second, with one arrow for each pair. ${functional ? 'Each learner has exactly one arrow.' : `Learner ${repeated} has two arrows.`}\nAward scores for every pair shown and labelled ovals.`), prompt: 'Draw an arrow diagram to represent the relation.' },
            { body: task({ skill: 'mapping', pairs, ask: 'function' }), prompt: 'Is the relation a function? Give a reason for your answer.' },
            { body: open(functional
              ? `From part (b), the relation is a function: each learner number is paired with exactly one club number.\nSo every learner is in only one club. The record follows the rule, and no pair needs to be removed.\nAward scores for linking the function idea to the rule and a clear conclusion.`
              : `From part (b), the relation is not a function: learner ${repeated} is paired with two club numbers.\nSo learner ${repeated} is in two clubs, and the record does not follow the rule. Remove one of learner ${repeated}'s pairs; then each learner is paired with exactly one club.\nAward scores for naming learner ${repeated}, a valid pair to remove and a clear conclusion.`),
              prompt: `Advise ${person.name} whether the record follows the school rule. If it does not, say which pair should be removed. Justify your answer.` },
          ] };
      }
      const pairs = relationPairs(build, [1, 7], [10, 30], true);
      const smallest = Math.min(...pairs.map(([, bags]) => bags));
      const minimum = smallest + build.rng.pick([-1, 1]) * build.rng.int(2, 4);
      const range: Extract<MathTask, { skill: 'mapping' }> = { skill: 'mapping', pairs, ask: 'range' };
      return { title: `Bags of maize in ${place}`, facts: [...pairs.flat(), minimum],
        situation: `${person.name} is the store keeper of a farmers' cooperative in ${place}. ${capitalise(person.he)} pairs each farmer's number with the number of bags of maize the farmer delivered: ${pairsText(pairs)}. A buyer will take the maize only if every farmer delivered at least ${minimum} bags. ${person.name} wants to know whether the buyer will take the maize.`,
        parts: [
          { body: open(`Arrow diagram from farmer numbers to bags, one arrow per pair.\nAward scores for every pair and labelled ovals.`), prompt: 'Draw an arrow diagram for the relation.' },
          { body: task({ skill: 'mapping', pairs, ask: 'domain' }), prompt: 'Write down the domain of the relation.' },
          { body: task(range), prompt: 'Write down the range of the relation.' },
          { body: open(`Range = ${answerOf(range)}. The smallest member of the range is ${smallest}.\n${smallest >= minimum
            ? `${smallest} ≥ ${minimum}, so every farmer delivered at least ${minimum} bags. The buyer will take the maize.`
            : `${smallest} < ${minimum}, so at least one farmer delivered fewer than ${minimum} bags. The buyer will not take the maize.`}\nAward scores for the smallest member of the range, the comparison with ${minimum} and clear advice.`),
            prompt: `Advise ${person.name} whether the buyer will take the maize. Support your advice using your answer to part (c).` },
        ] };
    }
    case 'table-of-values': {
      const fixed = build.rng.int(2, 5) * 1000; const perKm = build.rng.int(1, 3) * 500;
      const value: Extract<MathTask, { skill: 'table-of-values' }> = { skill: 'table-of-values', gradient: perKm / 500, intercept: fixed / 500, xs: [0, 2, 4, 6, 8] };
      const target = fixed + perKm * build.rng.int(5, 12);
      const passenger = build.cast.person();
      const km = build.rng.int(4, 10); const fare = fixed + perKm * km;
      const cash = fare + build.rng.pick([-1, 1]) * Math.max(500, Math.ceil((fare * build.rng.int(10, 20)) / 100 / 500) * 500);
      return { title: `Boda boda fares in ${place}`, facts: [fixed, perKm, km, cash],
        situation: `${person.name} rides a boda boda in ${place}. ${capitalise(person.he)} charges ${fmt(fixed)} shillings to start a trip and ${fmt(perKm)} shillings for each kilometre. Written in units of 500 shillings, the fare y for x kilometres is y = ${value.gradient}x + ${value.intercept}. ${passenger.name} needs a ride of ${km} km to a clinic and has only ${fmt(cash)} shillings. ${capitalise(passenger.he)} wants to know whether this is enough for the fare.`,
        parts: [
          { body: task(value), prompt: 'Complete a table of values of y for x = 0, 2, 4, 6 and 8.' },
          { body: open(`Plot the points (x, y) from part (a) and join them with a straight line. A scale such as 1 cm to 1 km and 1 cm to 1 unit of 500 shillings works.\nAward scores for a suitable scale, labelled axes, correct points and a ruled line.`), prompt: 'Draw the graph of the fare against the distance.' },
          { body: open(`Fare = ${fmt(fixed)} + ${fmt(perKm)} × distance. ${fmt(target)} − ${fmt(fixed)} = ${fmt(target - fixed)}; ${fmt(target - fixed)} ÷ ${fmt(perKm)} = ${(target - fixed) / perKm} km.\nAccept a value read from a correct graph.`), prompt: `A passenger pays ${fmt(target)} shillings. Use your graph to find how far the passenger travelled.` },
          { body: open(`Fare for ${km} km = ${fmt(fixed)} + ${fmt(perKm)} × ${km} = ${fmt(fixed)} + ${fmt(perKm * km)} = ${fmt(fare)} shillings.\n${cash >= fare
            ? `${fmt(cash)} ≥ ${fmt(fare)}, so the money is enough. ${passenger.name} will have ${fmt(cash - fare)} shillings left.`
            : `${fmt(cash)} < ${fmt(fare)}, so the money is not enough. ${passenger.name} needs ${fmt(fare - cash)} shillings more.`}\nAccept a fare read from a correct graph.\nAward scores for the fare, the comparison and clear advice.`),
            prompt: `Advise ${passenger.name} whether ${fmt(cash)} shillings is enough for the ride. Support your advice with calculations.` },
        ] };
    }
    case 'linear-inequality': {
      const price = build.rng.int(3, 8) * 1000; const fee = build.rng.int(2, 6) * 1000; const budget = fee + price * build.rng.int(5, 12) + build.rng.int(1, 2) * 500;
      const most = Math.floor((budget - fee) / price);
      const signed = most + build.rng.pick([-1, 1]) * build.rng.int(2, 4);
      const cost = price * signed + fee;
      const exact = ineq([price / 1000, fee / 1000], [0, fee / 1000 + (price / 1000) * most], '≤');
      return { title: `Planning a class trip in ${place}`, facts: [price, fee, budget, signed],
        situation: `The S2 class at a school in ${place} is planning a trip. Each learner pays a ticket of ${fmt(price)} shillings, and the class must also pay a parking fee of ${fmt(fee)} shillings. ${person.name}, the class treasurer, has ${fmt(budget)} shillings. ${signed} learners have signed up for the trip. ${person.name} must decide whether the money is enough for all of them.`,
        parts: [
          { body: open(`${price / 1000}x + ${fee / 1000} ≤ ${budget / 1000} (in thousands of shillings), or ${fmt(price)}x + ${fmt(fee)} ≤ ${fmt(budget)}.\nAward scores for the cost expression and the correct inequality sign.`), prompt: 'Let x be the number of learners. Write an inequality for the total cost.' },
          { body: task(exact), prompt: `Solve the inequality ${exact.left[0]}x + ${exact.left[1]} ≤ ${exact.right[1]}, which uses thousands of shillings.` },
          { body: open(`From part (b), x ≤ ${answerOf(exact).replace('x ≤ ', '')}, so at most ${most} learners can go.\nCost for ${signed} learners = ${fmt(price)} × ${signed} + ${fmt(fee)} = ${fmt(cost)} shillings.\n${signed <= most
            ? `${signed} ≤ ${most}, so the money is enough for all of them. ${fmt(budget)} − ${fmt(cost)} = ${fmt(budget - cost)} shillings will be left.`
            : `${signed} > ${most}, so the money is not enough. ${fmt(cost)} − ${fmt(budget)} = ${fmt(cost - budget)} shillings more is needed, or only ${most} learners can go.`}\nAward scores for a whole number of learners, the comparison with ${signed} and clear advice.`),
            prompt: `Advise ${person.name} whether the money is enough for all ${signed} learners. Support your advice with calculations.` },
        ] };
    }
    case 'quadratic': {
      const width = build.rng.int(4, 12); const extra = build.rng.int(2, 6);
      const area = width * (width + extra);
      const operation = quadraticOperation(build);
      const roots: [number, number] = [width, -(width + extra)];
      const main = task({ skill: 'quadratic', operation, roots });
      if (operation === 'expand') {
        const p = build.rng.int(2, 6); const q = build.rng.int(3, 9); const x = build.rng.int(5, 12);
        const increase = (p + q) * x + p * q;
        const cover = nearby(build, increase, 2, 8, 15);
        return { title: `A garden with a path in ${place}`, facts: [p, q, x, cover],
          situation: `${person.name} has a square vegetable garden of side x metres at a school in ${place}. ${capitalise(person.he)} plans to make it ${q} metres longer and ${p} metres wider, to make room for a path. The garden now measures ${x} m by ${x} m. ${capitalise(person.he)} has manure for ${cover} square metres of new ground and wants to know whether this will cover all the extra ground.`,
          parts: [
            { body: open(`Length = (x + ${q}) m and width = (x + ${p}) m.\nAward scores for both expressions with units.`), prompt: 'Write expressions for the new length and the new width.' },
            { body: task({ skill: 'quadratic', operation: 'expand', roots: [-p, -q] }), prompt: 'Find an expression for the new area by expanding the brackets.' },
            { body: open(`New area − old area = (x^2 + ${p + q}x + ${p * q}) − x^2 = ${p + q}x + ${p * q} square metres.\nAward scores for subtracting x^2 and simplifying.`), prompt: 'By how much has the area increased? Give your answer as an expression in x.' },
            { body: open(`Extra area = ${p + q} × ${x} + ${p * q} = ${(p + q) * x} + ${p * q} = ${increase} m².\nCheck: (${x} + ${q})(${x} + ${p}) − ${x}^2 = ${(x + q) * (x + p)} − ${x * x} = ${increase} m².\n${cover >= increase
              ? `${cover} ≥ ${increase}, so the manure is enough. It will cover ${cover - increase} m² more than needed.`
              : `${cover} < ${increase}, so the manure is not enough. ${increase - cover} m² of new ground will have no manure.`}\nAward scores for substituting x = ${x}, the comparison with ${cover} and clear advice.`),
              prompt: `Advise ${person.name} whether the manure will cover all the extra ground. Support your advice with calculations.` },
          ] };
      }
      const perimeter = 2 * (2 * width + extra);
      const wire = nearby(build, perimeter, 2, 6, 12);
      return { title: `A rectangular plot in ${place}`, facts: [extra, area, wire],
        situation: `A farmer in ${place}, ${person.name}, has a rectangular plot. Its length is ${extra} metres more than its width, and its area is ${area} square metres. ${capitalise(person.he)} has ${wire} metres of fencing wire and wants to know whether it is enough to go once round the plot.`,
        parts: [
          { body: open(`Width x m, length (x + ${extra}) m. x(x + ${extra}) = ${area}, so x^2 + ${extra}x − ${area} = 0.\nAward scores for the expressions and the equation set equal to zero.`), prompt: 'Let the width be x metres. Form an equation in x for the area of the plot, and write it with zero on one side.' },
          { body: main, prompt: operation === 'factorise' ? 'Factorise the quadratic expression in your equation from part (a).' : 'Solve your equation from part (a).' },
          { body: open(`The solutions are x = ${width} and x = −${width + extra}. A width cannot be negative, so the width is ${width} m and the length is ${width + extra} m.\nCheck: ${width} × ${width + extra} = ${area}.\nAward scores for rejecting the negative value with a reason.`), prompt: 'Find the width and the length of the plot. Explain why one solution is rejected.' },
          { body: open(`Distance round the plot = 2 × (${width} + ${width + extra}) = ${perimeter} m.\n${wire >= perimeter
            ? `${wire} ≥ ${perimeter}, so the wire is enough. ${wire - perimeter} m will be left.`
            : `${wire} < ${perimeter}, so the wire is not enough. ${person.name} needs ${perimeter - wire} m more.`}\nAward scores for the distance round the plot, the comparison with ${wire} and clear advice.`),
            prompt: `Advise ${person.name} whether the wire is enough to fence the plot. Support your advice with calculations.` },
        ] };
    }
    default: throw new Error(`No Senior 2 algebra builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

/** A second, clearly different scenario for each outcome that `extended` handles. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'mapping': {
      if (build.objectiveId.endsWith('MAP-C')) {
        const homes = relationPairs(build, [1, 6], [1, 9], true);
        const sports = relationPairs(build, [1, 6], [1, 5], false);
        const repeated = sports.find(([x], index) => sports.findIndex(([other]) => other === x) !== index)?.[0] ?? 0;
        return { title: `Learners' records in ${place}`, facts: [...new Set([...homes.flat(), ...sports.flat()])],
          situation: `${person.name}, a teacher at a school in ${place}, keeps two records for a group of learners, numbered 1 to 6. Relation H pairs each learner with the number of the district where the learner lives: ${pairsText(homes)}. Relation S pairs each learner with the number of a sport the learner plays: ${pairsText(sports)}. The school will print one card for each learner, showing a single number taken from one of the two records. ${person.name} must decide which record to use.`,
          parts: [
            { body: task({ skill: 'mapping', pairs: homes, ask: 'function' }), prompt: 'Is relation H a function? Give a reason for your answer.' },
            { body: task({ skill: 'mapping', pairs: sports, ask: 'function' }), prompt: 'Is relation S a function? Give a reason for your answer.' },
            { body: open(`H is a function: each learner lives in exactly one district, so each card would show one number. S is not a function: learner ${repeated} is paired with two sports, because a learner can play more than one sport, so that card would need two numbers.\n${person.name} should use record H.\nAward scores for a reason about each relation that uses the real situation and a clear choice.`),
              prompt: `Which record should ${person.name} use for the cards? Justify your answer using the situation.` },
          ] };
      }
      const pairs = relationPairs(build, [1, 7], [3, 25], true);
      const busiest = pairs.reduce((best, pair) => (pair[1] > best[1] ? pair : best));
      const offset = build.rng.int(2, 4);
      const limit = busiest[1] + (busiest[1] - offset < 2 ? 1 : build.rng.pick([-1, 1])) * offset;
      const busyDays = pairs.filter(([, babies]) => babies > limit).map(([day]) => day);
      return { title: `Immunisation days in ${place}`, facts: [...pairs.flat(), limit],
        situation: `${person.name}, a nurse at a health centre in ${place}, records an immunisation week. Each pair shows (day number, number of babies immunised): ${pairsText(pairs)}. Next week is expected to be the same. The district sends an extra nurse for any day with more than ${limit} babies, but only when the health centre asks. ${person.name} must decide whether to ask for an extra nurse.`,
        parts: [
          { body: task({ skill: 'mapping', pairs, ask: 'range' }), prompt: 'Write down the range of the relation.' },
          { body: task({ skill: 'mapping', pairs, ask: 'domain' }), prompt: 'Write down the domain of the relation.' },
          { body: open(`The largest member of the range is ${busiest[1]}, paired with day ${busiest[0]}.\n${busyDays.length
            ? `${busiest[1]} > ${limit}, so ${person.name} should ask for an extra nurse. Day${busyDays.length === 1 ? '' : 's'} with more than ${limit} babies: ${busyDays.join(', ')}.`
            : `${busiest[1]} < ${limit}, so no day has more than ${limit} babies. ${person.name} should not ask for an extra nurse.`}\nAward scores for using the range, the comparison with ${limit} and a clear decision.`),
            prompt: `Should ${person.name} ask the district for an extra nurse next week? If so, for which day or days? Justify your answer.` },
        ] };
    }
    case 'table-of-values': {
      const perDay = build.rng.int(2, 3); const days = build.rng.int(3, Math.floor(10 / perDay)); const full = perDay * days;
      const value: Extract<MathTask, { skill: 'table-of-values' }> = { skill: 'table-of-values', gradient: -perDay, intercept: full, xs: Array.from({ length: days + 1 }, (_, x) => x) };
      const delivery = build.rng.chance(0.5) ? days - 2 : days + build.rng.int(2, 3);
      return { title: `A water tank in ${place}`, facts: [full, perDay, delivery],
        situation: `A water tank at a boarding school in ${place} holds ${fmt(full * 100)} litres, which is ${full} hundred litres. ${person.name}, the school bursar, notes that ${fmt(perDay * 100)} litres (${perDay} hundred litres) are used each day and none is added. After x days, the water left in hundreds of litres is y = ${linearText(-perDay, full)}. The next water delivery will come in ${delivery} day${delivery === 1 ? '' : 's'}. ${person.name} must decide whether to order an earlier delivery.`,
        parts: [
          { body: task(value), prompt: `Complete a table of values of y for x = ${value.xs.join(', ')}.` },
          { body: open(`Plot the points (x, y) from part (a) and join them with a straight line that slopes down. A scale such as 2 cm to 1 day and 1 cm to 1 hundred litres works.\nAward scores for labelled axes, a suitable scale, correct points and a ruled line.`), prompt: 'Draw the graph of the water left against the number of days.' },
          { body: open(`y = 0 when ${perDay}x = ${full}, so x = ${days}. The tank is empty after ${days} days, where the line meets the x-axis.\nAccept a value read from a correct graph.`), prompt: 'After how many days will the tank be empty? Explain how your graph shows this.' },
          { body: open(`From part (c), the tank is empty after ${days} days. The delivery comes after ${delivery} day${delivery === 1 ? '' : 's'}.\n${delivery < days
            ? `${delivery} < ${days}, so the delivery comes before the tank is empty. Water left then: y = ${full} − ${perDay} × ${delivery} = ${full - perDay * delivery} hundred litres. ${person.name} does not need an earlier delivery.`
            : `${delivery} > ${days}, so the tank is empty ${delivery - days} days before the delivery comes. ${person.name} should order an earlier delivery.`}\nAward scores for using the time from part (c), the comparison with ${delivery} and a clear decision.`),
            prompt: `Should ${person.name} order an earlier delivery? Give a reason based on your calculations.` },
        ] };
    }
    case 'linear-inequality': {
      const weekly = build.rng.int(2, 6); const start = build.rng.int(5, 20); const weeks = build.rng.int(5, 12); const target = start + weekly * weeks;
      const deadline = weeks + build.rng.pick([-1, 1]) * build.rng.int(2, 3);
      const saved = (start + weekly * deadline) * 1000;
      const exact = ineq([weekly, start], [0, target], '≥');
      return { title: `Saving for school fees in ${place}`, facts: [weekly * 1000, start * 1000, target * 1000, deadline],
        situation: `${person.name} sells chapati in ${place} to raise money for school fees. ${capitalise(person.he)} has already saved ${fmt(start * 1000)} shillings and saves another ${fmt(weekly * 1000)} shillings every week. The fees are ${fmt(target * 1000)} shillings and must be paid when school opens in ${deadline} weeks. ${person.name} wants to know whether ${person.he} will have the fees in time.`,
        parts: [
          { body: open(`${weekly}x + ${start} ≥ ${target} (in thousands of shillings), or ${fmt(weekly * 1000)}x + ${fmt(start * 1000)} ≥ ${fmt(target * 1000)}.\nAward scores for the savings expression and the sign "at least" (≥).`), prompt: 'Let x be the number of weeks. Write an inequality to show that the savings are enough for the fees.' },
          { body: task(exact), prompt: `Solve the inequality ${weekly}x + ${start} ≥ ${target}, which uses thousands of shillings.` },
          { body: open(`From part (b), x ≥ ${weeks}, so ${person.name} must save for at least ${weeks} weeks.\nSavings after ${deadline} weeks = ${fmt(start * 1000)} + ${fmt(weekly * 1000)} × ${deadline} = ${fmt(saved)} shillings.\n${deadline >= weeks
            ? `${deadline} ≥ ${weeks}, and ${fmt(saved)} ≥ ${fmt(target * 1000)}, so ${person.he} will have the fees in time.`
            : `${deadline} < ${weeks}, and ${fmt(saved)} < ${fmt(target * 1000)}, so ${person.he} will be ${fmt(target * 1000 - saved)} shillings short when school opens.`}\nAward scores for a whole number of weeks, the comparison with ${deadline} weeks and clear advice.`),
            prompt: `Advise ${person.name} whether ${person.he} will have the fees when school opens. Support your advice with calculations.` },
        ] };
    }
    case 'quadratic': {
      const operation = quadraticOperation(build);
      if (operation === 'expand') {
        const p = build.rng.int(3, 9); const q = build.rng.int(1, p - 1); const x = build.rng.int(60, 120);
        const perimeter = 2 * ((x + p) + (x - q));
        const lace = nearby(build, perimeter, 4, 6, 12);
        return { title: `A tablecloth in ${place}`, facts: [p, q, x, lace],
          situation: `${person.name}, a tailor in ${place}, makes a rectangular tablecloth for a table that is x cm wide. The cloth is ${p} cm longer than x and ${q} cm shorter than x, so its sides are (x + ${p}) cm and (x − ${q}) cm. The customer's table is ${x} cm wide. ${person.name} has ${lace} cm of lace to sew round the edge of the cloth and is not sure whether it is enough.`,
          parts: [
            { body: task({ skill: 'quadratic', operation: 'expand', roots: [-p, q] }), prompt: `Expand (x + ${p})(x − ${q}) to find an expression for the area of the cloth.` },
            { body: open(`Area = ${x * x} + ${p - q} × ${x} − ${p * q} = ${(x + p) * (x - q)} cm². Check: (${x} + ${p})(${x} − ${q}) = ${x + p} × ${x - q} = ${(x + p) * (x - q)} cm².\nAward scores for correct substitution and the unit.`), prompt: `Find the area of the cloth when x = ${x}. Check your answer using the brackets.` },
            { body: open(`The cloth is (x + ${p}) − (x − ${q}) = ${p + q} cm longer than it is wide, whatever the value of x.\nAward scores for subtracting the expressions and a clear conclusion.`), prompt: 'How much longer than its width is the cloth? Explain why the answer does not depend on x.' },
            { body: open(`Length = ${x} + ${p} = ${x + p} cm; width = ${x} − ${q} = ${x - q} cm.\nDistance round the edge = 2 × (${x + p} + ${x - q}) = ${perimeter} cm.\n${lace >= perimeter
              ? `${lace} ≥ ${perimeter}, so the lace is enough. ${lace - perimeter} cm will be left.`
              : `${lace} < ${perimeter}, so the lace is not enough. ${person.name} needs ${perimeter - lace} cm more.`}\nAward scores for the distance round the edge, the comparison with ${lace} and clear advice.`),
              prompt: `Advise ${person.name} whether the lace is long enough to go round the edge of the cloth. Support your advice with calculations.` },
          ] };
      }
      const rows = build.rng.int(6, 20); const extra = build.rng.int(2, 8); const chairs = rows * (rows + extra);
      const perRow = rows + extra;
      const room = perRow + build.rng.pick([-1, 1]) * build.rng.int(2, 4);
      const main = task({ skill: 'quadratic', operation, roots: [rows, -(rows + extra)] });
      return { title: `Chairs in a hall in ${place}`, facts: [extra, chairs, room],
        situation: `${person.name} plans to arrange chairs in a school hall in ${place} for a prize-giving day. Each row will have ${extra} more chairs than there are rows, and there will be ${chairs} chairs in total. The hall is wide enough for at most ${room} chairs in one row. ${person.name} wants to know whether this plan will fit in the hall.`,
        parts: [
          { body: open(`x rows of (x + ${extra}) chairs: x(x + ${extra}) = ${chairs}, so x^2 + ${extra}x − ${chairs} = 0.\nAward scores for the product and the equation set equal to zero.`), prompt: 'Let the number of rows be x. Form an equation in x for the number of chairs, and write it with zero on one side.' },
          { body: main, prompt: operation === 'factorise' ? 'Factorise the quadratic expression in your equation from part (a).' : 'Solve your equation from part (a).' },
          { body: open(`x = ${rows} or x = −${rows + extra}. The number of rows cannot be negative, so there are ${rows} rows of ${rows + extra} chairs. Check: ${rows} × ${rows + extra} = ${chairs}.\nAward scores for rejecting the negative value with a reason and the check.`), prompt: 'How many rows are there, and how many chairs are in each row? Explain why one value of x is rejected.' },
          { body: open(`From part (c), each row has ${perRow} chairs.\n${perRow <= room
            ? `${perRow} ≤ ${room}, so each row fits across the hall, with space for ${room - perRow} more chairs in each row.`
            : `${perRow} > ${room}, so each row is ${perRow - room} chairs too wide for the hall. ${person.name} should change the plan, for example to more rows with fewer chairs in each.`}\nAward scores for the chairs in one row, the comparison with ${room} and clear advice.`),
            prompt: `Advise ${person.name} whether the rows will fit across the hall. Support your advice with calculations.` },
        ] };
    }
    default: throw new Error(`No Senior 2 algebra builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

export const s2AlgebraBuilder: TopicBuilder = { guided, extended, extendedAlt };
