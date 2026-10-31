import { createMetaSceneImageClient } from './adapters/image-client/meta-image-client.ts';
import { createMockSceneImageClient } from './adapters/image-client/mock-image-client.ts';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { buildApp } from './app.ts';
import { loadServerConfig } from './config.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createModelClient } from './adapters/model-client/create-model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';
import { createFileFeedbackStore } from './adapters/feedback/feedback-store.ts';

const config = loadServerConfig();
const backendDirectory = fileURLToPath(new URL('../', import.meta.url));
const curriculum = await loadJsonCurriculumRepository(resolve(backendDirectory, config.curriculum.dataDir));
// The configured mode is the default. The other mode is offered too: demo always, AI only when a key is set.
const live = Boolean(config.model.apiKey ?? config.model.baseten);
// Only the reason is logged when Baseten stands in for Meta; never the prompt or the reply.
const onBackup = (reason: string) => console.warn(JSON.stringify({ level: 40, msg: 'Meta was unavailable; the open Muse model on Baseten answered', reason }));
const other = config.model.provider === 'meta' ? createModelClient({ ...config.model, provider: 'mock' })
  : live ? createModelClient({ ...config.model, provider: 'meta' }, onBackup) : undefined;
const app = buildApp({
  config,
  curriculum,
  modelClient: createModelClient(config.model, onBackup),
  ...(other ? { otherModelClient: other } : {}),
  pdf: createPdfRenderer(),
  zambiaEcePdf: createZambiaEcePdfRenderer(),
  sceneImageClient: config.model.apiKey ? createMetaSceneImageClient(config.model.apiKey, config.model.timeoutMs) : createMockSceneImageClient(),
  ...(config.staticDir ? { staticRoot: resolve(backendDirectory, config.staticDir) } : {}),
  ...(config.feedbackDir ? { feedbackStore: createFileFeedbackStore(resolve(backendDirectory, config.feedbackDir)) } : {}),
});
for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, () => {
  void app.close().then(() => process.exit(0), () => process.exit(1));
});
await app.listen({ host: config.server.host, port: config.server.port });
