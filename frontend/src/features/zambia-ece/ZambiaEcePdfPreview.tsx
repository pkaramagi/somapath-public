import { useEffect, useState } from 'react';
import type { ZambiaEcePack, ZambiaEcePart } from '@somapath/shared';
import { previewZambiaEcePdf } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';

const NAMES: Record<ZambiaEcePart, string> = {
  'teacher-card': 'teacher activity card',
  'learner-sheet': 'learner picture sheet',
  'observation-checklist': 'observation checklist',
  'parent-take-home': 'parent take-home page',
};

export function ZambiaEcePdfPreview({ pack, part }: { pack: ZambiaEcePack; part: ZambiaEcePart }) {
  const [state, setState] = useState<{ status: 'loading' } | { status: 'ready'; url: string } | { status: 'error'; message: string }>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    queueMicrotask(() => setState({ status: 'loading' }));
    void previewZambiaEcePdf(pack, part, controller.signal).then((blob) => {
      url = URL.createObjectURL(blob); setState({ status: 'ready', url });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) { const friendly = describeError(error); setState({ status: 'error', message: `${friendly.title}. ${friendly.detail}` }); }
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [pack, part]);
  if (state.status === 'loading') return <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Preparing the A4 preview…</p>;
  if (state.status === 'error') return <p className="message message-error" role="alert">{state.message} Your edits are still here.</p>;
  return <>
    <p className="pdf-open"><a href={state.url} target="_blank" rel="noopener">Open the {NAMES[part]} PDF in a new tab</a><small className="narrow-only">Open the PDF to read it full size on a phone.</small></p>
    <iframe className="pdf-frame" title={`${NAMES[part]} preview`} src={state.url} />
  </>;
}
