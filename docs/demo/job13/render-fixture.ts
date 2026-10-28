import { writeFile } from 'node:fs/promises';
import { speakingWorkbookFixture } from '../../../backend/src/content/english/speaking-fixture.test-data.ts';
import { createPdfRenderer } from '../../../backend/src/adapters/pdf/react-pdf-renderer.tsx';
import { loadJsonCurriculumRepository } from '../../../backend/src/adapters/curriculum/json-curriculum-repository.ts';
import { fileURLToPath } from 'node:url';
const workbook = speakingWorkbookFixture();
const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../../../backend/data/curriculum/', import.meta.url)));
const objective = await curriculum.findObjective(workbook.objectiveId);
if (!objective) throw new Error('Missing fixture objective.');
for (const kind of ['student', 'answer-key'] as const) {
  const bytes = await createPdfRenderer().render({ workbook, objective, kind, reviewed: true });
  await writeFile(new URL(`./test-speaking-${kind}.pdf`, import.meta.url), bytes);

}
await writeFile(new URL('./test-workbook.json', import.meta.url), JSON.stringify(workbook, null, 2));
