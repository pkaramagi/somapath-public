/**
 * Prints a prepared draft for reading: stories, items and checked answers. Offline (mock wording).
 * Usage: node --import tsx scripts/sample-draft.ts <objective-id> [variation] [difficulty]
 */
import { buildPreparedDraft } from '../src/content/registry.ts';

const [objectiveId = 'UG-LS-MATH-2019-S2-T3-SET-E', variation = '1', difficulty = 'medium'] = process.argv.slice(2);
const draft = buildPreparedDraft({ objectiveId, objectiveText: 't', countryCode: 'UG', curriculumId: 'c', gradeOrAgeBand: 'Senior 2', subject: 'Mathematics', topic: 't', audience: 'teacher',
  sections: { guided: 2, short: 3, extended: 1, integration: true }, difficulty: difficulty as 'easy' | 'medium' | 'challenging', language: 'en', promptVersion: 'v', variation: Number(variation) });
console.log(`# ${draft.title}\n\nExample: ${draft.guide?.context}\n`);
for (const activity of draft.activities) {
  console.log(`## ${activity.title}`);
  if (activity.situation) console.log(activity.situation);
  for (const question of activity.questions) console.log(`- ${question.prompt}\n    => ${'expectedAnswer' in question ? question.expectedAnswer : '(teacher assessed)'}`);
  console.log('');
}
