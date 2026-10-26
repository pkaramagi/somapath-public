import { useEffect, useState } from 'react';
import type { ModelProvider } from '@somapath/shared';
import { getHealth } from '../../lib/api/index.ts';

type ProviderStatus = { status: 'loading' } | { status: 'ready'; provider: ModelProvider } | { status: 'error'; message: string };

export function useModelProvider() {
  const [state, setState] = useState<ProviderStatus>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void getHealth(controller.signal).then((health) => {
      if (!controller.signal.aborted) setState({ status: 'ready', provider: health.modelProvider });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ status: 'error', message: error instanceof Error ? error.message : 'The generation service could not be reached.' });
    });
    return () => controller.abort();
  }, [attempt]);
  return { state, retry: () => { setState({ status: 'loading' }); setAttempt((value) => value + 1); } };
}
