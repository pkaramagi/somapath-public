import { describe, expect, it } from 'vitest';
import { checkWorkbook, PRACTICE_DEFINITIONS, PRACTICE_TOPIC_KEYS, WorkbookSchema } from '@somapath/shared';
import { buildPreparedDraft } from './registry.ts';
import { UGANDA_PLACES, FICTIONAL_NAMES } from './scenarios.ts';
import type { PracticeContext } from './types.ts';

describe('syllabus-led prepared practice', () => {
  it('keeps a stock story in one Ugandan location instead of adding a conflicting place', () => {
    const draft = buildPreparedDraft({ objectiveId: 'UG-LS-MATH-2019-S1-T1-NB-003', objectiveText: 'verified source text', countryCode: 'UG', curriculumId: 'ug-lower-secondary-mathematics-2019', gradeOrAgeBand: 'Senior 1', subject: 'Mathematics', topic: 'Number bases', audience: 'teacher', activityCount: 2, difficulty: 'challenging', language: 'en', promptVersion: 'test', variation: 17 });
    for (const activity of draft.activities) for (const question of activity.questions) {
      expect(UGANDA_PLACES.filter((place) => question.prompt.includes(place))).toHaveLength(1);
    }
  });
  it.each(Object.entries(PRACTICE_DEFINITIONS))('prepares %s over difficulty, variation and workbook-size boundaries without paid calls', (objectiveId, definition) => {
      for (const difficulty of ['easy', 'medium', 'challenging'] as const) for (const variation of [0, 17, 93, 100]) {
        const context: PracticeContext = { objectiveId, objectiveText: 'verified source text', countryCode: 'UG', curriculumId: 'ug-lower-secondary-mathematics-2019',
          gradeOrAgeBand: 'Senior 1', subject: 'Mathematics', topic: definition.topicId,
          audience: 'teacher', activityCount: 10, difficulty, language: 'en', promptVersion: 'test', variation };
        const draft = buildPreparedDraft(context);
        const workbook = WorkbookSchema.parse({ ...draft, id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId, countryCode: 'UG',
          audience: 'teacher', difficulty, language: 'en', provider: 'mock', promptVersion: 'test', generatedAt: '2026-10-26T10:00:00Z' });
        expect(checkWorkbook(workbook, objectiveId).filter((issue) => issue.severity === 'error'), `${objectiveId}/${difficulty}/${variation}`).toEqual([]);
        expect(draft.activities).toHaveLength(10);
      }
  });
  it('covers all mapped topics and explicitly separates partial coverage from all source outcomes', () => {
    expect(new Set(Object.values(PRACTICE_DEFINITIONS).map((definition) => definition.topicId)).size).toBe(14);
    expect(PRACTICE_TOPIC_KEYS.length).toBe(14);
    expect(Object.keys(PRACTICE_DEFINITIONS)).toHaveLength(31);
    for (const place of ['Fort Portal', 'Nebbi', 'Arua', 'Kalangala']) expect(UGANDA_PLACES).toContain(place);
    expect(new Set(FICTIONAL_NAMES).size).toBeGreaterThan(12);
  });
});
