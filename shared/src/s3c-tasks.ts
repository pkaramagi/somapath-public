import { z } from 'zod';

/**
 * Senior 3 and Senior 4 data, trigonometry, Venn probability and linear programming:
 * grouped frequency tables, estimates from grouped data, the sine and cosine rules,
 * probabilities from Venn diagrams, forming linear inequalities and finding the optimum.
 * Every answer is calculated from the task data. Rounded answers (grouped estimates and
 * triangle rules) are given to 1 decimal place and matched within a small tolerance, so a
 * learner who uses four-figure tables is not marked wrong.
 */

const Int = (low: number, high: number) => z.int().min(low).max(high);
const Label = z.string().trim().min(1).max(40);
const Vertex = z.string().regex(/^[A-Z]$/);
const fmt = (value: number) => value.toLocaleString('en-UG', { maximumFractionDigits: 4 });
const minus = (value: number) => (value < 0 ? `−${fmt(Math.abs(value))}` : fmt(value));
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** Rounds half away from zero, without the floating-point slips of toFixed. */
export const roundTo = (value: number, places = 1) => { const scale = 10 ** places; return Math.sign(value) * Math.round(Math.abs(value) * scale + 1e-9) / scale; };
const oneDp = (value: number) => roundTo(value, 1).toFixed(1);
const fourDp = (value: number) => roundTo(value, 4).toFixed(4);

/** Units for grouped data; 'none' when the values are plain counts. */
export const DATA_UNITS = ['none', 'marks', 'kg', 'g', 'minutes', 'seconds', 'cm', 'years', 'litres', 'km', 'thousand shillings'] as const;
export const LP_RESOURCES = ['shillings', 'square metres', 'hours', 'kilograms', 'metres', 'litres', 'seats', 'minutes'] as const;
const VENN_EVENTS = ['only-first', 'exactly-one', 'exactly-two', 'all', 'none', 'at-least-one', 'at-least-two'] as const;

const LpConstraint = z.strictObject({ a: Int(-1000, 1000), b: Int(-1000, 1000), c: Int(-1_000_000, 1_000_000), relation: z.enum(['<=', '>=']) });

export const S3C_TASK_SCHEMAS = [
  /** Integer data in equal classes start…start+width−1. Either raw values (the learner groups them) or given frequencies. */
  z.strictObject({ skill: z.literal('grouped-frequency'), raw: z.array(Int(0, 100_000)).max(60), frequencies: z.array(Int(0, 500)).max(10),
    start: Int(0, 100_000), width: Int(2, 1000), classes: Int(3, 10), ask: z.enum(['table', 'class', 'at-most', 'at-least', 'modal-class']),
    classIndex: Int(0, 9), unit: z.enum(DATA_UNITS) }),
  /** Estimates from a grouped frequency table with integer classes, using class boundaries and mid-points. */
  z.strictObject({ skill: z.literal('grouped-measure'), start: Int(0, 100_000), width: Int(2, 1000), frequencies: z.array(Int(0, 500)).min(3).max(10),
    ask: z.enum(['mean', 'median', 'mode', 'iqr']), unit: z.enum(DATA_UNITS) }),
  /** sides[i] is the side opposite vertex i and angles[i] the angle at vertex i; 0 means not given. */
  z.strictObject({ skill: z.literal('triangle-rule'), rule: z.enum(['sine-side', 'sine-angle', 'cosine-side', 'cosine-angle']),
    vertices: z.tuple([Vertex, Vertex, Vertex]), sides: z.tuple([z.number().min(0).max(100_000), z.number().min(0).max(100_000), z.number().min(0).max(100_000)]),
    angles: z.tuple([Int(0, 179), Int(0, 179), Int(0, 179)]), find: Int(0, 2), unit: z.enum(['m', 'km', 'cm']) }),
  /** regions[mask] counts the people in exactly the sets whose bits are set (bit 0 = first set). `hide` is the count the learner works out. */
  z.strictObject({ skill: z.literal('venn-probability'), labels: z.array(Label).min(2).max(3), regions: z.array(Int(0, 1000)).min(4).max(8),
    people: z.tuple([Label, Label]), verb: z.tuple([Label, Label]), category: Label, hide: z.enum(['outside', 'centre']), event: z.enum(VENN_EVENTS) }),
  /** items are plural and single singular names. resource: a·x + b·y REL c; total: x + y REL c; single: (x or y) REL c; compare: x REL a·y. */
  z.strictObject({ skill: z.literal('lp-inequality'), kind: z.enum(['resource', 'total', 'single', 'compare']), items: z.tuple([Label, Label]), single: z.tuple([Label, Label]),
    a: Int(0, 10_000_000), b: Int(0, 10_000_000), c: Int(0, 1_000_000_000), relation: z.enum(['at-most', 'at-least', 'less-than', 'more-than']),
    resource: z.enum(LP_RESOURCES), target: z.enum(['x', 'y']) }),
  /** Whole numbers x, y ≥ 0 under the constraints; P = p·x + q·y. */
  z.strictObject({ skill: z.literal('lp-optimum'), constraints: z.array(LpConstraint).min(1).max(5), p: Int(0, 1_000_000), q: Int(0, 1_000_000),
    goal: z.enum(['max', 'min']), ask: z.enum(['point', 'value']), money: z.boolean() }),
] as const;

const S3CSchema = z.discriminatedUnion('skill', S3C_TASK_SCHEMAS);
export type S3CTask = z.infer<typeof S3CSchema>;
type Of<K extends S3CTask['skill']> = Extract<S3CTask, { skill: K }>;
const S3C_SKILLS: readonly string[] = S3C_TASK_SCHEMAS.map((schema) => schema.shape.skill.value);
export function isS3CTask(task: { skill: string }): task is S3CTask { return S3C_SKILLS.includes(task.skill); }

type Calculation = { ok: true; answer: string; explanation: string } | { ok: false; error: string };
const done = (answer: string | number, lines: readonly string[]): Calculation => ({ ok: true, answer: String(answer), explanation: lines.filter(Boolean).join('\n') });
const invalid = (error: string): Calculation => ({ ok: false, error });

/* ---------- grouped data ---------- */

