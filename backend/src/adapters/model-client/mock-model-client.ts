import type { ModelClient } from './model-client.ts';

/** Deterministic, explicitly labelled practice; no provider key or network. */
export function createMockModelClient(): ModelClient {
  return {
    provider: 'mock',
    async generateWorkbookDraft(input) {
      return {
        provider: 'mock', raw: input.preparedDraft,
        meta: { model: 's1-prepared-sections-v5', durationMs: 0 },
      };
    },
  };
}
