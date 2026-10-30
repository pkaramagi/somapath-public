import { useEffect, useState } from 'react';
import type { ExportKind, Workbook } from '@somapath/shared';
import { PdfPages } from '../../components/PdfPages.tsx';
import { previewPdf } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import { usePrintSettings } from '../../lib/print-settings.ts';

/** The toolbar above a drawn PDF, and the photocopier filter applied to its pages. */
export const PREVIEW_TOOLBAR = 'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-control border border-line-soft bg-surface-subtle px-3 py-2';
export const PREVIEW_GRAYSCALE = '[&_.pdf-page]:[filter:grayscale(1)_contrast(1.12)]';

/** The real server-rendered PDF, drawn with PdfPages so the preview works on phones and desktop alike. */
export function PrintPreview({ workbook, kind }: { workbook: Workbook; kind: ExportKind }) {
  const { branding } = usePrintSettings();
  const [preview, setPreview] = useState<{ status: 'loading' } | { status: 'ready'; blob: Blob; url: string } | { status: 'error'; message: string }>({ status: 'loading' });
  const [grayscale, setGrayscale] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    queueMicrotask(() => { if (!controller.signal.aborted) setPreview({ status: 'loading' }); });
    void previewPdf(workbook, kind, controller.signal, branding).then((blob) => {
      if (controller.signal.aborted) return;
      url = URL.createObjectURL(blob);
      setPreview({ status: 'ready', blob, url });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) { const friendly = describeError(error); setPreview({ status: 'error', message: `${friendly.title}. ${friendly.detail}` }); }
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [workbook, kind, attempt, branding]);
  if (preview.status === 'loading') return <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Preparing the A4 preview…</p>;
  if (preview.status === 'error') return <div className="message message-error" role="alert">
    <p>{preview.message}</p>
    <button className="button secondary" onClick={() => setAttempt((value) => value + 1)}>Try preview again</button>
  </div>;
  const name = kind === 'student' ? 'student workbook' : 'answer key';
  return <div className={`grid gap-3 ${grayscale ? PREVIEW_GRAYSCALE : ''}`}>
    <div className={PREVIEW_TOOLBAR}>
      <p className="m-0 font-semibold"><a href={preview.url} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center">Open the {name} PDF in a new tab</a></p>
      <label className="switch text-sm">
        <input type="checkbox" role="switch" checked={grayscale} onChange={(event) => setGrayscale(event.target.checked)} />
        <span>Black &amp; white photocopier view</span>
      </label>
    </div>
    <PdfPages blob={preview.blob} label={kind === 'student' ? 'Student workbook preview' : 'Answer key preview'} maxPages={6} />
  </div>;
}