export interface GroupedClass { low: number; high: number; lower: number; upper: number; mid: number; f: number }
const unitText = (unit: typeof DATA_UNITS[number]) => (unit === 'none' ? '' : ` ${unit}`);
export function groupedClassLabel(low: number, high: number): string { return `${low}–${high}`; }
function frequenciesOf(task: Of<'grouped-frequency'>): number[] {
  if (task.frequencies.length) return [...task.frequencies];
  return Array.from({ length: task.classes }, (_, i) => task.raw.filter((value) => value >= task.start + i * task.width && value < task.start + (i + 1) * task.width).length);
}
/** The classes of a grouped task, with boundaries and mid-points. */
export function groupedClasses(start: number, width: number, frequencies: readonly number[]): GroupedClass[] {
  return frequencies.map((f, i) => {
    const low = start + i * width; const high = low + width - 1;
    return { low, high, lower: low - 0.5, upper: high + 0.5, mid: (low + high) / 2, f };
  });
}
export function groupedClassesOf(task: Of<'grouped-frequency'> | Of<'grouped-measure'>): GroupedClass[] {
  return groupedClasses(task.start, task.width, task.skill === 'grouped-frequency' ? frequenciesOf(task) : task.frequencies);
}
function modalIndex(frequencies: readonly number[]): number | null {
  const top = Math.max(...frequencies);
  return frequencies.filter((f) => f === top).length === 1 ? frequencies.indexOf(top) : null;
}
const classesText = (classes: readonly GroupedClass[]) => `${classes.slice(0, 3).map((c) => groupedClassLabel(c.low, c.high)).join(', ')}${classes.length > 3 ? ', …' : ''}`;
const tableText = (classes: readonly GroupedClass[]) => classes.map((c) => `${groupedClassLabel(c.low, c.high)}: ${c.f}`).join('; ');
/** Interpolates the value at a position in the cumulative frequency, as for the median. */
function interpolate(classes: readonly GroupedClass[], position: number, width: number, name: string): { value: number; lines: string[] } | null {
  let before = 0;
  for (const c of classes) {
    if (before + c.f >= position && c.f > 0) {
      const value = c.lower + ((position - before) / c.f) * width;
      return { value, lines: [`Position ${fmt(position)} lies in the class ${groupedClassLabel(c.low, c.high)}, because the cumulative frequency reaches ${before + c.f} there.`,
        `${name} = L + ((position − F) ÷ f) × c, with L = ${fmt(c.lower)} (lower class boundary), F = ${before} (cumulative frequency before the class), f = ${c.f} and c = ${width} (class width).`,
        `${name} = ${fmt(c.lower)} + ((${fmt(position)} − ${before}) ÷ ${c.f}) × ${width} = ${fmt(c.lower)} + ${fmt(roundTo(((position - before) / c.f) * width, 2))} ≈ ${oneDp(value)}.`] };
    }
    before += c.f;
  }
  return null;
}
function cumulativeLine(classes: readonly GroupedClass[]): string {
  let total = 0;
  return `Cumulative frequencies: ${classes.map((c) => { total += c.f; return `${groupedClassLabel(c.low, c.high)}: ${total}`; }).join('; ')}.`;
}

function calculateGroupedFrequency(task: Of<'grouped-frequency'>): Calculation {
  const hasRaw = task.raw.length > 0;
  if (hasRaw === task.frequencies.length > 0) return invalid('Give either the raw values or the frequencies, not both.');
  if (!hasRaw && task.frequencies.length !== task.classes) return invalid('Give one frequency for each class.');
  if (hasRaw && (task.raw.length < 10 || task.raw.some((value) => value < task.start || value >= task.start + task.classes * task.width))) return invalid('Every raw value must fall in one of the classes.');
  if ((task.ask === 'table' || task.ask === 'class') && !hasRaw) return invalid('A frequency table and class counts are built from raw values.');
  if (task.classIndex >= task.classes) return invalid('Choose a class in the table.');
  const classes = groupedClassesOf(task);
  const n = classes.reduce((sum, c) => sum + c.f, 0);
  const tally = (c: GroupedClass) => hasRaw ? ` (values: ${task.raw.filter((value) => value >= c.low && value <= c.high).sort((a, b) => a - b).join(', ') || 'none'})` : '';
  const target = classes[task.classIndex] as GroupedClass;
  switch (task.ask) {
    case 'table':
      return done(classes.map((c) => c.f).join(', '), ['A frequency table sorts the values into classes and counts how many values fall in each class (the frequency). Tally each value into its class.',
        ...classes.map((c) => `${groupedClassLabel(c.low, c.high)}: frequency ${c.f}${tally(c)}`),
        `Check: ${classes.map((c) => c.f).join(' + ')} = ${n}, which is the number of values.`, `Answer: frequencies ${classes.map((c) => c.f).join(', ')}.`]);
    case 'class':
      return done(target.f, [`Count the values from ${target.low} to ${target.high}, the limits of the class ${groupedClassLabel(target.low, target.high)}.`, `${groupedClassLabel(target.low, target.high)}${tally(target)}.`, `Frequency = ${target.f}.`]);
    case 'at-most': {
      const parts = classes.slice(0, task.classIndex + 1);
      const total = parts.reduce((sum, c) => sum + c.f, 0);
      if (task.classIndex === task.classes - 1) return invalid('Ask about a class before the last one.');
      return done(total, [`Values of ${target.high} or less are in the classes up to ${groupedClassLabel(target.low, target.high)}, so add their frequencies (the cumulative frequency).`,
        ...(hasRaw ? [`Frequencies: ${tableText(parts)}.`] : []), `${parts.map((c) => c.f).join(' + ')} = ${total}.`]);
    }
    case 'at-least': {
      const parts = classes.slice(task.classIndex);
      const total = parts.reduce((sum, c) => sum + c.f, 0);
      if (task.classIndex === 0) return invalid('Ask about a class after the first one.');
      return done(total, [`Values of ${target.low} or more are in the class ${groupedClassLabel(target.low, target.high)} and every class above it, so add those frequencies.`,
        ...(hasRaw ? [`Frequencies: ${tableText(parts)}.`] : []), `${parts.map((c) => c.f).join(' + ')} = ${total}.`]);
    }
    case 'modal-class': {
      const index = modalIndex(classes.map((c) => c.f));
      if (index === null) return invalid('The modal class must be unique.');
      const modal = classes[index] as GroupedClass;
      return done(`${modal.low}-${modal.high}`, ['The modal class is the class with the highest frequency.', ...(hasRaw ? [`Frequencies: ${tableText(classes)}.`] : []),
        `The highest frequency is ${modal.f}, in the class ${groupedClassLabel(modal.low, modal.high)}.`]);
    }
  }
}

