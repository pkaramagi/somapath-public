import type { ModelProvider, WorkbookDraft } from '@somapath/shared';
import type { PracticeContext } from '../../content/types.ts';

/**
 * Provider-neutral contract for the language model. Services depend on this,
 * never on an SDK. Only the minimum data needed is sent: no names, no user IDs,
 * no child data.
 */
export interface WorkbookGenerationInput extends PracticeContext {
  preparedDraft: WorkbookDraft;
  requiredPhrases?: Readonly<Record<string, readonly string[]>>;
}

export interface ModelDraft {
  provider: ModelProvider;
  /** Untrusted until the domain schema accepts it. */
  raw: unknown;
  meta: { model: string; durationMs: number };
}

export interface ModelClient {
  readonly provider: ModelProvider;
  generateWorkbookDraft(input: WorkbookGenerationInput, options?: { signal?: AbortSignal }): Promise<ModelDraft>;
}

export const MODEL_CLIENT_ERROR_KINDS = [
  'rate_limited',
  'unavailable',
  'timeout',
  'auth',
  'billing',
  'bad_request',
  'truncated',
  'refused',
  'malformed',
] as const;
export type ModelClientErrorKind = (typeof MODEL_CLIENT_ERROR_KINDS)[number];

/** Thrown by adapters. `message` is for logs only and is never sent to clients. */
export class ModelClientError extends Error {
  override readonly name = 'ModelClientError';

  constructor(
    readonly kind: ModelClientErrorKind,
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
  }
}
