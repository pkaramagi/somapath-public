import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ENGLISH_SPEAKING_OUTCOMES, ObjectiveSchema, REVIEWED_SPEAKING_OUTCOME_IDS, isPracticeObjective, speakingProblem } from '@somapath/shared';
import { ENGLISH_SPEAKING_BANK } from './bank.ts';
import { buildEnglishDraft } from './builder.ts';
import objectives from '../../../data/curriculum/objectives-uganda-lower-secondary-english.json' with { type: 'json' };
it('maps exactly the source-checked speaking classifications and preserves exact wording in the report', () => {
  const coverage = readFileSync(new URL('../../../../docs/curriculum/ENGLISH-COVERAGE.md', import.meta.url), 'utf8');
  const report = readFileSync(new URL('../../../../docs/curriculum/ENGLISH-SPEAKING-CARDS.md', import.meta.url), 'utf8');
  const ids = coverage.split('\n').filter((line) => line.includes('| speaking |') && line.includes('`UG-')).map((line) => line.split('|')[1]?.trim().replaceAll('`', ''));
  expect(Object.keys(ENGLISH_SPEAKING_OUTCOMES).sort()).toEqual(ids.sort());
  for (const id of Object.keys(ENGLISH_SPEAKING_OUTCOMES)) {
    const objective = ObjectiveSchema.parse(objectives.find((o) => o.id === id));
    expect(objective.verification.status).toBe('verified'); expect(objective.subject).toBe('English');
    expect(report).toContain(objective.objectiveText); expect(report).toContain(objective.source.pageOrSection);
    expect(ENGLISH_SPEAKING_OUTCOMES[id]?.className).toBe(objective.gradeOrAgeBand);
    expect(isPracticeObjective(id)).toBe(REVIEWED_SPEAKING_OUTCOME_IDS.includes(id));
  }
});
it('has a checked Muse-written set for every reviewed speaking outcome, and none for others', () => {
  expect(Object.keys(ENGLISH_SPEAKING_BANK).sort()).toEqual([...REVIEWED_SPEAKING_OUTCOME_IDS].sort());
  for (const [id, sets] of Object.entries(ENGLISH_SPEAKING_BANK)) {
    expect(sets.length).toBeGreaterThan(0);
    for (const set of sets) expect(speakingProblem(set), id).toBeNull();
    const objective = ObjectiveSchema.parse(objectives.find((o) => o.id === id));
    const draft = buildEnglishDraft({ objectiveId: id, objectiveText: objective.objectiveText, countryCode: 'UG', curriculumId: objective.curriculumId,
      gradeOrAgeBand: objective.gradeOrAgeBand, subject: 'English', topic: objective.topic, audience: 'teacher',
      sections: { guided: 0, short: 0, extended: 1, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 'test' });
    expect(draft.activities[0]?.speaking).toEqual(sets[0]);
  }
});
