import { z } from 'zod';

/**
 * Senior 3 and Senior 4 calculations: straight lines, compound interest, currency, 2 × 2 matrices,
 * simultaneous equations, probability, functions and distance in three dimensions.
 * Answers use ASCII minus; working uses the printed minus sign. Fractions are always exact.
 */

const Int = (low: number, high: number) => z.int().min(low).max(high);
const minus = (value: number) => (value < 0 ? `−${Math.abs(value)}` : String(value));
const bracket = (value: number) => (value < 0 ? `(${minus(value)})` : String(value));
const signed = (value: number) => `${value < 0 ? '−' : '+'} ${Math.abs(value)}`;
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** A simplified fraction n/d with a positive denominator. */
interface Q { n: number; d: number }
const q = (n: number, d = 1): Q => { const sign = d < 0 ? -1 : 1; const g = gcd(n, d) || 1; return { n: (sign * n) / g, d: Math.abs(d) / g }; };
const qText = (value: Q, ascii = false) => { const text = value.d === 1 ? String(value.n) : `${value.n}/${value.d}`; return ascii ? text : text.replace('-', '−'); };
const fmt = (value: number) => value.toLocaleString('en-UG');

export const CURRENCIES = { 'US dollars': 3700, euros: 4000, 'pounds sterling': 4700, 'Kenya shillings': 28 } as const;
const DICE_EVENTS = { 'sum-equals': 'the total is', 'sum-at-least': 'the total is at least', double: 'both dice show the same number', 'product-even': 'the product of the two numbers is even' } as const;

export const S34_TASK_SCHEMAS = [
  /** The line a·x + b·y = c; its gradient is −a/b. */
  z.strictObject({ skill: z.literal('line-gradient'), a: Int(-12, 12), b: Int(-12, 12), c: Int(-50, 50) }),
  /** The line through `point` parallel or perpendicular to y = m·x + k. */
  z.strictObject({ skill: z.literal('line-through'), m: Int(-6, 6), k: Int(-10, 10), point: z.tuple([Int(-12, 12), Int(-12, 12)]), relation: z.enum(['parallel', 'perpendicular']) }),
  z.strictObject({ skill: z.literal('compound-interest'), principal: Int(1000, 50_000_000), rate: Int(1, 30), years: Int(1, 6), ask: z.enum(['amount', 'interest']) }),
  z.strictObject({ skill: z.literal('currency'), amount: Int(1, 100_000_000), currency: z.enum(Object.keys(CURRENCIES) as [keyof typeof CURRENCIES]), direction: z.enum(['to-ugx', 'from-ugx']) }),
  /** The matrix (a b over c d). */
  z.strictObject({ skill: z.literal('matrix-2x2'), entries: z.tuple([Int(-12, 12), Int(-12, 12), Int(-12, 12), Int(-12, 12)]), operation: z.enum(['determinant', 'inverse']) }),
  /** a1·x + b1·y = c1 and a2·x + b2·y = c2. */
  z.strictObject({ skill: z.literal('simultaneous'), first: z.tuple([Int(-12, 12), Int(-12, 12), Int(-200, 200)]), second: z.tuple([Int(-12, 12), Int(-12, 12), Int(-200, 200)]), method: z.enum(['substitution', 'elimination']) }),
  /** counts: draw one item; P(any of `event`). dice: two fair dice. */
  z.strictObject({ skill: z.literal('probability'), mode: z.enum(['counts', 'dice']), items: z.array(z.strictObject({ label: z.string().min(1).max(30), count: Int(0, 500) })).max(6), event: z.array(z.string().min(1).max(30)).max(5), dice: z.strictObject({ kind: z.enum(Object.keys(DICE_EVENTS) as [keyof typeof DICE_EVENTS]), target: Int(2, 12) }) }),
  /** f(x) = f[0]·x + f[1] (or f[0]·x² + f[1] when fSquare); g(x) = g[0]·x + g[1]. */
  z.strictObject({ skill: z.literal('function-value'), f: z.tuple([Int(-9, 9), Int(-20, 20)]), fSquare: z.boolean(), g: z.tuple([Int(-9, 9), Int(-20, 20)]), input: Int(-50, 50), ask: z.enum(['f', 'fg', 'gf', 'f-inverse']) }),
  z.strictObject({ skill: z.literal('distance-3d'), from: z.tuple([Int(-20, 20), Int(-20, 20), Int(-20, 20)]), to: z.tuple([Int(-20, 20), Int(-20, 20), Int(-20, 20)]), unit: z.enum(['m', 'cm', 'units']) }),
] as const;

