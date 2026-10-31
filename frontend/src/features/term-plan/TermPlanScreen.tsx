import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { isOpenMuseModel } from '@somapath/shared';
import { SyllabusText } from '../../components/SyllabusText.tsx';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { checkTermPlan, defaultTermLessons, termCatalogue, termSettingsIssues,
  type CurriculumCatalogue, type ModelProvider, type TermPlanSettings } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { useTermPlan } from './useTermPlan.ts';
import { StepNav } from '../../components/StepNav.tsx';
import { useHashStep } from '../../lib/useHashStep.ts';
import { TermPlanSetup } from './TermPlanSetup.tsx';
import { TermPlanWeekEditor } from './TermPlanWeekEditor.tsx';
import { useNotify } from '../../lib/notifications.ts';
import { SchoolBranding, SchoolPrintHeading } from '../print/index.ts';

const STEPS = ['choose', 'check', 'print'] as const;

type Confirm = (options: { title: string; body: string; confirmLabel: string }) => Promise<boolean>;
export function TermPlanScreen({ catalogue, provider, onWorkbook, onBack, confirm }: {
  catalogue: CurriculumCatalogue; provider: ModelProvider | null; onWorkbook: (id: string) => void; onBack: () => void; confirm: Confirm;
}) {
  const planner = useTermPlan();
  const notify = useNotify();
  const { state } = planner;
  const [requestedStep, setStep] = useHashStep(STEPS, 'choose');
  const subjects = [...new Set(catalogue.topics.filter((topic) => topic.countryCode === 'UG' && topic.verification.status === 'verified').map((topic) => topic.subject))].sort();
  const first = { subject: subjects[0] ?? '', gradeOrAgeBand: 'Senior 1', term: 1 };
  const [settings, setSettings] = useState<TermPlanSettings>(() => state.draft?.settings ?? { ...first, weeks: 12, lessonsPerWeek: defaultTermLessons(catalogue, first) });
  const [reviewed, setReviewed] = useState(false);
  const [copyError, setCopyError] = useState('');
  const [activeWeek, setActiveWeek] = useState(0);
  const [printScope, setPrintScope] = useState('whole');
  // The week being printed on its own; null prints the whole term.
  const [printWeek, setPrintWeek] = useState<number | null>(null);
  const selection = termCatalogue(catalogue, settings);
  const settingsIssues = termSettingsIssues(catalogue, settings);
  const draft = state.draft;
  const step = draft ? requestedStep : 'choose';
  useEffect(() => { if (requestedStep !== step) setStep(step, { replace: true }); }, [requestedStep, step, setStep]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById('term-plan-title');
      target?.scrollIntoView?.({ block: 'start' }); target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [step]);
  const issues = draft ? checkTermPlan(draft.plan, catalogue, draft.settings) : [];
  const loading = state.phase === 'loading';
  const printable = !!draft && !state.offered && !issues.length && reviewed && !loading;
  const incomplete = selection.topics.reduce((sum, topic) => sum + topic.totalOutcomes, 0) - selection.objectives.length;

  function changeSelection(change: Partial<TermPlanSettings>) {
    const next = { ...settings, ...change };
    const matching = catalogue.topics.filter((topic) => topic.subject === next.subject);
    if (!matching.some((topic) => topic.gradeOrAgeBand === next.gradeOrAgeBand)) next.gradeOrAgeBand = matching[0]?.gradeOrAgeBand ?? '';
    if (!matching.some((topic) => topic.gradeOrAgeBand === next.gradeOrAgeBand && topic.term === next.term)) next.term = matching.find((topic) => topic.gradeOrAgeBand === next.gradeOrAgeBand)?.term ?? 1;
    next.lessonsPerWeek = defaultTermLessons(catalogue, next);
    setSettings(next);
  }
  async function generate() {
    if (draft && !await confirm({ title: 'Replace this term plan?', body: 'A new plan replaces this draft and your edits after it arrives. Copy or print it first to keep a separate version.', confirmLabel: 'Draft a new plan' })) return;
    setReviewed(false); setCopyError('');
    const startedAt = window.location.href;
    if (await planner.generate({ ...settings, ...(provider ? { provider } : {}) })) {
      setActiveWeek(0);
      setPrintScope('whole');
      if (window.location.href === startedAt) setStep('check');
    }
  }
  async function leave(action: () => void) {
    if (state.edited && !planner.storageAvailable && !await confirm({ title: 'Leave this unsaved plan?', body: 'Browser storage is unavailable. Copy or print this plan before leaving to keep your edits.', confirmLabel: 'Leave plan' })) return;
    action();
  }
  function edit(weekIndex: number, lessonIndex: number, field: 'title' | 'activity', value: string) {
    if (!draft) return;
    planner.edit({ weeks: draft.plan.weeks.map((week, index) => index === weekIndex ? { ...week,
      lessons: week.lessons.map((lesson, row) => row === lessonIndex ? { ...lesson, [field]: value } : lesson) } : week) });
    setReviewed(false); setCopyError('');
  }
  function move(position: number, direction: -1 | 1) {
    if (!draft) return;
    const lessons = draft.plan.weeks.flatMap((week) => week.lessons);
    const from = lessons[position]; const to = lessons[position + direction];
    if (!from || !to) return;
    lessons[position] = to; lessons[position + direction] = from;
    let offset = 0;
    planner.edit({ weeks: draft.plan.weeks.map((week) => { const next = { ...week, lessons: lessons.slice(offset, offset + week.lessons.length) }; offset += week.lessons.length; return next; }) });
    setReviewed(false); setCopyError('');
  }
  async function copy() {
    if (!draft || !printable) return;
    const context = `Uganda | ${draft.settings.subject} | ${draft.settings.gradeOrAgeBand} | Term ${draft.settings.term}`;
    const rows = draft.plan.weeks.flatMap((week) => week.lessons.length ? week.lessons.map((lesson) => [week.week, lesson.outcomeId,
      catalogue.objectives.find((outcome) => outcome.id === lesson.outcomeId)?.objectiveText ?? '', lesson.title, lesson.activity].join('\t'))
      : [[week.week, '', '', 'No lessons allocated', ''].join('\t')]);
    try { await navigator.clipboard.writeText([context, `${draft.label}${isOpenMuseModel(draft.model) ? ' (open Muse model on Baseten)' : ''}${draft.provider === 'mock' ? ' | Demo content' : ''} | Reviewed by teacher`,
      'Not an official curriculum resource. Each row is one 40-minute period.', 'Week\tOutcome ID\tSyllabus outcome\tLesson title\tActivity', ...rows].join('\n')); setCopyError(''); notify('Term plan copied.'); }
    catch { setCopyError('Copy failed. Check clipboard permission and try again.'); }
  }

  const lessonCount = draft?.plan.weeks.reduce((sum, week) => sum + week.lessons.length, 0) ?? 0;
  const blankActivities = draft?.plan.weeks.flatMap((week) => week.lessons).filter((lesson) => !lesson.activity.trim()).length ?? 0;
  const weekIndex = Math.min(activeWeek, Math.max(0, (draft?.plan.weeks.length ?? 1) - 1));
  const chooseWeek = (index: number) => {
    setActiveWeek(index);
    requestAnimationFrame(() => { const heading = document.getElementById('term-week-heading'); heading?.scrollIntoView?.({ block: 'start' }); heading?.focus({ preventScroll: true }); });
  };
  const printPlan = () => {
    if (!printable || !draft) return;
    const selectedWeek = printScope === 'whole' ? null : draft.plan.weeks.find((candidate) => String(candidate.week) === printScope)?.week;
    if (selectedWeek === undefined) return;
    flushSync(() => setPrintWeek(selectedWeek));
    window.print();
    setPrintWeek(null);
  };
  const printBlocked = issues.length ? 'Go back to Check and fix the plan checks first.'
    : state.offered ? 'Choose whether to use the prepared plan before printing.'
      : loading ? 'Finish or cancel drafting before printing.' : !reviewed ? 'Tick the review box above to print or copy.' : null;
  const titles = { choose: 'Plan a term', check: 'Check the term plan', print: 'Print the term plan' };
  const hints = { choose: 'Choose your class and timetable. Then prepare a week-by-week scheme of work.', check: 'Work through one week at a time. Your changes are saved in this browser session.', print: 'Review the plan, then print the whole term or one week.' };

  return <section className="term-planner min-w-0">
    <div className="term-controls">
      <button className="button quiet" disabled={loading} onClick={() => void leave(onBack)}>Back to workbooks</button>
      <div className="mb-6 [&>nav]:px-0"><StepNav label="Term plan steps" current={step === 'check' ? 'review' : step === 'print' ? 'export' : 'choose'}
        available={{ choose: loading ? 'Finish or cancel drafting first.' : null, review: loading ? 'Finish or cancel drafting first.' : draft ? null : 'Draft a term plan first.', export: loading ? 'Finish or cancel drafting first.' : draft ? null : 'Draft a term plan first.' }}
        onSelect={(next) => setStep(next === 'review' ? 'check' : next === 'export' ? 'print' : 'choose')} /></div>
      <div className="step-heading"><h1 id="term-plan-title" tabIndex={-1}>{titles[step]}</h1><p>{hints[step]}</p></div>

      {state.error && <div className="message message-error" role="alert">{state.error} Your previous plan and edits are kept.</div>}
      {!planner.storageAvailable && <p className="message message-warn">This browser is not saving the plan. Copy or print it before leaving.</p>}
      {state.offered && <div className="message message-warn">
        <p className="font-bold">Muse's plan did not pass the checks. Your existing plan is kept.</p>
        <details className="mb-3"><summary className="min-h-11 cursor-pointer">See the reasons</summary><ul>{state.offered.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></details>
        <p>A prepared plan is available, with topics in syllabus order and blank activity lines for you to complete.</p>
        <button className="button secondary" onClick={() => { planner.accept(); setReviewed(false); setActiveWeek(0); setPrintScope('whole'); setStep('check'); }}>Use prepared plan</button>
      </div>}

      {step === 'choose' && <>
        {draft && <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-control border border-line-soft bg-surface p-4">
          <div><strong>Your current plan is saved</strong><small>{draft.settings.subject} · {draft.settings.gradeOrAgeBand} · Term {draft.settings.term} · {lessonCount} lessons{state.edited ? ' · Edited by you' : ''}</small></div>
          <button className="button secondary" disabled={loading} onClick={() => setStep('check')}>Continue checking this plan</button>
        </div>}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(240px,0.6fr)]">
          <div className="panel m-0"><TermPlanSetup catalogue={catalogue} settings={settings} busy={loading} onSelection={changeSelection} onTimetable={(change) => setSettings({ ...settings, ...change })} /></div>
          <aside className="min-w-0 rounded-card border border-line-soft bg-surface p-5 shadow-panel lg:sticky lg:top-24 xl:top-5" aria-labelledby="term-summary-heading">
            <h2 id="term-summary-heading" className="mb-1 text-lg">Your term plan</h2><p className="text-ink-muted">{settings.subject} · {settings.gradeOrAgeBand} · Term {settings.term}</p>
            <dl className="m-0 grid grid-cols-2 gap-3 border-y border-line-soft py-4">
              <div><dt className="text-sm text-ink-muted">Topics</dt><dd className="m-0 font-display text-xl font-bold">{selection.topics.length}</dd></div>
              <div><dt className="text-sm text-ink-muted">Verified outcomes</dt><dd className="m-0 font-display text-xl font-bold">{selection.objectives.length}</dd></div>
              <div className="col-span-2"><dt className="text-sm text-ink-muted">Timetable capacity</dt><dd className="m-0 font-bold">{Number.isFinite(settings.weeks * settings.lessonsPerWeek) ? settings.weeks * settings.lessonsPerWeek : '—'} periods of 40 minutes</dd></div>
            </dl>
            <p className={`mt-4 text-sm ${incomplete > 0 ? 'text-warn' : 'text-ink-muted'}`}>{incomplete > 0 ? `${incomplete} source outcomes are not available yet. This plan covers part of the term; check the source syllabus.` : 'All source outcomes for these topics are in the catalogue. Check the plan against what your class needs.'}</p>
            <p className="text-sm text-ink-muted">{provider === 'meta' ? 'Muse drafts lesson titles and activities. You check every lesson.' : 'Demo uses topic labels with blank activities for you to complete.'}</p>
            {settingsIssues.length > 0 && <div id="term-settings-issues" className="message message-warn"><strong>Adjust the timetable</strong><ul>{settingsIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul></div>}
            {!provider && <p id="term-provider-reason" className="field-help">Wait for the drafting service, or check the connection.</p>}
            <button className={`button button-lg w-full ${provider === 'meta' ? 'muse' : 'primary'}`} disabled={loading || !provider || settingsIssues.length > 0}
              aria-busy={loading} aria-describedby={settingsIssues.length ? 'term-settings-issues' : !provider ? 'term-provider-reason' : undefined} onClick={() => void generate()}><BusyButtonLabel busy={loading} pending="Drafting the term…">Draft term plan</BusyButtonLabel></button>
            {loading && <><p role="status" className="mb-2 mt-3 text-sm">Drafting and checking. Your current plan stays saved until the new one is ready.</p><button className="button secondary w-full" onClick={planner.cancel}>Cancel drafting</button></>}
          </aside>
        </div>
      </>}

      {draft && step !== 'choose' && <>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3 rounded-control border border-line-soft bg-surface p-4">
          <div className="min-w-0"><p className="mb-1 font-display font-bold">Uganda · {draft.settings.subject} · {draft.settings.gradeOrAgeBand} · Term {draft.settings.term}</p><p className="mb-0 text-sm text-ink-muted">{draft.settings.weeks} weeks · {lessonCount} lessons · 40 minutes each</p></div>
          <div className="flex flex-wrap gap-2"><span className={`badge ${draft.provider === 'mock' ? 'badge-demo' : 'badge-muse'}`}>{draft.label}{isOpenMuseModel(draft.model) ? ' (open Muse model on Baseten)' : ''}</span>{state.edited && <span className="badge badge-edited">Edited by you</span>}</div>
        </div>
        <div className={`mb-4 rounded-control border p-3 ${issues.length ? 'border-error-border bg-error-bg' : 'border-success-border bg-success-bg'}`}>
          <p className={`m-0 font-bold ${issues.length ? 'text-error' : 'text-success'}`} role="status">{issues.length ? 'Plan checks failed. Resolve these before copying or printing.' : 'Plan checks passed. Review the wording and the source coverage.'}</p>
          {issues.length > 0 && <ul className="mb-0 mt-2">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
        </div>
      </>}

      {draft && step === 'check' && <>
        {(draft.reasons.length > 0 || (draft.kept?.length ?? 0) > 0) && <details className="mb-4 rounded-control border border-warn-border bg-warn-bg px-4 open:pb-3"><summary className="min-h-11 cursor-pointer font-bold">Prepared wording kept — see the notes</summary><ul className="mb-0">{[...draft.reasons, ...(draft.kept ?? [])].map((line, index) => <li key={index}>{line}</li>)}</ul></details>}
        {blankActivities > 0 && <p className="message message-info">{draft.label !== 'Muse draft' ? 'Prepared allocation: topic labels only. ' : ''}{blankActivities} activity {blankActivities === 1 ? 'line is' : 'lines are'} blank. Add what the class will do before using the plan.</p>}
        <div className="mb-4 xl:hidden"><label className="mb-1 block font-bold" htmlFor="term-check-week">Week to check</label><select id="term-check-week" value={weekIndex} onChange={(event) => chooseWeek(Number(event.target.value))}>{draft.plan.weeks.map((candidate, index) => <option key={candidate.week} value={index}>Week {candidate.week} · {candidate.lessons.length} lessons</option>)}</select></div>
        <div className="grid items-start gap-6 xl:grid-cols-[172px_minmax(0,1fr)]">
          <nav aria-label="Weeks in term plan" className="hidden rounded-control border border-line-soft bg-surface p-2 xl:sticky xl:top-5 xl:block">
            <p className="mb-2 px-2 text-sm font-bold text-ink-muted">Weeks</p><div className="grid max-h-[60vh] gap-1 overflow-y-auto">{draft.plan.weeks.map((candidate, index) => <button key={candidate.week} className={`flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-control px-3 text-left font-bold ${weekIndex === index ? 'bg-action-tint text-action' : 'text-ink-muted hover:bg-paper'}`} aria-current={weekIndex === index ? 'true' : undefined} onClick={() => chooseWeek(index)}>Week {candidate.week}<span className="text-sm font-normal">{candidate.lessons.length}</span></button>)}</div>
          </nav>
          <div className="min-w-0">
            <TermPlanWeekEditor plan={draft.plan} weekIndex={weekIndex} catalogue={catalogue} busy={loading} onEdit={edit} onMove={move} onWorkbook={(id) => void leave(() => onWorkbook(id))} />
            <p className="mt-4 text-sm text-ink-muted">Use impersonal wording: no learner names or private details. Earlier and Later can move a lesson into the next or previous week.</p>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line-soft pt-4">
              <button className="button secondary" onClick={() => weekIndex ? chooseWeek(weekIndex - 1) : setStep('choose')}>{weekIndex ? 'Previous week' : 'Back to Choose'}</button>
              {weekIndex < draft.plan.weeks.length - 1 ? <button className="button primary" onClick={() => chooseWeek(weekIndex + 1)}>Next week</button> : <button className="button primary" onClick={() => setStep('print')}>Continue to print</button>}
            </div>
            {weekIndex < draft.plan.weeks.length - 1 && <button className="button quiet mt-3" onClick={() => setStep('print')}>Go to print options</button>}
          </div>
        </div>
      </>}

      {draft && step === 'print' && <SchoolBranding />}
      {draft && step === 'print' && <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="panel m-0" aria-labelledby="term-review-heading"><h2 id="term-review-heading" className="text-lg">Before you print</h2>
          <p>Check the wording, lesson order and syllabus coverage. The plan is an independent draft, not an official curriculum resource.</p>
          {blankActivities > 0 && <p className="message message-warn">{blankActivities} activity {blankActivities === 1 ? 'line is' : 'lines are'} still blank. Check whether your plan is ready to use.</p>}
          <label className="check-field rounded-control bg-paper p-3"><input type="checkbox" checked={reviewed} disabled={loading || issues.length > 0} onChange={(event) => setReviewed(event.target.checked)} /><span><strong>I have reviewed the wording, allocation and curriculum coverage.</strong><small>Editing a lesson clears this sign-off.</small></span></label>
          <button className="button secondary mt-4" onClick={() => setStep('check')}>Back to Check</button>
        </section>
        <section className="panel m-0" aria-labelledby="term-output-heading"><h2 id="term-output-heading" className="text-lg">Print or save a PDF</h2><p>A4 landscape · syllabus outcomes, lesson titles and activities</p>
          <label htmlFor="term-print-scope" className="mb-1 block font-bold">What would you like to print?</label><select id="term-print-scope" value={printScope} onChange={(event) => setPrintScope(event.target.value)}><option value="whole">Whole term · {draft.plan.weeks.length} weeks</option>{draft.plan.weeks.map((candidate) => <option key={candidate.week} value={candidate.week}>Week {candidate.week} · {candidate.lessons.length} lessons</option>)}</select>
          <button className="button primary mt-4 w-full" disabled={!printable} aria-describedby={printBlocked ? 'term-plan-print-reason' : 'term-print-help'} onClick={printPlan}>{printScope === 'whole' ? 'Print term plan' : `Print week ${printScope}`}</button>
          <p id="term-print-help" className="mt-2 text-sm text-ink-muted">The print dialogue opens. Choose your printer, or Save as PDF.</p>
          <div className="mt-4 border-t border-line-soft pt-4"><button className="button secondary w-full" disabled={!printable} aria-describedby={printBlocked ? 'term-plan-print-reason' : undefined} onClick={() => void copy()}>Copy term plan</button><p className="mb-0 mt-2 text-sm text-ink-muted">Copies the whole term as a table for a document or spreadsheet.</p></div>
          {printBlocked && <p id="term-plan-print-reason" className="field-help mb-0 mt-3">{printBlocked}</p>}
          {copyError && <p role="alert" className="message message-error mb-0 mt-2">{copyError}</p>}
        </section>
      </div>}
    </div>

    {draft && <>
      <header className="term-sheet-heading hidden print:block">
        <SchoolPrintHeading teacher />
        <p className="mb-1 font-display text-lg font-bold">Uganda · {draft.settings.subject} · {draft.settings.gradeOrAgeBand} · Term {draft.settings.term}</p>
        <p className="mb-1">{draft.label}{isOpenMuseModel(draft.model) ? ' (open Muse model on Baseten)' : ''}{draft.provider === 'mock' ? ' · Demo content' : ''}{state.edited ? ' · Edited by you' : ' · Draft for review'}</p>
        <p className="mb-1 text-sm">{draft.settings.weeks} teaching weeks · up to {draft.settings.lessonsPerWeek} lessons per week · {lessonCount} periods of 40 minutes</p>
        <p className="m-0 text-sm">Independent draft, not an official curriculum resource. {reviewed ? 'Reviewed by teacher.' : 'Awaiting teacher review.'} Catalogue coverage may be partial; check the source syllabus before using it as a full-term scheme.</p>
      </header>
      {/* For printing only: the A4 landscape table, read-only. */}
      {/* The wrapper hides it on screen: the stylesheet still turns .term-table into stacked blocks on small screens. */}
      <div className="hidden print:block"><table className="term-table"><caption>{printWeek === null ? 'Term scheme of work' : `Week ${printWeek} plan`} · each row is one period</caption><thead><tr><th>Week</th><th>Verified syllabus outcome</th><th>Lesson title</th><th>Activity</th></tr><tr className="term-print-context"><th colSpan={4}>Uganda · {draft.settings.subject} · {draft.settings.gradeOrAgeBand} · Term {draft.settings.term} · {draft.label}{isOpenMuseModel(draft.model) ? ' (open Muse model on Baseten)' : ''} · {reviewed ? 'Reviewed by teacher' : 'Awaiting review'} · Not an official resource</th></tr></thead>
        <tbody>{draft.plan.weeks.filter((week) => printWeek === null || week.week === printWeek).map((week, printedWeek, printedWeeks) => week.lessons.length === 0 ? <tr key={`empty-${week.week}`}><td>{week.week}</td><td colSpan={3}>No lessons allocated</td></tr> : week.lessons.map((lesson, lessonIndex) => {
          const outcome = catalogue.objectives.find((candidate) => candidate.id === lesson.outcomeId);
          // The syllabus wording prints once per run of lessons on the same outcome, which keeps the term to fewer pages.
          const before = lessonIndex > 0 ? week.lessons[lessonIndex - 1] : printedWeeks.slice(0, printedWeek).flatMap((candidate) => candidate.lessons).at(-1);
          if (before?.outcomeId === lesson.outcomeId) return <tr key={`${week.week}-${lessonIndex}`}><td>{week.week} · {lessonIndex + 1}</td>
            <td className="text-sm">As above</td>
            <td><span className="term-print-text">{lesson.title}</span></td>
            <td><span className="term-print-text">{lesson.activity || 'Activity to be completed by teacher'}</span></td></tr>;
          return <tr key={`${week.week}-${lessonIndex}`}><td>{week.week} · {lessonIndex + 1}</td>
            <td><ProvenanceBlock kind="official" source={<>{outcome?.source.title} · {outcome?.source.pageOrSection} · {lesson.outcomeId}</>}>{outcome ? <SyllabusText text={outcome.objectiveText} /> : lesson.outcomeId}</ProvenanceBlock></td>
            <td><span className="term-print-text">{lesson.title}</span></td>
            <td><span className="term-print-text">{lesson.activity || 'Activity to be completed by teacher'}</span></td></tr>;
        }))}</tbody>
      </table></div>

    </>}
  </section>;
}
