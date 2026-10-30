import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { isOpenMuseModel } from '@somapath/shared';
import { SyllabusText } from '../../components/SyllabusText.tsx';
import { useEffect, useRef, useState } from 'react';
import { checkBlueprint, scoreText, termTestCatalogue, TermTestSettingsSchema,
  type CurriculumCatalogue, type ExportTermTestRequest, type ModelProvider, type TermTestSettings } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { downloadBlob, exportTermTest } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import { useTermTest } from './useTermTest.ts';
import { TermTestReview } from './TermTestReview.tsx';
import { useHashStep } from '../../lib/useHashStep.ts';
import { useNotify } from '../../lib/notifications.ts';
import { SchoolBranding } from '../print/index.ts';
import { usePrintSettings } from '../../lib/print-settings.ts';

const VIEWS = ['choose', 'plan', 'check', 'print'] as const;
type View = typeof VIEWS[number];
type Confirm = (options: { title: string; body: string; confirmLabel: string }) => Promise<boolean>;
const NUMBER_FIELD = 'min-h-11 w-full min-w-0 rounded-control border-[1.5px] border-line bg-surface px-3 py-2';
const STEP_NAMES: Record<View, string> = { choose: 'Choose', plan: 'Plan', check: 'Check', print: 'Print' };
const TITLES: Record<View, string> = { choose: 'Build a term test', plan: 'Check the test plan', check: 'Check the test', print: 'Print the test' };
const STYLE_NOTES = {
  'Senior 1': 'School papers commonly use 2–5 compulsory items and 90–120 minutes.',
  'Senior 2': 'School papers commonly use 3–6 items and 90–135 minutes. Formats vary.',
  'Senior 3': 'School papers commonly use 4–6 items and 120–150 minutes. Formats vary.',
  'Senior 4': 'The UCE layout commonly uses six items with choice and 135 minutes. This classroom builder makes all items compulsory.',
};