/** The exact value behind a rounded grouped estimate, for tolerance matching. */
function groupedEstimate(task: Of<'grouped-measure'>): { value: number; lines: string[] } | null {
  const classes = groupedClassesOf(task);
  const n = classes.reduce((sum, c) => sum + c.f, 0);
  if (n < 5) return null;
  const u = unitText(task.unit);
  switch (task.ask) {
    case 'mean': {
      const total = classes.reduce((sum, c) => sum + c.f * c.mid, 0);
      const value = total / n;
      return { value, lines: ['Estimate the mean with the mid-point (x) of each class: mean = Σfx ÷ Σf. The mid-point is half-way between the class limits.',
        ...classes.map((c) => `${groupedClassLabel(c.low, c.high)}: x = (${c.low} + ${c.high}) ÷ 2 = ${fmt(c.mid)}, f = ${c.f}, fx = ${c.f} × ${fmt(c.mid)} = ${fmt(c.f * c.mid)}`),
        `Σf = ${n} and Σfx = ${fmt(total)}.`, `Mean ≈ ${fmt(total)} ÷ ${n} = ${fmt(roundTo(value, 3))} ≈ ${oneDp(value)}${u} (to 1 decimal place).`] };
    }
    case 'median': {
      const found = interpolate(classes, n / 2, task.width, 'Median');
      if (!found) return null;
      return { value: found.value, lines: ['The median is the middle value. For grouped data, estimate it from the class that holds the middle position, n ÷ 2.',
        cumulativeLine(classes), `n = ${n}, so the middle position is ${n} ÷ 2 = ${fmt(n / 2)}.`, ...found.lines, `Median ≈ ${oneDp(found.value)}${u} (to 1 decimal place).`] };
    }
    case 'mode': {
      const index = modalIndex(classes.map((c) => c.f));
      if (index === null) return null;
      const modal = classes[index] as GroupedClass;
      const d1 = modal.f - (classes[index - 1]?.f ?? 0); const d2 = modal.f - (classes[index + 1]?.f ?? 0);
      const value = modal.lower + (d1 / (d1 + d2)) * task.width;
      return { value, lines: ['The modal class has the highest frequency. Estimate the mode inside it: mode = L + (d₁ ÷ (d₁ + d₂)) × c.',
        `The modal class is ${groupedClassLabel(modal.low, modal.high)} (frequency ${modal.f}), so L = ${fmt(modal.lower)} and c = ${task.width}.`,
        `d₁ = ${modal.f} − ${classes[index - 1]?.f ?? 0} = ${d1} (difference from the class below); d₂ = ${modal.f} − ${classes[index + 1]?.f ?? 0} = ${d2} (difference from the class above).`,
        `Mode = ${fmt(modal.lower)} + (${d1} ÷ (${d1} + ${d2})) × ${task.width} = ${fmt(modal.lower)} + ${fmt(roundTo((d1 / (d1 + d2)) * task.width, 2))} ≈ ${oneDp(value)}${u} (to 1 decimal place).`] };
    }
    case 'iqr': {
      const q1 = interpolate(classes, n / 4, task.width, 'Q₁'); const q3 = interpolate(classes, (3 * n) / 4, task.width, 'Q₃');
      if (!q1 || !q3) return null;
      const value = roundTo(q3.value, 1) - roundTo(q1.value, 1);
      return { value, lines: ['The interquartile range measures spread: IQR = upper quartile (Q₃) − lower quartile (Q₁). Q₁ is at position n ÷ 4 and Q₃ at 3n ÷ 4.',
        cumulativeLine(classes), `n = ${n}: Q₁ is at position ${fmt(n / 4)} and Q₃ at position ${fmt((3 * n) / 4)}.`, ...q1.lines, ...q3.lines,
        `IQR = ${oneDp(q3.value)} − ${oneDp(q1.value)} = ${oneDp(value)}${u}.`] };
    }
  }
}

