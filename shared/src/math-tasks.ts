import { z } from 'zod';
import { CONTENT_LIMITS } from './content-limits.ts';
import { BusinessCaseTaskSchema, businessCasePrompt, calculateBusinessCase } from './business-case.ts';
import { calculateS2Task, describeS2Task, isS2Task, s2AnswerMatches, s2AnswerText, S2_TASK_SCHEMAS } from './s2-tasks.ts';
import { calculateS2BTask, describeS2BTask, isS2BTask, s2bAnswerMatches, s2bAnswerText, S2B_TASK_SCHEMAS } from './s2b-tasks.ts';
import { calculateS34Task, describeS34Task, isS34Task, s34AnswerMatches, s34AnswerText, S34_TASK_SCHEMAS } from './s34-tasks.ts';
import { calculateS3BTask, describeS3BTask, isS3BTask, s3bAnswerMatches, s3bAnswerText, S3B_TASK_SCHEMAS } from './s3b-tasks.ts';
import { calculateS3CTask, describeS3CTask, isS3CTask, s3cAnswerMatches, s3cAnswerText, S3C_TASK_SCHEMAS } from './s3c-tasks.ts';

const SmallInteger = z.int().min(-1_000_000).max(1_000_000);
const PointSchema = z.tuple([z.int().min(-8).max(8), z.int().min(-8).max(8)]);
export const QuantityUnitSchema = z.enum(['number', 'shillings', 'litres', 'kilograms', 'bags', 'books', 'bottles', 'loads', 'minutes', 'points', 'years', 'chairs', 'packets', 'seedlings', 'acres']);
export const RationalSchema = z.strictObject({ numerator: SmallInteger, denominator: z.int().min(1).max(1000) });
export const MathTaskSchema = z.discriminatedUnion('skill', [
  BusinessCaseTaskSchema,
  z.strictObject({ skill: z.literal('number-words'), value: z.int().min(1).max(1_000_000_000_000), direction: z.enum(['to-words', 'to-digits']), unit: QuantityUnitSchema }),
  z.strictObject({ skill: z.literal('number-property'), value: z.int().min(-1000).max(1000), property: z.enum(['natural', 'whole', 'integer', 'even', 'odd', 'prime', 'composite']) }),
  z.strictObject({ skill: z.literal('prime-factors'), value: z.int().min(2).max(10_000) }),
  z.strictObject({ skill: z.literal('common-factor'), values: z.tuple([z.int().min(1).max(500), z.int().min(1).max(500)]), operation: z.enum(['hcf', 'lcm']), unit: QuantityUnitSchema }),
  z.strictObject({ skill: z.literal('divisibility'), value: z.int().min(1).max(100_000), divisor: z.literal([2, 3, 4, 5, 6, 8, 9, 10, 11]) }),
  z.strictObject({ skill: z.literal('rational-calculation'), left: RationalSchema, right: RationalSchema, operation: z.enum(['addition', 'subtraction', 'multiplication', 'division']), format: z.enum(['fraction', 'decimal']), unit: QuantityUnitSchema }),
  z.strictObject({ skill: z.literal('fraction-percent'), fraction: RationalSchema, direction: z.enum(['fraction-to-percent', 'decimal-to-percent', 'percent-to-fraction', 'percent-to-decimal']) }),
  z.strictObject({ skill: z.literal('percentage-amount'), amount: z.int().min(1).max(1_000_000), percent: z.int().min(0).max(100), unit: QuantityUnitSchema }),
  z.strictObject({ skill: z.literal('coordinate-point'), point: PointSchema, operation: z.enum(['read', 'plot', 'reflect-x', 'reflect-y', 'reflect-diagonal']) }),
  z.strictObject({ skill: z.literal('sequence-term'), first: SmallInteger, step: z.int().min(1).max(100), position: z.int().min(5).max(30), unit: QuantityUnitSchema }),
  z.strictObject({ skill: z.literal('bearing'), direction: z.enum(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']) }),
  z.strictObject({ skill: z.literal('missing-angle'), first: z.int().min(1).max(178), second: z.int().min(1).max(178) }),
  z.strictObject({ skill: z.literal('line-equation'), first: PointSchema, second: PointSchema }),
  z.strictObject({ skill: z.literal('algebra'), coefficient: z.int().min(1).max(20), constant: z.int().min(-100).max(100), value: z.int().min(0).max(100), operation: z.enum(['evaluate', 'solve']), unit: QuantityUnitSchema }),
  z.strictObject({ skill: z.literal('business'), operation: z.enum(['profit', 'loss', 'commission', 'discount', 'insurance', 'simple-interest', 'profit-percent']), cost: z.int().min(1000).max(1_000_000), expenses: z.int().min(0).max(100_000), sellingPrice: z.int().min(0).max(2_000_000), rate: z.int().min(1).max(100), years: z.int().min(1).max(10) }),
  z.strictObject({ skill: z.literal('elapsed-time'), startMinutes: z.int().min(0).max(1439), endMinutes: z.int().min(0).max(1439), nextDay: z.boolean() }),
  ...S2_TASK_SCHEMAS,
  ...S2B_TASK_SCHEMAS,
  ...S34_TASK_SCHEMAS,
  ...S3B_TASK_SCHEMAS,
  ...S3C_TASK_SCHEMAS,
]);
export type MathTask = z.infer<typeof MathTaskSchema>;
export type Rational = z.infer<typeof RationalSchema>;

export const MathTaskQuestionSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/), kind: z.literal('math-task'),
  prompt: z.string().trim().min(1).max(CONTENT_LIMITS.prompt), task: MathTaskSchema,
  expectedAnswer: z.string().min(1).max(300),
});
export type MathTaskQuestion = z.infer<typeof MathTaskQuestionSchema>;

