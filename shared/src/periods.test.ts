import { describe, expect, it } from 'vitest';
import { periodTimeText } from './curriculum.ts';
import { periodsPerOutcome, suggestedSectionPlan } from './workbook.ts';

describe('workbook size from teaching time', () => {
  it('shares topic periods across outcomes and suggests more practice for longer outcomes', () => {
    expect(periodsPerOutcome({ plannedPeriods: 15, totalOutcomes: 10 })).toBe(1.5);
    expect(periodsPerOutcome({ plannedPeriods: null, totalOutcomes: 4 })).toBeNull();
    expect(suggestedSectionPlan(1.5)).toEqual({ guided: 2, short: 4, extended: 1, integration: false });
    expect(suggestedSectionPlan(3.75)).toEqual({ guided: 3, short: 6, extended: 1, integration: true });
    expect(suggestedSectionPlan(6)).toEqual({ guided: 4, short: 8, extended: 2, integration: true });
  });
});

describe('topic time from planned periods', () => {
  it('converts the syllabus period counts at 40 minutes a period', () => {
    expect(periodTimeText(15)).toBe('15 periods (10 hours)');
    expect(periodTimeText(12)).toBe('12 periods (8 hours)');
    expect(periodTimeText(10)).toBe('10 periods (6 hours 40 minutes)');
  });
});
