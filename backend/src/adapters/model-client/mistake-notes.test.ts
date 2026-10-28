import { describe, expect, it, vi } from 'vitest';
import { createMetaModelClient } from './meta-model-client.ts';
import { loadConfig } from '../../config.ts';
import type { MistakeNoteInput } from './mistake-notes.ts';

const patterns: MistakeNoteInput[] = [{ id: 'short-1:percent-no-hundred', code: 'percent-no-hundred', wrongAnswer: '2000',
  task: { skill: 'percentage-amount', amount: 80, percent: 25, unit: 'number' } }];
describe('batched Muse mistake explanation call', () => {
  it('uses minimal reasoning and never retries even when configured to retry', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('{}', { status: 503 }));
    const client = createMetaModelClient(loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live', MODEL_MAX_RETRIES: '2' }).model, { fetch });
    await expect(client.explainMistakes?.(patterns)).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1);
    const request = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
    expect(request.reasoning_effort).toBe('minimal');
    expect(request.messages[1].content).toContain('2000');
    expect(request.messages[0].content).toContain('Never solve');
  });
});
