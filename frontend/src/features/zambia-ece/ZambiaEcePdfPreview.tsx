import { useEffect, useState } from 'react';
import type { ZambiaEcePack, ZambiaEcePart } from '@somapath/shared';
import { previewZambiaEcePdf } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import { PdfPages } from '../../components/PdfPages.tsx';
import { PREVIEW_GRAYSCALE, PREVIEW_TOOLBAR } from '../export/PrintPreview.tsx';
import { pageName } from './pack-pages.ts';

/** The printed page as pictures, with a link to open the PDF full size and a B&W photocopier toggle. */
export function ZambiaEcePdfPreview({ pack, part }: { pack: ZambiaEcePack; part: ZambiaEcePart }) {
  const [state, setState] = useState<{ status: 'loading' } | { status: 'ready'; blob: Blob; url: string } | { status: 'error'; message: string }>({ status: 'loading' });
  const [grayscale, setGrayscale] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    queueMicrotask(() => setState({ status: 'loading' }));
    void previewZambiaEcePdf(pack, part, controller.signal).then((blob) => {
      url = URL.createObjectURL(blob); setState({ status: 'ready', blob, url });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) { const friendly = describeError(error); setState({ status: 'error', message: `${friendly.title}. ${friendly.detail}` }); }
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [pack, part]);
  if (state.status === 'loading') return <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Preparing the page…</p>;
  if (state.status === 'error') return <p className="message message-error" role="alert">{state.message} Your edits are still here.</p>;
  return <div className={`grid gap-2 ${grayscale ? PREVIEW_GRAYSCALE : ''}`}>
    <div className={PREVIEW_TOOLBAR}>
      <p className="m-0 font-semibold"><a href={state.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center">Open full size<span className="sr-only">: {pageName(part).toLowerCase()}</span></a></p>
      <label className="switch text-sm">
        <input type="checkbox" role="switch" checked={grayscale} onChange={(event) => setGrayscale(event.target.checked)} />
        <span>Black &amp; white photocopier view</span>
      </label>
    </div>
    <PdfPages blob={state.blob} label={pageName(part)} />
  </div>;
}
