import { describe, expect, it, vi } from 'vitest';
import { PRACTICE_OBJECTIVES, practiceDefinition, WorkbookDraftSchema } from '@somapath/shared';
import { loadConfig } from '../../config.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import { buildPracticeSchema, buildWorkbookMessages, passagesFor } from './workbook-prompt.ts';
import type { WorkbookGenerationInput } from './model-client.ts';
import { buildPreparedDraft, wordingPhrases } from '../../content/registry.ts';
import type { PracticeContext } from '../../content/types.ts';

const config = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live', MODEL_MAX_RETRIES: '1' }).model;
const context: PracticeContext = {
  objectiveId: 'UG-LS-MATH-2019-S1-T1-INT-E', objectiveText: 'exact verified outcome', countryCode: 'UG',
  curriculumId: 'ug-lower-secondary-mathematics-2019', gradeOrAgeBand: 'Senior 1', subject: 'Mathematics',
  topic: 'Working with Integers', audience: 'teacher', sections: { guided: 1, short: 1, extended: 0, integration: true },
  difficulty: 'easy', language: 'en', promptVersion: 'test',
};
const input: WorkbookGenerationInput = { ...context, preparedDraft: buildPreparedDraft(context) };
/** The model's reply when it keeps every passage as prepared. */
function fixture(request = input) {
  return { passages: passagesFor(request.preparedDraft).map((passage) => ({ id: passage.id, text: passage.text })) };
}
function completion(content: string | null, finishReason = 'stop', refusal?: string) {
  return new Response(JSON.stringify({ choices: [{ finish_reason: finishReason, message: { content, ...(refusal ? { refusal } : {}) } }] }));
}

