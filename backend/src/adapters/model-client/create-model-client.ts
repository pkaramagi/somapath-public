import { withRequestDeadline } from './request-deadline.ts';
import type { Config } from '../../config.ts';
import { createMockModelClient } from './mock-model-client.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import { ModelClientError, type ModelClient } from './model-client.ts';

/** Service failures, where the other Muse host may still answer. A reply that breaks a rule is not one of them. */
const BACKUP_KINDS = new Set<ModelClientError['kind']>(['unavailable', 'timeout', 'rate_limited', 'auth', 'billing']);

/** The model settings for the open Muse model on Baseten. */
function basetenConfig(modelConfig: Config['model']): Config['model'] {
  const baseten = modelConfig.baseten!;
  return { ...modelConfig, apiKey: baseten.apiKey, baseUrl: baseten.baseUrl, modelId: baseten.modelId, reasoningEffort: baseten.reasoningEffort, reasoningHeadroom: baseten.reasoningHeadroom };
}

/**
 * Meta first, Baseten as the backup. Both serve Muse, so the backup is the same model family, not a substitute:
 * it runs only when Meta's service fails, every reply passes the same checks, and the reply names the model that
 * wrote it (a workbook keeps it in `model`, so the teacher sees "open Muse model on Baseten").
 */
export function withBackup(primary: ModelClient, backup: ModelClient, onBackup?: (reason: string) => void): ModelClient {
  async function run<T>(call: (client: ModelClient) => Promise<T>, signal?: AbortSignal): Promise<T> {
    try { return await call(primary); }
    catch (error) {
      if (!(error instanceof ModelClientError) || !BACKUP_KINDS.has(error.kind)) throw error;
      if (signal?.aborted) throw error;
      onBackup?.(error.kind);
      return call(backup);
    }
  }
  const combined: ModelClient = {
    provider: 'meta',
    draftLessonPlan: (workbook, options) => run((client) => client.draftLessonPlan(workbook, options), options?.signal),
    planTerm: (input, options) => run((client) => client.planTerm(input, options), options?.signal),
    planTermTest: (input, options) => run((client) => client.planTermTest(input, options), options?.signal),
    generateWorkbookDraft: (input, options) => run((client) => client.generateWorkbookDraft(input, options), options?.signal),
    generateZambiaEcePack: (input, options) => run((client) => client.generateZambiaEcePack(input, options), options?.signal),
    analysePaper: (input, options) => run((client) => client.analysePaper(input, options), options?.signal),
    explainMistakes: (patterns, options) => run(async (client) => client.explainMistakes ? client.explainMistakes(patterns, options) : undefined, options?.signal),
    describeStoryScene: (input, options) => run(async (client) => client.describeStoryScene ? client.describeStoryScene(input, options) : undefined, options?.signal),
    reviewWording: (input, options) => run((client) => client.reviewWording(input, options), options?.signal),
  };
  return {
    ...combined,
    draftLessonPlan: (input, options) => withRequestDeadline(combined).draftLessonPlan(input, options),
    planTerm: (input, options) => withRequestDeadline(combined).planTerm(input, options),
    planTermTest: (input, options) => withRequestDeadline(combined).planTermTest(input, options),
    generateWorkbookDraft: (input, options) => withRequestDeadline(combined).generateWorkbookDraft(input, options),
    generateZambiaEcePack: (input, options) => withRequestDeadline(combined).generateZambiaEcePack(input, options),
    analysePaper: (input, options) => withRequestDeadline(combined).analysePaper(input, options),
    reviewWording: (input, options) => withRequestDeadline(combined).reviewWording(input, options),
    describeStoryScene: (input, options) => withRequestDeadline(combined).describeStoryScene?.(input, options) ?? Promise.resolve(undefined),
    explainMistakes: (input, options) => withRequestDeadline(combined).explainMistakes?.(input, options) ?? Promise.resolve(undefined),
  };
}

/**
 * The one place that decides mock vs live. Never falls back silently: if live mode is configured but
 * unavailable, startup fails. With both Muse hosts set, Meta answers first and Baseten is the labelled backup;
 * with only a Baseten key, Baseten answers.
 */
export function createModelClient(modelConfig: Config['model'], onBackup?: (reason: string) => void): ModelClient {
  switch (modelConfig.provider) {
    case 'mock':
      return createMockModelClient();
    case 'meta': {
      if (!modelConfig.apiKey) return createMetaModelClient(basetenConfig(modelConfig));
      const meta = createMetaModelClient(modelConfig);
      return modelConfig.baseten ? withBackup(meta, createMetaModelClient(basetenConfig(modelConfig)), onBackup) : meta;
    }
    default: {
      const exhaustive: never = modelConfig.provider;
      return exhaustive;
    }
  }
}
