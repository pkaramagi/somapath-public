import { describe, expect, it } from 'vitest';
import { calculateMathTask, mathAnswerMatches, mathTaskAnswerText, MathTaskSchema, type MathTask } from './math-tasks.ts';
import { keyNumbers, shortItemText } from './item-text.ts';
import { missingFacts } from './wording.ts';
import { taskFitsOutcome } from './practice-objectives.ts';
import { taxBandsText } from './s3b-tasks.ts';
import { tableText, taskTable } from './data-tables.ts';

function answer(task: MathTask): string {
  const result = calculateMathTask(MathTaskSchema.parse(task));
  if (!result.ok) throw new Error(result.error);
  return result.answer;
}
const fails = (task: MathTask) => calculateMathTask(MathTaskSchema.parse(task)).ok === false;
const working = (task: MathTask) => { const result = calculateMathTask(task); return result.ok ? result.explanation : result.error; };
/** Every number a short item needs must be printed in its text. */
/** The item text plus any table printed from the task data (tax bands) must state every number the answer uses. */
const keepsFacts = (task: MathTask) => { const table = taskTable(task); return missingFacts(`${shortItemText({ kind: 'math-task', id: 'q', prompt: 'p', task, expectedAnswer: answer(task) })} ${table ? tableText(table) : ''}`, keyNumbers({ kind: 'math-task', id: 'q', prompt: 'p', task, expectedAnswer: '0' })); };

