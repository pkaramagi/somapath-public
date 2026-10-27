import { describe, expect, it } from 'vitest';
import { calculateMathTask, mathAnswerMatches, mathTaskAnswerText, MathTaskSchema, type MathTask } from './math-tasks.ts';
import { shortItemText } from './item-text.ts';
import { mathTaskDiagram } from './math-diagrams.ts';
import { missingFacts } from './wording.ts';
import { keyNumbers } from './item-text.ts';

function answer(task: MathTask): string {
  const result = calculateMathTask(MathTaskSchema.parse(task));
  if (!result.ok) throw new Error(result.error);
  return result.answer;
}
const fails = (task: MathTask) => calculateMathTask(task).ok === false;
const working = (task: MathTask) => { const result = calculateMathTask(task); return result.ok ? result.explanation : result.error; };

const RAW = [12, 15, 23, 27, 28, 31, 35, 36, 38, 41, 44, 47, 19, 22, 33, 39, 40, 25, 29, 30];
const grouped = (ask: Extract<MathTask, { skill: 'grouped-frequency' }>['ask'], classIndex = 0): MathTask => ({ skill: 'grouped-frequency', raw: RAW, frequencies: [], start: 10, width: 10, classes: 4, ask, classIndex, unit: 'kg' });
const measure = (ask: Extract<MathTask, { skill: 'grouped-measure' }>['ask']): MathTask => ({ skill: 'grouped-measure', start: 10, width: 10, frequencies: [4, 6, 10, 5], ask, unit: 'marks' });
const venn2 = (event: Extract<MathTask, { skill: 'venn-probability' }>['event'], hide: 'outside' | 'centre' = 'centre'): MathTask => ({ skill: 'venn-probability', labels: ['football', 'netball'], regions: [9, 17, 13, 11],
  people: ['learners', 'learner'], verb: ['play', 'plays'], category: 'games', hide, event });

