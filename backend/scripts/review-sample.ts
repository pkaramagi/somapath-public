/** Writes review-request JSON for a prepared draft (for a manual live check of the wording review). Offline. */
import { writeFileSync } from 'node:fs';
import { buildPreparedDraft } from '../src/content/registry.ts';

const [objectiveId = 'UG-LS-MATH-2019-S1-T3-BUS-B', output = 'review-req.json'] = process.argv.slice(2);
const draft = buildPreparedDraft({ objectiveId, objectiveText: 't', countryCode: 'UG', curriculumId: 'c', gradeOrAgeBand: 'S', subject: 'M', topic: 't', audience: 'teacher',
  sections: { guided: 3, short: 2, extended: 1, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 'v', variation: 4 });
const passages = draft.activities.flatMap((activity) => [...(activity.situation ? [{ id: `${activity.id}::situation`, text: activity.situation }] : []), ...activity.questions.map((question) => ({ id: `${activity.id}::${question.id}`, text: question.prompt }))]);
writeFileSync(output, JSON.stringify({ passages, grade: objectiveId.includes('-S2-') ? 'Senior 2' : 'Senior 1' }));
console.log(`${passages.length} passages`);