/* ---------- triangles ---------- */

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const deg = (radians: number) => (radians * 180) / Math.PI;
const known = (values: readonly number[]) => values.map((value, i) => (value > 0 ? i : -1)).filter((i) => i >= 0);
export function sideName(task: Pick<Of<'triangle-rule'>, 'vertices'>, index: number): string {
  return [0, 1, 2].filter((i) => i !== index).map((i) => task.vertices[i]).join('');
}
const square = (value: number) => roundTo(value * value, 4);
/** All three sides (opposite each vertex) and angles of the triangle, or null when the data do not fit the rule. */
export function solveTriangle(task: Of<'triangle-rule'>): { sides: [number, number, number]; angles: [number, number, number]; value: number } | null {
  const sides = [...task.sides] as [number, number, number]; const angles = [...task.angles] as [number, number, number];
  const givenSides = known(sides); const givenAngles = known(angles);
  if (sides.some((side) => Math.abs(side * 10 - Math.round(side * 10)) > 1e-9)) return null;
  const fill = (from: number, angle: number) => { const ratio = (sides[from] as number) / Math.sin(rad(angle)); for (let i = 0; i < 3; i++) if (!sides[i]) sides[i] = ratio * Math.sin(rad(angles[i] as number)); };
  switch (task.rule) {
    case 'sine-side': {
      if (givenAngles.length !== 2 || givenSides.length !== 1 || sides[task.find] !== 0) return null;
      const missing = [0, 1, 2].find((i) => angles[i] === 0) as number;
      angles[missing] = 180 - angles.reduce((sum, a) => sum + a, 0);
      if ((angles[missing] as number) <= 0) return null;
      const k = givenSides[0] as number; fill(k, angles[k] as number);
      return { sides, angles, value: sides[task.find] as number };
    }
    case 'sine-angle': {
      const i = givenAngles[0];
      if (i === undefined || givenAngles.length !== 1 || givenSides.length !== 2 || !sides[i] || !sides[task.find] || task.find === i) return null;
      if ((sides[task.find] as number) >= (sides[i] as number)) return null;
      const sine = ((sides[task.find] as number) * Math.sin(rad(angles[i] as number))) / (sides[i] as number);
      angles[task.find] = deg(Math.asin(sine));
      const third = [0, 1, 2].find((j) => j !== i && j !== task.find) as number;
      angles[third] = 180 - (angles[i] as number) - (angles[task.find] as number);
      sides[third] = ((sides[i] as number) * Math.sin(rad(angles[third] as number))) / Math.sin(rad(angles[i] as number));
      return { sides, angles, value: angles[task.find] as number };
    }
    case 'cosine-side': {
      if (givenAngles.length !== 1 || givenAngles[0] !== task.find || givenSides.length !== 2 || sides[task.find] !== 0) return null;
      const [p = 0, q = 0] = givenSides.map((j) => sides[j] as number);
      sides[task.find] = Math.sqrt(p * p + q * q - 2 * p * q * Math.cos(rad(angles[task.find] as number)));
      break;
    }
    case 'cosine-angle': {
      if (givenSides.length !== 3 || givenAngles.length !== 0) return null;
      const [a, b, c] = sides;
      if (a + b <= c || a + c <= b || b + c <= a) return null;
      break;
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = sides[i] as number; const [b, c] = [0, 1, 2].filter((j) => j !== i).map((j) => sides[j] as number) as [number, number];
    angles[i] = deg(Math.acos((b * b + c * c - a * a) / (2 * b * c)));
  }
  return { sides, angles, value: task.rule === 'cosine-side' ? sides[task.find] as number : angles[task.find] as number };
}
function triangleGivens(task: Of<'triangle-rule'>): string[] {
  return [...known(task.angles).map((i) => `angle ${task.vertices[i]} = ${task.angles[i]}°`), ...known(task.sides).map((i) => `${sideName(task, i)} = ${fmt(task.sides[i] as number)} ${task.unit}`)];
}
function triangleAsk(task: Of<'triangle-rule'>): string {
  return task.rule === 'sine-side' || task.rule === 'cosine-side' ? `the length of ${sideName(task, task.find)}` : `the size of angle ${task.vertices[task.find]}`;
}
function calculateTriangle(task: Of<'triangle-rule'>): Calculation {
  const solved = solveTriangle(task);
  if (!solved) return invalid('The triangle data do not fit this rule, or the angle would be ambiguous.');
  const { value } = solved;
  const V = task.vertices; const f = task.find; const u = task.unit;
  const side = (i: number) => sideName(task, i);
  switch (task.rule) {
    case 'sine-side': {
      const k = known(task.sides)[0] as number;
      const missing = [0, 1, 2].find((i) => task.angles[i] === 0) as number;
      return done(oneDp(value), ['The sine rule links each side with the sine of the angle opposite it: a ÷ sin A = b ÷ sin B = c ÷ sin C. Two angles and a side are known, so use it.',
        `Angle ${V[missing]} = 180° − ${task.angles.filter((a) => a > 0).join('° − ')}° = ${solved.angles[missing]}° (angles in a triangle add up to 180°).`,
        `${side(f)} ÷ sin ${solved.angles[f]}° = ${side(k)} ÷ sin ${solved.angles[k]}°.`,
        `${side(f)} = ${fmt(task.sides[k] as number)} × sin ${solved.angles[f]}° ÷ sin ${solved.angles[k]}°.`,
        `= ${fmt(task.sides[k] as number)} × ${fourDp(Math.sin(rad(solved.angles[f] as number)))} ÷ ${fourDp(Math.sin(rad(solved.angles[k] as number)))}.`,
        `${side(f)} ≈ ${oneDp(value)} ${u} (to 1 decimal place).`]);
    }
    case 'sine-angle': {
      const i = known(task.angles)[0] as number;
      const sine = ((task.sides[f] as number) * Math.sin(rad(task.angles[i] as number))) / (task.sides[i] as number);
      return done(oneDp(value), ['The sine rule: sin A ÷ a = sin B ÷ b. Two sides and the angle opposite one of them are known, so use it to find the angle opposite the other side.',
        `sin ${V[f]} ÷ ${fmt(task.sides[f] as number)} = sin ${task.angles[i]}° ÷ ${fmt(task.sides[i] as number)}.`,
        `sin ${V[f]} = ${fmt(task.sides[f] as number)} × sin ${task.angles[i]}° ÷ ${fmt(task.sides[i] as number)} = ${fmt(task.sides[f] as number)} × ${fourDp(Math.sin(rad(task.angles[i] as number)))} ÷ ${fmt(task.sides[i] as number)} ≈ ${fourDp(sine)}.`,
        `Angle ${V[f]} is the angle whose sine is ${fourDp(sine)}. It is acute, because ${side(f)} is shorter than ${side(i)}, so it is opposite a smaller angle than ${task.angles[i]}°.`,
        `Angle ${V[f]} ≈ ${oneDp(value)}° (to 1 decimal place).`]);
    }
    case 'cosine-side': {
      const [j, k] = known(task.sides) as [number, number];
      const p = task.sides[j] as number; const q = task.sides[k] as number; const angle = task.angles[f] as number;
      const product = 2 * p * q * Math.cos(rad(angle));
      return done(oneDp(value), [`Two sides and the angle between them (the included angle) are known, so use the cosine rule: a² = b² + c² − 2bc cos A.`,
        `${side(f)}² = ${fmt(p)}² + ${fmt(q)}² − 2 × ${fmt(p)} × ${fmt(q)} × cos ${angle}°.`,
        `= ${fmt(square(p))} + ${fmt(square(q))} − ${fmt(2 * p * q)} × ${angle > 90 ? `(${minus(roundTo(Math.cos(rad(angle)), 4))})` : fourDp(Math.cos(rad(angle)))}.`,
        `= ${fmt(square(p) + square(q))} ${product < 0 ? '+' : '−'} ${fmt(roundTo(Math.abs(product), 2))} = ${fmt(roundTo(value * value, 2))}.`,
        `${side(f)} = √${fmt(roundTo(value * value, 2))} ≈ ${oneDp(value)} ${u} (to 1 decimal place).`]);
    }
    case 'cosine-angle': {
      const a = task.sides[f] as number; const [b, c] = [0, 1, 2].filter((j) => j !== f).map((j) => task.sides[j] as number) as [number, number];
      const [nb, nc] = [0, 1, 2].filter((j) => j !== f).map(side) as [string, string];
      const top = square(b) + square(c) - square(a); const bottom = 2 * b * c; const cosine = top / bottom;
      return done(oneDp(value), ['All three sides are known, so use the cosine rule for an angle: cos A = (b² + c² − a²) ÷ 2bc, where a is the side opposite the angle.',
        `cos ${V[f]} = (${nb}² + ${nc}² − ${side(f)}²) ÷ (2 × ${nb} × ${nc}) = (${fmt(b)}² + ${fmt(c)}² − ${fmt(a)}²) ÷ (2 × ${fmt(b)} × ${fmt(c)}).`,
        `= (${fmt(square(b))} + ${fmt(square(c))} − ${fmt(square(a))}) ÷ ${fmt(bottom)} = ${minus(roundTo(top, 4))} ÷ ${fmt(bottom)} ≈ ${cosine < 0 ? '−' : ''}${fourDp(Math.abs(cosine))}.`,
        cosine < 0 ? 'The cosine is negative, so the angle is obtuse (between 90° and 180°).' : '',
        `Angle ${V[f]} ≈ ${oneDp(value)}° (to 1 decimal place).`]);
    }
  }
}

/* ---------- Venn diagrams ---------- */

const bits = (mask: number) => [0, 1, 2].filter((i) => (mask & (1 << i)) !== 0).length;
/** Short letters for the sets: the first letter of each label's last word when they differ, else A, B, C. */
export function vennLetters(labels: readonly string[]): string[] {
  const initials = labels.map((label) => (label.split(' ').at(-1) ?? label).charAt(0).toUpperCase());
  return new Set(initials).size === initials.length && initials.every((letter) => /[A-Z]/.test(letter) && letter !== 'U') ? initials : ['A', 'B', 'C'].slice(0, labels.length);
}
export interface VennFacts { total: number; sets: number[]; pairs: { i: number; j: number; count: number }[]; centre: number; outside: number }
export function vennFacts(task: Of<'venn-probability'>): VennFacts {
  const k = task.labels.length; const full = (1 << k) - 1;
  const count = (test: (mask: number) => boolean) => task.regions.reduce((sum, value, mask) => sum + (test(mask) ? value : 0), 0);
  const pairs = k === 3 ? [[0, 1], [0, 2], [1, 2]].map(([i = 0, j = 0]) => ({ i, j, count: count((mask) => (mask & (1 << i)) !== 0 && (mask & (1 << j)) !== 0) })) : [];
  return { total: count(() => true), sets: task.labels.map((_, i) => count((mask) => (mask & (1 << i)) !== 0)), pairs, centre: task.regions[full] ?? 0, outside: task.regions[0] ?? 0 };
}
function vennEventMasks(task: Of<'venn-probability'>): number[] {
  const k = task.labels.length; const masks = Array.from({ length: 1 << k }, (_, mask) => mask);
  switch (task.event) {
    case 'only-first': return [1];
    case 'exactly-one': return masks.filter((mask) => bits(mask) === 1);
    case 'exactly-two': return masks.filter((mask) => bits(mask) === 2);
    case 'all': return [(1 << k) - 1];
    case 'none': return [0];
    case 'at-least-one': return masks.filter((mask) => mask !== 0);
    case 'at-least-two': return masks.filter((mask) => bits(mask) >= 2);
  }
}
/** The event in words, for "the person who …". */
export function vennEventWords(task: Of<'venn-probability'>): string {
  const [first = '', second = ''] = task.labels; const verb = task.verb[1]; const three = task.labels.length === 3;
  switch (task.event) {
    case 'only-first': return `${verb} ${first} only`;
    case 'exactly-one': return `${verb} exactly one of the ${task.category}`;
    case 'exactly-two': return `${verb} exactly two of the ${task.category}`;
    case 'all': return three ? `${verb} all three ${task.category}` : `${verb} both ${first} and ${second}`;
    case 'none': return three ? `${verb} none of the three ${task.category}` : `${verb} neither ${first} nor ${second}`;
    case 'at-least-one': return `${verb} at least one of the ${task.category}`;
    case 'at-least-two': return `${verb} at least two of the ${task.category}`;
  }
}
/** The survey as it is given to the learner: every count except the hidden one. */
export function vennSurveyText(task: Of<'venn-probability'>): string {
  const facts = vennFacts(task); const letters = vennLetters(task.labels);
  const verb = (count: number) => task.verb[count === 1 ? 1 : 0];
  const sets = task.labels.map((label, i) => `${facts.sets[i]} ${verb(facts.sets[i] ?? 0)} ${label} (${letters[i]})`);
  const last = task.hide === 'outside'
    ? (task.labels.length === 3 ? `${facts.centre} ${verb(facts.centre)} all three` : `${facts.centre} ${verb(facts.centre)} both`)
    : (task.labels.length === 3 ? `${facts.outside} ${verb(facts.outside)} none of the three` : `${facts.outside} ${verb(facts.outside)} neither`);
  const pairs = facts.pairs.map((pair) => `${pair.count} ${verb(pair.count)} both ${task.labels[pair.i]} and ${task.labels[pair.j]}`);
  const list = [...sets, ...pairs, last];
  return `In a survey of ${facts.total} ${task.people[0]}, ${list.slice(0, -1).join(', ')} and ${list.at(-1)}.`;
}
function calculateVenn(task: Of<'venn-probability'>): Calculation {
  const k = task.labels.length;
  if (task.regions.length !== 1 << k) return invalid('Give one count for each region of the Venn diagram.');
  if (['exactly-two', 'at-least-two'].includes(task.event) && k !== 3) return invalid('This event needs three sets.');
  const facts = vennFacts(task); const L = vennLetters(task.labels);
  const masks = vennEventMasks(task); const favourable = masks.reduce((sum, mask) => sum + (task.regions[mask] ?? 0), 0);
  if (facts.total < 10 || favourable === 0 || favourable === facts.total) return invalid('Choose an event that may or may not happen.');
  if ((task.hide === 'centre' ? facts.centre : facts.outside) === 0) return invalid('The count to work out must not be zero.');
  const name = (mask: number) => mask === 0 ? 'none' : `${[0, 1, 2].filter((i) => (mask & (1 << i)) !== 0).map((i) => L[i]).join(' and ')} only`;
  const regionName = (mask: number) => k === 2 && mask === 3 ? `both ${L[0]} and ${L[1]}` : k === 3 && mask === 7 ? 'all three' : name(mask);
  const lines: string[] = ['Draw a Venn diagram with one circle for each set inside a rectangle for everyone surveyed (U). Fill in the regions from the centre outwards. Then probability = number in the event ÷ total number surveyed.'];
  const [a = 0, b = 0, c = 0] = facts.sets;
  if (k === 2) {
    const union = facts.total - facts.outside;
    if (task.hide === 'centre') lines.push(`Number in at least one set: n(${L[0]} ∪ ${L[1]}) = ${facts.total} − ${facts.outside} = ${union}.`,
      `n(${L[0]} ∩ ${L[1]}) = n(${L[0]}) + n(${L[1]}) − n(${L[0]} ∪ ${L[1]}) = ${a} + ${b} − ${union} = ${facts.centre}.`);
    else lines.push(`n(${L[0]} ∪ ${L[1]}) = n(${L[0]}) + n(${L[1]}) − n(${L[0]} ∩ ${L[1]}) = ${a} + ${b} − ${facts.centre} = ${union}.`, `Neither = ${facts.total} − ${union} = ${facts.outside}.`);
    lines.push(`${L[0]} only = ${a} − ${facts.centre} = ${task.regions[1]}; ${L[1]} only = ${b} − ${facts.centre} = ${task.regions[2]}.`);
  } else {
    const [ab, ac, bc] = facts.pairs.map((pair) => pair.count) as [number, number, number];
    if (task.hide === 'centre') {
      const known3 = a + b + c - ab - ac - bc;
      lines.push(`Let x be the number in all three sets. Then ${L[0]} and ${L[1]} only = ${ab} − x, ${L[0]} and ${L[2]} only = ${ac} − x, ${L[1]} and ${L[2]} only = ${bc} − x.`,
        `All the regions add up to the total: n(${L[0]}) + n(${L[1]}) + n(${L[2]}) − (the three pairs) + x + none = total.`,
        `${a} + ${b} + ${c} − ${ab} − ${ac} − ${bc} + x + ${facts.outside} = ${facts.total}, so ${known3 + facts.outside} + x = ${facts.total} and x = ${facts.centre}.`);
    } else lines.push(`Centre (all three) = ${facts.centre}.`);
    lines.push(`${L[0]} and ${L[1]} only = ${ab} − ${facts.centre} = ${task.regions[3]}; ${L[0]} and ${L[2]} only = ${ac} − ${facts.centre} = ${task.regions[5]}; ${L[1]} and ${L[2]} only = ${bc} − ${facts.centre} = ${task.regions[6]}.`,
      `${L[0]} only = ${a} − ${task.regions[3]} − ${task.regions[5]} − ${facts.centre} = ${task.regions[1]}; ${L[1]} only = ${b} − ${task.regions[3]} − ${task.regions[6]} − ${facts.centre} = ${task.regions[2]}; ${L[2]} only = ${c} − ${task.regions[5]} − ${task.regions[6]} − ${facts.centre} = ${task.regions[4]}.`);
    if (task.hide === 'outside') {
      const inside = facts.total - facts.outside;
      lines.push(`Number in at least one set = ${[1, 2, 4, 3, 5, 6, 7].map((mask) => task.regions[mask]).join(' + ')} = ${inside}; none = ${facts.total} − ${inside} = ${facts.outside}.`);
    }
  }
  lines.push(`Check: all the regions add up to ${task.regions.join(' + ')} = ${facts.total}.`);
  const answer = (() => { const g = gcd(favourable, facts.total); return `${favourable / g}/${facts.total / g}`; })();
  lines.push(`The ${task.people[1]} ${vennEventWords(task)}: ${masks.map((mask) => `${regionName(mask)} (${task.regions[mask]})`).join(' + ')} = ${favourable}.`,
    `P = ${favourable}/${facts.total}${answer !== `${favourable}/${facts.total}` ? ` = ${answer}` : ''}.`);
  return done(answer, lines);
}

/* ---------- linear inequalities and linear programming ---------- */

const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
const RELATION = { 'at-most': '<=', 'at-least': '>=', 'less-than': '<', 'more-than': '>' } as const;
const RELATION_WORDS = { 'at-most': 'at most', 'at-least': 'at least', 'less-than': 'less than', 'more-than': 'more than' } as const;
const PRINTED = (relation: string) => relation.replace('<=', '≤').replace('>=', '≥');
const RESOURCE_VERB: Record<typeof LP_RESOURCES[number], [string, string]> = {
  shillings: ['costs', 'total cost'], 'square metres': ['needs', 'floor space used'], hours: ['takes', 'time used'], kilograms: ['weighs', 'total mass'],
  metres: ['needs', 'length of material used'], litres: ['holds', 'total volume'], seats: ['has', 'total number of seats'], minutes: ['takes', 'time used'],
};
const ONE: Record<typeof LP_RESOURCES[number], string> = { shillings: 'shilling', 'square metres': 'square metre', hours: 'hour', kilograms: 'kilogram', metres: 'metre', litres: 'litre', seats: 'seat', minutes: 'minute' };
const amount = (value: number, resource: typeof LP_RESOURCES[number]) => `${fmt(value)} ${value === 1 ? ONE[resource] : resource}`;
/** a·x + b·y with tidy signs and no 1x, using ASCII or printed minus. */
export function lpLinearText(a: number, b: number, ascii = false): string {
  const neg = ascii ? '-' : '−';
  const term = (k: number, letter: string, first: boolean) => k === 0 ? '' : `${first ? (k < 0 ? neg : '') : (k < 0 ? ` ${neg} ` : ' + ')}${Math.abs(k) === 1 ? '' : fmt(Math.abs(k)).replace(/,/g, ascii ? '' : ',')}${letter}`;
  return `${term(a, 'x', true)}${term(b, 'y', a === 0)}` || '0';
}
export function inequalityText(a: number, b: number, relation: string, c: number, ascii = false): string {
  const right = ascii ? String(c) : minus(c);
  return `${lpLinearText(a, b, ascii)} ${ascii ? relation : PRINTED(relation)} ${right}`;
}
/** The inequality as α·x + β·y REL δ in lowest terms, with the first coefficient positive. */
function canonical(a: number, b: number, relation: string, c: number): string {
  const flip = { '<=': '>=', '>=': '<=', '<': '>', '>': '<' } as Record<string, string>;
  const g = gcd(gcd(Math.abs(a), Math.abs(b)), Math.abs(c)) || 1;
  let [x, y, k, rel] = [a / g, b / g, c / g, relation];
  if (x < 0 || (x === 0 && y < 0)) { x = -x; y = -y; k = -k; rel = flip[rel] ?? rel; }
  return `${x}|${y}|${rel}|${k}`;
}
/** Reads "5x + 8y ≤ 400", "x >= 2y" or "400 ≥ 5x + 8y"; null if it is not one linear inequality in x and y. */
export function parseInequality(text: string): string | null {
  const clean = text.toLowerCase().replace(/[−–]/g, '-').replace(/≤|=</g, '<=').replace(/≥|=>/g, '>=').replace(/(?<=\d),(?=\d{3})/g, '').replace(/[\s×*]/g, '');
  const match = /^(.+?)(<=|>=|<|>)(.+)$/.exec(clean);
  if (!match) return null;
  const side = (expression: string) => {
    let x = 0; let y = 0; let k = 0;
    const terms = (expression.startsWith('-') || expression.startsWith('+') ? expression : `+${expression}`).match(/[+-][^+-]+/g);
    if (!terms || terms.join('') !== (expression.startsWith('-') || expression.startsWith('+') ? expression : `+${expression}`)) return null;
    for (const term of terms) {
      const part = /^([+-])(\d+(?:\.\d+)?)?([xy])?$/.exec(term);
      if (!part || (!part[2] && !part[3])) return null;
      const value = (part[1] === '-' ? -1 : 1) * Number(part[2] ?? 1);
      if (part[3] === 'x') x += value; else if (part[3] === 'y') y += value; else k += value;
    }
    return { x, y, k };
  };
  const left = side(match[1] ?? ''); const right = side(match[3] ?? '');
  if (!left || !right) return null;
  const a = left.x - right.x; const b = left.y - right.y; const c = right.k - left.k;
  if (a === 0 && b === 0) return null;
  const scale = 10 ** Math.max(...[a, b, c].map((value) => (String(value).split('.')[1] ?? '').length));
  return canonical(Math.round(a * scale), Math.round(b * scale), match[2] ?? '<=', Math.round(c * scale));
}
function inequalityParts(task: Of<'lp-inequality'>): { a: number; b: number; c: number; relation: string } {
  const relation = RELATION[task.relation];
  switch (task.kind) {
    case 'resource': return { a: task.a, b: task.b, c: task.c, relation };
    case 'total': return { a: 1, b: 1, c: task.c, relation };
    case 'single': return task.target === 'x' ? { a: 1, b: 0, c: task.c, relation } : { a: 0, b: 1, c: task.c, relation };
    case 'compare': return { a: 1, b: -task.a, c: 0, relation };
  }
}
export function lpConditionText(task: Of<'lp-inequality'>): string {
  const [first, second] = task.items; const words = RELATION_WORDS[task.relation];
  switch (task.kind) {
    case 'resource': {
      const [verb, noun] = RESOURCE_VERB[task.resource];
      return `Each ${task.single[0]} ${verb} ${amount(task.a, task.resource)} and each ${task.single[1]} ${verb} ${amount(task.b, task.resource)}. The ${noun} must be ${words} ${amount(task.c, task.resource)}.`;
    }
    case 'total': return `The total number of ${first} and ${second} must be ${words} ${fmt(task.c)}.`;
    case 'single': return `The number of ${task.target === 'x' ? first : second} must be ${words} ${fmt(task.c)}.`;
    case 'compare': {
      if (task.a === 1) return { 'at-least': `There must be at least as many ${first} as ${second}.`, 'more-than': `There must be more ${first} than ${second}.`, 'at-most': `There must be no more ${first} than ${second}.`, 'less-than': `There must be fewer ${first} than ${second}.` }[task.relation];
      return `The number of ${first} must be ${words} ${task.a} times the number of ${second}.`;
    }
  }
}
function calculateInequality(task: Of<'lp-inequality'>): Calculation {
  if (task.kind === 'resource' && (task.a < 1 || task.b < 1 || task.c < 1)) return invalid('Each item must use some of the resource.');
  if (task.kind === 'compare' && task.a < 1) return invalid('Compare with a whole-number multiple.');
  if (task.kind !== 'compare' && task.c < 1) return invalid('The limit must be positive.');
  if (task.items[0] === task.items[1] || task.single[0] === task.single[1]) return invalid('Name two different items.');
  const { a, b, c, relation } = inequalityParts(task);
  const g = task.kind === 'resource' ? gcd(gcd(a, b), c) : 1;
  const answer = task.kind === 'compare' ? `x ${relation} ${task.a === 1 ? '' : task.a}y` : inequalityText(a / g, b / g, relation, c / g, true);
  const printed = PRINTED(answer);
  const words = { '<=': '"at most" or "not more than" means ≤', '>=': '"at least" or "not less than" means ≥', '<': '"less than" or "fewer than" means <', '>': '"more than" means >' }[relation];
  const [first, second] = task.items;
  const lines = ['Let x be the number of ' + first + ' and y the number of ' + second + '. Write the condition in symbols, then choose the inequality sign from the key words.', `The key words: ${words}.`];
  switch (task.kind) {
    case 'resource': lines.push(`${capital(first)}: ${fmt(task.a)} × x = ${fmt(task.a)}x ${task.resource}; ${second}: ${fmt(task.b)} × y = ${fmt(task.b)}y ${task.resource}.`,
      `Total: ${inequalityText(task.a, task.b, relation, task.c)}.`, ...(g > 1 ? [`Divide every term by ${fmt(g)}: ${printed}.`] : [])); break;
    case 'total': lines.push(`Total number = x + y, so ${printed}.`); break;
    case 'single': lines.push(`The number of ${task.target === 'x' ? first : second} is ${task.target}, so ${printed}.`); break;
    case 'compare': lines.push(task.a === 1 ? `Compare x with y: ${printed}.` : `${task.a} times the number of ${second} is ${task.a}y, so ${printed}.`); break;
  }
  return done(answer, [...lines, `Answer: ${printed}.`]);
}

const LIMIT = 150;
function feasible(task: Of<'lp-optimum'>, x: number, y: number, slack = 0): boolean {
  return x >= -slack && y >= -slack && task.constraints.every(({ a, b, c, relation }) => relation === '<=' ? a * x + b * y <= c + slack : a * x + b * y >= c - slack);
}
const objective = (task: Of<'lp-optimum'>, x: number, y: number) => task.p * x + task.q * y;
/** The best whole-number point, or null when there is none, it is not unique or the region is unbounded. */
export function lpOptimum(task: Of<'lp-optimum'>): { x: number; y: number; value: number } | null {
  let best: { x: number; y: number; value: number } | null = null; let ties = 0;
  for (let x = 0; x <= LIMIT; x++) for (let y = 0; y <= LIMIT; y++) {
    if (!feasible(task, x, y)) continue;
    if (task.goal === 'max' && (x === LIMIT || y === LIMIT)) return null;
    const value = objective(task, x, y);
    if (!best || (task.goal === 'max' ? value > best.value : value < best.value)) { best = { x, y, value }; ties = 0; }
    else if (value === best.value) ties++;
  }
  return best && ties === 0 ? best : null;
}
/** Corners of the feasible region: where two boundary lines (or an axis) meet inside the region. */
export function lpCorners(task: Of<'lp-optimum'>): { x: number; y: number }[] {
  const lines = [...task.constraints.map(({ a, b, c }) => ({ a, b, c })), { a: 1, b: 0, c: 0 }, { a: 0, b: 1, c: 0 }];
  const corners: { x: number; y: number }[] = [];
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const p = lines[i] as { a: number; b: number; c: number }; const q = lines[j] as { a: number; b: number; c: number };
    const d = p.a * q.b - q.a * p.b;
    if (d === 0) continue;
    const x = (p.c * q.b - q.c * p.b) / d; const y = (p.a * q.c - q.a * p.c) / d;
    if (feasible(task, x, y, 1e-9) && !corners.some((corner) => Math.abs(corner.x - x) < 1e-9 && Math.abs(corner.y - y) < 1e-9)) corners.push({ x: roundTo(x, 6), y: roundTo(y, 6) });
  }
  return corners.sort((m, n) => m.x - n.x || m.y - n.y);
}
const coordinate = (value: number) => (Number.isInteger(value) ? String(value) : fmt(roundTo(value, 2)));
export function lpConstraintsText(task: Of<'lp-optimum'>): string {
  return ['x ≥ 0', 'y ≥ 0', ...task.constraints.map(({ a, b, c, relation }) => inequalityText(a, b, relation, c))].join(', ');
}
const objectiveText = (task: Of<'lp-optimum'>) => `P = ${lpLinearText(task.p, task.q)}`;
function calculateOptimum(task: Of<'lp-optimum'>): Calculation {
  if (task.goal === 'min' && (task.p < 1 || task.q < 1)) return invalid('A cost to minimise needs a positive cost for each item.');
  if (task.p + task.q === 0) return invalid('The objective needs a value for each item.');
  const best = lpOptimum(task);
  if (!best) return invalid('The conditions must give a bounded region with exactly one best whole-number point.');
  const word = task.goal === 'max' ? 'greatest' : 'least';
  const money = (value: number) => `${fmt(roundTo(value, 2))}${task.money ? ' shillings' : ''}`;
  const value = (point: { x: number; y: number }) => `P = ${fmt(task.p)} × ${point.x} + ${fmt(task.q)} × ${point.y} = ${money(objective(task, point.x, point.y))}`;
  const key = (point: { x: number; y: number }) => `${point.x},${point.y}`;
  // The items are whole things (chairs, bags), so P is only worked out at whole-number points.
  // A corner with a fraction is replaced by the whole-number points in the region next to it.
  const tested = new Map<string, { x: number; y: number }>();
  const lines = lpCorners(task).map((corner) => {
    if (Number.isInteger(corner.x) && Number.isInteger(corner.y)) { tested.set(key(corner), corner); return `Corner (${corner.x}, ${corner.y}): ${value(corner)}.`; }
    const near = [Math.floor(corner.x), Math.ceil(corner.x)].flatMap((x) => [Math.floor(corner.y), Math.ceil(corner.y)].map((y) => ({ x, y })))
      .filter((point, index, list) => feasible(task, point.x, point.y) && list.findIndex((other) => key(other) === key(point)) === index);
    for (const point of near) tested.set(key(point), point);
    return `Corner (${coordinate(corner.x)}, ${coordinate(corner.y)}) is not a whole-number point, so it cannot be used. ${near.length ? `Test the whole-number ${near.length === 1 ? 'point' : 'points'} in the region next to it: ${near.map((point) => `(${point.x}, ${point.y}): ${value(point)}`).join('; ')}.` : 'There is no whole-number point of the region next to it.'}`;
  });
  if (!tested.has(key(best))) lines.push(`Other whole-number points near the edge of the region must also be tested. The best of them is (${best.x}, ${best.y}): ${value(best)}.`);
  return done(task.ask === 'point' ? `x = ${best.x}, y = ${best.y}` : best.value, [
    'Draw each boundary line, shade the side that is not wanted, and test the corner points of the region that is left (the feasible region). The best value is at a corner.',
    `Conditions: ${lpConstraintsText(task)}, with x and y whole numbers.`,
    `${task.goal === 'max' ? 'Maximise' : 'Minimise'} ${objectiveText(task)}.`,
    ...lines,
    `The ${word} value of P at a whole-number point is at (${best.x}, ${best.y}).`,
    `Answer: x = ${best.x} and y = ${best.y}, giving the ${task.goal === 'max' ? 'maximum' : 'minimum'} P = ${money(best.value)}.`]);
}

