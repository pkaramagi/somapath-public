import { useEffect, useState } from 'react';
import type { Workbook } from '@somapath/shared';
import { previewPdf } from '../../lib/api/index.ts';

export function PrintPreview({ workbook }: { workbook: Workbook }) {
  const [preview, setPreview] = useState<{ status: 'loading' } | { status: 'ready'; url: string } | { status: 'error'; message: string }>({ status: 'loading' });
  useEffect(() => {
    const controller = new AbortController();
    let url: string | undefined;
    void previewPdf(workbook, controller.signal).then((blob) => {
      url = URL.createObjectURL(blob);
      setPreview({ status: 'ready', url });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setPreview({ status: 'error', message: error instanceof Error ? error.message : 'The preview could not be prepared.' });
    });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [workbook]);
  if (preview.status === 'loading') return <div className="empty-sheet" role="status">Preparing your A4 PDF preview…</div>;
  if (preview.status === 'error') return <div className="notice error" role="alert">{preview.message}</div>;
  return <div className="print-preview"><p>This is the actual student PDF layout. Practice answers are in a separate download.</p><iframe title="Student workbook PDF preview" src={preview.url} /></div>;
}
