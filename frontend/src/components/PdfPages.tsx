import { useEffect, useRef, useState, type ReactNode } from 'react';

/** pdf.js loads only when a page is first drawn. */
async function loadPdf(blob: Blob) {
  const pdfjs = await import('pdfjs-dist');
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  return pdfjs.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
}

/**
 * Shows a PDF's pages as images, exactly as they will print. Embedded PDF viewers are unreliable on
 * phones and in some browsers; drawing each page with pdf.js works everywhere. pdf.js loads only when
 * a preview is first shown.
 */
export function PdfPages({ blob, label, maxPages = 4 }: { blob: Blob; label: string; maxPages?: number }) {
  const holder = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<{ status: 'drawing' | 'done' | 'failed'; pages: number }>({ status: 'drawing', pages: 0 });
  useEffect(() => {
    let cancelled = false;
    const target = holder.current;
    if (!target) return;
    target.replaceChildren();
    void (async () => {
      try {
        const document = await loadPdf(blob);
        const count = Math.min(document.numPages, maxPages);
        for (let number = 1; number <= count && !cancelled; number++) {
          const page = await document.getPage(number);
          const width = Math.max(target.clientWidth, 280);
          const base = page.getViewport({ scale: 1 });
          const ratio = Math.min(window.devicePixelRatio || 1, 2);
          const viewport = page.getViewport({ scale: (width / base.width) * ratio });
          const canvas = window.document.createElement('canvas');
          canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
          canvas.className = 'pdf-page';
          canvas.setAttribute('role', 'img');
          canvas.setAttribute('aria-label', `${label}, page ${number} of ${document.numPages}`);
          const context = canvas.getContext('2d');
          if (!context) throw new Error('Canvas unavailable.');
          await page.render({ canvasContext: context, viewport }).promise;
          if (!cancelled) target.append(canvas);
        }
        if (!cancelled) setState({ status: 'done', pages: document.numPages });
      } catch {
        if (!cancelled) setState({ status: 'failed', pages: 0 });
      }
    })();
    return () => { cancelled = true; };
  }, [blob, label, maxPages]);
  return <div>
    {state.status === 'drawing' && <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Drawing the page…</p>}
    {state.status === 'failed' && <p className="message message-warn">The page picture could not be drawn here. Use “Open full size” to see the PDF.</p>}
    <div ref={holder} className="grid max-w-[640px] gap-3" />
    {state.status === 'done' && state.pages > maxPages && <p className="field-help">Showing {maxPages} of {state.pages} pages. Open full size to see them all.</p>}
  </div>;
}

/**
 * The first page of a PDF as a small picture, for a file card. Until it is drawn, or if drawing fails,
 * the card shows `fallback`; the thumbnail is decorative because the card names the file in words.
 */
export function PdfThumbnail({ blob, width, fallback }: { blob: Blob | null; width: number; fallback: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  // The file whose page is on the canvas; a new file shows the fallback until it is drawn.
  const [drawnFor, setDrawnFor] = useState<Blob | null>(null);
  const drawn = blob !== null && drawnFor === blob;
  useEffect(() => {
    let cancelled = false;
    const target = canvas.current;
    if (!blob || !target) return;
    void (async () => {
      try {
        const page = await (await loadPdf(blob)).getPage(1);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (width / base.width) * Math.min(Math.max(window.devicePixelRatio || 1, 2), 3) }); // At least 2x: a small page must stay sharp.
        target.width = Math.floor(viewport.width); target.height = Math.floor(viewport.height);
        const context = target.getContext('2d');
        if (!context) return;
        await page.render({ canvasContext: context, viewport }).promise;
        if (!cancelled) setDrawnFor(blob);
      } catch { /* The fallback stays. */ }
    })();
    return () => { cancelled = true; };
  }, [blob, width]);
  return <span className="block flex-none" aria-hidden="true">
    {!drawn && fallback}
    <canvas ref={canvas} className={drawn ? 'block rounded-sm border border-line shadow-sheet' : 'hidden'} style={{ width }} />
  </span>;
}
