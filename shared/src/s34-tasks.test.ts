import { describe, expect, it } from 'vitest';
import { calculateMathTask, mathAnswerMatches, mathTaskAnswerText, MathTaskSchema, type MathTask } from './math-tasks.ts';
import { mathTextParts } from './math-notation.ts';

function answer(task: MathTask): string {
  const result = calculateMathTask(MathTaskSchema.parse(task));
  if (!result.ok) throw new Error(result.error);
  return result.answer;
}
const fails = (task: MathTask) => calculateMathTask(task).ok === false;

describe('Senior 3 and Senior 4 calculations', () => {
  it('finds gradients and parallel or perpendicular lines', () => {
    expect(answer({ skill: 'line-gradient', a: 2, b: 3, c: 6 })).toBe('-2/3');
    expect(answer({ skill: 'line-gradient', a: -4, b: 2, c: 7 })).toBe('2');
    expect(fails({ skill: 'line-gradient', a: 3, b: 0, c: 6 })).toBe(true);
    expect(answer({ skill: 'line-through', m: 2, k: 1, point: [1, 5], relation: 'parallel' })).toBe('y = 2x + 3');
    const perpendicular: MathTask = { skill: 'line-through', m: 2, k: 1, point: [4, 1], relation: 'perpendicular' };
    expect(answer(perpendicular)).toBe('y = -1/2x + 3');
    expect(mathAnswerMatches(perpendicular, 'y = -1/2x + 3', 'y = -x/2 + 3')).toBe(true);
    expect(mathAnswerMatches(perpendicular, 'y = -1/2x + 3', 'y = 1/2x + 3')).toBe(false);
  });

  it('calculates compound interest and converts currency', () => {
    // Syllabus item: UGX 100,000 at 10% doubles after 8 years (214,358.88 to the nearest shilling).
    expect(answer({ skill: 'compound-interest', principal: 100_000, rate: 10, years: 3, ask: 'amount' })).toBe('133100');
    expect(answer({ skill: 'compound-interest', principal: 100_000, rate: 10, years: 3, ask: 'interest' })).toBe('33100');
    expect(mathTaskAnswerText({ skill: 'compound-interest', principal: 100_000, rate: 10, years: 3, ask: 'amount' }, '133100')).toBe('133,100 shillings');
    expect(answer({ skill: 'currency', amount: 625, currency: 'Kenya shillings', direction: 'to-ugx' })).toBe('17500');
    expect(answer({ skill: 'currency', amount: 74_000, currency: 'US dollars', direction: 'from-ugx' })).toBe('20');
    expect(fails({ skill: 'currency', amount: 74_001, currency: 'US dollars', direction: 'from-ugx' })).toBe(true);
  });

  it('finds determinants and inverses, and spots singular matrices', () => {
    expect(answer({ skill: 'matrix-2x2', entries: [3, 5, 2, 4], operation: 'determinant' })).toBe('2');
    const inverse: MathTask = { skill: 'matrix-2x2', entries: [3, 5, 2, 4], operation: 'inverse' };
    expect(answer(inverse)).toBe('(2 -5/2 over -1 3/2)');
    expect(mathAnswerMatches(inverse, '(2 -5/2 over -1 3/2)', '(2 −5/2 over −1 3/2)')).toBe(true);
    expect(answer({ skill: 'matrix-2x2', entries: [6, -9, 2, -3], operation: 'inverse' })).toBe('no inverse');
    expect(mathAnswerMatches({ skill: 'matrix-2x2', entries: [6, -9, 2, -3], operation: 'inverse' }, 'no inverse', 'It is singular, so there is no inverse')).toBe(true);
    expect(mathTextParts('Find the inverse of (3 5 over 2 4).').some((part) => part.kind === 'math' && part.latex.includes('3 & 5'))).toBe(true);
  });

  it('solves simultaneous equations by either method', () => {
    // Syllabus items: 7x + 3y = 32, 3x + 12y = 78 → (2, 6); 3x + y = −2, 4x + 2y = 0 → (−2, 4).
    expect(answer({ skill: 'simultaneous', first: [7, 3, 32], second: [3, 12, 78], method: 'elimination' })).toBe('x = 2, y = 6');
    const substitution: MathTask = { skill: 'simultaneous', first: [3, 1, -2], second: [4, 2, 0], method: 'substitution' };
    expect(answer(substitution)).toBe('x = -2, y = 4');
    expect(mathAnswerMatches(substitution, 'x = -2, y = 4', 'y=4, x=−2')).toBe(true);
    expect(fails({ skill: 'simultaneous', first: [6, -9, 36], second: [2, -3, 5], method: 'elimination' })).toBe(true);
  });

  it('finds probabilities from counts and from two dice', () => {
    const empty = { kind: 'sum-equals' as const, target: 7 };
    expect(answer({ skill: 'probability', mode: 'counts', items: [{ label: 'red', count: 5 }, { label: 'blue', count: 3 }, { label: 'green', count: 2 }], event: ['red'], dice: empty })).toBe('1/2');
    expect(answer({ skill: 'probability', mode: 'dice', items: [], event: [], dice: { kind: 'sum-equals', target: 7 } })).toBe('1/6');
    expect(answer({ skill: 'probability', mode: 'dice', items: [], event: [], dice: { kind: 'product-even', target: 2 } })).toBe('3/4');
    expect(mathAnswerMatches({ skill: 'probability', mode: 'dice', items: [], event: [], dice: { kind: 'double', target: 2 } }, '1/6', '6/36')).toBe(true);
  });

  it('evaluates functions, composites and inverses', () => {
    const base = { skill: 'function-value' as const, f: [6, 0] as [number, number], fSquare: false, g: [1, 5] as [number, number], input: 3 };
    expect(answer({ ...base, ask: 'f' })).toBe('18');
    expect(answer({ ...base, ask: 'gf' })).toBe('23');
    expect(answer({ ...base, ask: 'fg' })).toBe('48');
    expect(answer({ ...base, f: [2, 3], ask: 'f-inverse', input: 11 })).toBe('4');
    expect(answer({ ...base, f: [2, -3], fSquare: true, ask: 'f', input: -2 })).toBe('5');
  });

  it('measures distances in three dimensions', () => {
    expect(answer({ skill: 'distance-3d', from: [0, 0, 0], to: [2, 3, 6], unit: 'm' })).toBe('7');
    expect(answer({ skill: 'distance-3d', from: [1, -2, 4], to: [2, 2, 12], unit: 'cm' })).toBe('9');
    expect(fails({ skill: 'distance-3d', from: [0, 0, 0], to: [1, 1, 1], unit: 'm' })).toBe(true);
  });
});
