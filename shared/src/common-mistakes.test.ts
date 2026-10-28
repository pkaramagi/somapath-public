import { describe, expect, it } from 'vitest';
import { commonMistakes, checkedMistakeNote, MISTAKE_NOTES } from './common-mistakes.ts';
import type { MathTask } from './math-tasks.ts';

describe('computed common mistakes', () => {
  it.each([
    [{ skill: 'percentage-amount', amount: 80, percent: 25, unit: 'number' }, [['percent-no-hundred', '2000'], ['percent-divided', '3.2']]],
    [{ skill: 'sequence-term', first: 3, step: 4, position: 5, unit: 'number' }, [['sequence-extra-step', '23'], ['sequence-no-first', '16']]],
    [{ skill: 'missing-angle', first: 40, second: 60 }, [['angle-full-turn', '260'], ['angle-added', '100']]],
    [{ skill: 'algebra', coefficient: 3, constant: 4, value: 5, operation: 'evaluate', unit: 'number' }, [['algebra-added', '12'], ['algebra-constant', '15']]],
    [{ skill: 'algebra', coefficient: 2, constant: 4, value: 5, operation: 'solve', unit: 'number' }, [['algebra-no-subtract', '7'], ['algebra-wrong-sign', '9']]],
    [{ skill: 'common-factor', values: [12, 18], operation: 'hcf', unit: 'number' }, [['factor-swapped', '36'], ['factor-product', '216']]],
    [{ skill: 'common-factor', values: [12, 18], operation: 'lcm', unit: 'number' }, [['factor-swapped', '6'], ['factor-product', '216']]],
  ] satisfies [MathTask, string[][]][])('computes exact patterns from %j', (task, expected) => {
    expect(commonMistakes(task).map((p) => [p.code, p.wrongAnswer])).toEqual(expected);
  });
  it('drops a diagnostic equal to the correct answer and non-finite results', () => {
    expect(commonMistakes({ skill: 'sequence-term', first: 0, step: 4, position: 5, unit: 'number' }).map((p) => p.code)).not.toContain('sequence-no-first');
    expect(commonMistakes({ skill: 'percentage-amount', amount: 80, percent: 0, unit: 'number' })).toEqual([]);
    expect(commonMistakes({ skill: 'missing-angle', first: 90, second: 90 })).toEqual([]);
  });
  it('does not claim support for other skills', () => {
    expect(commonMistakes({ skill: 'bearing', direction: 'N' })).toEqual([]);
  });
});

describe('checked explanations', () => {
  const pattern = { code: 'percent-no-hundred' as const, wrongAnswer: '2000' };
  it.each([
    'The learner multiplied without dividing.', '2000 instead of 20.', '2000 ' + 'x'.repeat(200),
    '2000: color the center.', '2000: https://example.com', '2000: www.example.org',
    '12000 is the result.', '2000: visit example.com', '2000: ftp://example.co.ug',
    '2000: see example.co.ug', '2000 instead of +20.', '2000 instead of 20.0.',
  ])('uses the fixed sentence for %s', (note) => {
    expect(checkedMistakeNote(pattern, '20', note)).toEqual({ ...pattern, note: MISTAKE_NOTES[pattern.code], origin: 'prepared' });
  });
  it('rejects a comma-formatted correct answer', () => {
    expect(checkedMistakeNote(pattern, '8000', '2000 instead of 8,000.').origin).toBe('prepared');
  });
  it('accepts a short British English note with the exact wrong answer', () => {
    const note = '2000 suggests multiplying without dividing by one hundred; ask what percent means.';
    expect(checkedMistakeNote(pattern, '20', note)).toEqual({ ...pattern, note, origin: 'muse' });
  });
});
