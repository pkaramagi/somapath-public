import { z } from 'zod';
import { CONTENT_LIMITS } from './content-limits.ts';

export const INTEGER_OBJECTIVES = {
  'UG-LS-MATH-2019-S1-T1-INT-C': 'signed-integer',
  'UG-LS-MATH-2019-S1-T1-INT-D': 'signed-integer',
  'UG-LS-MATH-2019-S1-T1-INT-E': 'integer-expression',
} as const;

export function isSupportedIntegerObjective(id: string): id is keyof typeof INTEGER_OBJECTIVES {
  return Object.hasOwn(INTEGER_OBJECTIVES, id);
}

export const INTEGER_LIMITS = { maxOperand: 1_000_000, maxAnswer: 1_000_000_000_000 } as const;
const IntegerOperandSchema = z.int().min(-INTEGER_LIMITS.maxOperand).max(INTEGER_LIMITS.maxOperand);
const OperationSchema = z.enum(['addition', 'subtraction', 'multiplication', 'division']);
const questionFields = {
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/),
  prompt: z.string().trim().min(1).max(CONTENT_LIMITS.prompt),
  expectedAnswer: z.string().min(1).max(18),
};

export const SignedIntegerQuestionSchema = z.strictObject({
  ...questionFields,
  kind: z.literal('signed-integer'),
  magnitude: z.int().min(0).max(INTEGER_LIMITS.maxOperand),
  situation: z.enum([
    'temperature-above-zero', 'temperature-below-zero', 'money-held', 'money-owed',
    'floors-above-ground', 'floors-below-ground',
  ]),
});
export const IntegerExpressionQuestionSchema = z.strictObject({
  ...questionFields,
  kind: z.literal('integer-expression'),
  values: z.tuple([IntegerOperandSchema, IntegerOperandSchema, IntegerOperandSchema]),
  operations: z.tuple([OperationSchema, OperationSchema]),
  grouping: z.enum(['precedence', 'first-pair', 'last-pair']),
  answerUnit: z.enum(['number', 'thousands-of-shillings', 'degrees-celsius']),
});
export const IntegerQuestionSchema = z.discriminatedUnion('kind', [SignedIntegerQuestionSchema, IntegerExpressionQuestionSchema]);
export type IntegerQuestion = z.infer<typeof IntegerQuestionSchema>;
export type IntegerExpressionQuestion = z.infer<typeof IntegerExpressionQuestionSchema>;
type Operation = z.infer<typeof OperationSchema>;
type Calculation = { ok: true; answer: string; explanation: string } | { ok: false; error: string };
type OperationResult = { ok: true; value: number } | { ok: false; error: string };
const SYMBOLS = { addition: '+', subtraction: '−', multiplication: '×', division: '÷' } as const;
const NEGATIVE_SITUATIONS = new Set(['temperature-below-zero', 'money-owed', 'floors-below-ground']);

export function readIntegerAnswer(text: string): number | null {
  if (!/^[+-]?\d{1,13}$/.test(text)) return null;
  const value = Number(text);
  return Number.isSafeInteger(value) && Math.abs(value) <= INTEGER_LIMITS.maxAnswer ? value : null;
}

export function formatSignedInteger(value: number): string {
  return value > 0 ? `+${value}` : String(value);
}

function operand(value: number): string { return value < 0 ? `(${value})` : String(value); }

export function formatIntegerExpression(question: IntegerExpressionQuestion): string {
  const [first, second, third] = question.values.map(operand);
  const [left, right] = question.operations.map((operation) => SYMBOLS[operation]);
  if (question.grouping === 'first-pair') return `(${first} ${left} ${second}) ${right} ${third}`;
  if (question.grouping === 'last-pair') return `${first} ${left} (${second} ${right} ${third})`;
  return `${first} ${left} ${second} ${right} ${third}`;
}

export function describeSignedSituation(question: Extract<IntegerQuestion, { kind: 'signed-integer' }>): string {
  const floors = `${question.magnitude} ${question.magnitude === 1 ? 'floor' : 'floors'}`;
  const descriptions = {
    'temperature-above-zero': `${question.magnitude}°C above zero`,
    'temperature-below-zero': `${question.magnitude}°C below zero`,
    'money-held': `${question.magnitude} shillings held`,
    'money-owed': `${question.magnitude} shillings owed`,
    'floors-above-ground': `${floors} above ground level (ground = 0)`,
    'floors-below-ground': `${floors} below ground level (ground = 0)`,
  };
  return descriptions[question.situation];
}

