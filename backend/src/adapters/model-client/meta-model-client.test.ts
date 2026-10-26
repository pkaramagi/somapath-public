import { describe, expect, it, vi } from 'vitest';
import { PRACTICE_OBJECTIVES, practiceDefinition, WorkbookDraftSchema } from '@somapath/shared';
import { loadConfig } from '../../config.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import { buildPracticeSchema, buildWorkbookMessages } from './workbook-prompt.ts';
import type { WorkbookGenerationInput } from './model-client.ts';
import { buildPreparedDraft, wordingPhrases } from '../../content/registry.ts';
import type { PracticeContext } from '../../content/types.ts';

const config = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live', MODEL_MAX_RETRIES: '1' }).model;
const context: PracticeContext = {
  objectiveId: 'UG-LS-MATH-2019-S1-T1-INT-E', objectiveText: 'exact verified outcome', countryCode: 'UG',
  curriculumId: 'ug-lower-secondary-mathematics-2019', gradeOrAgeBand: 'Senior 1', subject: 'Mathematics',
  topic: 'Working with Integers', audience: 'teacher', activityCount: 1, difficulty: 'easy', language: 'en', promptVersion: 'test',
};
const input: WorkbookGenerationInput = { ...context, preparedDraft: buildPreparedDraft(context) };
async function fixture(request = input) {
  return { activities: request.preparedDraft.activities.map((activity) => ({ id: activity.id,
    questions: activity.questions.map((question) => ({ id: question.id, prompt: question.prompt })) })) };
}
function completion(content: string | null, finishReason = 'stop', refusal?: string) {
  return new Response(JSON.stringify({ choices: [{ finish_reason: finishReason, message: { content, ...(refusal ? { refusal } : {}) } }] }));
}

