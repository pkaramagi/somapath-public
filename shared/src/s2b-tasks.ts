import { z } from 'zod';

/**
 * More Senior 2 calculations: vectors, relations, graphs, indices, inequality notation, similarity,
 * circles, rotation, length and area, solids and sets. Every answer and its working is derived here.
 * Answers use ASCII minus; working uses the printed minus sign.
 */

const Int = (low: number, high: number) => z.int().min(low).max(high);
const Pair = z.tuple([Int(-20, 20), Int(-20, 20)]);
const minus = (value: number) => (value < 0 ? `−${Math.abs(value)}` : String(value));
const bracket = (value: number) => (value < 0 ? `(${minus(value)})` : String(value));
const signed = (value: number) => `${value < 0 ? '−' : '+'} ${Math.abs(value)}`;
const pointText = ([x, y]: readonly number[]) => `(${minus(x ?? 0)}, ${minus(y ?? 0)})`;
const vectorText = ([x, y]: readonly number[]) => `(${minus(x ?? 0)} over ${minus(y ?? 0)})`;
const vectorAnswer = ([x, y]: readonly number[]) => `(${x} over ${y})`;
const linear = (m: number, c: number) => `${m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '−x' : `${minus(m)}x`}${m === 0 ? minus(c) : c === 0 ? '' : ` ${signed(c)}`}`;

export const QUANTITIES = { speed: 'scalar', velocity: 'vector', mass: 'scalar', weight: 'vector', distance: 'scalar', displacement: 'vector', time: 'scalar', force: 'vector', temperature: 'scalar', acceleration: 'vector', area: 'scalar', volume: 'scalar' } as const;
export const RELATION_RULES = { 'factor-of': 'is a factor of', 'square-of': 'is the square root of', 'double': 'is half of', 'less-than': 'is less than', 'one-less': 'is one less than' } as const;
export const SOLIDS = {
  cube: { faces: 6, edges: 12, vertices: 8, net: '6 equal squares' },
  cuboid: { faces: 6, edges: 12, vertices: 8, net: '6 rectangles in 3 equal pairs' },
  'triangular prism': { faces: 5, edges: 9, vertices: 6, net: '2 triangles and 3 rectangles' },
  'square-based pyramid': { faces: 5, edges: 8, vertices: 5, net: '1 square and 4 triangles' },
  'triangular pyramid': { faces: 4, edges: 6, vertices: 4, net: '4 triangles' },
  cylinder: { faces: 3, edges: 2, vertices: 0, net: '2 circles and 1 rectangle' },
  cone: { faces: 2, edges: 1, vertices: 1, net: '1 circle and 1 sector of a circle' },
} as const;
export const SYMMETRY_SHAPES = { 'equilateral triangle': 3, square: 4, rectangle: 2, 'regular pentagon': 5, 'regular hexagon': 6, parallelogram: 2, rhombus: 2, 'isosceles triangle': 1, kite: 1, 'regular octagon': 8, 'letter S': 2, 'letter Z': 2, 'letter H': 2, 'letter N': 2, 'letter A': 1 } as const;
export const CIRCLE_PARTS = {
  radius: 'a straight line from the centre to the edge of the circle',
  diameter: 'a straight line through the centre joining two points on the circle',
  chord: 'a straight line joining two points on the circle that does not pass through the centre',
  arc: 'a part of the curved edge of the circle',
  sector: 'the region between two radii and the arc joining them, like a slice of cake',
  segment: 'the region between a chord and the arc it cuts off',
  tangent: 'a straight line that touches the circle at exactly one point',
  circumference: 'the whole distance around the edge of the circle',
} as const;
export const UNIT_CHOICES = {
  'the distance between two towns': 'km', 'the length of a classroom': 'm', 'the length of a pencil': 'cm', 'the thickness of a coin': 'mm',
  'the mass of a lorry of sugar': 'tonnes', 'the mass of a sack of maize': 'kg', 'the mass of a letter': 'g',
  'the water in a jerrycan': 'litres', 'a dose of cough syrup': 'ml', 'the area of a farm': 'hectares', 'the area of a classroom floor': 'm²', 'the area of a page of a book': 'cm²',
} as const;
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
const COMPASS_WORDS = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' } as const;
const SET_PROPERTIES = { integer: 'integers', even: 'even numbers', odd: 'odd numbers', prime: 'prime numbers' } as const;
/** Venn regions: 1 A only, 2 A ∩ B, 3 B only, 4 outside both. */
export const VENN_EXPRESSIONS = { 'A ∪ B': [1, 2, 3], 'A ∩ B': [2], "A′": [3, 4], "B′": [1, 4], "(A ∪ B)′": [4], "A ∩ B′": [1], "A′ ∩ B": [3], "A′ ∪ B": [2, 3, 4], "(A ∩ B)′": [1, 3, 4] } as const;

