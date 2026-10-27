import { useState } from 'react';
import type { ExportKind } from '@somapath/shared';
import { Icon } from '../../components/Icon.tsx';
import { PrintPreview } from './PrintPreview.tsx';
import type { Studio } from '../workbook/useWorkbookStudio.ts';

const KIND_LABELS: Record<ExportKind, string> = { student: 'Student workbook', 'answer-key': 'Answer key' };

export function ExportStep({ studio, onBackToReview }: { studio: Studio; onBackToReview: () => void }) {
  const [notesRead, setNotesRead] = useState(false);
  const [preview, setPreview] = useState<ExportKind | null>(null);
  const review = studio.review;
  if (!review) return null;
  const errorCount = studio.errors.length;
  const notes = [...new Map(studio.warnings.map((issue) => [issue.message, issue])).values()];
  const blocked = errorCount > 0 ? `Fix ${errorCount} ${errorCount === 1 ? 'item' : 'items'} in Review first.`
    : notes.length > 0 && !notesRead ? 'Confirm that you have read the notes above.'
      : !review.reviewed ? 'Confirm that you have reviewed the workbook.' : null;
  const status = studio.exportStatus;

  return <div className="export-step">
    <div className="step-heading">
      <h1 id="step-title" tabIndex={-1}>Export</h1>
      <p>You get two separate A4 PDFs. The student workbook never contains answers.</p>
    </div>

    <div className="export-grid">
      <section className="panel" aria-labelledby="checklist-heading">
        <h2 id="checklist-heading">Before you print</h2>
        <ol className="checklist">
          <li className={errorCount ? 'todo' : 'done'}>
            <Icon name={errorCount ? 'alert' : 'check'} />
            <div>{errorCount ? <><strong>{errorCount} {errorCount === 1 ? 'item needs' : 'items need'} fixing.</strong> <button className="button quiet" onClick={onBackToReview}>Go back to Review</button></> : <strong>Maths checks passed.</strong>}</div>
          </li>
          {notes.length > 0 && <li className={notesRead ? 'done' : 'todo'}>
            <Icon name={notesRead ? 'check' : 'info'} />
            <div><strong>Notes for the teacher</strong>
              <ul className="notes">{notes.map((note) => <li key={note.message}>{note.message}</li>)}</ul>
              <label className="check-field"><input type="checkbox" checked={notesRead} onChange={(event) => setNotesRead(event.target.checked)} /><span>I have read these notes</span></label>
            </div>
          </li>}
          <li className={review.reviewed ? 'done' : 'todo'}>
            <Icon name={review.reviewed ? 'check' : 'info'} />
            <label className="check-field"><input type="checkbox" checked={review.reviewed} disabled={errorCount > 0} onChange={(event) => studio.dispatch({ type: 'review', reviewed: event.target.checked })} />
              <span><strong>I have reviewed this workbook.</strong><small>The wording, numbers and answers suit my class. This is printed in the footer.</small></span></label>
          </li>
        </ol>
      </section>

      <section className="panel" aria-labelledby="download-heading">
        <h2 id="download-heading">Download</h2>
        <div className="download-list">
          {(['student', 'answer-key'] as const).map((kind) => <div key={kind} className="download-row">
            <div><strong>{KIND_LABELS[kind]}</strong><small>{kind === 'student' ? 'Learning guide, questions and writing space. No answers.' : 'Full working, proposed scores and the integration rubric.'}</small></div>
            <div className="button-row">
              <button className="button secondary" disabled={errorCount > 0} onClick={() => setPreview(preview === kind ? null : kind)} aria-expanded={preview === kind}>{preview === kind ? 'Hide preview' : 'Preview'}<span className="visually-hidden"> {preview === kind ? 'of the' : 'the'} {KIND_LABELS[kind].toLowerCase()}</span></button>
              {/* The button stays enabled while a PDF is prepared, so keyboard focus is not lost; repeat clicks are ignored. */}
              <button className={`button ${kind === 'student' ? 'primary' : 'secondary'}`} disabled={blocked !== null} aria-disabled={status?.state === 'working' ? true : undefined}
                aria-describedby={blocked ? 'download-blocked' : `download-status-${kind}`} onClick={() => { if (status?.state !== 'working') void studio.download(kind); }}>
                <Icon name="download" />Download<span className="visually-hidden"> the {KIND_LABELS[kind].toLowerCase()}</span>
              </button>
            </div>
            {/* Always present, so screen readers announce each change in the download status. */}
            <p id={`download-status-${kind}`} role="status" className={status?.kind === kind ? `message message-${status.state === 'failed' ? 'error' : status.state === 'done' ? 'success' : 'info'}` : 'visually-hidden'}>{status?.kind === kind ? status.message : ''}</p>
          </div>)}
        </div>
        {blocked && <p id="download-blocked" className="field-help">{blocked}</p>}
      </section>
    </div>
    {preview && <section className="panel preview-panel" aria-label={`${KIND_LABELS[preview]} preview`}><PrintPreview workbook={review.workbook} kind={preview} /></section>}
  </div>;
}
