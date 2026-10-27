/**
 * Renders the student workbook and answer key for one outcome through the real API (mock provider, offline).
 * Usage: node --import tsx scripts/render-sample.ts <objective-id> <output-directory>
 */
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildApp } from '../src/app.ts';
import { loadConfig } from '../src/config.ts';
import { loadJsonCurriculumRepository } from '../src/adapters/curriculum/json-curriculum-repository.ts';
import { createMockModelClient } from '../src/adapters/model-client/mock-model-client.ts';
import { createPdfRenderer } from '../src/adapters/pdf/react-pdf-renderer.tsx';

const [objectiveId = 'UG-LS-MATH-2019-S1-T1-INT-H', output = '.'] = process.argv.slice(2);
const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
const app = buildApp({ curriculum, modelClient: createMockModelClient(), pdf: createPdfRenderer(), config: loadConfig({ NODE_ENV: 'test' }) });
const generated = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: {
  objectiveId, audience: 'teacher', language: 'en', difficulty: 'medium', variation: 7,
  sections: { guided: 2, short: 4, extended: 1, integration: !objectiveId.startsWith('UG-LS-ENG-') },
} });
if (generated.statusCode !== 200) throw new Error(`Generate failed: ${generated.body}`);
const { workbook } = generated.json();
for (const kind of ['student', 'answer-key'] as const) {
  const response = await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook, kind, reviewed: true } });
  if (response.statusCode !== 200) throw new Error(`Export ${kind} failed: ${response.body}`);
  await writeFile(join(output, `${objectiveId}-${kind}.pdf`), response.rawPayload);
  console.log(`${kind}: ${response.rawPayload.length} bytes`);
}
await app.close();
