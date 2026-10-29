import { describe, expect, it, vi } from 'vitest';
import { buildPreparedDraft } from '../content/registry.ts';
import { WorkbookSchema } from '@somapath/shared';
import { attachCommonMistakes } from './common-mistakes.ts';
import { createMockModelClient } from '../adapters/model-client/mock-model-client.ts';

function fixture(provider: 'mock' | 'meta') {
  const draft = buildPreparedDraft({ objectiveId: 'UG-LS-MATH-2019-S1-T1-FPD-I', objectiveText: 'fixture', countryCode: 'UG',
    curriculumId: 'ug-lower-secondary-mathematics-2019', gradeOrAgeBand: 'Senior 1', subject: 'Mathematics', topic: 'Numbers',
    audience: 'teacher', sections: { guided: 0, short: 2, extended: 0, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 'test', variation: 4 });
  return WorkbookSchema.parse({ ...draft, id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId: 'fixture', countryCode: 'UG',
    audience: 'teacher', difficulty: 'medium', language: 'en', provider, promptVersion: 'test', generatedAt: '2026-10-28T10:00:00Z' });
}

describe('mistake explanations', () => {
  it('uses prepared explanations in demo mode without calling Muse', async () => {
    const explainMistakes = vi.fn();
    const workbook = await attachCommonMistakes(fixture('mock'), { ...createMockModelClient(), explainMistakes });
    expect(explainMistakes).not.toHaveBeenCalled();
    expect(workbook.activities[0]?.questions[0]).toHaveProperty('mistakes.0.origin', 'prepared');
  });
  it('batches explanations and falls back per note', async () => {
    const explainMistakes = vi.fn(async (patterns: import("../adapters/model-client/mistake-notes.ts").MistakeNoteInput[], options?: import("../adapters/model-client/model-client.ts").ModelRequestOptions) => { options?.onModel?.("meta-models/muse-spark-open-1026"); return ({ notes: patterns.map((p: { id: string; wrongAnswer: string }, i: number) =>
      ({ id: p.id, note: i ? 'Missing wrong answer.' : p.wrongAnswer + ' suggests a slip; ask the learner to check the operation.' })) }); });
    const workbook = await attachCommonMistakes(fixture('meta'), { ...createMockModelClient(), explainMistakes });
    expect(explainMistakes).toHaveBeenCalledTimes(1);
    expect(workbook.activities[0]?.notesModel).toBe('meta-models/muse-spark-open-1026');
    expect(workbook.activities[0]?.questions[0]).toHaveProperty('mistakes.0.origin', 'muse');
    expect(workbook.activities[0]?.questions[0]).toHaveProperty('mistakes.1.origin', 'prepared');
  });
  it('retains the checked draft on total provider failure', async () => {
    const before = fixture('meta');
    const after = await attachCommonMistakes(before, { ...createMockModelClient(), explainMistakes: async () => { throw new Error('offline'); } });
    expect(after.activities[0]?.questions[0]).toHaveProperty('mistakes.0.origin', 'prepared');
    expect(after.activities[0]?.questions[0]?.prompt).toBe(before.activities[0]?.questions[0]?.prompt);
  });
});
