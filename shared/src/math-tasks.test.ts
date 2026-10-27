import { describe, expect, it } from 'vitest';
import { calculateMathTask, mathAnswerMatches, mathTaskAnswerText, numberWords, type MathTask } from './math-tasks.ts';
import { mathTaskDiagram } from './math-diagrams.ts';
import { taskFitsOutcome } from './practice-objectives.ts';

function answer(task: MathTask) { const result = calculateMathTask(task); if (!result.ok) throw new Error(result.error); return result.answer; }
function working(task: MathTask) { const result = calculateMathTask(task); if (!result.ok) throw new Error(result.error); return result.explanation; }
describe('Senior 1 mathematics families', () => {
  it('shows equivalent fractions, numerator arithmetic and simplification before the answer', () => {
    const explanation = working({ skill: 'rational-calculation', left: { numerator: 1, denominator: 2 }, right: { numerator: 1, denominator: 4 }, operation: 'addition', format: 'fraction', unit: 'litres' });
    expect(explanation).toContain('lowest common denominator of 2 and 4 is 4');
    expect(explanation).toContain('1/2 = (1 × 2)/(2 × 2) = 2/4');
    expect(explanation).toContain('2/4 + 1/4 = (2 + 1)/4 = 3/4');
    expect(explanation).toContain('3/4 litres');
    const same = working({ skill: 'rational-calculation', left: { numerator: 1, denominator: 5 }, right: { numerator: 3, denominator: 5 }, operation: 'addition', format: 'fraction', unit: 'number' });
    expect(same).toContain('The denominators are the same');
    expect(same).not.toContain('× 5');
    const halves = working({ skill: 'rational-calculation', left: { numerator: 1, denominator: 2 }, right: { numerator: 1, denominator: 6 }, operation: 'addition', format: 'fraction', unit: 'number' });
    expect(halves).toContain('Divide the top and bottom by 2');
  });
  it('works with decimals as decimals: aligned points, counted places and a whole-number divisor', () => {
    const subtraction = working({ skill: 'rational-calculation', left: { numerator: 41, denominator: 4 }, right: { numerator: 2, denominator: 1 }, operation: 'subtraction', format: 'decimal', unit: 'litres' });
    expect(subtraction).toContain('write 2 as 2.00');
    expect(subtraction).toContain('10.25 − 2.00 = 8.25');
    expect(subtraction).not.toMatch(/\d\/\d/);
    const product = working({ skill: 'rational-calculation', left: { numerator: 7, denominator: 4 }, right: { numerator: 6, denominator: 1 }, operation: 'multiplication', format: 'decimal', unit: 'kilograms' });
    expect(product).toContain('175 × 6 = 1050');
    expect(product).toContain('1.75 × 6 = 10.50 = 10.5');
    const division = working({ skill: 'rational-calculation', left: { numerator: 3, denominator: 4 }, right: { numerator: 1, denominator: 4 }, operation: 'division', format: 'decimal', unit: 'bottles' });
    expect(division).toContain('0.75 ÷ 0.25 = 75 ÷ 25');
    expect(division).toContain('3 bottles');
    expect(division).not.toMatch(/\d\/\d/);
  });
  it('shows both sides of equations and verifies the value found', () => {
    const explanation = working({ skill: 'algebra', coefficient: 3, constant: -2, value: 4, operation: 'solve', unit: 'books' });
    expect(explanation).toContain('3x + (-2) − (-2) = 10 − (-2)');
    expect(explanation).toContain('3x ÷ 3 = 12 ÷ 3');
    expect(explanation).toContain('3 × 4 + (-2) = 10');
    const line = working({ skill: 'line-equation', first: [-2, -3], second: [2, 5] });
    expect(line).toContain('-3 = -4 + c');
    expect(line).toContain('c = -3 − (-4) = 1');
    expect(line).toContain('2 × (2) + (1) = 5');
  });
  it('retains total costs, percentage method and midnight calculations', () => {
    const explanation = working({ skill: 'business', operation: 'profit-percent', cost: 20000, expenses: 2000, sellingPrice: 33000, rate: 10, years: 2 });
    expect(explanation).toContain('20000 + 2000');
    expect(explanation).toContain('33000 − 22000');
    expect(explanation).toContain('11000 ÷ 22000 × 100');
    expect(explanation).toContain('50% profit');
    const time = working({ skill: 'elapsed-time', startMinutes: 1390, endMinutes: 40, nextDay: true });
    expect(time).toContain('23 × 60 + 10 = 1390');
    expect(time).toContain('1440 − 1390 = 50');
    expect(time).toContain('50 + 40 = 90 minutes');
  });
  it('shows the simplification factor when changing a percentage to a fraction', () => {
    const explanation = working({ skill: 'fraction-percent', fraction: { numerator: 1, denominator: 8 }, direction: 'percent-to-fraction' });
    expect(explanation).toContain('12.5/100');
    expect(explanation).toContain('125/1000');
    expect(explanation).toContain('(125 ÷ 125)/(1000 ÷ 125) = 1/8');
  });
  it('reads large numbers with their units and distinguishes number sets', () => {
    expect(numberWords(1_000_000_000_000)).toBe('one trillion');
    expect(numberWords(2_003_045)).toBe('two million three thousand and forty five');
    expect(answer({ skill: 'number-words', value: 2_000_000, direction: 'to-words', unit: 'shillings' })).toBe('two million shillings');
    expect(answer({ skill: 'number-property', value: 0, property: 'whole' })).toBe('yes');
    expect(answer({ skill: 'number-property', value: 0, property: 'natural' })).toBe('no');
    expect(answer({ skill: 'number-property', value: 1, property: 'prime' })).toBe('no');
    expect(answer({ skill: 'number-property', value: 1, property: 'composite' })).toBe('no');
    expect(answer({ skill: 'number-property', value: 17, property: 'prime' })).toBe('yes');
  });
  it('finds prime factors, common factors, multiples and divisibility', () => {
    expect(answer({ skill: 'prime-factors', value: 84 })).toBe('2 × 2 × 3 × 7');
    expect(answer({ skill: 'common-factor', values: [12, 18], operation: 'hcf', unit: 'loads' })).toBe('6');
    expect(answer({ skill: 'common-factor', values: [12, 18], operation: 'lcm', unit: 'minutes' })).toBe('36');
    expect(answer({ skill: 'divisibility', value: 123, divisor: 3 })).toBe('yes');
    expect(answer({ skill: 'divisibility', value: 123, divisor: 4 })).toBe('no');
  });
  it('calculates exact fractions and decimals without rounding repeating answers', () => {
    const task: MathTask = { skill: 'rational-calculation', left: { numerator: 1, denominator: 2 }, right: { numerator: 1, denominator: 4 }, operation: 'addition', format: 'fraction', unit: 'litres' };
    expect(answer(task)).toBe('3/4');
    expect(answer({ ...task, format: 'decimal' })).toBe('0.75');
    expect(answer({ ...task, operation: 'division' })).toBe('2');
    expect(calculateMathTask({ ...task, right: { numerator: 0, denominator: 1 }, operation: 'division' }).ok).toBe(false);
    expect(calculateMathTask({ ...task, right: { numerator: 1, denominator: 3 }, format: 'decimal' }).ok).toBe(false);
    expect(answer({ skill: 'fraction-percent', fraction: { numerator: 3, denominator: 4 }, direction: 'fraction-to-percent' })).toBe('75');
    expect(answer({ skill: 'fraction-percent', fraction: { numerator: 3, denominator: 4 }, direction: 'percent-to-fraction' })).toBe('3/4');
    expect(answer({ skill: 'fraction-percent', fraction: { numerator: 3, denominator: 4 }, direction: 'percent-to-decimal' })).toBe('0.75');
    expect(answer({ skill: 'percentage-amount', amount: 40, percent: 25, unit: 'litres' })).toBe('10');
  });
  it('keeps plotting answers out of student grids and applies reflections correctly', () => {
    const task: MathTask = { skill: 'coordinate-point', point: [3, -2], operation: 'plot' };
    expect(mathTaskDiagram(task)?.circles).toHaveLength(0);
    expect(mathTaskDiagram(task, true)?.circles).toHaveLength(1);
    expect(answer({ ...task, operation: 'reflect-x' })).toBe('(3, 2)');
    expect(answer({ ...task, operation: 'reflect-y' })).toBe('(-3, -2)');
    expect(answer({ ...task, operation: 'reflect-diagonal' })).toBe('(-2, 3)');
    expect(answer({ skill: 'bearing', direction: 'NE' })).toBe('045');
    expect(answer({ skill: 'missing-angle', first: 50, second: 60 })).toBe('70');
    expect(calculateMathTask({ skill: 'missing-angle', first: 100, second: 100 }).ok).toBe(false);
  });
  it('solves sequences, line equations, substitution and equations', () => {
    expect(answer({ skill: 'sequence-term', first: 3, step: 4, position: 8, unit: 'bags' })).toBe('31');
    expect(answer({ skill: 'line-equation', first: [0, 1], second: [2, 5] })).toBe('y = 2x + 1');
    expect(calculateMathTask({ skill: 'line-equation', first: [1, 1], second: [1, 3] }).ok).toBe(false);
    expect(answer({ skill: 'algebra', coefficient: 3, constant: 2, value: 4, operation: 'evaluate', unit: 'books' })).toBe('14');
    expect(answer({ skill: 'algebra', coefficient: 3, constant: 2, value: 4, operation: 'solve', unit: 'books' })).toBe('4');
  });
  it('includes all business expenses and handles journeys across midnight', () => {
    const task: MathTask = { skill: 'business', operation: 'profit', cost: 20_000, expenses: 2000, sellingPrice: 30_000, rate: 10, years: 2 };
    expect(answer(task)).toBe('8000');
    expect(answer({ ...task, operation: 'simple-interest' })).toBe('4000');
    expect(answer({ ...task, operation: 'profit-percent', expenses: 0 })).toBe('50% profit');
    expect(calculateMathTask({ ...task, operation: 'loss' }).ok).toBe(false);
    expect(answer({ skill: 'elapsed-time', startMinutes: 23 * 60 + 10, endMinutes: 40, nextDay: true })).toBe('90');
    expect(calculateMathTask({ skill: 'elapsed-time', startMinutes: 23 * 60, endMinutes: 40, nextDay: false }).ok).toBe(false);
  });
  it('matches equivalent notation, retains units and rejects tasks outside their source outcome', () => {
    expect(mathAnswerMatches({ skill: 'prime-factors', value: 12 }, '3 x 2 x 2', '2 × 2 × 3')).toBe(true);
    expect(mathAnswerMatches({ skill: 'prime-factors', value: 6 }, '2 × × 3', '2 × 3')).toBe(false);
    expect(mathTaskAnswerText({ skill: 'percentage-amount', amount: 40, percent: 25, unit: 'litres' }, '10')).toBe('10 litres');
    expect(taskFitsOutcome('UG-LS-MATH-2019-S1-T1-INT-B', { skill: 'number-property', value: 7, property: 'prime' })).toBe(false);
    expect(taskFitsOutcome('UG-LS-MATH-2019-S1-T3-ALG-D', { skill: 'algebra', coefficient: 2, constant: 1, value: 5, operation: 'solve', unit: 'books' })).toBe(false);
  });
});
