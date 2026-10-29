import { describe, expect, it } from 'vitest';
import {
  explainAnswer, mathTextParts, activityTables, checkWorkbook, hasMethodHint, questionTable, tableText, isDecisionPart, keyNumbers, missingFacts, PRACTICE_DEFINITIONS, PRACTICE_TOPIC_KEYS, plannedActivityCount, WorkbookSchema,
  type SectionPlan,
} from '@somapath/shared';
import { buildPreparedDraft, examMoney, wordingPhrases } from './registry.ts';
import { FICTIONAL_NAMES, UGANDA_PLACES, WOMEN_NAMES } from './characters.ts';
import type { PracticeContext } from './types.ts';

const FULL: SectionPlan = { guided: 2, short: 4, extended: 1, integration: true };
function context(objectiveId: string, overrides: Partial<PracticeContext> = {}): PracticeContext {
  return { objectiveId, objectiveText: 'verified source text', countryCode: 'UG', curriculumId: 'ug-lower-secondary-mathematics-2019', gradeOrAgeBand: 'Senior 1',
    subject: 'Mathematics', topic: 'topic', audience: 'teacher', sections: FULL, difficulty: 'medium', language: 'en', promptVersion: 'test', variation: 0, ...overrides };
}
function asWorkbook(objectiveId: string, draft: ReturnType<typeof buildPreparedDraft>, difficulty: PracticeContext['difficulty'] = 'medium') {
  return WorkbookSchema.parse({ ...draft, id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId, countryCode: 'UG', audience: 'teacher', difficulty,
    language: 'en', provider: 'mock', promptVersion: 'test', generatedAt: '2026-10-26T10:00:00Z' });
}