export const S2B_TASK_SCHEMAS = [
  /** translate: a + b; find-translation and between-points: b − a; combine: m·a + n·b. */
  z.strictObject({ skill: z.literal('vector'), operation: z.enum(['translate', 'find-translation', 'between-points', 'combine']), a: Pair, b: Pair, scalars: z.tuple([Int(-4, 4), Int(-4, 4)]) }),
  z.strictObject({ skill: z.literal('quantity-type'), quantity: z.enum(Object.keys(QUANTITIES) as [keyof typeof QUANTITIES]) }),
  z.strictObject({ skill: z.literal('relation-pairs'), domain: z.array(Int(1, 50)).min(2).max(5), codomain: z.array(Int(1, 100)).min(2).max(6), rule: z.enum(Object.keys(RELATION_RULES) as [keyof typeof RELATION_RULES]) }),
  z.strictObject({ skill: z.literal('collinear'), points: z.tuple([Pair, Pair, Pair]) }),
  /** The smallest step from 1, 2, 5, 10, 20, 25, 50, … so that `largest` fits on `length` centimetres. */
  z.strictObject({ skill: z.literal('graph-scale'), largest: Int(5, 5000), length: Int(5, 30), unit: z.enum(['km', 'shillings', 'litres', 'kg', 'people', 'minutes']) }),
  /** Stages of a journey: minutes taken and kilometres moved (0 km is a rest). */
  z.strictObject({ skill: z.literal('travel-graph'), stages: z.array(z.strictObject({ minutes: Int(5, 300), km: Int(0, 400) })).min(2).max(4), ask: z.enum(['stage-speed', 'average-speed', 'rest-time', 'total-distance']), stage: Int(0, 3) }),
  z.strictObject({ skill: z.literal('estimate'), values: z.tuple([z.string().regex(/^\d{1,6}(\.\d{1,4})?$/), z.string().regex(/^\d{1,6}(\.\d{1,4})?$/)]), operation: z.enum(['multiply', 'divide']) }),
  /** write: the product of `factors` in index form; evaluate: base^power. */
  z.strictObject({ skill: z.literal('index-form'), operation: z.enum(['write', 'evaluate']), factors: z.array(Int(2, 13)).min(2).max(8), base: Int(2, 12), power: Int(2, 6) }),
  z.strictObject({ skill: z.literal('power-root'), operation: z.enum(['square', 'cube', 'square-root', 'cube-root']), value: Int(1, 100) }),
  z.strictObject({ skill: z.literal('inequality-words'), phrase: z.enum(['at-least', 'at-most', 'more-than', 'less-than']), value: Int(-50, 1000), quantity: z.string().min(1).max(60) }),
  z.strictObject({ skill: z.literal('number-line'), lower: z.strictObject({ value: Int(-10, 10), closed: z.boolean() }).nullable(), upper: z.strictObject({ value: Int(-10, 10), closed: z.boolean() }).nullable() }),
  /** The boundary y = m·x + c (or x = c when vertical); symbol relates y (or x) to the boundary. */
  z.strictObject({ skill: z.literal('region'), operation: z.enum(['test-point', 'describe']), vertical: z.boolean(), m: Int(-4, 4), c: Int(-6, 6), symbol: z.enum(['<', '>', '≤', '≥']), point: z.tuple([Int(-6, 6), Int(-6, 6)]) }),
  z.strictObject({ skill: z.literal('similar-check'), first: z.tuple([Int(1, 60), Int(1, 60), Int(1, 60)]), second: z.tuple([Int(1, 200), Int(1, 200), Int(1, 200)]) }),
  /** image: centre + k(point − centre); scale-factor: k from object `point` and `image`. */
  z.strictObject({ skill: z.literal('enlargement'), operation: z.enum(['image', 'scale-factor']), centre: z.tuple([Int(-6, 6), Int(-6, 6)]), point: z.tuple([Int(-8, 8), Int(-8, 8)]), k: Int(-3, 4) }),
  z.strictObject({ skill: z.literal('circle-part'), part: z.enum(Object.keys(CIRCLE_PARTS) as [keyof typeof CIRCLE_PARTS]) }),
  z.strictObject({ skill: z.literal('rotational-symmetry'), shape: z.enum(Object.keys(SYMMETRY_SHAPES) as [keyof typeof SYMMETRY_SHAPES]) }),
  z.strictObject({ skill: z.literal('turn'), start: z.enum(COMPASS), degrees: z.enum(['45', '90', '135', '180', '225', '270']), direction: z.enum(['clockwise', 'anticlockwise']) }),
  /** distance: OP = OP′ after any rotation about the origin; angle: the rotation taking point to image. */
  z.strictObject({ skill: z.literal('rotation-property'), operation: z.enum(['distance', 'angle']), point: z.tuple([Int(-12, 12), Int(-12, 12)]), turn: z.enum(['90-clockwise', '90-anticlockwise', '180']) }),
  z.strictObject({ skill: z.literal('perimeter'), shape: z.enum(['rectangle', 'square', 'triangle', 'l-shape']), sides: z.tuple([Int(1, 200), Int(1, 200), Int(0, 200)]), unit: z.enum(['cm', 'm']) }),
  z.strictObject({ skill: z.literal('right-angle-check'), sides: z.tuple([Int(1, 100), Int(1, 100), Int(1, 100)]), unit: z.enum(['cm', 'm']) }),
  /** sides: base and height (triangle), length and width (rectangle), or rectangle plus a triangle on top (composite). */
  z.strictObject({ skill: z.literal('area'), shape: z.enum(['triangle', 'rectangle', 'composite']), sides: z.tuple([Int(1, 200), Int(1, 200), Int(0, 200)]), unit: z.enum(['cm', 'm']) }),
  z.strictObject({ skill: z.literal('solid-property'), solid: z.enum(Object.keys(SOLIDS) as [keyof typeof SOLIDS]), ask: z.enum(['faces', 'edges', 'vertices', 'name-from-net']) }),
  z.strictObject({ skill: z.literal('unit-choice'), quantity: z.enum(Object.keys(UNIT_CHOICES) as [keyof typeof UNIT_CHOICES]) }),
  z.strictObject({ skill: z.literal('set-list'), lower: Int(-20, 50), upper: Int(-10, 60), lowerClosed: z.boolean(), upperClosed: z.boolean(), property: z.enum(Object.keys(SET_PROPERTIES) as [keyof typeof SET_PROPERTIES]) }),
  z.strictObject({ skill: z.literal('set-operation'), universal: Int(6, 20), a: z.array(Int(1, 20)).min(1).max(12), b: z.array(Int(1, 20)).min(1).max(12), operation: z.enum(['union', 'intersection', 'complement', 'difference']) }),
  z.strictObject({ skill: z.literal('venn-region'), expression: z.enum(Object.keys(VENN_EXPRESSIONS) as [keyof typeof VENN_EXPRESSIONS]) }),
] as const;

const S2BSchema = z.discriminatedUnion('skill', S2B_TASK_SCHEMAS);
export type S2BTask = z.infer<typeof S2BSchema>;
const S2B_SKILLS: readonly string[] = S2B_TASK_SCHEMAS.map((schema) => schema.shape.skill.value);
export function isS2BTask(task: { skill: string }): task is S2BTask { return S2B_SKILLS.includes(task.skill); }

type Calculation = { ok: true; answer: string; explanation: string } | { ok: false; error: string };
const done = (answer: string | number, lines: readonly string[]): Calculation => ({ ok: true, answer: String(answer), explanation: lines.filter(Boolean).join('\n') });
const invalid = (error: string): Calculation => ({ ok: false, error });

/* ---------- helpers ---------- */

