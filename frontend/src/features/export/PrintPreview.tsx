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
  return <iframe className="pdf-frame" title={kind === 'student' ? 'Student workbook preview' : 'Answer key preview'} src={preview.url} />;
}
