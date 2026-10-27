import { describe, expect, it } from 'vitest';
import { calculateMathTask, mathAnswerMatches, mathTaskAnswerText, MathTaskSchema, type MathTask } from './math-tasks.ts';
import { shortItemText } from './item-text.ts';

function answer(task: MathTask): string {
  const result = calculateMathTask(MathTaskSchema.parse(task));
  if (!result.ok) throw new Error(result.error);
  return result.answer;
}
const failure = (task: MathTask) => calculateMathTask(task).ok === false;

describe('Senior 2 calculations', () => {
  it('reads domain, range and function status from ordered pairs', () => {
    const pairs: [number, number][] = [[1, 3], [2, 5], [2, 7], [4, 3]];
    expect(answer({ skill: 'mapping', pairs, ask: 'domain' })).toBe('{1, 2, 4}');
    expect(answer({ skill: 'mapping', pairs, ask: 'range' })).toBe('{3, 5, 7}');
    expect(answer({ skill: 'mapping', pairs, ask: 'function' })).toBe('no');
    expect(answer({ skill: 'mapping', pairs: [[1, 3], [2, 3], [3, 4]], ask: 'function' })).toBe('yes');
    expect(mathAnswerMatches({ skill: 'mapping', pairs, ask: 'domain' }, '{1, 2, 4}', '{4,2,1}')).toBe(true);
  });

  it('completes a table of values and rounds exactly, keeping significant zeros', () => {
    expect(answer({ skill: 'table-of-values', gradient: -2, intercept: 3, xs: [-1, 0, 2] })).toBe('5, 3, -1');
    expect(answer({ skill: 'rounding', value: '0.034961', places: 3, mode: 'significant-figures' })).toBe('0.0350');
    expect(answer({ skill: 'rounding', value: '45678', places: 2, mode: 'significant-figures' })).toBe('46000');
    expect(answer({ skill: 'rounding', value: '15.265', places: 1, mode: 'decimal-places' })).toBe('15.3');
    expect(answer({ skill: 'rounding', value: '2.675', places: 2, mode: 'decimal-places' })).toBe('2.68');
    expect(failure({ skill: 'rounding', value: '9.996', places: 3, mode: 'significant-figures' })).toBe(true);
    expect(mathAnswerMatches({ skill: 'rounding', value: '45678', places: 2, mode: 'significant-figures' }, '46000', '46,000')).toBe(true);
  });

  it('writes numbers in and out of standard form', () => {
    const large: MathTask = { skill: 'standard-form', mantissa: '3.4', exponent: 7, direction: 'to-standard' };
    expect(answer(large)).toBe('3.4 × 10^7');
    expect(shortItemText({ id: 'q', kind: 'math-task', prompt: 'p', task: large, expectedAnswer: '' })).toContain('34,000,000');
    expect(mathAnswerMatches(large, '3.4 × 10^7', '3.4x10^7')).toBe(true);
    expect(mathAnswerMatches(large, '3.4 × 10^7', '34 × 10^6')).toBe(false);
    expect(answer({ skill: 'standard-form', mantissa: '5.2', exponent: -4, direction: 'from-standard' })).toBe('0.00052');
    expect(mathTaskAnswerText({ skill: 'standard-form', mantissa: '5.2', exponent: -4, direction: 'to-standard' }, '5.2 × 10^-4')).toBe('5.2 × 10^−4');
  });

  it('applies the laws of indices', () => {
    expect(answer({ skill: 'index-laws', letter: 'x', operation: 'multiply', first: { coefficient: 3, power: 2 }, second: { coefficient: 4, power: 5 } })).toBe('12x^7');
    expect(answer({ skill: 'index-laws', letter: 'y', operation: 'divide', first: { coefficient: 12, power: 7 }, second: { coefficient: 4, power: 2 } })).toBe('3y^5');
    expect(answer({ skill: 'index-laws', letter: 'm', operation: 'power', first: { coefficient: 2, power: 3 }, second: { coefficient: 1, power: 4 } })).toBe('16m^12');
    expect(answer({ skill: 'index-laws', letter: 'x', operation: 'divide', first: { coefficient: 6, power: 4 }, second: { coefficient: 6, power: 3 } })).toBe('x');
    expect(mathAnswerMatches({ skill: 'index-laws', letter: 'x', operation: 'multiply', first: { coefficient: 1, power: 2 }, second: { coefficient: 1, power: 3 } }, 'x^5', 'x⁵'.replace('⁵', '^5'))).toBe(true);
  });

  it('solves linear inequalities, reversing the sign for a negative divisor', () => {
    expect(answer({ skill: 'linear-inequality', left: [2, 7], right: [1, 10], symbol: '<' })).toBe('x < 3');
    const reversing: MathTask = { skill: 'linear-inequality', left: [-5, 3], right: [0, 8], symbol: '>' };
    expect(answer(reversing)).toBe('x < -1');
    expect(mathAnswerMatches(reversing, 'x < -1', '-1 > x')).toBe(true);
    expect(mathAnswerMatches(reversing, 'x < -1', 'x > -1')).toBe(false);
    expect(answer({ skill: 'linear-inequality', left: [3, -4], right: [1, 6], symbol: '≥' })).toBe('x ≥ 5');
  });

  it('expands, factorises and solves quadratics, including repeated roots and two squares', () => {
    expect(answer({ skill: 'quadratic', operation: 'expand', roots: [-2, -3] })).toBe('x^2 + 5x + 6');
    expect(answer({ skill: 'quadratic', operation: 'factorise', roots: [3, 7] })).toBe('(x - 3)(x - 7)');
    expect(answer({ skill: 'quadratic', operation: 'factorise', roots: [3, -3] })).toBe('(x - 3)(x + 3)');
    expect(answer({ skill: 'quadratic', operation: 'solve', roots: [2, -5] })).toBe('x = -5 or x = 2');
    expect(answer({ skill: 'quadratic', operation: 'solve', roots: [4, 4] })).toBe('x = 4');
    const factorise: MathTask = { skill: 'quadratic', operation: 'factorise', roots: [3, 7] };
    expect(mathAnswerMatches(factorise, '(x - 3)(x - 7)', '(x−7)(x−3)')).toBe(true);
    expect(mathAnswerMatches(factorise, '(x - 3)(x - 7)', '(x+3)(x+7)')).toBe(false);
    expect(mathAnswerMatches({ skill: 'quadratic', operation: 'expand', roots: [-2, -3] }, 'x^2 + 5x + 6', 'x²+5x+6')).toBe(true);
    expect(mathAnswerMatches({ skill: 'quadratic', operation: 'solve', roots: [2, -5] }, 'x = -5 or x = 2', 'x=2, x=-5')).toBe(true);
  });

  it('uses linear, area and volume scale factors for similar figures', () => {
    expect(answer({ skill: 'similar-figures', measure: 'length', small: 50, large: 210, known: 150, unit: 'cm' })).toBe('630');
    expect(answer({ skill: 'similar-figures', measure: 'area', small: 2, large: 6, known: 15, unit: 'cm' })).toBe('135');
    expect(answer({ skill: 'similar-figures', measure: 'volume', small: 18, large: 72, known: 2, unit: 'cm' })).toBe('128');
    expect(failure({ skill: 'similar-figures', measure: 'length', small: 3, large: 7, known: 1, unit: 'cm' })).toBe(true);
  });

  it('finds circle measures with π = 22/7 and π = 3.142', () => {
    expect(answer({ skill: 'circle', measure: 'circumference', given: 'radius', length: 7, pi: '22/7', unit: 'cm' })).toBe('44');
    expect(answer({ skill: 'circle', measure: 'area', given: 'diameter', length: 14, pi: '22/7', unit: 'cm' })).toBe('154');
    expect(answer({ skill: 'circle', measure: 'area', given: 'radius', length: 10, pi: '3.142', unit: 'm' })).toBe('314.2');
    expect(answer({ skill: 'circle', measure: 'circumference', given: 'diameter', length: 5, pi: '3.142', unit: 'm' })).toBe('15.71');
    expect(failure({ skill: 'circle', measure: 'area', given: 'radius', length: 5, pi: '22/7', unit: 'cm' })).toBe(true);
  });

  it('rotates points, applies Pythagoras and measures solids', () => {
    expect(answer({ skill: 'rotation', point: [2, 1], turn: '90-clockwise' })).toBe('(1, -2)');
    expect(answer({ skill: 'rotation', point: [-2, 1], turn: '90-anticlockwise' })).toBe('(-1, -2)');
    expect(answer({ skill: 'rotation', point: [-2, 4], turn: '180' })).toBe('(2, -4)');
    expect(answer({ skill: 'pythagoras', legs: [6, 8], find: 'hypotenuse', unit: 'm' })).toBe('10');
    expect(answer({ skill: 'pythagoras', legs: [5, 12], find: 'leg', unit: 'cm' })).toBe('12');
    expect(failure({ skill: 'pythagoras', legs: [2, 3], find: 'hypotenuse', unit: 'm' })).toBe(true);
    expect(answer({ skill: 'solid', solid: 'cuboid', measure: 'surface-area', length: 8, width: 5, height: 3, unit: 'm' })).toBe('158');
    expect(answer({ skill: 'solid', solid: 'cube', measure: 'volume', length: 4, width: 4, height: 4, unit: 'cm' })).toBe('64');
    expect(mathTaskAnswerText({ skill: 'solid', solid: 'cube', measure: 'volume', length: 4, width: 4, height: 4, unit: 'cm' }, '64')).toBe('64 cm³');
  });

  it('converts units exactly and refuses mixed kinds', () => {
    expect(answer({ skill: 'unit-conversion', value: '3.5', from: 'm', to: 'cm' })).toBe('350');
    expect(answer({ skill: 'unit-conversion', value: '5000', from: 'cm³', to: 'litres' })).toBe('5');
    expect(answer({ skill: 'unit-conversion', value: '2.5', from: 'm²', to: 'cm²' })).toBe('25000');
    expect(answer({ skill: 'unit-conversion', value: '750', from: 'g', to: 'kg' })).toBe('0.75');
    expect(failure({ skill: 'unit-conversion', value: '3', from: 'kg', to: 'm' })).toBe(true);
  });

  it('simplifies and combines surds', () => {
    expect(answer({ skill: 'surd', operation: 'simplify', values: [72, 1] })).toBe('6√2');
    expect(answer({ skill: 'surd', operation: 'add', values: [12, 27] })).toBe('5√3');
    expect(answer({ skill: 'surd', operation: 'subtract', values: [8, 50] })).toBe('-3√2');
    expect(answer({ skill: 'surd', operation: 'multiply', values: [6, 3] })).toBe('3√2');
    expect(answer({ skill: 'surd', operation: 'multiply', values: [8, 2] })).toBe('4');
    expect(failure({ skill: 'surd', operation: 'add', values: [12, 8] })).toBe(true);
    expect(mathAnswerMatches({ skill: 'surd', operation: 'add', values: [12, 27] }, '5√3', '5 sqrt(3)')).toBe(true);
  });

  it('counts set members and solves two-set Venn problems', () => {
    expect(answer({ skill: 'set-count', upper: 20, property: 'prime', k: 2 })).toBe('8');
    expect(answer({ skill: 'set-count', upper: 10, property: 'square', k: 2 })).toBe('3');
    expect(answer({ skill: 'set-count', upper: 24, property: 'factor', k: 2 })).toBe('8');
    // NCDC party item shape: 300 guests, 200 chicken, 130 only chicken, 6 neither.
    const party: MathTask = { skill: 'two-sets', onlyA: 130, both: 70, onlyB: 94, neither: 6, given: 'total-a-only-a-neither', ask: 'both' };
    expect(answer(party)).toBe('70');
    expect(answer({ ...party, ask: 'b' })).toBe('164');
    expect(answer({ skill: 'two-sets', onlyA: 7, both: 8, onlyB: 10, neither: 5, given: 'total-a-b-neither', ask: 'both' })).toBe('8');
    expect(failure({ ...party, ask: 'neither' })).toBe(true);
  });
});