export const OpenVisualSchema = z.discriminatedUnion('kind', [
  /** `lengthCm` is the length of AB; `offsetCm` is the gap to CD (parallel) or where CD meets AB (perpendicular). */
  z.strictObject({ kind: z.literal('construction'), construction: z.enum(['parallel', 'perpendicular']),
    lengthCm: z.int().min(3).max(15).optional(), offsetCm: z.int().min(1).max(12).optional() }),
  /** `title` says what was counted, such as "bottles of drinks sold at a school canteen". `category` and `countLabel` head the data table's columns. */
  z.strictObject({ kind: z.literal('data-chart'), unit: QuantityUnitSchema, title: z.string().trim().min(1).max(80).optional(),
    category: z.string().trim().min(1).max(20).optional(), countLabel: z.string().trim().min(1).max(30).optional(),
    rows: z.array(z.strictObject({ label: z.string().min(1).max(20), count: z.int().min(0).max(20) })).min(3).max(5) }),
]);
export type OpenVisual = z.infer<typeof OpenVisualSchema>;
export type MathCalculation = { ok: true; answer: string; explanation: string } | { ok: false; error: string };

export function greatestCommonFactor(a: number, b: number): number {
  let left = Math.abs(a); let right = Math.abs(b);
  while (right !== 0) { const remainder = left % right; left = right; right = remainder; }
  return left;
}
export function simplifyFraction(numerator: number, denominator: number): Rational {
  const divisor = greatestCommonFactor(numerator, denominator);
  const sign = denominator < 0 ? -1 : 1;
  return { numerator: sign * numerator / divisor, denominator: Math.abs(denominator) / divisor };
}
export function fractionText(value: Rational): string {
  const simple = simplifyFraction(value.numerator, value.denominator);
  return simple.denominator === 1 ? String(simple.numerator) : `${simple.numerator}/${simple.denominator}`;
}
export function decimalText(value: Rational): string | null {
  const simple = simplifyFraction(value.numerator, value.denominator);
  let denominator = simple.denominator;
  let twos = 0; let fives = 0;
  while (denominator % 2 === 0) { denominator /= 2; twos++; }
  while (denominator % 5 === 0) { denominator /= 5; fives++; }
  const places = Math.max(twos, fives);
  if (denominator !== 1 || places > 6) return null;
  return (simple.numerator / simple.denominator).toFixed(places).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
}
const SMALL_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
export function numberWords(value: number): string {
  if (value < 20) return SMALL_WORDS[value] ?? '';
  if (value < 100) return `${TENS[Math.floor(value / 10)]}${value % 10 ? ` ${numberWords(value % 10)}` : ''}`;
  for (const [size, name] of [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1000, 'thousand'], [100, 'hundred']] as const) {
    if (value >= size) return `${numberWords(Math.floor(value / size))} ${name}${value % size ? `${value % size < 100 ? ' and' : ''} ${numberWords(value % size)}` : ''}`;
  }
  return '';
}
export function quantityText(value: number | string, unit: z.infer<typeof QuantityUnitSchema>): string {
  const words = { number: '', shillings: 'shilling', litres: 'litre', kilograms: 'kilogram', bags: 'bag', books: 'book', bottles: 'bottle', loads: 'load', minutes: 'minute', points: 'point', years: 'year', chairs: 'chair', packets: 'packet', seedlings: 'seedling', acres: 'acre' };
  const amount = typeof value === 'number' || /^[+-]?\d+(\.\d+)?$/.test(value) ? Number(value).toLocaleString('en-UG', { maximumFractionDigits: 6 }) : value;
  return unit === 'number' ? amount : `${amount} ${Number(value) === 1 ? words[unit] : unit}`;
}
export function clockText(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}
/** NCDC style: y = x − 1 rather than y = 1x - 1, and no "+ 0". ASCII minus keeps answers easy to type. */
export function linearEquationText(slope: number, intercept: number): string {
  const gradient = slope === 1 ? 'x' : slope === -1 ? '-x' : `${slope}x`;
  if (slope === 0) return `y = ${intercept}`;
  return intercept === 0 ? `y = ${gradient}` : `y = ${gradient} ${intercept < 0 ? '-' : '+'} ${Math.abs(intercept)}`;
}
function normaliseLinear(text: string): string {
  return text.replace(/\s/g, '').replace(/([=+-])1x/g, '$1x').replace(/[+-]0$/, '');
}
const BEARINGS = { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 } as const;
export function bearingDegrees(direction: keyof typeof BEARINGS): number { return BEARINGS[direction]; }
function primeFactors(value: number): number[] {
  const factors: number[] = []; let remaining = value;
  for (let factor = 2; factor * factor <= remaining; factor++) while (remaining % factor === 0) { factors.push(factor); remaining /= factor; }
  if (remaining > 1) factors.push(remaining);
  return factors;
}
function result(answer: string | number, explanation: string): MathCalculation { return { ok: true, answer: String(answer), explanation }; }
function invalid(error: string): MathCalculation { return { ok: false, error }; }
const SYMBOLS = { addition: '+', subtraction: '−', multiplication: '×', division: '÷' } as const;

const decimalPlaces = (text: string) => text.split('.')[1]?.length ?? 0;
const withPlaces = (text: string, places: number) => places === 0 ? text : `${text.split('.')[0]}.${(text.split('.')[1] ?? '').padEnd(places, '0')}`;
const placesWord = (places: number) => `${places} decimal ${places === 1 ? 'place' : 'places'}`;
const placeWords = (text: string) => decimalPlaces(text) ? placesWord(decimalPlaces(text)) : 'no decimal places';
/**
 * Decimal working as taught in S1: line up the decimal points for + and −; multiply without the
 * points and count decimal places; make the divisor a whole number before dividing. The inputs
 * are terminating decimals (checked by the caller), so every text below is exact.
 */
