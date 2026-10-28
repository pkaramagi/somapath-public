import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { ENGLISH_SPEAKING_OUTCOMES, ObjectiveSchema, isPracticeObjective } from '@somapath/shared';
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
    expect(isPracticeObjective(id)).toBe(false);
  }
});
