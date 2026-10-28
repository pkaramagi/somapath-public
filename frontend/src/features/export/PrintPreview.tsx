import { useEffect, useState } from 'react';
import type { ExportKind, Workbook } from '@somapath/shared';
import { PdfPages } from '../../components/PdfPages.tsx';
import { previewPdf } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';

/** The real server-rendered PDF, drawn with PdfPages so the preview works on phones and desktop alike. */
export function PrintPreview({ workbook, kind }: { workbook: Workbook; kind: ExportKind }) {
  const [preview, setPreview] = useState<{ status: 'loading' } | { status: 'ready'; blob: Blob; url: string } | { status: 'error'; message: string }>({ status: 'loading' });
  const [grayscale, setGrayscale] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    queueMicrotask(() => setPreview({ status: 'loading' }));
    void previewPdf(workbook, kind, controller.signal).then((blob) => {
      url = URL.createObjectURL(blob);
      setPreview({ status: 'ready', blob, url });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) { const friendly = describeError(error); setPreview({ status: 'error', message: `${friendly.title}. ${friendly.detail}` }); }
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [workbook, kind]);
  if (preview.status === 'loading') return <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Preparing the A4 preview…</p>;
  if (preview.status === 'error') return <p className="message message-error" role="alert">{preview.message}</p>;
  const name = kind === 'student' ? 'student workbook' : 'answer key';
  return <div className={`uganda-print-preview${grayscale ? ' preview-grayscale' : ''}`}>
    <div className="preview-toolbar">
      <p className="pdf-open"><a href={preview.url} target="_blank" rel="noopener">Open the {name} PDF in a new tab</a></p>
      <label className="switch preview-bw-toggle">
        <input type="checkbox" role="switch" checked={grayscale} onChange={(event) => setGrayscale(event.target.checked)} />
        <span>Black &amp; white photocopier view</span>
      </label>
    </div>
    <PdfPages blob={preview.blob} label={kind === 'student' ? 'Student workbook preview' : 'Answer key preview'} maxPages={6} />
  </div>;
}