function decimalWorking(a: Rational, b: Rational, operation: keyof typeof SYMBOLS, answer: string): string {
  const [x, y] = [decimalText(a) ?? '', decimalText(b) ?? ''];
  if (operation === 'addition' || operation === 'subtraction') {
    const places = Math.max(decimalPlaces(x), decimalPlaces(y));
    const [left, right, total] = [withPlaces(x, places), withPlaces(y, places), withPlaces(answer, places)];
    const padded = [[x, left], [y, right]].filter(([plain, full]) => plain !== full).map(([plain, full]) => `write ${plain} as ${full}`);
    return `${places ? `Line up the decimal points${padded.length ? `: ${padded.join(' and ')}, so both numbers have ${placesWord(places)}.` : `. Both numbers have ${placesWord(places)}.`}` : 'Both numbers are whole numbers.'}\n${operation === 'addition' ? 'Add' : 'Subtract'} column by column, starting from the right, as for whole numbers. Keep the decimal point in the same column.\n${left} ${SYMBOLS[operation]} ${right} = ${total}${total !== answer ? ` = ${answer}` : ''}.`;
  }
  if (operation === 'multiplication') {
    const places = decimalPlaces(x) + decimalPlaces(y);
    const [whole, other] = [x.replace('.', '').replace(/^0+(?=\d)/, ''), y.replace('.', '').replace(/^0+(?=\d)/, '')];
    const product = Number(whole) * Number(other);
    const placed = places ? `${String(product).padStart(places + 1, '0').slice(0, -places)}.${String(product).padStart(places + 1, '0').slice(-places)}` : String(product);
    return `Multiply without the decimal points: ${whole} × ${other} = ${product}.\n${x} has ${placeWords(x)} and ${y} has ${placeWords(y)}, so the answer has ${placesWord(places)}.\n${x} × ${y} = ${placed}${placed !== answer ? ` = ${answer}` : ''}.`;
  }
  const shift = decimalPlaces(y); const scale = 10 ** shift;
  const [dividend, divisor] = [decimalText(simplifyFraction(a.numerator * scale, a.denominator)) ?? '', decimalText(simplifyFraction(b.numerator * scale, b.denominator)) ?? ''];
  return `${shift ? `Make the divisor a whole number: multiply both numbers by ${scale}.\n${x} ÷ ${y} = ${dividend} ÷ ${divisor}.\n` : ''}${dividend} ÷ ${divisor} = ${answer}.\nCheck: ${answer} × ${y} = ${x}.`;
}

export function describeMathTask(task: MathTask): string {
  switch (task.skill) {
    case 'business-case': return businessCasePrompt(task.part);
    case 'number-words': return task.direction === 'to-words' ? `Write ${quantityText(task.value, task.unit)} in words.` : `Write “${numberWords(task.value)}” as digits. Unit: ${task.unit}.`;
    case 'number-property': return `Is ${task.value} ${task.property === 'integer' ? 'an integer' : `${task.property === 'even' || task.property === 'odd' ? 'an' : 'a'} ${task.property} number`}? Write yes or no and give a reason.`;
    case 'prime-factors': return `Write ${task.value} as a product of prime numbers.`;
    case 'common-factor': return `Find the ${task.operation.toUpperCase()} of ${task.values[0]} and ${task.values[1]}.`;
    case 'divisibility': return `Is ${task.value} divisible by ${task.divisor}? Write yes or no and explain the test.`;
    case 'rational-calculation': {
      const left = task.format === 'decimal' ? decimalText(task.left) : fractionText(task.left);
      const right = task.format === 'decimal' ? decimalText(task.right) : fractionText(task.right);
      return `${left ?? fractionText(task.left)} ${SYMBOLS[task.operation]} ${right ?? fractionText(task.right)} = ____${task.unit === 'number' ? '' : ` ${task.unit}`}. Give ${task.format === 'fraction' ? 'a fraction in simplest form' : 'a decimal'}.`;
    }
    case 'fraction-percent': {
      const percent = decimalText(simplifyFraction(task.fraction.numerator * 100, task.fraction.denominator));
      return task.direction === 'fraction-to-percent' ? `Write ${fractionText(task.fraction)} as a percentage.` : task.direction === 'decimal-to-percent' ? `Write ${decimalText(task.fraction) ?? fractionText(task.fraction)} as a percentage.` : `Write ${percent ?? '?'}% as ${task.direction === 'percent-to-fraction' ? 'a fraction in simplest form' : 'a decimal'}.`;
    }
    case 'percentage-amount': return `Find ${task.percent}% of ${quantityText(task.amount, task.unit)}. Answer in ${task.unit}.`;
    case 'coordinate-point': return task.operation === 'read' ? 'Read the coordinates of P. Write (x, y).' : task.operation === 'plot' ? `Plot P (${task.point.join(', ')}) and label it.` : `Reflect P in ${task.operation === 'reflect-x' ? 'the x-axis' : task.operation === 'reflect-y' ? 'the y-axis' : 'the line y = x'}. Write the new coordinates.`;
    case 'sequence-term': return `${task.first}, ${task.first + task.step}, ${task.first + 2 * task.step}, … Find term ${task.position}. Unit: ${task.unit}.`;
    case 'bearing': return `Write the three-figure bearing for ${task.direction}.`;
    case 'missing-angle': return `Two angles of a triangle are ${task.first}° and ${task.second}°. Find the third angle in degrees.`;
    case 'line-equation': return `Find the equation of the line through A (${task.first.join(', ')}) and B (${task.second.join(', ')}).`;
    case 'algebra': return task.operation === 'evaluate' ? `Find ${task.coefficient}x ${task.constant < 0 ? '−' : '+'} ${Math.abs(task.constant)} when x = ${task.value}. Answer in ${task.unit}.` : `Solve ${task.coefficient}x ${task.constant < 0 ? '−' : '+'} ${Math.abs(task.constant)} = ${task.coefficient * task.value + task.constant}. Find x (${task.unit}).`;
    case 'business': {
      if (task.operation === 'simple-interest') return `Principal: ${quantityText(task.cost, 'shillings')}. Rate: ${task.rate}% per year. Time: ${quantityText(task.years, 'years')}. Find the simple interest in shillings.`;
      if (['commission', 'discount', 'insurance'].includes(task.operation)) return `Amount: ${quantityText(task.cost, 'shillings')}. ${task.operation === 'insurance' ? 'Premium rate' : 'Rate'}: ${task.rate}%. Find the ${task.operation === 'insurance' ? 'insurance premium' : task.operation} in shillings.`;
      if (task.operation === 'profit-percent') return `Cost price: ${quantityText(task.cost, 'shillings')}. Selling price: ${quantityText(task.sellingPrice, 'shillings')}. Find the percentage ${task.sellingPrice < task.cost ? 'loss' : 'profit'}.`;
      return `Buying cost: ${quantityText(task.cost, 'shillings')}; ${task.expenses ? `other expenses: ${quantityText(task.expenses, 'shillings')}; ` : ''}sales: ${quantityText(task.sellingPrice, 'shillings')}. Find the ${task.operation} in shillings.`;
    }
    case 'elapsed-time': return `Start: ${clockText(task.startMinutes)}. Finish: ${clockText(task.endMinutes)}${task.nextDay ? ' the next day' : ' the same day'}. Find the time taken in minutes.`;
    default: return isS3CTask(task) ? describeS3CTask(task) : isS3BTask(task) ? describeS3BTask(task) : isS34Task(task) ? describeS34Task(task) : isS2BTask(task) ? describeS2BTask(task) : describeS2Task(task);
  }
}

