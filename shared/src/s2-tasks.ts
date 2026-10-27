import { z } from 'zod';

/**
 * Senior 2 calculations. Each task is checked data: the answer and the full working are derived here,
 * never taken from a model. Answers use ASCII minus so they are easy to type; working uses the
 * printed minus sign. Symbols such as √, ∪, ≤ and π are typeset by the maths renderer.
 */

const Small = z.int().min(-50).max(50);
const Decimal = z.string().regex(/^\d{1,9}(\.\d{1,8})?$/);
export const S2LengthUnitSchema = z.enum(['cm', 'm']);
export const CONVERSION_UNITS = ['mm', 'cm', 'm', 'km', 'g', 'kg', 'tonnes', 'ml', 'litres', 'cm³', 'cm²', 'm²', 'hectares'] as const;
const ConversionUnitSchema = z.enum(CONVERSION_UNITS);
const Term = z.strictObject({ coefficient: z.int().min(1).max(60), power: z.int().min(1).max(12) });
const Point = z.tuple([z.int().min(-6).max(6), z.int().min(-6).max(6)]);

export const S2_TASK_SCHEMAS = [
  /** A relation given as ordered pairs; ask for its domain, its range, or whether it is a function. */
  z.strictObject({ skill: z.literal('mapping'), pairs: z.array(z.tuple([Small, Small])).min(3).max(6), ask: z.enum(['domain', 'range', 'function']) }),
  /** y = gradient × x + intercept, evaluated at each x. */
  z.strictObject({ skill: z.literal('table-of-values'), gradient: z.int().min(-5).max(5), intercept: z.int().min(-10).max(10), xs: z.array(z.int().min(-5).max(12)).min(3).max(6) }),
  z.strictObject({ skill: z.literal('rounding'), value: Decimal, places: z.int().min(1).max(4), mode: z.enum(['significant-figures', 'decimal-places']) }),
  /** The number mantissa × 10^exponent, written in or out of standard form. */
  z.strictObject({ skill: z.literal('standard-form'), mantissa: z.string().regex(/^[1-9](\.\d{1,3})?$/), exponent: z.int().min(-6).max(9), direction: z.enum(['to-standard', 'from-standard']) }),
  /** For `power`, the second term's power is the outer index and its coefficient is unused. */
  z.strictObject({ skill: z.literal('index-laws'), letter: z.enum(['x', 'y', 'm', 'n']), operation: z.enum(['multiply', 'divide', 'power']), first: Term, second: Term }),
  /** left[0]·x + left[1]  symbol  right[0]·x + right[1]. */
  z.strictObject({ skill: z.literal('linear-inequality'), left: z.tuple([Small, z.int().min(-500).max(500)]), right: z.tuple([Small, z.int().min(-500).max(500)]), symbol: z.enum(['<', '>', '≤', '≥']) }),
  /** The quadratic (x − r1)(x − r2), expanded, factorised or solved. */
  /** equivalent: is (x − r1)(x − r2) the same as x^2 + claim[0]x + claim[1]? perfect-square: is the expanded form a perfect square? */
  z.strictObject({ skill: z.literal('quadratic'), operation: z.enum(['expand', 'factorise', 'solve', 'equivalent', 'perfect-square']), roots: z.tuple([z.int().min(-30).max(30), z.int().min(-30).max(30)]), claim: z.tuple([z.int().min(-100).max(100), z.int().min(-900).max(900)]).optional() }),
  /** Corresponding lengths `small` and `large`; `known` is a length, area or volume of the smaller figure. */
  z.strictObject({ skill: z.literal('similar-figures'), measure: z.enum(['length', 'area', 'volume']), small: z.int().min(1).max(200), large: z.int().min(1).max(500), known: z.int().min(1).max(5000), unit: S2LengthUnitSchema,
    /** What the known amount counts when it is not a plain area or volume, such as people served. */
    quantity: z.enum(['people', 'litres']).optional() }),
  z.strictObject({ skill: z.literal('circle'), measure: z.enum(['circumference', 'area']), given: z.enum(['radius', 'diameter']), length: z.int().min(1).max(200), pi: z.enum(['22/7', '3.142']), unit: S2LengthUnitSchema }),
  z.strictObject({ skill: z.literal('rotation'), point: Point, turn: z.enum(['90-clockwise', '90-anticlockwise', '180']) }),
  /** legs[0] and legs[1] are the shorter sides; for `leg`, the hypotenuse and legs[0] are given. */
  z.strictObject({ skill: z.literal('pythagoras'), legs: z.tuple([z.int().min(1).max(200), z.int().min(1).max(200)]), find: z.enum(['hypotenuse', 'leg']), unit: z.enum(['cm', 'm', 'km']) }),
  z.strictObject({ skill: z.literal('solid'), solid: z.enum(['cube', 'cuboid']), measure: z.enum(['volume', 'surface-area']), length: z.int().min(1).max(100), width: z.int().min(1).max(100), height: z.int().min(1).max(100), unit: S2LengthUnitSchema }),
  z.strictObject({ skill: z.literal('unit-conversion'), value: Decimal, from: ConversionUnitSchema, to: ConversionUnitSchema }),
  /** simplify uses values[0]; add and subtract combine √values[0] and √values[1]; multiply finds their product. */
  z.strictObject({ skill: z.literal('surd'), operation: z.enum(['simplify', 'add', 'subtract', 'multiply', 'hypotenuse']), values: z.tuple([z.int().min(2).max(500), z.int().min(1).max(500)]) }),
  /** U = {1, 2, …, upper}; A is the members with the property (k is the multiple; factor uses upper). */
  z.strictObject({ skill: z.literal('set-count'), upper: z.int().min(5).max(50), property: z.enum(['even', 'odd', 'multiple', 'square', 'prime', 'factor']), k: z.int().min(2).max(12) }),
  /** The four regions of a two-set Venn diagram; `given` names which totals the question states. */
  z.strictObject({ skill: z.literal('two-sets'), onlyA: z.int().min(0).max(500), both: z.int().min(0).max(500), onlyB: z.int().min(0).max(500), neither: z.int().min(0).max(500),
    given: z.enum(['a-b-both', 'total-a-b-neither', 'total-a-b-both', 'total-a-only-a-neither']), ask: z.enum(['both', 'union', 'only-a', 'only-b', 'neither', 'b']) }),
] as const;

const S2TaskSchema = z.discriminatedUnion('skill', S2_TASK_SCHEMAS);
export type S2Task = z.infer<typeof S2TaskSchema>;
export const S2_SKILLS = S2_TASK_SCHEMAS.map((schema) => schema.shape.skill.value);
export function isS2Task(task: { skill: string }): task is S2Task { return (S2_SKILLS as readonly string[]).includes(task.skill); }

type Calculation = { ok: true; answer: string; explanation: string } | { ok: false; error: string };
const done = (answer: string | number, lines: readonly string[]): Calculation => ({ ok: true, answer: String(answer), explanation: lines.join('\n') });
const invalid = (error: string): Calculation => ({ ok: false, error });

/* ---------- number formatting ---------- */

