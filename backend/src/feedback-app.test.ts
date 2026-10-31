import { afterEach, expect, it } from 'vitest';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';
import { createFileFeedbackStore } from './adapters/feedback/feedback-store.ts';
import type { CurriculumRepository } from './adapters/curriculum/curriculum-repository.ts';

const curriculum = {} as CurriculumRepository;
const response = { task: 'Zambia activity pack', tried: 'Nursery counting pack', helped: 'The pictures were clear.', improve: 'More practice pages.', usualMinutes: 60, useAgain: 'Yes', quoteAllowed: true };
const folders: string[] = [];
afterEach(async () => { await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true }))); });

function appWith(directory?: string) {
  return buildApp({ config: loadConfig({ NODE_ENV: 'test' }), curriculum, modelClient: createMockModelClient(), pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer(),
    ...(directory ? { feedbackStore: createFileFeedbackStore(directory) } : {}) });
}

it('saves each response as its own file with an ID and time, and nothing else', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'somapath-feedback-')); folders.push(directory);
  const app = appWith(directory);
  const first = await app.inject({ method: 'POST', url: '/api/feedback', payload: response });
  const second = await app.inject({ method: 'POST', url: '/api/feedback', payload: { ...response, quoteAllowed: false } });
  expect([first.statusCode, second.statusCode]).toEqual([200, 200]);
  const files = await readdir(directory);
  expect(files).toHaveLength(2);
  const saved = JSON.parse(await readFile(join(directory, files.find((file) => file.includes(first.json().id))!), 'utf8')) as Record<string, unknown>;
  expect(Object.keys(saved).sort()).toEqual([...Object.keys(response), 'id', 'receivedAt'].sort());
  expect(saved).toMatchObject(response);
  await app.close();
});

it('refuses extra fields such as contact details, and over-long or empty answers', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'somapath-feedback-')); folders.push(directory);
  const app = appWith(directory);
  for (const payload of [{ ...response, email: 'teacher@example.com' }, { ...response, helped: 'x'.repeat(601) }, { ...response, improve: '  ' }, { ...response, usualMinutes: 0 }]) {
    expect((await app.inject({ method: 'POST', url: '/api/feedback', payload })).statusCode).toBe(400);
  }
  expect(await readdir(directory)).toHaveLength(0);
  await app.close();
});

it('has no feedback route when no folder is configured', async () => {
  const app = appWith();
  expect((await app.inject({ method: 'POST', url: '/api/feedback', payload: response })).statusCode).toBe(404);
  await app.close();
});
