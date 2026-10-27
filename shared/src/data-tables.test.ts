import { describe, expect, it } from 'vitest';
import { activityTables, displayQuestionAnswer, tableText, taskTable, type Activity, type MathTask, type Question } from './index.ts';

const tax = { skill: 'income-tax', income: 1_630_000, allowances: 180_000, limits: [220_000, 420_000, 720_000], rates: [0, 10, 20, 30], ask: 'tax' } as MathTask;
const grouped = { skill: 'grouped-measure', start: 10, width: 10, frequencies: [4, 7, 12], ask: 'mean', unit: 'kg' } as MathTask;

describe('data tables printed from task data', () => {
  it('prints tax bands as a UNEB-style table', () => {
    expect(taskTable(tax)).toEqual({ caption: 'Tax bands for this question', header: ['Taxable income (Shs)', 'Rate of tax (%)'],
      rows: [['0 – 220,000', '0'], ['220,001 – 420,000', '10'], ['420,001 – 720,000', '20'], ['Above 720,000', '30']] });
  });

  it('prints a frequency table once under an extended situation, even when several parts use it', () => {
    const part = (id: string): Question => ({ id, kind: 'math-task', prompt: 'Estimate.', task: grouped, expectedAnswer: '0' });
    const activity = { section: 'extended', questions: [part('a'), part('b')] } as Pick<Activity, 'section' | 'questions'>;
    expect(activityTables(activity)).toHaveLength(1);
    expect(tableText(activityTables(activity)[0]!)).toContain('10–19 | 4');
  });

  it('shows a bare-number answer with the unit its question names and with thousands separators', () => {
    const answer = (prompt: string, expectedAnswer: string) => displayQuestionAnswer({ id: 'q', kind: 'math-task', prompt, expectedAnswer,
      task: { skill: 'function-value', f: [2, 8], fSquare: false, g: [1, 0], input: 5, ask: 'f' } } as Question);
    expect(answer('Find f(5), the fare in thousands of shillings.', '18')).toBe('18 thousand shillings');
    expect(answer('Find the total amount of money the learners pay.', '1200000')).toBe('Shs 1,200,000');
    expect(answer('Find f(5).', '18')).toBe('18');
  });
});
