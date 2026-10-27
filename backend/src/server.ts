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
const app = buildApp({ config, curriculum, modelClient: createModelClient(config.model), pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer() });
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, () => {
  void app.close().then(() => process.exit(0), () => process.exit(1));
});
await app.listen({ host: config.server.host, port: config.server.port });
