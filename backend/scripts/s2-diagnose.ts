/**
 * Builds every Senior 2 outcome across difficulties and variations and prints the first problem
 * for each. Offline. Usage: node --import tsx scripts/s2-diagnose.ts [objective-id-fragment]
 */
import { checkWorkbook, PRACTICE_DEFINITIONS, WorkbookSchema } from '@somapath/shared';
import { buildPreparedDraft } from '../src/content/registry.ts';

const filter = process.argv[2] ?? '-S2-';
for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS).filter((id) => id.includes(filter))) {
  let problem = '';
  outer: for (const difficulty of ['easy', 'medium', 'challenging'] as const) for (const variation of [0, 17, 58, 93, 100]) {
    try {
      const draft = buildPreparedDraft({ objectiveId, objectiveText: 't', countryCode: 'UG', curriculumId: 'c', gradeOrAgeBand: 'Senior 2', subject: 'M', topic: 't', audience: 'teacher',
        sections: { guided: 4, short: 8, extended: 2, integration: true }, difficulty, language: 'en', promptVersion: 'v', variation });
      const workbook = WorkbookSchema.parse({ ...draft, id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId, countryCode: 'UG', audience: 'teacher', difficulty, language: 'en', provider: 'mock', promptVersion: 'test', generatedAt: '2026-10-26T10:00:00Z' });
      const errors = checkWorkbook(workbook, objectiveId).filter((issue) => issue.severity === 'error');
      if (errors.length) { problem = `${difficulty}/${variation}: ${errors.map((issue) => `${issue.code} ${issue.questionId ?? ''} ${issue.message}`).join(' | ')}`; break outer; }
    } catch (error) {
      problem = `${difficulty}/${variation}: ${error instanceof Error ? error.message.slice(0, 600) : String(error)}`; break outer;
    }
  }
  console.log(`${problem ? '✗' : '✓'} ${objectiveId}${problem ? `\n   ${problem}` : ''}`);
}