describe('Senior 3 and Senior 4 data, triangles, Venn diagrams and linear programming', () => {
  it('groups raw data into a frequency table and uses it', () => {
    expect(answer(grouped('table'))).toBe('3, 6, 7, 4');
    expect(mathTaskAnswerText(grouped('table'), '3, 6, 7, 4')).toBe('10–19: 3; 20–29: 6; 30–39: 7; 40–49: 4');
    expect(mathAnswerMatches(grouped('table'), '3, 6, 7, 4', '10–19: 3, 20–29: 6, 30–39: 7, 40–49: 4')).toBe(true);
    expect(mathAnswerMatches(grouped('table'), '3, 6, 7, 4', '3, 7, 6, 4')).toBe(false);
    expect(answer(grouped('class', 2))).toBe('7');
    expect(answer(grouped('at-most', 1))).toBe('9');
    expect(answer(grouped('at-least', 2))).toBe('11');
    expect(answer(grouped('modal-class'))).toBe('30-39');
    expect(mathAnswerMatches(grouped('modal-class'), '30-39', '30 – 39 kg')).toBe(true);
    expect(fails({ ...grouped('table'), raw: [...RAW, 50] } as MathTask)).toBe(true);
    expect(fails({ ...grouped('class', 1), raw: [], frequencies: [3, 6, 7, 4] } as MathTask)).toBe(true);
    const item = shortItemText({ id: 's', kind: 'math-task', prompt: 'p', task: grouped('table'), expectedAnswer: '3, 6, 7, 4' });
    expect(item).toMatch(/^The following are 20 values in kg: 12, 15, .* Using class intervals 10–19, 20–29, 30–39, …, construct a frequency distribution table\.$/);
    expect(missingFacts(item, keyNumbers({ id: 's', kind: 'math-task', prompt: item, task: grouped('table'), expectedAnswer: '' }))).toEqual([]);
  });

  it('estimates the mean, median, mode and interquartile range of grouped data', () => {
    // Mid-points 14.5, 24.5, 34.5, 44.5: Σfx = 772.5 and Σf = 25.
    expect(answer(measure('mean'))).toBe('30.9');
    expect(working(measure('mean'))).toContain('772.5 ÷ 25');
    // Median position 12.5 in 30–39: 29.5 + (12.5 − 10) ÷ 10 × 10 = 32.0.
    expect(answer(measure('median'))).toBe('32.0');
    // Mode: 29.5 + 4 ÷ (4 + 5) × 10 = 33.94.
    expect(answer(measure('mode'))).toBe('33.9');
    // Q1 = 19.5 + 2.25 ÷ 6 × 10 = 23.25; Q3 = 29.5 + 8.75 = 38.25.
    expect(answer(measure('iqr'))).toBe('15.0');
    expect(mathTaskAnswerText(measure('mean'), '30.9')).toBe('30.9 marks');
    expect(mathAnswerMatches(measure('mean'), '30.9', '30.90')).toBe(true);
    expect(mathAnswerMatches(measure('mean'), '30.9', '31.0')).toBe(false);
    expect(fails({ ...measure('mode'), frequencies: [4, 10, 10, 5] } as MathTask)).toBe(true);
  });

  it('applies the sine and cosine rules, and refuses the ambiguous case', () => {
    const base = { skill: 'triangle-rule' as const, vertices: ['A', 'B', 'C'] as [string, string, string], unit: 'm' as const };
    // 5, 8 and an included 60° give 7 exactly.
    expect(answer({ ...base, rule: 'cosine-side', sides: [0, 5, 8], angles: [60, 0, 0], find: 0 })).toBe('7.0');
    expect(answer({ ...base, rule: 'cosine-angle', sides: [7, 5, 8], angles: [0, 0, 0], find: 0 })).toBe('60.0');
    expect(answer({ ...base, rule: 'cosine-angle', sides: [7, 3, 5], angles: [0, 0, 0], find: 0 })).toBe('120.0');
    // a = 10 sin 40° ÷ sin 80° = 6.527.
    const sineSide: MathTask = { ...base, rule: 'sine-side', sides: [0, 0, 10], angles: [40, 60, 0], find: 0 };
    expect(answer(sineSide)).toBe('6.5');
    expect(working(sineSide)).toContain('Angle C = 180° − 40° − 60° = 80°');
    expect(mathTaskAnswerText(sineSide, '6.5')).toBe('6.5 m');
    // sin B = 9 sin 50° ÷ 12 = 0.5745, B = 35.07°.
    expect(answer({ ...base, rule: 'sine-angle', sides: [12, 9, 0], angles: [50, 0, 0], find: 1 })).toBe('35.1');
    expect(fails({ ...base, rule: 'sine-angle', sides: [9, 12, 0], angles: [50, 0, 0], find: 1 })).toBe(true);
    expect(fails({ ...base, rule: 'cosine-angle', sides: [2, 3, 6], angles: [0, 0, 0], find: 0 })).toBe(true);
    expect(fails({ ...base, rule: 'cosine-side', sides: [0, 5.25, 8], angles: [60, 0, 0], find: 0 })).toBe(true);
    expect(answer({ ...base, rule: 'cosine-side', sides: [0, 5.5, 8], angles: [60, 0, 0], find: 0 })).toBe('7.1');
    expect(mathAnswerMatches(sineSide, '6.5', '6.53 m')).toBe(true);
    expect(mathAnswerMatches(sineSide, '6.5', '6.7')).toBe(false);
    expect(mathTaskDiagram(sineSide)?.labels.some((label) => label.text === '?')).toBe(true);
  });

  it('finds probabilities from two- and three-set Venn diagrams', () => {
    // 28 football, 24 netball, 9 neither of 50: both = 28 + 24 − 41 = 11.
    expect(answer(venn2('all'))).toBe('11/50');
    expect(working(venn2('all'))).toContain('n(F ∩ N) = n(F) + n(N) − n(F ∪ N) = 28 + 24 − 41 = 11');
    expect(answer(venn2('exactly-one'))).toBe('3/5');
    expect(answer(venn2('none', 'outside'))).toBe('9/50');
    expect(mathAnswerMatches(venn2('exactly-one'), '3/5', '30/50')).toBe(true);
    expect(mathAnswerMatches(venn2('exactly-one'), '3/5', '0.6')).toBe(true);
    expect(fails(venn2('exactly-two'))).toBe(true);
    const three: MathTask = { skill: 'venn-probability', labels: ['maize', 'beans', 'cassava'], regions: [5, 10, 8, 4, 6, 3, 2, 2], people: ['farmers', 'farmer'], verb: ['grow', 'grows'], category: 'crops', hide: 'centre', event: 'exactly-two' };
    expect(answer(three)).toBe('9/40');
    const text = working(three);
    expect(text).toContain('so 38 + x = 40 and x = 2');
    expect(shortItemText({ id: 's', kind: 'math-task', prompt: 'p', task: three, expectedAnswer: '9/40' })).toBe('In a survey of 40 farmers, 19 grow maize (M), 16 grow beans (B), 13 grow cassava (C), 6 grow both maize and beans, 5 grow both maize and cassava, 4 grow both beans and cassava and 5 grow none of the three. One farmer is chosen at random. Find the probability that the farmer grows exactly two of the crops.');
    expect(mathTaskDiagram(three)).toBeNull();
    expect(mathTaskDiagram(three, true)?.labels.map((label) => label.text)).toContain('2');
  });

  it('forms linear inequalities and accepts equivalent forms', () => {
    const cost: MathTask = { skill: 'lp-inequality', kind: 'resource', items: ['chairs', 'tables'], single: ['chair', 'table'], a: 5000, b: 8000, c: 400_000, relation: 'at-most', resource: 'shillings', target: 'x' };
    expect(answer(cost)).toBe('5x + 8y <= 400');
    expect(mathTaskAnswerText(cost, '5x + 8y <= 400')).toBe('5x + 8y ≤ 400');
    for (const form of ['5000x + 8000y ≤ 400,000', '8y + 5x =< 400', '400 >= 5x + 8y']) expect(mathAnswerMatches(cost, '5x + 8y <= 400', form), form).toBe(true);
    for (const form of ['5x + 8y ≥ 400', '5x + 8y < 400', '8x + 5y ≤ 400']) expect(mathAnswerMatches(cost, '5x + 8y <= 400', form), form).toBe(false);
    const compare: MathTask = { ...cost, kind: 'compare', a: 2, c: 0, relation: 'at-least' };
    expect(answer(compare)).toBe('x >= 2y');
    expect(mathAnswerMatches(compare, 'x >= 2y', 'x − 2y ≥ 0')).toBe(true);
    expect(answer({ ...cost, kind: 'total', c: 30, relation: 'at-least' })).toBe('x + y >= 30');
    expect(answer({ ...cost, kind: 'single', c: 4, relation: 'more-than', target: 'y' })).toBe('y > 4');
    expect(fails({ ...cost, items: ['chairs', 'chairs'] })).toBe(true);
    expect(shortItemText({ id: 's', kind: 'math-task', prompt: 'p', task: cost, expectedAnswer: '' })).toBe('Each chair costs 5,000 shillings and each table costs 8,000 shillings. The total cost must be at most 400,000 shillings. Let x be the number of chairs and y the number of tables. Write down an inequality for this condition.');
  });

  it('finds the optimum whole-number point, and refuses unbounded or tied problems', () => {
    // Corners (0, 0), (10, 0), (5, 5), (0, 7); P = 4x + 7y is greatest at (5, 5).
    const max: MathTask = { skill: 'lp-optimum', constraints: [{ a: 1, b: 1, c: 10, relation: '<=' }, { a: 2, b: 5, c: 35, relation: '<=' }], p: 4, q: 7, goal: 'max', ask: 'point', money: false };
    expect(answer(max)).toBe('x = 5, y = 5');
    expect(working(max)).toContain('Corner (5, 5): P = 4 × 5 + 7 × 5 = 55.');
    expect(answer({ ...max, ask: 'value' } as MathTask)).toBe('55');
    expect(mathAnswerMatches(max, 'x = 5, y = 5', '(5, 5)')).toBe(true);
    // Minimum cost 2x + 3y with x + y ≥ 6 and x + 3y ≥ 12 is at (3, 3).
    const min: MathTask = { skill: 'lp-optimum', constraints: [{ a: 1, b: 1, c: 6, relation: '>=' }, { a: 1, b: 3, c: 12, relation: '>=' }], p: 2000, q: 3000, goal: 'min', ask: 'value', money: true };
    expect(answer(min)).toBe('15000');
    expect(mathTaskAnswerText(min, '15000')).toBe('15,000 shillings');
    expect(fails({ ...max, constraints: [{ a: 1, b: -1, c: 0, relation: '>=' }] } as MathTask)).toBe(true);
    expect(fails({ ...max, p: 1, q: 1 } as MathTask)).toBe(true);
    expect(mathTaskDiagram(max)).toBeNull();
    expect(mathTaskDiagram(max, true)?.labels.some((label) => label.text === 'x + y = 10')).toBe(true);
  });

  it('never works out the objective at a fractional corner: whole things are tested at whole-number points', () => {
    // Corners (0, 0), (7, 0), (4, 6) and (0, 22/3): the last is not a whole-number point.
    const task: MathTask = { skill: 'lp-optimum', constraints: [{ a: 1, b: 3, c: 22, relation: '<=' }, { a: 2, b: 1, c: 14, relation: '<=' }], p: 2, q: 3, goal: 'max', ask: 'point', money: false };
    expect(answer(task)).toBe('x = 4, y = 6');
    const steps = working(task);
    expect(steps).toContain('Corner (0, 7.33) is not a whole-number point');
    expect(steps).toContain('(0, 7): P = 2 × 0 + 3 × 7 = 21');
    expect(steps).not.toMatch(/× 7\.33/);
  });
});
