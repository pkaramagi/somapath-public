import { describe, expect, it } from 'vitest';
import { PRACTICE_DEFINITIONS, questionMathText, displayQuestionAnswer, explainAnswer, mathTextParts } from '@somapath/shared';
import { buildPreparedDraft } from '../../content/registry.ts';
import { preparePdfMath } from './math-svg.tsx';

describe('printable maths', () => {
  it.each(Object.entries(PRACTICE_DEFINITIONS))('typesets the complete question and working for %s without changing the source text', async (objectiveId, definition) => {
    const draft = buildPreparedDraft({ objectiveId, objectiveText: 'verified source', countryCode: 'UG', curriculumId: 'ug-lower-secondary-mathematics-2019', gradeOrAgeBand: 'Senior 1', subject: 'Mathematics', topic: definition.topicId, audience: 'teacher', sections: { guided: 2, short: 4, extended: 1, integration: true }, difficulty: 'challenging', language: 'en', promptVersion: 'test', variation: 17 });
    const questions = [...draft.activities.flatMap((activity) => activity.questions), ...(draft.guide ? [draft.guide.example] : [])];
    const texts = [...questions.flatMap((question) => [questionMathText(question), displayQuestionAnswer(question), explainAnswer(question)]), draft.guide?.explanation ?? '',
      ...draft.activities.flatMap((activity) => [...(activity.situation ? [activity.situation] : []), ...(activity.section === 'short' ? activity.questions.map((question) => question.prompt) : [])])];
    const math = await preparePdfMath(texts);
    for (const text of texts) for (const line of text.split('\n')) {
      const parts = mathTextParts(line);
      expect(parts.map((part) => part.plain).join('')).toBe(line);
      for (const part of parts) if (part.kind === 'math') {
        expect(math.get(part.latex)?.width).toBeGreaterThan(0);
        expect(math.get(part.latex)?.height).toBeGreaterThan(0);
      }
    }
  });
});