export function integerAnswerUnit(question: IntegerExpressionQuestion): string {
  return { number: '', 'thousands-of-shillings': ' thousand shillings', 'degrees-celsius': '°C' }[question.answerUnit];
}

function performOperation(left: number, operation: Operation, right: number): OperationResult {
  if (operation === 'division' && right === 0) return { ok: false, error: 'You cannot divide by zero.' };
  const values = { addition: left + right, subtraction: left - right, multiplication: left * right, division: left / right };
  const value = values[operation];
  if (!Number.isSafeInteger(value) || Math.abs(value) > INTEGER_LIMITS.maxAnswer) {
    return { ok: false, error: 'Each step needs an integer (a number without a fraction part) between -1000000000000 and 1000000000000. Check the numbers and operations.' };
  }
  return { ok: true, value };
}

function calculateExpression(question: IntegerExpressionQuestion): Calculation {
  const [a, b, c] = question.values;
  const [left, right] = question.operations;
  const rank = (operation: Operation) => operation === 'multiplication' || operation === 'division' ? 2 : 1;
  const firstPair = question.grouping === 'first-pair' || (question.grouping === 'precedence' && rank(left) >= rank(right));
  const first = firstPair ? performOperation(a, left, b) : performOperation(b, right, c);
  if (!first.ok) return first;
  const second = firstPair ? performOperation(first.value, right, c) : performOperation(a, left, first.value);
  if (!second.ok) return second;
  const firstLine = firstPair ? `${operand(a)} ${SYMBOLS[left]} ${operand(b)} = ${first.value}` : `${operand(b)} ${SYMBOLS[right]} ${operand(c)} = ${first.value}`;
  const secondLine = firstPair ? `${operand(first.value)} ${SYMBOLS[right]} ${operand(c)} = ${second.value}` : `${operand(a)} ${SYMBOLS[left]} ${operand(first.value)} = ${second.value}`;
  const rule = question.grouping === 'precedence'
    ? 'Do × and ÷ first, from left to right. Then do + and −, from left to right.'
    : 'Brackets (...) show which part to work out first.';
  return { ok: true, answer: String(second.value), explanation: `Start with ${formatIntegerExpression(question)}.\n${rule}\nStep 1: ${firstLine}\nStep 2: ${secondLine}\nThe answer is ${second.value}${integerAnswerUnit(question)}.${question.answerUnit === 'thousands-of-shillings' ? `\nConvert to shillings: ${second.value} × 1000 = ${second.value * 1000} shillings.` : ''}` };
}

export function calculateIntegerAnswer(question: IntegerQuestion): Calculation {
  if (question.kind === 'integer-expression') return calculateExpression(question);
  const negative = NEGATIVE_SITUATIONS.has(question.situation);
  const value = question.magnitude === 0 ? 0 : negative ? -question.magnitude : question.magnitude;
  const reasons = {
    'temperature-above-zero': 'The temperature is above zero, so use a plus sign.',
    'temperature-below-zero': 'The temperature is below zero, so use a minus sign.',
    'money-held': 'This is money held, so use a plus sign.',
    'money-owed': 'This is money owed, so use a minus sign.',
    'floors-above-ground': 'The floor is above ground level, so use a plus sign.',
    'floors-below-ground': 'The floor is below ground level, so use a minus sign.',
  };
  const signMeaning = question.magnitude === 0 ? 'The amount is zero. Zero is neither positive nor negative.' : reasons[question.situation];
  return { ok: true, answer: formatSignedInteger(value), explanation: `${describeSignedSituation(question)}.\n${signMeaning}\nWrite ${formatSignedInteger(value)}.` };
}

/** Five labelled ticks and a shared marker position for browser and PDF diagrams. */
export function integerNumberLine(value: number) {
  const step = Math.max(1, Math.ceil(Math.abs(value) / 2));
  const extent = step * 2;
  return { ticks: [-extent, -step, 0, step, extent], markerPercent: (value + extent) / (2 * extent) * 100 };
}
