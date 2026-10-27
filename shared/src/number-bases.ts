import { z } from 'zod';
import { CONTENT_LIMITS } from './content-limits.ts';

export const NUMBER_BASE_OBJECTIVES = {
  'UG-LS-MATH-2019-S1-T1-NB-001': 'base-abacus',
  'UG-LS-MATH-2019-S1-T1-NB-002': 'base-conversion',
  'UG-LS-MATH-2019-S1-T1-NB-003': 'base-arithmetic',
  'UG-LS-MATH-2019-S1-T1-NB-004': 'base-place-value',
} as const;

export const BaseSchema = z.int().min(2).max(16);
const DigitsSchema = z.string().regex(/^[0-9A-Fa-f]{1,6}$/, 'Use 1–6 digits (0–9 or A–F).');
const AnswerSchema = z.string().min(1).max(12);
const questionFields = {
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/),
  prompt: z.string().trim().min(1).max(CONTENT_LIMITS.prompt),
  expectedAnswer: AnswerSchema,
};

export const BaseConversionQuestionSchema = z.strictObject({
  ...questionFields, kind: z.literal('base-conversion'),
  digits: DigitsSchema, fromBase: BaseSchema, toBase: BaseSchema,
});
export const BasePlaceValueQuestionSchema = z.strictObject({
  ...questionFields, kind: z.literal('base-place-value'),
  digits: DigitsSchema, base: BaseSchema, position: z.int().min(0).max(5),
});
export const BaseArithmeticQuestionSchema = z.strictObject({
  ...questionFields, kind: z.literal('base-arithmetic'), base: BaseSchema,
  left: DigitsSchema, right: DigitsSchema,
  operation: z.enum(['addition', 'subtraction', 'multiplication', 'division']),
});
export const BaseAbacusQuestionSchema = z.strictObject({
  ...questionFields, kind: z.literal('base-abacus'), base: BaseSchema,
  columns: z.array(z.int().min(0).max(15)).min(1).max(6),
});
export const NumberBaseQuestionSchema = z.discriminatedUnion('kind', [
  BaseConversionQuestionSchema, BasePlaceValueQuestionSchema,
  BaseArithmeticQuestionSchema, BaseAbacusQuestionSchema,
]);
export type NumberBaseQuestion = z.infer<typeof NumberBaseQuestionSchema>;
type Calculation = { ok: true; answer: string; explanation: string } | { ok: false; error: string };
const DIGITS = '0123456789ABCDEF';

export function readBaseNumber(digits: string, base: number): number | null {
  if (!Number.isInteger(base) || base < 2 || base > 16 || !/^[0-9A-Fa-f]{1,12}$/.test(digits)) return null;
  let value = 0;
  for (const character of digits.toUpperCase()) {
    const digit = DIGITS.indexOf(character);
    if (digit < 0 || digit >= base) return null;
    value = value * base + digit;
    if (!Number.isSafeInteger(value)) return null;
  }
  return value;
}

export function writeBaseNumber(value: number, base: number): string {
  return value.toString(base).toUpperCase();
}

export function placeValueSteps(digits: string, base: number): string {
  return [...digits.toUpperCase()].map((digit, index) =>
    `${DIGITS.indexOf(digit)} × ${base ** (digits.length - index - 1)}`,
  ).join(' + ');
}

function conversionSteps(value: number, base: number): string {
  if (value === 0) return 'Write zero as 0 in any base.';
  const steps: string[] = [];
  let remaining = value;
  while (remaining > 0) {
    const quotient = Math.floor(remaining / base);
    steps.push(`${remaining} ÷ ${base} = ${quotient}, with ${remaining % base} left over.`);
    remaining = quotient;
  }
  return `Divide by ${base}. Keep the number left over each time. This is called the remainder.\n${steps.join('\n')}\nRead the numbers left over from the last step back to the first.`;
}

/**
 * Column addition and subtraction carried out in the given base, as the syllabus teaches:
 * carry or borrow one group of the base. Base ten is used only for the check.
 */
function columnSteps(top: string, bottom: string, base: number, operation: 'addition' | 'subtraction'): string {
  const digits = (text: string) => [...text.toUpperCase()].reverse().map((character) => DIGITS.indexOf(character));
  const show = (value: number) => (value >= 10 ? `${DIGITS[value]} (${value})` : String(value));
  const [upper, lower] = [digits(top), digits(bottom)];
  const column = (index: number) => (index === 0 ? 'Right-hand column' : `Column ${index + 1} from the right`);
  const lines: string[] = [];
  let carry = 0;
  for (let index = 0; index < Math.max(upper.length, lower.length); index++) {
    const x = upper[index] ?? 0; const y = lower[index] ?? 0;
    if (operation === 'addition') {
      const sum = x + y + carry;
      lines.push(`${column(index)}: ${show(x)} + ${show(y)}${carry ? ' + 1 carried' : ''} = ${sum}. ${sum >= base ? `${sum} is 1 group of ${base} and ${sum - base} more, so write ${show(sum - base)} and carry 1.` : `Write ${show(sum)}.`}`);
      carry = sum >= base ? 1 : 0;
    } else {
      const available = x - carry;
      const start = carry ? `${show(x)} − 1 lent = ${available}` : show(x);
      if (available < y) lines.push(`${column(index)}: ${start} is less than ${show(y)}, so borrow 1 from the next column. It is worth ${base} here: ${available} + ${base} = ${available + base}, and ${available + base} − ${show(y)} = ${show(available + base - y)}.`);
      else if (index < lower.length || carry) lines.push(`${column(index)}: ${start} − ${show(y)} = ${show(available - y)}.`);
      else lines.push(`${column(index)}: bring down ${show(x)}.`);
      carry = available < y ? 1 : 0;
    }
  }
  if (operation === 'addition' && carry) lines.push('Write the last carry, 1, on the left.');
  return `Write the numbers in columns with the right-hand digits lined up. Work from right to left in base ${base}. ${operation === 'addition' ? `A column that reaches ${base} makes 1 group of ${base} to carry to the next column.` : `When a top digit is too small, borrow 1 group of ${base} from the next column.`}\n${lines.join('\n')}`;
}

