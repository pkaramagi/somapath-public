import { useEffect, useRef } from 'react';
import { isSupportedPracticeObjective, practiceLabel, type CurriculumCatalogue } from '@somapath/shared';
import { ContextBar } from './components/ContextBar.tsx';
import { DemoBanner } from './components/DemoBanner.tsx';
import { StepNav, type Step } from './components/StepNav.tsx';
import { Welcome, type Country } from './components/Welcome.tsx';
import { DIALOG, DIALOG_ACTIONS, useConfirm } from './components/ConfirmDialog.tsx';
import { PAGE } from './components/layout.ts';
import { ChooseStep } from './features/curriculum/ChooseStep.tsx';
import { useCurriculum } from './features/curriculum/useCurriculum.ts';
import { ReviewStep } from './features/workbook/ReviewStep.tsx';
import { useWorkbookStudio } from './features/workbook/useWorkbookStudio.ts';
import { ExportStep } from './features/export/ExportStep.tsx';
import { ZambiaEceStudio } from './features/zambia-ece/ZambiaEceStudio.tsx';
import { TermPlanScreen } from './features/term-plan/TermPlanScreen.tsx';
import { navigate, parseRoute, studioPath, usePath, type Screen } from './lib/router.ts';
import { TermTestScreen } from './features/term-test/index.ts';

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

function UgandaStudio({ screen, onChangeCountry }: { screen: Screen | null; onChangeCountry: () => void }) {
  const { confirm, element: confirmDialog } = useConfirm();
  const studio = useWorkbookStudio(confirm);
  const { catalogue, retry } = useCurriculum();
  // The address is the source of truth. /uganda opens the saved draft if there is one; Review and Export
  // need a draft, so without one they show Choose and the address is corrected.
  const wanted: Screen = screen ?? (studio.review ? 'review' : 'choose');
  const resolved: Screen = (wanted === 'review' || wanted === 'export') && !studio.review ? 'choose' : wanted;
  useEffect(() => { if (resolved !== screen) navigate(studioPath('UG', resolved), { replace: true }); }, [resolved, screen]);
  const planning = resolved === 'term-plan';
  const termTesting = resolved === 'term-test';
  const step: Step = planning || termTesting ? 'choose' : resolved as Step;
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
  const go = (next: Screen) => { moved.current = true; navigate(studioPath('UG', next)); window.scrollTo({ top: 0 }); };
  useEffect(() => { if (moved.current) document.getElementById(planning ? 'term-plan-title' : termTesting ? 'term-test-title' : 'step-title')?.focus(); }, [resolved, planning, termTesting]);
  const coverage = ready ? mathsCoverage(ready) : [];

  return <>
    <ContextBar country="Uganda" grade={planning || termTesting ? null : topic?.gradeOrAgeBand ?? null} subject={planning || termTesting ? null : topic?.subject ?? null} topic={planning || termTesting ? null : topic?.title ?? null} periods={planning || termTesting ? null : topic?.plannedPeriods ?? null} outcome={termTesting ? 'Term test' : planning ? 'Term planner' : practiceLabel(contextId) ?? null} mode={provider} available={available} onMode={studio.modelProvider.choose} onAbout={() => about.current?.showModal?.()} onChangeCountry={onChangeCountry} />
    {!planning && !termTesting && <StepNav current={step} onSelect={go} available={{
      choose: null,
      review: studio.review ? null : 'Generate a draft first.',
      export: studio.review ? null : 'Generate a draft first.',
    }} />}
    <main id="main" className={PAGE}>
      {provider === 'mock' && <DemoBanner />}
      {studio.modelProvider.state.status === 'error' && <p className="message message-warn">The drafting service could not be reached. You can still review, edit and export a saved draft. <button className="button quiet" onClick={studio.modelProvider.retry}>Check again</button></p>}
      {!studio.storageAvailable && <p className="message message-warn">This browser is not saving drafts. Download your PDFs before closing the page.</p>}

      {planning && ready && <TermPlanScreen catalogue={ready} provider={provider} confirm={confirm} onBack={() => go('choose')} onWorkbook={(id) => { studio.chooseObjective(id); go('choose'); }} />}
      {termTesting && ready && <TermTestScreen catalogue={ready} provider={provider} confirm={confirm} onBack={() => go('choose')} />}
      {!planning && !termTesting && step === 'choose' && (catalogue.status === 'loading' ? <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Loading the curriculum…</p>
        : catalogue.status === 'error' ? <div className="message message-error" role="alert"><p>The curriculum list could not be loaded. Check the connection and try again.</p><button className="button secondary" onClick={retry}>Try again</button></div>
          : <ChooseStep catalogue={catalogue} studio={studio} onGenerated={() => go('review')} onPlanTerm={() => go('term-plan')} onTermTest={() => go('term-test')} />)}
      {!planning && !termTesting && step === 'review' && <ReviewStep studio={studio} catalogue={ready} onContinue={() => go('export')} />}
      {!planning && !termTesting && step === 'export' && <ExportStep studio={studio} onBackToReview={() => go('review')} />}
    </main>

    <dialog ref={about} className={DIALOG} aria-labelledby="about-title">
      <h2 id="about-title">About this studio</h2>
      <p>SomaPath prepares Uganda lower-secondary mathematics workbooks, Senior 1 to Senior 4, from the NCDC syllabus (copyright 2019; we have not confirmed it is the latest edition). SomaPath is independent: NCDC has not reviewed or approved it. English has a first set of 32 outcomes: punctuation, grammar rewriting, letters and requests, a composition, comprehension, summary and listening; English answer keys are proposals and writing is marked by the teacher with a rubric.</p>
      {coverage.length > 0 ? <ul className="about-coverage mb-3 pl-6">{coverage.map((row) => <li key={row.grade}><strong>{row.grade}:</strong> practice for {row.outcomes === row.total ? `all ${row.total}` : `${row.outcomes} of ${row.total}`} learning outcomes, in {row.covered} of {row.topics} topics{row.outcomes === row.total ? '' : ' (partial)'}.</li>)}</ul>
        : <p>Practice is ready for some learning outcomes in each class. Other outcomes are not available yet.</p>}
      <p>Each workbook follows the NCDC sample papers and teacher guide: guided practice, short-response items, extended items with linked parts, and an optional Situation of Integration. For mathematics, the studio calculates and checks every answer. Scores and rubrics are proposals for teacher review, not an official scoring guide.</p>
      <p>In demo mode, every story is prepared in advance and Muse features show fixed examples. In AI mode, Muse (a Meta AI model) rewords the stories, can write extended items, reads past papers and suggests clearer wording. Muse never writes a mathematics answer: the studio calculates and checks every one. For English, Muse writes short items and writing tasks, and the studio checks them (for example, a punctuation answer must keep every word). All people in the stories are fictional.</p>
      <p>The studio collects no learner names or personal details. Your draft is saved in this browser only.</p>
      <div className={DIALOG_ACTIONS}><button className="button primary" onClick={() => about.current?.close()}>Close</button></div>
    </dialog>
    {confirmDialog}
  </>;
}

