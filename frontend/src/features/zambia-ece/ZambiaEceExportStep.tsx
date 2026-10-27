import { useState } from 'react';
import { zambiaEcePackFilename, type ZambiaEcePart } from '@somapath/shared';
import { Icon } from '../../components/Icon.tsx';
import { downloadBlob, exportZambiaEcePdf } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import type { ZambiaEceDraft } from './zambia-ece-session.ts';
import { ZambiaEcePdfPreview } from './ZambiaEcePdfPreview.tsx';

const PARTS: Array<{ part: ZambiaEcePart; label: string; help: string }> = [
  { part: 'teacher-card', label: 'Teacher activity card', help: 'Materials, steps, spoken prompts and read-aloud story.' },
  { part: 'learner-sheet', label: 'Learner picture sheet', help: 'Large checked pictures and numerals. No answers.' },
  { part: 'observation-checklist', label: 'Observation checklist', help: 'Twelve learner rows and the exact expected standard. No marks.' },
  { part: 'parent-take-home', label: 'Parent take-home page', help: 'One simple home activity and feedback line.' },
];

const CHECKS = [
  'I have read the safety and observation notes.',
  'I have reviewed the story, prompts and pictures.',
  'I have entered no private learner information.',
  'I understand that this pack practises only part of the competence.',
] as const;

export function ZambiaEceExportStep({ draft, onBackToReview }: { draft: ZambiaEceDraft; onBackToReview: () => void }) {
  const [checks, setChecks] = useState(CHECKS.map(() => false));
  const [previews, setPreviews] = useState<ZambiaEcePart[]>([]);
  const [status, setStatus] = useState<{ part: ZambiaEcePart; state: 'working' | 'done' | 'failed'; message: string } | null>(null);
  const ready = checks.every(Boolean) && draft.reviewSigned;
  const blocked = !draft.reviewSigned ? 'Return to Review and sign off the current wording.' : !checks.every(Boolean) ? 'Tick all four checks before downloading.' : null;
  const download = async (part: ZambiaEcePart) => {
    if (!ready) return;
    const controller = new AbortController(); setStatus({ part, state: 'working', message: 'Preparing the PDF…' });
    try {
      const pack = { ...draft.pack, reviewed: true };
      const blob = await exportZambiaEcePdf(pack, part, controller.signal);
      downloadBlob(blob, zambiaEcePackFilename(pack, part));
      setStatus({ part, state: 'done', message: `${PARTS.find((item) => item.part === part)?.label ?? 'PDF'} downloaded.` });
    } catch (error) {
      const friendly = describeError(error);
      setStatus({ part, state: 'failed', message: `${friendly.title}. ${friendly.detail} Your edits are still here.` });
    }
  };
  return <div>
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Export</h1><p>Preview and download four separate A4 PDFs. This activity pack has no answer key, marks or scores.</p></div>
    <section className="panel" aria-labelledby="ece-export-checklist">
      <h2 id="ece-export-checklist">Before you print</h2>
      <div className="ece-export-checks">{CHECKS.map((label, index) => <label key={label} className="check-field"><input type="checkbox" checked={checks[index]} onChange={(event) => setChecks(checks.map((value, itemIndex) => itemIndex === index ? event.target.checked : value))} /><span>{label}</span></label>)}</div>
      {!draft.reviewSigned && <p className="message message-warn">The current wording is not signed off. <button className="button quiet" onClick={onBackToReview}>Return to Review</button></p>}
    </section>
    <section aria-labelledby="ece-download-heading"><h2 id="ece-download-heading">Four printable files</h2>
      <div className="zambia-export-grid">{PARTS.map(({ part, label, help }) => {
        const shown = previews.includes(part);
        const reasonId = `download-${part}-reason`;
        return <article className="panel zambia-export-card" key={part}>
          <h3>{label}</h3><p>{help}</p>
          <div className="button-row">
            <button className="button secondary" onClick={() => setPreviews(shown ? previews.filter((item) => item !== part) : [...previews, part])} aria-expanded={shown}>{shown ? 'Hide preview' : 'Preview'}<span className="visually-hidden"> {label.toLowerCase()}</span></button>
            <button className="button primary" disabled={!ready} aria-describedby={!ready ? reasonId : `download-${part}-status`} onClick={() => void download(part)}><Icon name="download" />Download<span className="visually-hidden"> {label.toLowerCase()}</span></button>
          </div>
          {!ready && <p id={reasonId} className="field-help">{blocked}</p>}
          <p id={`download-${part}-status`} role="status" className={status?.part === part ? `message message-${status.state === 'failed' ? 'error' : status.state === 'done' ? 'success' : 'info'}` : 'visually-hidden'}>{status?.part === part ? status.message : ''}</p>
          {shown && <div className="zambia-part-preview"><ZambiaEcePdfPreview pack={draft.pack} part={part} /></div>}
        </article>;
      })}</div>
    </section>
  </div>;
}
