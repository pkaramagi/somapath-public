/**
 * Live (paid) probe of one workbook request through the real generation service. Prints the rule behind
 * every kept passage or refused item, and saves each raw Muse reply for offline review. Never prints the key.
 * Usage: node --use-system-ca --import tsx scripts/muse-probe.ts <out-dir> '<GenerateWorkbookRequest JSON>'
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GenerateWorkbookRequestSchema } from '@somapath/shared';
import { loadServerConfig, PROMPT_VERSION } from '../src/config.ts';
import { loadJsonCurriculumRepository } from '../src/adapters/curriculum/json-curriculum-repository.ts';
import { createMetaModelClient } from '../src/adapters/model-client/meta-model-client.ts';
import { generateWorkbook } from '../src/services/generate-workbook.ts';

const [dir, json] = process.argv.slice(2);
if (!dir || !json) throw new Error("Usage: muse-probe.ts <out-dir> '<request JSON>'");
mkdirSync(dir, { recursive: true });
const request = GenerateWorkbookRequestSchema.parse({ ...JSON.parse(json), provider: 'meta' });
const config = loadServerConfig();
let call = 0;
const modelClient = createMetaModelClient(config.model, { fetch: async (input, init) => {
  const response = await globalThis.fetch(input, init);
  writeFileSync(join(dir, `reply-${++call}.json`), await response.clone().text());
  return response;
} });
const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
const result = await generateWorkbook(request, { curriculum, modelClient, promptVersion: PROMPT_VERSION,
  logger: { warn: (data) => console.log('kept:', JSON.stringify(data)) } });
writeFileSync(join(dir, 'workbook.json'), JSON.stringify(result, null, 2));
console.log(`calls: ${call}; Muse items: ${result.workbook.museItems?.join(', ') ?? 'none'}; errors: ${result.validation.issues.filter((issue) => issue.severity === 'error').length}`);
for (const activity of result.workbook.activities.filter((candidate) => candidate.section === 'extended')) {
  console.log(`\n${activity.title}\n${activity.situation ?? ''}`);
  for (const question of activity.questions) console.log(`- ${question.prompt} => ${'expectedAnswer' in question ? question.expectedAnswer : '(guide)'}`);
}
