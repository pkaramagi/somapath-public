import { useEffect, useState } from 'react';
import type { CurriculumCatalogue } from '@somapath/shared';
import { listObjectives } from '../../lib/api/index.ts';

export function useCurriculum() {
  const [catalogue, setCatalogue] = useState<
    { status: 'loading' } | ({ status: 'ready' } & CurriculumCatalogue) | { status: 'error'; message: string }
  >({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void listObjectives(controller.signal).then((data) => { if (!controller.signal.aborted) setCatalogue({ status: 'ready', ...data }); }).catch((error: unknown) => {
      if (!controller.signal.aborted) setCatalogue({ status: 'error', message: error instanceof Error ? error.message : 'The curriculum could not be loaded.' });
    });
    return () => controller.abort();
  }, [attempt]);
  return { catalogue, retry: () => { setCatalogue({ status: 'loading' }); setAttempt((value) => value + 1); } };
}
