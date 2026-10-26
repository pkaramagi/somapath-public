import { describe, expect, it } from 'vitest';
import { checkWorkbook, WorkbookSchema, BLENDED_BUSINESS_OBJECTIVE } from '@somapath/shared';
import { buildPreparedDraft } from './registry.ts';

const context = { objectiveId: BLENDED_BUSINESS_OBJECTIVE, objectiveText: 'verified text', countryCode: 'UG', curriculumId: 'ug-lower-secondary-mathematics-2019', gradeOrAgeBand: 'Senior 1', subject: 'Mathematics', topic: 'Business arithmetic', audience: 'teacher', activityCount: 2, difficulty: 'medium', language: 'en', variation: 17, promptVersion: 'test' } as const;
function workbook() { return WorkbookSchema.parse({ ...buildPreparedDraft(context), id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId: context.objectiveId, countryCode: 'UG', audience: 'teacher', difficulty: 'medium', language: 'en', provider: 'mock', promptVersion: 'test', generatedAt: '2026-10-26T10:00:00Z' }); }
describe('blended pilot preparation', () => {
  it('blends classroom practice with a coherent three-part assessment and preserves the format on regeneration', () => {
    const draft = workbook();
    expect(draft.activities.map((activity) => activity.format)).toEqual(['classroom', 'assessment']);
    expect(draft.activities[1]?.questions).toHaveLength(3);
    expect(checkWorkbook(draft, context.objectiveId).filter((issue) => issue.severity === 'error')).toEqual([]);
    expect(buildPreparedDraft({ ...context, activityCount: 1, activityFormat: 'assessment' }).activities[0]?.format).toBe('assessment');
  });
  it('rejects a broken shared case, missing parts and wrong answers without repairing them', () => {
    const draft = workbook(); const assessment = draft.activities[1]; const question = assessment?.questions[0];
    if (!assessment || question?.kind !== 'math-task' || question.task.skill !== 'business-case') throw new Error('Missing assessment fixture.');
    question.task = { ...question.task, values: { ...question.task.values, transport: question.task.values.transport + 5000 } };
    expect(checkWorkbook(draft, context.objectiveId).some((issue) => issue.code === 'QUESTION_TYPE_MISMATCH')).toBe(true);
    const invalid = workbook(); const part = invalid.activities[1]?.questions[0];
    if (!part || part.kind !== 'math-task') throw new Error('Missing part.');
    part.expectedAnswer = '999';
    expect(checkWorkbook(invalid, context.objectiveId).some((issue) => issue.code === 'MATH_ANSWER_MISMATCH')).toBe(true);
    expect(part.expectedAnswer).toBe('999');
    invalid.activities[1]?.questions.pop();
    expect(checkWorkbook(invalid, context.objectiveId).some((issue) => issue.code === 'QUESTION_TYPE_MISMATCH')).toBe(true);
  });
});