function relationHolds(rule: keyof typeof RELATION_RULES, x: number, y: number): boolean {
  return { 'factor-of': y % x === 0, 'square-of': x * x === y, double: 2 * x === y, 'less-than': x < y, 'one-less': x + 1 === y }[rule];
}
export function relationPairsOf(task: Extract<S2BTask, { skill: 'relation-pairs' }>): [number, number][] {
  return task.domain.flatMap((x) => task.codomain.filter((y) => relationHolds(task.rule, x, y)).map((y): [number, number] => [x, y]));
}
const SCALE_STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
function speed(stage: { minutes: number; km: number }): number { return stage.km * 60 / stage.minutes; }
function oneFigure(text: string): number { const value = Number(text); const power = 10 ** Math.floor(Math.log10(value)); return Math.round(value / power) * power; }
function cleanNumber(value: number): string { return String(Number(value.toPrecision(12))); }
function rotate([x, y]: readonly [number, number], turn: string): [number, number] { return turn === '90-clockwise' ? [y, -x] : turn === '90-anticlockwise' ? [-y, x] : [-x, -y]; }
function setMembers(task: Extract<S2BTask, { skill: 'set-list' }>): number[] {
  const all: number[] = []; for (let n = task.lower; n <= task.upper; n++) all.push(n);
  const prime = (n: number) => n > 1 && Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2).every((f) => n % f !== 0);
  const fits = { integer: () => true, even: (n: number) => n % 2 === 0, odd: (n: number) => Math.abs(n % 2) === 1, prime }[task.property];
  return all.filter((n) => (n > task.lower || (task.lowerClosed && n === task.lower)) && (n < task.upper || (task.upperClosed && n === task.upper)) && fits(n));
}
export function setRule(task: Extract<S2BTask, { skill: 'set-list' }>): string {
  return `A = {x: ${minus(task.lower)} ${task.lowerClosed ? '≤' : '<'} x ${task.upperClosed ? '≤' : '<'} ${minus(task.upper)}, x is one of the ${SET_PROPERTIES[task.property]}}`;
}
const setText = (values: readonly number[]) => `{${values.map(minus).join(', ')}}`;
const setAnswer = (values: readonly number[]) => (values.length ? `{${values.join(', ')}}` : '{ }');
function setResult(task: Extract<S2BTask, { skill: 'set-operation' }>): number[] {
  const u = Array.from({ length: task.universal }, (_, i) => i + 1);
  const inA = (n: number) => task.a.includes(n); const inB = (n: number) => task.b.includes(n);
  return u.filter({ union: (n: number) => inA(n) || inB(n), intersection: (n: number) => inA(n) && inB(n), complement: (n: number) => !inA(n), difference: (n: number) => inA(n) && !inB(n) }[task.operation]);
}
const SET_OP_TEXT = { union: 'A ∪ B', intersection: 'A ∩ B', complement: 'A′', difference: 'A ∩ B′' } as const;
function regionInequality(task: Extract<S2BTask, { skill: 'region' }>): string { return task.vertical ? `x ${task.symbol} ${minus(task.c)}` : `y ${task.symbol} ${linear(task.m, task.c)}`; }
function satisfies(task: Extract<S2BTask, { skill: 'region' }>): boolean {
  const [x, y] = task.point; const left = task.vertical ? x : y; const right = task.vertical ? task.c : task.m * x + task.c;
  return { '<': left < right, '>': left > right, '≤': left <= right, '≥': left >= right }[task.symbol];
}
function numberLineText(task: Extract<S2BTask, { skill: 'number-line' }>, ascii = false): string {
  const show = (value: number) => (ascii ? String(value) : minus(value));
  if (task.lower && task.upper) return `${show(task.lower.value)} ${task.lower.closed ? '≤' : '<'} x ${task.upper.closed ? '≤' : '<'} ${show(task.upper.value)}`;
  if (task.lower) return `x ${task.lower.closed ? '≥' : '>'} ${show(task.lower.value)}`;
  return `x ${task.upper?.closed ? '≤' : '<'} ${show(task.upper?.value ?? 0)}`;
}

/* ---------- text ---------- */

