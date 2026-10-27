import { useEffect, useRef, useState } from 'react';
import { isSupportedPracticeObjective, practiceLabel, type CurriculumCatalogue } from '@somapath/shared';
import { ContextBar } from './components/ContextBar.tsx';
import { StepNav, type Step } from './components/StepNav.tsx';
import { useConfirm } from './components/ConfirmDialog.tsx';
import { ChooseStep } from './features/curriculum/ChooseStep.tsx';
import { useCurriculum } from './features/curriculum/useCurriculum.ts';
import { ReviewStep } from './features/workbook/ReviewStep.tsx';
import { useWorkbookStudio } from './features/workbook/useWorkbookStudio.ts';
import { ExportStep } from './features/export/ExportStep.tsx';
import { ZambiaEceStudio } from './features/zambia-ece/ZambiaEceStudio.tsx';

/** Mathematics practice coverage by class, counted from the catalogue so the About text cannot drift. */
function mathsCoverage(catalogue: CurriculumCatalogue) {
  const topics = catalogue.topics.filter((topic) => topic.subject === 'Mathematics');
  const ready = catalogue.objectives.filter((objective) => objective.verification.status === 'verified' && isSupportedPracticeObjective(objective.id));
  return [...new Set(topics.map((topic) => topic.gradeOrAgeBand))].sort().map((grade) => {
    const classTopics = topics.filter((topic) => topic.gradeOrAgeBand === grade);
    const outcomes = ready.filter((objective) => classTopics.some((topic) => topic.id === objective.topicId)).length;
    const total = classTopics.reduce((sum, topic) => sum + topic.totalOutcomes, 0);
    const covered = classTopics.filter((topic) => ready.some((objective) => objective.topicId === topic.id)).length;
    return { grade, outcomes, total, covered, topics: classTopics.length };
  }).filter((row) => row.outcomes > 0);
}

function UgandaStudio() {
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
  // The mode for new drafts; each draft keeps the label of the mode it was made in.
  const provider = studio.modelProvider.state.status === 'ready' ? studio.modelProvider.state.provider : null;
  const available = studio.modelProvider.state.status === 'ready' ? studio.modelProvider.state.available : [];
  // Each step's heading takes focus, so keyboard and screen-reader users start at the top of the new step.
  // The focus waits for the new step to render; it is not moved on the first page load.
  const moved = useRef(false);
  const go = (next: Step) => { moved.current = true; setStep(next); window.scrollTo({ top: 0 }); };
  useEffect(() => { if (moved.current) document.getElementById('step-title')?.focus(); }, [step]);
  const coverage = ready ? mathsCoverage(ready) : [];

  return <>
    <ContextBar country="Uganda" grade={topic?.gradeOrAgeBand ?? null} subject={topic?.subject ?? null} topic={topic?.title ?? null} periods={topic?.plannedPeriods ?? null} outcome={practiceLabel(contextId) ?? null} mode={provider} available={available} onMode={studio.modelProvider.choose} onAbout={() => about.current?.showModal?.()} />
    <StepNav current={step} onSelect={go} available={{
      choose: null,
      review: studio.review ? null : 'Generate a draft first.',
      export: studio.review ? null : 'Generate a draft first.',
    }} />
    <main id="main" className="page">
      {provider === 'mock' && <p className="message message-demo">Demo mode: drafts use prepared stories with checked maths. Muse features (reading a past paper, local stories, checking the wording) need AI mode; here they show fixed examples or a simple check.</p>}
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
      <p>SomaPath prepares Uganda lower-secondary mathematics workbooks, Senior 1 to Senior 4, from the NCDC syllabus (copyright 2019; we have not confirmed it is the latest edition). SomaPath is independent: NCDC has not reviewed or approved it. English has a first set of 32 outcomes: punctuation, grammar rewriting, letters and requests, a composition, comprehension, summary and listening; English answer keys are proposals and writing is marked by the teacher with a rubric.</p>
      {coverage.length > 0 ? <ul className="about-coverage">{coverage.map((row) => <li key={row.grade}><strong>{row.grade}:</strong> practice for {row.outcomes === row.total ? `all ${row.total}` : `${row.outcomes} of ${row.total}`} learning outcomes, in {row.covered} of {row.topics} topics{row.outcomes === row.total ? '' : ' (partial)'}.</li>)}</ul>
        : <p>Practice is ready for some learning outcomes in each class. Other outcomes are not available yet.</p>}
      <p>Each workbook follows the NCDC sample papers and teacher guide: guided practice, short-response items, extended items with linked parts, and an optional Situation of Integration. For mathematics, the studio calculates and checks every answer. Scores and rubrics are proposals for teacher review, not an official scoring guide.</p>
      <p>In demo mode, every story is prepared in advance and Muse features show fixed examples. In AI mode, Muse (a Meta AI model) rewords the stories, can write extended items, reads past papers and suggests clearer wording. Muse never writes a mathematics answer: the studio calculates and checks every one. For English, Muse writes short items and writing tasks, and the studio checks them (for example, a punctuation answer must keep every word). All people in the stories are fictional.</p>
      <p>The studio collects no learner names or personal details. Your draft is saved in this browser only.</p>
      <div className="dialog-actions"><button className="button primary" onClick={() => about.current?.close()}>Close</button></div>
    </dialog>
    {confirmDialog}
  </>;
}

export default function App() {
  const [country, setCountry] = useState<'UG' | 'ZM'>('UG');
  return <>
    <a className="skip-link" href="#main">Skip to the studio</a>
    <div className="country-choice" role="group" aria-label="Country">
      <span>Country</span>
      <button className={`country-option${country === 'UG' ? ' selected' : ''}`} aria-pressed={country === 'UG'} onClick={() => setCountry('UG')}>Uganda</button>
      <button className={`country-option${country === 'ZM' ? ' selected' : ''}`} aria-pressed={country === 'ZM'} onClick={() => setCountry('ZM')}>Zambia</button>
    </div>
    {country === 'UG' ? <UgandaStudio /> : <ZambiaEceStudio />}
  </>;
}
