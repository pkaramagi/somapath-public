import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import type { Config } from '../../config.ts';
import { ModelClientError, type ModelClient, type ModelClientErrorKind } from './model-client.ts';
import { buildPracticeSchema, buildWorkbookMessages, applyPracticeWording, passagesFor } from './workbook-prompt.ts';
import { acceptPaperItems, acceptReviewIssues, paperMessages, paperSchema, reviewMessages, reviewSchema } from './muse-prompts.ts';

const MAX_RESPONSE_BYTES = 256 * 1024;
const MAX_RETRY_WAIT_MS = 10_000;
const CompletionSchema = z.object({
  choices: z.array(z.object({
    finish_reason: z.string(),
    message: z.object({ content: z.string().nullable(), refusal: z.string().nullable().optional() }),
  })).length(1),
});
type Transport = {
  fetch: typeof fetch;
  wait: (milliseconds: number, signal: AbortSignal) => Promise<void>;
};

function retryAfterSeconds(header: string | null): number | undefined {
  if (!header) return undefined;
  const seconds = /^\d+(\.\d+)?$/.test(header) ? Number(header) : (Date.parse(header) - Date.now()) / 1000;
  return Number.isFinite(seconds) ? Math.max(1, Math.min(300, Math.ceil(seconds))) : undefined;
}

function httpFailure(response: Response): ModelClientError {
  const kind: ModelClientErrorKind = response.status === 429 ? 'rate_limited'
    : response.status === 401 || response.status === 403 ? 'auth'
      : response.status === 402 ? 'billing' : response.status === 504 ? 'timeout'
        : response.status >= 500 ? 'unavailable' : 'bad_request';
  return new ModelClientError(kind, `Meta request failed with HTTP ${response.status}.`, retryAfterSeconds(response.headers.get('retry-after')));
}

async function readCompletion(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) throw new ModelClientError('malformed', 'Meta returned an empty response.');
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > MAX_RESPONSE_BYTES) {
        await reader.cancel();
        throw new ModelClientError('malformed', 'Meta response exceeded the supported size.');
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    text += decoder.decode();
  } finally { reader.releaseLock(); }
  try { return JSON.parse(text) as unknown; }
  catch { throw new ModelClientError('malformed', 'Meta returned invalid JSON.'); }
}

interface JsonRequest {
  messages: unknown[]; schemaName: string; schema: z.ZodType; maxTokens: number;
  reasoning?: string; signal?: AbortSignal | undefined;
}