/* ---------- text ---------- */

export function describeS3CTask(task: S3CTask): string {
  switch (task.skill) {
    case 'grouped-frequency': {
      const classes = groupedClassesOf(task);
      const lead = task.raw.length ? `${task.raw.length} values: ${task.raw.join(', ')}. Classes ${classesText(classes)} (width ${task.width}).` : `Frequency table: ${tableText(classes)}.`;
      const target = classes[task.classIndex] ?? classes[0] as GroupedClass;
      const ask = { table: 'Make a frequency table.', class: `Find the frequency of the class ${groupedClassLabel(target.low, target.high)}.`, 'at-most': `How many values are ${target.high} or less?`, 'at-least': `How many values are ${target.low} or more?`, 'modal-class': 'State the modal class.' }[task.ask];
      return `${lead} ${ask}`;
    }
    case 'grouped-measure': {
      const ask = { mean: 'Estimate the mean', median: 'Estimate the median', mode: 'Estimate the mode', iqr: 'Estimate the interquartile range' }[task.ask];
      return `Frequency table: ${tableText(groupedClassesOf(task))}. ${ask}, to 1 decimal place.`;
    }
    case 'triangle-rule': return `In triangle ${task.vertices.join('')}, ${triangleGivens(task).join(', ')}. Find ${triangleAsk(task)}, correct to 1 decimal place.`;
    case 'venn-probability': return `${vennSurveyText(task)} One ${task.people[1]} is chosen at random. Find the probability that the ${task.people[1]} ${vennEventWords(task)}.`;
    case 'lp-inequality': return `${lpConditionText(task)} Let x be the number of ${task.items[0]} and y the number of ${task.items[1]}. Write down an inequality for this condition.`;
    case 'lp-optimum': return `Given that x and y are whole numbers with ${lpConstraintsText(task)}, find ${task.ask === 'point' ? `the values of x and y that give the ${task.goal === 'max' ? 'maximum' : 'minimum'} value of ${objectiveText(task)}` : `the ${task.goal === 'max' ? 'maximum' : 'minimum'} value of ${objectiveText(task)}`}.`;
  }
}