export function calculateMathTask(task: MathTask): MathCalculation {
  switch (task.skill) {
    case 'business-case': return calculateBusinessCase(task);
    case 'number-words': {
      const groups = [[1e12, 'trillions'], [1e9, 'billions'], [1e6, 'millions'], [1000, 'thousands'], [1, 'units']] as const;
      const placeValues = groups.map(([size, label]) => `${label}: ${Math.floor(task.value / size) % 1000}`).join('; ');
      return result(task.direction === 'to-words' ? `${numberWords(task.value)}${task.unit === 'number' ? '' : ` ${task.unit}`}` : task.value,
        `Group the digits in threes from the right. Each group has a place name.\n${task.value.toLocaleString('en-UG')}: ${placeValues}.\n${task.direction === 'to-words' ? 'Read the non-zero groups from left to right with their place names.' : 'Put each group in its correct place. Keep three digits in every group after the first, using zeros for empty places.'}\n${quantityText(task.value, task.unit)} = ${numberWords(task.value)}${task.unit === 'number' ? '' : ` ${task.unit}`}.`);
    }
    case 'number-property': {
      const prime = task.value >= 2 && primeFactors(task.value).length === 1;
      const properties = { natural: task.value >= 1, whole: task.value >= 0, integer: true, even: task.value % 2 === 0, odd: Math.abs(task.value % 2) === 1, prime, composite: task.value >= 2 && !prime };
      const rules = { natural: 'Here natural numbers start at 1.', whole: 'Whole numbers are 0, 1, 2 and so on.', integer: 'Integers have no fraction part. They include negative numbers, zero and positive numbers.', even: 'An even number is a whole number that leaves a remainder of 0 when divided by 2.', odd: 'An odd number is a whole number that leaves a remainder of 1 when divided by 2.', prime: 'A prime number is a whole number greater than 1 whose only factors are 1 and itself.', composite: 'A composite number is greater than 1 and has more than two positive factors.' };
      const factors = task.value > 0 ? Array.from({ length: task.value }, (_, index) => index + 1).filter((factor) => task.value % factor === 0) : [];
      const evidence = task.property === 'prime' || task.property === 'composite' ? task.value < 2 ? `${task.value} is less than 2, so it is neither prime nor composite.` : `Positive factors of ${task.value}: ${factors.join(', ')}. There are ${factors.length} factors.`
        : task.property === 'even' || task.property === 'odd' ? `${task.value} = 2 × (${Math.floor(task.value / 2)}) + ${((task.value % 2) + 2) % 2}. The remainder is ${((task.value % 2) + 2) % 2}.`
          : task.property === 'natural' ? `${task.value} ${task.value >= 1 ? 'is at least 1 and has no fraction part' : 'is below 1'}.`
            : task.property === 'whole' ? `${task.value} ${task.value >= 0 ? 'is zero or greater and has no fraction part' : 'is below zero'}.`
              : `${task.value} has no fraction or decimal part.`;
      return result(properties[task.property] ? 'yes' : 'no', `${rules[task.property]}\n${evidence}\nAnswer: ${properties[task.property] ? 'yes' : 'no'}.`);
    }
    case 'prime-factors': {
      const factors = primeFactors(task.value); const answer = factors.join(' × ');
      let remaining = task.value;
      const divisions = factors.map((factor) => { const line = `${remaining} ÷ ${factor} = ${remaining / factor}`; remaining /= factor; return line; });
      return result(answer, `Divide by the smallest prime number that goes in exactly. Keep dividing until the answer is 1.\n${divisions.join('\n')}\nWrite all the divisors as a product: ${task.value} = ${answer}.\nCheck: multiplying these prime factors gives ${task.value}.`);
    }
    case 'common-factor': {
      const common = Array.from({ length: Math.min(...task.values) }, (_, index) => index + 1).filter((factor) => task.values.every((value) => value % factor === 0));
      const hcf = greatestCommonFactor(...task.values); const answer = task.operation === 'hcf' ? hcf : task.values[0] / hcf * task.values[1];
      const lists = task.values.map((value) => `Factors of ${value}: ${Array.from({ length: value }, (_, index) => index + 1).filter((factor) => value % factor === 0).join(', ')}.`).join('\n');
      return result(answer, `${lists}\nCommon factors: ${common.join(', ')}. The highest common factor is ${hcf}.\n${task.operation === 'hcf'
        ? `HCF = ${quantityText(hcf, task.unit)}.\nCheck: ${task.values[0]} ÷ ${hcf} = ${task.values[0] / hcf} and ${task.values[1]} ÷ ${hcf} = ${task.values[1] / hcf}, so ${hcf} divides both numbers exactly.`
        : `LCM = first number × second number ÷ HCF.\nLCM = ${task.values[0]} × ${task.values[1]} ÷ ${hcf}\n= ${task.values[0] * task.values[1]} ÷ ${hcf}\n= ${quantityText(answer, task.unit)}.\nCheck: ${answer} ÷ ${task.values[0]} = ${answer / task.values[0]} cycles and ${answer} ÷ ${task.values[1]} = ${answer / task.values[1]} cycles.`}`);
    }
    case 'divisibility': {
      const yes = task.value % task.divisor === 0; const digits = [...String(task.value)].map(Number); const sum = digits.reduce((total, value) => total + value, 0);
      const tests = { 2: `The last digit is ${task.value % 10}. It must be even.`, 3: `The digits add to ${sum}. That sum must be divisible by 3.`, 4: `The last two digits form ${task.value % 100}. That number must be divisible by 4.`, 5: 'The last digit must be 0 or 5.', 6: `The last digit must be even and the digit sum (${sum}) must be divisible by 3.`, 8: `The last three digits form ${task.value % 1000}. That number must be divisible by 8.`, 9: `The digits add to ${sum}. That sum must be divisible by 9.`, 10: 'The last digit must be 0.', 11: `Subtract alternating digit sums: ${digits.reduce((total, value, index) => total + (index % 2 === 0 ? value : -value), 0)}. The result must be 0 or a multiple of 11.` };
      return result(yes ? 'yes' : 'no', `${[3, 6, 9].includes(task.divisor) ? `Add the digits: ${digits.join(' + ')} = ${sum}.\n` : ''}${task.divisor === 11 ? `Alternate subtraction and addition of the digits: ${digits.map((value, index) => `${index === 0 ? '' : index % 2 === 0 ? '+ ' : '− '}${value}`).join(' ')}.\n` : ''}${tests[task.divisor]}\nCheck by division: ${task.value} = ${task.divisor} × ${Math.floor(task.value / task.divisor)} + ${task.value % task.divisor}.\nThe remainder is ${task.value % task.divisor}. ${yes ? 'Yes, it divides exactly.' : 'No, it does not divide exactly.'}`);
    }
    case 'rational-calculation': {
      const a = simplifyFraction(task.left.numerator, task.left.denominator);
      const b = simplifyFraction(task.right.numerator, task.right.denominator);
      if (task.operation === 'division' && b.numerator === 0) return invalid('You cannot divide by zero.');
      const fractions = {
        addition: [a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator],
        subtraction: [a.numerator * b.denominator - b.numerator * a.denominator, a.denominator * b.denominator],
        multiplication: [a.numerator * b.numerator, a.denominator * b.denominator],
        division: [a.numerator * b.denominator, a.denominator * b.numerator],
      } as const;
      const [n, d] = fractions[task.operation];
      const answer = task.format === 'fraction' ? fractionText(simplifyFraction(n, d)) : decimalText(simplifyFraction(n, d));
      if (answer === null || (task.format === 'decimal' && (decimalText(a) === null || decimalText(b) === null))) return invalid('This decimal task needs terminating decimals with at most six decimal places.');
      if (task.format === 'decimal') return result(answer, `${decimalWorking(a, b, task.operation, answer)}\nAnswer: ${quantityText(answer, task.unit)}.`);
      const raw = (value: Rational) => `${value.numerator}/${value.denominator}`;
      // The lowest common denominator; a fraction that already has it is not rewritten.
      const common = a.denominator * b.denominator / greatestCommonFactor(a.denominator, b.denominator);
      const scaled = (value: Rational) => {
        const factor = common / value.denominator;
        return factor === 1 ? `${raw(value)} already has denominator ${common}.` : `${raw(value)} = (${value.numerator} × ${factor})/(${value.denominator} × ${factor}) = ${value.numerator * factor}/${common}.`;
      };
      const [top, bottom] = task.operation === 'addition' || task.operation === 'subtraction'
        ? [a.numerator * (common / a.denominator) + (task.operation === 'addition' ? 1 : -1) * b.numerator * (common / b.denominator), common] : [n, d];
      const rule = task.operation === 'addition' || task.operation === 'subtraction'
        ? a.denominator === b.denominator ? `The denominators are the same, so ${task.operation === 'addition' ? 'add' : 'subtract'} the numerators and keep the denominator.` : `Use a common denominator before ${task.operation === 'addition' ? 'adding' : 'subtracting'} the numerators. The lowest common denominator of ${a.denominator} and ${b.denominator} is ${common}.`
        : task.operation === 'multiplication' ? 'Multiply the numerators and multiply the denominators.' : 'Turn the second fraction upside down, then multiply.';
      const method = task.operation === 'addition' || task.operation === 'subtraction'
        ? `${a.denominator === b.denominator ? '' : `${scaled(a)}\n${scaled(b)}\n`}${a.numerator * (common / a.denominator)}/${common} ${SYMBOLS[task.operation]} ${b.numerator * (common / b.denominator)}/${common} = (${a.numerator * (common / a.denominator)} ${SYMBOLS[task.operation]} ${b.numerator * (common / b.denominator)})/${common} = ${top}/${bottom}.`
        : task.operation === 'multiplication'
          ? `${raw(a)} × ${raw(b)} = (${a.numerator} × ${b.numerator})/(${a.denominator} × ${b.denominator}) = ${n}/${d}.`
          : `${raw(a)} ÷ ${raw(b)} = ${raw(a)} × ${b.denominator}/${b.numerator}\n= (${a.numerator} × ${b.denominator})/(${a.denominator} × ${b.numerator}) = ${n}/${d}.`;
      const divisor = greatestCommonFactor(top, bottom);
      const simplify = divisor > 1 ? `Divide the top and bottom by ${divisor}:\n(${top} ÷ ${divisor})/(${bottom} ÷ ${divisor}) = ${fractionText(simplifyFraction(top, bottom))}.` : `The fraction ${fractionText(simplifyFraction(top, bottom))} is already in simplest form.`;
      return result(answer, `${rule}\n${method}\n${simplify}\nAnswer: ${quantityText(answer, task.unit)}.`);
    }
    case 'fraction-percent': {
      const percent = decimalText(simplifyFraction(task.fraction.numerator * 100, task.fraction.denominator));
      const decimal = decimalText(task.fraction);
      if (percent === null || decimal === null) return invalid('Choose terminating decimals and exact percentages for this practice.');
      const answer = task.direction.endsWith('to-percent') ? percent : task.direction === 'percent-to-fraction' ? fractionText(task.fraction) : decimal;
      const n = task.fraction.numerator; const d = task.fraction.denominator;
      const steps = task.direction === 'fraction-to-percent' ? `A percentage tells us how many out of 100.\nPercentage = fraction × 100.\n(${n}/${d}) × 100 = ${n * 100} ÷ ${d} = ${percent}%.`
        : task.direction === 'decimal-to-percent' ? `Multiply a decimal by 100 to get a percentage.\n${decimal} × 100 = ${percent}%.`
          : task.direction === 'percent-to-decimal' ? `Divide a percentage by 100 to get a decimal.\n${percent}% = ${percent} ÷ 100 = ${decimal}.`
            : (() => {
              const scale = 10 ** (percent.split('.')[1]?.length ?? 0);
              const top = Math.round(Number(percent) * scale); const bottom = 100 * scale;
              const divisor = greatestCommonFactor(top, bottom);
              return `Percent means out of 100.\n${percent}% = ${percent}/100.${scale > 1 ? `\nMultiply the top and bottom by ${scale} to remove the decimal: ${top}/${bottom}.` : ''}\nThe highest common factor of ${top} and ${bottom} is ${divisor}.\nDivide both by ${divisor}: (${top} ÷ ${divisor})/(${bottom} ÷ ${divisor}) = ${fractionText(task.fraction)}.\nCheck: ${n} ÷ ${d} × 100 = ${percent}%.`;
            })();
      return result(answer, steps);
    }
    case 'percentage-amount': { const answer = decimalText(simplifyFraction(task.amount * task.percent, 100)); return answer === null ? invalid('Unsupported percentage result.') : result(answer, `${task.percent}% means ${task.percent} out of 100.\nAmount needed = percentage ÷ 100 × total amount.\n= ${task.percent} ÷ 100 × ${task.amount}\n= ${task.percent * task.amount} ÷ 100\n= ${quantityText(answer, task.unit)}.`); }
    case 'coordinate-point': {
      const [x, y] = task.point;
      const point = task.operation === 'reflect-x' ? [x, -y] : task.operation === 'reflect-y' ? [-x, y] : task.operation === 'reflect-diagonal' ? [y, x] : [x, y];
      const movement = (amount: number, positive: string, negative: string) => amount === 0 ? 'stay at zero' : `move ${Math.abs(amount)} grid units ${amount > 0 ? positive : negative}`;
      const rule = task.operation === 'reflect-x' ? `In the x-axis, keep x and change the sign of y.\n(x, y) → (x, −y).\nx stays ${x}; the new y is −(${y}) = ${-y}.`
        : task.operation === 'reflect-y' ? `In the y-axis, keep y and change the sign of x.\n(x, y) → (−x, y).\ny stays ${y}; the new x is −(${x}) = ${-x}.`
          : `In the line y = x, swap the two coordinates.\n(x, y) → (y, x).\nThe new x is ${y}; the new y is ${x}.`;
      return result(`(${point.join(', ')})`, task.operation === 'read' || task.operation === 'plot' ? `Start at the origin (0, 0), where the axes cross.\nAlong the horizontal x-axis, ${movement(x, 'right', 'left')}.\nThen ${movement(y, 'up', 'down')}.\nWrite x first and y second: P = (${x}, ${y}).${task.operation === 'plot' ? '\nMark this position with a dot and label it P.' : ''}` : `Start with P = (${x}, ${y}).\n${rule}\nThe reflected point is (${point.join(', ')}).`);
    }
    case 'sequence-term': { const answer = task.first + (task.position - 1) * task.step; return result(answer, `First term = ${task.first}. The increase each time is ${task.step}.\nNumber of increases = position − 1 = ${task.position} − 1 = ${task.position - 1}.\nTotal increase = ${task.position - 1} × ${task.step} = ${(task.position - 1) * task.step}.\nTerm ${task.position} = first term + total increase\n= ${task.first} + ${(task.position - 1) * task.step}\n= ${quantityText(answer, task.unit)}.`); }
    case 'bearing': {
      const angle = BEARINGS[task.direction]; const answer = String(angle).padStart(3, '0');
      return result(answer, `Start at north: 0°. Measure clockwise.\nA full turn is 360°. A quarter turn is 360 ÷ 4 = 90°.\nThe compass directions in this exercise are 45° apart, because 90 ÷ 2 = 45°.\n${task.direction} is ${angle / 45} of these steps clockwise from north.\n${angle / 45} × 45 = ${angle}°.\nWrite three figures, adding zeros at the front if needed: ${answer}°.`);
    }
    case 'missing-angle': { const answer = 180 - task.first - task.second; return answer <= 0 ? invalid('Triangle angles must be positive and add to 180 degrees.') : result(answer, `Angles in a triangle add to 180°. ${task.first} + ${task.second} = ${task.first + task.second}°. 180 − ${task.first + task.second} = ${answer}°.`); }
    case 'line-equation': {
      const dx = task.second[0] - task.first[0];
      if (dx === 0) return invalid('This practice uses lines with an equation in the form y = mx + c. Choose different x-coordinates.');
      const slope = (task.second[1] - task.first[1]) / dx;
      if (!Number.isInteger(slope)) return invalid('This first line-equation practice uses integer gradients.');
      const intercept = task.first[1] - slope * task.first[0];
      const answer = linearEquationText(slope, intercept);
      const product = slope * task.first[0];
      return result(answer, `Use y = mx + c. Here m is the gradient and c is the y-intercept.\nChange in y = ${task.second[1]} − (${task.first[1]}) = ${task.second[1] - task.first[1]}.\nChange in x = ${task.second[0]} − (${task.first[0]}) = ${dx}.\nm = change in y ÷ change in x = ${task.second[1] - task.first[1]} ÷ ${dx} = ${slope}.\nPut A (${task.first.join(', ')}) into y = ${slope}x + c:\n${task.first[1]} = ${slope} × (${task.first[0]}) + c\n${task.first[1]} = ${product} + c\nc = ${task.first[1]} − (${product}) = ${intercept}.\nEquation: ${answer}.\nCheck using B: ${slope} × (${task.second[0]}) + (${intercept}) = ${task.second[1]}, which is B's y-coordinate.`);
    }
    case 'algebra': {
      const total = task.coefficient * task.value + task.constant; const product = task.coefficient * task.value;
      return task.operation === 'evaluate' ? result(total, `Substitute means replace the letter with its given number.\nx = ${task.value}.\n${task.coefficient}x + (${task.constant}) = ${task.coefficient} × ${task.value} + (${task.constant}).\nMultiply first: ${task.coefficient} × ${task.value} = ${product}.\nThen add: ${product} + (${task.constant}) = ${total}.\nAnswer: ${quantityText(total, task.unit)}.`)
        : result(task.value, `Start with ${task.coefficient}x + (${task.constant}) = ${total}.\nSubtract (${task.constant}) from BOTH sides:\n${task.coefficient}x + (${task.constant}) − (${task.constant}) = ${total} − (${task.constant})\n${task.coefficient}x = ${product}.\nDivide BOTH sides by ${task.coefficient}:\n${task.coefficient}x ÷ ${task.coefficient} = ${product} ÷ ${task.coefficient}\nx = ${quantityText(task.value, task.unit)}.\nCheck in the starting equation: ${task.coefficient} × ${task.value} + (${task.constant}) = ${total}. Both sides are equal.`);
    }
    case 'business': {
      const totalCost = task.cost + task.expenses; const profit = task.sellingPrice - totalCost;
      if (task.operation === 'profit' && profit < 0) return invalid('This story makes a loss, so it cannot ask for a positive profit.');
      if (task.operation === 'loss' && profit > 0) return invalid('This story makes a profit, so it cannot ask for a positive loss.');
      const costSteps = `Total cost = buying cost + other expenses\n= ${task.cost} + ${task.expenses}\n= ${quantityText(totalCost, 'shillings')}.`;
      if (task.operation === 'profit' || task.operation === 'loss') { const value = Math.abs(profit); return result(value, `${costSteps}\n${task.operation === 'profit' ? `Profit = sales − total cost\n= ${task.sellingPrice} − ${totalCost}` : `Loss = total cost − sales\n= ${totalCost} − ${task.sellingPrice}`}\n= ${quantityText(value, 'shillings')}.`); }
      if (task.operation === 'profit-percent') {
        const value = decimalText(simplifyFraction(Math.abs(profit) * 100, totalCost));
        if (value === null) return invalid('Choose costs that give an exact percentage for this practice.');
        const word = profit < 0 ? 'loss' : 'profit';
        const cp = task.expenses ? 'total cost' : 'C.P.';
        const steps = [
          ...(task.expenses ? [costSteps] : [`Cost price (C.P.) = ${quantityText(task.cost, 'shillings')}.`, `Selling price (S.P.) = ${quantityText(task.sellingPrice, 'shillings')}.`]),
          profit < 0 ? `Loss = ${cp} − S.P.\n= ${totalCost} − ${task.sellingPrice}` : `Profit = S.P. − ${cp}\n= ${task.sellingPrice} − ${totalCost}`,
          `= ${quantityText(Math.abs(profit), 'shillings')}.`,
          `Percentage ${word} = ${word} ÷ ${cp} × 100\n= ${Math.abs(profit)} ÷ ${totalCost} × 100\n= ${value}%.`,
          `Answer: ${value}% ${word}.`,
        ];
        return result(`${value}% ${word}`, steps.join('\n'));
      }
      const years = task.operation === 'simple-interest' ? task.years : 1;
      const answer = decimalText(simplifyFraction(task.cost * task.rate * years, 100));
      const label = task.operation === 'insurance' ? 'Insurance premium' : task.operation === 'simple-interest' ? 'Simple interest' : task.operation === 'commission' ? 'Commission' : 'Discount';
      return answer === null ? invalid('Unsupported money result.') : result(answer, `${task.operation === 'simple-interest' ? `Principal = ${quantityText(task.cost, 'shillings')}. Rate = ${task.rate}% per year. Time = ${quantityText(years, 'years')}.\nSimple interest = principal × rate × time ÷ 100\n= ${task.cost} × ${task.rate} × ${years} ÷ 100` : `${label} = amount × rate ÷ 100\n= ${task.cost} × ${task.rate} ÷ 100`}\n= ${task.cost * task.rate * years} ÷ 100\n= ${quantityText(answer, 'shillings')}.\n${task.operation === 'simple-interest' ? 'This is interest on the original amount only. It does not include the principal.' : 'This is the percentage amount requested. It is not the amount left after a reduction.'}`);
    }
    case 'elapsed-time': { const answer = task.endMinutes + (task.nextDay ? 1440 : 0) - task.startMinutes; return answer < 0 || answer > 1440 ? invalid('Check the start time, finish time and next-day label.') : result(answer, `One hour has 60 minutes.\nStart ${clockText(task.startMinutes)}: ${Math.floor(task.startMinutes / 60)} × 60 + ${task.startMinutes % 60} = ${task.startMinutes} minutes after midnight.\nFinish ${clockText(task.endMinutes)}: ${Math.floor(task.endMinutes / 60)} × 60 + ${task.endMinutes % 60} = ${task.endMinutes} minutes after midnight.\n${task.nextDay ? `The journey crosses midnight. A full day has 24 × 60 = 1440 minutes.\nStart to midnight = 1440 − ${task.startMinutes} = ${1440 - task.startMinutes} minutes.\nMidnight to finish = ${task.endMinutes} minutes.\nTotal time = ${1440 - task.startMinutes} + ${task.endMinutes} = ${quantityText(answer, 'minutes')}.` : `Time taken = finish − start\n= ${task.endMinutes} − ${task.startMinutes}\n= ${quantityText(answer, 'minutes')}.`}`); }
    default: return isS3CTask(task) ? calculateS3CTask(task) : isS3BTask(task) ? calculateS3BTask(task) : isS34Task(task) ? calculateS34Task(task) : isS2BTask(task) ? calculateS2BTask(task) : calculateS2Task(task);
  }
}

