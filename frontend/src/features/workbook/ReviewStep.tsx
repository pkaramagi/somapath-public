import { useEffect, useRef, useState } from 'react';
import { classLabel, practiceLabel, sectionHeading, type CurriculumCatalogue } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { ActivityCard } from './ActivityCard.tsx';
import { TeachingNotes } from './TeachingNotes.tsx';
import { WordingReview } from './WordingReview.tsx';
import type { Studio } from './useWorkbookStudio.ts';

export function ReviewStep({ studio, catalogue, onContinue }: { studio: Studio; catalogue: CurriculumCatalogue | null; onContinue: () => void }) {
  const [showAnswers, setShowAnswers] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const hasReview = studio.review !== null;
  // The action bar is fixed to the bottom of the screen. Its measured height sets the scroll padding, the
  // page's bottom padding and the sticky side column's height, so nothing sits hidden behind the bar.
  useEffect(() => {
    const element = bar.current;
    if (!element) return;
    const root = document.documentElement;
    const update = () => {
      const height = Math.ceil(element.getBoundingClientRect().height);
      root.style.scrollPaddingBottom = `${height + 16}px`;
      root.style.setProperty('--sticky-bar-height', `${height}px`);
    };
    update();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(element);
    return () => { observer?.disconnect(); root.style.scrollPaddingBottom = ''; root.style.removeProperty('--sticky-bar-height'); };
  }, [hasReview]);
  const review = studio.review;
  if (!review) return null;
  const { workbook, muse } = review;
  const museWriting = muse?.status === 'writing';
  const objective = catalogue?.objectives.find((candidate) => candidate.id === workbook.objectiveId);
  const busy = studio.session.phase === 'generating';
  const errorCount = studio.errors.length;
  const firstError = studio.errors[0];
  const museItems = workbook.museItems ?? [];
  const preparedPassages = museWriting ? [] : workbook.preparedPassages ?? [];
  const outcomeTitle = practiceLabel(workbook.objectiveId) ?? objective?.topic ?? 'Practice workbook';
  const difficultyLabel = workbook.difficulty === 'easy' ? 'Gentle start' : workbook.difficulty === 'medium' ? 'Core' : 'More challenging';

  return <div>
    <div className="step-heading">
      <h1 id="step-title" tabIndex={-1}>Review and edit</h1>
      <p>Read every item before printing. The studio checked the answers; you check the wording and that it suits your class.</p>
    </div>

    <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)] xl:items-start">
      <aside className="flex flex-col gap-3 rounded-card border border-line-soft bg-surface p-4 shadow-panel xl:sticky xl:top-4 xl:max-h-[calc(100vh-var(--sticky-bar-height,72px)-32px)] xl:overflow-y-auto print:hidden" aria-label="About this draft">
        {objective && <ProvenanceBlock kind="official" label="Learning outcome, syllabus wording" source={<span>{objective.source.pageOrSection}</span>}>
          <p>{objective.objectiveText}</p>
        </ProvenanceBlock>}
        <section className="rounded-control border-l-4 border-official bg-official-bg px-4 py-3 text-sm [&_li+li]:mt-1 [&_p]:m-0 [&_ul]:m-0 [&_ul]:pl-4" aria-labelledby="muse-summary-heading">
          <h2 id="muse-summary-heading" className="mb-2 text-sm font-bold text-official">Muse in this draft</h2>
          {workbook.provider === 'mock'
            ? <p>Demo draft: every story and item is prepared content, checked by the studio. To have Muse write the extended items and stories, choose AI (Muse) in the header and generate again.</p>
            : museWriting
              ? <p>Muse is writing the stories and extended items now. You can read and edit the checked prepared draft while you wait; cards you edit are kept.</p>
              : muse?.status === 'failed'
                ? <p>Muse could not reword this draft: {muse.message} The checked prepared draft is kept.</p>
                : <ul>
                  <li>{museItems.length > 0
                    ? `Muse wrote ${museItems.length} extended ${museItems.length === 1 ? 'item' : 'items'}: the situation, the numbers and the linked parts.`
                    : 'No extended item was written by Muse this time, so the prepared, checked item was kept.'}</li>
                  {preparedPassages.length > 0 && <li>{preparedPassages.length} {preparedPassages.length === 1 ? 'passage keeps' : 'passages keep'} the prepared wording because the Muse version failed a check: {preparedPassages.map((id, index) => <span key={id}>{index > 0 && ', '}<a href={`#${id}`}>{index + 1}</a></span>)}.</li>}
                  <li>The other stories and situations were reworded by Muse and checked by the studio.</li>
                  <li>Every answer was calculated and checked by SomaPath, never by Muse.</li>
                </ul>}
        </section>
        <label className="switch rounded-control border-[1.5px] border-action-border bg-action-tint px-3 py-2 text-ink">
          <input type="checkbox" role="switch" checked={showAnswers} onChange={(event) => setShowAnswers(event.target.checked)} />
          <span>Show answers and scoring</span>
        </label>
        <nav aria-label="Sections in this draft" className="rounded-control border border-line-soft bg-surface-subtle p-3" id="section-links" tabIndex={-1}>
          <span className="mb-2 block text-sm font-bold text-ink-muted">Jump to section</span>
          <ul className="m-0 grid list-none gap-1 p-0">{workbook.activities.map((activity) => {
            const count = studio.errors.filter((issue) => issue.activityId === activity.id).length;
            return <li key={activity.id}><a href={`#${activity.id}`} className="inline-flex min-h-11 items-center font-semibold no-underline hover:underline">{sectionHeading(workbook.activities, activity.id)}</a>{count > 0 && <span className="text-sm font-bold text-error"> ({count} to fix)</span>}</li>;
          })}</ul>
        </nav>
        <WordingReview workbook={workbook} demo={studio.modelProvider.state.status === 'ready' && studio.modelProvider.state.provider === 'mock'} onApply={(next) => studio.dispatch({ type: 'edit', activity: next })} />
        <p className="field-help">{outcomeTitle} · {difficultyLabel}</p>
      </aside>

      {/* The draft reads like an A4 sheet on a studio desk. */}
      <div className="min-w-0 rounded-sheet border border-t-[6px] border-line border-t-official bg-surface p-6 shadow-sheet max-md:px-3 max-md:py-4" aria-busy={busy || museWriting}>
        {busy && <p className="message message-info" role="status">A new draft is being prepared. This draft stays open until it is ready.</p>}
        {museWriting && <div className="message message-info" role="status">
          <p className="flex flex-wrap items-center gap-2"><span className="spinner" aria-hidden="true" /><span><strong>Muse is writing the stories and extended items.</strong> This checked prepared draft is ready to read and edit now; cards you edit are kept.</span></p>
          <button type="button" className="button secondary" onClick={studio.stopMuse}>Keep prepared wording</button>
        </div>}
        {muse?.status === 'failed' && <p className="message message-warn" role="status"><strong>Muse could not reword this draft.</strong> {muse.message} The checked prepared wording is kept below.</p>}
        {workbook.provider === 'meta' && !museWriting && muse?.status !== 'failed' && preparedPassages.length > 0 && <p className="message message-info">The AI reworded most passages. {preparedPassages.length} {preparedPassages.length === 1 ? 'passage keeps' : 'passages keep'} the checked prepared wording, because the AI version failed a studio check (for example, it changed a number or its answer could not be verified). These are labelled “Prepared wording”.</p>}
        {(workbook.museItems?.length ?? 0) > 0 && <p className="message message-info">Muse wrote {workbook.museItems?.length} extended {workbook.museItems?.length === 1 ? 'item' : 'items'} for this draft. SomaPath calculated every answer from the item&apos;s data and checked it before showing it here.</p>}
        {review.reviewCleared && <p className="message message-info">You changed the draft after marking it as reviewed. Review it again before exporting.</p>}

        <div className="mb-4 border-b-2 border-ink pb-4" aria-hidden="true">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-sm bg-official px-2.5 py-[3px] text-sm font-bold text-on-action">{classLabel(workbook.objectiveId)} · {objective?.subject ?? 'Workbook'}</span>
            <span className="rounded-pill bg-action-tint px-2.5 py-[3px] text-sm font-bold text-action">{showAnswers ? 'Teacher answer key view' : 'Student workbook view'}</span>
          </div>
          <p className="m-0 font-sheet text-xl font-bold text-ink">{outcomeTitle}</p>
        </div>

        <TeachingNotes workbook={workbook} />
        {workbook.activities.map((activity) => <ActivityCard key={activity.id} workbook={workbook} activity={activity}
          original={review.original.activities.find((candidate) => candidate.id === activity.id)}
          provider={workbook.provider} edited={review.editedIds.includes(activity.id)} showAnswers={showAnswers}
          issues={studio.issues.filter((issue) => issue.activityId === activity.id)} busy={busy} museWriting={museWriting}
          regenerating={{ active: studio.regenerating?.id === activity.id, error: studio.regenerating?.id === activity.id ? studio.regenerating.error : null }}
          canUndo={review.undo?.activity.id === activity.id}
          onSave={(next) => studio.dispatch({ type: 'edit', activity: next })}
          onRevert={() => studio.dispatch({ type: 'revert', activityId: activity.id })}
          onRegenerate={() => void studio.regenerate(activity)}
          onUndo={() => studio.dispatch({ type: 'undo' })}
          onDismissError={studio.dismissRegenerationError} />)}
        <p className="mb-0 mt-4 border-t border-line-soft pt-3 text-sm text-ink-muted">Generated draft. Not an official curriculum resource. Scores and rubrics are proposals for teacher review.</p>
      </div>
    </div>

    {/* A compact bar covers less of a phone screen; scroll padding (set from its height) keeps focus above it. */}
    <div className="fixed inset-x-0 bottom-0 z-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-2 border-action bg-surface px-4 py-3 shadow-bar max-md:gap-x-3 max-md:gap-y-1 max-md:px-3 max-md:py-2 max-md:text-sm xl:px-[max(24px,calc((100vw-1200px)/2+24px))] print:hidden" ref={bar}>
      <p className="m-0" role="status">{errorCount > 0
        ? <><strong>{errorCount} {errorCount === 1 ? 'item needs' : 'items need'} fixing</strong> before export. {firstError && <a href={`#${firstError.questionId ?? firstError.activityId ?? ''}`}>Go to the first one</a>}</>
        : museWriting
          ? <>Muse is writing the stories; export is ready when it finishes or when you keep the prepared wording.</>
          : <>All checks passed{studio.warnings.length > 0 ? `, with ${studio.warnings.length} ${studio.warnings.length === 1 ? 'note' : 'notes'} to read` : ''}.</>}</p>
      <div className="ml-auto flex items-center gap-3">
        {/* On narrow screens the section list is far above; this link returns to it. */}
        <a className="inline-flex min-h-11 items-center xl:hidden" href="#section-links">Sections</a>
        <button className="button primary" disabled={museWriting} onClick={onContinue}>Continue to export</button>
      </div>
    </div>
  </div>;
}