export function describeS2BTask(task: S2BTask): string {
  switch (task.skill) {
    case 'vector': return {
      translate: `Translate P ${pointText(task.a)} by the vector ${vectorText(task.b)}. Write the coordinates of the image.`,
      'find-translation': `A point moves from ${pointText(task.a)} to ${pointText(task.b)}. Write the translation vector.`,
      'between-points': `A is ${pointText(task.a)} and B is ${pointText(task.b)}. Write the column vector AB.`,
      combine: `a = ${vectorText(task.a)} and b = ${vectorText(task.b)}. Find ${task.scalars[0] === 1 ? '' : minus(task.scalars[0])}a ${task.scalars[1] < 0 ? '−' : '+'} ${Math.abs(task.scalars[1]) === 1 ? '' : Math.abs(task.scalars[1])}b.`,
    }[task.operation];
    case 'quantity-type': return `Is ${task.quantity} a scalar or a vector quantity? Give a reason.`;
    case 'relation-pairs': return `Domain {${task.domain.join(', ')}}, codomain {${task.codomain.join(', ')}}. The relation is "${RELATION_RULES[task.rule]}". List the ordered pairs.`;
    case 'collinear': return `Do the points ${task.points.map(pointText).join(', ')} lie on one straight line? Give a reason.`;
    case 'graph-scale': return `The largest value is ${task.largest.toLocaleString('en-UG')} ${task.unit}. The axis is ${task.length} cm long. Choose a scale: 1 cm represents how many ${task.unit}?`;
    case 'travel-graph': return `Journey stages: ${task.stages.map((s, i) => `stage ${i + 1}: ${s.km} km in ${s.minutes} minutes`).join('; ')}. ${{ 'stage-speed': `Find the speed in stage ${task.stage + 1} in km/h.`, 'average-speed': 'Find the average speed for the whole journey in km/h.', 'rest-time': 'Find the total time spent resting, in minutes.', 'total-distance': 'Find the total distance travelled, in km.' }[task.ask]}`;
    case 'estimate': return `Estimate ${task.values[0]} ${task.operation === 'multiply' ? '×' : '÷'} ${task.values[1]} by rounding each number to 1 significant figure.`;
    case 'index-form': return task.operation === 'write' ? `Write ${task.factors.join(' × ')} in index form.` : `Find the value of ${task.base}^${task.power}. Name the base and the index.`;
    case 'power-root': return { square: `Find ${task.value}^2.`, cube: `Find ${task.value}^3.`, 'square-root': `Find √${task.value * task.value}.`, 'cube-root': `Find the cube root of ${task.value ** 3}.` }[task.operation];
    case 'inequality-words': return `Write an inequality for: ${task.quantity} is ${task.phrase.replace('-', ' ')} ${minus(task.value)}. Use x for ${task.quantity}.`;
    case 'number-line': return 'Write the inequality shown on the number line.';
    case 'region': return task.operation === 'test-point' ? `Does the point ${pointText(task.point)} lie in the region ${regionInequality(task)}? Give a reason.` : `The boundary line is ${task.vertical ? `x = ${minus(task.c)}` : `y = ${linear(task.m, task.c)}`} (${task.symbol === '<' || task.symbol === '>' ? 'broken' : 'solid'}). The region contains the point ${pointText(task.point)}. Write the inequality for the region.`;
    case 'similar-check': return `Triangle 1 has sides ${task.first.join(', ')}. Triangle 2 has sides ${task.second.join(', ')}. Are the triangles similar? Give a reason.`;
    case 'enlargement': return task.operation === 'image' ? `Enlarge P ${pointText(task.point)} with centre ${pointText(task.centre)} and scale factor ${minus(task.k)}. Write the coordinates of the image.` : `P ${pointText(task.point)} maps to P′ ${pointText(enlarged(task))} under an enlargement with centre ${pointText(task.centre)}. Find the scale factor.`;
    case 'circle-part': return `Name the part of a circle described: ${CIRCLE_PARTS[task.part]}.`;
    case 'rotational-symmetry': return `State the order of rotational symmetry of a ${task.shape}.`;
    case 'turn': return `Start facing ${COMPASS_WORDS[task.start]}. Turn ${task.degrees}° ${task.direction}. Which direction do you face now?`;
    case 'rotation-property': return task.operation === 'distance' ? `P ${pointText(task.point)} is rotated about the origin. How far is its image from the origin?` : `P ${pointText(task.point)} maps to P′ ${pointText(rotate(task.point, task.turn))} under a rotation about the origin. Describe the rotation.`;
    case 'perimeter': return `Find the perimeter of the ${task.shape === 'l-shape' ? 'L-shaped figure' : task.shape} (${perimeterSides(task)}).`;
    case 'right-angle-check': return `A triangle has sides ${task.sides.join(` ${task.unit}, `)} ${task.unit}. Is it right-angled? Give a reason.`;
    case 'area': return task.shape === 'triangle' ? `Find the area of a triangle with base ${task.sides[0]} ${task.unit} and height ${task.sides[1]} ${task.unit}.` : task.shape === 'rectangle' ? `Find the area of a rectangle ${task.sides[0]} ${task.unit} by ${task.sides[1]} ${task.unit}.` : `Find the area of a rectangle ${task.sides[0]} ${task.unit} by ${task.sides[1]} ${task.unit} with a triangle of base ${task.sides[0]} ${task.unit} and height ${task.sides[2]} ${task.unit} on top.`;
    case 'solid-property': return task.ask === 'name-from-net' ? `A net is made of ${SOLIDS[task.solid].net}. Name the solid.` : `How many ${task.ask} does a ${task.solid} have?`;
    case 'unit-choice': return `Which unit is best for measuring ${task.quantity}?`;
    case 'set-list': return `${setRule(task)}. List the members of A.`;
    case 'set-operation': return `U = {1, 2, …, ${task.universal}}, A = ${setText(task.a)}, B = ${setText(task.b)}. List ${SET_OP_TEXT[task.operation]}.`;
    case 'venn-region': return `In the Venn diagram, region 1 is A only, region 2 is A ∩ B, region 3 is B only and region 4 is outside both. Which regions make up ${task.expression}?`;
  }
}
function enlarged(task: Extract<S2BTask, { skill: 'enlargement' }>): [number, number] {
  return [task.centre[0] + task.k * (task.point[0] - task.centre[0]), task.centre[1] + task.k * (task.point[1] - task.centre[1])];
}
function perimeterSides(task: Extract<S2BTask, { skill: 'perimeter' }>): string {
  const [a, b, c] = task.sides; const u = task.unit;
  return { rectangle: `length ${a} ${u}, width ${b} ${u}`, square: `side ${a} ${u}`, triangle: `sides ${a} ${u}, ${b} ${u} and ${c} ${u}`, 'l-shape': `a ${a} ${u} by ${b} ${u} rectangle with a ${c} ${u} by ${c} ${u} square cut from one corner` }[task.shape];
}
/** Exam wording for short-response items. */
export function s2bItemText(task: S2BTask): string {
  switch (task.skill) {
    case 'quantity-type': return `State whether ${task.quantity} is a scalar or a vector quantity. Give a reason for your answer.`;
    case 'number-line': return `Write down the inequality represented on the number line below.`;
    case 'circle-part': return `What name is given to ${CIRCLE_PARTS[task.part]}?`;
    case 'unit-choice': return `State the most suitable unit for measuring ${task.quantity}.`;
    default: return describeS2BTask(task);
  }
}
export function s2bKeyNumbers(task: S2BTask): number[] {
  switch (task.skill) {
    case 'vector': return [...task.a, ...task.b].map(Math.abs);
    case 'relation-pairs': return [...task.domain, ...task.codomain];
    case 'collinear': return task.points.flat().map(Math.abs);
    case 'graph-scale': return [task.largest, task.length];
    case 'travel-graph': return task.stages.flatMap((s) => [s.minutes, s.km]).filter((value) => value > 0);
    case 'estimate': return task.values.map(Number);
    case 'index-form': return task.operation === 'write' ? [...new Set(task.factors)] : [task.base, task.power];
    case 'power-root': return [task.operation === 'square-root' ? task.value * task.value : task.operation === 'cube-root' ? task.value ** 3 : task.value];
    case 'inequality-words': return [Math.abs(task.value)];
    case 'region': return task.point.map(Math.abs);
    case 'similar-check': return [...task.first, ...task.second];
    case 'enlargement': return [...task.point, ...task.centre].map(Math.abs);
    case 'rotation-property': return task.point.map(Math.abs);
    case 'perimeter': case 'area': return task.sides.filter((value) => value > 0);
    case 'right-angle-check': return [...task.sides];
    case 'set-list': return [Math.abs(task.lower), Math.abs(task.upper)];
    case 'set-operation': return [task.universal];
    default: return [];
  }
}

