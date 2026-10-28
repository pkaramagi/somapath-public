import { useState } from 'react';
import { checkTermPlan, defaultTermLessons, termCatalogue, termSettingsIssues,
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
    try { await navigator.clipboard.writeText([context, `${draft.label}${draft.provider === 'mock' ? ' | Demo content' : ''} | Reviewed by teacher`,
      'Not an official curriculum resource. Each row is one 40-minute period.', 'Week\tOutcome ID\tSyllabus outcome\tLesson title\tActivity', ...rows].join('\n')); setCopyStatus('Term plan copied.'); }
    catch { setCopyStatus('Copy failed. Check clipboard permission and try again.'); }
  }
  let position = 0;
  const lessonCount = draft?.plan.weeks.reduce((sum, week) => sum + week.lessons.length, 0) ?? 0;
  return <section className="term-planner">
    <div className="term-controls">
      <button className="button quiet" onClick={() => void leave(onBack)}>Back to Choose</button>
      <div className="step-heading"><h1 id="term-plan-title" tabIndex={-1}>Plan a term</h1><p>A scheme of work from the verified Uganda catalogue. Review every lesson before printing.</p></div>
      <div className="panel">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <div><label htmlFor="term-subject">Subject</label><select id="term-subject" value={settings.subject} disabled={loading} onChange={(event) => changeSelection({ subject: event.target.value })}>{subjects.map((subject) => <option key={subject}>{subject}</option>)}</select></div>
          <div><label htmlFor="term-class">Class</label><select id="term-class" value={settings.gradeOrAgeBand} disabled={loading} onChange={(event) => changeSelection({ gradeOrAgeBand: event.target.value })}>{classes.map((grade) => <option key={grade}>{grade}</option>)}</select></div>
          <div><label htmlFor="term-number">Term</label><select id="term-number" value={settings.term} disabled={loading} onChange={(event) => changeSelection({ term: Number(event.target.value) })}>{terms.map((term) => <option key={term} value={term}>{term}</option>)}</select></div>
          <label>Teaching weeks<input className="min-h-11 rounded-control border-[1.5px] border-line bg-surface px-3 py-2" type="number" min={1} max={24} value={settings.weeks} disabled={loading} onChange={(event) => setSettings({ ...settings, weeks: Number(event.target.value) })} /></label>
          <label>Lessons per week<input className="min-h-11 rounded-control border-[1.5px] border-line bg-surface px-3 py-2" type="number" min={1} max={20} value={settings.lessonsPerWeek} disabled={loading} onChange={(event) => setSettings({ ...settings, lessonsPerWeek: Number(event.target.value) })} /></label>
        </div>
        <p>Default weekly lessons: syllabus topic periods divided over 12 weeks, rounded up. Each lesson is one 40-minute period. Unused slots stay free.</p>
        <p>{selection.objectives.length} verified outcomes available. {incomplete > 0 ? `${incomplete} source outcomes are not in the catalogue yet; this plan is partial.` : 'All source outcomes for these topics are in the catalogue.'}</p>
        <p>Use impersonal wording. Do not enter names, learner details or contact information. British English and name checks are limited; review the wording yourself.</p>
        {settingsIssues.length > 0 && <ul className="message message-warn">{settingsIssues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
        <button className="button primary" disabled={loading || !provider || settingsIssues.length > 0} onClick={() => void generate()}>{loading ? 'Drafting the term…' : 'Draft term plan'}</button>
        {loading && <button className="button secondary" onClick={planner.cancel}>Cancel drafting</button>}
        {loading && <p role="status">Drafting and checking the plan. Your existing edits are kept until a new plan arrives.</p>}
        {state.error && <p role="alert" className="message message-error">{state.error} Your previous plan is kept.</p>}
        {!planner.storageAvailable && <p className="message message-warn">Browser storage is unavailable. Copy or print your plan before leaving this screen.</p>}
      </div>
    </div>
    {state.offered && <div className="term-controls message message-warn"><p>Muse’s plan was rejected. Your existing plan is kept. No rejected text was used.</p><ul>{state.offered.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
      <p>A prepared allocation is available: topics in catalogue order, spread evenly. Activity lines are blank for you to complete.</p><button className="button secondary" onClick={planner.accept}>Use prepared plan</button></div>}
    {draft && <>
      <header className="term-sheet-heading"><h2>Uganda · {draft.settings.subject} · {draft.settings.gradeOrAgeBand} · Term {draft.settings.term}</h2>
        <p>{draft.label}{draft.provider === 'mock' ? ' · Demo content — not from live Muse' : ''} · {state.edited ? 'Edited by you' : 'Draft for review'}</p>
        <p>{draft.settings.weeks} teaching weeks · up to {draft.settings.lessonsPerWeek} lessons per week · {lessonCount} periods of 40 minutes</p>
        <p>Independent draft. Not an official curriculum resource. {reviewed ? 'Reviewed by teacher.' : 'Awaiting teacher review.'}</p>
        <p>Catalogue coverage may be partial. Check the source syllabus before using this as a full-term scheme.</p>
      </header>
      {draft.reasons.length > 0 && <div className="term-controls message message-warn"><p>Muse’s plan was rejected. No rejected text was used.</p><ul>{draft.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul></div>}
      {draft.kept && draft.kept.length > 0 && <div className="term-controls message message-info"><p>Some Muse lines broke a wording rule, so those lessons kept the prepared wording. Add your own lines there.</p><ul>{draft.kept.map((line) => <li key={line}>{line}</li>)}</ul></div>}
      <>
        <div className="term-controls" aria-live="polite"><p>{issues.length ? 'Plan checks failed. Resolve these before copying or printing.' : 'Plan checks passed. Review the wording and the source coverage.'}</p>
          {issues.length > 0 && <ul className="message message-error">{issues.map((issue) => <li key={issue}>{issue}</li>)}</ul>}
          {draft.label !== 'Muse draft' && <p>Prepared allocation: topic labels only. Add your own lesson titles and activity lines.</p>}
        </div>
        <table className="term-table"><caption>Term scheme of work · each row is one period</caption><thead><tr><th>Week</th><th>Verified syllabus outcome</th><th>Lesson title</th><th>Activity</th><th className="term-controls">Actions</th></tr><tr className="term-print-context"><th colSpan={4}>Uganda · {draft.settings.subject} · {draft.settings.gradeOrAgeBand} · Term {draft.settings.term} · {draft.label} · {reviewed ? 'Reviewed by teacher' : 'Awaiting review'} · Not an official resource</th></tr></thead>
          <tbody>{draft.plan.weeks.map((week, weekIndex) => week.lessons.length === 0 ? <tr key={`empty-${week.week}`}><td>{week.week}</td><td colSpan={3}>No lessons allocated</td><td className="term-controls" /></tr> : week.lessons.map((lesson, lessonIndex) => {
            const rowPosition = position++;
            const outcome = catalogue.objectives.find((candidate) => candidate.id === lesson.outcomeId);
            const rowLabel = `week ${week.week}, lesson ${lessonIndex + 1}`;
            return <tr key={`${week.week}-${lessonIndex}`}><td data-label="Week">{week.week} · {lessonIndex + 1}</td>
              <td><ProvenanceBlock kind="official" source={<>{outcome?.source.title} · {outcome?.source.pageOrSection} · {lesson.outcomeId}</>}>{outcome?.objectiveText ?? lesson.outcomeId}</ProvenanceBlock></td>
              <td data-label="Lesson title"><label className="sr-only" htmlFor={`title-${rowPosition}`}>Lesson title, {rowLabel}</label><input id={`title-${rowPosition}`} disabled={loading} value={lesson.title} onChange={(event) => edit(weekIndex, lessonIndex, 'title', event.target.value)} /><span className="term-print-text">{lesson.title}</span></td>
              <td data-label="Activity"><label className="sr-only" htmlFor={`activity-${rowPosition}`}>Activity, {rowLabel}</label><textarea id={`activity-${rowPosition}`} disabled={loading} rows={3} value={lesson.activity} onChange={(event) => edit(weekIndex, lessonIndex, 'activity', event.target.value)} /><span className="term-print-text">{lesson.activity || 'Activity to be completed by teacher'}</span></td>
              <td className="term-controls"><div className="flex flex-wrap gap-2"><button className="button quiet" aria-label={`Move ${rowLabel} earlier`} disabled={loading || rowPosition === 0} onClick={() => move(rowPosition, -1)}>Earlier</button><button className="button quiet" aria-label={`Move ${rowLabel} later`} disabled={loading || rowPosition === lessonCount - 1} onClick={() => move(rowPosition, 1)}>Later</button>
                <button className="button secondary" disabled={loading} onClick={() => void leave(() => onWorkbook(lesson.outcomeId))}>Make a workbook</button></div></td></tr>;
          }))}</tbody>
        </table>
        <div className="term-controls panel"><label className="flex gap-3"><input type="checkbox" checked={reviewed} disabled={loading || issues.length > 0} onChange={(event) => setReviewed(event.target.checked)} />I have reviewed the wording, allocation and curriculum coverage.</label>
          <div className="mt-4 flex flex-wrap gap-3"><button className="button primary" disabled={!printable} onClick={() => window.print()}>Print term plan</button><button className="button secondary" disabled={!printable} onClick={() => void copy()}>Copy term plan</button></div><p role="status">{copyStatus}</p></div>
      </>
    </>}
  </section>;
}