export function TermTestScreen({ catalogue, provider, onBack, confirm }: {
  catalogue: CurriculumCatalogue; provider: ModelProvider | null; onBack: () => void; confirm: Confirm;
}) {
  const studio = useTermTest();
  const { draft, busy } = studio;
  const notify = useNotify();
  const { branding } = usePrintSettings();
  const [requestedView, setView] = useHashStep(VIEWS, 'choose');
  const [settings, setSettings] = useState<TermTestSettings>(() => draft?.settings ?? { subject: 'Mathematics', gradeOrAgeBand: 'Senior 1', term: 1, itemCount: 3, durationMinutes: 90 });
  const [reviewed, setReviewed] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [download, setDownload] = useState<{ phase: 'idle' | 'working' | 'done' | 'failed'; message: string; kind?: ExportTermTestRequest['kind'] }>({ phase: 'idle', message: '' });
  const exporting = useRef<AbortController | null>(null);
  useEffect(() => () => exporting.current?.abort(), []);
  const selected = termTestCatalogue(catalogue, settings);
  const issues = draft ? checkBlueprint(draft.blueprint, catalogue, draft.settings) : [];
  const settingsValid = TermTestSettingsSchema.safeParse(settings).success && selected.objectives.length > 0;
  const ready = !!draft && !draft.dirty && !issues.length;
  const view = !draft ? 'choose' : !ready && (requestedView === 'check' || requestedView === 'print') ? 'plan' : requestedView;
  useEffect(() => { if (view !== requestedView) setView(view, { replace: true }); }, [view, requestedView, setView]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => { window.scrollTo({ top: 0 }); document.getElementById('term-test-title')?.focus(); });
    return () => cancelAnimationFrame(frame);
  }, [view]);
  const locked = busy || download.phase === 'working';
  const terms = [...new Set(catalogue.topics.filter((topic) => topic.subject === 'Mathematics' && topic.gradeOrAgeBand === settings.gradeOrAgeBand).flatMap((topic) => topic.term ? [topic.term] : []))].sort();
  const available = draft ? termTestCatalogue(catalogue, draft.settings) : selected;
  const go = (next: View) => setView(next);
  const changed = () => { setReviewed(false); setDownload({ phase: 'idle', message: '' }); };

  async function generate() {
    if (draft && !await confirm({ title: 'Replace this term test?', body: 'A successful request replaces the current blueprint and items. Your work is kept if the request fails.', confirmLabel: 'Plan a new test' })) return;
    changed();
    if (await studio.generate({ ...settings, ...(provider ? { provider } : {}) })) go('plan');
  }
  function changeScores(index: number, scores: number) {
    if (!draft) return;
    const items = draft.blueprint.items.map((item, position) => position === index ? { ...item, scores } : item);
    studio.edit({ items, total: items.reduce((sum, item) => sum + item.scores, 0) }); changed();
  }
  function swap(index: number, outcomeId: string) {
    if (!draft) return;
    studio.edit({ ...draft.blueprint, items: draft.blueprint.items.map((item, position) => position === index
      ? { ...item, outcomeId, reason: 'Teacher-selected outcome.' } : item) }); changed();
  }
  function remove(index: number) {
    if (!draft) return;
    const items = draft.blueprint.items.filter((_, position) => position !== index);
    studio.edit({ items, total: items.reduce((sum, item) => sum + item.scores, 0) }); changed();
  }
  async function build() {
    if (!draft || issues.length) return;
    changed();
    if (draft.dirty && !await studio.generate({ ...draft.settings, blueprint: draft.blueprint, provider: draft.test.provider })) return;
    go('check');
  }
  async function leave() {
    if (draft?.dirty && !await confirm({ title: 'Leave this edited blueprint?', body: 'Build and review your edited blueprint before leaving to keep a checked version. You can also stay and finish the test.', confirmLabel: 'Leave test' })) return;
    onBack();
  }
  async function downloadPdf(kind: ExportTermTestRequest['kind']) {
    if (!draft || !ready || !reviewed || locked) return;
    const controller = new AbortController(); exporting.current = controller;
    setDownload({ phase: 'working', message: 'Preparing the checked PDF…', kind });
    try {
      const blob = await exportTermTest({ settings: draft.settings, blueprint: draft.blueprint, provider: draft.test.provider,
        ...(draft.test.model ? { model: draft.test.model } : {}), ...(branding ? { branding } : {}), planningLabel: draft.test.planningLabel, kind, reviewed: true }, controller.signal);
      if (controller.signal.aborted) return;
      downloadBlob(blob, `term-test-${draft.settings.gradeOrAgeBand.toLowerCase().replaceAll(' ', '-')}-term-${draft.settings.term}-${kind}.pdf`);
      setDownload({ phase: 'done', message: kind === 'student' ? 'Learners’ copy downloaded.' : 'Teacher’s copy downloaded.' });
      notify(kind === 'student' ? 'Learners’ copy downloaded.' : 'Teacher’s copy downloaded.');
    } catch (error) { if (!controller.signal.aborted) { const friendly = describeError(error); setDownload({ phase: 'failed', message: `${friendly.title}. ${friendly.detail}` }); } }
  }

  return <section className="min-w-0" aria-busy={locked}>
    <button className="button quiet mb-3" disabled={locked} onClick={() => void leave()}>Back to workbooks</button>
    <nav aria-label="Term test steps" className="mb-5">
      <ol className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-4">{VIEWS.map((step, index) => <li key={step}><button
        className={`flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-pill px-3 font-display font-bold disabled:cursor-not-allowed disabled:opacity-60 ${view === step ? 'bg-ink text-on-action' : 'bg-surface text-ink hover:bg-action-tint'}`}
        aria-current={view === step ? 'step' : undefined} aria-describedby={!draft || !ready ? 'test-step-reason' : undefined}
        disabled={locked || (step === 'plan' && !draft) || ((step === 'check' || step === 'print') && !ready)} onClick={() => go(step)}><span aria-hidden="true">{index + 1}.</span> {STEP_NAMES[step]}</button></li>)}</ol>
      {(!draft || !ready) && <p id="test-step-reason" className="mb-0 mt-2 text-sm text-ink-muted">{!draft ? 'Choose the settings and plan the test to continue.' : 'Build the edited test plan before continuing to Check or Print.'}</p>}
    </nav>
    <div className="step-heading"><h1 id="term-test-title" tabIndex={-1}>{TITLES[view]}</h1>
      <p>{provider === 'meta' ? 'Muse drafts the test plan.' : 'Demo mode uses a prepared test plan.'} The studio builds the questions and checks the maths. You review before printing.</p></div>
    {draft && <div className="mb-5 rounded-control border border-line-soft bg-surface p-4">
      <p className="m-0 font-bold">Uganda · {draft.settings.gradeOrAgeBand} · Mathematics · Term {draft.settings.term} · {draft.settings.durationMinutes} minutes</p>
      <p className="mt-2"><span className={`badge ${draft.test.planningLabel === 'Muse planned this paper' ? 'badge-muse' : 'badge-draft'}`}>{draft.test.planningLabel}{isOpenMuseModel(draft.test.model) ? ' (open Muse model on Baseten)' : ''}</span> <span className="badge badge-draft">Prepared items and worked solutions</span>{draft.dirty && <span className="badge badge-edited">Edited by you · rebuild required</span>}</p>
      {draft.test.provider === 'mock' && <p>Demo mode: no live Muse call.</p>}
      <p className="mb-0 text-sm">Not an official or approved paper. Proposed scores, not an official marking scheme. Catalogue practice coverage is partial.</p>
    </div>}
    {busy && <p role="status" className="message message-warn">Planning or building the checked test. Your existing work is kept. <button className="button quiet" onClick={studio.cancel}>Cancel</button></p>}
    {studio.state.phase === 'failed' && <p className="message message-error" role="alert">{studio.state.error} Your previous blueprint and edits are kept.</p>}
    {studio.offered && <div className="message message-warn"><p>Muse’s blueprint was rejected. Your previous blueprint and edits are kept until you choose the prepared version.</p>
      <ul>{studio.offered.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
      <button className="button secondary" onClick={() => { changed(); studio.acceptPrepared(); go('plan'); }}>Use prepared blueprint</button></div>}
    {draft && draft.test.reasons.length > 0 && <div className="message message-warn"><p>Muse’s blueprint was rejected. This paper uses the prepared blueprint.</p><ul>{draft.test.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>}

    {view === 'choose' && <div className="panel">
      <h2>Mathematics · Uganda lower secondary</h2>
      <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div><label htmlFor="test-class">Class</label><select id="test-class" value={settings.gradeOrAgeBand} disabled={locked} onChange={(event) => {
          const grade = TermTestSettingsSchema.shape.gradeOrAgeBand.parse(event.target.value);
          setSettings({ ...settings, gradeOrAgeBand: grade, term: 1, durationMinutes: grade === 'Senior 4' ? 135 : grade === 'Senior 3' ? 120 : 90 });
        }}>{TermTestSettingsSchema.shape.gradeOrAgeBand.options.map((grade) => <option key={grade}>{grade}</option>)}</select></div>
        <div><label htmlFor="test-term">Term</label><select id="test-term" value={settings.term} disabled={locked} onChange={(event) => setSettings({ ...settings, term: Number(event.target.value) })}>{terms.map((term) => <option key={term} value={term}>{term}</option>)}</select></div>
        <div><label htmlFor="test-count">Number of items (2–6)</label><input className={NUMBER_FIELD} id="test-count" type="number" min={2} max={6} value={settings.itemCount} disabled={locked} onChange={(event) => setSettings({ ...settings, itemCount: Number(event.target.value) })} /></div>
        <div><label htmlFor="test-duration">Duration in minutes (30–180)</label><input className={NUMBER_FIELD} id="test-duration" type="number" min={30} max={180} value={settings.durationMinutes} disabled={locked} onChange={(event) => setSettings({ ...settings, durationMinutes: Number(event.target.value) })} /></div>
      </div>
      <p>{STYLE_NOTES[settings.gradeOrAgeBand]} These are observed school-paper patterns, not an official format.</p>
      <p>{selected.objectives.length} verified practice outcomes across {selected.topics.length} available topics. This is a sample of available practice, not full syllabus coverage.</p>
      {!settingsValid && <p className="message message-warn">Choose a term with available practice, 2–6 items and a duration of 30–180 whole minutes.</p>}
      <button className="button primary" disabled={locked || !provider || !settingsValid} aria-busy={busy} onClick={() => void generate()}><BusyButtonLabel busy={busy} pending="Planning term test…">Plan term test</BusyButtonLabel></button>
    </div>}

    {view === 'plan' && draft && <>
      <p>The test plan lists the outcomes, question types and proposed scores. Check these before building the questions.</p>
      <div role="status" aria-live="polite" className={`message ${issues.length ? 'message-error' : 'message-success'}`}><p>{issues.length ? 'Blueprint checks failed.' : 'Blueprint checks passed.'}</p>{issues.length > 0 && <ul>{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}</div>
      <p>{draft.blueprint.items.length} items · {scoreText(draft.blueprint.total)} (proposed). Score-step weights are distributed by code from the existing scoring criteria.</p>
      <div className="grid min-w-0 gap-4">{draft.blueprint.items.map((item, index) => {
        const outcome = available.objectives.find((candidate) => candidate.id === item.outcomeId);
        const topic = available.topics.find((candidate) => candidate.id === outcome?.topicId);
        return <article className="panel min-w-0" key={index}>
          <h2>Item {index + 1} · {topic?.title ?? 'Unavailable topic'}</h2>
          <p>{item.kind === 'extended' ? 'Situation with linked parts' : 'Short-response block'} · {item.difficulty === 'easy' ? 'Gentler start' : item.difficulty === 'medium' ? 'Core difficulty' : 'More challenging'}</p>
          <ProvenanceBlock kind="official" source={<>{outcome?.source.title} · {outcome?.source.pageOrSection} · {item.outcomeId}</>}>{outcome ? <SyllabusText text={outcome.objectiveText} /> : item.outcomeId}</ProvenanceBlock>
          <p><strong>Planning reason:</strong> {item.reason}</p>
          <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_180px]">
            <div className="min-w-0"><label htmlFor={`swap-${index}`}>Outcome for item {index + 1}</label><select className="min-w-0 max-w-full" id={`swap-${index}`} value={item.outcomeId} disabled={locked} onChange={(event) => swap(index, event.target.value)}>{available.objectives.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.topic}: {candidate.objectiveText}</option>)}</select></div>
            <div><label htmlFor={`scores-${index}`}>Scores for item {index + 1} (5–40)</label><input className={NUMBER_FIELD} id={`scores-${index}`} type="number" min={5} max={40} value={item.scores} disabled={locked} onChange={(event) => changeScores(index, Number(event.target.value))} /></div>
          </div><button className="button quiet mt-3" disabled={locked} onClick={() => remove(index)}>Remove item {index + 1}</button>
        </article>;
      })}</div>
      <div className="my-5 flex flex-wrap gap-3"><button className="button secondary" disabled={locked} onClick={() => go('choose')}>Back to Choose</button><button className="button primary" disabled={locked || issues.length > 0} aria-busy={busy} onClick={() => void build()}><BusyButtonLabel busy={busy} pending="Building and checking test…">Build and check test</BusyButtonLabel></button></div>
    </>}

    {view === 'check' && draft && ready && <>
      <div className="panel mb-5"><label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={showAnswers} onChange={(event) => setShowAnswers(event.target.checked)} />Show answers and worked solutions</label>
        <p>Check the item wording, calculations, proposed scores and curriculum coverage. Drawing tasks need teacher assessment.</p>
        <p className="mb-0 text-sm text-ink-muted">Answers stay hidden until you turn them on. Continue to Print after reading the questions below.</p></div>
      <TermTestReview test={draft.test} showAnswers={showAnswers} />
      <div className="my-5 flex flex-wrap gap-3"><button className="button secondary" onClick={() => go('plan')}>Back to Plan</button><button className="button primary" onClick={() => go('print')}>Continue to print</button></div>
    </>}
    {view === 'print' && draft && ready && <div className="panel">
      <SchoolBranding />
      <h2>Two separate PDFs</h2><p>{draft.settings.itemCount} compulsory items · {draft.settings.durationMinutes} minutes · {scoreText(draft.blueprint.total)} (proposed)</p>
      <p>The learners’ copy contains the questions and working space, without answers. The separate teacher’s copy is a scoring guide with full worked solutions and proposed scores.</p>
      <p className="message message-warn">Proposed scores, not an official marking scheme. Check the prepared items against what the class has been taught.</p>
      <label className="my-4 flex min-h-11 items-center gap-3"><input type="checkbox" checked={reviewed} disabled={locked} onChange={(event) => setReviewed(event.target.checked)} />I have reviewed the items, worked solutions, scores and curriculum coverage.</label>
      <div className="flex flex-wrap gap-3"><button className="button primary" disabled={!reviewed || locked} aria-busy={download.phase === 'working' && download.kind === 'student'} aria-describedby={!reviewed ? 'test-download-reason' : undefined} onClick={() => void downloadPdf('student')}><BusyButtonLabel busy={download.phase === 'working' && download.kind === 'student'} pending="Preparing learners’ PDF…">Download learners’ copy</BusyButtonLabel></button><button className="button secondary" disabled={!reviewed || locked} aria-busy={download.phase === 'working' && download.kind === 'scoring-guide'} aria-describedby={!reviewed ? 'test-download-reason' : undefined} onClick={() => void downloadPdf('scoring-guide')}><BusyButtonLabel busy={download.phase === 'working' && download.kind === 'scoring-guide'} pending="Preparing teacher’s PDF…">Download teacher’s copy</BusyButtonLabel></button></div>
      {!reviewed && <p id="test-download-reason" className="field-help mt-2">Tick the review box above to download.</p>}
      {download.phase !== 'done' && <p role={download.phase === 'failed' ? 'alert' : 'status'}>{download.message}</p>}
      <button className="button secondary" disabled={locked} onClick={() => go('check')}>Back to Check</button>
    </div>}
  </section>;
}
