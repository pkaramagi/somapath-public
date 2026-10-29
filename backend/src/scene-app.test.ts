import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';
import { buildPreparedZambiaEcePack } from './content/zambia-ece/builder.ts';
import { renderZambiaEcePack } from './services/render-zambia-ece-pack.ts';
import { signScenePicture } from './services/scene-signature.ts';
import { fixturePng, fixtureWebp, fixtureBoxes, aiScenePack } from './adapters/image-client/scene-fixture.test-data.ts';
import {
  SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, SCENE_PROMPT_VERSION,
  type ZambiaEcePack, type AcceptedScenePicture, type AcceptedStoryPicture, type Workbook,
} from '@somapath/shared';

const secret = 'test-scene-signing-key-never-production';
const curriculumPromise = loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
const apps: ReturnType<typeof buildApp>[] = [];
afterEach(async () => { await Promise.all(apps.splice(0).map((app) => app.close())); });
async function appFor(pack = aiScenePack()) {
  const client = { available: true, draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })),
    segment: vi.fn(async (_image, noun: string) => noun === 'person' || noun === 'text' ? [] : fixtureBoxes(pack.parentTakeHome.colouring?.count ?? 0)) };
  const metaClient = {
    ...createMockModelClient(),
    provider: 'meta' as const,
    describeStoryScene: vi.fn(async () => ({
      setting: 'a market stall',
      place: 'Lira',
      people: ['a young woman'],
      objects: ['table', 'basket'],
    })),
  };
  const app = buildApp({
    config: loadConfig({ NODE_ENV: 'test', SCENE_SIGNING_SECRET: secret }),
    curriculum: await curriculumPromise,
    modelClient: createMockModelClient(),
    otherModelClient: metaClient,
    pdf: createPdfRenderer(),
    zambiaEcePdf: createZambiaEcePdfRenderer(),
    sceneImageClient: client,
  });
  apps.push(app); return { app, client };
}
async function pdfInfo(bytes: Uint8Array) {
  const pdf = await getDocument({ data: bytes }).promise;
  try {
    const pages = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      pages.push((await page.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' '));
      expect(page.getViewport({ scale: 1 }).width).toBeCloseTo(595.28, 1);
    }
    return { pages: pdf.numPages, text: pages.join(' ') };
  } finally { await pdf.destroy(); }
}
describe('signed scene API and PDFs', () => {
  it('returns the demo reason without invoking the available fake client', async () => {
    const { app, client } = await appFor();
    const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/scene', payload: { pack: buildPreparedZambiaEcePack(), target: 'take-home' } });
    expect(response.statusCode).toBe(200); expect(response.json().accepted).toBe(false);
    expect(client.draw).not.toHaveBeenCalled();
  }, 15000);
  it('accepts a checked scene, refuses client prompts, and drops tampering at check/preview/export', async () => {
    const pack = aiScenePack(); const { app } = await appFor(pack);
    const request = { pack, target: 'take-home' };
    expect((await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/scene', payload: { ...request, prompt: 'untrusted' } })).statusCode).toBe(400);
    const result = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/scene', payload: request });
    expect(result.statusCode, result.body).toBe(200); expect(result.json().accepted).toBe(true);
    const picture = result.json().picture as AcceptedScenePicture;
    const bad = { ...pack, parentTakeHome: { ...pack.parentTakeHome, picture: { ...picture, data: picture.data.slice(0, -4) + 'AAAA' } } };
    const check = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/check', payload: { pack: bad } });
    expect(check.json()).toMatchObject({ valid: false, issues: [{ code: 'PROVENANCE_INVALID' }] });
    for (const route of ['preview', 'export']) {
      const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/' + route,
        payload: { pack: bad, part: 'parent-take-home', colour: true, ...(route === 'export' ? { reviewed: true } : {}) } });
      expect(response.statusCode, response.body).toBe(200); expect(response.headers['x-scene-warning']).toBe('picture-unverified');
      const pdf = await pdfInfo(new Uint8Array(response.rawPayload));
      expect(pdf.pages).toBe(1); expect(pdf.text).toContain('could not be verified');
      expect(pdf.text).not.toContain('Picture drawn by Muse Image');
    }
  }, 30000);
  it.each(['zm-ece-2024-pms-a-0.1.1.2.1', 'zm-ece-2024-pms-b-0.2.1.2.1'])('keeps the take-home part on one A4 page, and picture sheets unchanged, for %s', async (id) => {
    const { demoLabel: _demo, ...base } = buildPreparedZambiaEcePack(id);
    const pack: ZambiaEcePack = { ...base, provider: 'meta' };
    const image = await fixturePng(); const count = pack.parentTakeHome.colouring?.count ?? 0;
    const picture = signScenePicture(pack, { origin: 'muse', promptVersion: SCENE_PROMPT_VERSION, imageModel: SCENE_IMAGE_MODEL, segmentModel: SCENE_SEGMENT_MODEL,
      requiredCount: count, samCount: count, confidences: Array(count).fill(0.75), attempts: 1, durationMs: 50,
      mime: 'image/png', data: image.bytes.toString('base64'), width: image.width, height: image.height }, secret);
    const withPicture = { ...pack, parentTakeHome: { ...pack.parentTakeHome, picture } };
    for (const colour of [false, true]) {
      const home = await pdfInfo(new Uint8Array(await renderZambiaEcePack(withPicture, { part: 'parent-take-home', reviewed: true, colour }, createZambiaEcePdfRenderer(), secret)));
      expect(home.pages).toBe(1); expect(home.text).toContain('Picture drawn by Muse Image (Meta) and counted by SAM 3.1');
      const sheet = await pdfInfo(new Uint8Array(await renderZambiaEcePack(withPicture, { part: 'learner-sheet', reviewed: true, colour }, createZambiaEcePdfRenderer(), secret)));
      expect(sheet.pages).toBe(1); expect(sheet.text).not.toContain('Muse Image');
    }
  }, 30000);
  it('accepts a checked Uganda guided-story picture and strips tampered or stale pictures at preview and export', async () => {
    const { app, client } = await appFor();
    client.segment = vi.fn(async (_image, noun: string) =>
      noun === 'table' || noun === 'basket' || noun === 'person' ? fixtureBoxes(1) : []);
    const workbook: Workbook = {
      id: '11111111-1111-4111-8111-111111111111',
      objectiveId: 'UG-LS-MATH-2019-S1-T1-NB-002',
      countryCode: 'UG',
      title: 'Number Bases',
      audience: 'teacher',
      difficulty: 'medium',
      language: 'en',
      provider: 'meta',
      promptVersion: 'v1',
      generatedAt: '2026-10-29T10:00:00.000Z',
      activities: [{
        id: 'guided',
        section: 'guided',
        title: 'Guided practice',
        instructions: 'Follow the steps.',
        questions: [{
          id: 'guided-1',
          kind: 'base-conversion',
          prompt: 'In Lira, Sarah sets a basket on a wooden table at her stall and counts 14 (base 5) mangoes. Convert 14 (base 5) to base 10.',
          digits: '14',
          fromBase: 5,
          toBase: 10,
          expectedAnswer: '9',
        }],
      }],
    };
    const result = await app.inject({ method: 'POST', url: '/api/workbooks/picture', payload: { workbook, activityId: 'guided' } });
    expect(result.statusCode, result.body).toBe(200);
    expect(result.json().accepted).toBe(true);
    const picture = result.json().picture as AcceptedStoryPicture;

    const validWorkbook: Workbook = { ...workbook, activities: [{ ...workbook.activities[0]!, picture }] };
    const okPreview = await app.inject({ method: 'POST', url: '/api/workbooks/preview', payload: { workbook: validWorkbook, kind: 'student' } });
    expect(okPreview.statusCode).toBe(200);
    expect(okPreview.headers['x-scene-warning']).toBeUndefined();
    const okPdf = await pdfInfo(new Uint8Array(okPreview.rawPayload));
    expect(okPdf.text).toContain('Picture drawn by Muse Image (Meta) and checked by SAM 3.1');

    const tampered: Workbook = {
      ...workbook,
      activities: [{ ...workbook.activities[0]!, picture: { ...picture, data: picture.data.slice(0, -4) + 'AAAA' } }],
    };
    for (const route of ['preview', 'export'] as const) {
      const response = await app.inject({
        method: 'POST',
        url: `/api/workbooks/${route}`,
        payload: { workbook: tampered, kind: 'student', ...(route === 'export' ? { reviewed: true } : {}) },
      });
      expect(response.statusCode, response.body).toBe(200);
      expect(response.headers['x-scene-warning']).toBe('picture-unverified');
      const pdf = await pdfInfo(new Uint8Array(response.rawPayload));
      expect(pdf.text).not.toContain('Picture drawn by Muse Image');
    }
  }, 30000);
  it('requires a persistent signing key when image drawing can run in production', () => {
    expect(() => loadConfig({ NODE_ENV: 'production', MODEL_API_KEY: 'test-key-never-live' })).toThrow('SCENE_SIGNING_SECRET');
    expect(loadConfig({ NODE_ENV: 'production', MODEL_API_KEY: 'test-key-never-live', SCENE_SIGNING_SECRET: secret }).scene.persistent).toBe(true);
    expect(loadConfig({}).scene.signingSecret).toBe(loadConfig({}).scene.signingSecret);
  });
});

describe('picture routes over a real HTTP connection', () => {
  it('are not cancelled when the request body has been read (only when the teacher goes away)', async () => {
    const { app } = await appFor();
    const address = await app.listen({ host: '127.0.0.1', port: 0 });
    const response = await fetch(`${address}/api/zambia-ece/packs/scene`, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pack: aiScenePack(), target: 'take-home' }) });
    expect(response.status).toBe(200);
    const body = await response.json() as { accepted: boolean; message: string };
    expect(body.message).not.toMatch(/took too long/);
    expect(body.accepted).toBe(true);
  });
});