const S34Schema = z.discriminatedUnion('skill', S34_TASK_SCHEMAS);
export type S34Task = z.infer<typeof S34Schema>;
const S34_SKILLS: readonly string[] = S34_TASK_SCHEMAS.map((schema) => schema.shape.skill.value);
export function isS34Task(task: { skill: string }): task is S34Task { return S34_SKILLS.includes(task.skill); }

type Calculation = { ok: true; answer: string; explanation: string } | { ok: false; error: string };
const done = (answer: string | number, lines: readonly string[]): Calculation => ({ ok: true, answer: String(answer), explanation: lines.filter(Boolean).join('\n') });
const invalid = (error: string): Calculation => ({ ok: false, error });

/* ---------- helpers ---------- */

/** a·x + b·y = c, tidy. */
export function generalLineText(a: number, b: number, c: number): string {
  const term = (k: number, letter: string, first: boolean) => k === 0 ? '' : `${first ? (k < 0 ? '−' : '') : (k < 0 ? ' − ' : ' + ')}${Math.abs(k) === 1 ? '' : Math.abs(k)}${letter}`;
  const left = `${term(a, 'x', true)}${term(b, 'y', a === 0)}`;
  return `${left} = ${minus(c)}`;
}
/** y = mx + c with a fractional gradient written as (p/q)x. */
function slopeLine(m: Q, c: Q, ascii = false): string {
  const show = (value: Q) => qText(value, ascii);
  const mx = m.n === 0 ? '' : m.d === 1 ? (m.n === 1 ? 'x' : m.n === -1 ? `${ascii ? '-' : '−'}x` : `${show(m)}x`) : `${show(m)}x`;
  if (!mx) return `y = ${show(c)}`;
  if (c.n === 0) return `y = ${mx}`;
  return `y = ${mx} ${c.n < 0 ? (ascii ? '-' : '−') : '+'} ${qText({ n: Math.abs(c.n), d: c.d }, ascii)}`;
}
function lineFromText(text: string): { m: Q; c: Q } | null {
  const clean = text.toLowerCase().replace(/[−–]/g, '-').replace(/\s+/g, '').replace(/[()]/g, '');
  const match = /^y=([+-]?\d*(?:\/\d+)?)x(?:\/(\d+))?(?:([+-]\d+(?:\/\d+)?))?$/.exec(clean) ?? null;
  if (!match) { const constant = /^y=([+-]?\d+(?:\/\d+)?)$/.exec(clean); return constant ? { m: q(0), c: parseQ(constant[1] ?? '0') } : null; }
  let m = match[1] === '' || match[1] === '+' ? q(1) : match[1] === '-' ? q(-1) : parseQ(match[1] ?? '1');
  if (match[2]) m = q(m.n, m.d * Number(match[2]));
  return { m, c: match[3] ? parseQ(match[3]) : q(0) };
}
function parseQ(text: string): Q { const [n = '0', d = '1'] = text.split('/'); return q(Number(n), Number(d)); }
const sameQ = (a: Q, b: Q) => a.n === b.n && a.d === b.d;
function lineThrough(task: Extract<S34Task, { skill: 'line-through' }>): { m: Q; c: Q } {
  const m = task.relation === 'parallel' ? q(task.m) : q(-1, task.m);
  const [x, y] = task.point;
  return { m, c: q(y * m.d - m.n * x, m.d) };
}
function compound(task: Extract<S34Task, { skill: 'compound-interest' }>): number { return Math.round(task.principal * ((100 + task.rate) / 100) ** task.years); }
function det(entries: readonly number[]): number { const [a = 0, b = 0, c = 0, d = 0] = entries; return a * d - b * c; }
export function matrixText(entries: readonly (number | string)[]): string { return `(${entries[0]} ${entries[1]} over ${entries[2]} ${entries[3]})`.replace(/-/g, '−'); }
function solve(task: Extract<S34Task, { skill: 'simultaneous' }>): { x: Q; y: Q } | null {
  const [a1, b1, c1] = task.first; const [a2, b2, c2] = task.second; const d = a1 * b2 - a2 * b1;
  return d === 0 ? null : { x: q(c1 * b2 - c2 * b1, d), y: q(a1 * c2 - a2 * c1, d) };
}
function diceCount(kind: keyof typeof DICE_EVENTS, target: number): number {
  let count = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if ({ 'sum-equals': a + b === target, 'sum-at-least': a + b >= target, double: a === b, 'product-even': (a * b) % 2 === 0 }[kind]) count++;
  return count;
}
function fOf(task: Extract<S34Task, { skill: 'function-value' }>, x: number): number { return task.fSquare ? task.f[0] * x * x + task.f[1] : task.f[0] * x + task.f[1]; }
const gOf = (task: Extract<S34Task, { skill: 'function-value' }>, x: number) => task.g[0] * x + task.g[1];
export function functionText(coefficient: number, constant: number, square: boolean): string {
  const lead = coefficient === 1 ? '' : coefficient === -1 ? '−' : minus(coefficient);
  const term = `${lead}x${square ? '^2' : ''}`;
  return constant === 0 ? term : `${term} ${signed(constant)}`;
}
function probability(task: Extract<S34Task, { skill: 'probability' }>): { favourable: number; total: number } {
  if (task.mode === 'dice') return { favourable: diceCount(task.dice.kind, task.dice.target), total: 36 };
  return { favourable: task.items.filter((item) => task.event.includes(item.label)).reduce((sum, item) => sum + item.count, 0), total: task.items.reduce((sum, item) => sum + item.count, 0) };
}
const distance2 = (task: Extract<S34Task, { skill: 'distance-3d' }>) => task.from.reduce((sum, value, i) => sum + ((task.to[i] ?? 0) - value) ** 2, 0);
const pointText = (point: readonly number[]) => `(${point.map(minus).join(', ')})`;
const diceWords = (task: Extract<S34Task, { skill: 'probability' }>) => `${DICE_EVENTS[task.dice.kind]}${['sum-equals', 'sum-at-least'].includes(task.dice.kind) ? ` ${task.dice.target}` : ''}`;

