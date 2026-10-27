import { describe, expect, it } from 'vitest';
import { calculateBaseAnswer, readBaseNumber, type NumberBaseQuestion } from './number-bases.ts';

const conversion: NumberBaseQuestion = {
  id: 'mango-count', kind: 'base-conversion', digits: '23', fromBase: 5, toBase: 10,
  prompt: 'Mama Mary has two bundles of five mangoes and three loose mangoes.', expectedAnswer: '13',
};

describe('number-base calculations', () => {
  it('adds and subtracts in columns in the given base, carrying and borrowing groups of the base', () => {
    const sum = calculateBaseAnswer({ id: 'base-sum', kind: 'base-arithmetic', base: 5, left: '34', right: '13', operation: 'addition', prompt: 'Add two stock counts.', expectedAnswer: '102' });
    expect(sum).toMatchObject({ ok: true, answer: '102' });
    if (!sum.ok) return;
    expect(sum.explanation).toContain('Right-hand column: 4 + 3 = 7. 7 is 1 group of 5 and 2 more, so write 2 and carry 1.');
    expect(sum.explanation).toContain('3 + 1 + 1 carried = 5');
    expect(sum.explanation).toContain('Check in base ten: 19 + 8 = 27');
    const difference = calculateBaseAnswer({ id: 'base-less', kind: 'base-arithmetic', base: 5, left: '102', right: '13', operation: 'subtraction', prompt: 'Subtract.', expectedAnswer: '34' });
    expect(difference).toMatchObject({ ok: true, answer: '34' });
    if (!difference.ok) return;
    expect(difference.explanation).toContain('borrow 1 from the next column. It is worth 5 here: 2 + 5 = 7, and 7 − 3 = 4');
  });
  it('shows conversion and every remainder for multiplication in a base', () => {
    const calculation = calculateBaseAnswer({ id: 'base-times', kind: 'base-arithmetic', base: 5, left: '12', right: '2', operation: 'multiplication', prompt: 'Multiply.', expectedAnswer: '24' });
    expect(calculation.ok).toBe(true);
    if (!calculation.ok) return;
    expect(calculation.explanation).toContain('1 × 5 + 2 × 1 = 7');
    expect(calculation.explanation).toContain('7 × 2 = 14');
    expect(calculation.explanation).toContain('14 ÷ 5 = 2, with 4 left over');
    expect(calculation.explanation).toContain('Answer: 24 (base 5)');
  });
  it('converts the same quantity between bases in either direction', () => {
    expect(calculateBaseAnswer(conversion)).toMatchObject({ ok: true, answer: '13' });
    expect(calculateBaseAnswer({ ...conversion, digits: '13', fromBase: 10, toBase: 5 })).toMatchObject({ ok: true, answer: '23' });
    expect(readBaseNumber('FF', 16)).toBe(255);
  });
  it.each([['25', 5], ['102', 2], ['12apples', 10], ['', 5], ['11', 1]])('rejects invalid digits or bases instead of partially parsing %s', (digits, base) => {
    expect(readBaseNumber(digits, base)).toBeNull();
  });
  it('calculates the contribution of a digit rather than the whole number', () => {
    expect(calculateBaseAnswer({ id: 'place', kind: 'base-place-value', digits: '23', base: 5, position: 1, expectedAnswer: '10', prompt: 'Find the value of the 2.' })).toMatchObject({ ok: true, answer: '10' });
  });
  it('rejects an out-of-range digit position and an overfilled abacus column', () => {
    expect(calculateBaseAnswer({ id: 'place', kind: 'base-place-value', digits: '23', base: 5, position: 2, expectedAnswer: '0', prompt: 'Invalid position' }).ok).toBe(false);
    expect(calculateBaseAnswer({ id: 'abacus', kind: 'base-abacus', columns: [2, 5], base: 5, expectedAnswer: '25', prompt: 'Invalid column' }).ok).toBe(false);
  });
  it('reads an abacus from the highest place to the ones place', () => {
    expect(calculateBaseAnswer({ id: 'abacus', kind: 'base-abacus', columns: [2, 3], base: 5, expectedAnswer: '23', prompt: 'Read the abacus.' })).toMatchObject({ ok: true, answer: '23' });
  });
  it.each([
    ['addition', '12', '11', '23'], ['subtraction', '23', '11', '12'],
    ['multiplication', '12', '2', '24'], ['division', '24', '2', '12'],
  ] as const)('checks %s in base five', (operation, left, right, answer) => {
    expect(calculateBaseAnswer({ id: 'calculation', kind: 'base-arithmetic', base: 5, left, right, operation, prompt: 'Calculate the stock.', expectedAnswer: answer })).toMatchObject({ ok: true, answer });
  });
  it('rejects zero division and answers outside the supported whole-number domain', () => {
    const question = { id: 'division', kind: 'base-arithmetic', base: 5, left: '12', right: '0', operation: 'division', prompt: 'Share the stock.', expectedAnswer: '0' } as const;
    expect(calculateBaseAnswer(question).ok).toBe(false);
    expect(calculateBaseAnswer({ ...question, right: '2' }).ok).toBe(false);
    expect(calculateBaseAnswer({ ...question, left: '1', right: '2', operation: 'subtraction' }).ok).toBe(false);
  });
});