const COUNTRY_KEY = 'somapath.country';
function savedCountry(): Country | null {
  try { const value = localStorage.getItem(COUNTRY_KEY); return value === 'UG' || value === 'ZM' ? value : null; } catch { return null; }
}

/** The first address: a returning teacher skips the welcome page, and unknown addresses go to it. */
function startPath(path: string): string {
  const route = parseRoute(path);
  if (!route) return '/';
  const saved = savedCountry();
  return route.kind === 'welcome' && saved ? studioPath(saved) : path;
}

/** The welcome screen chooses the country; the choice is remembered, and drafts for both countries stay saved. */
export default function App() {
  const path = usePath(startPath);
  const route = parseRoute(path);
  useEffect(() => { if (!route) navigate('/', { replace: true }); }, [route]);
  const choose = (next: Country) => {
    try { localStorage.setItem(COUNTRY_KEY, next); } catch { /* The choice still applies for this visit. */ }
    navigate(studioPath(next)); window.scrollTo({ top: 0 });
  };
  const change = () => {
    try { localStorage.removeItem(COUNTRY_KEY); } catch { /* Nothing was remembered. */ }
    navigate('/'); window.scrollTo({ top: 0 });
  };
  if (!route || route.kind === 'welcome') return <Welcome onChoose={choose} />;
  return <>
    <a className="skip-link print:hidden" href="#main">Skip to the studio</a>
    {route.country === 'UG' ? <UgandaStudio key="UG" screen={route.screen} onChangeCountry={change} /> : <ZambiaEceStudio key="ZM" screen={route.screen} onChangeCountry={change} />}
  </>;
}
