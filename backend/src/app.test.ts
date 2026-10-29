import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { GenerateWorkbookResponseSchema, WorkbookDraftSchema, NUMBER_BASE_OBJECTIVES, INTEGER_OBJECTIVES, checkWorkbook, type Workbook } from '@somapath/shared';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';
import { ModelClientError, type ModelClient } from './adapters/model-client/model-client.ts';

const apps: ReturnType<typeof buildApp>[] = [];
/** Test doubles only need to override what they exercise; the Muse features default to demo mode. */
async function createApp(override: Pick<ModelClient, 'provider' | 'generateWorkbookDraft'> & Partial<ModelClient> = createMockModelClient(), rate = '600') {
  const modelClient: ModelClient = { ...createMockModelClient(), ...override };
  const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
  const app = buildApp({ curriculum, modelClient, pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer(), config: loadConfig({ NODE_ENV: 'test', GENERATE_RATE_LIMIT_PER_MINUTE: rate }) });
  apps.push(app); return app;
}
const input = { objectiveId: 'UG-LS-MATH-2019-S1-T1-NB-002', sections: { guided: 2, short: 3, extended: 1, integration: false }, difficulty: 'medium', audience: 'teacher', language: 'en' };
afterEach(async () => { await Promise.all(apps.splice(0).map((app) => app.close())); });

