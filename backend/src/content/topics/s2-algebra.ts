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
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name} is solving a puzzle at a mathematics club in ${place}. The puzzle leads to the equation ${q} = 0. Factorise, then use the fact that if two factors multiply to 0, one of them is 0. Solve the equation.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `The design for a rectangular garden in ${place} leads ${p.name} to the equation ${q} = 0. Solve the equation by factorising.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `A ball thrown in a game in ${place} follows a path that gives ${p.name} the equation ${q} = 0. Solve it by factorising.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `${p.name}, a teacher in ${place}, writes ${q} = 0 on the board and asks for both solutions. Solve the equation by factorising.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `Two numbers in a riddle at a school in ${place} are the solutions of ${q} = 0. ${p.name} wants to find them. Solve the equation.`,
    (p: Parameters<Setting>[0], place: string, q: string) => `The dimensions of a solar panel frame lead ${p.name}, a technician in ${place}, to ${q} = 0. Solve the equation by factorising.`,
  ],
} as const;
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
      const roots = quadraticRoots(build, index, operation);
      const story = pickFrame(build, `quadratic-${operation}`, QUADRATIC_STORIES[operation]);
      return { body: task({ skill: 'quadratic', operation, roots }), story: story(person, place, operation === 'expand' ? factorsText(roots) : quadraticText(roots)) };
    }
    default: throw new Error(`No Senior 2 algebra builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'mapping': {
      if (build.objectiveId.endsWith('MAP-C')) {
        const pairs = relationPairs(build, [1, 6], [2, 9], false);
        const repeated = pairs.find(([x], index) => pairs.findIndex(([other]) => other === x) !== index)?.[0] ?? 0;
        return { title: `Club choices in ${place}`, facts: pairs.flat(),
          situation: `At a secondary school in ${place}, ${person.name} records the clubs that some S2 learners joined. Each pair shows (learner number, club number): ${pairsText(pairs)}.`,
          parts: [
            { body: open(`Arrow diagram: learner numbers in the first oval, club numbers in the second, with one arrow for each pair. Learner ${repeated} has two arrows.\nAward scores for every pair shown and labelled ovals.`), prompt: 'Draw an arrow diagram to represent the relation.' },
            { body: task({ skill: 'mapping', pairs, ask: 'function' }), prompt: 'Is the relation a function? Give a reason for your answer.' },
            { body: open(`Remove one of learner ${repeated}'s pairs, so each learner is paired with exactly one club. Any answer that leaves every input with one output is correct.\nAward scores for a valid change and a clear reason.`), prompt: 'Which pair would you remove so that the relation becomes a function? Explain.' },
          ] };
      }
      const pairs = relationPairs(build, [1, 7], [10, 30], true);
      return { title: `Bags of maize in ${place}`, facts: pairs.flat(),
        situation: `${person.name} is the store keeper of a farmers' cooperative in ${place}. ${capitalise(person.he)} pairs each farmer's number with the number of bags of maize the farmer delivered: ${pairsText(pairs)}.`,
        parts: [
          { body: open(`Arrow diagram from farmer numbers to bags, one arrow per pair.\nAward scores for every pair and labelled ovals.`), prompt: 'Draw an arrow diagram for the relation.' },
          { body: task({ skill: 'mapping', pairs, ask: 'domain' }), prompt: 'Write down the domain of the relation.' },
          { body: task({ skill: 'mapping', pairs, ask: 'range' }), prompt: 'Write down the range of the relation.' },
        ] };
    }
    case 'table-of-values': {
      const fixed = build.rng.int(2, 5) * 1000; const perKm = build.rng.int(1, 3) * 500;
      const value: Extract<MathTask, { skill: 'table-of-values' }> = { skill: 'table-of-values', gradient: perKm / 500, intercept: fixed / 500, xs: [0, 2, 4, 6, 8] };
      const target = fixed + perKm * build.rng.int(5, 12);
      return { title: `Boda boda fares in ${place}`, facts: [fixed, perKm],
        situation: `${person.name} rides a boda boda in ${place}. ${capitalise(person.he)} charges ${fmt(fixed)} shillings to start a trip and ${fmt(perKm)} shillings for each kilometre. Written in units of 500 shillings, the fare y for x kilometres is y = ${value.gradient}x + ${value.intercept}.`,
        parts: [
          { body: task(value), prompt: 'Complete a table of values of y for x = 0, 2, 4, 6 and 8.' },
          { body: open(`Plot the points (x, y) from part (a) and join them with a straight line. A scale such as 1 cm to 1 km and 1 cm to 1 unit of 500 shillings works.\nAward scores for a suitable scale, labelled axes, correct points and a ruled line.`), prompt: 'Draw the graph of the fare against the distance.' },
          { body: open(`Fare = ${fmt(fixed)} + ${fmt(perKm)} × distance. ${fmt(target)} − ${fmt(fixed)} = ${fmt(target - fixed)}; ${fmt(target - fixed)} ÷ ${fmt(perKm)} = ${(target - fixed) / perKm} km.\nAccept a value read from a correct graph.`), prompt: `A passenger pays ${fmt(target)} shillings. Use your graph to find how far the passenger travelled.` },
        ] };
    }
    case 'linear-inequality': {
      const price = build.rng.int(3, 8) * 1000; const fee = build.rng.int(2, 6) * 1000; const budget = fee + price * build.rng.int(5, 12) + build.rng.int(1, 2) * 500;
      const most = Math.floor((budget - fee) / price);
      const exact = ineq([price / 1000, fee / 1000], [0, fee / 1000 + (price / 1000) * most], '≤');
      return { title: `Planning a class trip in ${place}`, facts: [price, fee, budget],
        situation: `The S2 class at a school in ${place} is planning a trip. Each learner pays a ticket of ${fmt(price)} shillings, and the class must also pay a parking fee of ${fmt(fee)} shillings. ${person.name}, the class treasurer, has ${fmt(budget)} shillings.`,
        parts: [
          { body: open(`${price / 1000}x + ${fee / 1000} ≤ ${budget / 1000} (in thousands of shillings), or ${fmt(price)}x + ${fmt(fee)} ≤ ${fmt(budget)}.\nAward scores for the cost expression and the correct inequality sign.`), prompt: 'Let x be the number of learners. Write an inequality for the total cost.' },
          { body: task(exact), prompt: `Solve the inequality ${exact.left[0]}x + ${exact.left[1]} ≤ ${exact.right[1]}, which uses thousands of shillings.` },
          { body: open(`From part (b), x ≤ ${answerOf(exact).replace('x ≤ ', '')}. The greatest number of learners is ${most}. Money left = ${fmt(budget)} − (${fmt(price)} × ${most} + ${fmt(fee)}) = ${fmt(budget - price * most - fee)} shillings.\nAward scores for a whole number of learners and a reason.`), prompt: `What is the greatest number of learners that can go? Explain your answer to ${person.name}.` },
        ] };
    }
    case 'quadratic': {
      const width = build.rng.int(4, 12); const extra = build.rng.int(2, 6);
      const area = width * (width + extra);
      const operation = quadraticOperation(build);
      const roots: [number, number] = [width, -(width + extra)];
      const main = task({ skill: 'quadratic', operation, roots });
      if (operation === 'expand') {
        const p = build.rng.int(2, 6); const q = build.rng.int(3, 9);
        return { title: `A garden with a path in ${place}`, facts: [p, q],
          situation: `${person.name} is planning a square vegetable garden of side x metres at a school in ${place}. The garden will be made longer by ${q} metres and wider by ${p} metres, to make room for a path.`,
          parts: [
            { body: open(`Length = (x + ${q}) m and width = (x + ${p}) m.\nAward scores for both expressions with units.`), prompt: 'Write expressions for the new length and the new width.' },
            { body: task({ skill: 'quadratic', operation: 'expand', roots: [-p, -q] }), prompt: 'Find an expression for the new area by expanding the brackets.' },
            { body: open(`New area − old area = (x^2 + ${p + q}x + ${p * q}) − x^2 = ${p + q}x + ${p * q} square metres.\nAward scores for subtracting x^2 and simplifying.`), prompt: 'By how much has the area increased? Give your answer as an expression in x.' },
          ] };
      }
      return { title: `A rectangular plot in ${place}`, facts: [extra, area],
        situation: `A farmer in ${place}, ${person.name}, has a rectangular plot. Its length is ${extra} metres more than its width, and its area is ${area} square metres.`,
        parts: [
          { body: open(`Width x m, length (x + ${extra}) m. x(x + ${extra}) = ${area}, so x^2 + ${extra}x − ${area} = 0.\nAward scores for the expressions and the equation set equal to zero.`), prompt: 'Let the width be x metres. Show that x^2 + ' + extra + 'x − ' + area + ' = 0.' },
          { body: main, prompt: operation === 'factorise' ? `Factorise x^2 + ${extra}x − ${area}.` : `Solve the equation x^2 + ${extra}x − ${area} = 0.` },
          { body: open(`The solutions are x = ${width} and x = −${width + extra}. A width cannot be negative, so the width is ${width} m and the length is ${width + extra} m.\nCheck: ${width} × ${width + extra} = ${area}.\nAward scores for rejecting the negative value with a reason.`), prompt: 'Find the width and the length of the plot. Explain why one solution is rejected.' },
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
          situation: `${person.name}, a teacher at a school in ${place}, keeps two records for a group of learners, numbered 1 to 6. Relation H pairs each learner with the number of the district where the learner lives: ${pairsText(homes)}. Relation S pairs each learner with the number of a sport the learner plays: ${pairsText(sports)}.`,
          parts: [
            { body: task({ skill: 'mapping', pairs: homes, ask: 'function' }), prompt: 'Is relation H a function? Give a reason for your answer.' },
            { body: task({ skill: 'mapping', pairs: sports, ask: 'function' }), prompt: 'Is relation S a function? Give a reason for your answer.' },
            { body: open(`H is a function: each learner lives in exactly one district. S is not a function: learner ${repeated} is paired with two sports, because a learner can play more than one sport.\nAward scores for a reason about each relation that uses the real situation.`), prompt: 'Explain, using the situation, why one relation is a function and the other is not.' },
          ] };
      }
      const pairs = relationPairs(build, [1, 7], [3, 25], true);
      const busiest = pairs.reduce((best, pair) => (pair[1] > best[1] ? pair : best));
      return { title: `Immunisation days in ${place}`, facts: pairs.flat(),
        situation: `${person.name}, a nurse at a health centre in ${place}, records an immunisation week. Each pair shows (day number, number of babies immunised): ${pairsText(pairs)}.`,
        parts: [
          { body: task({ skill: 'mapping', pairs, ask: 'range' }), prompt: 'Write down the range of the relation.' },
          { body: task({ skill: 'mapping', pairs, ask: 'domain' }), prompt: 'Write down the domain of the relation.' },
          { body: open(`The largest member of the range is ${busiest[1]}, paired with day ${busiest[0]}, so day ${busiest[0]} was the busiest.\nAward scores for using the range and naming the matching day.`), prompt: 'On which day were the most babies immunised? Explain how the range helps you.' },
        ] };
    }
    case 'table-of-values': {
      const perDay = build.rng.int(2, 3); const days = build.rng.int(3, Math.floor(10 / perDay)); const full = perDay * days;
      const value: Extract<MathTask, { skill: 'table-of-values' }> = { skill: 'table-of-values', gradient: -perDay, intercept: full, xs: Array.from({ length: days + 1 }, (_, x) => x) };
      return { title: `A water tank in ${place}`, facts: [full, perDay],
        situation: `A water tank at a boarding school in ${place} holds ${fmt(full * 100)} litres, which is ${full} hundred litres. ${person.name}, the school bursar, notes that ${fmt(perDay * 100)} litres (${perDay} hundred litres) are used each day and none is added. After x days, the water left in hundreds of litres is y = ${linearText(-perDay, full)}.`,
        parts: [
          { body: task(value), prompt: `Complete a table of values of y for x = ${value.xs.join(', ')}.` },
          { body: open(`Plot the points (x, y) from part (a) and join them with a straight line that slopes down. A scale such as 2 cm to 1 day and 1 cm to 1 hundred litres works.\nAward scores for labelled axes, a suitable scale, correct points and a ruled line.`), prompt: 'Draw the graph of the water left against the number of days.' },
          { body: open(`y = 0 when ${perDay}x = ${full}, so x = ${days}. The tank is empty after ${days} days, where the line meets the x-axis.\nAccept a value read from a correct graph.`), prompt: 'After how many days will the tank be empty? Explain how your graph shows this.' },
        ] };
    }
    case 'linear-inequality': {
      const weekly = build.rng.int(2, 6); const start = build.rng.int(5, 20); const weeks = build.rng.int(5, 12); const target = start + weekly * weeks;
      const exact = ineq([weekly, start], [0, target], '≥');
      return { title: `Saving for school fees in ${place}`, facts: [weekly * 1000, start * 1000, target * 1000],
        situation: `${person.name} sells chapati in ${place} to raise money for school fees. ${capitalise(person.he)} has already saved ${fmt(start * 1000)} shillings and saves another ${fmt(weekly * 1000)} shillings every week. The fees are ${fmt(target * 1000)} shillings.`,
        parts: [
          { body: open(`${weekly}x + ${start} ≥ ${target} (in thousands of shillings), or ${fmt(weekly * 1000)}x + ${fmt(start * 1000)} ≥ ${fmt(target * 1000)}.\nAward scores for the savings expression and the sign "at least" (≥).`), prompt: 'Let x be the number of weeks. Write an inequality to show that the savings are enough for the fees.' },
          { body: task(exact), prompt: `Solve the inequality ${weekly}x + ${start} ≥ ${target}, which uses thousands of shillings.` },
          { body: open(`From part (b), x ≥ ${weeks}. The smallest number of weeks is ${weeks}. Savings then = ${fmt(start * 1000)} + ${fmt(weekly * 1000)} × ${weeks} = ${fmt(target * 1000)} shillings, exactly the fees.\nAward scores for a whole number of weeks and a check.`), prompt: `What is the smallest number of weeks ${person.name} must save? Check your answer.` },
        ] };
    }
    case 'quadratic': {
      const operation = quadraticOperation(build);
      if (operation === 'expand') {
        const p = build.rng.int(3, 9); const q = build.rng.int(1, p - 1); const x = build.rng.int(q + 5, q + 20);
        return { title: `A tablecloth in ${place}`, facts: [p, q],
          situation: `${person.name}, a tailor in ${place}, makes a rectangular tablecloth for a table that is x cm wide. The cloth is ${p} cm longer than x and ${q} cm shorter than x, so its sides are (x + ${p}) cm and (x − ${q}) cm.`,
          parts: [
            { body: task({ skill: 'quadratic', operation: 'expand', roots: [-p, q] }), prompt: `Expand (x + ${p})(x − ${q}) to find an expression for the area of the cloth.` },
            { body: open(`Area = ${x * x} + ${p - q} × ${x} − ${p * q} = ${(x + p) * (x - q)} cm². Check: (${x} + ${p})(${x} − ${q}) = ${x + p} × ${x - q} = ${(x + p) * (x - q)} cm².\nAward scores for correct substitution and the unit.`), prompt: `Find the area of the cloth when x = ${x}. Check your answer using the brackets.` },
            { body: open(`The cloth is (x + ${p}) − (x − ${q}) = ${p + q} cm longer than it is wide, whatever the value of x.\nAward scores for subtracting the expressions and a clear conclusion.`), prompt: 'How much longer than its width is the cloth? Explain why the answer does not depend on x.' },
          ] };
      }
      const rows = build.rng.int(6, 20); const extra = build.rng.int(2, 8); const chairs = rows * (rows + extra);
      const main = task({ skill: 'quadratic', operation, roots: [rows, -(rows + extra)] });
      return { title: `Chairs in a hall in ${place}`, facts: [extra, chairs],
        situation: `${person.name} arranges chairs in a school hall in ${place} for a prize-giving day. Each row has ${extra} more chairs than there are rows, and there are ${chairs} chairs in total.`,
        parts: [
          { body: open(`x rows of (x + ${extra}) chairs: x(x + ${extra}) = ${chairs}, so x^2 + ${extra}x − ${chairs} = 0.\nAward scores for the product and the equation set equal to zero.`), prompt: `Let the number of rows be x. Show that x^2 + ${extra}x − ${chairs} = 0.` },
          { body: main, prompt: operation === 'factorise' ? `Factorise x^2 + ${extra}x − ${chairs}.` : `Solve the equation x^2 + ${extra}x − ${chairs} = 0.` },
          { body: open(`x = ${rows} or x = −${rows + extra}. The number of rows cannot be negative, so there are ${rows} rows of ${rows + extra} chairs. Check: ${rows} × ${rows + extra} = ${chairs}.\nAward scores for rejecting the negative value with a reason and the check.`), prompt: 'How many rows are there, and how many chairs are in each row? Explain why one value of x is rejected.' },
        ] };
    }
    default: throw new Error(`No Senior 2 algebra builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

export const s2AlgebraBuilder: TopicBuilder = { guided, extended, extendedAlt };
