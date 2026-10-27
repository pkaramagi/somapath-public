/**
 * Lists extended items that have no decision or advice part (UNEB items usually end with one).
 * Usage: node --import tsx scripts/decision-audit.ts [variation]
 */
import { isDecisionPart, PRACTICE_DEFINITIONS } from '@somapath/shared';
import { buildPreparedDraft } from '../src/content/registry.ts';

const variation = Number(process.argv[2] ?? 7);
const missing: string[] = [];
let withDecision = 0;
for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) {
  const draft = buildPreparedDraft({ objectiveId, objectiveText: 't', countryCode: 'UG', curriculumId: 'c', gradeOrAgeBand: 'S', subject: 'Mathematics', topic: 't', audience: 'teacher',
    sections: { guided: 0, short: 0, extended: 2, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 't', variation });
  for (const activity of draft.activities) {
    if (activity.questions.some(isDecisionPart)) withDecision++;
    else missing.push(`${objectiveId.replace('UG-LS-MATH-2019-', '')} ${activity.id}: ${(activity.questions.at(-1)?.prompt ?? '').slice(0, 90)}`);
  }
}
console.log(`Extended items with a decision part: ${withDecision}; without: ${missing.length}`);
console.log(missing.join('\n'));