export function mathAnswerMatches(task: MathTask, expected: string, actual: string): boolean {
  if (isS3BTask(task)) return s3bAnswerMatches(task, expected, actual);
  if (isS3CTask(task)) return s3cAnswerMatches(task, expected, actual);
  if (isS34Task(task)) return s34AnswerMatches(task, expected, actual);
  if (isS2BTask(task)) return s2bAnswerMatches(task, expected, actual);
  if (isS2Task(task)) return s2AnswerMatches(task, expected, actual);
  if (task.skill === 'business-case' && task.part === 'planned-profit') expected = expected.trim().replace(/%\s*(?:profit)?$/i, '');
  const clean = (text: string) => text.toLowerCase().trim().replace(/[−–]/g, '-').replace(/\s+/g, ' ');
  if (task.skill === 'number-words' && task.direction === 'to-words') return clean(expected).replace(/[-,]|\band\b/g, ' ').replace(/\s+/g, ' ').trim() === clean(actual).replace(/[-,]|\band\b/g, ' ').replace(/\s+/g, ' ').trim();
  if (task.skill === 'prime-factors') {
    const factors = (text: string) => { const parts = clean(text).split(/[x×*]/).map((part) => part.trim()); return parts.every((part) => /^\d+$/.test(part)) ? parts.map(Number).sort((a, b) => a - b).join(',') : null; };
    return /^[\d\sx×*]+$/i.test(expected) && factors(expected) === factors(actual);
  }
  if (task.skill === 'line-equation') return normaliseLinear(clean(expected)) === normaliseLinear(clean(actual));
  if (task.skill === 'coordinate-point') return clean(expected).replace(/\s/g, '') === clean(actual).replace(/\s/g, '');
  if (task.skill !== 'bearing' && /^[+-]?\d+(\.\d+)?$/.test(actual)) {
    const candidate = task.skill === 'fraction-percent' && task.direction.endsWith('to-percent') ? expected.trim().replace(/%$/, '') : expected.trim();
    if (/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(\.\d+)?$/.test(candidate)) return Number(candidate.replace(/,/g, '')) === Number(actual);
  }
  return clean(expected) === clean(actual);
}