/** Exam wording for a short-response item. */
export function s3cItemText(task: S3CTask): string {
  switch (task.skill) {
    case 'grouped-frequency': {
      const classes = groupedClassesOf(task);
      const target = classes[task.classIndex] ?? classes[0] as GroupedClass;
      const data = task.raw.length ? `The following are ${task.raw.length} values${task.unit === 'none' ? '' : ` in ${task.unit}`}: ${task.raw.join(', ')}.` : `The table shows a grouped frequency distribution: ${tableText(classes)}.`;
      const ask = { table: 'construct a frequency distribution table', class: `find the frequency of the class ${groupedClassLabel(target.low, target.high)}`,
        'at-most': `find how many values are ${target.high} or less`, 'at-least': `find how many values are ${target.low} or more`, 'modal-class': 'state the modal class' }[task.ask];
      return task.raw.length ? `${data} Using class intervals ${classesText(classes)}, ${ask}.` : `${data} ${ask.charAt(0).toUpperCase()}${ask.slice(1)}.`;
    }
    case 'grouped-measure': {
      const ask = { mean: 'an estimate of the mean', median: 'an estimate of the median', mode: 'an estimate of the mode', iqr: 'an estimate of the interquartile range' }[task.ask];
      return `The table shows a grouped frequency distribution${task.unit === 'none' ? '' : ` (values in ${task.unit})`}: ${tableText(groupedClassesOf(task))}. Calculate ${ask}, correct to 1 decimal place.`;
    }
    default: return describeS3CTask(task);
  }
}