/* ---------- calculation ---------- */

export function calculateS2BTask(task: S2BTask): Calculation {
  switch (task.skill) {
    case 'vector': {
      const [a, b] = [task.a, task.b];
      if (task.operation === 'translate') { const image = [a[0] + b[0], a[1] + b[1]]; return done(`(${image.join(', ')})`, ['A translation adds the vector to the coordinates: the top number moves across, the bottom number moves up (negative means left or down).', `x: ${minus(a[0])} + ${minus(b[0])} = ${minus(image[0] ?? 0)}.`, `y: ${minus(a[1])} + ${minus(b[1])} = ${minus(image[1] ?? 0)}.`, `Image = ${pointText(image)}.`]); }
      if (task.operation === 'combine') {
        const [m, n] = task.scalars; if (m === 0 || n === 0) return invalid('Use non-zero multiples of both vectors.');
        const r = [m * a[0] + n * b[0], m * a[1] + n * b[1]];
        return done(vectorAnswer(r), ['Multiply each vector by its number, then add the top numbers and the bottom numbers separately.', `${minus(m)}a = ${vectorText([m * a[0], m * a[1]])}; ${minus(n)}b = ${vectorText([n * b[0], n * b[1]])}.`, `Top: ${minus(m * a[0])} + ${minus(n * b[0])} = ${minus(r[0] ?? 0)}. Bottom: ${minus(m * a[1])} + ${minus(n * b[1])} = ${minus(r[1] ?? 0)}.`, `Answer: ${vectorText(r)}.`]);
      }
      const d = [b[0] - a[0], b[1] - a[1]];
      if (d[0] === 0 && d[1] === 0) return invalid('The two points must differ.');
      return done(vectorAnswer(d), [`Subtract the first point from the second: across ${minus(b[0])} − ${bracket(a[0])} = ${minus(d[0] ?? 0)}, up ${minus(b[1])} − ${bracket(a[1])} = ${minus(d[1] ?? 0)}.`, `${task.operation === 'between-points' ? 'AB' : 'Translation vector'} = ${vectorText(d)}.`]);
    }
    case 'quantity-type': {
      const kind = QUANTITIES[task.quantity];
      return done(kind, [`A scalar has size only. A vector has size and direction.`, `${task.quantity.charAt(0).toUpperCase()}${task.quantity.slice(1)} ${kind === 'vector' ? 'needs a direction as well as a size' : 'has a size but no direction'}.`, `Answer: ${kind}.`]);
    }
    case 'relation-pairs': {
      const pairs = relationPairsOf(task);
      if (pairs.length < 2) return invalid('Choose sets with at least two related pairs.');
      return done(`{${pairs.map(([x, y]) => `(${x}, ${y})`).join(', ')}}`, [`Check each member of the domain against each member of the codomain: does x ${RELATION_RULES[task.rule]} y?`, ...task.domain.map((x) => `${x} → ${task.codomain.filter((y) => relationHolds(task.rule, x, y)).join(', ') || 'none'}`), `Ordered pairs: {${pairs.map(([x, y]) => `(${x}, ${y})`).join(', ')}}.`]);
    }
    case 'collinear': {
      const [p, q, r] = task.points; const cross = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
      if (p[0] === q[0] && p[1] === q[1]) return invalid('Use three different points.');
      const slope = (u: readonly number[], v: readonly number[]) => v[0] === u[0] ? 'undefined (vertical)' : `${minus((v[1] ?? 0) - (u[1] ?? 0))} ÷ ${minus((v[0] ?? 0) - (u[0] ?? 0))}`;
      return done(cross === 0 ? 'yes' : 'no', ['Points lie on one straight line when the gradient between each pair is the same.', `Gradient of the first two points = ${slope(p, q)}.`, `Gradient of the first and third points = ${slope(p, r)}.`, cross === 0 ? 'The gradients are equal, so the points are on one line.' : 'The gradients are different, so the points are not on one line.', `Answer: ${cross === 0 ? 'yes' : 'no'}.`]);
    }
    case 'graph-scale': {
      const step = SCALE_STEPS.find((value) => task.largest / value <= task.length);
      if (step === undefined) return invalid('The axis is too short for this data.');
      return done(step, [`The axis is ${task.length} cm long, so each centimetre must stand for at least ${task.largest} ÷ ${task.length} ≈ ${(task.largest / task.length).toFixed(1)} ${task.unit}.`, 'Choose an easy step such as 1, 2, 5, 10, 20, 25, 50 or 100 that is at least this big.', `1 cm represents ${step} ${task.unit}: ${task.largest} ÷ ${step} = ${cleanNumber(task.largest / step)} cm, which fits.`]);
    }
    case 'travel-graph': {
      const stage = task.stages[task.stage];
      const totalMinutes = task.stages.reduce((sum, s) => sum + s.minutes, 0); const totalKm = task.stages.reduce((sum, s) => sum + s.km, 0);
      const exact = (value: number) => Number.isInteger(value * 10);
      if (task.ask === 'stage-speed') {
        if (!stage || stage.km === 0 || !exact(speed(stage))) return invalid('Choose a moving stage with an exact speed.');
        return done(cleanNumber(speed(stage)), ['Speed = distance ÷ time. Change minutes to hours by dividing by 60.', `Stage ${task.stage + 1}: ${stage.km} km in ${stage.minutes} minutes = ${stage.minutes} ÷ 60 hours.`, `Speed = ${stage.km} ÷ (${stage.minutes} ÷ 60) = ${stage.km} × 60 ÷ ${stage.minutes} = ${cleanNumber(speed(stage))} km/h.`, 'On a distance–time graph this is the gradient of that stage.']);
      }
      if (task.ask === 'average-speed') {
        const average = totalKm * 60 / totalMinutes; if (!exact(average)) return invalid('Choose stages with an exact average speed.');
        return done(cleanNumber(average), [`Total distance = ${task.stages.map((s) => s.km).join(' + ')} = ${totalKm} km.`, `Total time = ${task.stages.map((s) => s.minutes).join(' + ')} = ${totalMinutes} minutes, including any rests.`, `Average speed = ${totalKm} × 60 ÷ ${totalMinutes} = ${cleanNumber(average)} km/h.`]);
      }
      if (task.ask === 'rest-time') { const rest = task.stages.filter((s) => s.km === 0); if (!rest.length) return invalid('Include a rest stage.'); const total = rest.reduce((sum, s) => sum + s.minutes, 0); return done(total, ['A rest shows as a flat (horizontal) part of a distance–time graph: time passes but the distance does not change.', `Rest stages: ${rest.map((s) => `${s.minutes} minutes`).join(' + ')} = ${total} minutes.`]); }
      return done(totalKm, [`Add the distance of every stage: ${task.stages.map((s) => s.km).join(' + ')} = ${totalKm} km.`]);
    }
    case 'estimate': {
      const [a, b] = task.values.map(oneFigure) as [number, number];
      if (a === 0 || b === 0) return invalid('Use non-zero numbers.');
      const value = task.operation === 'multiply' ? a * b : a / b;
      if (!Number.isFinite(value) || !Number.isInteger(value * 1000)) return invalid('Choose numbers with a simple estimate.');
      return done(cleanNumber(value), ['Round each number to 1 significant figure.', `${task.values[0]} ≈ ${cleanNumber(a)}; ${task.values[1]} ≈ ${cleanNumber(b)}.`, `${cleanNumber(a)} ${task.operation === 'multiply' ? '×' : '÷'} ${cleanNumber(b)} = ${cleanNumber(value)}.`, `Estimate: ${cleanNumber(value)}. The exact answer should be close to this.`]);
    }
    case 'index-form': {
      if (task.operation === 'evaluate') { const value = task.base ** task.power; return done(value, [`In ${task.base}^${task.power}, the base is ${task.base} and the index (power) is ${task.power}.`, `${task.base}^${task.power} = ${Array(task.power).fill(task.base).join(' × ')} = ${value}.`]); }
      const counts = new Map<number, number>(); for (const f of [...task.factors].sort((x, y) => x - y)) counts.set(f, (counts.get(f) ?? 0) + 1);
      if ([...counts.values()].every((count) => count === 1)) return invalid('Repeat at least one factor.');
      const answer = [...counts].map(([f, n]) => (n === 1 ? String(f) : `${f}^${n}`)).join(' × ');
      return done(answer, ['Group equal factors. Write how many times each one appears as its index.', ...[...counts].map(([f, n]) => `${f} appears ${n} time${n === 1 ? '' : 's'}${n === 1 ? '' : `: ${f}^${n}`}.`), `Answer: ${answer}.`]);
    }
    case 'power-root': {
      const v = task.value;
      return { square: done(v * v, [`${v}^2 = ${v} × ${v} = ${v * v}.`]), cube: done(v ** 3, [`${v}^3 = ${v} × ${v} × ${v} = ${v ** 3}.`]), 'square-root': done(v, [`The square root is the number that multiplies by itself to give ${v * v}.`, `${v} × ${v} = ${v * v}, so √${v * v} = ${v}.`]), 'cube-root': done(v, [`The cube root is the number that multiplies by itself three times to give ${v ** 3}.`, `${v} × ${v} × ${v} = ${v ** 3}, so the cube root is ${v}.`]) }[task.operation];
    }
    case 'inequality-words': {
      const symbol = { 'at-least': '≥', 'at-most': '≤', 'more-than': '>', 'less-than': '<' }[task.phrase];
      return done(`x ${symbol} ${task.value}`, [`"${task.phrase.replace('-', ' ')}" means ${{ 'at-least': 'the value or more, so use ≥', 'at-most': 'the value or less, so use ≤', 'more-than': 'bigger than the value, not equal, so use >', 'less-than': 'smaller than the value, not equal, so use <' }[task.phrase]}.`, `Answer: x ${symbol} ${minus(task.value)}.`]);
    }
    case 'number-line': {
      if (!task.lower && !task.upper) return invalid('Show at least one end point.');
      if (task.lower && task.upper && task.lower.value >= task.upper.value) return invalid('The lower end must be smaller.');
      const ends = [task.lower, task.upper].filter(Boolean) as { value: number; closed: boolean }[];
      return done(numberLineText(task, true), ['A filled circle means the end number is included (≤ or ≥). An open circle means it is not included (< or >).', ...ends.map((end) => `At ${minus(end.value)} the circle is ${end.closed ? 'filled' : 'open'}.`), task.lower && task.upper ? 'The line joins the two circles, so x is between them.' : `The arrow points ${task.lower ? 'right, to larger numbers' : 'left, to smaller numbers'}.`, `Answer: ${numberLineText(task)}.`]);
    }
    case 'region': {
      const holds = satisfies(task); const [x, y] = task.point;
      const lhs = task.vertical ? `x = ${minus(x)}` : `y = ${minus(y)}`; const rhs = task.vertical ? minus(task.c) : `${minus(task.m)} × ${minus(x)} ${signed(task.c)} = ${minus(task.m * x + task.c)}`;
      if (task.operation === 'test-point') return done(holds ? 'yes' : 'no', [`Substitute the point into ${regionInequality(task)}.`, `${lhs}; boundary value ${rhs}.`, `${task.vertical ? minus(x) : minus(y)} ${task.symbol} ${task.vertical ? minus(task.c) : minus(task.m * x + task.c)} is ${holds ? 'true' : 'false'}.`, `Answer: ${holds ? 'yes, the point is in the region' : 'no, the point is not in the region'}.`]);
      if (!holds) return invalid('The point must be inside the region it describes.');
      if ((task.vertical ? x : y) === (task.vertical ? task.c : task.m * x + task.c)) return invalid('Choose a point that is not on the boundary.');
      const answer = task.vertical ? `x ${task.symbol} ${task.c}` : `y ${task.symbol} ${linear(task.m, task.c).replace(/−/g, '-')}`;
      return done(answer, [`Test the point ${pointText(task.point)} against the boundary: ${lhs}; boundary value ${rhs}.`, `The point is ${(task.vertical ? x : y) > (task.vertical ? task.c : task.m * x + task.c) ? (task.vertical ? 'to the right of' : 'above') : (task.vertical ? 'to the left of' : 'below')} the line, so the region is on that side.`, `A ${task.symbol === '<' || task.symbol === '>' ? 'broken line means the boundary is not included (< or >)' : 'solid line means the boundary is included (≤ or ≥)'}.`, `Answer: ${regionInequality(task)}.`]);
    }
    case 'similar-check': {
      const [a, b] = [[...task.first].sort((x, y) => x - y), [...task.second].sort((x, y) => x - y)];
      const ratios = a.map((value, i) => (b[i] ?? 0) / value); const same = ratios.every((r) => Math.abs(r - (ratios[0] ?? 0)) < 1e-9);
      if (a[0]! + a[1]! <= a[2]! || b[0]! + b[1]! <= b[2]!) return invalid('Use sides that make real triangles.');
      return done(same ? 'yes' : 'no', ['Similar triangles have all three pairs of corresponding sides in the same ratio.', 'Match the sides from shortest to longest.', ...a.map((value, i) => `${b[i]} ÷ ${value} = ${cleanNumber(ratios[i] ?? 0)}`), same ? 'All the ratios are equal, so the triangles are similar.' : 'The ratios are not all equal, so the triangles are not similar.', `Answer: ${same ? 'yes' : 'no'}.`]);
    }
    case 'enlargement': {
      if (task.k === 0 || task.k === 1) return invalid('Use a scale factor other than 0 or 1.');
      if (task.point[0] === task.centre[0] && task.point[1] === task.centre[1]) return invalid('The object point must differ from the centre.');
      const image = enlarged(task); const [cx, cy] = task.centre; const [px, py] = task.point;
      const lines = [`Find the distance from the centre to P: across ${minus(px)} − ${bracket(cx)} = ${minus(px - cx)}, up ${minus(py)} − ${bracket(cy)} = ${minus(py - cy)}.`];
      if (task.operation === 'image') return done(`(${image.join(', ')})`, [...lines, `Multiply by the scale factor ${minus(task.k)}: across ${minus(task.k * (px - cx))}, up ${minus(task.k * (py - cy))}.`, `Add to the centre: P′ = (${minus(cx)} + ${bracket(task.k * (px - cx))}, ${minus(cy)} + ${bracket(task.k * (py - cy))}) = ${pointText(image)}.`, ...(task.k < 0 ? ['A negative scale factor puts the image on the other side of the centre.'] : [])]);
      return done(task.k, [...lines, `From the centre to P′: across ${minus(image[0] - cx)}, up ${minus(image[1] - cy)}.`, `Scale factor = image distance ÷ object distance = ${minus(px !== cx ? image[0] - cx : image[1] - cy)} ÷ ${minus(px !== cx ? px - cx : py - cy)} = ${minus(task.k)}.`]);
    }
    case 'circle-part': return done(task.part, [`${task.part.charAt(0).toUpperCase()}${task.part.slice(1)}: ${CIRCLE_PARTS[task.part]}.`]);
    case 'rotational-symmetry': { const order = SYMMETRY_SHAPES[task.shape]; return done(order, ['The order of rotational symmetry is the number of times a shape looks the same in one full turn.', `A ${task.shape} looks the same ${order} time${order === 1 ? '' : 's'} as it turns through 360°.`, order === 1 ? 'Order 1 means it has no rotational symmetry.' : `Each repeat comes after 360° ÷ ${order} = ${360 / order}°.`, `Answer: ${order}.`]); }
    case 'turn': {
      const steps = Number(task.degrees) / 45; const start = COMPASS.indexOf(task.start);
      const end = COMPASS[((start + (task.direction === 'clockwise' ? steps : -steps)) % 8 + 8) % 8] ?? 'N';
      return done(COMPASS_WORDS[end], [`Each 45° is one step between neighbouring compass points: N, NE, E, SE, S, SW, W, NW.`, `${task.degrees}° is ${steps} step${steps === 1 ? '' : 's'} ${task.direction}${task.direction === 'clockwise' ? ' (the way clock hands move)' : ' (against the clock hands)'}.`, `From ${COMPASS_WORDS[task.start]}, move ${steps} step${steps === 1 ? '' : 's'}: ${COMPASS_WORDS[end]}.`]);
    }
    case 'rotation-property': {
      const [x, y] = task.point; const d2 = x * x + y * y; const d = Math.sqrt(d2);
      if (task.operation === 'distance') { if (!Number.isInteger(d) || d === 0) return invalid('Choose a point at a whole-number distance from the origin.'); return done(d, ['A rotation does not change the distance from the centre of rotation.', `OP = √(${minus(x)}^2 + ${minus(y)}^2) = √${d2} = ${d}.`, `So OP′ = ${d} units as well.`]); }
      if (x === 0 && y === 0) return invalid('Use a point other than the origin.');
      const image = rotate(task.point, task.turn);
      if (task.turn !== '180' && image[0] === -x && image[1] === -y) return invalid('Choose a point whose quarter turn differs from a half turn.');
      const answer = task.turn === '180' ? '180°' : `90° ${task.turn === '90-clockwise' ? 'clockwise' : 'anticlockwise'}`;
      return done(answer, ['Compare the rules for rotation about the origin: 90° clockwise (x, y) → (y, −x); 90° anticlockwise (x, y) → (−y, x); 180° (x, y) → (−x, −y).', `${pointText(task.point)} → ${pointText(image)} matches the rule for ${answer}.`, `Answer: ${answer} about the origin.`]);
    }
    case 'perimeter': {
      const [a, b, c] = task.sides;
      if (task.shape === 'l-shape' && (c <= 0 || c >= a || c >= b)) return invalid('The cut-out square must be smaller than both sides.');
      if (task.shape === 'triangle' && (a + b <= c || a + c <= b || b + c <= a)) return invalid('Use sides that make a triangle.');
      const value = { rectangle: 2 * (a + b), square: 4 * a, triangle: a + b + c, 'l-shape': 2 * (a + b) }[task.shape];
      return done(value, [{ rectangle: `Perimeter = 2 × (length + width) = 2 × (${a} + ${b}) = ${value} ${task.unit}.`, square: `Perimeter = 4 × side = 4 × ${a} = ${value} ${task.unit}.`, triangle: `Perimeter = ${a} + ${b} + ${c} = ${value} ${task.unit}.`, 'l-shape': `Cutting a square from a corner removes two edges but adds two edges of the same length, so the perimeter equals the rectangle's: 2 × (${a} + ${b}) = ${value} ${task.unit}.` }[task.shape]]);
    }
    case 'right-angle-check': {
      const [a, b, c] = [...task.sides].sort((x, y) => x - y) as [number, number, number];
      if (a + b <= c) return invalid('Use sides that make a triangle.');
      const right = a * a + b * b === c * c;
      return done(right ? 'yes' : 'no', ['A triangle is right-angled when the square of the longest side equals the sum of the squares of the other two.', `${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${a * a + b * b}; ${c}^2 = ${c * c}.`, right ? 'They are equal, so the triangle is right-angled.' : 'They are not equal, so it is not right-angled.', `Answer: ${right ? 'yes' : 'no'}.`]);
    }
    case 'area': {
      const [a, b, h] = task.sides;
      if (task.shape === 'triangle') { if ((a * b) % 2 !== 0 && task.unit) { /* allow halves */ } const value = a * b / 2; return done(cleanNumber(value), [`Area of a triangle = ½ × base × height = ½ × ${a} × ${b} = ${cleanNumber(value)} ${task.unit}².`]); }
      if (task.shape === 'rectangle') return done(a * b, [`Area of a rectangle = length × width = ${a} × ${b} = ${a * b} ${task.unit}².`]);
      if (h <= 0) return invalid('Give the triangle a height.');
      const triangle = a * h / 2;
      return done(cleanNumber(a * b + triangle), [`Split the shape into a rectangle and a triangle.`, `Rectangle: ${a} × ${b} = ${a * b} ${task.unit}².`, `Triangle: ½ × ${a} × ${h} = ${cleanNumber(triangle)} ${task.unit}².`, `Total = ${a * b} + ${cleanNumber(triangle)} = ${cleanNumber(a * b + triangle)} ${task.unit}².`]);
    }
    case 'solid-property': {
      const solid = SOLIDS[task.solid];
      if (task.ask === 'name-from-net') return done(task.solid, [`Fold the net in your mind: ${solid.net} make ${solid.faces} faces.`, `This is the net of a ${task.solid}.`]);
      return done(solid[task.ask], [`A ${task.solid} has ${solid.faces} faces, ${solid.edges} edges and ${solid.vertices} vertices.`, ...(['cylinder', 'cone'].includes(task.solid) ? ['Curved surfaces count as faces here, and the circular rims as edges.'] : [`Check with Euler's rule: faces + vertices − edges = ${solid.faces} + ${solid.vertices} − ${solid.edges} = 2.`]), `Answer: ${solid[task.ask]}.`]);
    }
    case 'unit-choice': { const unit = UNIT_CHOICES[task.quantity]; return done(unit, [`Choose a unit that gives a sensible, easy number for ${task.quantity}.`, `Answer: ${unit}.`]); }
    case 'set-list': {
      const members = setMembers(task); if (!members.length) return invalid('Choose limits with at least one member.');
      return done(setAnswer(members), [`Read the rule: x is between ${minus(task.lower)} and ${minus(task.upper)}; "${task.lowerClosed ? '≤' : '<'}" ${task.lowerClosed ? 'includes' : 'does not include'} ${minus(task.lower)} and "${task.upperClosed ? '≤' : '<'}" ${task.upperClosed ? 'includes' : 'does not include'} ${minus(task.upper)}.`, `Keep only the ${SET_PROPERTIES[task.property]}.`, `A = ${setText(members)}.`]);
    }
    case 'set-operation': {
      const result = setResult(task);
      const meaning = { union: 'in A or B or both', intersection: 'in both A and B', complement: 'in U but not in A', difference: 'in A but not in B' }[task.operation];
      return done(setAnswer(result), [`${SET_OP_TEXT[task.operation]} means the members ${meaning}.`, `${SET_OP_TEXT[task.operation]} = ${setText(result)}.`]);
    }
    case 'venn-region': { const regions = VENN_EXPRESSIONS[task.expression]; return done(regions.join(', '), ['Region 1 is A only. Region 2 is the overlap, A ∩ B. Region 3 is B only. Region 4 is outside both circles.', `${task.expression} is made of regions ${regions.join(' and ')}.`]); }
  }
}

