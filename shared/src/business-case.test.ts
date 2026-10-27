import { describe, expect, it } from 'vitest';
import { BusinessCaseValuesSchema, businessCaseMarks, businessCaseStory, calculateBusinessCase, BLENDED_BUSINESS_OBJECTIVE } from './business-case.ts';
import { taskFitsOutcome } from './practice-objectives.ts';
import { copyQuestionContent } from './math-notation.ts';

const values = { bags: 20, buyingPrice: 40000, transport: 100000, plannedPrice: 54000, offer: 1000000, minimumPercent: 15 };
describe('linked business assessment', () => {
  it('checks costs, profit percentage and advice with complete working', () => {
    expect(calculateBusinessCase({ skill: 'business-case', part: 'total-cost', values }).answer).toBe('900000');
    const profit = calculateBusinessCase({ skill: 'business-case', part: 'planned-profit', values });
    expect(profit.answer).toBe('20'); expect(profit.explanation).toContain('180000 ÷ 900000 × 100');
    const decision = calculateBusinessCase({ skill: 'business-case', part: 'decision', values });
    expect(decision.answer).toBe('does not meet target');
    expect(decision.explanation).toContain('135,000 shillings');
    expect(decision.explanation).toContain('1,035,000 shillings');
    expect(decision.explanation).toContain('Alternative method');
  });
  it('accepts an offer exactly at the minimum without rounding a percentage', () => {
    expect(calculateBusinessCase({ skill: 'business-case', part: 'decision', values: { ...values, offer: 1035000 } }).answer).toBe('meets target');
    expect(BusinessCaseValuesSchema.safeParse({ ...values, plannedPrice: 40000 }).success).toBe(false);
  });
  it('keeps the pilot within the verified profit-percentage outcome and copies its shared situation', () => {
    const task = { skill: 'business-case', part: 'planned-profit', values } as const;
    expect(taskFitsOutcome(BLENDED_BUSINESS_OBJECTIVE, task)).toBe(true);
    expect(taskFitsOutcome('UG-LS-MATH-2019-S1-T3-BUS-C', task)).toBe(false);
    expect(['total-cost', 'planned-profit', 'decision'].map((part) => businessCaseMarks({ ...task, part: part as typeof task.part | 'total-cost' | 'decision' })).reduce((sum, marks) => sum + marks, 0)).toBe(10);
    const context = businessCaseStory({ person: 'Akello', place: 'Arua', values });
    const question = { id: 'part-b', kind: 'math-task', task, prompt: 'Find and express the profit as a percentage.', expectedAnswer: '20' } as const;
    const plain = copyQuestionContent(question, { format: 'plain', includeWorking: false, context, label: '(b)', section: 'extended' });
    expect(plain).toContain('Akello'); expect(plain).toContain('40,000 shillings per bag');
    expect(plain).toContain('(b)'); expect(plain).not.toContain('Answer:');
    expect(copyQuestionContent(question, { format: 'plain', includeWorking: true, context, label: '(b)', section: 'extended' })).toContain('Proposed scoring (3 scores)');
  });
});