describe('Meta workbook adapter', () => {
  it.each(Object.keys(PRACTICE_OBJECTIVES))('requests and parses the narrow contract for %s', async (objectiveId) => {
    const selectedContext = { ...context, objectiveId, topic: practiceDefinition(objectiveId)?.topicId ?? 'Mathematics' };
    const request = { ...selectedContext, preparedDraft: buildPreparedDraft(selectedContext) };
    const practice = await fixture(request);
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion(JSON.stringify(practice)));
    const client = createMetaModelClient(config, { fetch });
    const result = await client.generateWorkbookDraft(request);
    expect(result.provider).toBe('meta');
    expect(WorkbookDraftSchema.parse(result.raw)).toEqual(request.preparedDraft);
    expect(fetch.mock.calls[0]?.[0]).toBe('https://api.meta.ai/v1/chat/completions');
    const options = fetch.mock.calls[0]?.[1];
    expect(options?.headers).toMatchObject({ authorization: 'Bearer test-key-never-live' });
    expect(options?.redirect).toBe('error');
    const body: unknown = JSON.parse(String(options?.body));
    expect(body).toMatchObject({ model: 'muse-spark-1.3', reasoning_effort: 'minimal', max_completion_tokens: 1400,
      response_format: { type: 'json_schema', json_schema: { name: 'workbook_practice' } } });
    expect(String(options?.body)).not.toContain('test-key-never-live');
  });

  it('keeps exact source text, teaching rules and requested scope in the prompt', () => {
    const prompt = JSON.stringify(buildWorkbookMessages(input));
    expect(prompt).toContain(input.objectiveText);
    expect(prompt).toContain('simple English');
    expect(prompt).toContain('limited English');
    expect(prompt).toContain('one idea in each sentence');
    expect(prompt).not.toContain('at most two or three');
    expect(prompt).toContain(input.preparedDraft.activities[0]?.questions[0]?.prompt ?? 'missing');
    expect(prompt).toContain('Never invent curriculum');
    expect(buildPracticeSchema(input).safeParse({ title: 'Missing practice', activities: [] }).success).toBe(false);
  });

  it('accepts a fuller story through the same bounded model and workbook contracts', async () => {
    const raw = await fixture();
    const question = raw.activities[0]?.questions[0];
    if (!question) throw new Error('Missing question.');
    question.prompt = 'A clear sentence gives the learner the context. '.repeat(12);
    expect(question.prompt.length).toBeGreaterThan(300);
    expect(buildPracticeSchema(input).safeParse(raw).success).toBe(true);
    const draft = structuredClone(input.preparedDraft);
    const prepared = draft.activities[0]?.questions[0];
    if (!prepared) throw new Error('Missing prepared question.');
    prepared.prompt = question.prompt;
    expect(WorkbookDraftSchema.safeParse(draft).success).toBe(true);
    question.prompt = 'x'.repeat(801);
    expect(buildPracticeSchema(input).safeParse(raw).success).toBe(false);
    prepared.prompt = question.prompt;
    expect(WorkbookDraftSchema.safeParse(draft).success).toBe(false);
  });

  it('rejects changed quantities, names, places or injected answers instead of repairing them', async () => {
    const draft = buildPreparedDraft({ ...context, objectiveId: 'UG-LS-MATH-2019-S1-T1-FPD-I' });
    const request = { ...input, objectiveId: 'UG-LS-MATH-2019-S1-T1-FPD-I', preparedDraft: draft, requiredPhrases: wordingPhrases(draft) };
    for (const change of ['quantity', 'unit', 'name', 'answer', 'id']) {
      const raw = await fixture(request);
      const question = raw.activities[0]?.questions[0];
      if (!question) throw new Error('Missing fixture question.');
      if (change === 'quantity') question.prompt = question.prompt.replace(/\d+/, '999');
      if (change === 'unit') question.prompt = question.prompt.replace(/litres/g, 'bags');
      if (change === 'name') {
        const name = question.prompt.split(' ')[0];
        if (!name) throw new Error('Missing required fictional name.');
        question.prompt = question.prompt.replaceAll(name, 'Someone');
      }
      if (change === 'id') question.id = 'another-question';
      const payload = change === 'answer' ? { ...raw, expectedAnswer: '999' } : raw;
      const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion(JSON.stringify(payload)));
      await expect(createMetaModelClient(config, { fetch }).generateWorkbookDraft(request)).rejects.toMatchObject({ kind: 'malformed' });
      expect(fetch).toHaveBeenCalledTimes(1);
    }
  });

  it('retries a transient response after the indicated delay', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(new Response('private provider message', { status: 429, headers: { 'retry-after': '1' } }))
      .mockResolvedValueOnce(completion(JSON.stringify(await fixture())));
    const wait = vi.fn(async () => {});
    const result = await createMetaModelClient(config, { fetch, wait }).generateWorkbookDraft(input);
    expect(result.provider).toBe('meta');
    expect(wait).toHaveBeenCalledWith(1000, expect.any(AbortSignal));
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('returns a long rate-limit delay instead of waiting beyond the retry budget', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('private provider message', { status: 429, headers: { 'retry-after': '60' } }));
    await expect(createMetaModelClient(config, { fetch }).generateWorkbookDraft(input)).rejects.toMatchObject({ kind: 'rate_limited', retryAfterSeconds: 60 });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it.each([[400, 'bad_request'], [401, 'auth'], [402, 'billing'], [403, 'auth'], [404, 'bad_request'], [504, 'timeout']] as const)(
    'does not retry HTTP %s or expose its body', async (status, kind) => {
      const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('private-upstream-secret', { status }));
      const error = await createMetaModelClient(config, { fetch }).generateWorkbookDraft(input).catch((error: unknown) => error);
      expect(error).toMatchObject({ kind });
      expect(String(error)).not.toContain('private-upstream-secret');
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  it('stops after the configured transient retries', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async () => new Response('', { status: 503 }));
    await expect(createMetaModelClient(config, { fetch, wait: async () => {} }).generateWorkbookDraft(input)).rejects.toMatchObject({ kind: 'unavailable' });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['```json\n{}\n```', 'stop', undefined, 'malformed'],
    ['{}', 'stop', undefined, 'malformed'],
    ['{}', 'length', undefined, 'truncated'],
    [null, 'stop', 'Cannot help', 'refused'],
    [null, 'content_filter', undefined, 'refused'],
  ] as const)('rejects unusable output without making another paid request (%s, %s)', async (content, reason, refusal, kind) => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion(content, reason, refusal));
    await expect(createMetaModelClient(config, { fetch }).generateWorkbookDraft(input)).rejects.toMatchObject({ kind });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('rejects missing completion fields and oversized output', async () => {
    for (const body of ['{}', 'x'.repeat(256 * 1024 + 1)]) {
      const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(body));
      await expect(createMetaModelClient(config, { fetch }).generateWorkbookDraft(input)).rejects.toMatchObject({ kind: 'malformed' });
    }
  });

  it('enforces one deadline and never retries an ambiguous timeout', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async (_url, options) => new Promise((_resolve, reject) => {
      options?.signal?.addEventListener('abort', () => reject(options.signal?.reason), { once: true });
    }));
    await expect(createMetaModelClient({ ...config, timeoutMs: 20 }, { fetch }).generateWorkbookDraft(input)).rejects.toMatchObject({ kind: 'timeout' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('makes no request after the caller cancels', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const controller = new AbortController();
    controller.abort(new DOMException('Cancelled', 'AbortError'));
    await expect(createMetaModelClient(config, { fetch }).generateWorkbookDraft(input, { signal: controller.signal })).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetch).not.toHaveBeenCalled();
  });
});
