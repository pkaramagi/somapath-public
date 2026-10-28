import { useState } from 'react';
import { hasPictureSheet, zambiaEcePackFilename, type ZambiaEceExportPart } from '@somapath/shared';
import { Icon } from '../../components/Icon.tsx';
import { downloadBlob, exportZambiaEcePdf } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import type { ZambiaEceDraft } from './zambia-ece-session.ts';
import { packPages, pageName } from './pack-pages.ts';

const CHECKS = [
  'I have not written any child’s name or private information in the pack.',
  'I understand that this pack practises only part of the competence.',
] as const;

export function ZambiaEceExportStep({ draft, onBackToReview }: { draft: ZambiaEceDraft; onBackToReview: () => void }) {
  const [checks, setChecks] = useState(CHECKS.map(() => false));
  const [status, setStatus] = useState<{ part: ZambiaEceExportPart; state: 'working' | 'done' | 'failed'; message: string } | null>(null);
  const ready = checks.every(Boolean) && draft.reviewSigned;
  const blocked = !draft.reviewSigned ? 'Go back to Review and tick the sign-off first.' : !checks.every(Boolean) ? 'Tick both boxes above to download.' : null;
  const name = (part: ZambiaEceExportPart) => part === 'whole-pack' ? 'Whole pack' : pageName(part);
  const download = async (part: ZambiaEceExportPart) => {
    if (!ready) return;
    const controller = new AbortController(); setStatus({ part, state: 'working', message: `Preparing the ${name(part).toLowerCase()}…` });
    try {
      const pack = { ...draft.pack, reviewed: true };
      const blob = await exportZambiaEcePdf(pack, part, controller.signal);
      downloadBlob(blob, zambiaEcePackFilename(pack, part));
      setStatus({ part, state: 'done', message: `${name(part)} downloaded.` });
    } catch (error) {
      const friendly = describeError(error);
      setStatus({ part, state: 'failed', message: `${friendly.title}. ${friendly.detail} Your changes are still here.` });
    }
  };
  const busy = status?.state === 'working';
  const pages = packPages(hasPictureSheet(draft.pack));
  return <div>
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Export</h1><p>Download the pack and print it on A4 paper. There are no answers or marks for this age.</p></div>
    {!draft.reviewSigned && <p className="message message-warn">The pack has changed since you signed it off. <button className="button quiet" onClick={onBackToReview}>Go back to Review</button></p>}
    <section className="panel" aria-labelledby="ece-export-checklist">
      <h2 id="ece-export-checklist" className="mb-2">Before you print</h2>
      <div className="grid gap-1">{CHECKS.map((label, index) => <label key={label} className="check-field"><input type="checkbox" checked={checks[index]} onChange={(event) => setChecks(checks.map((value, itemIndex) => itemIndex === index ? event.target.checked : value))} /><span>{label}</span></label>)}</div>
    </section>
    <section className="panel grid justify-items-start gap-3 max-xs:justify-items-stretch" aria-labelledby="ece-download-heading">
      <h2 id="ece-download-heading">Download</h2>
      <button className="button primary min-h-14 px-6 text-md max-xs:w-full" disabled={!ready || busy} aria-describedby="download-reason" onClick={() => void download('whole-pack')}>
        <Icon name="download" />Download the whole pack</button>
      <p className="field-help m-0">All {pages.length} pages in one PDF, in print order. Or download one page at a time:</p>
      <div className="flex flex-wrap gap-2 max-xs:grid">{pages.map(({ part, name: pageLabel }) => <button key={part} className="button secondary" disabled={!ready || busy} aria-describedby="download-reason" onClick={() => void download(part)}>
        <Icon name="download" />{pageLabel}</button>)}</div>
      <p id="download-reason" role="status" className={blocked ? 'field-help m-0' : status ? `message message-${status.state === 'failed' ? 'error' : status.state === 'done' ? 'success' : 'info'}` : 'sr-only'}>{blocked ?? status?.message ?? ''}</p>
    </section>
  </div>;
}