export function mathTaskAnswerText(task: MathTask, answer: string): string {
  switch (task.skill) {
    case 'business-case': return task.part === 'decision' ? answer : task.part === 'planned-profit' ? `${answer.replace(/%\s*(?:profit)?$/i, '')}% profit` : quantityText(answer, 'shillings');
    case 'number-words': return task.direction === 'to-words' ? answer : quantityText(Number(answer), task.unit);
    case 'rational-calculation': case 'percentage-amount': case 'sequence-term': case 'algebra': case 'common-factor': return quantityText(answer, task.unit);
    case 'fraction-percent': return task.direction.endsWith('to-percent') ? `${answer}%` : answer;
    case 'bearing': case 'missing-angle': return `${answer}°`;
    case 'business': return task.operation === 'profit-percent' ? answer : quantityText(answer, 'shillings');
    case 'elapsed-time': return quantityText(answer, 'minutes');
    case 'number-property': case 'prime-factors': case 'divisibility': case 'coordinate-point': case 'line-equation': return answer;
    default: return isS3CTask(task) ? s3cAnswerText(task, answer) : isS3BTask(task) ? s3bAnswerText(task, answer) : isS34Task(task) ? s34AnswerText(task, answer) : isS2BTask(task) ? s2bAnswerText(task, answer) : s2AnswerText(task, answer);
  }
}
