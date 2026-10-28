import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { buildApp } from './app.ts';
import { loadServerConfig } from './config.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createModelClient } from './adapters/model-client/create-model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';

const config = loadServerConfig();
const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const curriculum = await loadJsonCurriculumRepository(resolve(backendDirectory, config.curriculum.dataDir));
// The configured mode is the default. The other mode is offered too: demo always, AI only when a key is set.
const other = config.model.provider === 'meta' ? createModelClient({ ...config.model, provider: 'mock' })
  : config.model.apiKey ? createModelClient({ ...config.model, provider: 'meta' }) : undefined;
const app = buildApp({
  config,
  curriculum,
  modelClient: createModelClient(config.model),
  ...(other ? { otherModelClient: other } : {}),
  pdf: createPdfRenderer(),
  zambiaEcePdf: createZambiaEcePdfRenderer(),
  ...(config.staticDir ? { staticRoot: resolve(backendDirectory, config.staticDir) } : {}),
});
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, () => {
  void app.close().then(() => process.exit(0), () => process.exit(1));
});
await app.listen({ host: config.server.host, port: config.server.port });