export function s3cKeyNumbers(task: S3CTask): number[] {
  const big = (values: readonly number[]) => [...new Set(values.map(Math.abs).filter((value) => value > 1))];
  switch (task.skill) {
    case 'grouped-frequency': return task.raw.length ? big([task.raw.length, task.start]) : big([task.start, ...task.frequencies]);
    case 'grouped-measure': return big([task.start, ...task.frequencies]);
    case 'triangle-rule': return big([...task.sides, ...task.angles]);
    case 'venn-probability': { const facts = vennFacts(task); return big([facts.total, ...facts.sets, ...facts.pairs.map((pair) => pair.count), task.hide === 'outside' ? facts.centre : facts.outside]); }
    case 'lp-inequality': return big(task.kind === 'resource' ? [task.a, task.b, task.c] : task.kind === 'compare' ? [task.a] : [task.c]);
    case 'lp-optimum': return big([...task.constraints.flatMap(({ a, b, c }) => [a, b, c]), task.p, task.q]);
  }
}

/* ---------- calculation and answers ---------- */

export function calculateS3CTask(task: S3CTask): Calculation {
  switch (task.skill) {
    case 'grouped-frequency': return calculateGroupedFrequency(task);
    case 'grouped-measure': {
      const estimate = groupedEstimate(task);
      return estimate ? done(oneDp(estimate.value), estimate.lines) : invalid('The table must have enough values, one modal class and non-empty classes where they are needed.');
    }
    case 'triangle-rule': return calculateTriangle(task);
    case 'venn-probability': return calculateVenn(task);
    case 'lp-inequality': return calculateInequality(task);
    case 'lp-optimum': return calculateOptimum(task);
  }
}

