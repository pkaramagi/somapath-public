import { workbookCheckReceipt } from '@somapath/shared';
import { CheckReceipt } from '../../components/CheckReceipt.tsx';
import { SyllabusText } from '../../components/SyllabusText.tsx';
import { useEffect, useRef, useState } from 'react';
import { IconCheck, IconSparkles } from '@tabler/icons-react';
import { classLabel, practiceLabel, sectionHeading, type CurriculumCatalogue, isOpenMuseModel } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { ActivityCard } from './ActivityCard.tsx';
import { TeachingNotes } from './TeachingNotes.tsx';
import { WordingReview } from './WordingReview.tsx';
import type { Studio } from './useWorkbookStudio.ts';
import { EnglishAudioProvider, EnglishAudioSettings } from '../english-audio/index.ts';

export function ReviewStep({ studio, catalogue, onContinue, onBack }: { studio: Studio; catalogue: CurriculumCatalogue | null; onContinue: () => void; onBack: () => void }) {
  const [showAnswers, setShowAnswers] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLElement>(null);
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
  // On wide screens the side column scrolls on its own. Before it sticks it starts lower down the page, so size it from
  // where its top is now: its end then always stays 16 px above the action bar instead of hiding behind it.
  useEffect(() => {
    const element = side.current;
    if (!element || typeof window.matchMedia !== 'function') return;
    const wide = window.matchMedia('(min-width: 900px)');
    let frame = 0;
    const fit = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!wide.matches) { element.style.maxHeight = ''; return; }
        const top = Math.max(element.getBoundingClientRect().top, 16);
        const barHeight = bar.current?.getBoundingClientRect().height ?? 72;
        element.style.maxHeight = `${Math.max(120, window.innerHeight - top - barHeight - 16)}px`;
      });
    };
    fit();
    window.addEventListener('scroll', fit, { passive: true });
    window.addEventListener('resize', fit);
    wide.addEventListener('change', fit);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', fit); window.removeEventListener('resize', fit); wide.removeEventListener('change', fit); element.style.maxHeight = ''; };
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
  const checkedCount = workbook.activities.filter((activity) => review.checkedIds.includes(activity.id)).length;
  
  const hasEnglishAudio = workbook.objectiveId.startsWith('UG-LS-ENG-') && workbook.activities.some((activity) => activity.speaking || activity.script || activity.questions.some((question) => question.kind === 'open' && question.script));
  return <EnglishAudioProvider key={workbook.id} enabled={hasEnglishAudio}><div>
    <div className="step-heading">
      <h1 id="step-title" tabIndex={-1}>Check and edit</h1>
      <p>{workbook.activities.some((activity) => activity.speaking) ? 'Read each card and the teacher guidance. The app checks structure; you assess speaking by listening.' : workbook.objectiveId.includes('-MATH-') ? 'Read the questions, turn on answers and scoring, and check the full working. Edit the draft and resolve any blocking issues before Print.' : 'Read the tasks, turn on the proposed answers and scoring, and check that the English suits your class. Edit the wording and read the notes before Print.'}</p>
    </div>

    <CheckReceipt lines={workbookCheckReceipt(workbook, review.editedIds.length > 0)} />
    <div className="grid gap-4 xl:grid-cols-[300px_minmax(0,1fr)] xl:items-start">
      {/* Below the wide layout the draft comes first: a first-time teacher sees the work, not the side notes. */}
      <aside ref={side} className="order-2 flex flex-col gap-3 rounded-card xl:order-1 border border-line-soft bg-surface p-4 shadow-panel xl:sticky xl:top-4 xl:max-h-[calc(100vh-var(--sticky-bar-height,72px)-32px)] xl:overflow-y-auto print:hidden" aria-label="About this draft">
        {objective && <ProvenanceBlock kind="official" label="Learning outcome, syllabus wording" source={<span>{objective.source.pageOrSection}</span>}>
          <p><SyllabusText text={objective.objectiveText} /></p>
        </ProvenanceBlock>}
        {/* In demo mode the banner at the top already explains where the content comes from. */}
        {workbook.provider !== 'mock' && <section className="rounded-control border border-muse-border bg-muse-tint px-4 py-3 text-sm [&_li+li]:mt-1 [&_p]:m-0 [&_ul]:m-0 [&_ul]:pl-4" aria-labelledby="muse-summary-heading">
          <h2 id="muse-summary-heading" className="mb-2 flex items-center gap-1.5 text-sm font-bold text-muse"><IconSparkles size={16} aria-hidden="true" />Muse in this draft</h2>
          {museWriting
              ? <p>Muse is writing the stories and extended items now. You can read and edit the checked prepared draft while you wait; cards you edit are kept.</p>
              : muse?.status === 'failed'
                ? <p>Muse could not reword this draft: {muse.message} The checked prepared draft is kept.</p>
                : <ul>
                  <li>{museItems.length > 0
                    ? `Muse wrote ${museItems.length} extended ${museItems.length === 1 ? 'item' : 'items'}: the situation, the numbers and the linked parts.`
                    : 'No extended item was written by Muse this time, so the prepared, checked item was kept.'}</li>
                  {preparedPassages.length > 0 && <li>{preparedPassages.length} {preparedPassages.length === 1 ? 'passage keeps' : 'passages keep'} the prepared wording because the Muse version failed a check: {preparedPassages.map((id, index) => <span key={id}>{index > 0 && ', '}<a href={`#${id}`}>{index + 1}</a></span>)}.</li>}
                  <li>Muse reworded the other stories; SomaPath calculated every answer.</li>
                  {workbook.activities.some((activity) => isOpenMuseModel(activity.model ?? workbook.model) || isOpenMuseModel(activity.notesModel)) && <li>Some sections used the open Muse model on Baseten. Each section names its model; the same checks ran.</li>}
                </ul>}
        </section>}
        {/* Check each part: a tick per section, so nothing is skipped. */}
        <nav aria-label="Sections in this draft" className="rounded-control border border-line-soft bg-surface-subtle p-3" id="section-links" tabIndex={-1}>
          <span className="block font-display font-bold">Check each part</span>
          <div className="my-2 h-2 rounded-full bg-line-soft" aria-hidden="true"><div className="h-2 rounded-full bg-lime transition-[width]" style={{ width: `${Math.round(100 * checkedCount / workbook.activities.length)}%` }} /></div>
          <span className="mb-2 block text-sm text-ink-muted" role="status">{checkedCount} of {workbook.activities.length} parts checked</span>
          <ul className="m-0 grid list-none gap-1 p-0">{workbook.activities.map((activity) => {
            const count = studio.errors.filter((issue) => issue.activityId === activity.id).length;
            const done = review.checkedIds.includes(activity.id);
            return <li key={activity.id}><a href={`#${activity.id}`} className="inline-flex min-h-11 items-center gap-2 font-semibold no-underline hover:underline">
              <span className={`grid h-5 w-5 flex-none place-items-center rounded-full ${done ? 'bg-action text-on-action' : 'border-2 border-line-soft'}`} aria-hidden="true">{done && <IconCheck size={13} stroke={3} />}</span>
              {sectionHeading(workbook.activities, activity.id)}<span className="sr-only">{done ? ', checked' : ', not checked yet'}</span></a>{count > 0 && <span className="text-sm font-bold text-error"> ({count} to fix)</span>}</li>;
          })}</ul>
        </nav>
        <WordingReview workbook={workbook} demo={studio.modelProvider.state.status === 'ready' && studio.modelProvider.state.provider === 'mock'} onApply={(next) => studio.dispatch({ type: 'edit', activity: next })} />
        
      </aside>

      {/* The draft reads like an A4 sheet on a studio desk. */}
      <div className="order-1 min-w-0 rounded-sheet border xl:order-2 border-t-[6px] border-line border-t-official bg-surface p-6 shadow-sheet max-md:px-3 max-md:py-4" aria-busy={busy || museWriting}>
        {busy && <p className="message message-info" role="status">A new draft is being prepared. This draft stays open until it is ready.</p>}
        {museWriting && <div className="message message-muse" role="status">
          <p className="flex flex-wrap items-center gap-2"><span className="spinner" aria-hidden="true" /><span><strong>Muse is writing the stories and extended items.</strong> This checked prepared draft is ready to read and edit now; cards you edit are kept.</span></p>
          <button type="button" className="button secondary" onClick={studio.stopMuse}>Keep prepared wording</button>
        </div>}
        {muse?.status === 'failed' && <p className="message message-warn" role="status"><strong>Muse could not reword this draft.</strong> {muse.message} The checked prepared wording is kept below.</p>}
        {review.reviewCleared && <p className="message message-info">You changed the draft after marking it as reviewed. Review it again before exporting.</p>}

        <EnglishAudioSettings />
        {/* The answers switch sits on the draft itself, where the teacher is reading, at every screen width. */}
        <label className="switch mb-4 rounded-control border-[1.5px] border-action-border bg-action-tint px-3 py-2 text-ink print:hidden">
          <input type="checkbox" role="switch" checked={showAnswers} onChange={(event) => setShowAnswers(event.target.checked)} />
          <span>Show answers and scoring</span>
        </label>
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
          checked={review.checkedIds.includes(activity.id)} onCheck={(checked) => studio.dispatch({ type: 'check', activityId: activity.id, checked })}
          onMoveQuestion={(questionId, direction) => studio.dispatch({ type: 'moveQuestion', activityId: activity.id, questionId, direction })}
          onSave={(next) => studio.dispatch({ type: 'edit', activity: next })}
          onRevert={() => studio.dispatch({ type: 'revert', activityId: activity.id })}
          onRegenerate={(adjust) => void studio.regenerate(activity, adjust)}
          onUndo={() => studio.dispatch({ type: 'undo' })}
          onDismissError={studio.dismissRegenerationError} />)}
        <p className="mb-0 mt-4 border-t border-line-soft pt-3 text-sm text-ink-muted">Generated draft. Not an official curriculum resource. Scores and rubrics are proposals for teacher review.</p>
      </div>
    </div>

    {/* A compact bar covers less of a phone screen; scroll padding (set from its height) keeps focus above it. */}
    <div className="fixed inset-x-0 bottom-0 z-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t-2 border-action bg-surface px-4 py-3 shadow-bar max-md:gap-x-3 max-md:gap-y-1 max-md:px-3 max-md:py-2 max-md:text-sm xl:left-[248px] xl:px-6 print:hidden" ref={bar}>
      <p id="review-next-status" className="m-0" role="status">{errorCount > 0
        ? <><strong>{errorCount} {errorCount === 1 ? 'item needs' : 'items need'} fixing</strong> before export. {firstError && <a href={`#${firstError.questionId ?? firstError.activityId ?? ''}`}>Go to the first one</a>}</>
        : museWriting
          ? <>Muse is writing the stories; export is ready when it finishes or when you keep the prepared wording.</>
          : <>Automatic checks passed{studio.warnings.length > 0 ? `, with ${studio.warnings.length} ${studio.warnings.length === 1 ? 'note' : 'notes'} to read` : ''}. Continue to preview and sign off.</>}</p>
      <div className="ml-auto flex flex-wrap items-center gap-3">
        <button className="button secondary" onClick={onBack}>Back to Choose</button>
        {/* On narrow screens the section list is far above; this link returns to it. */}
        <a className="inline-flex min-h-11 items-center xl:hidden" href="#section-links">Sections</a>
        <button className="button primary" disabled={studio.printBlocked !== null} aria-describedby={studio.printBlocked !== null ? 'review-next-status' : undefined} onClick={onContinue}>Continue to print</button>
      </div>
    </div>
  </div></EnglishAudioProvider>;
}