/* ---------- text ---------- */

export function describeS34Task(task: S34Task): string {
  switch (task.skill) {
    case 'line-gradient': return `State the gradient of the line ${generalLineText(task.a, task.b, task.c)}.`;
    case 'line-through': return `Find the equation of the line through ${pointText(task.point)} that is ${task.relation} to y = ${functionText(task.m, task.k, false)}.`;
    case 'compound-interest': return `Find the ${task.ask === 'amount' ? 'amount' : 'compound interest'} when ${fmt(task.principal)} shillings is invested at ${task.rate}% per annum compound interest for ${task.years} year${task.years === 1 ? '' : 's'}. Give your answer to the nearest shilling.`;
    case 'currency': return task.direction === 'to-ugx' ? `1 unit of ${task.currency} = ${fmt(CURRENCIES[task.currency])} Uganda shillings. Change ${fmt(task.amount)} ${task.currency} to Uganda shillings.` : `1 unit of ${task.currency} = ${fmt(CURRENCIES[task.currency])} Uganda shillings. Change ${fmt(task.amount)} Uganda shillings to ${task.currency}.`;
    case 'matrix-2x2': return task.operation === 'determinant' ? `Find the determinant of the matrix ${matrixText(task.entries)}.` : `Find the inverse of the matrix ${matrixText(task.entries)}, or explain why it has no inverse.`;
    case 'simultaneous': return `Solve the simultaneous equations ${generalLineText(...task.first)} and ${generalLineText(...task.second)} by ${task.method}.`;
    case 'probability': return task.mode === 'dice' ? `Two fair dice are thrown. Find the probability that ${diceWords(task)}.` : `A bag holds ${task.items.map((item) => `${item.count} ${item.label}`).join(', ')}. One is picked at random. Find the probability that it is ${task.event.join(' or ')}.`;
    case 'function-value': {
      const f = `f(x) = ${functionText(task.f[0], task.f[1], task.fSquare)}`; const g = `g(x) = ${functionText(task.g[0], task.g[1], false)}`;
      return { f: `${f}. Find f(${minus(task.input)}).`, fg: `${f} and ${g}. Find fg(${minus(task.input)}).`, gf: `${f} and ${g}. Find gf(${minus(task.input)}).`, 'f-inverse': `${f}. Find f⁻¹(${minus(task.input)}).` }[task.ask].replace('f⁻¹', 'f^-1');
    }
    case 'distance-3d': return `Find the distance between the points ${pointText(task.from)} and ${pointText(task.to)}${task.unit === 'units' ? '' : `, measured in ${task.unit}`}.`;
  }
}
export function s34ItemText(task: S34Task): string { return describeS34Task(task); }
export function s34KeyNumbers(task: S34Task): number[] {
  switch (task.skill) {
    case 'line-gradient': return [task.a, task.b].map(Math.abs).filter((v) => v > 1);
    case 'line-through': return task.point.map(Math.abs).filter((v) => v > 1);
    case 'compound-interest': return [task.principal, task.rate, task.years].filter((v) => v > 1);
    case 'currency': return [task.amount, CURRENCIES[task.currency]];
    case 'matrix-2x2': return task.entries.map(Math.abs).filter((v) => v > 1);
    case 'simultaneous': return [...task.first, ...task.second].map(Math.abs).filter((v) => v > 1);
    case 'probability': return task.mode === 'counts' ? task.items.map((item) => item.count).filter((v) => v > 1) : [];
    case 'function-value': return [Math.abs(task.input)].filter((v) => v > 1);
    case 'distance-3d': return [...task.from, ...task.to].map(Math.abs).filter((v) => v > 1);
  }
}