export function calculateBaseAnswer(question: NumberBaseQuestion): Calculation {
  switch (question.kind) {
    case 'base-conversion': {
      const value = readBaseNumber(question.digits, question.fromBase);
      if (value === null) return { ok: false, error: `Use valid digits for base ${question.fromBase}.` };
      const answer = writeBaseNumber(value, question.toBase);
      if (answer.length > 12) return { ok: false, error: 'The answer needs more than 12 digits. Choose a smaller quantity for this practice type.' };
      return {
        ok: true, answer,
        explanation: `Each digit counts groups of a different size.\n${placeValueSteps(question.digits, question.fromBase)} = ${value} in base ten.${question.toBase === 10 ? '' : `\n${conversionSteps(value, question.toBase)}\nThe answer is ${answer} in base ${question.toBase}.`}`,
      };
    }
    case 'base-place-value': {
      const value = readBaseNumber(question.digits, question.base);
      if (value === null) return { ok: false, error: `Use valid digits for base ${question.base}.` };
      const digit = question.digits.at(-question.position - 1);
      if (digit === undefined) return { ok: false, error: 'The selected position is outside this number.' };
      const digitValue = DIGITS.indexOf(digit.toUpperCase());
      const weight = question.base ** question.position;
      return { ok: true, answer: String(digitValue * weight), explanation: `The digit on the right is in place 0, worth 1 each. Each move left multiplies the place value by ${question.base}.\nPlace values from right to left: ${Array.from({ length: question.digits.length }, (_, index) => question.base ** index).join(', ')}.\nThe marked digit is ${digitValue}, at position ${question.position}. It counts groups of ${weight}.\nValue of the digit = digit × place value\n= ${digitValue} × ${weight}\n= ${digitValue * weight} in base ten.` };
    }
    case 'base-abacus': {
      if (question.columns.some((count) => count >= question.base)) return { ok: false, error: `Each abacus column needs fewer than ${question.base} beads.` };
      const digits = question.columns.map((count) => DIGITS[count]).join('');
      const value = readBaseNumber(digits, question.base);
      if (value === null) return { ok: false, error: 'The abacus could not be read.' };
      return { ok: true, answer: writeBaseNumber(value, question.base), explanation: `Count the beads on each rod. Read from left to right to get ${digits} in base ${question.base}.\n${placeValueSteps(digits, question.base)} = ${value} in base ten.` };
    }
    case 'base-arithmetic': {
      const left = readBaseNumber(question.left, question.base);
      const right = readBaseNumber(question.right, question.base);
      if (left === null || right === null) return { ok: false, error: `Use valid digits for base ${question.base}.` };
      if (question.operation === 'division' && right === 0) return { ok: false, error: 'Division by zero has no answer.' };
      const operations = {
        addition: { value: left + right, symbol: '+' }, subtraction: { value: left - right, symbol: '−' },
        multiplication: { value: left * right, symbol: '×' }, division: { value: left / right, symbol: '÷' },
      };
      const result = operations[question.operation];
      if (!Number.isSafeInteger(result.value) || result.value < 0) return { ok: false, error: 'This practice type needs a non-negative whole-number answer within the supported number range.' };
      const answer = writeBaseNumber(result.value, question.base);
      if (question.operation === 'addition' || question.operation === 'subtraction') {
        return { ok: true, answer, explanation: `${columnSteps(question.left, question.right, question.base, question.operation)}\nAnswer: ${answer} (base ${question.base}).\nCheck in base ten: ${left} ${result.symbol} ${right} = ${result.value}, and ${answer} (base ${question.base}) = ${placeValueSteps(answer, question.base)} = ${result.value}.` };
      }
      return { ok: true, answer, explanation: `Step 1: change each number to base ten using its place values.\n${question.left} (base ${question.base}) = ${placeValueSteps(question.left, question.base)} = ${left} (base ten).\n${question.right} (base ${question.base}) = ${placeValueSteps(question.right, question.base)} = ${right} (base ten).\nStep 2: calculate in base ten.\n${left} ${result.symbol} ${right} = ${result.value}.\nStep 3: change the result back to base ${question.base}.\n${conversionSteps(result.value, question.base)}\nAnswer: ${answer} (base ${question.base}).\nCheck: ${placeValueSteps(answer, question.base)} = ${result.value} (base ten).` };
    }
  }
}

export function isSupportedNumberBaseObjective(id: string): id is keyof typeof NUMBER_BASE_OBJECTIVES {
  return Object.hasOwn(NUMBER_BASE_OBJECTIVES, id);
}