export function s3cAnswerText(task: S3CTask, answer: string): string {
  switch (task.skill) {
    case 'grouped-frequency': {
      if (task.ask === 'table') { const values = answer.split(',').map((value) => value.trim()); return groupedClassesOf(task).map((c, i) => `${groupedClassLabel(c.low, c.high)}: ${values[i] ?? '?'}`).join('; '); }
      return task.ask === 'modal-class' ? `${answer.replace('-', '–')}${unitText(task.unit)}` : answer;
    }
    case 'grouped-measure': return `${answer}${unitText(task.unit)}`;
    case 'triangle-rule': return task.rule === 'sine-side' || task.rule === 'cosine-side' ? `${answer} ${task.unit}` : `${answer}°`;
    case 'lp-inequality': return PRINTED(answer).replace(/-/g, '−');
    case 'lp-optimum': return task.ask === 'value' ? `${Number(answer).toLocaleString('en-UG')}${task.money ? ' shillings' : ''}` : answer;
    default: return answer;
  }
}

const numbers = (text: string) => (text.replace(/[−–]/g, '-').replace(/(?<=\d),(?=\d{3}\b)/g, '').match(/-?\d+(?:\.\d+)?(?:\/\d+)?/g) ?? []).map((token) => {
  const [n = '0', d] = token.split('/'); return d === undefined ? Number(n) : Number(n) / Number(d);
});
export function s3cAnswerMatches(task: S3CTask, expected: string, actual: string): boolean {
  switch (task.skill) {
    case 'grouped-frequency': {
      if (task.ask === 'table') {
        const want = numbers(expected); const got = numbers(actual);
        const counts = got.length === want.length * 3 ? got.filter((_, i) => i % 3 === 2) : got;
        return counts.length === want.length && counts.every((value, i) => value === want[i]);
      }
      if (task.ask === 'modal-class') { const want = numbers(expected).map(Math.abs); const got = numbers(actual).map(Math.abs); return got.length >= 2 && got[0] === want[0] && got[1] === want[1]; }
      return numbers(actual)[0] === Number(expected);
    }
    case 'grouped-measure': case 'triangle-rule': {
      const want = numbers(expected)[0]; const got = numbers(actual)[0];
      return want !== undefined && got !== undefined && Math.abs(want - got) <= (task.skill === 'triangle-rule' ? 0.1 : 0.06) + 1e-9;
    }
    case 'venn-probability': { const want = numbers(expected); const got = numbers(actual); return got.length === 1 && want.length === 1 && Math.abs((got[0] as number) - (want[0] as number)) < 1e-9; }
    case 'lp-inequality': { const want = parseInequality(expected); return want !== null && want === parseInequality(actual); }
    case 'lp-optimum': {
      if (task.ask === 'value') return numbers(actual)[0] === Number(expected.replace(/,/g, ''));
      const pick = (text: string) => { const clean = text.toLowerCase().replace(/\s/g, ''); const x = /x=(\d+)/.exec(clean); const y = /y=(\d+)/.exec(clean); if (x && y) return [Number(x[1]), Number(y[1])]; const pair = /^\((\d+),(\d+)\)$/.exec(clean); return pair ? [Number(pair[1]), Number(pair[2])] : null; };
      const want = pick(expected); const got = pick(actual);
      return !!want && !!got && want[0] === got[0] && want[1] === got[1];
    }
  }
}
