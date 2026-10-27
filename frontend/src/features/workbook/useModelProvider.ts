import { useEffect, useState } from 'react';
import type { ModelProvider } from '@somapath/shared';
import { getHealth } from '../../lib/api/index.ts';

type ProviderStatus =
  | { status: 'loading' }
  | { status: 'ready'; provider: ModelProvider; available: readonly ModelProvider[] }
  | { status: 'error'; message: string };

const STORAGE_KEY = 'somapath.mode';

function savedChoice(): ModelProvider | null {
  try { const value = localStorage.getItem(STORAGE_KEY); return value === 'mock' || value === 'meta' ? value : null; } catch { return null; }
}

/**
 * The drafting mode. The server reports its default and the modes it can use; the teacher's choice
 * (remembered in this browser) wins when the server offers it. `state.provider` is the mode in use.
 */
export function useModelProvider() {
  const [server, setServer] = useState<ProviderStatus>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [choice, setChoice] = useState<ModelProvider | null>(savedChoice);
  useEffect(() => {
    const controller = new AbortController();
    void getHealth(controller.signal).then((health) => {
      if (!controller.signal.aborted) setServer({ status: 'ready', provider: health.modelProvider, available: health.availableProviders });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setServer({ status: 'error', message: error instanceof Error ? error.message : 'The generation service could not be reached.' });
    });
    return () => controller.abort();
  }, [attempt]);
  const state: ProviderStatus = server.status === 'ready' && choice && server.available.includes(choice) ? { ...server, provider: choice } : server;
  const choose = (provider: ModelProvider) => {
    setChoice(provider);
    try { localStorage.setItem(STORAGE_KEY, provider); } catch { /* The choice still applies for this visit. */ }
  };
  return { state, choose, retry: () => { setServer({ status: 'loading' }); setAttempt((value) => value + 1); } };
}
