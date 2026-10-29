import { isOpenMuseModel } from '@somapath/shared';
import { SyllabusText } from '../../components/SyllabusText.tsx';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { checkTermPlan, defaultTermLessons, practiceLabel, termCatalogue, termSettingsIssues,
  type CurriculumCatalogue, type ModelProvider, type TermPlanSettings } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { useTermPlan } from './useTermPlan.ts';

type Confirm = (options: { title: string; body: string; confirmLabel: string }) => Promise<boolean>;
export function TermPlanScreen({ catalogue, provider, onWorkbook, onBack, confirm }: {
  catalogue: CurriculumCatalogue; provider: ModelProvider | null; onWorkbook: (id: string) => void; onBack: () => void; confirm: Confirm;
}) {
  const planner = useTermPlan();
  const { state } = planner;
  const subjects = [...new Set(catalogue.topics.filter((topic) => topic.countryCode === 'UG' && topic.verification.status === 'verified').map((topic) => topic.subject))].sort();
  const first = { subject: subjects[0] ?? '', gradeOrAgeBand: 'Senior 1', term: 1 };
  const [settings, setSettings] = useState<TermPlanSettings>(() => state.draft?.settings ?? { ...first, weeks: 12, lessonsPerWeek: defaultTermLessons(catalogue, first) });
  const [reviewed, setReviewed] = useState(false);
  const [copyStatus, setCopyStatus] = useState('');
  // The week being printed on its own; null prints the whole term.
  const [printWeek, setPrintWeek] = useState<number | null>(null);
  const classes = [...new Set(catalogue.topics.filter((topic) => topic.subject === settings.subject).map((topic) => topic.gradeOrAgeBand))].sort();
  const terms = [...new Set(catalogue.topics.filter((topic) => topic.subject === settings.subject && topic.gradeOrAgeBand === settings.gradeOrAgeBand).flatMap((topic) => topic.term ? [topic.term] : []))].sort();
  const selection = termCatalogue(catalogue, settings);
  const settingsIssues = termSettingsIssues(catalogue, settings);
  const draft = state.draft;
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
    setReviewed(false); setCopyStatus('');
    await planner.generate({ ...settings, ...(provider ? { provider } : {}) });
  }
  async function leave(action: () => void) {
    if (state.edited && !planner.storageAvailable && !await confirm({ title: 'Leave this unsaved plan?', body: 'Browser storage is unavailable. Copy or print this plan before leaving to keep your edits.', confirmLabel: 'Leave plan' })) return;
    action();
  }
  function edit(weekIndex: number, lessonIndex: number, field: 'title' | 'activity', value: string) {
    if (!draft) return;
    planner.edit({ weeks: draft.plan.weeks.map((week, index) => index === weekIndex ? { ...week,
      lessons: week.lessons.map((lesson, row) => row === lessonIndex ? { ...lesson, [field]: value } : lesson) } : week) });
    setReviewed(false); setCopyStatus('');
  }
  function move(position: number, direction: -1 | 1) {
    if (!draft) return;
    const lessons = draft.plan.weeks.flatMap((week) => week.lessons);
    const from = lessons[position]; const to = lessons[position + direction];
    if (!from || !to) return;
    lessons[position] = to; lessons[position + direction] = from;
    let offset = 0;
    planner.edit({ weeks: draft.plan.weeks.map((week) => { const next = { ...week, lessons: lessons.slice(offset, offset + week.lessons.length) }; offset += week.lessons.length; return next; }) });
    setReviewed(false); setCopyStatus('');
  }
  async function copy() {
    if (!draft || !printable) return;
    const context = `Uganda | ${draft.settings.subject} | ${draft.settings.gradeOrAgeBand} | Term ${draft.settings.term}`;
    const rows = draft.plan.weeks.flatMap((week) => week.lessons.length ? week.lessons.map((lesson) => [week.week, lesson.outcomeId,
      catalogue.objectives.find((outcome) => outcome.id === lesson.outcomeId)?.objectiveText ?? '', lesson.title, lesson.activity].join('\t'))
      : [[week.week, '', '', 'No lessons allocated', ''].join('\t')]);
    try { await navigator.clipboard.writeText([context, `${draft.label}{isOpenMuseModel(draft.model) ? ' (open Muse model on Baseten)' : ''}${draft.provider === 'mock' ? ' | Demo content' : ''} | Reviewed by teacher`,
      'Not an official curriculum resource. Each row is one 40-minute period.', 'Week\tOutcome ID\tSyllabus outcome\tLesson title\tActivity', ...rows].join('\n')); setCopyStatus('Term plan copied.'); }
    catch { setCopyStatus('Copy failed. Check clipboard permission and try again.'); }
  }
  let position = 0;
  // Show only that week in the print table, print, then return to the whole term. Save as PDF in the print dialog downloads it.
  const printOneWeek = (week: number) => {
    flushSync(() => setPrintWeek(week));
    window.print();
    setPrintWeek(null);
  };
  const lessonCount = draft?.plan.weeks.reduce((sum, week) => sum + week.lessons.length, 0) ?? 0;
  const pill = (active: boolean) => `min-h-11 cursor-pointer rounded-pill border-[1.5px] px-4 font-display font-bold transition-colors ${active ? 'border-action bg-action text-on-action' : 'border-line-soft bg-surface text-ink hover:border-action'}`;
  const outcomeName = (id: string) => practiceLabel(id) ?? catalogue.objectives.find((candidate) => candidate.id === id)?.topic ?? id;
  return <section className="term-planner">
    <div className="term-controls">
      <div className="step-heading"><h1 id="term-plan-title" tabIndex={-1}>Plan a term</h1><p>A week-by-week scheme of work from the verified Uganda catalogue. Check every lesson before printing.</p></div>
      <div className="panel">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
          <div className="grid gap-4">
            {subjects.length > 1 && <div><p className="mb-2 font-display font-bold">Subject</p><div className="flex flex-wrap gap-2" role="group" aria-label="Subject">
              {subjects.map((subject) => <button key={subject} type="button" className={pill(settings.subject === subject)} aria-pressed={settings.subject === subject} disabled={loading} onClick={() => changeSelection({ subject })}>{subject}</button>)}</div></div>}
            <div><p className="mb-2 font-display font-bold">Class</p><div className="flex flex-wrap gap-2" role="group" aria-label="Class">
              {classes.map((grade) => <button key={grade} type="button" className={pill(settings.gradeOrAgeBand === grade)} aria-pressed={settings.gradeOrAgeBand === grade} disabled={loading} onClick={() => changeSelection({ gradeOrAgeBand: grade })}>{grade}</button>)}</div></div>
            <div><p className="mb-2 font-display font-bold">Term</p><div className="flex flex-wrap gap-2" role="group" aria-label="Term">
              {terms.map((term) => <button key={term} type="button" className={pill(settings.term === term)} aria-pressed={settings.term === term} disabled={loading} onClick={() => changeSelection({ term })}>Term {term}</button>)}</div></div>
          </div>
          <div className="grid content-start gap-3 rounded-card bg-paper p-4">
            <label className="field-label m-0">Teaching weeks<input className="min-h-11 rounded-control border-[1.5px] border-line bg-surface px-3 py-2" type="number" min={1} max={24} value={settings.weeks} disabled={loading} onChange={(event) => setSettings({ ...settings, weeks: Number(event.target.value) })} /></label>
            <label className="field-label m-0">Lessons per week<input className="min-h-11 rounded-control border-[1.5px] border-line bg-surface px-3 py-2" type="number" min={1} max={20} value={settings.lessonsPerWeek} disabled={loading} onChange={(event) => setSettings({ ...settings, lessonsPerWeek: Number(event.target.value) })} /></label>
            <p className="m-0 text-sm text-ink-muted">One lesson is a 40-minute period. The default spreads the syllabus periods over 12 weeks.</p>
          </div>
        </div>
        <ul className="my-4 grid gap-1 pl-5 text-sm text-ink-muted">
          <li>{selection.objectives.length} verified outcomes for this term. {incomplete > 0 ? `${incomplete} source outcomes are not in the catalogue yet, so this plan is partial.` : 'Every source outcome for these topics is in the catalogue.'}</li>
          <li>Use impersonal wording: no names, learner details or contact information. Spelling and name checks are limited, so read the wording yourself.</li>
        </ul>
        {settingsIssues.length > 0 && <ul className="message message-warn">{settingsIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
        <div className="flex flex-wrap items-center gap-3">
          <button className={`button button-lg ${provider === 'meta' ? 'muse' : 'primary'}`} disabled={loading || !provider || settingsIssues.length > 0} onClick={() => void generate()}>{loading ? 'Drafting the term…' : 'Draft term plan'}</button>
          {loading && <button className="button secondary" onClick={planner.cancel}>Cancel drafting</button>}
          <button className="button quiet ml-auto" onClick={() => void leave(onBack)}>Back to Choose</button>
        </div>
        {loading && <p role="status" className="mt-3">Drafting and checking the plan. Your existing edits are kept until a new plan arrives.</p>}
        {state.error && <p role="alert" className="message message-error">{state.error} Your previous plan is kept.</p>}
        {!planner.storageAvailable && <p className="message message-warn">Browser storage is unavailable. Copy or print your plan before leaving this screen.</p>}
      </div>
    </div>
    {state.offered && <div className="term-controls message message-warn"><p>Muse’s plan was rejected. Your existing plan is kept. No rejected text was used.</p><ul>{state.offered.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
      <p>A prepared allocation is available: topics in catalogue order, spread evenly. Activity lines are blank for you to complete.</p><button className="button secondary" onClick={planner.accept}>Use prepared plan</button></div>}
    {draft && <>
      <header className="term-sheet-heading rounded-card border border-line-soft bg-surface p-5 shadow-panel print:border-0 print:p-0 print:shadow-none">
        <h2 className="mb-1">Uganda · {draft.settings.subject} · {draft.settings.gradeOrAgeBand} · Term {draft.settings.term}</h2>
        <p className="mb-1 flex flex-wrap gap-2"><span className={`badge ${draft.provider === 'mock' ? 'badge-demo' : 'badge-muse'}`}>{draft.label}{isOpenMuseModel(draft.model) ? ' (open Muse model on Baseten)' : ''}{draft.provider === 'mock' ? ' · Demo content' : ''}</span><span className={`badge ${state.edited ? 'badge-edited' : 'badge-draft'}`}>{state.edited ? 'Edited by you' : 'Draft for review'}</span></p>
        <p className="mb-1 text-sm">{draft.settings.weeks} teaching weeks · up to {draft.settings.lessonsPerWeek} lessons per week · {lessonCount} periods of 40 minutes</p>
        <p className="m-0 text-sm text-ink-muted">Independent draft, not an official curriculum resource. {reviewed ? 'Reviewed by teacher.' : 'Awaiting teacher review.'} Catalogue coverage may be partial; check the source syllabus before using it as a full-term scheme.</p>
      </header>
      {draft.reasons.length > 0 && <div className="term-controls message message-warn"><p>Muse’s plan was rejected. No rejected text was used.</p><ul>{draft.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>}
      {draft.kept && draft.kept.length > 0 && <div className="term-controls message message-info"><p>Some Muse lines broke a wording rule, so those lessons kept the prepared wording. Add your own lines there.</p><ul>{draft.kept.map((line) => <li key={line}>{line}</li>)}</ul></div>}
      <div className="term-controls my-4" aria-live="polite"><p className={`m-0 font-bold ${issues.length ? 'text-error' : 'text-success'}`}>{issues.length ? 'Plan checks failed. Resolve these before copying or printing.' : 'Plan checks passed. Review the wording and the source coverage.'}</p>
        {issues.length > 0 && <ul className="message message-error">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
        {draft.label !== 'Muse draft' && <p className="m-0 text-sm text-ink-muted">Prepared allocation: topic labels only. Add your own lesson titles and activity lines.</p>}
      </div>

      {/* On screen: one card per week, one compact row per lesson. The outcome shows when it changes. */}
      <div className="grid gap-4 print:hidden">{draft.plan.weeks.map((week, weekIndex) => {
        const topics = [...new Set(week.lessons.map((lesson) => catalogue.objectives.find((outcome) => outcome.id === lesson.outcomeId)?.topic ?? ''))].filter(Boolean);
        // Each week folds, so the whole term is visible at a glance; week 1 starts open.
        return <details key={week.week} open={weekIndex === 0} className="group rounded-card border border-line-soft bg-surface shadow-panel">
          <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-5 py-3 group-open:border-b group-open:border-line-soft max-md:px-4 [&::-webkit-details-marker]:hidden">
            <h3 id={`week-${week.week}`} className="m-0 flex items-center gap-2 text-md"><span className="text-ink-muted transition-transform group-open:rotate-90" aria-hidden="true">›</span>Week {week.week}</h3>
            <span className="text-sm text-ink-muted">{week.lessons.length ? `${week.lessons.length} ${week.lessons.length === 1 ? 'lesson' : 'lessons'} · ${topics.join(', ')}` : 'No lessons allocated'}</span>
          </summary>
          {week.lessons.length > 0 && <ol className="m-0 list-none divide-y divide-line-soft p-0">{week.lessons.map((lesson, lessonIndex) => {
            const rowPosition = position++;
            const outcome = catalogue.objectives.find((candidate) => candidate.id === lesson.outcomeId);
            const previous = draft.plan.weeks.flatMap((candidate) => candidate.lessons)[rowPosition - 1];
            const newOutcome = previous?.outcomeId !== lesson.outcomeId;
            const rowLabel = `week ${week.week}, lesson ${lessonIndex + 1}`;
            return <li key={`${week.week}-${lessonIndex}`} className="grid grid-cols-[48px_minmax(0,1fr)_auto] gap-3 px-5 py-3 max-md:grid-cols-[40px_minmax(0,1fr)] max-md:px-4">
              <span className="pt-2 font-display font-bold text-ink-muted">{week.week}.{lessonIndex + 1}</span>
              <div className="grid min-w-0 gap-2">
                {newOutcome ? <details className="[&_.provenance]:mt-2">
                  <summary className="cursor-pointer text-sm"><span className="font-bold text-official">Outcome:</span> {outcomeName(lesson.outcomeId)}</summary>
                  <ProvenanceBlock kind="official" source={<>{outcome?.source.title} · {outcome?.source.pageOrSection} · {lesson.outcomeId}</>}>{outcome ? <SyllabusText text={outcome.objectiveText} /> : lesson.outcomeId}</ProvenanceBlock>
                </details> : <span className="text-sm text-ink-muted">Same outcome as the lesson before</span>}
                <div className="grid gap-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                  <label className="sr-only" htmlFor={`title-${rowPosition}`}>Lesson title, {rowLabel}</label>
                  <input id={`title-${rowPosition}`} disabled={loading} value={lesson.title} placeholder="Lesson title" onChange={(event) => edit(weekIndex, lessonIndex, 'title', event.target.value)} />
                  <label className="sr-only" htmlFor={`activity-${rowPosition}`}>Activity, {rowLabel}</label>
                  <textarea id={`activity-${rowPosition}`} className="min-h-11" disabled={loading} rows={1} value={lesson.activity} placeholder="Activity for this lesson" onChange={(event) => edit(weekIndex, lessonIndex, 'activity', event.target.value)} />
                </div>
              </div>
              <div className="flex flex-col items-end gap-1 max-md:col-start-2 max-md:flex-row max-md:flex-wrap max-md:items-center">
                <div className="flex gap-1">
                  <button className="button quiet px-3" aria-label={`Move ${rowLabel} earlier`} disabled={loading || rowPosition === 0} onClick={() => move(rowPosition, -1)}>↑</button>
                  <button className="button quiet px-3" aria-label={`Move ${rowLabel} later`} disabled={loading || rowPosition === lessonCount - 1} onClick={() => move(rowPosition, 1)}>↓</button>
                </div>
                <button className="button quiet text-sm" disabled={loading} onClick={() => void leave(() => onWorkbook(lesson.outcomeId))}>Make a workbook</button>
              </div>
            </li>;
          })}</ol>}
          {week.lessons.length > 0 && <div className="flex flex-wrap items-center gap-3 border-t border-line-soft px-5 py-3 max-md:px-4">
            <button className="button secondary" disabled={!printable} onClick={() => printOneWeek(week.week)}>Print week {week.week}</button>
            {!printable && <span className="text-sm text-ink-muted">Tick the review box below to print.</span>}
          </div>}
        </details>;
      })}</div>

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

      <div className="term-controls panel mt-4"><label className="check-field"><input type="checkbox" checked={reviewed} disabled={loading || issues.length > 0} onChange={(event) => setReviewed(event.target.checked)} /><span><strong>I have reviewed the wording, allocation and curriculum coverage.</strong></span></label>
        <div className="mt-3 flex flex-wrap gap-3"><button className="button primary" disabled={!printable} onClick={() => window.print()}>Print term plan</button><button className="button secondary" disabled={!printable} onClick={() => void copy()}>Copy term plan</button></div><p role="status" className="mb-0 mt-2">{copyStatus}</p></div>
    </>}
  </section>;
}
