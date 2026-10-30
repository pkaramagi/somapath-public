import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  GenerateZambiaEcePackResponseSchema,
  addZambiaEcePracticePage,
  ZAMBIA_ECE_PRACTICE_PARTS,
  ZAMBIA_ECE_STARTER_COMPETENCE_ID,
  type ZambiaEcePack,
  type ZambiaEcePart,
} from '@somapath/shared';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import type { ModelClient } from './adapters/model-client/model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer, ZAMBIA_ECE_LEARNER_MEASUREMENTS } from './adapters/pdf/zambia-ece-document.tsx';
import { findZambiaEceRecord } from './content/zambia-ece/bank.ts';

const apps: ReturnType<typeof buildApp>[] = [];
const parts = ['teacher-card', 'learner-sheet', 'observation-checklist', 'parent-take-home'] as const satisfies readonly ZambiaEcePart[];

async function createApp(modelClient: ModelClient = createMockModelClient(), rate = '600', otherModelClient?: ModelClient) {
  const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
  const app = buildApp({
    curriculum,
    modelClient,
    ...(otherModelClient ? { otherModelClient } : {}),
    pdf: createPdfRenderer(),
    zambiaEcePdf: createZambiaEcePdfRenderer(),
    config: loadConfig({ NODE_ENV: 'test', GENERATE_RATE_LIMIT_PER_MINUTE: rate }),
  });
  apps.push(app);
  return app;
}

async function preparedPack(app: Awaited<ReturnType<typeof createApp>>): Promise<ZambiaEcePack> {
  const response = await app.inject({
    method: 'POST',
    url: '/api/zambia-ece/packs/generate',
    payload: { competenceId: ZAMBIA_ECE_STARTER_COMPETENCE_ID, provider: 'mock' },
  });
  expect(response.statusCode, response.body).toBe(200);
  const parsed = GenerateZambiaEcePackResponseSchema.parse(response.json());
  expect(parsed.demoLabel).toBe('Demo content — not from live Muse');
  return parsed.pack;
}

async function pdfText(buffer: Buffer): Promise<{ text: string; pages: number; sizes: Array<{ width: number; height: number }> }> {
  const document = await getDocument({ data: new Uint8Array(buffer) }).promise;
  const pageTexts: string[] = [];
  const sizes: Array<{ width: number; height: number }> = [];
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    sizes.push({ width: viewport.width, height: viewport.height });
    const content = await page.getTextContent();
    pageTexts.push(content.items.flatMap((item) => 'str' in item ? [item.str] : []).join(' '));
  }
  await document.destroy();
  return { text: pageTexts.join('\n'), pages: pageTexts.length, sizes };
}

afterEach(async () => { await Promise.all(apps.splice(0).map((app) => app.close())); });

