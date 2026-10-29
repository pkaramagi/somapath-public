import { describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../config.ts';
import { createMockModelClient } from './mock-model-client.ts';
import { createModelClient, withBackup } from './create-model-client.ts';
import type { ReviewWordingRequest } from '@somapath/shared';
import { ModelClientError, type ModelClient } from './model-client.ts';

const failing = (kind: ModelClientError['kind']): ModelClient => ({ ...createMockModelClient(), provider: 'meta',
  reviewWording: vi.fn().mockRejectedValue(new ModelClientError(kind, 'test failure')) });

describe('Muse hosts', () => {
  const input: ReviewWordingRequest = { passages: [{ id: 'guided-q1', text: 'Okello counts 33 bags of coffee in Gulu.' }], grade: 'Senior 1' };
  it('asks Baseten once when Meta is down, busy or slow, and says why', async () => {
    for (const kind of ['unavailable', 'timeout', 'rate_limited', 'auth', 'billing'] as const) {
      const backup = { ...createMockModelClient(), reviewWording: vi.fn().mockResolvedValue({ suggestions: [] }) };
      const onBackup = vi.fn();
      await expect(withBackup(failing(kind), backup, onBackup).reviewWording(input)).resolves.toEqual({ suggestions: [] });
      expect(backup.reviewWording).toHaveBeenCalledTimes(1);
      expect(onBackup).toHaveBeenCalledWith(kind);
    }
  });

  it('does not use the backup when Meta answered but the reply broke a rule', async () => {
    for (const kind of ['malformed', 'truncated', 'refused', 'bad_request'] as const) {
      const backup = { ...createMockModelClient(), reviewWording: vi.fn() };
      await expect(withBackup(failing(kind), backup).reviewWording(input)).rejects.toMatchObject({ kind });
      expect(backup.reviewWording).not.toHaveBeenCalled();
    }
  });

  it('reads the Baseten key under either name and uses Baseten alone when no Meta key is set', () => {
    for (const name of ['BASETEN_API_KEY', 'BASTENX_API_KEY']) {
      const config = loadConfig({ MODEL_PROVIDER: 'meta', [name]: 'test-baseten-key' }).model;
      expect(config.baseten).toMatchObject({ baseUrl: 'https://inference.baseten.co/v1', modelId: 'meta-models/muse-spark-open-1026', reasoningHeadroom: 2000 });
      expect(createModelClient(config).provider).toBe('meta');
    }
    expect(() => loadConfig({ MODEL_PROVIDER: 'meta' })).toThrow();
  });
});

describe('the request deadline wrapper', () => {
  it('keeps every model call a client offers, including the optional story-scene description', async () => {
    const { withRequestDeadline } = await import('./request-deadline.ts');
    const describeStoryScene = vi.fn().mockResolvedValue({ setting: 'a market stall' });
    const wrapped = withRequestDeadline({ ...createMockModelClient(), provider: 'meta', describeStoryScene });
    await expect(wrapped.describeStoryScene?.({} as never)).resolves.toEqual({ setting: 'a market stall' });
    expect(withRequestDeadline(createMockModelClient()).describeStoryScene).toBeUndefined();
  });
});