/* ---------- calculation ---------- */

export function calculateS34Task(task: S34Task): Calculation {
  switch (task.skill) {
    case 'line-gradient': {
      if (task.b === 0) return invalid('The line must not be vertical.');
      const m = q(-task.a, task.b); const c = q(task.c, task.b);
      return done(qText(m, true), ['Make y the subject so the line is in the form y = mx + c; m is the gradient.',
        `${generalLineText(task.a, task.b, task.c)}`, `${task.b === 1 ? 'y' : `${minus(task.b)}y`} = ${functionText(-task.a, task.c, false)}`.replace('x ', 'x ').replace(/^1y/, 'y'),
        ...(task.b === 1 ? [] : [`Divide every term by ${minus(task.b)}: ${slopeLine(m, c)}.`]), `Gradient m = ${qText(m)}.`]);
    }
    case 'line-through': {
      if (task.m === 0 && task.relation === 'perpendicular') return invalid('A line perpendicular to a horizontal line is vertical.');
      const { m, c } = lineThrough(task); const [x, y] = task.point;
      return done(slopeLine(m, c, true), [task.relation === 'parallel' ? `Parallel lines have the same gradient, so m = ${minus(task.m)}.` : `Perpendicular gradients multiply to −1, so m = −1 ÷ ${bracket(task.m)} = ${qText(m)}.`,
        `Use y = mx + c with the point ${pointText(task.point)}: ${minus(y)} = ${qText(m)} × ${bracket(x)} + c.`,
        `c = ${minus(y)} − (${qText(q(m.n * x, m.d))}) = ${qText(c)}.`, `Equation: ${slopeLine(m, c)}.`,
        `Check: ${qText(m)} × ${bracket(x)} + ${qText(c)} = ${minus(y)}.`]);
    }
    case 'compound-interest': {
      const amount = compound(task); const interest = amount - task.principal;
      const factor = 1 + task.rate / 100;
      return done(task.ask === 'amount' ? amount : interest, ['Compound interest adds the interest to the principal every year, so each year starts with a bigger amount.',
        `Amount A = P × (1 + r/100)^n = ${fmt(task.principal)} × ${factor}^${task.years}.`,
        `${factor}^${task.years} = ${Number((factor ** task.years).toFixed(6))}.`,
        `A = ${fmt(task.principal)} × ${Number((factor ** task.years).toFixed(6))} ≈ ${fmt(amount)} shillings (to the nearest shilling).`,
        ...(task.ask === 'interest' ? [`Compound interest = A − P = ${fmt(amount)} − ${fmt(task.principal)} = ${fmt(interest)} shillings.`] : [])]);
    }
    case 'currency': {
      const rate = CURRENCIES[task.currency];
      if (task.direction === 'to-ugx') return done(task.amount * rate, [`Each unit of ${task.currency} is worth ${fmt(rate)} Uganda shillings, so multiply.`, `${fmt(task.amount)} × ${fmt(rate)} = ${fmt(task.amount * rate)} Uganda shillings.`]);
      if (task.amount % rate !== 0) return invalid('Choose an amount that converts exactly.');
      return done(task.amount / rate, [`Each unit of ${task.currency} costs ${fmt(rate)} Uganda shillings, so divide.`, `${fmt(task.amount)} ÷ ${fmt(rate)} = ${fmt(task.amount / rate)} ${task.currency}.`]);
    }
    case 'matrix-2x2': {
      const [a, b, c, d] = task.entries; const determinant = det(task.entries);
      const detLines = [`For the matrix (a b over c d), the determinant is ad − bc.`, `= ${bracket(a)} × ${bracket(d)} − ${bracket(b)} × ${bracket(c)} = ${minus(a * d)} − ${bracket(b * c)} = ${minus(determinant)}.`];
      if (task.operation === 'determinant') return done(determinant, detLines);
      if (determinant === 0) return done('no inverse', [...detLines, 'The determinant is 0, so the matrix is singular and has no inverse (we cannot divide by 0).']);
      const inverse = [q(d, determinant), q(-b, determinant), q(-c, determinant), q(a, determinant)];
      return done(matrixText(inverse.map((value) => qText(value, true))).replace(/−/g, '-'), [...detLines,
        'Swap a and d, change the signs of b and c, then divide every entry by the determinant.',
        `Inverse = 1 ÷ ${bracket(determinant)} × ${matrixText([d, -b, -c, a])} = ${matrixText(inverse.map((value) => qText(value)))}.`,
        'Check: the matrix multiplied by its inverse gives the identity matrix (1 0 over 0 1).']);
    }
    case 'simultaneous': {
      const solution = solve(task);
      if (!solution) return invalid('The equations must have exactly one solution.');
      const [a1, b1, c1] = task.first; const [a2, b2, c2] = task.second;
      const { x, y } = solution;
      const lines = task.method === 'elimination'
        ? [`Multiply the first equation by ${minus(a2)} and the second by ${minus(a1)}, so the x terms match.`,
          `${minus(a2 * a1)}x ${signed(a2 * b1)}y = ${minus(a2 * c1)}`, `${minus(a1 * a2)}x ${signed(a1 * b2)}y = ${minus(a1 * c2)}`,
          `Subtract: (${minus(a2 * b1)} − ${bracket(a1 * b2)})y = ${minus(a2 * c1)} − ${bracket(a1 * c2)}, so ${minus(a2 * b1 - a1 * b2)}y = ${minus(a2 * c1 - a1 * c2)}.`,
          `y = ${qText(y)}.`, `Substitute into the first equation and solve for x: x = ${qText(x)}.`]
        : [`From one equation, write one letter in terms of the other.`,
          b1 !== 0 ? `From the first equation: y = (${minus(c1)} − ${bracket(a1)}x) ÷ ${bracket(b1)}.` : `From the first equation: x = ${minus(c1)} ÷ ${bracket(a1)}.`,
          `Substitute into ${generalLineText(a2, b2, c2)} and solve: ${b1 !== 0 ? `x = ${qText(x)}` : `y = ${qText(y)}`}.`,
          `Substitute back: ${b1 !== 0 ? `y = ${qText(y)}` : `x = ${qText(x)}`}.`];
      return done(`x = ${qText(x, true)}, y = ${qText(y, true)}`, [...lines, `Check in both equations: ${minus(a1)}(${qText(x)}) + ${bracket(b1)}(${qText(y)}) = ${minus(c1)} and ${minus(a2)}(${qText(x)}) + ${bracket(b2)}(${qText(y)}) = ${minus(c2)}.`, `Answer: x = ${qText(x)}, y = ${qText(y)}.`]);
    }
    case 'probability': {
      const { favourable, total } = probability(task);
      if (total === 0 || favourable === 0 || favourable === total) return invalid('Choose an event that may or may not happen.');
      const answer = q(favourable, total);
      const lines = task.mode === 'dice'
        ? ['Two dice give 6 × 6 = 36 equally likely outcomes (the probability space).', `Count the outcomes where ${diceWords(task)}: ${favourable}.`]
        : [`Total number of items = ${task.items.map((item) => item.count).join(' + ')} = ${total}.`, `Items that are ${task.event.join(' or ')} = ${task.items.filter((item) => task.event.includes(item.label)).map((item) => item.count).join(' + ')} = ${favourable}.`];
      return done(qText(answer, true), ['Probability = number of favourable outcomes ÷ total number of equally likely outcomes.', ...lines, `P = ${favourable}/${total}${answer.d !== total ? ` = ${qText(answer)}` : ''}.`]);
    }
    case 'function-value': {
      const x = task.input;
      if (task.ask === 'f') { const value = fOf(task, x); return done(value, [`Function notation f(${minus(x)}) means: put x = ${minus(x)} into f.`, `f(${minus(x)}) = ${task.fSquare ? `${minus(task.f[0])} × ${bracket(x)}^2` : `${minus(task.f[0])} × ${bracket(x)}`} ${signed(task.f[1])} = ${minus(value)}.`]); }
      if (task.ask === 'fg') { const inner = gOf(task, x); const value = fOf(task, inner); return done(value, ['fg(x) means f(g(x)): work out g first, then put the result into f.', `g(${minus(x)}) = ${minus(task.g[0])} × ${bracket(x)} ${signed(task.g[1])} = ${minus(inner)}.`, `f(${minus(inner)}) = ${minus(value)}.`, `fg(${minus(x)}) = ${minus(value)}.`]); }
      if (task.ask === 'gf') { const inner = fOf(task, x); const value = gOf(task, inner); return done(value, ['gf(x) means g(f(x)): work out f first, then put the result into g.', `f(${minus(x)}) = ${minus(inner)}.`, `g(${minus(inner)}) = ${minus(task.g[0])} × ${bracket(inner)} ${signed(task.g[1])} = ${minus(value)}.`, `gf(${minus(x)}) = ${minus(value)}.`]); }
      if (task.fSquare || task.f[0] === 0) return invalid('Use a linear function for an inverse.');
      const value = q(x - task.f[1], task.f[0]);
      return done(qText(value, true), [`The inverse undoes f. Let y = ${functionText(task.f[0], task.f[1], false)} and make x the subject: x = (y ${signed(-task.f[1])}) ÷ ${bracket(task.f[0])}.`, `So f^-1(x) = (x ${signed(-task.f[1])}) ÷ ${bracket(task.f[0])}.`, `f^-1(${minus(x)}) = (${minus(x)} ${signed(-task.f[1])}) ÷ ${bracket(task.f[0])} = ${qText(value)}.`, `Check: f(${qText(value)}) = ${minus(x)}.`]);
    }
    case 'distance-3d': {
      const squared = distance2(task); const d = Math.sqrt(squared);
      if (!Number.isInteger(d) || d === 0) return invalid('Choose points a whole-number distance apart.');
      const diffs = task.from.map((value, i) => (task.to[i] ?? 0) - value);
      return done(d, ['In three dimensions, Pythagoras’ theorem gives d = √(Δx^2 + Δy^2 + Δz^2).', `Differences: Δx = ${minus(diffs[0] ?? 0)}, Δy = ${minus(diffs[1] ?? 0)}, Δz = ${minus(diffs[2] ?? 0)}.`, `d = √(${diffs.map((value) => `${bracket(value)}^2`).join(' + ')}) = √${squared} = ${d}${task.unit === 'units' ? ' units' : ` ${task.unit}`}.`]);
    }
  }
}