/** Printed minus for working: −3. */
const minus = (value: number) => (value < 0 ? `−${Math.abs(value)}` : String(value));
/** Brackets around negatives in substitutions: (−3). */
const bracket = (value: number) => (value < 0 ? `(−${Math.abs(value)})` : String(value));
const signed = (value: number) => `${value < 0 ? '−' : '+'} ${Math.abs(value)}`;
function groupDigits(text: string): string {
  const [whole = '', fraction] = text.split('.');
  const grouped = whole.length > 4 ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : whole;
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

/** Exact decimals: value = n ÷ 10^scale. */
interface Dec { n: bigint; scale: number }
function parseDec(text: string): Dec { const [whole = '0', fraction = ''] = text.split('.'); return { n: BigInt(whole + fraction), scale: fraction.length }; }
function decText(value: Dec): string {
  if (value.scale <= 0) return (value.n * 10n ** BigInt(-value.scale)).toString();
  const digits = value.n.toString().padStart(value.scale + 1, '0');
  return `${digits.slice(0, -value.scale)}.${digits.slice(-value.scale)}`;
}
/** Rounds half up to the given number of decimal places (negative rounds to tens, hundreds, …). */
function roundDec(value: Dec, scale: number): Dec {
  if (scale >= value.scale) return { n: value.n * 10n ** BigInt(scale - value.scale), scale };
  const factor = 10n ** BigInt(value.scale - scale);
  const quotient = value.n / factor;
  return { n: (value.n % factor) * 2n >= factor ? quotient + 1n : quotient, scale };
}
/** The power of ten of the first non-zero digit. */
function leadingPower(value: Dec): number { return value.n.toString().length - 1 - value.scale; }
function digitAt(value: Dec, power: number): number { const shift = value.scale + power; return shift < 0 ? 0 : Number((value.n / 10n ** BigInt(shift)) % 10n); }
/** Exact rational to a decimal with at most `places` places, or null when it does not terminate in time. */
function rationalDecimal(numerator: number, denominator: number, places = 2): string | null {
  for (let scale = 0; scale <= places; scale++) {
    const scaled = numerator * 10 ** scale;
    if (scaled % denominator === 0) return decText({ n: BigInt(scaled / denominator), scale });
  }
  return null;
}
function trimDecimal(text: string): string { return text.includes('.') ? text.replace(/0+$/, '').replace(/\.$/, '') : text; }

/* ---------- algebra text ---------- */

const PLACE_NAMES: Record<number, string> = { 3: 'thousands', 2: 'hundreds', 1: 'tens', 0: 'units', [-1]: 'tenths', [-2]: 'hundredths', [-3]: 'thousandths', [-4]: 'ten-thousandths' };
function termText(coefficient: number, letter: string, power: number): string {
  return `${coefficient === 1 ? '' : coefficient}${letter}${power === 1 ? '' : `^${power}`}`;
}
/** ax + b with tidy coefficients: x − 3, −2x + 5, 7. */
export function linearText(a: number, b: number): string {
  const x = a === 0 ? '' : a === 1 ? 'x' : a === -1 ? '−x' : `${minus(a)}x`;
  if (!x) return minus(b);
  return b === 0 ? x : `${x} ${signed(b)}`;
}
/** x^2 + bx + c, dropping zero terms and coefficients of 1. Plain ASCII when `ascii`. */
function quadraticText(b: number, c: number, ascii = false): string {
  const sign = (value: number) => (value < 0 ? (ascii ? '-' : '−') : '+');
  const middle = b === 0 ? '' : ` ${sign(b)} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`;
  const end = c === 0 ? '' : ` ${sign(c)} ${Math.abs(c)}`;
  return `x^2${middle}${end}`;
}
function bracketText(p: number, ascii = false): string { return p === 0 ? 'x' : `(x ${p < 0 ? (ascii ? '-' : '−') : '+'} ${Math.abs(p)})`; }
/** (x + p)(x + q), x(x + q) or (x + p)^2. */
function factorsText(p: number, q: number, ascii = false): string {
  if (p === q) return p === 0 ? 'x^2' : `${bracketText(p, ascii)}^2`;
  const [first, second] = p === 0 ? [p, q] : q === 0 ? [q, p] : [p, q];
  return `${bracketText(first, ascii)}${bracketText(second, ascii)}`;
}
const SYMBOL_FLIP = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' } as const;

/* ---------- surds ---------- */

function squareSplit(value: number): { outside: number; inside: number } {
  let outside = 1;
  for (let factor = Math.floor(Math.sqrt(value)); factor > 1; factor--) if (value % (factor * factor) === 0) { outside = factor; break; }
  return { outside, inside: value / (outside * outside) };
}
function surdText(outside: number, inside: number, ascii = false): string {
  if (inside === 1) return String(outside);
  if (outside === 0) return '0';
  const sign = outside < 0 ? (ascii ? '-' : '−') : '';
  return `${sign}${Math.abs(outside) === 1 ? '' : Math.abs(outside)}√${inside}`;
}

/* ---------- sets ---------- */

function setMembers(task: Extract<S2Task, { skill: 'set-count' }>): number[] {
  const all = Array.from({ length: task.upper }, (_, index) => index + 1);
  const prime = (value: number) => value > 1 && all.slice(1, Math.floor(Math.sqrt(value))).every((factor) => value % factor !== 0);
  const tests = { even: (v: number) => v % 2 === 0, odd: (v: number) => v % 2 === 1, multiple: (v: number) => v % task.k === 0, square: (v: number) => Number.isInteger(Math.sqrt(v)), prime, factor: (v: number) => task.upper % v === 0 };
  return all.filter(tests[task.property]);
}
export function setDescription(task: Extract<S2Task, { skill: 'set-count' }>): string {
  return { even: 'even numbers', odd: 'odd numbers', multiple: `multiples of ${task.k}`, square: 'square numbers', prime: 'prime numbers', factor: `factors of ${task.upper}` }[task.property];
}
function twoSetTotals(task: Extract<S2Task, { skill: 'two-sets' }>) {
  const a = task.onlyA + task.both; const b = task.onlyB + task.both;
  return { a, b, union: task.onlyA + task.both + task.onlyB, total: task.onlyA + task.both + task.onlyB + task.neither };
}
const TWO_SET_ASKS: Record<Extract<S2Task, { skill: 'two-sets' }>['given'], readonly string[]> = {
  'a-b-both': ['union', 'only-a', 'only-b'], 'total-a-b-neither': ['both', 'union', 'only-a'], 'total-a-b-both': ['neither', 'union'], 'total-a-only-a-neither': ['both', 'b'],
};
export const TWO_SET_LABELS = { both: 'n(A ∩ B)', union: 'n(A ∪ B)', 'only-a': 'n(A ∩ B′)', 'only-b': 'n(A′ ∩ B)', neither: 'n(A ∪ B)′', b: 'n(B)' } as const;
/** The facts a two-set question states, as [label, value]. */
export function twoSetFacts(task: Extract<S2Task, { skill: 'two-sets' }>): [string, number][] {
  const t = twoSetTotals(task);
  return {
    'a-b-both': [['n(A)', t.a], ['n(B)', t.b], ['n(A ∩ B)', task.both]],
    'total-a-b-neither': [['n(U)', t.total], ['n(A)', t.a], ['n(B)', t.b], ['n(A ∪ B)′', task.neither]],
    'total-a-b-both': [['n(U)', t.total], ['n(A)', t.a], ['n(B)', t.b], ['n(A ∩ B)', task.both]],
    'total-a-only-a-neither': [['n(U)', t.total], ['n(A)', t.a], ['n(A ∩ B′)', task.onlyA], ['n(A ∪ B)′', task.neither]],
  }[task.given] as [string, number][];
}

/* ---------- units ---------- */

const UNIT_SCALE: Record<typeof CONVERSION_UNITS[number], { kind: string; power: number }> = {
  mm: { kind: 'length', power: 0 }, cm: { kind: 'length', power: 1 }, m: { kind: 'length', power: 3 }, km: { kind: 'length', power: 6 },
  g: { kind: 'mass', power: 0 }, kg: { kind: 'mass', power: 3 }, tonnes: { kind: 'mass', power: 6 },
  ml: { kind: 'capacity', power: 0 }, 'cm³': { kind: 'capacity', power: 0 }, litres: { kind: 'capacity', power: 3 },
  'cm²': { kind: 'area', power: 0 }, 'm²': { kind: 'area', power: 4 }, hectares: { kind: 'area', power: 8 },
};
const UNIT_FACTS: Partial<Record<string, string>> = {
  'mm-cm': '1 cm = 10 mm', 'cm-m': '1 m = 100 cm', 'mm-m': '1 m = 1000 mm', 'm-km': '1 km = 1000 m', 'cm-km': '1 km = 100,000 cm',
  'g-kg': '1 kg = 1000 g', 'kg-tonnes': '1 tonne = 1000 kg', 'ml-litres': '1 litre = 1000 ml', 'cm³-litres': '1 litre = 1000 cm³', 'ml-cm³': '1 ml = 1 cm³',
  'cm²-m²': '1 m² = 100 cm × 100 cm = 10,000 cm²', 'm²-hectares': '1 hectare = 10,000 m²',
};
function unitFact(from: string, to: string): string {
  const order = (a: string, b: string) => (UNIT_SCALE[a as keyof typeof UNIT_SCALE].power <= UNIT_SCALE[b as keyof typeof UNIT_SCALE].power ? `${a}-${b}` : `${b}-${a}`);
  return UNIT_FACTS[order(from, to)] ?? `1 ${from} = ${10 ** (UNIT_SCALE[from as keyof typeof UNIT_SCALE].power - UNIT_SCALE[to as keyof typeof UNIT_SCALE].power)} ${to}`;
}

/* ---------- task text ---------- */

export function pairsText(pairs: readonly (readonly [number, number])[]): string {
  return `{${pairs.map(([x, y]) => `(${minus(x)}, ${minus(y)})`).join(', ')}}`;
}
function inequalityText(task: Extract<S2Task, { skill: 'linear-inequality' }>): string {
  return `${linearText(...task.left)} ${task.symbol} ${linearText(...task.right)}`;
}
function indexQuestion(task: Extract<S2Task, { skill: 'index-laws' }>): string {
  const first = termText(task.first.coefficient, task.letter, task.first.power);
  if (task.operation === 'power') return `(${first})^${task.second.power}`;
  return `${first} ${task.operation === 'multiply' ? '×' : '÷'} ${termText(task.second.coefficient, task.letter, task.second.power)}`;
}
function standardValue(task: Extract<S2Task, { skill: 'standard-form' }>): Dec {
  const mantissa = parseDec(task.mantissa);
  return { n: mantissa.n, scale: mantissa.scale - task.exponent };
}
export function ordinaryNumber(task: Extract<S2Task, { skill: 'standard-form' }>): string { return groupDigits(decText(standardValue(task))); }
function standardText(mantissa: string, exponent: number, ascii = false): string { return `${mantissa} × 10^${ascii ? exponent : minus(exponent)}`; }
const AREA = { cm: 'cm²', m: 'm²' } as const; const VOLUME = { cm: 'cm³', m: 'm³' } as const;
function measureUnit(task: S2Task): string | null {
  switch (task.skill) {
    case 'similar-figures': return task.quantity ?? (task.measure === 'length' ? task.unit : task.measure === 'area' ? AREA[task.unit] : VOLUME[task.unit]);
    case 'circle': return task.measure === 'area' ? AREA[task.unit] : task.unit;
    case 'pythagoras': return task.unit;
    case 'solid': return task.measure === 'volume' ? VOLUME[task.unit] : AREA[task.unit];
    case 'unit-conversion': return task.to;
    default: return null;
  }
}
function hypotenuse(task: Extract<S2Task, { skill: 'pythagoras' }>): number { return Math.sqrt(task.legs[0] ** 2 + task.legs[1] ** 2); }

/** The printed task line under a guided story, and the description for screen readers. */
export function describeS2Task(task: S2Task): string {
  switch (task.skill) {
    case 'mapping': return `Relation: ${pairsText(task.pairs)}. ${task.ask === 'function' ? 'Is it a function? Give a reason.' : `Write down the ${task.ask}.`}`;
    case 'table-of-values': return `y = ${linearText(task.gradient, task.intercept)}. Find y when x = ${task.xs.map(minus).join(', ')}.`;
    case 'rounding': return `Write ${groupDigits(task.value)} correct to ${task.places} ${task.mode === 'significant-figures' ? 'significant figure' : 'decimal place'}${task.places === 1 ? '' : 's'}.`;
    case 'standard-form': return task.direction === 'to-standard' ? `Write ${ordinaryNumber(task)} in standard form.` : `Write ${standardText(task.mantissa, task.exponent)} as an ordinary number.`;
    case 'index-laws': return `Simplify ${indexQuestion(task)}.`;
    case 'linear-inequality': return `Solve ${inequalityText(task)}.`;
    case 'quadratic': {
      const [p, q] = [-task.roots[0], -task.roots[1]];
      if (task.operation === 'equivalent') return `Is ${factorsText(p, q)} equivalent to ${quadraticText(task.claim?.[0] ?? 0, task.claim?.[1] ?? 0)}? Expand to check.`;
      if (task.operation === 'perfect-square') return `Is ${quadraticText(p + q, p * q)} a perfect square? If it is, write it as (x + a)^2.`;
      return task.operation === 'expand' ? `Expand ${factorsText(p, q)}.` : task.operation === 'factorise' ? `Factorise ${quadraticText(p + q, p * q)}.` : `Solve ${quadraticText(p + q, p * q)} = 0.`;
    }
    case 'similar-figures': return task.measure === 'length'
      ? `Similar figures: corresponding sides ${task.small} ${task.unit} and ${task.large} ${task.unit}. Another side of the smaller figure is ${task.known} ${task.unit}. Find the matching side of the larger figure.`
      : `Similar figures: corresponding lengths ${task.small} ${task.unit} and ${task.large} ${task.unit}. The smaller figure has ${task.measure} ${task.known} ${measureUnit(task)}. Find the ${task.measure} of the larger figure.`;
    case 'circle': return `A circle has ${task.given} ${task.length} ${task.unit}. Use π = ${task.pi}. Find its ${task.measure}.`;
    case 'rotation': return `Rotate P (${task.point.map(minus).join(', ')}) ${task.turn === '180' ? 'through 180°' : `through 90° ${task.turn === '90-clockwise' ? 'clockwise' : 'anticlockwise'}`} about the origin. Write the coordinates of the image.`;
    case 'pythagoras': return task.find === 'hypotenuse'
      ? `A right-angled triangle has shorter sides ${task.legs[0]} ${task.unit} and ${task.legs[1]} ${task.unit}. Find the hypotenuse.`
      : `A right-angled triangle has hypotenuse ${hypotenuse(task)} ${task.unit} and one shorter side ${task.legs[0]} ${task.unit}. Find the other shorter side.`;
    case 'solid': return task.solid === 'cube'
      ? `A cube has edges of ${task.length} ${task.unit}. Find its ${task.measure === 'volume' ? 'volume' : 'total surface area'}.`
      : `A cuboid measures ${task.length} ${task.unit} by ${task.width} ${task.unit} by ${task.height} ${task.unit}. Find its ${task.measure === 'volume' ? 'volume' : 'total surface area'}.`;
    case 'unit-conversion': return `Change ${groupDigits(task.value)} ${task.from} to ${task.to}.`;
    case 'surd': {
      const [a, b] = task.values;
      if (task.operation === 'hypotenuse') return `A right-angled triangle has shorter sides ${a} and ${b}. Find the exact length of the hypotenuse in simplest surd form.`;
      return task.operation === 'simplify' ? `Simplify √${a}.` : task.operation === 'multiply' ? `Simplify √${a} × √${b}.` : `Simplify √${a} ${task.operation === 'add' ? '+' : '−'} √${b}.`;
    }
    case 'set-count': return `U = {1, 2, 3, …, ${task.upper}}. A = {${setDescription(task)}}. Find n(A).`;
    case 'two-sets': return `${twoSetFacts(task).map(([label, value]) => `${label} = ${value}`).join(', ')}. Find ${TWO_SET_LABELS[task.ask]}.`;
  }
}

/** Exam wording for a short-response item. */
export function s2ItemText(task: S2Task): string {
  switch (task.skill) {
    case 'mapping': return task.ask === 'function' ? `A relation is given by the ordered pairs ${pairsText(task.pairs)}. State whether the relation is a function. Give a reason for your answer.` : `A relation is given by the ordered pairs ${pairsText(task.pairs)}. Write down the ${task.ask} of the relation.`;
    case 'table-of-values': return `Copy and complete the table of values for y = ${linearText(task.gradient, task.intercept)} for x = ${task.xs.map(minus).join(', ')}.`;
    case 'rounding': return `Write ${groupDigits(task.value)} correct to ${task.places} ${task.mode === 'significant-figures' ? 'significant figure' : 'decimal place'}${task.places === 1 ? '' : 's'}.`;
    case 'standard-form': return task.direction === 'to-standard' ? `Express ${ordinaryNumber(task)} in standard form.` : `Write ${standardText(task.mantissa, task.exponent)} as an ordinary number.`;
    case 'index-laws': return `Simplify ${indexQuestion(task)}.`;
    case 'linear-inequality': return `Solve the inequality ${inequalityText(task)}.`;
    case 'quadratic': {
      const [p, q] = [-task.roots[0], -task.roots[1]];
      if (task.operation === 'equivalent') return `Show whether ${factorsText(p, q)} and ${quadraticText(task.claim?.[0] ?? 0, task.claim?.[1] ?? 0)} are equivalent expressions.`;
      if (task.operation === 'perfect-square') return `Determine whether ${quadraticText(p + q, p * q)} is a perfect square. If it is, write it in the form (x + a)^2.`;
      return task.operation === 'expand' ? `Expand and simplify ${factorsText(p, q)}.` : task.operation === 'factorise' ? `Factorise completely ${quadraticText(p + q, p * q)}.` : `Solve the equation ${quadraticText(p + q, p * q)} = 0.`;
    }
    case 'similar-figures': return task.measure === 'length'
      ? `Two triangles are similar. A side of ${task.small} ${task.unit} in the smaller triangle corresponds to a side of ${task.large} ${task.unit} in the larger one. Another side of the smaller triangle is ${task.known} ${task.unit}. Find the corresponding side of the larger triangle.`
      : `Two similar ${task.measure === 'area' ? 'rectangles' : 'containers'} have corresponding lengths of ${task.small} ${task.unit} and ${task.large} ${task.unit}. The smaller one has ${task.measure === 'area' ? 'an area' : 'a volume'} of ${task.known} ${measureUnit(task)}. Find the ${task.measure} of the larger one.`;
    case 'circle': return `Find the ${task.measure} of a circle of ${task.given} ${task.length} ${task.unit}. (Take π = ${task.pi}.)`;
    case 'rotation': return `The point P (${task.point.map(minus).join(', ')}) is rotated ${task.turn === '180' ? 'through 180°' : `through 90° ${task.turn === '90-clockwise' ? 'clockwise' : 'anticlockwise'}`} about the origin. Find the coordinates of its image P′.`;
    case 'pythagoras': return task.find === 'hypotenuse'
      ? `The two shorter sides of a right-angled triangle are ${task.legs[0]} ${task.unit} and ${task.legs[1]} ${task.unit}. Find the length of the hypotenuse.`
      : `The hypotenuse of a right-angled triangle is ${hypotenuse(task)} ${task.unit} and one of the shorter sides is ${task.legs[0]} ${task.unit}. Find the length of the third side.`;
    case 'solid': return task.solid === 'cube'
      ? `Find the ${task.measure === 'volume' ? 'volume' : 'total surface area'} of a cube of side ${task.length} ${task.unit}.`
      : `Find the ${task.measure === 'volume' ? 'volume' : 'total surface area'} of a closed cuboid ${task.length} ${task.unit} long, ${task.width} ${task.unit} wide and ${task.height} ${task.unit} high.`;
    case 'unit-conversion': return `Convert ${groupDigits(task.value)} ${task.from} to ${task.to}.`;
    case 'surd': return task.operation === 'hypotenuse' ? describeS2Task(task) : `${describeS2Task(task)} Leave your answer in surd form where necessary.`;
    case 'set-count': return `Given that U = {1, 2, 3, …, ${task.upper}} and A = {${setDescription(task)}}, list the members of A and state n(A).`;
    case 'two-sets': return `Given that ${twoSetFacts(task).map(([label, value]) => `${label} = ${value}`).join(', ')}, find ${TWO_SET_LABELS[task.ask]}.`;
  }
}

/** Numbers the answer depends on; a reworded or edited item must keep them. */
export function s2KeyNumbers(task: S2Task): number[] {
  switch (task.skill) {
    case 'mapping': return task.pairs.flat().map(Math.abs);
    case 'table-of-values': return [Math.abs(task.gradient), Math.abs(task.intercept)].filter((value) => value > 1);
    case 'rounding': return [Number(task.value), task.places];
    case 'standard-form': return task.direction === 'from-standard' ? [Number(task.mantissa), Math.abs(task.exponent)] : [];
    case 'index-laws': return [task.first.power, task.second.power].filter((power) => power > 1);
    case 'linear-inequality': return [...task.left, ...task.right].map(Math.abs).filter((value) => value > 1);
    case 'quadratic': return task.operation === 'equivalent' && task.claim ? task.claim.map(Math.abs).filter((value) => value > 1) : [];
    case 'similar-figures': return [task.small, task.large, task.known];
    case 'circle': return [task.length];
    case 'rotation': return task.point.map(Math.abs);
    case 'pythagoras': return task.find === 'hypotenuse' ? [...task.legs] : [hypotenuse(task), task.legs[0]];
    case 'solid': return task.solid === 'cube' ? [task.length] : [task.length, task.width, task.height];
    case 'unit-conversion': return [Number(task.value)];
    case 'surd': return task.operation === 'simplify' ? [task.values[0]] : [...task.values];
    case 'set-count': return [task.upper];
    case 'two-sets': return twoSetFacts(task).map(([, value]) => value);
  }
}

/* ---------- calculation ---------- */

export function calculateS2Task(task: S2Task): Calculation {
  switch (task.skill) {
    case 'mapping': {
      const domain = [...new Set(task.pairs.map(([x]) => x))].sort((a, b) => a - b);
      const range = [...new Set(task.pairs.map(([, y]) => y))].sort((a, b) => a - b);
      const intro = ['A relation pairs each first number (an input) with a second number (an output).', `Ordered pairs: ${pairsText(task.pairs)}.`];
      if (task.ask === 'domain') return done(`{${domain.join(', ')}}`, [...intro, 'The domain is the set of all the first numbers (inputs).', `First numbers: ${task.pairs.map(([x]) => minus(x)).join(', ')}.`, 'Write each number once.', `Domain = {${domain.map(minus).join(', ')}}.`]);
      if (task.ask === 'range') return done(`{${range.join(', ')}}`, [...intro, 'The range is the set of all the second numbers (outputs, or images).', `Second numbers: ${task.pairs.map(([, y]) => minus(y)).join(', ')}.`, 'Write each number once.', `Range = {${range.map(minus).join(', ')}}.`]);
      const clash = domain.find((x) => new Set(task.pairs.filter(([input]) => input === x).map(([, y]) => y)).size > 1);
      if (clash === undefined) return done('yes', [...intro, 'A relation is a function when every input has exactly one output.', ...domain.map((x) => `${minus(x)} → ${task.pairs.filter(([input]) => input === x).map(([, y]) => minus(y)).join(', ')}`), 'Each input maps to only one output.', 'Answer: yes, it is a function.']);
      return done('no', [...intro, 'A relation is a function when every input has exactly one output.', `The input ${minus(clash)} maps to ${task.pairs.filter(([input]) => input === clash).map(([, y]) => minus(y)).join(' and ')}.`, 'One input has two different outputs.', 'Answer: no, it is not a function.']);
    }
    case 'table-of-values': {
      const ys = task.xs.map((x) => task.gradient * x + task.intercept);
      return done(ys.join(', '), [`For each x, substitute into y = ${linearText(task.gradient, task.intercept)}.`,
        ...task.xs.map((x, index) => `x = ${minus(x)}: y = ${task.gradient} × ${bracket(x)} ${signed(task.intercept)} = ${minus(task.gradient * x)} ${signed(task.intercept)} = ${minus(ys[index] ?? 0)}.`),
        `Table: x = ${task.xs.map(minus).join(', ')}; y = ${ys.map(minus).join(', ')}.`]);
    }
    case 'rounding': {
      const value = parseDec(task.value);
      if (value.n === 0n) return invalid('Choose a number that is not zero.');
      const lead = leadingPower(value);
      const scale = task.mode === 'significant-figures' ? task.places - 1 - lead : task.places;
      if (scale >= value.scale) return invalid('The number already has no more figures than asked for.');
      const rounded = roundDec(value, scale);
      if (task.mode === 'significant-figures' && rounded.n !== 0n && leadingPower(rounded) !== lead) return invalid('Rounding carries into a new place; choose a different number.');
      const answer = decText(rounded);
      const next = digitAt(value, -scale - 1);
      const lastKept = digitAt(value, -scale);
      const place = PLACE_NAMES[-scale] ?? `10^${-scale}`;
      const first = digitAt(value, lead);
      return done(answer, [
        ...(task.mode === 'significant-figures'
          ? ['Significant figures start at the first non-zero digit.', `The first significant figure is ${first}, in the ${PLACE_NAMES[lead] ?? `10^${lead}`} place.`, `Keep ${task.places} significant figure${task.places === 1 ? '' : 's'}; the last one kept is in the ${place} place.`]
          : [`Keep ${task.places} digit${task.places === 1 ? '' : 's'} after the decimal point; the last one kept is in the ${place} place.`]),
        `The last digit kept is ${lastKept}. The next digit is ${next}.`,
        next >= 5 ? `${next} is 5 or more, so round up: the last kept digit becomes ${(lastKept + 1) % 10}${lastKept === 9 ? ', carrying 1 to the left' : ''}.` : `${next} is less than 5, so the kept digits stay the same.`,
        ...(scale < 0 ? ['Fill the places before the decimal point with zeros, so the size of the number stays the same.'] : task.mode === 'significant-figures' && /\.\d*0$/.test(answer) ? ['Keep the final zero: it is a significant figure.'] : []),
        `Answer: ${groupDigits(answer)}.`,
      ]);
    }
    case 'standard-form': {
      const ordinary = ordinaryNumber(task);
      const moves = Math.abs(task.exponent);
      const lines = ['Standard form is A × 10^n, where 1 ≤ A < 10 and n is a whole number.'];
      if (task.direction === 'to-standard') return done(standardText(task.mantissa, task.exponent, true), [...lines,
        `Place the decimal point after the first non-zero digit: A = ${task.mantissa}.`,
        task.exponent === 0 ? 'The point does not move, so n = 0.' : `Count the places the point moves to get from ${ordinary} to ${task.mantissa}: ${moves} place${moves === 1 ? '' : 's'} to the ${task.exponent > 0 ? 'left' : 'right'}.`,
        task.exponent > 0 ? `Moving left means the number was large, so n = ${task.exponent}.` : task.exponent < 0 ? `Moving right means the number was smaller than 1, so n = ${minus(task.exponent)}.` : '',
        `Answer: ${standardText(task.mantissa, task.exponent)}.`].filter(Boolean));
      return done(decText(standardValue(task)), [...lines,
        task.exponent >= 0 ? `Multiplying by 10^${task.exponent} moves the decimal point ${moves} place${moves === 1 ? '' : 's'} to the right.` : `Multiplying by 10^${minus(task.exponent)} moves the decimal point ${moves} place${moves === 1 ? '' : 's'} to the left.`,
        'Fill any empty places with zeros.', `Answer: ${ordinary}.`]);
    }
    case 'index-laws': {
      const { letter, first, second } = task;
      if (task.operation === 'multiply') {
        const answer = termText(first.coefficient * second.coefficient, letter, first.power + second.power);
        return done(answer, [`When multiplying powers of the same base, add the indices: ${letter}^a × ${letter}^b = ${letter}^(a + b).`,
          `Multiply the numbers: ${first.coefficient} × ${second.coefficient} = ${first.coefficient * second.coefficient}.`,
          `Add the indices: ${first.power} + ${second.power} = ${first.power + second.power}.`, `Answer: ${answer}.`]);
      }
      if (task.operation === 'divide') {
        if (first.coefficient % second.coefficient !== 0 || first.power <= second.power) return invalid('Choose a division with a whole-number coefficient and a positive index.');
        const answer = termText(first.coefficient / second.coefficient, letter, first.power - second.power);
        return done(answer, [`When dividing powers of the same base, subtract the indices: ${letter}^a ÷ ${letter}^b = ${letter}^(a − b).`,
          `Divide the numbers: ${first.coefficient} ÷ ${second.coefficient} = ${first.coefficient / second.coefficient}.`,
          `Subtract the indices: ${first.power} − ${second.power} = ${first.power - second.power}.`, `Answer: ${answer}.`]);
      }
      const coefficient = first.coefficient ** second.power;
      if (coefficient > 100_000) return invalid('Choose a smaller number inside the bracket.');
      const answer = termText(coefficient, letter, first.power * second.power);
      return done(answer, [`For a power of a power, multiply the indices: (${letter}^a)^b = ${letter}^(a × b).`, 'Every factor inside the bracket is raised to the outside power.',
        ...(first.coefficient === 1 ? [] : [`${first.coefficient}^${second.power} = ${Array(second.power).fill(first.coefficient).join(' × ')} = ${coefficient}.`]),
        `Multiply the indices: ${first.power} × ${second.power} = ${first.power * second.power}.`, `Answer: ${answer}.`]);
    }
    case 'linear-inequality': {
      const [a, b] = task.left; const [c, d] = task.right;
      const coefficient = a - c; const constant = d - b;
      if (coefficient === 0) return invalid('The x terms cancel; choose different coefficients.');
      if (constant % coefficient !== 0) return invalid('This practice uses whole-number solutions.');
      const k = constant / coefficient;
      const symbol = coefficient < 0 ? SYMBOL_FLIP[task.symbol] : task.symbol;
      const test = symbol === '<' || symbol === '≤' ? k - 1 : k + 1;
      return done(`x ${symbol} ${k}`, [`Solve an inequality like an equation, doing the same to both sides.`,
        `Start: ${inequalityText(task)}.`,
        ...(c === 0 ? [] : [`Take ${linearText(c, 0)} from both sides: ${linearText(coefficient, b)} ${task.symbol} ${minus(d)}.`]),
        ...(b === 0 ? [] : [`Take ${minus(b)} from both sides: ${linearText(coefficient, 0)} ${task.symbol} ${minus(d)} − ${bracket(b)} = ${minus(constant)}.`]),
        coefficient === 1 ? `So x ${symbol} ${minus(k)}.` : `Divide both sides by ${minus(coefficient)}: x ${symbol} ${minus(constant)} ÷ ${bracket(coefficient)} = ${minus(k)}.`,
        ...(coefficient < 0 ? ['Dividing by a negative number reverses the inequality sign.'] : []),
        `Check with x = ${minus(test)}: ${linearText(a, b).replace('x', `(${minus(test)})`)} = ${minus(a * test + b)} and ${linearText(c, d).replace('x', `(${minus(test)})`)} = ${minus(c * test + d)}; ${minus(a * test + b)} ${task.symbol} ${minus(c * test + d)} is true.`,
        `Answer: x ${symbol} ${minus(k)}.`]);
    }
    case 'quadratic': {
      const [r1, r2] = task.roots; const p = -r1; const q = -r2; const b = p + q; const c = p * q;
      if (task.operation === 'equivalent') {
        if (!task.claim) return invalid('Give the expression to compare.');
        const same = task.claim[0] === b && task.claim[1] === c;
        return done(same ? 'yes' : 'no', ['Two expressions are equivalent when they are equal for every value of x. Expand the brackets and compare.',
          `${factorsText(p, q)} = x^2 + (${minus(p)} + ${minus(q)})x + (${minus(p)} × ${minus(q)}) = ${quadraticText(b, c)}.`,
          same ? `This matches ${quadraticText(task.claim[0], task.claim[1])}, so they are equivalent.` : `This is not the same as ${quadraticText(task.claim[0], task.claim[1])}, so they are not equivalent.`, `Answer: ${same ? 'yes' : 'no'}.`]);
      }
      if (task.operation === 'perfect-square') {
        const square = r1 === r2 && r1 !== 0;
        return done(square ? factorsText(p, q, true) : 'no', ['A perfect square has the form x^2 + 2ax + a^2 = (x + a)^2: the last term is a square and the middle term is twice its square root.',
          `Here the middle coefficient is ${minus(b)}, so half of it is ${minus(b / 2)}, and (${minus(b / 2)})^2 = ${b * b / 4}.`,
          square ? `The last term is ${minus(c)}, which matches, so ${quadraticText(b, c)} = ${factorsText(p, q)}.` : `The last term is ${minus(c)}, not ${b * b / 4}, so it is not a perfect square.`, `Answer: ${square ? factorsText(p, q) : 'not a perfect square'}.`]);
      }
      if (task.operation === 'expand') return done(quadraticText(b, c, true), ['Multiply each term in the first bracket by each term in the second bracket.',
        `x × x = x^2; x × ${bracket(q)} = ${minus(q)}x; ${bracket(p)} × x = ${minus(p)}x; ${bracket(p)} × ${bracket(q)} = ${minus(c)}.`,
        `Collect the like terms: ${minus(q)}x + ${bracket(p)}x = ${minus(b)}x.`, `Answer: ${quadraticText(b, c)}.`]);
      const factorSteps = p === -q && p !== 0
        ? [`This is a difference of two squares: x^2 − ${Math.abs(p)}^2 = (x − ${Math.abs(p)})(x + ${Math.abs(p)}).`]
        : [`Find two numbers that multiply to ${minus(c)} and add to ${minus(b)}.`, `They are ${minus(p)} and ${minus(q)}: ${bracket(p)} × ${bracket(q)} = ${minus(c)} and ${bracket(p)} + ${bracket(q)} = ${minus(b)}.`];
      if (task.operation === 'factorise') return done(factorsText(p, q, true), [...factorSteps, `So ${quadraticText(b, c)} = ${factorsText(p, q)}.`, `Check by expanding: ${factorsText(p, q)} = ${quadraticText(b, c)}.`]);
      const roots = [...new Set([r1, r2])].sort((left, right) => left - right);
      return done(roots.map((root) => `x = ${root}`).join(' or '), [...factorSteps, `${quadraticText(b, c)} = 0 becomes ${factorsText(p, q)} = 0.`,
        'If two factors multiply to give 0, at least one of them is 0.',
        ...roots.map((root) => `${root === 0 ? 'x = 0' : `x ${signed(-root)} = 0, so x = ${minus(root)}`}.`),
        ...roots.map((root) => `Check x = ${minus(root)}: ${bracket(root)}^2 ${signed(b)} × ${bracket(root)} ${signed(c)} = ${root * root + b * root + c}.`),
        `Answer: ${roots.map((root) => `x = ${minus(root)}`).join(' or ')}.`]);
    }
    case 'similar-figures': {
      const power = { length: 1, area: 2, volume: 3 }[task.measure];
      const answer = rationalDecimal(task.known * task.large ** power, task.small ** power);
      if (answer === null || task.small === task.large) return invalid('Choose lengths that give a clear scale factor and an exact answer.');
      const k = rationalDecimal(task.large, task.small, 3) ?? `${task.large}/${task.small}`;
      const unit = measureUnit(task) ?? '';
      const factorName = { length: 'Linear scale factor', area: 'Area scale factor', volume: 'Volume scale factor' }[task.measure];
      return done(answer, [`In similar figures, corresponding lengths are in the same ratio.`,
        `Linear scale factor k = larger length ÷ smaller length = ${task.large} ÷ ${task.small} = ${k}.`,
        ...(task.measure === 'length' ? [] : [`${factorName} = k^${power} = (${task.large}/${task.small})^${power}.`]),
        `${task.measure === 'length' ? 'Larger side' : `Larger ${task.measure}`} = ${task.known} × ${task.measure === 'length' ? `${task.large}/${task.small}` : `(${task.large}/${task.small})^${power}`}`,
        `= ${task.known * task.large ** power} ÷ ${task.small ** power}`, `= ${answer} ${unit}.`]);
    }
    case 'circle': {
      const [numerator, denominator] = task.pi === '22/7' ? [22, 7] : [3142, 1000];
      const radius2 = task.given === 'radius' ? task.length * 2 : task.length; // twice the radius, kept whole
      const top = task.measure === 'circumference' ? numerator * radius2 : numerator * radius2 * radius2;
      const bottom = task.measure === 'circumference' ? denominator : denominator * 4;
      const answer = rationalDecimal(top, bottom, 4);
      if (answer === null) return invalid(`Choose a ${task.given} that gives an exact answer with π = ${task.pi}.`);
      const r = task.given === 'radius' ? String(task.length) : trimDecimal(decText({ n: BigInt(task.length * 5), scale: 1 }));
      const unit = measureUnit(task) ?? '';
      return done(answer, [
        ...(task.given === 'diameter' ? [`Radius = diameter ÷ 2 = ${task.length} ÷ 2 = ${r} ${task.unit}.`] : []),
        ...(task.measure === 'circumference'
          ? [`Circumference C = 2πr${task.given === 'diameter' ? ' (or πd)' : ''}.`, `C = 2 × ${task.pi} × ${r}`, `= ${answer} ${unit}.`]
          : ['Area A = πr^2.', `A = ${task.pi} × ${r} × ${r}`, `= ${answer} ${unit}.`])]);
    }
    case 'rotation': {
      const [x, y] = task.point;
      const image = task.turn === '90-clockwise' ? [y, -x] : task.turn === '90-anticlockwise' ? [-y, x] : [-x, -y];
      const rule = task.turn === '90-clockwise' ? '(x, y) → (y, −x)' : task.turn === '90-anticlockwise' ? '(x, y) → (−y, x)' : '(x, y) → (−x, −y)';
      return done(`(${image.join(', ')})`, [`A rotation about the origin keeps every point the same distance from the origin.`,
        `For ${task.turn === '180' ? 'a half turn (180°)' : `a quarter turn (90°) ${task.turn === '90-clockwise' ? 'clockwise' : 'anticlockwise'}`}: ${rule}.`,
        `P = (${minus(x)}, ${minus(y)}), so P′ = (${image.map(minus).join(', ')}).`,
        `Check: the distance squared from the origin is ${x * x + y * y} for both P and P′.`]);
    }
    case 'pythagoras': {
      const c = hypotenuse(task); const [a, b] = task.legs;
      if (!Number.isInteger(c)) return invalid('Choose sides that make a whole-number hypotenuse.');
      if (task.find === 'hypotenuse') return done(c, ['Pythagoras’ theorem: in a right-angled triangle, c^2 = a^2 + b^2, where c is the hypotenuse (the longest side, opposite the right angle).',
        `c^2 = ${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${c * c}.`, `c = √${c * c} = ${c} ${task.unit}.`]);
      return done(b, ['Pythagoras’ theorem: c^2 = a^2 + b^2, so a shorter side b satisfies b^2 = c^2 − a^2.',
        `b^2 = ${c}^2 − ${a}^2 = ${c * c} − ${a * a} = ${b * b}.`, `b = √${b * b} = ${b} ${task.unit}.`]);
    }
    case 'solid': {
      const [l, w, h] = task.solid === 'cube' ? [task.length, task.length, task.length] : [task.length, task.width, task.height];
      const unit = measureUnit(task) ?? '';
      if (task.measure === 'volume') {
        const volume = l * w * h;
        return done(volume, [task.solid === 'cube' ? 'Volume of a cube = side × side × side.' : 'Volume of a cuboid = length × width × height.', `= ${l} × ${w} × ${h}`, `= ${volume} ${unit}.`]);
      }
      if (task.solid === 'cube') return done(6 * l * l, ['A cube has 6 equal square faces.', `Area of one face = ${l} × ${l} = ${l * l} ${unit}.`, `Total surface area = 6 × ${l * l} = ${6 * l * l} ${unit}.`]);
      const area = 2 * (l * w + l * h + w * h);
      return done(area, ['A closed cuboid has 6 rectangular faces in 3 equal pairs.', `Top and bottom: 2 × ${l} × ${w} = ${2 * l * w}.`, `Front and back: 2 × ${l} × ${h} = ${2 * l * h}.`, `Two ends: 2 × ${w} × ${h} = ${2 * w * h}.`, `Total = ${2 * l * w} + ${2 * l * h} + ${2 * w * h} = ${area} ${unit}.`]);
    }
    case 'unit-conversion': {
      const from = UNIT_SCALE[task.from]; const to = UNIT_SCALE[task.to];
      if (from.kind !== to.kind || task.from === task.to) return invalid('Convert between two different units of the same kind.');
      const shift = from.power - to.power;
      const value = parseDec(task.value);
      const answer = trimDecimal(decText({ n: value.n, scale: value.scale - shift }));
      const factor = (10 ** Math.abs(shift)).toLocaleString('en-UG');
      return done(answer, [unitFact(task.from, task.to) + '.',
        shift === 0 ? `The two units are equal in size, so the number stays ${groupDigits(task.value)}.` : shift > 0 ? `Changing to a smaller unit gives a larger number, so multiply by ${factor}.` : `Changing to a larger unit gives a smaller number, so divide by ${factor}.`,
        ...(shift === 0 ? [] : [`${groupDigits(task.value)} ${shift > 0 ? '×' : '÷'} ${factor} = ${groupDigits(answer)}.`]), `Answer: ${groupDigits(answer)} ${task.to}.`]);
    }
    case 'surd': {
      const [a, b] = task.values;
      if (task.operation === 'hypotenuse') {
        const total = a * a + b * b; const split = squareSplit(total);
        if (split.inside === 1) return invalid('Choose sides whose hypotenuse is not a whole number.');
        return done(surdText(split.outside, split.inside, true), ['By Pythagoras’ theorem, hypotenuse^2 = a^2 + b^2.', `${a}^2 + ${b}^2 = ${a * a} + ${b * b} = ${total}.`, `Hypotenuse = √${total}. ${total} is not a square number, so the exact length is a surd.`, ...(split.outside === 1 ? [] : [`√${total} = √${split.outside * split.outside} × √${split.inside} = ${surdText(split.outside, split.inside)}.`]), `Answer: ${surdText(split.outside, split.inside)}.`]);
      }
      const first = squareSplit(a); const second = squareSplit(b);
      const simplify = (value: number, split: { outside: number; inside: number }) => split.outside === 1 ? `√${value} cannot be simplified.` : `√${value} = √(${split.outside * split.outside} × ${split.inside}) = √${split.outside * split.outside} × √${split.inside} = ${surdText(split.outside, split.inside)}.`;
      if (task.operation === 'simplify') {
        if (first.outside === 1 || first.inside === 1) return invalid('Choose a number with a square factor that is not itself a square.');
        return done(surdText(first.outside, first.inside, true), ['Find the largest square number that divides the number under the root.', `The largest square factor of ${a} is ${first.outside * first.outside}.`, simplify(a, first), `Answer: ${surdText(first.outside, first.inside)}.`]);
      }
      if (task.operation === 'multiply') {
        const product = squareSplit(a * b);
        return done(surdText(product.outside, product.inside, true), ['√a × √b = √(a × b).', `√${a} × √${b} = √${a * b}.`, ...(product.outside === 1 ? [] : [simplify(a * b, product)]), `Answer: ${surdText(product.outside, product.inside)}.`]);
      }
      if (first.inside !== second.inside || first.inside === 1) return invalid('Choose two surds that simplify to the same surd.');
      const total = task.operation === 'add' ? first.outside + second.outside : first.outside - second.outside;
      return done(surdText(total, first.inside, true), ['Only like surds (the same number under the root) can be added or subtracted.', simplify(a, first), simplify(b, second),
        `${surdText(first.outside, first.inside)} ${task.operation === 'add' ? '+' : '−'} ${surdText(second.outside, second.inside)} = (${first.outside} ${task.operation === 'add' ? '+' : '−'} ${second.outside})√${first.inside} = ${surdText(total, first.inside)}.`]);
    }
    case 'set-count': {
      const members = setMembers(task);
      if (members.length === 0) return invalid('Choose a set with at least one member.');
      return done(members.length, [`n(A) means the number of members (elements) in set A.`, `A = {${setDescription(task)} from 1 to ${task.upper}}.`, `A = {${members.join(', ')}}.`, `Count the members: n(A) = ${members.length}.`]);
    }
    case 'two-sets': {
      if (!TWO_SET_ASKS[task.given].includes(task.ask)) return invalid('That question cannot be answered from the facts given.');
      const t = twoSetTotals(task);
      const steps: string[] = ['Draw two overlapping circles, A and B, inside a rectangle for U. The overlap is A ∩ B.'];
      if (task.given === 'total-a-only-a-neither') steps.push(`n(A ∩ B) = n(A) − n(A ∩ B′) = ${t.a} − ${task.onlyA} = ${task.both}.`, `n(B) = n(U) − n(A ∩ B′) − n(A ∪ B)′ = ${t.total} − ${task.onlyA} − ${task.neither} = ${t.b}.`);
      else if (task.given === 'total-a-b-neither') steps.push(`n(A ∪ B) = n(U) − n(A ∪ B)′ = ${t.total} − ${task.neither} = ${t.union}.`, `n(A ∪ B) = n(A) + n(B) − n(A ∩ B), so n(A ∩ B) = ${t.a} + ${t.b} − ${t.union} = ${task.both}.`);
      else {
        steps.push(`n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = ${t.a} + ${t.b} − ${task.both} = ${t.union}.`);
        if (task.given === 'total-a-b-both') steps.push(`n(A ∪ B)′ = n(U) − n(A ∪ B) = ${t.total} − ${t.union} = ${task.neither}.`);
      }
      if (task.ask === 'only-a') steps.push(`n(A ∩ B′) = n(A) − n(A ∩ B) = ${t.a} − ${task.both} = ${task.onlyA}.`);
      if (task.ask === 'only-b') steps.push(`n(A′ ∩ B) = n(B) − n(A ∩ B) = ${t.b} − ${task.both} = ${task.onlyB}.`);
      const answer = { both: task.both, union: t.union, 'only-a': task.onlyA, 'only-b': task.onlyB, neither: task.neither, b: t.b }[task.ask];
      steps.push(`Regions: A only ${task.onlyA}, both ${task.both}, B only ${task.onlyB}, neither ${task.neither}; total ${t.total}.`, `Answer: ${TWO_SET_LABELS[task.ask]} = ${answer}.`);
      return done(answer, steps);
    }
  }
}

/* ---------- answers ---------- */

export function s2AnswerText(task: S2Task, answer: string): string {
  const unit = measureUnit(task);
  if (task.skill === 'mapping' && task.ask === 'function') return answer === 'yes' ? 'Yes, it is a function' : 'No, it is not a function';
  if (task.skill === 'table-of-values') return `y = ${answer}`;
  if (task.skill === 'rounding' || task.skill === 'unit-conversion') return `${groupDigits(answer)}${unit ? ` ${unit}` : ''}`;
  if (task.skill === 'standard-form') return task.direction === 'to-standard' ? answer.replace(/\^(-?\d+)/, (_, power: string) => `^${minus(Number(power))}`) : groupDigits(answer);
  return unit ? `${answer} ${unit}` : answer;
}

const clean = (text: string) => text.toLowerCase().trim().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/\*\*/g, '^').replace(/²/g, '^2').replace(/³/g, '^3').replace(/sqrt\(?(\d+)\)?/g, '√$1').replace(/√\((\d+)\)/g, '√$1');
const numbersIn = (text: string) => (clean(text).match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
const sameSet = (left: readonly number[], right: readonly number[]) => [...new Set(left)].sort((a, b) => a - b).join() === [...new Set(right)].sort((a, b) => a - b).join();
/** Coefficients [b, c] of x^2 + bx + c, or null when the text is not in that shape. */
function quadraticCoefficients(text: string): [number, number] | null {
  const match = /^x\^2(?:([+-]\d*)x)?([+-]\d+)?$/.exec(clean(text));
  if (!match) return null;
  const middle = match[1] === undefined ? 0 : match[1] === '+' ? 1 : match[1] === '-' ? -1 : Number(match[1]);
  return [middle, match[2] === undefined ? 0 : Number(match[2])];
}
/** The constants p in a product of (x + p) brackets, with x alone as p = 0. */
function factorConstants(text: string): number[] | null {
  let rest = clean(text); const constants: number[] = [];
  const square = /^\(x([+-]\d+)\)\^2$/.exec(rest);
  if (square) return [Number(square[1]), Number(square[1])];
  if (rest.startsWith('x(')) { constants.push(0); rest = rest.slice(1); }
  for (const match of rest.matchAll(/\(x([+-]\d+)\)/g)) constants.push(Number(match[1]));
  return rest.replace(/\(x[+-]\d+\)/g, '') === '' && constants.length === 2 ? constants : null;
}

export function s2AnswerMatches(task: S2Task, expected: string, actual: string): boolean {
  switch (task.skill) {
    case 'mapping': return task.ask === 'function' ? clean(actual).startsWith(expected) : sameSet(numbersIn(expected), numbersIn(actual)) && numbersIn(actual).length > 0;
    case 'table-of-values': return numbersIn(expected).join() === numbersIn(actual).join();
    case 'rounding': return clean(actual).replace(/,/g, '') === expected;
    case 'standard-form': {
      if (task.direction === 'from-standard') return Number(clean(actual).replace(/,/g, '')) === Number(expected);
      const parse = (text: string) => /^(\d(?:\.\d+)?)[x×*]10\^\(?(-?\d+)\)?$/.exec(clean(text));
      const left = parse(expected); const right = parse(actual);
      return !!left && !!right && Number(left[1]) === Number(right[1]) && Number(left[2]) === Number(right[2]);
    }
    case 'index-laws': {
      const parse = (text: string) => /^(\d*)([a-z])(?:\^(\d+))?$/.exec(clean(text));
      const left = parse(expected); const right = parse(actual);
      return !!left && !!right && (left[1] || '1') === (right[1] || '1') && left[2] === right[2] && (left[3] ?? '1') === (right[3] ?? '1');
    }
    case 'linear-inequality': {
      const normalise = (text: string) => clean(text).replace(/<=/g, '≤').replace(/>=/g, '≥');
      const flipped = /^(-?\d+)([<>≤≥])x$/.exec(normalise(actual));
      const reversed = flipped ? `x${SYMBOL_FLIP[flipped[2] as keyof typeof SYMBOL_FLIP]}${flipped[1]}` : null;
      return normalise(expected) === normalise(actual) || normalise(expected) === reversed;
    }
    case 'quadratic': {
      if (task.operation === 'equivalent' || (task.operation === 'perfect-square' && expected === 'no')) return clean(actual).startsWith(expected) || (expected === 'no' && clean(actual).startsWith('not'));
      if (task.operation === 'solve') return sameSet(numbersIn(expected), numbersIn(actual)) && numbersIn(actual).length > 0;
      if (task.operation === 'expand') { const left = quadraticCoefficients(expected); const right = quadraticCoefficients(actual); return !!left && !!right && left.join() === right.join(); }
      const left = factorConstants(expected); const right = factorConstants(actual);
      return !!left && !!right && [...left].sort((a, b) => a - b).join() === [...right].sort((a, b) => a - b).join();
    }
    case 'rotation': return clean(expected) === clean(actual);
    case 'surd': return clean(expected).replace(/^1√/, '√') === clean(actual).replace(/^1√/, '√');
    case 'unit-conversion': case 'similar-figures': case 'circle': case 'pythagoras': case 'solid': case 'set-count': case 'two-sets': {
      const value = clean(actual).replace(/,/g, '').replace(/[a-z²³^]+\d*$/g, '');
      return /^-?\d+(\.\d+)?$/.test(value) && Number(value) === Number(expected);
    }
  }
}
