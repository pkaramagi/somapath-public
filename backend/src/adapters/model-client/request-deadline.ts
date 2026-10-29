import { ModelClientError, type ModelClient, type ModelRequestOptions } from './model-client.ts';

export const MODEL_REQUEST_BUDGET_MS = 90_000;
export const OPTIONAL_NOTES_MIN_REMAINING_MS = 5_000;
const OPTIONAL_NOTES_BUDGET_MS = 8_000;

/** Includes time spent reading responses; even an uncooperative fake cannot extend the caller's deadline. */
export async function withinModelDeadline<T>(signal: AbortSignal, work: () => Promise<T>): Promise<T> {
  if (signal.aborted) throw new ModelClientError('timeout', 'The overall model request deadline was reached.');
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(new ModelClientError('timeout', 'The overall model request deadline was reached.'));
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve().then(work).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

/** Create once per HTTP request, not once per host or optional note call. No shared mutable host state. */
export function withRequestDeadline(client: ModelClient, budgetMs = MODEL_REQUEST_BUDGET_MS): ModelClient {
  const deadline = Date.now() + budgetMs;
  const timeout = AbortSignal.timeout(budgetMs);
  const optionsFor = (options?: ModelRequestOptions): ModelRequestOptions => ({
    ...options, signal: options?.signal ? AbortSignal.any([timeout, options.signal]) : timeout,
  });
  const run = <T>(options: ModelRequestOptions | undefined, work: (options: ModelRequestOptions) => Promise<T>) => {
    const scoped = optionsFor(options);
    return withinModelDeadline(scoped.signal ?? timeout, () => work(scoped));
  };
  return {
    provider: client.provider,
    draftLessonPlan: (input, options) => run(options, (scope) => client.draftLessonPlan(input, scope)),
    planTerm: (input, options) => run(options, (scope) => client.planTerm(input, scope)),
    planTermTest: (input, options) => run(options, (scope) => client.planTermTest(input, scope)),
    generateWorkbookDraft: (input, options) => run(options, (scope) => client.generateWorkbookDraft(input, scope)),
    generateZambiaEcePack: (input, options) => run(options, (scope) => client.generateZambiaEcePack(input, scope)),
    analysePaper: (input, options) => run(options, (scope) => client.analysePaper(input, scope)),
    reviewWording: (input, options) => run(options, (scope) => client.reviewWording(input, scope)),
    // Optional: only live clients describe story scenes for pictures; a missing method stays missing, never a stub.
    ...(client.describeStoryScene ? { describeStoryScene: (input: Parameters<NonNullable<ModelClient['describeStoryScene']>>[0], options?: ModelRequestOptions) => run(options, (scope) => client.describeStoryScene!(input, scope)) } : {}),
    explainMistakes: async (input, options) => {
      if (!client.explainMistakes || deadline - Date.now() < OPTIONAL_NOTES_MIN_REMAINING_MS) return undefined;
      const signal = AbortSignal.any([optionsFor(options).signal ?? timeout, AbortSignal.timeout(OPTIONAL_NOTES_BUDGET_MS)]);
      return withinModelDeadline(signal, async () => client.explainMistakes?.(input, { ...options, signal }));
    },
  };
}