/** Native fetch keeps the vendor transport small; schema and maths checks stay independent. */
export function createMetaModelClient(config: Config['model'], overrides: Partial<Transport> = {}): ModelClient {
  if (!config.apiKey) throw new ModelClientError('auth', 'Meta requires a server API key.');
  const transport: Transport = {
    fetch: overrides.fetch ?? globalThis.fetch,
    wait: overrides.wait ?? (async (milliseconds, signal) => { await delay(milliseconds, undefined, { signal }); }),
  };

  /** One bounded, non-streaming structured request. Returns the parsed JSON content, still untrusted. */
  async function completeJson(request: JsonRequest): Promise<{ raw: unknown; durationMs: number }> {
    const started = Date.now();
    const timeout = AbortSignal.timeout(config.timeoutMs);
    const signal = request.signal ? AbortSignal.any([timeout, request.signal]) : timeout;
    const body = JSON.stringify({
      model: config.modelId, messages: request.messages, stream: false,
      reasoning_effort: request.reasoning ?? config.reasoningEffort,
      max_completion_tokens: Math.min(config.maxOutputTokens, request.maxTokens),
      response_format: { type: 'json_schema', json_schema: { name: request.schemaName, schema: z.toJSONSchema(request.schema, { target: 'draft-7' }) } },
    });
    try {
      for (let attempt = 0; ; attempt++) {
        signal.throwIfAborted();
        const response = await transport.fetch(`${config.baseUrl.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST', redirect: 'error', signal,
          headers: { authorization: `Bearer ${config.apiKey}`, 'content-type': 'application/json' }, body,
        });
        if (!response.ok) {
          const failure = httpFailure(response);
          await response.body?.cancel();
          const transient = [429, 500, 502, 503].includes(response.status);
          const waitMs = failure.retryAfterSeconds !== undefined ? failure.retryAfterSeconds * 1000 : 500 * 2 ** attempt + Math.floor(Math.random() * 250);
          if (!transient || attempt >= config.maxRetries || waitMs > MAX_RETRY_WAIT_MS || Date.now() + waitMs >= started + config.timeoutMs) throw failure;
          await transport.wait(waitMs, signal);
          continue;
        }
        const completion = CompletionSchema.safeParse(await readCompletion(response));
        if (!completion.success) throw new ModelClientError('malformed', 'Meta returned an invalid completion.');
        const choice = completion.data.choices[0];
        if (!choice) throw new ModelClientError('malformed', 'Meta returned no completion.');
        if (choice.message.refusal || choice.finish_reason === 'content_filter') throw new ModelClientError('refused', 'Meta declined the request.');
        if (choice.finish_reason === 'length') throw new ModelClientError('truncated', 'Meta reached the output limit.');
        if (choice.finish_reason !== 'stop' || !choice.message.content) throw new ModelClientError('malformed', 'Meta returned an incomplete answer.');
        try { return { raw: JSON.parse(choice.message.content) as unknown, durationMs: Date.now() - started }; }
        catch { throw new ModelClientError('malformed', 'Meta returned invalid practice JSON.'); }
      }
    } catch (error) {
      if (request.signal?.aborted) throw request.signal.reason;
      if (timeout.aborted) throw new ModelClientError('timeout', 'Meta exceeded the request deadline.');
      if (error instanceof ModelClientError) throw error;
      throw new ModelClientError('unavailable', 'Meta could not be reached.');
    }
  }
  /** A reply that parses as JSON but breaks the contract is rejected whole, never repaired. */
  const contract = <T>(accept: () => T): T => {
    try { return accept(); }
    catch (error) { if (error instanceof ModelClientError) throw error; throw new ModelClientError('malformed', 'Meta returned data that broke its contract.'); }
  };

  return {
    provider: 'meta',
    async generateWorkbookDraft(input, options) {
      // Short-response items are fixed exam wording; with no passages there is nothing to reword.
      if (!passagesFor(input.preparedDraft).length) return { provider: 'meta', raw: input.preparedDraft, meta: { model: config.modelId, durationMs: 0 } };
      const { raw, durationMs } = await completeJson({ messages: buildWorkbookMessages(input), schemaName: 'workbook_practice', schema: buildPracticeSchema(input),
        maxTokens: 400 + passagesFor(input.preparedDraft).length * 450, signal: options?.signal });
      const { draft, kept } = applyPracticeWording(input, raw);
      return { provider: 'meta', raw: draft, meta: { model: config.modelId, durationMs, kept } };
    },
    async analysePaper(input, options) {
      const { raw, durationMs } = await completeJson({ messages: paperMessages(input), schemaName: 'paper_outcomes', schema: paperSchema(input.candidates),
        maxTokens: 6000, reasoning: 'low', signal: options?.signal });
      return { provider: 'meta', items: contract(() => acceptPaperItems(raw, input.candidates)), durationMs, demo: false };
    },
    async reviewWording(input, options) {
      const { raw, durationMs } = await completeJson({ messages: reviewMessages(input), schemaName: 'wording_review', schema: reviewSchema,
        maxTokens: 800 + input.passages.length * 350, reasoning: 'low', signal: options?.signal });
      return { provider: 'meta', issues: contract(() => acceptReviewIssues(raw, input)), durationMs, demo: false };
    },
  };
}