describe('Meta workbook adapter', () => {
  it.each(Object.keys(PRACTICE_OBJECTIVES))('requests and parses the narrow passage contract for %s', async (objectiveId) => {
    const selectedContext = { ...context, objectiveId, topic: practiceDefinition(objectiveId)?.topicId ?? 'Mathematics' };
    const request = { ...selectedContext, preparedDraft: buildPreparedDraft(selectedContext) };
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion(JSON.stringify(fixture(request))));
    const result = await createMetaModelClient(config, { fetch }).generateWorkbookDraft(request);
    expect(result.provider).toBe('meta');
    expect(WorkbookDraftSchema.parse(result.raw)).toEqual(request.preparedDraft);
    expect(fetch.mock.calls[0]?.[0]).toBe('https://api.meta.ai/v1/chat/completions');
    const options = fetch.mock.calls[0]?.[1];
    expect(options?.headers).toMatchObject({ authorization: 'Bearer test-key-never-live' });
    expect(options?.redirect).toBe('error');
    const body: unknown = JSON.parse(String(options?.body));
    expect(body).toMatchObject({ model: 'muse-spark-1.3', reasoning_effort: 'minimal', max_completion_tokens: 400 + passagesFor(request.preparedDraft).length * 450,
      response_format: { type: 'json_schema', json_schema: { name: 'workbook_practice' } } });
    expect(String(options?.body)).not.toContain('test-key-never-live');
  });

  it('sends the open Muse model to Baseten with extra room for its reasoning', async () => {
    const request = input;
    const baseten = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live', META_MODEL_BASE_URL: 'https://inference.baseten.co/v1',
      META_MODEL_ID: 'meta-models/muse-spark-open-1026', MODEL_REASONING_EFFORT: 'low', MODEL_REASONING_HEADROOM: '2000' }).model;
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion(JSON.stringify(fixture(request))));
    await createMetaModelClient(baseten, { fetch }).generateWorkbookDraft(request);
    expect(fetch.mock.calls[0]?.[0]).toBe('https://inference.baseten.co/v1/chat/completions');
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toMatchObject({ model: 'meta-models/muse-spark-open-1026',
      max_completion_tokens: 400 + passagesFor(request.preparedDraft).length * 450 + 2000 });
  });

  it('sends teaching passages only, never the fixed exam wording, and keeps the teaching rules', () => {
    const prompt = JSON.stringify(buildWorkbookMessages(input));
    expect(prompt).toContain(input.objectiveText);
    for (const rule of ['simple English', 'limited English', 'keep the setting, events, reason', 'Keep the question', 'profit or a loss', 'Never invent curriculum', 'Do not tell the learner which method']) expect(prompt).toContain(rule);
    const guided = input.preparedDraft.activities.find((activity) => activity.section === 'guided');
    const short = input.preparedDraft.activities.find((activity) => activity.section === 'short');
    const integration = input.preparedDraft.activities.find((activity) => activity.section === 'integration');
    expect(prompt).toContain(JSON.stringify(guided?.questions[0]?.prompt).slice(1, -1));
    expect(prompt).toContain(JSON.stringify(integration?.situation).slice(1, -1));
    expect(prompt).not.toContain(JSON.stringify(short?.questions[0]?.prompt).slice(1, -1));
    expect(buildPracticeSchema(input).safeParse({ passages: [] }).success).toBe(false);
  });

  it('makes no paid request when a plan has only fixed exam wording', async () => {
    const shortOnly = { ...context, sections: { guided: 0, short: 3, extended: 0, integration: false } };
    const fetch = vi.fn<typeof globalThis.fetch>();
    const result = await createMetaModelClient(config, { fetch }).generateWorkbookDraft({ ...shortOnly, preparedDraft: buildPreparedDraft(shortOnly) });
    expect(fetch).not.toHaveBeenCalled();
    expect(result.provider).toBe('meta');
  });

  it('accepts a fuller passage within the limits and rejects an oversized one', () => {
    const raw = fixture();
    const passage = raw.passages[0];
    if (!passage) throw new Error('Missing passage.');
    passage.text = `${passage.text} ${'A clear sentence gives the learner the context. '.repeat(6)}`.trim();
    expect(buildPracticeSchema(input).safeParse(raw).success).toBe(true);
    passage.text = 'x'.repeat(1201);
    expect(buildPracticeSchema(input).safeParse(raw).success).toBe(false);
  });

  it('keeps the prepared wording, and reports why, for a passage that changes a fact or adds a hint', async () => {
    const fpd = { ...context, objectiveId: 'UG-LS-MATH-2019-S1-T1-FPD-I' };
    const draft = buildPreparedDraft(fpd);
    const request = { ...fpd, preparedDraft: draft, requiredPhrases: wordingPhrases(draft) };
    const expected = { quantity: 'added or lost a number', unit: 'changed a unit', name: 'dropped a required name or place', hint: 'introduced a method hint' } as const;
    for (const change of Object.keys(expected) as (keyof typeof expected)[]) {
      const raw = fixture(request);
      const guided = raw.passages[0]; const situation = raw.passages.at(-1);
      if (!guided || !situation) throw new Error('Missing fixture passages.');
      const changed = change === 'hint' ? situation : guided;
      if (change === 'quantity') guided.text = guided.text.replace(/\d[\d,]*/, '999');
      if (change === 'unit') guided.text = guided.text.replace(/shillings|kilograms/g, 'bags');
      if (change === 'name') guided.text = guided.text.replaceAll(guided.text.split(' ')[0] ?? '', 'Someone');
      if (change === 'hint') situation.text = `${situation.text} First multiply to find each amount.`;
      const other = raw.passages.find((passage) => passage !== changed);
      if (other) other.text = `${other.text} `;
      const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion(JSON.stringify(raw)));
      const result = await createMetaModelClient(config, { fetch }).generateWorkbookDraft(request);
      expect(result.meta.kept, change).toEqual([expect.objectContaining({ id: changed.id, rule: expected[change] })]);
      const workbook = WorkbookDraftSchema.parse(result.raw);
      const texts = workbook.activities.flatMap((activity) => [activity.situation ?? '', ...activity.questions.map((question) => question.prompt)]);
      expect(texts.some((text) => text === changed.text), change).toBe(false);
    }
  });

  it('keeps the prepared wording when the AI gives away profit or loss, drops the question or flattens stories', async () => {
    const business = { ...context, objectiveId: 'UG-LS-MATH-2019-S1-T3-BUS-B', sections: { guided: 3, short: 0, extended: 0, integration: false } };
    const draft = buildPreparedDraft(business);
    const request = { ...business, preparedDraft: draft, requiredPhrases: wordingPhrases(draft) };
    const run = async (edit: (passages: { id: string; text: string }[]) => void) => {
      const raw = fixture(request); edit(raw.passages);
      const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion(JSON.stringify(raw)));
      return (await createMetaModelClient(config, { fetch }).generateWorkbookDraft(request)).meta.kept?.map((kept) => kept.rule) ?? [];
    };
    // Each prepared guided story asks for the "percentage profit or loss", so the learner decides which.
    const edit = (index: number, change: (text: string) => string) => (passages: { text: string }[]) => { const passage = passages[index]; if (passage) passage.text = change(passage.text); };
    expect(await run(edit(0, (text) => text.replace(/profit or loss/i, 'loss')))).toEqual(['gave away whether it is a profit or a loss']);
    expect(await run(edit(0, (text) => `${text.split(/(?<=[.?])\s+/).slice(0, -1).join(' ')} It is about profit or loss.`))).toEqual(['dropped the question']);
    // Prepared openings differ, so two reworded stories that begin alike were flattened into one pattern.
    expect(await run((passages) => passages.slice(0, 2).forEach((passage) => { passage.text = `Here is a short story. ${passage.text}`; }))).toEqual(['opened the same way as another story']);
  });

  it('rejects a reply that breaks the contract itself, such as a changed ID or an injected answer', async () => {
    const fpd = { ...context, objectiveId: 'UG-LS-MATH-2019-S1-T1-FPD-I' };
    const draft = buildPreparedDraft(fpd);
    const request = { ...fpd, preparedDraft: draft, requiredPhrases: wordingPhrases(draft) };
    for (const change of ['answer', 'id']) {
      const raw = fixture(request);
      const guided = raw.passages[0]; const situation = raw.passages.at(-1);
      if (!guided || !situation) throw new Error('Missing fixture passages.');
      if (change === 'quantity') guided.text = guided.text.replace(/\d[\d,]*/, '999');
      if (change === 'unit') guided.text = guided.text.replace(/shillings|kilograms/g, 'bags');
      if (change === 'name') {
        const name = guided.text.split(' ')[0];
        if (!name) throw new Error('Missing required fictional name.');
        guided.text = guided.text.replaceAll(name, 'Someone');
      }
      if (change === 'hint') situation.text = `${situation.text} First multiply to find each amount.`;
      if (change === 'id') guided.id = 'another-question';
      const payload = change === 'answer' ? { ...raw, expectedAnswer: '999' } : raw;
      const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion(JSON.stringify(payload)));
      await expect(createMetaModelClient(config, { fetch }).generateWorkbookDraft(request), change).rejects.toMatchObject({ kind: 'malformed' });
      expect(fetch).toHaveBeenCalledTimes(1);
    }
  });

  it('retries a transient response after the indicated delay', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(new Response('private provider message', { status: 429, headers: { 'retry-after': '1' } }))
      .mockResolvedValueOnce(completion(JSON.stringify(fixture())));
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
