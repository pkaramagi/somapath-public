import { describe, expect, it } from 'vitest';
import { calculateIntegerAnswer, formatIntegerExpression, integerNumberLine, readIntegerAnswer, type IntegerExpressionQuestion, type IntegerQuestion } from './integers.ts';
import { checkWorkbook } from './workbook-checks.ts';
import { WorkbookSchema } from './workbook.ts';

const expression: IntegerExpressionQuestion = {
  id: 'basket-deliveries', kind: 'integer-expression', values: [10, -2, 3],
  operations: ['addition', 'multiplication'], grouping: 'precedence',
  answerUnit: 'thousands-of-shillings', expectedAnswer: '4', prompt: 'Mama Mary pays for three deliveries.',
};

describe('integer calculations', () => {
  it.each([
    ['temperature-below-zero', '-3'], ['temperature-above-zero', '+3'],
    ['money-owed', '-3'], ['money-held', '+3'],
    ['floors-below-ground', '-3'], ['floors-above-ground', '+3'],
  ] as const)('uses the correct sign for %s', (situation, answer) => {
    expect(calculateIntegerAnswer({ id: 'signed', kind: 'signed-integer', situation, magnitude: 3, expectedAnswer: answer, prompt: 'Choose the sign.' })).toMatchObject({ ok: true, answer });
  });
  it('treats zero as neutral even in a negative situation', () => {
    const result = calculateIntegerAnswer({ id: 'zero', kind: 'signed-integer', situation: 'money-owed', magnitude: 0, expectedAnswer: '0', prompt: 'No money is owed.' });
    expect(result).toMatchObject({ ok: true, answer: '0' });
    if (result.ok) expect(result.explanation).toContain('neither positive nor negative');
  });
  it('multiplies before adding and gives brackets precedence', () => {
    expect(calculateIntegerAnswer(expression)).toMatchObject({ ok: true, answer: '4' });
    expect(calculateIntegerAnswer({ ...expression, grouping: 'first-pair' })).toMatchObject({ ok: true, answer: '24' });
    expect(formatIntegerExpression(expression)).toBe('10 + (-2) × 3');
  });
  it('works from left to right for operations at the same level', () => {
    expect(calculateIntegerAnswer({ ...expression, values: [24, 6, 2], operations: ['division', 'multiplication'] })).toMatchObject({ ok: true, answer: '8' });
    expect(calculateIntegerAnswer({ ...expression, values: [10, 3, 2], operations: ['subtraction', 'subtraction'] })).toMatchObject({ ok: true, answer: '5' });
    expect(calculateIntegerAnswer({ ...expression, values: [2, 7, -3], operations: ['multiplication', 'addition'], grouping: 'last-pair' })).toMatchObject({ ok: true, answer: '8' });
  });
  it('rejects division by zero, fractional intermediate results and unsafe calculations', () => {
    expect(calculateIntegerAnswer({ ...expression, values: [4, 0, 2], operations: ['division', 'addition'] }).ok).toBe(false);
    expect(calculateIntegerAnswer({ ...expression, values: [8, 3, 3], operations: ['division', 'multiplication'] }).ok).toBe(false);
    expect(calculateIntegerAnswer({ ...expression, values: [1_000_000, 1_000_000, 1_000_000], operations: ['multiplication', 'multiplication'] }).ok).toBe(false);
  });
  it('accepts explicit plus signs without accepting decimal or partial answers', () => {
    expect(readIntegerAnswer('+2000')).toBe(2000);
    expect(readIntegerAnswer('-2000')).toBe(-2000);
    for (const answer of ['3.5', '2 mangoes', '--2', 'Infinity', '1000000000001']) expect(readIntegerAnswer(answer)).toBeNull();
  });
  it('keeps zero centred and negative/positive markers on the correct side', () => {
    expect(integerNumberLine(-2000)).toEqual({ ticks: [-2000, -1000, 0, 1000, 2000], markerPercent: 0 });
    expect(integerNumberLine(0).markerPercent).toBe(50);
    expect(integerNumberLine(4).markerPercent).toBe(100);
  });
  it('reports an edited wrong answer without changing it', () => {
    const wrong: IntegerQuestion = { ...expression, expectedAnswer: '24' };
    const workbook = WorkbookSchema.parse({
      id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId: 'UG-LS-MATH-2019-S1-T1-INT-E',
      countryCode: 'UG', title: 'Integer practice', audience: 'teacher', difficulty: 'medium', language: 'en',
      provider: 'mock', promptVersion: 'test', generatedAt: '2026-10-26T10:00:00Z',
      activities: [{ id: 'guided', section: 'guided', title: 'Deliveries', instructions: 'Show your steps.', questions: [wrong] }],
    });
    expect(checkWorkbook(workbook, workbook.objectiveId)).toContainEqual(expect.objectContaining({ code: 'INTEGER_ANSWER_MISMATCH' }));
    expect(workbook.activities[0]?.questions[0]).toMatchObject({ expectedAnswer: '24' });
    expect(checkWorkbook(workbook, 'UG-LS-MATH-2019-S1-T1-NB-002')).toContainEqual(expect.objectContaining({ code: 'QUESTION_TYPE_MISMATCH' }));
  });
});