describe('Senior 1 and Senior 2 workbook API', () => {
  it('lists the drafting modes it offers and refuses AI mode clearly when no key is set', async () => {
    const app = await createApp();
    expect((await app.inject({ url: '/api/health' })).json()).toMatchObject({ modelProvider: 'mock', availableProviders: ['mock'] });
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, provider: 'meta' } });
    expect(response.json().error).toMatchObject({ code: 'MODEL_UNAVAILABLE', message: expect.stringContaining('no Meta API key') });
  });

  it('uses the mode the teacher chose when the server offers both', async () => {
    const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
    const live: ModelClient = { ...createMockModelClient(), provider: 'meta', generateWorkbookDraft: async (request) => ({ provider: 'meta', raw: request.preparedDraft, meta: { model: 'meta-models/muse-spark-open-1026', durationMs: 1, checkedPassages: ['guided-q1', 'guided-q2'], authored: ['extended-1'] } }) };
    const app = buildApp({ curriculum, modelClient: live, otherModelClient: createMockModelClient(), pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer(), config: loadConfig({ NODE_ENV: 'test' }) });
    apps.push(app);
    expect((await app.inject({ url: '/api/health' })).json().availableProviders).toEqual(['meta', 'mock']);
    const demo = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, provider: 'mock' } });
    expect(demo.json().workbook.provider).toBe('mock');
    const ai = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: input });
    expect(ai.json().workbook.provider).toBe('meta');
    expect(ai.json().workbook.activities.map((activity: { model?: string; section: string }) => activity.model)).toEqual(['meta-models/muse-spark-open-1026', 'prepared', 'meta-models/muse-spark-open-1026']);
  });

  it('gzips the large curriculum list when the browser accepts it, and leaves it plain otherwise', async () => {
    const app = await createApp();
    const url = '/api/objectives?country=UG&stage=lower-secondary';
    const zipped = await app.inject({ url, headers: { 'accept-encoding': 'gzip, deflate, br' } });
    expect(zipped.headers['content-encoding']).toBe('gzip');
    const body = JSON.parse(gunzipSync(zipped.rawPayload).toString('utf8')) as { objectives: unknown[] };
    expect(body.objectives.length).toBeGreaterThan(400);
    expect(zipped.rawPayload.length).toBeLessThan(200_000);
    const plain = await app.inject({ url });
    expect(plain.headers['content-encoding']).toBeUndefined();
    expect(plain.json().objectives).toHaveLength(body.objectives.length);
  });

  it('serves verified country-specific objectives and the configured CORS origin', async () => {
    const app = await createApp();
    const response = await app.inject({ url: '/api/objectives?country=UG&stage=lower-secondary', headers: { origin: 'http://localhost:5173' } });
    expect(response.json().objectives).toHaveLength(31 + 57 + 24 + 354); // mathematics S1–S4, then English S1–S4
    expect(response.json().topics).toHaveLength(14 + 13 + 18 + 31);
    expect(response.json().themes).toHaveLength(4 + 12);
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(response.headers['x-request-id']).toBeTruthy();
    expect((await app.inject({ url: '/api/objectives?country=ZM' })).json().objectives).toEqual([]);
  });

  it('generates valid real-world practice for every supported outcome and difficulty', async () => {
    const app = await createApp();
    for (const objectiveId of Object.keys(NUMBER_BASE_OBJECTIVES)) {
      for (const difficulty of ['easy', 'medium', 'challenging']) {
        const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, objectiveId, difficulty, sections: { guided: 2, short: 4, extended: 1, integration: true } } });
        expect(response.statusCode, response.body).toBe(200);
        const { workbook } = GenerateWorkbookResponseSchema.parse(response.json());
        expect(checkWorkbook(workbook, objectiveId).filter((issue) => issue.severity === 'error')).toEqual([]);
        expect(workbook.guide?.explanation).toContain('base');
        expect(workbook.activities.map((activity) => activity.section)).toEqual(['guided', 'short', 'extended', 'integration']);
      }
    }
  });

  it('rejects unavailable objectives and excessive activity counts', async () => {
    const app = await createApp();
    expect((await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, objectiveId: 'UG-LS-MATH-2019-S1-T1-FPD-A' } })).statusCode).toBe(404);
    expect((await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, sections: { guided: 100, short: 0, extended: 0, integration: false } } })).statusCode).toBe(400);
    expect((await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, sections: { guided: 0, short: 0, extended: 0, integration: false } } })).statusCode).toBe(400);
  });

  it('generates checked integer stories for each new outcome, difficulty and regeneration variation', async () => {
    const app = await createApp();
    for (const objectiveId of Object.keys(INTEGER_OBJECTIVES)) {
      for (const difficulty of ['easy', 'medium', 'challenging']) {
        for (const variation of [0, 97]) {
          const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, objectiveId, difficulty, sections: { guided: 2, short: 4, extended: 1, integration: true }, variation } });
          expect(response.statusCode, response.body).toBe(200);
          const { workbook } = GenerateWorkbookResponseSchema.parse(response.json());
          expect(checkWorkbook(workbook, objectiveId).filter((issue) => issue.severity === 'error')).toEqual([]);
          expect(workbook.guide?.title.length).toBeGreaterThan(0);
          expect(workbook.activities.map((activity) => activity.section)).toEqual(['guided', 'short', 'extended', 'integration']);
        }
      }
    }
  });

  it('checks integer answers and topic-specific PDF exports', async () => {
    const app = await createApp();
    const generated = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, sections: { guided: 1, short: 0, extended: 0, integration: false }, objectiveId: 'UG-LS-MATH-2019-S1-T1-INT-D' } });
    const { workbook } = GenerateWorkbookResponseSchema.parse(generated.json());
    const student = await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook, kind: 'student', reviewed: true } });
    const key = await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook, kind: 'answer-key', reviewed: true } });
    expect(student.statusCode).toBe(200);
    expect(key.statusCode).toBe(200);
    expect(student.headers['content-disposition']).toContain('use-signed-numbers-in-a-story');
    expect(student.rawPayload.equals(key.rawPayload)).toBe(false);
    const first = workbook.activities[0]?.questions[0];
    if (!first || first.kind !== 'signed-integer') throw new Error('Expected a signed integer fixture.');
    first.expectedAnswer = String(first.magnitude);
    const invalid = await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook, kind: 'student', reviewed: true } });
    expect(invalid.statusCode).toBe(400);
    expect(first.expectedAnswer).toBe(String(first.magnitude));
  });

  it('blocks export until review and rejects an edited wrong answer without fixing it', async () => {
    const app = await createApp();
    const generated = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: input });
    const { workbook } = GenerateWorkbookResponseSchema.parse(generated.json());
    expect((await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook, kind: 'student', reviewed: false } })).statusCode).toBe(400);
    const edited: Workbook = { ...workbook, activities: workbook.activities.map((activity, index) => index === 0 ? {
      ...activity, questions: activity.questions.map((question) => question.kind === 'base-conversion' ? { ...question, expectedAnswer: '999' } : question),
    } : activity) };
    expect((await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook: edited, kind: 'student', reviewed: true } })).statusCode).toBe(400);
    expect(edited.activities[0]?.questions[0]).toMatchObject({ expectedAnswer: '999' });
  });

  it('renders separate student, answer-key and preview PDFs', async () => {
    const app = await createApp();
    const generated = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, sections: { guided: 1, short: 0, extended: 0, integration: false }, objectiveId: 'UG-LS-MATH-2019-S1-T1-NB-001' } });
    const { workbook } = GenerateWorkbookResponseSchema.parse(generated.json());
    const student = await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook, kind: 'student', reviewed: true } });
    const answers = await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook, kind: 'answer-key', reviewed: true } });
    const preview = await app.inject({ method: 'POST', url: '/api/workbooks/preview', payload: { workbook } });
    const keyPreview = await app.inject({ method: 'POST', url: '/api/workbooks/preview', payload: { workbook, kind: 'answer-key' } });
    for (const response of [student, answers, preview, keyPreview]) {
      expect(response.statusCode, response.body.slice(0, 100)).toBe(200);
      expect(response.headers['content-type']).toContain('application/pdf');
      expect(response.rawPayload.subarray(0, 5).toString()).toBe('%PDF-');
    }
    expect(student.headers['content-disposition']).toContain('student.pdf');
    expect(answers.headers['content-disposition']).toContain('answer-key.pdf');
    expect(student.rawPayload.equals(answers.rawPayload)).toBe(false);
  });

  it('maps provider timeouts safely without returning provider content', async () => {
    const app = await createApp({ provider: 'mock', async generateWorkbookDraft() { throw new ModelClientError('timeout', 'private-provider-content'); } });
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: input });
    expect(response.statusCode).toBe(504);
    expect(response.body).not.toContain('private-provider-content');
  });

  it('passes canonical theme and competency to drafting and resolves them again for legacy PDF drafts', async () => {
    let capturedContext: unknown;
    const app = await createApp({ provider: 'mock', async generateWorkbookDraft(request) {
      capturedContext = request.curriculumContext;
      return createMockModelClient().generateWorkbookDraft(request);
    } });
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, sections: { guided: 1, short: 0, extended: 0, integration: false } } });
    expect(response.statusCode).toBe(200);
    expect(capturedContext).toEqual({ term: 1, theme: 'Numbers', competency: 'The learner uses decimal place value to develop understanding of numbers written in other bases.' });
    const { workbook } = GenerateWorkbookResponseSchema.parse(response.json());
    expect(workbook).not.toHaveProperty('curriculumContext');
    const preview = await app.inject({ method: 'POST', url: '/api/workbooks/preview', payload: { workbook } });
    expect(preview.statusCode).toBe(200);
    const forged = await app.inject({ method: 'POST', url: '/api/workbooks/preview', payload: { workbook: { ...workbook, curriculumContext: { theme: 'Invented' } } } });
    expect(forged.statusCode).toBe(400);
  });

  it('returns the checked prepared draft at once for the prepared stage, without calling Muse', async () => {
    let calls = 0;
    const app = await createApp({ provider: 'meta', async generateWorkbookDraft() { calls += 1; throw new Error('Muse must not be called for the prepared stage.'); } });
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, provider: 'meta', stage: 'prepared' } });
    expect(response.statusCode, response.body.slice(0, 200)).toBe(200);
    expect(calls).toBe(0);
    const body = response.json();
    expect(body.workbook.provider).toBe('meta');
    expect(body.generation.model).toBe('prepared');
    expect(body.workbook.museItems).toBeUndefined();
    // Every passage is prepared wording until Muse's version passes the checks.
    expect(body.workbook.preparedPassages.length).toBeGreaterThan(0);
  });

  it('suggests fewer items after an output-limit failure', async () => {
    const app = await createApp({ provider: 'meta', async generateWorkbookDraft() { throw new ModelClientError('truncated', 'private-provider-content'); } });
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: input });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toContain('Choose fewer items');
    expect(response.body).not.toContain('private-provider-content');
  });

  it.each(['auth', 'billing', 'rate_limited'] as const)('maps Meta %s failures without leaking provider content', async (kind) => {
    const app = await createApp({ provider: 'meta', async generateWorkbookDraft() { throw new ModelClientError(kind, 'private-provider-content', 45); } });
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: input });
    expect(response.statusCode).toBe(kind === 'rate_limited' ? 429 : 502);
    expect(response.body).not.toContain('private-provider-content');
    if (kind === 'rate_limited') expect(response.headers['retry-after']).toBe('45');
  });

  it('rechecks live drafts and allows their reviewed PDF exports', async () => {
    let wrongAnswer = false;
    const modelClient: ModelClient = { ...createMockModelClient(), provider: 'meta', async generateWorkbookDraft(request) {
      const draft = await createMockModelClient().generateWorkbookDraft(request);
      const raw = WorkbookDraftSchema.parse(draft.raw);
      if (wrongAnswer) {
        const question = raw.activities[0]?.questions[0];
        if (question && 'expectedAnswer' in question) question.expectedAnswer = '999';
      }
      return { ...draft, provider: 'meta', raw };
    } };
    const app = await createApp(modelClient);
    const generated = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, sections: { guided: 1, short: 0, extended: 0, integration: false } } });
    expect(generated.statusCode).toBe(200);
    const { workbook } = GenerateWorkbookResponseSchema.parse(generated.json());
    expect(workbook.provider).toBe('meta');
    for (const kind of ['student', 'answer-key']) {
      const response = await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook, kind, reviewed: true } });
      expect(response.statusCode).toBe(200);
      expect(response.rawPayload.subarray(0, 5).toString()).toBe('%PDF-');
    }
    wrongAnswer = true;
    const invalid = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: input });
    expect(invalid.statusCode).toBe(422);
    expect(invalid.json().error.code).toBe('MODEL_OUTPUT_INVALID');
  });


  it.each([
    ['easier', 'medium', 'easy'], ['easier', 'easy', 'easy'],
    ['harder', 'medium', 'challenging'], ['harder', 'challenging', 'challenging'],
  ] as const)('passes %s to Muse and prepares %s at %s, retaining a refused item', async (adjust, difficulty, expected) => {
    const app = await createApp({ provider: 'meta', generateWorkbookDraft: async (request) => {
      expect(request.adjust).toBe(adjust);
      expect(request.difficulty).toBe(expected);
      expect(request.preparedDraft.activities.map((activity) => activity.id)).toEqual(['extended-1']);
      return { provider: 'meta', raw: request.preparedDraft,
        meta: { model: 'fake', durationMs: 0, kept: [{ id: 'extended-1', kind: 'extended-item', rule: 'the decision is too close to call' }] } };
    } });
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate',
      payload: { ...input, focus: 'extended-1', adjust, difficulty } });
    expect(response.statusCode, response.body).toBe(200);
    const { workbook } = GenerateWorkbookResponseSchema.parse(response.json());
    expect(workbook.activities.map((activity) => activity.id)).toEqual(['extended-1']);
    expect(workbook.difficulty).toBe(expected);
    expect(workbook.provider).toBe('meta');
    expect(workbook.preparedPassages).toEqual(['extended-1']);
    expect(workbook.activities[0]?.preparedReasons).toEqual([{ id: 'extended-1', code: 'decision_margin' }]);
    expect(workbook.activities[0]?.model).toBe('prepared');
    expect(workbook.museItems ?? []).toEqual([]);
  });

  it('returns 400 for adjustment without focus', async () => {
    const app = await createApp();
    expect((await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, adjust: 'easier' } })).statusCode).toBe(400);
  });

  it('regenerates one section in place with the same IDs and a new variation', async () => {
    const app = await createApp();
    const payload = { ...input, objectiveId: 'UG-LS-MATH-2019-S1-T1-INT-H', sections: { guided: 2, short: 4, extended: 1, integration: true }, variation: 4 };
    const { workbook } = GenerateWorkbookResponseSchema.parse((await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload })).json());
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...payload, variation: 60, focus: 'extended-1' } });
    expect(response.statusCode, response.body).toBe(200);
    const replacement = GenerateWorkbookResponseSchema.parse(response.json()).workbook.activities;
    expect(replacement).toHaveLength(1);
    expect(replacement[0]?.id).toBe('extended-1');
    expect(replacement[0]?.questions.map((question) => question.id)).toEqual(workbook.activities.find((activity) => activity.id === 'extended-1')?.questions.map((question) => question.id));
    expect((await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...payload, focus: 'extended-9' } })).statusCode).toBe(400);
  });

  it('returns a retry delay after generation is rate limited', async () => {
    const app = await createApp(createMockModelClient(), '1');
    await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: input });
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: input });
    expect(response.statusCode).toBe(429);
    expect(Number(response.headers['retry-after'])).toBeGreaterThan(0);
  });
});


it('refuses an unavailable speaking outcome before calling any model', async () => {
  let called = false;
  const app = await createApp({ ...createMockModelClient(), async generateWorkbookDraft() { called = true; throw new Error('Should not be called'); } });
  const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: { ...input, objectiveId: 'UG-LS-ENG-2019-S1-T1-FINDING-INFORMATION-G' } });
  expect(response.statusCode).toBe(400); expect(response.json().error.message).toContain('not ready'); expect(called).toBe(false);
});
