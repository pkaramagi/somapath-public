/**
 * Prints prepared drafts for review: every supported outcome, each difficulty, all sections.
 * Usage: node --import tsx scripts/dump-drafts.ts [variation] [objective-suffix]
 * Offline and deterministic; no model call.
 */
import { randomUUID } from 'node:crypto';
import { checkWorkbook, DIFFICULTIES, PRACTICE_DEFINITIONS, SECTION_LABELS, WorkbookSchema, displayQuestionAnswer, describeQuestion, showsPrintedTask } from '@somapath/shared';
import { buildPreparedDraft } from '../src/content/registry.ts';

const variation = Number(process.argv[2] ?? 0);
const filter = process.argv[3] ?? '';
let failures = 0;
for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS).filter((id) => id.endsWith(filter))) {
  for (const difficulty of DIFFICULTIES) {
    const context = { objectiveId, objectiveText: 'text', countryCode: 'UG' as const, curriculumId: 'c', gradeOrAgeBand: 'S1', subject: 'Mathematics', topic: 't', audience: 'teacher' as const,
      sections: { guided: 2, short: 4, extended: 1, integration: true }, difficulty, language: 'en' as const, promptVersion: 'v', variation };
    try {
      const draft = buildPreparedDraft(context);
      const workbook = WorkbookSchema.parse({ ...draft, id: randomUUID(), objectiveId, countryCode: 'UG', audience: 'teacher', difficulty, language: 'en', provider: 'mock', promptVersion: 'v', generatedAt: new Date().toISOString() });
      const errors = checkWorkbook(workbook, objectiveId).filter((issue) => issue.severity === 'error');
      if (errors.length) { failures++; console.log(`!! ${objectiveId} ${difficulty}:`, errors.map((issue) => `${issue.code} ${issue.questionId ?? issue.activityId}: ${issue.message}`)); }
      if (difficulty !== 'medium' && !filter) continue;
      console.log(`\n==== ${objectiveId} (${difficulty}) ====`);
      for (const activity of workbook.activities) {
        console.log(`\n-- ${SECTION_LABELS[activity.section]}: ${activity.title}`);
        if (activity.situation) console.log(`SITUATION: ${activity.situation}`);
        if (activity.integration) console.log(`SUPPORT: ${activity.integration.support}\nRESOURCES: ${activity.integration.resources}`);
        for (const question of activity.questions) {
          console.log(`* ${question.prompt}${question.kind !== 'open' && showsPrintedTask(activity.section) && activity.section === 'guided' ? `\n    [${describeQuestion(question)}]` : ''}\n    => ${displayQuestionAnswer(question)}`);
        }
      }
    } catch (error) {
      failures++;
      console.log(`!! ${objectiveId} ${difficulty} threw: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
console.log(`\n${failures} failing drafts`);
