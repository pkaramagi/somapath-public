import type { ErrorCode } from '@somapath/shared';

/**
 * One error class for expected failures. Services throw it; the global error
 * handler (plugins/error-handler.ts) turns it into the standard envelope.
 * `message` is shown to users, so it must never contain prompts, provider
 * messages, stack traces, or secrets.
 */
export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly retryAfterSeconds?: number,
    /** For server logs only: which rule failed. Never provider text or generated content. */
    readonly reason?: string,
  ) {
    super(message);
  }
}

export const HTTP_STATUS_BY_CODE = {
  INVALID_INPUT: 400,
  NOT_FOUND: 404,
  MODEL_OUTPUT_INVALID: 422,
  RATE_LIMITED: 429,
  INTERNAL: 500,
  EXPORT_FAILED: 500,
  MODEL_UNAVAILABLE: 502,
  MODEL_TIMEOUT: 504,
} as const satisfies Record<ErrorCode, number>;
