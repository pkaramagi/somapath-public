import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMockModelClient } from './mock-model-client.ts';
import { ModelClientError } from './model-client.ts';
import { withBackup } from './create-model-client.ts';
import { withRequestDeadline } from './request-deadline.ts';

afterEach(() => vi.useRealTimers());
const input = { passages: [], grade: 'Senior 1' };

describe('one request time budget', () => {
  it('shares the remaining deadline with the backup and bounds uncooperative transports', async () => {
    vi.useFakeTimers();
    let backupSignal: AbortSignal | undefined;
    const client = withRequestDeadline(withBackup({
      ...createMockModelClient(), provider: 'meta',
      reviewWording: async () => { await new Promise((resolve) => setTimeout(resolve, 70)); throw new ModelClientError('unavailable', 'FAKE'); },
    }, { ...createMockModelClient(), reviewWording: async (_, options) => {
      backupSignal = options?.signal;
      await new Promise((resolve) => setTimeout(resolve, 70));
      return { provider: 'meta' as const, issues: [], durationMs: 1, demo: false };
    } }), 100);
    const result = expect(client.reviewWording(input)).rejects.toMatchObject({ kind: 'timeout' });
    await vi.advanceTimersByTimeAsync(100);
    await result;
    expect(backupSignal?.aborted).toBe(true);
  });
  it('skips optional notes near the deadline and retains the prepared-note path', async () => {
    vi.useFakeTimers();
    const explainMistakes = vi.fn();
    const client = withRequestDeadline({ ...createMockModelClient(), explainMistakes }, 10_000);
    await vi.advanceTimersByTimeAsync(6_000);
    await expect(client.explainMistakes?.([])).resolves.toBeUndefined();
    expect(explainMistakes).not.toHaveBeenCalled();
  });
  it('honours caller cancellation and never starts the backup after the shared deadline', async () => {
    vi.useFakeTimers();
    const controller = new AbortController();
    const backup = { ...createMockModelClient(), reviewWording: vi.fn() };
    const primary = { ...createMockModelClient(), reviewWording: async () => {
      await new Promise((resolve) => setTimeout(resolve, 70));
      throw new ModelClientError('timeout', 'FAKE');
    } };
    const client = withRequestDeadline(withBackup(primary, backup), 100);
    const result = expect(client.reviewWording(input, { signal: controller.signal })).rejects.toMatchObject({ kind: 'timeout' });
    controller.abort(); await result;
    await vi.advanceTimersByTimeAsync(100);
    expect(backup.reviewWording).not.toHaveBeenCalled();
  });
});
