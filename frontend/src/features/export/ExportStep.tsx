import { LessonPlanRow } from './LessonPlanRow.tsx';
import { useEffect, useState } from 'react';
import { IconArrowRight } from '@tabler/icons-react';
import type { ExportKind } from '@somapath/shared';
import { Icon } from '../../components/Icon.tsx';
import { PrintPreview } from './PrintPreview.tsx';
import { PdfThumbnail } from '../../components/PdfPages.tsx';
import { previewPdf } from '../../lib/api/index.ts';
import type { Studio } from '../workbook/useWorkbookStudio.ts';

const KIND_LABELS: Record<ExportKind, string> = { student: 'Student workbook', 'answer-key': 'Answer key' };
/** Plain names on the cards; the file names and accessible names keep the formal ones. */
const COPY_NAMES: Record<ExportKind, string> = { student: "Learners' copy", 'answer-key': "Teacher's copy" };

/** One item of the before-you-print list: done is green, still-to-do is amber, in colour and in the icon. */
function CheckItem({ done, children }: { done: boolean; children: React.ReactNode }) {
  return <li className={`grid grid-cols-[24px_minmax(0,1fr)] items-start gap-3 rounded-control border p-3 ${done ? 'border-success-border bg-success-bg [&>svg]:text-success' : 'border-line-soft bg-surface-subtle [&>svg]:text-warn'}`}>{children}</li>;
}

/** A small picture of the printed page: ruled lines for learners, tinted answer lines for the teacher. */
function PageThumb({ kind }: { kind: ExportKind }) {
  return <span aria-hidden="true" className={`block h-20 w-14 flex-none rounded-sm border border-line shadow-sheet ${kind === 'student'
    ? 'bg-[repeating-linear-gradient(to_bottom,#fff_0_9px,var(--color-line-soft)_9px_10px)]'
    : 'bg-[repeating-linear-gradient(to_bottom,var(--color-action-tint)_0_9px,var(--color-line-soft)_9px_10px)]'}`} />;
}

export function ExportStep({ studio, onBackToReview, onNewWorkbook }: { studio: Studio; onBackToReview: () => void; onNewWorkbook?: () => void }) {
  const [preview, setPreview] = useState<ExportKind | null>(null);
  const [thumbnails, setThumbnails] = useState<Record<ExportKind, Blob | null>>({ student: null, 'answer-key': null });
  const review = studio.review;
  const workbook = review?.workbook;
  const printable = !!workbook && studio.errors.length === 0;
  // A small picture of each file's first page, from the same preview the teacher can open. Failures keep the drawn icon.
  useEffect(() => {
    if (!workbook || !printable) return;
    const controller = new AbortController();
    for (const kind of ['student', 'answer-key'] as const) {
      void previewPdf(workbook, kind, controller.signal).then((blob) => setThumbnails((current) => ({ ...current, [kind]: blob }))).catch(() => undefined);
    }
    return () => controller.abort();
  }, [workbook, printable]);
  if (!review) return null;
  const errorCount = studio.errors.length;
  const total = review.workbook.activities.length;
  const partsChecked = review.workbook.activities.filter((activity) => review.checkedIds.includes(activity.id)).length;
  const notes = [...new Map(studio.warnings.map((issue) => [issue.message, issue])).values()];
  const blocked = errorCount > 0 ? `Fix ${errorCount} ${errorCount === 1 ? 'item' : 'items'} in Check first.`
    : !review.reviewed ? 'Tick “I have reviewed this workbook” to download.' : null;
  const status = studio.exportStatus;
  const hasIntegration = review.workbook.activities.some((activity) => activity.section === 'integration');

  return <div>
    <div className="step-heading">
      <h1 id="step-title" tabIndex={-1}>Print</h1>
      <p>{blocked === null ? 'Your workbook is ready. ' : ''}Two separate A4 files: the learners' copy never contains answers.</p>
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
            <label className="check-field py-0"><input type="checkbox" checked={review.reviewed} disabled={errorCount > 0} onChange={(event) => studio.dispatch({ type: 'review', reviewed: event.target.checked })} />
              <span><strong>I have reviewed this workbook{notes.length > 0 ? ' and read the notes' : ''}.</strong><small>The wording, numbers and answers suit my class. This is printed in the footer.</small></span></label>
          </div>
        </CheckItem>
      </ol>
    </section>

    <section aria-labelledby="download-heading" className="mb-4">
      <h2 id="download-heading" className="mb-3 text-lg">Your files</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {(['student', 'answer-key'] as const).map((kind) => <div key={kind} className={`grid gap-3 rounded-card border-[1.5px] bg-surface p-5 shadow-panel ${kind === 'student' ? 'border-action' : 'border-line-soft'}`}>
          <div className="flex items-start gap-4">
            <PdfThumbnail blob={thumbnails[kind]} width={84} fallback={<PageThumb kind={kind} />} />
            <div className="min-w-0">
              <strong className="block font-display text-lg">{COPY_NAMES[kind]}</strong>
              <span className="text-sm font-bold text-ink-muted">{KIND_LABELS[kind]}</span>
              <small>{kind === 'student' ? 'Learning guide, questions and writing space. No answers.' : hasIntegration ? 'Full working, proposed scores and the integration rubric.' : 'Full working and proposed scores.'}</small>
            </div>
          </div>
          <div className="button-row">
            <button className="button secondary flex-1" disabled={errorCount > 0} onClick={() => setPreview(preview === kind ? null : kind)} aria-expanded={preview === kind}>{preview === kind ? 'Hide preview' : 'Preview'}<span className="sr-only"> {preview === kind ? 'of the' : 'the'} {KIND_LABELS[kind].toLowerCase()}</span></button>
            {/* The button stays enabled while a PDF is prepared, so keyboard focus is not lost; repeat clicks are ignored. */}
            <button className={`button flex-1 ${kind === 'student' ? 'primary' : 'secondary'}`} disabled={blocked !== null} aria-disabled={status?.state === 'working' ? true : undefined}
              aria-describedby={blocked ? 'download-blocked' : `download-status-${kind}`} onClick={() => { if (status?.state !== 'working') void studio.download(kind); }}>
              <Icon name="download" />Download<span className="sr-only"> the {KIND_LABELS[kind].toLowerCase()}</span>
            </button>
          </div>
          {/* Always present, so screen readers announce each change in the download status. */}
          <p id={`download-status-${kind}`} role="status" className={status?.kind === kind ? `message message-${status.state === 'failed' ? 'error' : status.state === 'done' ? 'success' : 'info'} m-0` : 'sr-only'}>{status?.kind === kind ? status.message : ''}</p>
        </div>)}
      </div>
      {blocked && <p id="download-blocked" className="field-help mt-2">{blocked}</p>}
    </section>
    {preview && <section className="panel" aria-label={`${KIND_LABELS[preview]} preview`}><PrintPreview workbook={review.workbook} kind={preview} /></section>}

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
