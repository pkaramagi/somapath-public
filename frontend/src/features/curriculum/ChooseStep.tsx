import { useId, useMemo, useState } from 'react';
import {
  isPracticeObjective, periodsPerOutcome, periodTimeText, practiceLabel, PERIOD_MINUTES, SECTION_PLAN_LIMITS, suggestedSectionPlan,
  type CurriculumCatalogue, type CurriculumTopic, type Difficulty, type Objective, type SectionPlan,
} from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { describeError } from '../../lib/errors.ts';
import { focusSoon } from '../../lib/focus.ts';
import { PaperUpload } from './PaperUpload.tsx';
import type { Studio } from '../workbook/useWorkbookStudio.ts';

const DIFFICULTY_LABELS: Record<Difficulty, { label: string; help: string }> = {
  easy: { label: 'Gentle start', help: 'Smaller numbers and fewer steps.' },
  medium: { label: 'Core', help: 'Typical numbers and steps for the class.' },
  challenging: { label: 'More challenging', help: 'Larger numbers and more steps.' },
};

const WORKBOOK_PRESETS: { id: string; label: string; detail: string; plan: SectionPlan }[] = [
  { id: 'quick', label: 'Quick warm-up', detail: '1 guided · 2 short', plan: { guided: 1, short: 2, extended: 0, integration: false } },
  { id: 'lesson', label: 'Standard lesson', detail: '2 guided · 4 short · 1 extended', plan: { guided: 2, short: 4, extended: 1, integration: false } },
  { id: 'exam', label: 'Full assessment', detail: '2 guided · 6 short · 2 extended · Integration', plan: { guided: 2, short: 6, extended: 2, integration: true } },
];

const LOCAL_CONTEXT_IDEAS = [
  'Fort Portal market day and vegetable farming',
  'Kalangala fishing boats and island trade',
  'Nebbi coffee cooperative and harvest storage',
  'Arua school canteen, tailoring and sports day',
];

/** A card that holds a radio or checkbox: the border and tint follow the control's state. */
const CHOICE_CARD = 'flex cursor-pointer items-start gap-3 rounded-control border-[1.5px] border-line-soft bg-surface px-4 py-3 transition-[border-color,background-color,box-shadow] duration-150 hover:border-action has-checked:border-2 has-checked:border-action has-checked:bg-action-tint has-checked:shadow-selected [&>span]:flex [&>span]:flex-col [&>span]:gap-1';
const SUBHEADING = 'mb-2 text-base font-bold';