describe('Zambia ECE Stage 3b API', () => {
  it('previews every added practice page before sign-off and rejects missing or invalid pages', async () => {
    const app = await createApp();
    let pack = await preparedPack(app);
    const record = findZambiaEceRecord(pack.competenceId);
    if (!record) throw new Error('Missing fixture record');
    for (let index = 0; index < ZAMBIA_ECE_PRACTICE_PARTS.length; index++) {
      const next = addZambiaEcePracticePage(pack, record, index === 1 ? 'home' : 'class', index + 1);
      if ('error' in next) throw new Error(next.error);
      pack = next.pack;
    }
    for (const part of ZAMBIA_ECE_PRACTICE_PARTS) {
      const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/preview', payload: { pack, part, branding: { schoolName: 'Practice School' } } });
      expect(response.statusCode, response.body.slice(0, 100)).toBe(200);
      expect(response.headers['content-type']).toContain('application/pdf');
      const pdf = await pdfText(response.rawPayload);
      expect(pdf.pages).toBe(1);
      expect(pdf.text).toContain('Practice School');
      expect(pdf.text).toContain(part === 'practice-2' ? 'Take-home practice 1' : part === 'practice-1' ? 'Practice page 1' : 'Practice page 2');
      expect(pdf.text).toContain('Demo pack: prepared content');
    }
    const original = await preparedPack(app);
    const missing = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/preview', payload: { pack: original, part: 'practice-1' } });
    expect(missing.statusCode).toBe(400);
    expect(missing.json().error.message).toContain('not in this pack');
    for (const part of ['practice-4', 'whole-pack']) {
      expect((await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/preview', payload: { pack, part } })).statusCode).toBe(400);
    }
    const exportBeforeReview = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/export', payload: { pack, part: 'practice-1', reviewed: false } });
    expect(exportBeforeReview.statusCode).toBe(400);
  }, 30_000);
  it('keeps learner objects and trace boxes at the reviewed physical size', () => {
    expect(ZAMBIA_ECE_LEARNER_MEASUREMENTS.orangeBodyMm).toBeGreaterThanOrEqual(20);
    expect(ZAMBIA_ECE_LEARNER_MEASUREMENTS.traceBoxWidthMm).toBeGreaterThan(30);
    expect(ZAMBIA_ECE_LEARNER_MEASUREMENTS.traceBoxHeightMm).toBeGreaterThan(38);
  });

  it('returns the one prepared, checked mock pack with visible demo provenance', async () => {
    const app = await createApp();
    const curricula = await app.inject({ url: '/api/curricula?country=ZM' });
    expect(curricula.statusCode).toBe(200);
    expect(curricula.json().curricula).toContainEqual(expect.objectContaining({ id: 'zm-ece-2024', educationStage: 'early-childhood' }));
    const pack = await preparedPack(app);
    expect(pack).toMatchObject({
      competenceId: ZAMBIA_ECE_STARTER_COMPETENCE_ID,
      provider: 'mock',
      demoLabel: 'Demo content — not from live Muse',
      context: { exactCompetence: 'Recognise numbers.', exactExpectedStandard: 'Numbers 1-10 recognised correctly' },
    });
    expect(pack.learnerSheet.tasks).toHaveLength(2);
  });

  it('generates the checked demo pack through the configured mock provider', async () => {
    const app = await createApp();
    const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/generate', payload: { competenceId: ZAMBIA_ECE_STARTER_COMPETENCE_ID, provider: 'mock' } });
    expect(response.statusCode, response.body).toBe(200);
    const parsed = GenerateZambiaEcePackResponseSchema.parse(response.json());
    expect(parsed.pack).toMatchObject({ id: 'zm-ece-pack-recognise-numbers-a-demo', provider: 'mock', demoLabel: 'Demo content — not from live Muse' });
    expect(parsed.demoLabel).toBe('Demo content — not from live Muse');
  });

  it('uses the mock client when demo mode is chosen and a Meta client is also available', async () => {
    const mock = createMockModelClient();
    let mockCalls = 0;
    const trackedMock: ModelClient = { ...mock, async generateZambiaEcePack(input, options) {
      mockCalls += 1;
      return mock.generateZambiaEcePack(input, options);
    } };
    const meta: ModelClient = { ...createMockModelClient(), provider: 'meta', async generateZambiaEcePack() {
      throw new Error('Meta must not be called for a demo request.');
    } };
    const app = await createApp(meta, '600', trackedMock);
    const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/generate', payload: { competenceId: ZAMBIA_ECE_STARTER_COMPETENCE_ID, provider: 'mock' } });
    expect(response.statusCode, response.body).toBe(200);
    expect(GenerateZambiaEcePackResponseSchema.parse(response.json()).pack.provider).toBe('mock');
    expect(mockCalls).toBe(1);
  });

  it('returns MODEL_UNAVAILABLE when AI mode is chosen without a Meta client', async () => {
    const app = await createApp();
    const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/generate', payload: { competenceId: ZAMBIA_ECE_STARTER_COMPETENCE_ID, provider: 'meta' } });
    expect(response.statusCode).toBe(502);
    expect(response.json().error).toMatchObject({ code: 'MODEL_UNAVAILABLE' });
  });

  it('serves the implemented catalogue and checks teacher edits without changing them', async () => {
    const app = await createApp();
    const catalogue = await app.inject({ url: '/api/zambia-ece/catalogue' });
    expect(catalogue.statusCode).toBe(200);
    const competences = catalogue.json().competences as Array<{ id: string; level: string }>;
    expect(competences).toHaveLength(30);
    expect(competences.filter((record) => record.level === 'Nursery')).toHaveLength(15);
    expect(competences.filter((record) => record.level === 'Reception')).toHaveLength(15);
    expect(competences).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: ZAMBIA_ECE_STARTER_COMPETENCE_ID, level: 'Nursery' }),
      expect.objectContaining({ id: 'zm-ece-2024-pms-b-0.2.1.2.1', level: 'Reception', exactExpectedStandard: 'Numbers 1-20 recognised correctly' }),
    ]));
    const pack = await preparedPack(app);
    pack.teacherCard.readAloud = { ...pack.teacherCard.readAloud, text: 'Ask for the learner name at https://example.com', origin: 'teacher', statusLabel: 'Edited by you' };
    const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/check', payload: { pack } });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({ valid: false, issues: expect.arrayContaining([expect.objectContaining({ code: 'TEACHER_TEXT_INVALID' })]) });
    expect(pack.teacherCard.readAloud.text).toContain('https://example.com');
  });

  it('applies the generation rate limit to the ECE generate endpoint', async () => {
    const app = await createApp(createMockModelClient(), '1');
    const request = { method: 'POST' as const, url: '/api/zambia-ece/packs/generate', payload: { competenceId: ZAMBIA_ECE_STARTER_COMPETENCE_ID, provider: 'mock' } };
    expect((await app.inject(request)).statusCode).toBe(200);
    const response = await app.inject(request);
    expect(response.statusCode).toBe(429);
    expect(response.json().error).toMatchObject({ code: 'RATE_LIMITED' });
  });

  it('creates and renders the Reception pack with counts up to ten on one page per part', async () => {
    const app = await createApp();
    const created = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/generate', payload: { competenceId: 'zm-ece-2024-pms-b-0.2.1.2.1', provider: 'mock' } });
    expect(created.statusCode).toBe(200);
    const pack = GenerateZambiaEcePackResponseSchema.parse(created.json()).pack;
    expect(pack.context).toMatchObject({ section: 'B', level: 'Reception', ageBand: '4–5 years', printedCode: '0.2.1.2.1' });
    const counts = pack.learnerSheet.tasks.flatMap((task) => task.kind === 'count-and-circle' ? task.groups.map((group) => group.shownCount) : []);
    expect(counts.some((count) => count > 5) && counts.every((count) => count <= 10)).toBe(true);
    for (const part of parts) {
      const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/preview', payload: { pack, part } });
      expect(response.statusCode, part).toBe(200);
      expect((await pdfText(response.rawPayload)).pages, part).toBe(1);
    }
  }, 30_000);

  it('refuses a competence that has no checked pack yet', async () => {
    const app = await createApp();
    const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/generate', payload: { competenceId: 'zm-ece-2024-pms-a-0.1.5.1.2', provider: 'mock' } });
    expect(response.statusCode).toBe(404);
  });

  it('creates every implemented pack in demo mode and renders each part on one A4 page', async () => {
    const app = await createApp();
    const catalogue = (await app.inject({ url: '/api/zambia-ece/catalogue' })).json().competences as Array<{ id: string }>;
    for (const { id } of catalogue) {
      const created = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/generate', payload: { competenceId: id, provider: 'mock' } });
      expect(created.statusCode, id).toBe(200);
      const pack = GenerateZambiaEcePackResponseSchema.parse(created.json()).pack;
      const oral = pack.learnerSheet.tasks.length === 0;
      for (const part of parts) {
        const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/preview', payload: { pack, part } });
        if (oral && part === 'learner-sheet') {
          // A speaking-and-doing pack has no picture sheet, so that part is refused rather than printed blank.
          expect(response.statusCode, `${id} ${part}`).toBe(400);
          continue;
        }
        expect(response.statusCode, `${id} ${part}`).toBe(200);
        expect((await pdfText(response.rawPayload)).pages, `${id} ${part}`).toBe(1);
      }
    }
  }, 120_000);

  describe('Muse rewrites the story and prompts of every other pack', () => {
    const ownName = 'zm-ece-2024-eng-a-0.1.1.1.1';
    const wordingClient = (respond: (prompts: Array<{ slotId: string; text: string }>) => unknown): { client: ModelClient; modes: Array<string | undefined> } => {
      const modes: Array<string | undefined> = [];
      return { modes, client: { ...createMockModelClient(), provider: 'meta', async generateZambiaEcePack(input) {
        modes.push(input.mode);
        return { provider: 'meta', raw: respond(input.preparedPack.teacherCard.spokenPrompts.map((prompt) => ({ slotId: prompt.slotId, text: prompt.text }))), meta: { model: 'meta-models/muse-spark-open-1026', durationMs: 1, demo: false } };
      } } };
    };
    const generate = async (client: ModelClient) => {
      const app = await createApp(client);
      const created = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/generate', payload: { competenceId: ownName, provider: 'meta' } });
      expect(created.statusCode, created.body.slice(0, 200)).toBe(200);
      return GenerateZambiaEcePackResponseSchema.parse(created.json()).pack;
    };
    const story = 'Chileshe and Tandi sit on a bright mat in Livingstone. The teacher rolls a soft ball to Chileshe, who smiles and says her name. Tandi catches the ball next and says her name too.';

    it('accepts warmer wording that keeps the place, names, practised phrases and actions', async () => {
      const { client, modes } = wordingClient((prompts) => ({ story, prompts: prompts.map((prompt) => ({ ...prompt, text: `Well done, everyone! ${prompt.text}` })) }));
      const pack = await generate(client);
      expect(modes).toEqual(['wording']);
      expect(pack.model).toBe('meta-models/muse-spark-open-1026');
      expect(pack.provider).toBe('meta');
      expect(pack.teacherCard.readAloud).toMatchObject({ origin: 'muse', text: story });
      expect(pack.teacherCard.spokenPrompts.every((prompt) => prompt.origin === 'muse' && prompt.text.startsWith('Well done'))).toBe(true);
      expect(pack.scene.statusLabel).toMatch(/Muse wrote the story and prompts/);
    });

    it('keeps the prepared wording, with a reason, for a prompt that drops its practised phrase or a story that adds a number', async () => {
      const { client } = wordingClient((prompts) => ({
        story: `${story} They count three friends.`,
        prompts: prompts.map((prompt) => prompt.slotId === 'prompt-ask-name' ? { ...prompt, text: 'What do people call you?' } : prompt),
      }));
      const pack = await generate(client);
      expect(pack.teacherCard.readAloud).toMatchObject({ origin: 'rejected-with-reason', rejectedMuseReason: 'it added a number the story did not have' });
      const askName = pack.teacherCard.spokenPrompts.find((prompt) => prompt.slotId === 'prompt-ask-name')!;
      expect(askName.origin).toBe('rejected-with-reason');
      expect(askName.rejectedMuseReason).toMatch(/changed the phrase learners practise/);
      expect(askName.text).toMatch(/My name is/);
      expect(pack.teacherCard.spokenPrompts.filter((prompt) => prompt.origin === 'muse').length).toBeGreaterThan(0);
    });

    it('keeps the whole prepared pack, labelled, when the reply has the wrong shape', async () => {
      const pack = await generate(wordingClient(() => ({ story: 'Too short.' })).client);
      expect([pack.teacherCard.readAloud, ...pack.teacherCard.spokenPrompts].every((text) => text.origin === 'rejected-with-reason')).toBe(true);
      expect(pack.scene.statusLabel).toMatch(/Muse version rejected/);
    });
  });

  it('previews and exports every part as one correctly oriented A4 PDF', async () => {
    const app = await createApp();
    const pack = await preparedPack(app);
    for (const part of parts) {
      for (const route of ['preview', 'export'] as const) {
        const response = await app.inject({
          method: 'POST',
          url: `/api/zambia-ece/packs/${route}`,
          payload: { pack, part, ...(route === 'export' ? { reviewed: true } : {}) },
        });
        expect(response.statusCode, `${route} ${part}: ${response.body.slice(0, 160)}`).toBe(200);
        expect(response.headers['content-type']).toContain('application/pdf');
        expect(response.rawPayload.subarray(0, 5).toString()).toBe('%PDF-');
        if (route === 'export') expect(response.headers['content-disposition']).toContain(`${part}.pdf`);
        const extracted = await pdfText(response.rawPayload);
        expect(extracted.pages).toBe(1);
        const [size] = extracted.sizes;
        if (!size) throw new Error('Expected one PDF page.');
        expect(part === 'observation-checklist' ? size.width > size.height : size.height > size.width).toBe(true);
        expect(Math.min(size.width, size.height)).toBeCloseTo(595.28, 0);
        expect(Math.max(size.width, size.height)).toBeCloseTo(841.89, 0);
      }
    }
  }, 30_000);

  it('rejects a structurally valid pack whose checked count was tampered with', async () => {
    const app = await createApp();
    const pack = await preparedPack(app);
    const first = pack.learnerSheet.tasks[0];
    if (!first || first.kind !== 'count-and-circle') throw new Error('Expected the prepared count task.');
    first.groups[0] = { ...first.groups[0]!, shownCount: 3 };
    const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/export', payload: { pack, part: 'learner-sheet', reviewed: true } });
    expect(response.statusCode).toBe(400);
    expect(response.json().error).toMatchObject({ code: 'INVALID_INPUT' });
    expect(first.groups[0]).toMatchObject({ shownCount: 3, correctNumeral: 2 });
  });

  it('prints the picture sheet in colour on request, still on one page with the same pictures', async () => {
    const app = await createApp();
    const pack = await preparedPack(app);
    const sheet = async (colour?: boolean) => app.inject({ method: 'POST', url: '/api/zambia-ece/packs/export', payload: { pack, part: 'learner-sheet', reviewed: true, ...(colour === undefined ? {} : { colour }) } });
    const [plain, outline, coloured] = await Promise.all([sheet(), sheet(false), sheet(true)]);
    for (const response of [plain, outline, coloured]) expect(response.statusCode, response.body.slice(0, 160)).toBe(200);
    expect((await pdfText(coloured.rawPayload)).pages).toBe(1);
    // Black outlines stay the default; colour adds the fill layer under them.
    expect(plain.rawPayload.length).toBe(outline.rawPayload.length);
    expect(coloured.rawPayload.length).toBeGreaterThan(outline.rawPayload.length);
  });

  it('keeps a reviewed teacher card with ordinary teacher edits on one A4 page', async () => {
    const app = await createApp();
    const pack = await preparedPack(app);
    pack.teacherCard.title = 'Counting fruit together in Chipata';
    pack.teacherCard.readAloud = { ...pack.teacherCard.readAloud, text: 'Tandi and Chileshe visit a fruit stall in Chipata. They touch the oranges carefully and count together. Can we help them?', origin: 'teacher', statusLabel: 'Edited by you' };
    pack.teacherCard.spokenPrompts[0] = { ...pack.teacherCard.spokenPrompts[0]!, text: 'Let us count together from 1 to 10.', origin: 'teacher', statusLabel: 'Edited by you' };
    const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/export', payload: { pack, part: 'teacher-card', reviewed: true } });
    expect(response.statusCode, response.body.slice(0, 160)).toBe(200);
    const rendered = await pdfText(response.rawPayload);
    expect(rendered.pages).toBe(1);
    expect(rendered.text).toContain('Counting fruit together in Chipata');
    expect(rendered.text).toContain('Spoken prompt 1: Edited by you');
  });

  it('exports every prepared pack as one PDF in print order (four pages, or three without a picture sheet) and lists a preview for each', async () => {
    const app = await createApp();
    const catalogue = (await app.inject({ method: 'GET', url: '/api/zambia-ece/catalogue' })).json();
    expect(new Set(catalogue.previews.map((item: { competenceId: string }) => item.competenceId))).toEqual(new Set(catalogue.competences.map((item: { id: string }) => item.id)));
    for (const { id } of catalogue.competences as Array<{ id: string }>) {
      const generated = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/generate', payload: { competenceId: id } });
      const { pack } = GenerateZambiaEcePackResponseSchema.parse(generated.json());
      const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/export', payload: { pack, part: 'whole-pack', reviewed: true } });
      expect(response.statusCode, response.body.slice(0, 160)).toBe(200);
      expect(response.headers['content-disposition']).toContain(`${pack.competenceId}-whole-pack.pdf`);
      const rendered = await pdfText(response.rawPayload);
      const pages = pack.learnerSheet.tasks.length === 0 ? 3 : 4;
      expect(rendered.pages, id).toBe(pages);
      // The landscape observation checklist comes after the teacher card and any picture sheet.
      const checklist = rendered.sizes[pages - 2]!;
      expect(checklist.width, id).toBeGreaterThan(checklist.height);
      const preview = catalogue.previews.find((item: { competenceId: string }) => item.competenceId === id) as { pictureSheet: boolean };
      expect(preview.pictureSheet, id).toBe(pages === 4);
    }
  }, 180_000); // Renders all 30 packs; it took about 60 s on a busy machine.

  it('keeps story, standard, checklist and teacher wording out of the learner-sheet PDF text', async () => {
    const app = await createApp();
    const pack = await preparedPack(app);
    const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/export', payload: { pack, part: 'learner-sheet', reviewed: true } });
    expect(response.statusCode, response.body.slice(0, 160)).toBe(200);
    const { text } = await pdfText(response.rawPayload);
    expect(text).toContain('Count');
    expect(text).toContain('Trace');
    expect(text).toContain(`${pack.id} | Learner picture sheet`);
    for (const forbidden of [pack.teacherCard.readAloud.text, pack.context.exactExpectedStandard, 'Observation checklist', 'What to say', pack.demoLabel]) {
      expect(text).not.toContain(forbidden);
    }
  });
});
