import { useEffect, useState } from 'react';
import type { ZambiaEcePack, ZambiaEcePreviewPart } from '@somapath/shared';
import { previewZambiaEcePdf } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import { PdfPages } from '../../components/PdfPages.tsx';
import { PREVIEW_TOOLBAR } from '../export/PrintPreview.tsx';
import { pageName } from './pack-pages.ts';
import { usePrintSettings } from '../../lib/print-settings.ts';

/** The printed page as pictures, with a link to open the PDF full size and the colour choice, shared with Print. */
export function ZambiaEcePdfPreview({ pack, part, colour, onColour, showColourChoice = true }: { pack: ZambiaEcePack; part: ZambiaEcePreviewPart; colour: boolean; onColour: (colour: boolean) => void; showColourChoice?: boolean }) {
  const { branding } = usePrintSettings();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ status: 'loading' } | { status: 'ready'; blob: Blob; url: string } | { status: 'error'; message: string }>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    queueMicrotask(() => { if (!controller.signal.aborted) setState({ status: 'loading' }); });
    void previewZambiaEcePdf(pack, part, controller.signal, colour, branding).then((blob) => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob); setState({ status: 'ready', blob, url });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) { const friendly = describeError(error); setState({ status: 'error', message: `${friendly.title}. ${friendly.detail}` }); }
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [pack, part, colour, branding, attempt]);
  if (state.status === 'loading') return <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Preparing the page…</p>;
  if (state.status === 'error') return <div className="message message-error" role="alert"><p>{state.message} Your edits are still here.</p><button type="button" className="button secondary" onClick={() => setAttempt((value) => value + 1)}>Try preview again</button></div>;
  return <div className="grid gap-2">
    <div className={PREVIEW_TOOLBAR}>
      <p className="m-0 font-semibold"><a href={state.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center">Open full size<span className="sr-only">: {pageName(part).toLowerCase()}</span></a></p>
      {showColourChoice && <label className="switch text-sm">
        <input type="checkbox" role="switch" checked={colour} onChange={(event) => onColour(event.target.checked)} />
        <span>Pictures in colour</span>
      </label>}
    </div>
    <PdfPages blob={state.blob} label={pageName(part)} />
  </div>;
}