function sectionSummary(plan: SectionPlan): string {
  const parts = [
    plan.guided && `${plan.guided} guided`, plan.short && `${plan.short} short-response`,
    plan.extended && `${plan.extended} extended`, plan.integration && '1 Situation of Integration',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Nothing selected yet';
}

function CountField({ label, help, value, max, onChange }: { label: string; help: string; value: number; max: number; onChange: (value: number) => void }) {
  const id = useId();
  return <div className="flex flex-col gap-1 rounded-control border border-line-soft bg-surface-subtle p-3">
    <label htmlFor={id} className="text-sm font-bold">{label}</label>
    <select id={id} value={value} aria-describedby={`${id}-help`} onChange={(event) => onChange(Number(event.target.value))}>
      {Array.from({ length: max + 1 }, (_, count) => <option key={count} value={count}>{count === 0 ? 'None' : count}</option>)}
    </select>
    <small id={`${id}-help`}>{help}</small>
  </div>;
}

export function ChooseStep({ catalogue, studio, onGenerated }: {
  catalogue: CurriculumCatalogue; studio: Studio; onGenerated: () => void;
}) {
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState('');
  const [topicsCollapsed, setTopicsCollapsed] = useState(false);
  const available = useMemo(() => catalogue.objectives.filter((objective) => objective.verification.status === 'verified' && isPracticeObjective(objective.id)), [catalogue.objectives]);
  const practiceTopics = useMemo(() => catalogue.topics.filter((topic) => available.some((objective) => objective.topicId === topic.id)).sort((a, b) => (a.term ?? 9) - (b.term ?? 9) || a.order - b.order), [catalogue.topics, available]);
  const subjects = useMemo(() => [...new Set(practiceTopics.map((topic) => topic.subject))].sort(), [practiceTopics]);
  const selected = available.find((objective) => objective.id === studio.objectiveId) ?? available[0];
  const [subject, setSubject] = useState(selected?.subject ?? subjects[0] ?? '');
  const allTopics = practiceTopics.filter((topic) => topic.subject === subject);
  const classes = [...new Set(allTopics.map((topic) => topic.gradeOrAgeBand))].sort();
  const [grade, setGrade] = useState(selected?.gradeOrAgeBand ?? classes[0] ?? '');
  const topics = allTopics.filter((topic) => topic.gradeOrAgeBand === grade);
  const [topicId, setTopicId] = useState(selected?.topicId ?? topics[0]?.id ?? '');
  const query = search.trim().toLowerCase();
  const matches = (topic: CurriculumTopic) => !query || topic.title.toLowerCase().includes(query)
    || available.some((objective) => objective.topicId === topic.id && `${objective.objectiveText} ${practiceLabel(objective.id) ?? ''}`.toLowerCase().includes(query));
  const visible = topics.filter(matches);
  const terms = [...new Set(visible.map((topic) => topic.term))];
  const topic = topics.find((candidate) => candidate.id === topicId);
  const outcomes = available.filter((objective) => objective.topicId === topicId);
  const generating = studio.session.phase === 'generating';
  const empty = studio.sections.guided + studio.sections.short + studio.sections.extended === 0 && !studio.sections.integration;
  const blocked = !selected ? 'Choose a learning outcome first.' : empty ? 'Choose at least one section to include.' : studio.retryInSeconds > 0 ? `The service is busy. Try again in ${studio.retryInSeconds} seconds.` : null;
  const failure = studio.session.phase === 'failed' ? describeError(studio.session.error) : null;
  const setPlan = (change: Partial<SectionPlan>) => studio.setSections({ ...studio.sections, ...change });

  const chooseTopic = (next: CurriculumTopic) => {
    setTopicId(next.id);
    const plan = suggestedSectionPlan(periodsPerOutcome(next));
    // English has no Situation of Integration yet: its C1–C4 rubric is not an English writing rubric.
    studio.setSections(next.subject === 'English' ? { ...plan, integration: false } : plan);
    const first = available.find((objective) => objective.topicId === next.id);
    if (first) studio.chooseObjective(first.id);
  };

  /** From the past-paper panel: jump to the outcome's class and topic, keeping the teacher's sections. */
  const pickOutcome = (objectiveId: string) => {
    const objective = available.find((candidate) => candidate.id === objectiveId);
    if (!objective) return;
    setSubject(objective.subject); setGrade(objective.gradeOrAgeBand); setSearch(''); setTopicId(objective.topicId ?? '');
    studio.chooseObjective(objective.id);
    // Focus follows the choice, so the keyboard, screen reader and screen all agree on where the teacher is.
    setPicked(`Chosen: ${objective.gradeOrAgeBand}, ${practiceLabel(objective.id) ?? objective.topic}.`);
    focusSoon(() => document.querySelector<HTMLInputElement>('input[name="outcome"]:checked') ?? document.getElementById('outcome-heading'));
  };

  const chooseSubject = (next: string) => {
    setSubject(next); setSearch('');
    const first = practiceTopics.find((candidate) => candidate.subject === next);
    if (first) { setGrade(first.gradeOrAgeBand); chooseTopic(first); }
  };

  const chooseClass = (next: string) => {
    setGrade(next); setSearch('');
    const first = allTopics.find((candidate) => candidate.gradeOrAgeBand === next);
    if (first) chooseTopic(first);
  };

  const aiMode = studio.modelProvider.state.status === 'ready' && studio.modelProvider.state.provider === 'meta';
  const demo = studio.modelProvider.state.status === 'ready' && studio.modelProvider.state.provider === 'mock';

  return <div>
    <div className="step-heading">
      <h1 id="step-title" tabIndex={-1}>Choose what to practise</h1>
      <p>Four steps: subject and class, topic, learning outcome, then the workbook you want.</p>
    </div>

    <section className="panel" aria-labelledby="class-heading">
      <div className="panel-step-head">
        <span className="step-badge" aria-hidden="true">Step 1</span>
        <h2 id="class-heading">1. Subject and class</h2>
      </div>
      <div className="grid gap-3">
        {subjects.length > 1 && <div className="grid gap-1 sm:grid-cols-[80px_minmax(0,1fr)] sm:items-center">
          <span className="field-label mb-0" id="subject-label">Subject</span>
          <div className="class-picker mb-0" role="group" aria-labelledby="subject-label">
            {subjects.map((option) => <button key={option} className={`class-option${option === subject ? ' selected' : ''}`} aria-pressed={option === subject} onClick={() => chooseSubject(option)}>{option}</button>)}
          </div>
        </div>}
        {classes.length > 1 && <div className="grid gap-1 sm:grid-cols-[80px_minmax(0,1fr)] sm:items-center">
          <span className="field-label mb-0" id="class-label">Class</span>
          <div className="class-picker mb-0" role="group" aria-labelledby="class-label">
            {classes.map((option) => <button key={option} className={`class-option${option === grade ? ' selected' : ''}`} aria-pressed={option === grade} onClick={() => chooseClass(option)}>{option}</button>)}
          </div>
        </div>}
      </div>
      <PaperUpload catalogue={catalogue} onPick={pickOutcome} demo={demo} />
    </section>
    <p className="sr-only" role="status">{picked}</p>

    <div className="grid gap-4 xl:grid-cols-[320px_minmax(0,1fr)] xl:items-start">
      <section className="panel xl:sticky xl:top-4 xl:max-h-[calc(100vh-32px)] xl:overflow-y-auto" aria-labelledby="topic-heading">
        <div className="panel-step-head justify-between">
          <div className="flex items-center gap-2">
            <span className="step-badge" aria-hidden="true">Step 2</span>
            <h2 id="topic-heading">2. Topic</h2>
          </div>
          {/* On a phone the chosen topic collapses the list, so the outcomes are not a long scroll away. */}
          {topic && <button type="button" className="button quiet xl:hidden" aria-expanded={!topicsCollapsed} onClick={() => setTopicsCollapsed(!topicsCollapsed)}>
            {topicsCollapsed ? 'Change topic' : 'Hide list'}
          </button>}
        </div>
        {topicsCollapsed && topic && <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border-[1.5px] border-action bg-action-tint p-3 xl:hidden">
          <span><strong>{topic.title}</strong> ({outcomes.length} of {topic.totalOutcomes} outcomes ready)</span>
          <button type="button" className="button secondary" onClick={() => setTopicsCollapsed(false)}>Show all topics</button>
        </div>}
        <div className={topicsCollapsed ? 'max-xl:hidden' : ''}>
          <label htmlFor="topic-search" className="field-label">Search topics and outcomes</label>
          <input id="topic-search" type="search" value={search} placeholder="For example: fractions, bearings, HCF" onChange={(event) => setSearch(event.target.value)} />
          <a className="skip-inline" href="#outcome-heading" onClick={(event) => { event.preventDefault(); document.getElementById('outcome-heading')?.focus(); }}>Skip to learning outcomes</a>
          {visible.length === 0 && <p className="field-help">No topic matches “{search}”. Try a shorter word.</p>}
          {terms.map((term) => <div key={term ?? 'none'}>
            <h3 className="mb-2 mt-4 inline-block rounded-pill bg-official-bg px-2.5 py-0.5 text-sm font-bold text-official">{term === null ? 'Term not recorded' : `Term ${term}`}</h3>
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {visible.filter((candidate) => candidate.term === term).map((candidate) => {
                const count = available.filter((objective) => objective.topicId === candidate.id).length;
                const isSelected = candidate.id === topicId;
                return <li key={candidate.id}>
                  <button className={`flex min-h-11 w-full cursor-pointer flex-col items-start rounded-control border-[1.5px] px-3 py-2 text-left transition-colors duration-150 hover:border-action hover:bg-surface-subtle [&_small]:font-normal ${isSelected ? 'border-l-[5px] border-action bg-action-tint font-bold' : 'border-line-soft bg-surface'}`} aria-pressed={isSelected} onClick={() => chooseTopic(candidate)}>
                    <span>{candidate.title}</span><small>{count} of {candidate.totalOutcomes} outcomes ready{candidate.plannedPeriods ? ` · ${candidate.plannedPeriods} periods` : ''}</small>
                  </button>
                </li>;
              })}
            </ul>
          </div>)}
        </div>
      </section>

      <div className="grid min-w-0 gap-4">
        <section className="panel" aria-labelledby="outcome-heading">
          <div className="panel-step-head">
            <span className="step-badge" aria-hidden="true">Step 3</span>
            <h2 id="outcome-heading" tabIndex={-1}>3. Learning outcome</h2>
          </div>
          {topic && <p className="field-help">{topic.title}: {outcomes.length} of {topic.totalOutcomes} outcomes have practice ready.{topic.plannedPeriods ? ` The syllabus plans ${periodTimeText(topic.plannedPeriods)} for this topic.` : ''}</p>}
          <fieldset className="m-0 mb-3 grid gap-2 border-0 p-0">
            <legend className="sr-only">Learning outcome</legend>
            {outcomes.map((objective) => <OutcomeOption key={objective.id} objective={objective} checked={objective.id === selected?.id} onChange={() => studio.chooseObjective(objective.id)} />)}
          </fieldset>
          {selected && topic && <details className="[&_.provenance]:mb-3">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Syllabus details for this outcome</summary>
            <ProvenanceBlock kind="official" label="Learning outcome, syllabus wording" source={<><span>NCDC {selected.subject} Syllabus, copyright 2019</span><span>{selected.source.pageOrSection}</span>{selected.verification.status === 'verified' && <span>Wording checked {selected.verification.verifiedOn}</span>}</>}>
              <p>{selected.objectiveText}</p>
            </ProvenanceBlock>
            {topic.competency && <ProvenanceBlock kind="official" label="Topic competency, syllabus wording" source={<span>{topic.competency.source.pageOrSection}</span>}><p>{topic.competency.text}</p></ProvenanceBlock>}
            {topic.plannedPeriods && <p className="field-help">Teaching time: {periodTimeText(topic.plannedPeriods)} at {PERIOD_MINUTES} minutes a period{topic.discrepancies.some((difference) => difference.field === 'periods') ? ' (the detailed syllabus page gives a different number)' : ''}.</p>}
            {topic.discrepancies.length > 0 && <div className="field-help"><p>The programme planner and the detailed syllabus label this topic differently. The studio follows the planner.</p>
              <ul>{topic.discrepancies.map((difference) => <li key={difference.field}>{difference.field}: planner “{difference.plannerValue}”, detailed syllabus “{difference.detailedValue}”.</li>)}</ul></div>}
          </details>}
        </section>

        <section className="panel" aria-labelledby="sections-heading">
          <div className="panel-step-head">
            <span className="step-badge" aria-hidden="true">Step 4</span>
            <h2 id="sections-heading">4. Your workbook</h2>
          </div>
          <fieldset className="m-0 grid gap-2 border-0 p-0 sm:grid-cols-3">
            <legend className={SUBHEADING}>Difficulty</legend>
            {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((level) => <label key={level} className={CHOICE_CARD}>
              <input type="radio" name="difficulty" value={level} checked={studio.difficulty === level} onChange={() => studio.setDifficulty(level)} />
              <span><strong>{DIFFICULTY_LABELS[level].label}</strong><small>{DIFFICULTY_LABELS[level].help}</small></span>
            </label>)}
          </fieldset>

          <h3 className={`${SUBHEADING} mt-6`}>How many questions</h3>
          {topic && <SuggestedSize periods={periodsPerOutcome(topic)} current={studio.sections} onUse={studio.setSections} />}
          <div className="mb-3 grid gap-2 sm:grid-cols-3" role="group" aria-label="Quick workbook presets">
            {WORKBOOK_PRESETS.map((preset) => {
              const target = subject === 'English' ? { ...preset.plan, integration: false } : preset.plan;
              const active = JSON.stringify(studio.sections) === JSON.stringify(target);
              return <button key={preset.id} type="button" className={`flex min-h-11 cursor-pointer flex-col items-start gap-0.5 rounded-control border-[1.5px] px-3 py-2 text-left transition-colors duration-150 hover:border-action hover:bg-surface [&_strong]:text-sm [&_strong]:text-ink ${active ? 'border-2 border-action bg-action-tint' : 'border-line-soft bg-surface-subtle'}`} aria-pressed={active} onClick={() => studio.setSections(target)}>
                <strong>{preset.label}</strong>
                <small>{subject === 'English' ? preset.detail.replace(' · Integration', '') : preset.detail}</small>
              </button>;
            })}
          </div>
          <div className="mb-3 grid gap-3 sm:grid-cols-3">
            <CountField label="Guided practice" help="Stories that explain the idea and hint at the method." value={studio.sections.guided} max={SECTION_PLAN_LIMITS.guided} onChange={(guided) => setPlan({ guided })} />
            <CountField label="Short-response items" help="Exam-style questions with scores. No hints." value={studio.sections.short} max={SECTION_PLAN_LIMITS.short} onChange={(short) => setPlan({ short })} />
            <CountField label="Extended-response items" help="One situation with linked parts (a), (b), (c)." value={studio.sections.extended} max={SECTION_PLAN_LIMITS.extended} onChange={(extended) => setPlan({ extended })} />
          </div>
          {subject !== 'English' && <label className="check-field rounded-control border-[1.5px] border-line-soft bg-surface-subtle p-3 has-checked:border-action has-checked:bg-action-tint">
            <input type="checkbox" checked={studio.sections.integration} onChange={(event) => setPlan({ integration: event.target.checked })} />
            <span><strong>Situation of Integration</strong><small>A real-life task with support and resources, scored out of 10 with criteria C1 to C4.</small></span>
          </label>}

          <details className="mt-3 border-t border-line-soft pt-2 open:grid open:gap-1" open={studio.localContext.length > 0}>
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Make the stories local (optional)</summary>
            <label htmlFor="local-context" className="field-label">Where your learners live</label>
            <input id="local-context" type="text" maxLength={160} value={studio.localContext} placeholder="For example: near Lake Bunyonyi; most families farm and fish"
              aria-describedby="local-context-help" onChange={(event) => studio.setLocalContext(event.target.value)} />
            <div className="my-2 flex flex-wrap gap-2" aria-label="Example local settings">
              {LOCAL_CONTEXT_IDEAS.map((idea) => <button key={idea} type="button" className="min-h-11 cursor-pointer rounded-pill border border-action-border bg-action-tint px-3 py-1 text-sm font-semibold text-action hover:bg-action hover:text-on-action" onClick={() => studio.setLocalContext(idea)}>{idea}</button>)}
            </div>
            <small id="local-context-help" className="field-help">{aiMode
              ? 'Muse sets the stories where your learners live. Numbers, names and answers stay checked. Do not include learners\' names.'
              : 'Used in AI mode: Muse sets the stories where your learners live. Demo drafts keep the prepared stories.'}</small>
          </details>

          <div className="mt-4 border-t border-line-soft pt-4" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-[1.5px] border-action-border bg-surface-subtle px-4 py-3">
              <p className="m-0 text-base"><strong>Your workbook:</strong> {sectionSummary(studio.sections)} · {DIFFICULTY_LABELS[studio.difficulty].label.toLowerCase()}</p>
              <div className="button-row">
                <button className="button primary button-lg" disabled={blocked !== null || generating} aria-busy={generating} aria-describedby={blocked ? 'generate-blocked' : undefined}
                  onClick={() => void studio.generate().then((ok) => { if (ok) onGenerated(); })}>
                  {generating ? 'Generating draft…' : 'Generate draft'}
                </button>
                {generating && <button className="button secondary" onClick={studio.cancel}>Cancel</button>}
              </div>
            </div>
            {studio.review && studio.review.workbook.objectiveId !== selected?.id && <p className="field-help">Your current draft stays open until a new draft is ready.</p>}
            {blocked && !generating && <p id="generate-blocked" className="field-help">{blocked}</p>}
            {generating && <GeneratingStatus provider={studio.modelProvider.state.status === 'ready' ? studio.modelProvider.state.provider : null} />}
            {failure && <div className="message message-error" role="alert"><strong>{failure.title}.</strong> {failure.detail}</div>}
          </div>
        </section>
      </div>
    </div>
  </div>;
}

/** The size suggested from the outcome's teaching time, with one button to use it. */
function SuggestedSize({ periods, current, onUse }: { periods: number | null; current: SectionPlan; onUse: (plan: SectionPlan) => void }) {
  if (periods === null) return null;
  const suggestion = suggestedSectionPlan(periods);
  const same = JSON.stringify(suggestion) === JSON.stringify(current);
  const time = Math.round(periods * PERIOD_MINUTES / 5) * 5;
  const timeText = time >= 60 ? `${Math.floor(time / 60)} h ${time % 60 ? `${time % 60} min` : ''}`.trim() : `${time} minutes`;
  return <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-control bg-official-bg px-3 py-2">
    <p className="m-0 flex-[1_1_320px] text-sm">Suggested for about {timeText} of teaching time on this outcome: <strong>{sectionSummary(suggestion)}</strong>.</p>
    {same ? <span className="badge badge-reviewed">Using the suggestion</span> : <button className="button secondary" onClick={() => onUse(suggestion)}>Use the suggestion</button>}
  </div>;
}

function OutcomeOption({ objective, checked, onChange }: { objective: Objective; checked: boolean; onChange: () => void }) {
  return <label className={CHOICE_CARD}>
    <input type="radio" name="outcome" checked={checked} onChange={onChange} />
    <span><strong>{practiceLabel(objective.id) ?? objective.topic}</strong><span className="text-sm leading-[1.45] text-ink-muted">{objective.objectiveText}</span></span>
  </label>;
}

function GeneratingStatus({ provider }: { provider: 'mock' | 'meta' | null }) {
  return <div className="generating" role="status">
    <span className="spinner" aria-hidden="true" />
    <span>{provider === 'meta' ? 'Muse is writing the stories; the studio checks every answer. This can take up to a minute.' : 'Preparing the draft.'} Your current work is kept until the new draft is ready.</span>
  </div>;
}
