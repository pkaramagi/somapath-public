import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { IconSparkles } from '@tabler/icons-react';
import {
  englishPractice, isPracticeObjective, periodsPerOutcome, periodTimeText, practiceLabel, PERIOD_MINUTES, SECTION_PLAN_LIMITS, suggestedSectionPlan,
  type CurriculumCatalogue, type CurriculumTopic, type Difficulty, type Objective, type SectionPlan,
} from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { describeError } from '../../lib/errors.ts';
import { focusSoon } from '../../lib/focus.ts';
import { PaperUpload } from './PaperUpload.tsx';
import type { Studio } from '../workbook/useWorkbookStudio.ts';

const DIFFICULTY_LABELS: Record<Difficulty, { label: string; help: string }> = {
  easy: { label: 'Gentle start', help: 'Smaller numbers, fewer steps' },
  medium: { label: 'Core', help: 'Typical for the class' },
  challenging: { label: 'More challenging', help: 'Larger numbers, more steps' },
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

/** A card that holds a radio: the border and tint follow the control's state. */
const CHOICE_CARD = 'flex cursor-pointer items-start gap-3 rounded-control border-[1.5px] border-line-soft bg-surface px-4 py-3 transition-[border-color,background-color,box-shadow] duration-150 hover:border-action has-checked:border-action has-checked:bg-action-tint has-checked:shadow-selected [&>span]:flex [&>span]:flex-col [&>span]:gap-0.5';
/** A pill-shaped choice that is pressed or not. */
const pill = (active: boolean) => `flex min-h-11 cursor-pointer flex-col items-start justify-center rounded-control border-[1.5px] px-4 py-2 text-left transition-colors duration-150 hover:border-action ${active ? 'border-action bg-action-tint shadow-selected' : 'border-line-soft bg-surface'}`;

function sectionSummary(plan: SectionPlan): string {
  const parts = [
    plan.guided && `${plan.guided} guided`, plan.short && `${plan.short} short-response`,
    plan.extended && `${plan.extended} extended`, plan.integration && '1 Situation of Integration',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Nothing selected yet';
}

/** One numbered stage of the Choose screen: a big dot, a heading, then its content. */
function Stage({ number, title, headingId, focusable = false, aside, children }: { number: number; title: string; headingId: string; focusable?: boolean; aside?: ReactNode; children: ReactNode }) {
  return <section className="panel" aria-labelledby={headingId}>
    <div className="mb-4 flex items-center gap-3">
      <span className="step-dot" aria-hidden="true">{number}</span>
      <h2 id={headingId} tabIndex={focusable ? -1 : undefined} className="m-0 flex-1 text-lg">{title}</h2>
      {aside}
    </div>
    {children}
  </section>;
}

function CountField({ label, help, value, max, onChange }: { label: string; help: string; value: number; max: number; onChange: (value: number) => void }) {
  const id = useId();
  return <div className="flex flex-col gap-1">
    <label htmlFor={id} className="text-sm font-bold">{label}</label>
    <select id={id} value={value} aria-describedby={`${id}-help`} onChange={(event) => onChange(Number(event.target.value))}>
      {Array.from({ length: max + 1 }, (_, count) => <option key={count} value={count}>{count === 0 ? 'None' : count}</option>)}
    </select>
    <small id={`${id}-help`}>{help}</small>
  </div>;
}

export function ChooseStep({ catalogue, studio, onGenerated, onPlanTerm, onTermTest }: {
  catalogue: CurriculumCatalogue; studio: Studio; onGenerated: () => void; onPlanTerm?: () => void; onTermTest?: () => void;
}) {
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState('');
  const [topicsCollapsed, setTopicsCollapsed] = useState(false);
  const available = useMemo(() => catalogue.objectives.filter((objective) => objective.verification.status === 'verified'
    && (isPracticeObjective(objective.id) || objective.id === studio.objectiveId)), [catalogue.objectives, studio.objectiveId]);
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
  const blocked = !selected ? 'Choose a learning outcome first.' : !isPracticeObjective(selected.id) ? 'Workbook practice is not available for this outcome yet. Its verified syllabus wording is shown below. Choose another outcome to generate a workbook.' : empty ? 'Choose at least one section to include.' : studio.retryInSeconds > 0 ? `The service is busy. Try again in ${studio.retryInSeconds} seconds.` : null;
  const failure = studio.session.phase === 'failed' ? describeError(studio.session.error) : null;
  const setPlan = (change: Partial<SectionPlan>) => studio.setSections({ ...studio.sections, ...change });
  // Speaking outcomes print role cards only: each extended item is one A4 sheet of cut-out cards.
  const speaking = selected ? englishPractice(selected.id)?.kind === 'speaking' : false;
  const { guided, short, extended, integration } = studio.sections;
  const setSections = studio.setSections;
  useEffect(() => {
    if (speaking && (guided || short || integration || !extended || extended > 3)) setSections({ guided: 0, short: 0, extended: Math.min(Math.max(extended, 1), 3), integration: false });
  }, [speaking, guided, short, extended, integration, setSections]);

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
  const generate = () => void studio.generate().then((ok) => { if (ok) onGenerated(); });

  return <div>
    <div className="step-heading flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        <h1 id="step-title" tabIndex={-1}>Choose what to practise</h1>
        {/* A first-time teacher can simply press Generate: an example outcome is already chosen. */}
        <p>{studio.objectiveId ? 'An example is already chosen. Press Generate draft to see it, or change the choices below.' : 'Pick a class, a topic and a learning outcome.'} Then {aiMode ? 'Muse writes' : 'the studio prepares'} your workbook.</p>
      </div>
      {/* Whole-term tools, kept quiet so a first-time teacher starts with one workbook. */}
      {(onPlanTerm || onTermTest) && <div className="flex flex-wrap gap-1">
        {onPlanTerm && <button type="button" className="button quiet" onClick={onPlanTerm}>Plan a whole term</button>}
        {onTermTest && <button type="button" className="button quiet" onClick={onTermTest}>Make an end-of-term test</button>}
      </div>}
    </div>

    <Stage number={1} title="Subject and class" headingId="class-heading">
      <div className="grid gap-3">
        {subjects.length > 1 && <div className="class-picker mb-0" role="group" aria-label="Subject">
          {subjects.map((option) => <button key={option} className={`class-option${option === subject ? ' selected' : ''}`} aria-pressed={option === subject} onClick={() => chooseSubject(option)}>{option}</button>)}
        </div>}
        {classes.length > 1 && <div className="class-picker mb-0" role="group" aria-label="Class">
          {classes.map((option) => <button key={option} className={`class-option${option === grade ? ' selected' : ''}`} aria-pressed={option === grade} onClick={() => chooseClass(option)}>{option}</button>)}
        </div>}
      </div>
      <PaperUpload catalogue={catalogue} onPick={pickOutcome} demo={demo} />
    </Stage>
    <p className="sr-only" role="status">{picked}</p>

    <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)] xl:items-start">
      <div className="xl:sticky xl:top-20 xl:max-h-[calc(100vh-180px)] xl:overflow-y-auto xl:rounded-card">
        <Stage number={2} title="Topic" headingId="topic-heading"
          aside={topic && <button type="button" className="button quiet xl:hidden" aria-expanded={!topicsCollapsed} onClick={() => setTopicsCollapsed(!topicsCollapsed)}>{topicsCollapsed ? 'Change' : 'Hide list'}</button>}>
          {topicsCollapsed && topic && <p className="m-0 rounded-control bg-action-tint p-3 font-bold xl:hidden">{topic.title}</p>}
          <div className={topicsCollapsed ? 'max-xl:hidden' : ''}>
            <label htmlFor="topic-search" className="sr-only">Search topics and outcomes</label>
            <input id="topic-search" type="search" value={search} placeholder="Search: fractions, bearings, HCF…" onChange={(event) => setSearch(event.target.value)} />
            <a className="skip-inline" href="#outcome-heading" onClick={(event) => { event.preventDefault(); document.getElementById('outcome-heading')?.focus(); }}>Skip to learning outcomes</a>
            {visible.length === 0 && <p className="field-help mt-3">No topic matches “{search}”. Try a shorter word.</p>}
            {terms.map((term) => <div key={term ?? 'none'}>
              <h3 className="mb-2 mt-4 text-sm font-bold uppercase tracking-wide text-ink-muted">{term === null ? 'Term not recorded' : `Term ${term}`}</h3>
              <ul className="m-0 grid list-none gap-1.5 p-0">
                {visible.filter((candidate) => candidate.term === term).map((candidate) => {
                  const count = available.filter((objective) => objective.topicId === candidate.id).length;
                  const isSelected = candidate.id === topicId;
                  return <li key={candidate.id}>
                    <button className={`flex min-h-11 w-full cursor-pointer flex-col items-start rounded-control border-[1.5px] px-3 py-2 text-left transition-colors duration-150 hover:border-action [&_small]:font-normal ${isSelected ? 'border-action bg-action-tint font-bold' : 'border-transparent bg-paper'}`} aria-pressed={isSelected} onClick={() => chooseTopic(candidate)}>
                      <span>{candidate.title}</span><small>{count} of {candidate.totalOutcomes} outcomes ready</small>
                    </button>
                  </li>;
                })}
              </ul>
            </div>)}
          </div>
        </Stage>
      </div>

      <div className="grid min-w-0 gap-4">
        <Stage number={3} title="Learning outcome" headingId="outcome-heading" focusable>
          <fieldset className="m-0 mb-2 grid gap-2 border-0 p-0">
            <legend className="sr-only">Learning outcome</legend>
            {outcomes.map((objective) => <OutcomeOption key={objective.id} objective={objective} checked={objective.id === selected?.id} onChange={() => studio.chooseObjective(objective.id)} />)}
          </fieldset>
          {topic && outcomes.length < topic.totalOutcomes && <p className="field-help m-0">{outcomes.length} of {topic.totalOutcomes} outcomes in this topic are ready.</p>}
          {selected && topic && <details className="[&_.provenance]:mb-3">
            <summary className="flex min-h-11 cursor-pointer items-center font-bold text-action">Syllabus details for this outcome</summary>
            <ProvenanceBlock kind="official" label="Learning outcome, syllabus wording" source={<><span>NCDC {selected.subject} Syllabus, copyright 2019</span><span>{selected.source.pageOrSection}</span>{selected.verification.status === 'verified' && <span>Wording checked {selected.verification.verifiedOn}</span>}</>}>
              <p>{selected.objectiveText}</p>
            </ProvenanceBlock>
            {topic.competency && <ProvenanceBlock kind="official" label="Topic competency, syllabus wording" source={<span>{topic.competency.source.pageOrSection}</span>}><p>{topic.competency.text}</p></ProvenanceBlock>}
            {topic.plannedPeriods && <p className="field-help">Teaching time: {periodTimeText(topic.plannedPeriods)} at {PERIOD_MINUTES} minutes a period{topic.discrepancies.some((difference) => difference.field === 'periods') ? ' (the detailed syllabus page gives a different number)' : ''}.</p>}
            {topic.discrepancies.length > 0 && <div className="field-help"><p>The programme planner and the detailed syllabus label this topic differently. The studio follows the planner.</p>
              <ul>{topic.discrepancies.map((difference) => <li key={difference.field}>{difference.field}: planner “{difference.plannerValue}”, detailed syllabus “{difference.detailedValue}”.</li>)}</ul></div>}
          </details>}
        </Stage>

        <Stage number={4} title="Your workbook" headingId="sections-heading">
          {speaking ? <div className="mb-5 grid gap-3">
            <p className="m-0">Speaking cards: each set is one A4 sheet of four to six role cards to cut out, with listening criteria for you in the answer key.</p>
            <div className="max-w-xs"><CountField label="Card sets" help="One A4 sheet each." value={studio.sections.extended} max={3} onChange={(count) => setPlan({ extended: count })} /></div>
          </div> : <>
          <h3 className="mb-2 text-base">Size</h3>
          <div className="mb-5 grid gap-2 sm:grid-cols-3" role="group" aria-label="Quick workbook presets">
            {WORKBOOK_PRESETS.map((preset) => {
              const target = subject === 'English' ? { ...preset.plan, integration: false } : preset.plan;
              const active = JSON.stringify(studio.sections) === JSON.stringify(target);
              return <button key={preset.id} type="button" className={pill(active)} aria-pressed={active} onClick={() => studio.setSections(target)}>
                <strong className="font-display">{preset.label}</strong>
                <small>{subject === 'English' ? preset.detail.replace(' · Integration', '') : preset.detail}</small>
              </button>;
            })}
          </div>

          <fieldset className="m-0 mb-4 grid gap-2 border-0 p-0 sm:grid-cols-3">
            <legend className="mb-2 font-display text-base font-bold">Difficulty</legend>
            {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((level) => <label key={level} className={CHOICE_CARD}>
              <input type="radio" name="difficulty" value={level} checked={studio.difficulty === level} onChange={() => studio.setDifficulty(level)} />
              <span><strong>{DIFFICULTY_LABELS[level].label}</strong><small>{DIFFICULTY_LABELS[level].help}</small></span>
            </label>)}
          </fieldset>

          <details className="border-t border-line-soft pt-2 open:pb-2">
            <summary className="flex min-h-11 cursor-pointer items-center font-bold text-action">Fine-tune the questions</summary>
            {topic && <SuggestedSize periods={periodsPerOutcome(topic)} current={studio.sections} onUse={studio.setSections} />}
            <div className="mb-3 grid gap-3 sm:grid-cols-3">
              <CountField label="Guided practice" help="Stories that explain the idea." value={studio.sections.guided} max={SECTION_PLAN_LIMITS.guided} onChange={(guided) => setPlan({ guided })} />
              <CountField label="Short-response items" help="Exam-style, no hints." value={studio.sections.short} max={SECTION_PLAN_LIMITS.short} onChange={(short) => setPlan({ short })} />
              <CountField label="Extended-response items" help="One situation, linked parts." value={studio.sections.extended} max={SECTION_PLAN_LIMITS.extended} onChange={(extended) => setPlan({ extended })} />
            </div>
            {subject !== 'English' && <label className="check-field rounded-control bg-paper p-3">
              <input type="checkbox" checked={studio.sections.integration} onChange={(event) => setPlan({ integration: event.target.checked })} />
              <span><strong>Situation of Integration</strong><small>A real-life task scored out of 10 (C1 to C4).</small></span>
            </label>}
          </details>
          </>}

          <details className="border-t border-line-soft pt-2 open:grid open:gap-1" open={studio.localContext.length > 0}>
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-bold text-muse"><IconSparkles size={18} aria-hidden="true" />Make the stories local</summary>
            <label htmlFor="local-context" className="field-label mb-1">Where your learners live</label>
            <input id="local-context" type="text" maxLength={160} value={studio.localContext} placeholder="For example: near Lake Bunyonyi; most families farm and fish"
              aria-describedby="local-context-help" onChange={(event) => studio.setLocalContext(event.target.value)} />
            <div className="my-2 flex flex-wrap gap-2" aria-label="Example local settings">
              {LOCAL_CONTEXT_IDEAS.map((idea) => <button key={idea} type="button" className="min-h-11 cursor-pointer rounded-pill border border-muse-border bg-muse-tint px-3 py-1 text-sm font-semibold text-muse hover:bg-muse hover:text-on-action" onClick={() => studio.setLocalContext(idea)}>{idea}</button>)}
            </div>
            <small id="local-context-help" className="field-help">{aiMode ? 'Muse sets the stories there. Numbers and answers stay checked. No learner names.' : 'Used in AI mode. Demo drafts keep the prepared stories.'}</small>
          </details>
        </Stage>
      </div>
    </div>

    {/* The one action of this screen, always in reach. */}
    <div className="fixed inset-x-0 bottom-0 z-5 border-t border-line-soft bg-surface/95 shadow-bar backdrop-blur print:hidden xl:left-[248px]" aria-live="polite">
      <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 xl:px-6">
        <div className="min-w-0 flex-1 max-md:text-sm">
          <p className="m-0 truncate font-display font-bold">{selected ? practiceLabel(selected.id) ?? selected.topic : 'No outcome chosen'}</p>
          <p className="m-0 truncate text-sm text-ink-muted"><span className="sr-only">Your workbook: </span>{speaking
            ? `${studio.sections.extended} speaking-card ${studio.sections.extended === 1 ? 'set' : 'sets'}`
            : `${sectionSummary(studio.sections)} · ${DIFFICULTY_LABELS[studio.difficulty].label.toLowerCase()}`}</p>
        </div>
        {generating && <button className="button quiet" onClick={studio.cancel}>Cancel</button>}
        <button className={`button button-lg ${aiMode ? 'muse' : 'primary'} max-xs:w-full`} disabled={blocked !== null || generating} aria-busy={generating} aria-describedby={blocked ? 'generate-blocked' : undefined} onClick={generate}>
          {aiMode && <IconSparkles size={20} aria-hidden="true" />}{generating ? 'Generating draft…' : 'Generate draft'}
        </button>
        {(blocked && !generating) || generating || failure || (studio.review && studio.review.workbook.objectiveId !== selected?.id) ? <div className="basis-full">
          {studio.review && studio.review.workbook.objectiveId !== selected?.id && !generating && <p className="field-help m-0">Your current draft stays open until a new one is ready.</p>}
          {blocked && !generating && <p id="generate-blocked" className="field-help m-0">{blocked}</p>}
          {generating && <GeneratingStatus provider={studio.modelProvider.state.status === 'ready' ? studio.modelProvider.state.provider : null} />}
          {failure && <div className="message message-error my-1" role="alert"><strong>{failure.title}.</strong> {failure.detail}</div>}
        </div> : null}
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
  return <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-control bg-sun-tint px-3 py-2">
    <p className="m-0 flex-[1_1_280px] text-sm">For about {timeText} of teaching time: <strong>{sectionSummary(suggestion)}</strong>.</p>
    {same ? <span className="badge badge-reviewed">Using the suggestion</span> : <button className="button secondary" onClick={() => onUse(suggestion)}>Use the suggestion</button>}
  </div>;
}

function OutcomeOption({ objective, checked, onChange }: { objective: Objective; checked: boolean; onChange: () => void }) {
  return <label className={CHOICE_CARD}>
    <input type="radio" name="outcome" checked={checked} onChange={onChange} />
    <span><strong className="font-display">{practiceLabel(objective.id) ?? objective.topic}</strong><span className="text-sm leading-[1.45] text-ink-muted">{objective.objectiveText}</span></span>
  </label>;
}

function GeneratingStatus({ provider }: { provider: 'mock' | 'meta' | null }) {
  return <div className="generating my-1 text-sm" role="status">
    <span className="spinner" aria-hidden="true" />
    <span>{provider === 'meta' ? 'Preparing the checked draft; Muse then rewrites the stories.' : 'Preparing the draft.'} Your current work is kept.</span>
  </div>;
}
