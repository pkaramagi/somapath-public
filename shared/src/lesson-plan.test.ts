import { describe, expect, it } from 'vitest';
import { checkLessonPlan, preparedLessonPlan, LESSON_STAGES } from './lesson-plan.ts';
import { makeWorkbook } from './lesson-plan-fixture.test-data.ts';
const workbook = makeWorkbook();
describe('lesson plan checks', () => {
  it('builds the ordered 40-minute plan from workbook references', () => {
    const plan = preparedLessonPlan(workbook);
    expect(plan.stages.map((s) => s.stage)).toEqual(LESSON_STAGES.map((s) => s.stage));
    expect(LESSON_STAGES.reduce((sum, s) => sum + s.minutes, 0)).toBe(40);
    expect(plan.stages[2].text).toContain('Section A, question 2');
  });
  it.each([
    ['invented reference', 'Ask learners to try Section Z, question 99.'],
    ['answer leak', 'Ask learners to check the answer 97.'],
    ['new number', 'Ask learners to draw 999 circles.'],
    ['URL', 'Ask learners to open https://example.com.'],
    ['personal name', 'Ask Barack Obama to explain the idea.'],
    ['story place', 'Talk about the coffee cooperative in Nebbi.'],
    ['learner data', 'Ask for the learner name and phone number.'],
    ['American English', 'Ask learners to analyze the color.'],
  ])('rejects %s', (_, text) => {
    const plan = preparedLessonPlan(workbook); plan.stages[0].text = text;
    expect(checkLessonPlan(plan, workbook).some((issue) => issue.field === 'stages.0')).toBe(true);
  });
  it('accepts ordinary capitalised words that are not story names', () => {
    const plan = preparedLessonPlan(workbook); plan.stages[0].text = 'Start with a quick Recap. Then Discuss the worked example in pairs, using British English.';
    expect(checkLessonPlan(plan, workbook).filter((issue) => issue.field === 'stages.0')).toEqual([]);
  });
  it('rejects wrong stage order', () => {
    const plan = preparedLessonPlan(workbook);
    expect(checkLessonPlan({ ...plan, stages: [...plan.stages].reverse() }, workbook).length).toBeGreaterThan(0);
  });
  it('rejects too many materials and unknown fields', () => {
    const plan = preparedLessonPlan(workbook);
    expect(checkLessonPlan({ ...plan, materials: Array(6).fill('Paper and pencils') }, workbook).length).toBeGreaterThan(0);
    expect(checkLessonPlan({ ...plan, minutes: 50 }, workbook).length).toBeGreaterThan(0);
  });
  it('accepts linked question references but rejects an invented linked question', () => {
    const plan = preparedLessonPlan(workbook);
    plan.stages[2].text = 'Work together on Section A, questions 1 and 2.';
    expect(checkLessonPlan(plan, workbook).filter((issue) => issue.field === 'stages.2')).toEqual([]);
    plan.stages[2].text = 'Work together on Section A, questions 1 and 9.';
    expect(checkLessonPlan(plan, workbook).filter((issue) => issue.field === 'stages.2')).not.toEqual([]);
  });
});