describe('NCDC-style prepared workbooks', () => {
  it.each(Object.keys(PRACTICE_DEFINITIONS))('prepares every section for %s across difficulties and variations, with no checked errors', (objectiveId) => {
    for (const difficulty of ['easy', 'medium', 'challenging'] as const) for (const variation of [0, 17, 58, 93, 100]) {
      const draft = buildPreparedDraft(context(objectiveId, { difficulty, variation, sections: { guided: 4, short: 8, extended: 2, integration: true } }));
      const workbook = asWorkbook(objectiveId, draft, difficulty);
      expect(checkWorkbook(workbook, objectiveId).filter((issue) => issue.severity === 'error'), `${objectiveId}/${difficulty}/${variation}`).toEqual([]);
      expect(workbook.activities.map((activity) => activity.id)).toEqual(['guided', 'short', 'extended-1', 'extended-2', 'integration']);
    }
  }, 60_000); // 15 full drafts per outcome; some builders redraw to keep decision margins clear

  it('typesets every prepared outcome caret as maths rather than literal text', () => {
    const failures: string[] = [];
    for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) {
      const draft = buildPreparedDraft(context(objectiveId, { variation: 4 }));
      const texts = [JSON.stringify(draft.guide ?? {}), ...(draft.guide ? [explainAnswer(draft.guide.example)] : []), ...draft.activities.flatMap((activity) => activity.questions.map(explainAnswer)), ...draft.activities.flatMap((activity) => [activity.instructions, activity.situation ?? '', ...activity.questions.map((question) => question.prompt)])];
      for (const text of texts) for (const part of mathTextParts(text)) {
        if (part.kind === 'text' && part.plain.includes('^')) failures.push(objectiveId + ': ' + part.plain);
      }
    }
    expect(failures).toEqual([]);
  });
  it('keeps assessment wording free of method hints and keeps every checked number in the text', () => {
    for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) for (const variation of [3, 41]) {
      const draft = buildPreparedDraft(context(objectiveId, { variation }));
      for (const activity of draft.activities) {
        if (activity.section === 'short') for (const question of activity.questions) {
          expect(hasMethodHint(question.prompt), `${objectiveId}: ${question.prompt}`).toBe(false);
          const table = questionTable(question);
          expect(missingFacts(`${question.prompt} ${table ? tableText(table) : ''}`, keyNumbers(question)), `${objectiveId}: ${question.prompt}`).toEqual([]);
        }
        if (activity.section === 'extended') {
          expect(hasMethodHint(activity.situation ?? ''), `${objectiveId}: ${activity.situation}`).toBe(false);
          expect(missingFacts([activity.situation ?? '', ...activityTables(activity).map(tableText)].join(' '), activity.facts ?? []), objectiveId).toEqual([]);
          for (const question of activity.questions) expect(hasMethodHint(question.prompt), `${objectiveId}: ${question.prompt}`).toBe(false);
        }
      }
    }
  });

  it('puts every number a Situation of Integration needs in the scenario or task; Support only gives hints', () => {
    for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) for (const variation of [0, 1, 7]) {
      const draft = buildPreparedDraft(context(objectiveId, { variation, sections: { guided: 0, short: 0, extended: 0, integration: true } }));
      const activity = draft.activities[0];
      const learnerText = `${activity?.situation ?? ''} ${activity?.questions[0]?.prompt ?? ''}`;
      const numbers = activity?.integration?.support.match(/\d+(?:[.,]\d+)*/g) ?? [];
      expect(numbers.filter((number) => !learnerText.includes(number)), `${objectiveId}: ${activity?.integration?.support}`).toEqual([]);
    }
  });

  it('ends every extended item with a decision or advice part, as UNEB items do', () => {
    for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) for (const variation of [3, 11]) {
      const draft = buildPreparedDraft(context(objectiveId, { variation, sections: { guided: 0, short: 0, extended: 2, integration: false } }));
      for (const activity of draft.activities) expect(activity.questions.some(isDecisionPart), `${objectiveId}/${activity.id}`).toBe(true);
    }
  });

  it('builds only the requested sections and is reproducible from its variation', () => {
    const plan: SectionPlan = { guided: 0, short: 3, extended: 0, integration: false };
    const first = buildPreparedDraft(context('UG-LS-MATH-2019-S1-T1-FPD-C', { sections: plan, variation: 12 }));
    expect(first.activities).toHaveLength(plannedActivityCount(plan));
    expect(first.activities[0]?.questions).toHaveLength(3);
    expect(buildPreparedDraft(context('UG-LS-MATH-2019-S1-T1-FPD-C', { sections: plan, variation: 12 }))).toEqual(first);
    expect(buildPreparedDraft(context('UG-LS-MATH-2019-S1-T1-FPD-C', { sections: plan, variation: 13 }))).not.toEqual(first);
  });

  it('pairs each story name with its own pronoun, so a renamed character never keeps the wrong one', () => {
    const women = new Set(WOMEN_NAMES);
    for (let variation = 0; variation < 30; variation++) {
      const draft = buildPreparedDraft(context('UG-LS-MATH-2019-S1-T3-BUS-A', { variation, sections: { guided: 4, short: 0, extended: 0, integration: false } }));
      for (const question of draft.activities[0]?.questions ?? []) {
        const name = FICTIONAL_NAMES.find((candidate) => question.prompt.startsWith(candidate));
        if (!name) continue;
        const wrong = women.has(name) ? /\b(He|his|him)\b/ : /\b(She|her)\b/;
        expect(question.prompt, question.prompt).not.toMatch(wrong);
      }
    }
  });

  it('uses only gender-neutral job titles, because story names are drawn at random', () => {
    const gendered = /\b(matron|headmistress|headmaster|chairman|chairwoman|policeman|policewoman|businessman|businesswoman|salesman|saleswoman|waitress|landlady|landlord)\b/i;
    for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) for (const variation of [5, 77]) {
      const draft = buildPreparedDraft(context(objectiveId, { variation, sections: { guided: 4, short: 4, extended: 2, integration: true } }));
      const texts = [draft.guide?.context ?? '', ...draft.activities.flatMap((activity) => [activity.situation ?? '', ...activity.questions.map((question) => question.prompt)])];
      for (const text of texts) expect(text, `${objectiveId}: ${text}`).not.toMatch(gendered);
    }
  });

  it('writes money as "Shs 12,000" in assessment sections and keeps "shillings" in guided stories', () => {
    expect(examMoney('A bag costs 35,000 shillings; the fare is 2 thousand shillings.')).toBe('A bag costs Shs 35,000; the fare is 2 thousand shillings.');
    const draft = buildPreparedDraft(context('UG-LS-MATH-2019-S1-T3-BUS-B', { variation: 4 }));
    const assessed = draft.activities.filter((activity) => activity.section === 'short' || activity.section === 'extended');
    for (const activity of assessed) for (const text of [activity.situation ?? '', ...activity.questions.map((question) => question.prompt)]) expect(text).not.toMatch(/\d shillings/);
    expect(draft.activities.find((activity) => activity.section === 'guided')?.questions.some((question) => /\d shillings/.test(question.prompt))).toBe(true);
  });

  it('lists the names and places each reworded passage must keep', () => {
    const draft = buildPreparedDraft(context('UG-LS-MATH-2019-S1-T1-INT-H', { variation: 9 }));
    const phrases = wordingPhrases(draft);
    const situation = draft.activities.find((activity) => activity.section === 'extended')?.situation ?? '';
    expect(phrases['extended-1']?.length).toBeGreaterThan(0);
    for (const phrase of phrases['extended-1'] ?? []) expect(situation).toContain(phrase);
  });

  it('never repeats a story setting within one draft: the worked example and guided stories all differ in more than names and numbers', () => {
    const template = (text: string) => [...FICTIONAL_NAMES, ...UGANDA_PLACES].reduce((result, word) => result.replaceAll(word, '_'), text)
      .replace(/\b(he|she|his|her|him)\b/gi, '_').replace(/[+\-−]?\d[\d,.]*/g, '#').replace(/\(base #\)/g, '');
    for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) for (const variation of [2, 31, 64]) {
      const draft = buildPreparedDraft(context(objectiveId, { variation, sections: { guided: 4, short: 0, extended: 0, integration: false } }));
      const stories = [draft.guide?.context ?? '', ...(draft.activities[0]?.questions.map((question) => question.prompt) ?? [])];
      const templates = stories.map(template);
      expect(new Set(templates).size, `${objectiveId}/${variation}:\n${templates.join('\n')}`).toBe(stories.length);
    }
  });

  it('gives every outcome a complete topic explanation in the textbook-specification order', () => {
    for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) {
      const guide = buildPreparedDraft(context(objectiveId)).guide;
      expect(guide?.keyWords?.length, objectiveId).toBeGreaterThanOrEqual(4);
      expect(guide?.startingPoint?.length, objectiveId).toBeGreaterThan(80);
      expect(guide?.steps?.length, objectiveId).toBeGreaterThanOrEqual(3);
      expect(guide?.mistakes?.length, objectiveId).toBeGreaterThanOrEqual(1);
      expect(guide?.summary?.length, objectiveId).toBeGreaterThanOrEqual(3);
      expect(guide?.teacherNote?.source, objectiveId).toMatch(/NCDC/);
    }
  });

  it('covers all mapped topics and keeps partial coverage explicit', () => {
    // S1: all 14 topics; S2: all 13 topics; S3: 8 of 13; S4: 3 of 5 (proof of breadth).
    expect(new Set(Object.values(PRACTICE_DEFINITIONS).map((definition) => definition.topicId)).size).toBe(14 + 13 + 11);
    expect(PRACTICE_TOPIC_KEYS.length).toBe(14 + 13 + 11);
    expect(Object.keys(PRACTICE_DEFINITIONS).filter((id) => id.includes('-S1-'))).toHaveLength(31);
    expect(Object.keys(PRACTICE_DEFINITIONS).filter((id) => id.includes('-S2-'))).toHaveLength(57);
    expect(Object.keys(PRACTICE_DEFINITIONS).filter((id) => /-S[34]-/.test(id))).toHaveLength(24);
    for (const place of ['Fort Portal', 'Nebbi', 'Arua', 'Kalangala']) expect(UGANDA_PLACES).toContain(place);
    expect(new Set(FICTIONAL_NAMES).size).toBeGreaterThan(30);
  });
});