/* ---------- answers ---------- */

export function s34AnswerText(task: S34Task, answer: string): string {
  switch (task.skill) {
    case 'compound-interest': return `${Number(answer).toLocaleString('en-UG')} shillings`;
    case 'currency': return task.direction === 'to-ugx' ? `${Number(answer).toLocaleString('en-UG')} Uganda shillings` : `${Number(answer).toLocaleString('en-UG')} ${task.currency}`;
    case 'distance-3d': return `${answer} ${task.unit}`;
    case 'probability': case 'line-gradient': case 'line-through': return answer.replace(/-/g, '−');
    default: return answer.replace(/-/g, '−');
  }
}
const clean = (text: string) => text.toLowerCase().trim().replace(/[−–]/g, '-').replace(/\s+/g, '');
const fractions = (text: string) => (clean(text).replace(/,(?=\d{3}\b)/g, '').match(/-?\d+(?:\/\d+)?/g) ?? []).map(parseQ);
export function s34AnswerMatches(task: S34Task, expected: string, actual: string): boolean {
  switch (task.skill) {
    case 'line-through': { const left = lineFromText(expected); const right = lineFromText(actual); return !!left && !!right && sameQ(left.m, right.m) && sameQ(left.c, right.c); }
    case 'matrix-2x2': {
      if (expected === 'no inverse') return /no inverse|singular|not possible|does not exist/.test(actual.toLowerCase());
      const left = fractions(expected); const right = fractions(actual);
      return left.length === right.length && left.every((value, i) => right[i] !== undefined && sameQ(value, right[i] as Q));
    }
    case 'simultaneous': {
      const pick = (text: string, letter: string) => { const match = new RegExp(`${letter}=(-?\\d+(?:/\\d+)?)`).exec(clean(text)); return match ? parseQ(match[1] ?? '') : null; };
      const pairs = ['x', 'y'].map((letter) => [pick(expected, letter), pick(actual, letter)] as const);
      return pairs.every(([left, right]) => !!left && !!right && sameQ(left, right));
    }
    case 'line-gradient': case 'probability': case 'function-value': { const left = fractions(expected)[0]; const right = fractions(actual)[0]; return !!left && !!right && fractions(actual).length >= 1 && sameQ(left, right) && (task.skill !== 'probability' || fractions(actual).length === 1); }
    default: { const value = Number(clean(actual).replace(/,/g, '').replace(/[a-z²³]+$/g, '')); return Number.isFinite(value) && value === Number(expected); }
  }
}
