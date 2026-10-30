import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { LessonPlanRow } from './LessonPlanRow.tsx';
import { useRef, useState } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import type { ExportKind } from '@somapath/shared';
import { Icon } from '../../components/Icon.tsx';
import { PrintPreview } from './PrintPreview.tsx';
import { SchoolBranding } from '../print/index.ts';
import type { Studio } from '../workbook/useWorkbookStudio.ts';

const KIND_LABELS: Record<ExportKind, string> = { student: 'Student workbook', 'answer-key': 'Answer key' };
/** Plain file names; download labels also identify the formal PDF kind. */
const COPY_NAMES: Record<ExportKind, string> = { student: "Learners' copy", 'answer-key': "Teacher's copy" };

/** One item of the before-you-print list: done is green, still-to-do is amber, in colour and in the icon. */
function CheckItem({ done, children }: { done: boolean; children: React.ReactNode }) {
  return <li className={`grid grid-cols-[24px_minmax(0,1fr)] items-start gap-3 rounded-control border p-3 ${done ? 'border-success-border bg-success-bg [&>svg]:text-success' : 'border-line-soft bg-surface-subtle [&>svg]:text-warn'}`}>{children}</li>;
}

export function ExportStep({ studio, onBackToReview, onNewWorkbook }: { studio: Studio; onBackToReview: () => void; onNewWorkbook?: () => void }) {
  const [preview, setPreview] = useState<ExportKind | null>(null);
  const reviewCheckbox = useRef<HTMLInputElement>(null);
  const review = studio.review;
  if (!review) return null;
  const errorCount = studio.errors.length;
  const total = review.workbook.activities.length;
  const partsChecked = review.workbook.activities.filter((activity) => review.checkedIds.includes(activity.id)).length;
  const notes = [...new Map(studio.warnings.map((issue) => [issue.message, issue])).values()];
  const blocked = studio.printBlocked ?? (!review.reviewed ? 'Tick “I have reviewed this workbook” to download.' : null);
  const status = studio.exportStatus;
  const hasIntegration = review.workbook.activities.some((activity) => activity.section === 'integration');

  return <div>
    <button className="button secondary mb-4" onClick={onBackToReview}>Back to Check</button>
    <div className="step-heading">
      <h1 id="step-title" tabIndex={-1}>Print</h1>
      <p>{blocked === null ? 'Your workbook is ready. ' : ''}Preview the learner workbook and teacher key, then confirm your review to download. Practice answers and scoring stay in the teacher’s copy.</p>
    </div>

    <section className="panel" aria-labelledby="checklist-heading">
      <h2 id="checklist-heading" className="mb-3 text-lg">Before you print</h2>
      <ol className="m-0 grid list-none items-start gap-3 p-0 lg:grid-cols-[1fr_1fr_1.6fr]">
        <CheckItem done={!errorCount}>
          <Icon name={errorCount ? 'alert' : 'check'} />
          <div>{errorCount ? <><strong>{errorCount} {errorCount === 1 ? 'item needs' : 'items need'} fixing.</strong> <button className="button quiet" onClick={onBackToReview}>Go back to Check</button></> : <strong>All checks passed.</strong>}</div>
        </CheckItem>
        {/* The part checks from Check, as a reminder; the review tick is the sign-off. */}
        <CheckItem done={partsChecked === total}>
          <Icon name={partsChecked === total ? 'check' : 'info'} />
          <div>{partsChecked === total ? <strong>Every part checked.</strong>
            : <><strong>{partsChecked} of {total} parts checked.</strong> <button className="button quiet" onClick={onBackToReview}>Go back to Check</button></>}</div>
        </CheckItem>
        {/* One tick for a first-time teacher: the notes are listed with it, and the tick confirms both. */}
        <CheckItem done={review.reviewed}>
          <Icon name={review.reviewed ? 'check' : 'info'} />
          <div>
            {notes.length > 0 && <><strong>Notes for you</strong>
              <ul className="mb-2 pl-4 text-sm text-ink-muted">{notes.map((note) => <li key={note.message}>{note.message}</li>)}</ul></>}
            <label className="check-field py-0"><input ref={reviewCheckbox} type="checkbox" checked={review.reviewed} disabled={errorCount > 0} onChange={(event) => studio.dispatch({ type: 'review', reviewed: event.target.checked })} />
              <span><strong>I have reviewed this workbook{notes.length > 0 ? ' and read the notes' : ''}.</strong><small>The wording, numbers and answers suit my class. This is printed in the footer.</small></span></label>
          </div>
        </CheckItem>
      </ol>
    </section>

    <SchoolBranding />
    <section aria-labelledby="download-heading" className="mb-4">
      <h2 id="download-heading" className="mb-3 text-lg">Your files</h2>
      {blocked && <div className="message message-info mb-3 flex flex-wrap items-center justify-between gap-3">
        <p id="download-blocked" className="m-0"><span>{blocked}</span>{errorCount === 0 && ' You can preview either PDF before signing off.'}</p>
        <button className="button secondary" onClick={() => {
          if (errorCount > 0) { onBackToReview(); return; }
          reviewCheckbox.current?.focus();
          reviewCheckbox.current?.scrollIntoView?.({ block: 'center' });
        }}>{errorCount > 0 ? 'Fix items in Check' : 'Review workbook'}</button>
      </div>}
      <div className="divide-y divide-line-soft border-y border-line-soft">
        {(['student', 'answer-key'] as const).map((kind) => <section key={kind} aria-labelledby={`file-${kind}`} className="grid min-w-0 gap-3 py-5">
          <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <h3 id={`file-${kind}`} className="m-0 font-display text-lg">{COPY_NAMES[kind]}</h3>
              <span className="text-sm font-bold text-ink-muted">{KIND_LABELS[kind]}</span>
              <small>{kind === 'student' ? 'Learning guide, questions and writing space. Practice answers are in the teacher’s copy.' : hasIntegration ? 'Full working, proposed scores and the integration rubric.' : 'Full working and proposed scores.'}</small>
            </div>
            <div className="button-row">
              <button className="button secondary" disabled={errorCount > 0} onClick={() => setPreview(preview === kind ? null : kind)} aria-expanded={preview === kind} aria-controls={`preview-${kind}`}>{preview === kind ? 'Hide preview' : 'Preview'}<span className="sr-only"> {preview === kind ? 'of the' : 'the'} {KIND_LABELS[kind].toLowerCase()}</span></button>
              {/* The button stays enabled while a PDF is prepared, so keyboard focus is not lost; repeat clicks are ignored. */}
              <button className={`button ${kind === 'student' ? 'primary' : 'secondary'}`} disabled={blocked !== null} aria-disabled={status?.state === 'working' ? true : undefined} aria-busy={status?.state === 'working' && status.kind === kind}
                aria-describedby={blocked ? 'download-blocked' : `download-status-${kind}`} onClick={() => { if (status?.state !== 'working') void studio.download(kind); }}>
                <BusyButtonLabel busy={status?.state === 'working' && status.kind === kind} pending={`Preparing ${KIND_LABELS[kind].toLowerCase()}…`}><Icon name="download" />Download the {KIND_LABELS[kind].toLowerCase()}</BusyButtonLabel>
              </button>
            </div>
          </div>
          {/* Always present, so screen readers announce each change in the download status. */}
          <p id={`download-status-${kind}`} role="status" className={status?.kind === kind && status.state !== 'done' ? `message message-${status.state === 'failed' ? 'error' : 'info'} m-0` : 'sr-only'}>{status?.kind === kind && status.state !== 'done' ? status.message : ''}</p>
          <div id={`preview-${kind}`}>
            {preview === kind && <PrintPreview workbook={review.workbook} kind={kind} />}
          </div>
        </section>)}
      </div>
    </section>

    <section aria-labelledby="also-heading">
      <h2 id="also-heading" className="mb-3 text-lg">Also useful</h2>
      <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <LessonPlanRow key={review.workbook.id} workbook={review.workbook} />
        {onNewWorkbook && <button type="button" onClick={onNewWorkbook}
          className="flex cursor-pointer flex-col items-start gap-1 rounded-card border-[1.5px] border-line-soft bg-surface p-5 text-left shadow-panel transition hover:-translate-y-0.5 hover:border-action">
          <strong className="font-display text-md">Start a new workbook</strong><span className="text-sm text-ink-muted">Another outcome, class or topic. This one stays saved until you replace it.</span>
          <span className="mt-1 inline-flex items-center gap-1 text-sm font-bold text-action">Choose<IconArrowRight size={16} aria-hidden="true" /></span>
        </button>}
      </div>
    </section>
  </div>;
}
