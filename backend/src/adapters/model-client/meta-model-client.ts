import {
  LessonPlanSchema, lessonReferences, STORY_SCENE_PROMPT_VERSION, StorySceneDescriptionSchema,
  TermPlanSchema, ZAMBIA_ECE_PROMPT_VERSION, ZAMBIA_ECE_WORDING_PROMPT_VERSION,
} from '@somapath/shared';
import { setTimeout as delay } from 'node:timers/promises';
import { z } from 'zod';
import { termPlanMessages } from './term-plan-prompt.ts';
import { TermTestBlueprintSchema } from '@somapath/shared';
import { termTestMessages } from './term-test-prompt.ts';
import type { Config } from '../../config.ts';
import { ModelClientError, type ModelClient, type ModelClientErrorKind } from './model-client.ts';
import { buildPracticeSchema, buildWorkbookMessages, applyPracticeWording, passagesFor } from './workbook-prompt.ts';
import { acceptEnglishItems, buildEnglishMessages, buildEnglishSchema, isEnglishInput } from './english-authoring.ts';
import { acceptAuthoredItems, authoredActivities, buildAuthoringMessages, buildAuthoringSchema, withoutAuthored } from './item-authoring.ts';
import { acceptPaperItems, acceptReviewIssues, paperMessages, paperSchema, reviewMessages, reviewSchema } from './muse-prompts.ts';
import { mistakeNoteMessages, MistakeNotesReplySchema } from './mistake-notes.ts';
import { buildStorySceneMessages } from './story-scene.ts';
import { buildZambiaEceMuseMessages, buildZambiaEceMuseResponseSchema, buildZambiaEceWordingMessages, buildZambiaEceWordingSchema } from './zambia-ece-authoring.ts';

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
  reasoning?: string; signal?: AbortSignal | undefined; maxRetries?: number;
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
      max_completion_tokens: Math.min(config.maxOutputTokens, request.maxTokens + config.reasoningHeadroom),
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
          if (!transient || attempt >= (request.maxRetries ?? config.maxRetries) || waitMs > MAX_RETRY_WAIT_MS || Date.now() + waitMs >= started + config.timeoutMs) throw failure;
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
    async planTermTest(input, options) {
      const result = await completeJson({ messages: termTestMessages(input), schemaName: 'term_test_blueprint_v1', schema: TermTestBlueprintSchema,
        maxTokens: 400 + input.settings.itemCount * 250, reasoning: 'minimal', maxRetries: 0, signal: options?.signal });
      options?.onModel?.(config.modelId);
      return result.raw;
    },
    async explainMistakes(patterns, options) {
      const result = await completeJson({ messages: mistakeNoteMessages(patterns), schemaName: 'mistake_notes',
        schema: MistakeNotesReplySchema, maxTokens: 250 + patterns.length * 100, reasoning: 'minimal', maxRetries: 0, signal: options?.signal });
      options?.onModel?.(config.modelId);
      return result.raw;
    },
    // 2,000 output tokens: Muse Spark spent 248 tokens reasoning at 'minimal' on a short story (live, 29 October); longer stories need more.
    async describeStoryScene(input, options) {
      const result = await completeJson({ messages: buildStorySceneMessages(input), schemaName: STORY_SCENE_PROMPT_VERSION,
        schema: StorySceneDescriptionSchema, maxTokens: 2000, reasoning: 'minimal', maxRetries: 0, signal: options?.signal });
      return result.raw;
    },
    async draftLessonPlan(workbook, options) {
      const { raw } = await completeJson({ schemaName: 'lesson_plan', schema: LessonPlanSchema,
        maxTokens: 1800, reasoning: 'minimal', maxRetries: 0, signal: options?.signal,
        messages: [
          { role: 'system', content: 'Draft teacher instructions for one 40-minute lesson using only this workbook. Return the five stages in schema order. Code assigns 5,10,10,10,5 minutes; do not write times. Each text is 10–400 characters. Use British English. No answers, URLs, personal names or learner data. Refer to items using exact labels from references. Numbers may only come from the referenced item or assigned times. Use the worked example for Teach, startingPoint for Starter, summary for Plenary. Materials: at most five short lines. Differentiation: support and earlyFinishers. Never write official outcome wording or a header.' },
          { role: 'user', content: JSON.stringify({ guide: workbook.guide, references: lessonReferences(workbook).map(({ label, activity, questions }) => ({ label, situation: activity.situation, questions: questions.map((q) => ({ ...q, expectedAnswer: undefined, assessmentGuide: undefined })) })) }) },
        ] });
      options?.onModel?.(config.modelId);
      return raw;
    },
    async planTerm(input, options) {
      const lessons = input.catalogue.topics.reduce((total, topic) => total + (topic.plannedPeriods ?? 0), 0);
      const result = await completeJson({ messages: termPlanMessages(input), schemaName: 'term_plan_v1', schema: TermPlanSchema,
        maxTokens: 500 + lessons * 140, reasoning: 'minimal', maxRetries: 0, signal: options?.signal });
      options?.onModel?.(config.modelId);
      return result.raw;
    },
    async generateWorkbookDraft(input, options) {
      // English: Muse writes the short items and writing tasks, which the studio checks; nothing is reworded.
      if (isEnglishInput(input)) {
        const count = input.preparedDraft.activities.filter((activity) => activity.section === 'short' || activity.section === 'extended')
          .reduce((total, activity) => total + (activity.section === 'short' ? activity.questions.length : 4), 0);
        if (!count) return { provider: 'meta', raw: input.preparedDraft, meta: { model: config.modelId, durationMs: 0 } };
        const started = Date.now();
        try {
          const { raw, durationMs } = await completeJson({ messages: buildEnglishMessages(input), schemaName: 'english_items', schema: buildEnglishSchema(input),
            maxTokens: 1500 + count * 700, reasoning: 'low', signal: options?.signal });
          const { draft, kept, authored } = contract(() => acceptEnglishItems(input, raw));
          return { provider: 'meta', raw: draft, meta: { model: config.modelId, durationMs, kept, authored } };
        } catch (error) {
          // An unusable reply keeps every prepared item, each labelled, so the draft still arrives.
          if (!(error instanceof ModelClientError) || !['malformed', 'truncated', 'refused'].includes(error.kind)) throw error;
          const kept = input.preparedDraft.activities.flatMap((activity) => activity.section === 'short' ? activity.questions.map((question) => question.id)
            : activity.section === 'extended' ? [activity.id] : []).map((id) => ({ id, kind: 'english-item', rule: `Muse's item reply was unusable (${error.kind})` }));
          return { provider: 'meta', raw: input.preparedDraft, meta: { model: config.modelId, durationMs: Date.now() - started, kept, authored: [] } };
        }
      }
      // Muse writes the extended items (checked here) and rewords the other teaching passages, in parallel.
      const targets = authoredActivities(input);
      const authoredIds = new Set(targets.map((activity) => activity.id));
      const rewordInput = { ...input, preparedDraft: withoutAuthored(input.preparedDraft, authoredIds) };
      const started = Date.now();
      const [wording, authoring] = await Promise.all([
        // Short-response items are fixed exam wording; with no passages there is nothing to reword.
        passagesFor(rewordInput.preparedDraft).length
          ? completeJson({ messages: buildWorkbookMessages(rewordInput), schemaName: 'workbook_practice', schema: buildPracticeSchema(rewordInput),
            maxTokens: 400 + passagesFor(rewordInput.preparedDraft).length * 450, signal: options?.signal })
            .then(({ raw }) => applyPracticeWording(rewordInput, raw))
          : Promise.resolve({ draft: rewordInput.preparedDraft, kept: [] }),
        targets.length
          ? completeJson({ messages: buildAuthoringMessages(input), schemaName: 'extended_items', schema: buildAuthoringSchema(input),
            maxTokens: 1500 + targets.length * 2500, reasoning: 'low', signal: options?.signal })
            .then(({ raw }) => contract(() => acceptAuthoredItems(input, raw)))
            // An unusable item reply keeps every prepared item, each labelled, so the draft still arrives.
            .catch((error: unknown) => {
              if (!(error instanceof ModelClientError) || !['malformed', 'truncated', 'refused'].includes(error.kind)) throw error;
              return { activities: new Map(), rejected: targets.map((activity) => ({ id: activity.id, rule: `Muse's item reply was unusable (${error.kind})` })) };
            })
          : Promise.resolve(null),
      ]);
      const reworded = new Map(wording.draft.activities.map((activity) => [activity.id, activity]));
      const activities = input.preparedDraft.activities.map((activity) => authoring?.activities.get(activity.id) ?? reworded.get(activity.id) ?? activity);
      // An item that failed its checks keeps the prepared item, which is reported like a kept passage.
      const kept = [...wording.kept, ...(authoring?.rejected ?? []).map((item) => ({ id: item.id, kind: 'extended-item', rule: item.rule }))];
      return { provider: 'meta', raw: { ...input.preparedDraft, activities },
        meta: { model: config.modelId, durationMs: Date.now() - started, kept, checkedPassages: passagesFor(rewordInput.preparedDraft).filter((passage) => !wording.kept.some((entry) => entry.id === passage.id)).map((passage) => passage.id), authored: [...(authoring?.activities.keys() ?? [])] } };
    },
    async generateZambiaEcePack(input, options) {
      const wording = input.mode === 'wording';
      const { raw, durationMs } = await completeJson({
        messages: wording ? buildZambiaEceWordingMessages(input) : buildZambiaEceMuseMessages(input),
        schemaName: wording ? ZAMBIA_ECE_WORDING_PROMPT_VERSION : ZAMBIA_ECE_PROMPT_VERSION,
        schema: wording ? buildZambiaEceWordingSchema(input) : buildZambiaEceMuseResponseSchema(input),
        maxTokens: 1800,
        reasoning: 'minimal',
        maxRetries: 0,
        signal: options?.signal,
      });
      return { provider: 'meta', raw, meta: { model: config.modelId, durationMs, demo: false } };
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