/* ---------- answers ---------- */

export function s2bAnswerText(task: S2BTask, answer: string): string {
  switch (task.skill) {
    case 'vector': return answer.replace(/-/g, '−');
    case 'graph-scale': return `1 cm represents ${answer} ${task.unit}`;
    case 'travel-graph': return task.ask === 'rest-time' ? `${answer} minutes` : task.ask === 'total-distance' ? `${answer} km` : `${answer} km/h`;
    case 'perimeter': return `${answer} ${task.unit}`;
    case 'area': return `${answer} ${task.unit}²`;
    case 'rotation-property': return task.operation === 'distance' ? `${answer} units` : answer;
    case 'venn-region': return `${/[^\d\s]/.test(answer.trim()) ? 'Regions' : 'Region'} ${answer}`;
    default: return answer;
  }
}
const clean = (text: string) => text.toLowerCase().trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/<=/g, '≤').replace(/>=/g, '≥');
const numbers = (text: string) => (clean(text).match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const sameSet = (left: number[], right: number[]) => [...new Set(left)].sort((a, b) => a - b).join() === [...new Set(right)].sort((a, b) => a - b).join();
function pairsOf(text: string): string[] { return [...clean(text).matchAll(/\((-?\d+),(-?\d+)\)/g)].map((m) => `${m[1]},${m[2]}`).sort(); }
export function s2bAnswerMatches(task: S2BTask, expected: string, actual: string): boolean {
  switch (task.skill) {
    case 'vector': case 'enlargement': return numbers(expected).join() === numbers(actual).join();
    case 'relation-pairs': return pairsOf(expected).join() === pairsOf(actual).join();
    case 'set-list': case 'set-operation': case 'venn-region': return sameSet(numbers(expected), numbers(actual)) && (numbers(expected).length > 0) === (numbers(actual).length > 0);
    case 'inequality-words': case 'number-line': case 'region': return clean(expected) === clean(actual);
    case 'rotation-property': return task.operation === 'distance' ? numbers(actual)[0] === Number(expected) : clean(actual).replace(/aboutthe origin|abouttheorigin/, '').startsWith(clean(expected));
    case 'quantity-type': case 'circle-part': case 'unit-choice': case 'turn': case 'solid-property': case 'collinear': case 'similar-check': case 'right-angle-check': return clean(actual).startsWith(clean(expected));
    case 'index-form': return task.operation === 'write' ? clean(expected).replace(/x/g, '×') === clean(actual).replace(/x/g, '×') : Number(clean(actual)) === Number(expected);
    default: { const value = numbers(actual)[0]; return value !== undefined && value === Number(expected); }
  }
}
