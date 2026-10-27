import { useEffect, useState } from 'react';
import type { ExportKind, Workbook } from '@somapath/shared';
import { previewPdf } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';

/** The real server-rendered PDF, so the preview matches the printout exactly. */
export function PrintPreview({ workbook, kind }: { workbook: Workbook; kind: ExportKind }) {
  const [preview, setPreview] = useState<{ status: 'loading' } | { status: 'ready'; url: string } | { status: 'error'; message: string }>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    queueMicrotask(() => setPreview({ status: 'loading' }));
    void previewPdf(workbook, kind, controller.signal).then((blob) => {
      url = URL.createObjectURL(blob);
      setPreview({ status: 'ready', url });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) { const friendly = describeError(error); setPreview({ status: 'error', message: `${friendly.title}. ${friendly.detail}` }); }
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [workbook, kind]);
  if (preview.status === 'loading') return <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Preparing the A4 preview…</p>;
  if (preview.status === 'error') return <p className="message message-error" role="alert">{preview.message}</p>;
  const name = kind === 'student' ? 'student workbook' : 'answer key';
  // A whole A4 page in a phone-width frame is too small to read, so small screens get a link to open the
  // PDF full size (with pinch zoom) instead of the embedded frame.
  return <>
    <p className="pdf-open"><a href={preview.url} target="_blank" rel="noopener">Open the {name} PDF in a new tab</a><small className="narrow-only">The page is too small to read here on a phone. Open it to read at full size.</small></p>
    <iframe className="pdf-frame" title={kind === 'student' ? 'Student workbook preview' : 'Answer key preview'} src={preview.url} />
  </>;
}
