import { useRef, useState } from 'react';
import { practiceLabel } from '@somapath/shared';
import { ContextBar } from './components/ContextBar.tsx';
import { StepNav, type Step } from './components/StepNav.tsx';
import { useConfirm } from './components/ConfirmDialog.tsx';
import { ChooseStep } from './features/curriculum/ChooseStep.tsx';
import { useCurriculum } from './features/curriculum/useCurriculum.ts';
import { ReviewStep } from './features/workbook/ReviewStep.tsx';
import { useWorkbookStudio } from './features/workbook/useWorkbookStudio.ts';
import { ExportStep } from './features/export/ExportStep.tsx';

export default function App() {
  const { confirm, element: confirmDialog } = useConfirm();
  const studio = useWorkbookStudio(confirm);
  const { catalogue, retry } = useCurriculum();
  const [step, setStep] = useState<Step>(() => studio.review ? 'review' : 'choose');
  const about = useRef<HTMLDialogElement>(null);
  const ready = catalogue.status === 'ready' ? catalogue : null;

  // The context bar describes the draft being worked on; before a draft exists, the outcome being chosen.
  const contextId = step !== 'choose' && studio.review ? studio.review.workbook.objectiveId : studio.objectiveId;
  const objective = ready?.objectives.find((candidate) => candidate.id === contextId);
  const topic = ready?.topics.find((candidate) => candidate.id === objective?.topicId);
  const provider = studio.review?.workbook.provider ?? (studio.modelProvider.state.status === 'ready' ? studio.modelProvider.state.provider : null);
  const go = (next: Step) => { setStep(next); window.scrollTo({ top: 0 }); };

  return <>
    <a className="skip-link" href="#main">Skip to the workbook</a>
    <ContextBar grade={topic?.gradeOrAgeBand ?? null} subject={topic?.subject ?? null} topic={topic?.title ?? null} periods={topic?.plannedPeriods ?? null} outcome={practiceLabel(contextId) ?? null} provider={provider} onAbout={() => about.current?.showModal?.()} />
    <StepNav current={step} onSelect={go} available={{
      choose: null,
      review: studio.review ? null : 'Generate a draft first.',
      export: studio.review ? null : 'Generate a draft first.',
    }} />
    <main id="main" className="page">
      {provider === 'mock' && <p className="message message-demo">Demo mode: drafts use prepared stories with checked maths. No AI service is used.</p>}
      {studio.modelProvider.state.status === 'error' && <p className="message message-warn">The drafting service could not be reached. You can still review, edit and export a saved draft. <button className="button quiet" onClick={studio.modelProvider.retry}>Check again</button></p>}
      {!studio.storageAvailable && <p className="message message-warn">This browser is not saving drafts. Download your PDFs before closing the page.</p>}

      {step === 'choose' && (catalogue.status === 'loading' ? <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Loading the curriculum…</p>
        : catalogue.status === 'error' ? <div className="message message-error" role="alert"><p>The curriculum list could not be loaded. Check the connection and try again.</p><button className="button secondary" onClick={retry}>Try again</button></div>
          : <ChooseStep catalogue={catalogue} studio={studio} onGenerated={() => go('review')} />)}
      {step === 'review' && <ReviewStep studio={studio} catalogue={ready} onContinue={() => go('export')} />}
      {step === 'export' && <ExportStep studio={studio} onBackToReview={() => go('review')} />}
    </main>

    <dialog ref={about} className="dialog" aria-labelledby="about-title">
      <h2 id="about-title">About this studio</h2>
      <p>SomaPath prepares Senior 1 mathematics workbooks from the NCDC lower secondary syllabus (copyright 2019; we have not confirmed it is the latest edition). Practice is ready for 31 learning outcomes across all 14 S1 topics. Other outcomes are not available yet.</p>
      <p>Each workbook follows the NCDC sample papers and teacher guide: guided practice, short-response items, extended items with linked parts, and an optional Situation of Integration. The studio calculates and checks every answer. Scores and rubrics are proposals for teacher review, not an official scoring guide.</p>
      <p>In demo mode, every story is prepared in advance. In live mode, an AI service rewords the stories only; it never changes the numbers, questions or answers. All people in the stories are fictional.</p>
      <p>The studio collects no learner names or personal details. Your draft is saved in this browser only.</p>
      <div className="dialog-actions"><button className="button primary" onClick={() => about.current?.close()}>Close</button></div>
    </dialog>
    {confirmDialog}
  </>;
}