describe('Senior 3 business mathematics and proportion', () => {
  it('uses multipliers for percentage change (syllabus: 0.8 for a 20% decrease, 1.05 for a 5% increase)', () => {
    const one = (percent: number, direction: 'increase' | 'decrease') => ({ skill: 'percent-change' as const, amount: 0, unit: 'shillings' as const, changes: [{ percent, direction }], ask: 'multiplier' as const });
    expect(answer(one(20, 'decrease'))).toBe('0.8');
    expect(answer(one(5, 'increase'))).toBe('1.05');
    const rise: MathTask = { skill: 'percent-change', amount: 480, unit: 'learners', changes: [{ percent: 15, direction: 'increase' }], ask: 'new-value' };
    expect(answer(rise)).toBe('552');
    expect(mathTaskAnswerText(rise, '552')).toBe('552 learners');
    expect(answer({ skill: 'percent-change', amount: 375_000, unit: 'shillings', changes: [{ percent: 25, direction: 'increase' }], ask: 'original' })).toBe('300000');
    const two: MathTask = { skill: 'percent-change', amount: 400_000, unit: 'shillings', changes: [{ percent: 20, direction: 'increase' }, { percent: 10, direction: 'decrease' }], ask: 'new-value' };
    expect(answer(two)).toBe('432000');
    expect(working(two)).toContain('1.2 × 0.9 = 1.08');
    expect(answer({ ...two, ask: 'multiplier' })).toBe('1.08');
    expect(answer({ ...two, ask: 'overall' })).toBe('8% increase');
    const fall: MathTask = { ...two, changes: [{ percent: 10, direction: 'increase' }, { percent: 10, direction: 'decrease' }], ask: 'overall' };
    expect(answer(fall)).toBe('1% decrease');
    expect(mathAnswerMatches(fall, '1% decrease', '-1%')).toBe(true);
    expect(mathAnswerMatches(fall, '1% decrease', '1% increase')).toBe(false);
    expect(answer({ ...two, changes: [{ percent: 5, direction: 'decrease' }, { percent: 5, direction: 'decrease' }], ask: 'multiplier' })).toBe('0.9025');
    // A fractional learner is rejected, not rounded.
    expect(fails({ ...rise, amount: 481 })).toBe(true);
    expect(keepsFacts(two)).toEqual([]);
  });

  it('calculates depreciation and appreciation year by year, in whole shillings', () => {
    const car: MathTask = { skill: 'depreciation', value: 8_000_000, rate: 15, years: 3, direction: 'depreciation', ask: 'value' };
    expect(answer(car)).toBe('4913000');
    expect(working(car)).toContain('After year 3: 5,780,000 × 0.85 = 4,913,000.');
    expect(answer({ ...car, ask: 'change' })).toBe('3087000');
    const land: MathTask = { skill: 'depreciation', value: 20_000_000, rate: 10, years: 2, direction: 'appreciation', ask: 'value' };
    expect(answer(land)).toBe('24200000');
    expect(answer({ ...land, ask: 'change' })).toBe('4200000');
    expect(mathTaskAnswerText(land, '24200000')).toBe('24,200,000 shillings');
    expect(fails({ ...car, value: 8_000_001 })).toBe(true);
    expect(keepsFacts(car)).toEqual([]);
  });

  it('calculates hire purchase prices, the extra cost and instalments', () => {
    const fridge: MathTask = { skill: 'hire-purchase', cashPrice: 1_500_000, depositPercent: 20, count: 12, plan: 'instalments', instalment: 120_000, interestRate: 0, ask: 'total' };
    expect(answer(fridge)).toBe('1740000');
    expect(answer({ ...fridge, ask: 'extra' })).toBe('240000');
    expect(fails({ ...fridge, ask: 'instalment' })).toBe(true);
    expect(fails({ ...fridge, instalment: 90_000 })).toBe(true);
    const credit: MathTask = { skill: 'hire-purchase', cashPrice: 6_000_000, depositPercent: 25, count: 18, plan: 'interest', instalment: 0, interestRate: 30, ask: 'instalment' };
    expect(answer(credit)).toBe('325000');
    expect(answer({ ...credit, ask: 'total' })).toBe('7350000');
    expect(answer({ ...credit, ask: 'extra' })).toBe('1350000');
    expect(fails({ ...credit, count: 7 })).toBe(true);
    expect(keepsFacts(fridge)).toEqual([]);
    expect(keepsFacts(credit)).toEqual([]);
  });

  it('calculates income tax band by band from bands stated in the question', () => {
    const bands = { limits: [200_000, 350_000, 600_000], rates: [0, 10, 20, 30] };
    expect(taxBandsText(bands.limits, bands.rates)).toBe('For this question, monthly income tax is charged in bands: the first 200,000 shillings of taxable income is taxed at 0%. The next 150,000 shillings is taxed at 10%. The next 250,000 shillings is taxed at 20%. Taxable income above 600,000 shillings is taxed at 30%.');
    const pay: MathTask = { skill: 'income-tax', income: 900_000, allowances: 100_000, ...bands, ask: 'tax' };
    // 150,000 × 10% + 250,000 × 20% + 200,000 × 30% = 15,000 + 50,000 + 60,000.
    expect(answer(pay)).toBe('125000');
    expect(answer({ ...pay, ask: 'taxable' })).toBe('800000');
    expect(answer({ ...pay, ask: 'net' })).toBe('775000');
    expect(working(pay)).toContain('Remaining 200,000 at 30%');
    expect(answer({ ...pay, income: 300_000, allowances: 0 })).toBe('10000');
    expect(fails({ ...pay, income: 150_000, allowances: 0 })).toBe(true);
    expect(fails({ ...pay, rates: [0, 10, 20] })).toBe(true);
    expect(fails({ ...pay, income: 900_005 })).toBe(true);
    expect(keepsFacts(pay)).toEqual([]);
  });

  it('applies direct and inverse proportion (syllabus: rectangles of area 36)', () => {
    const recipe: MathTask = { skill: 'proportion', relation: 'direct', x1: 40, y1: 3, x2: 120, xUnit: 'learners', yUnit: 'kilograms' };
    expect(answer(recipe)).toBe('9');
    expect(mathTaskAnswerText(recipe, '9')).toBe('9 kilograms');
    expect(answer({ ...recipe, x2: 60 })).toBe('4.5');
    const rectangle: MathTask = { skill: 'proportion', relation: 'inverse', x1: 4, y1: 9, x2: 12, xUnit: 'metres', yUnit: 'metres' };
    expect(answer(rectangle)).toBe('3');
    const builders: MathTask = { skill: 'proportion', relation: 'inverse', x1: 6, y1: 20, x2: 8, xUnit: 'builders', yUnit: 'days' };
    expect(answer(builders)).toBe('15');
    expect(working(builders)).toContain('x × y = 6 × 20 = 120.');
    // 120 builder-days for 7 days needs 17.1 builders: rejected, because people come in whole numbers.
    expect(fails({ skill: 'proportion', relation: 'inverse', x1: 20, y1: 6, x2: 7, xUnit: 'days', yUnit: 'builders' })).toBe(true);
    expect(mathAnswerMatches(builders, '15', '15 days')).toBe(true);
    expect(keepsFacts(recipe)).toEqual([]);
  });

  it('routes each skill only to its own outcome', () => {
    const tax: MathTask = { skill: 'income-tax', income: 900_000, allowances: 0, limits: [200_000], rates: [0, 10], ask: 'tax' };
    expect(taskFitsOutcome('UG-LS-MATH-2019-S3-T2-BUS3-G', tax)).toBe(true);
    expect(taskFitsOutcome('UG-LS-MATH-2019-S3-T2-BUS3-E', tax)).toBe(false);
    expect(taskFitsOutcome('UG-LS-MATH-2019-S3-T2-RATIO-B', { skill: 'proportion', relation: 'direct', x1: 2, y1: 3, x2: 4, xUnit: 'cups', yUnit: 'cups' })).toBe(true);
  });
});
