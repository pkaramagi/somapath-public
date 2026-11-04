import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { IconArrowRight, IconSparkles } from '@tabler/icons-react';
import {
  englishPractice, isPracticeObjective, periodsPerOutcome, periodTimeText, practiceLabel, PERIOD_MINUTES, SECTION_PLAN_LIMITS, suggestedSectionPlan,
  type CurriculumCatalogue, type CurriculumTopic, type Difficulty, type Objective, type SectionPlan,
} from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { describeError } from '../../lib/errors.ts';
import { focusSoon } from '../../lib/focus.ts';
import { useChoiceStep } from '../../lib/useHashStep.ts';
import { SyllabusText } from '../../components/SyllabusText.tsx';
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

/** The questions, one per screen. The last screen holds the outcome and the workbook settings together. */
type Level = 'class' | 'subject' | 'term' | 'topic' | 'outcome';
const LEVELS: readonly Level[] = ['class', 'subject', 'term', 'topic', 'outcome'];
const QUESTIONS: Record<Level, string> = { class: 'Which class?', subject: 'Which subject?', term: 'Which term?', topic: 'Which topic?', outcome: 'Learning outcome' };
type Choice = { grade: string; subject: string; term: number | null | undefined; topicId: string; objectiveId: string };
function readChoice(value: unknown): Choice | null {
  if (typeof value !== 'object' || value === null || !('grade' in value) || typeof value.grade !== 'string'
    || !('subject' in value) || typeof value.subject !== 'string' || !('topicId' in value) || typeof value.topicId !== 'string'
    || !('objectiveId' in value) || typeof value.objectiveId !== 'string'
    || !('term' in value) || !(value.term === null || value.term === undefined || typeof value.term === 'number' && Number.isInteger(value.term))) return null;
  return { grade: value.grade, subject: value.subject, topicId: value.topicId, term: value.term, objectiveId: value.objectiveId };
}

/** A card that holds a radio: the border and tint follow the control's state. */
const CHOICE_CARD = 'flex cursor-pointer items-start gap-3 rounded-control border-[1.5px] border-line-soft bg-surface px-4 py-3 transition-[border-color,background-color,box-shadow] duration-150 hover:border-action has-checked:border-action has-checked:bg-action-tint has-checked:shadow-selected [&>span]:flex [&>span]:flex-col [&>span]:gap-0.5';
/** A big tappable card for one answer to a question. */
const PICK_CARD = 'group flex min-h-24 w-full cursor-pointer flex-col items-start gap-1 rounded-card border-[1.5px] border-line-soft bg-surface p-5 text-left shadow-panel transition-[transform,border-color] duration-150 hover:-translate-y-0.5 hover:border-action aria-pressed:border-action aria-pressed:bg-action-tint max-md:p-4';
/** A pill-shaped choice that is pressed or not. */
const pill = (active: boolean) => `flex min-h-11 cursor-pointer flex-col items-start justify-center rounded-control border-[1.5px] px-4 py-2 text-left transition-colors duration-150 hover:border-action ${active ? 'border-action bg-action-tint shadow-selected' : 'border-line-soft bg-surface'}`;

function sectionSummary(plan: SectionPlan): string {
  const parts = [
    plan.guided && `${plan.guided} guided`, plan.short && `${plan.short} short-response`,
    plan.extended && `${plan.extended} extended`, plan.integration && '1 Situation of Integration',
  ].filter(Boolean);
  return parts.length ? parts.join(' · ') : 'Nothing selected yet';
}
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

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

export function ChooseStep({ catalogue, studio, onGenerated, onPlanTerm, onTermTest, showPaper = 0 }: {
  catalogue: CurriculumCatalogue; studio: Studio; onGenerated: () => void; onPlanTerm?: () => void; onTermTest?: () => void;
  /** Increases each time the teacher asks for the past-paper panel (the sidebar's "From a past paper"). */
  showPaper?: number;
}) {
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const available = useMemo(() => catalogue.objectives.filter((objective) => objective.verification.status === 'verified'
    && (isPracticeObjective(objective.id) || objective.id === studio.objectiveId)), [catalogue.objectives, studio.objectiveId]);
  const practiceTopics = useMemo(() => catalogue.topics.filter((topic) => available.some((objective) => objective.topicId === topic.id))
    .sort((a, b) => (a.term ?? 9) - (b.term ?? 9) || a.order - b.order), [catalogue.topics, available]);
  const initialSelected = available.find((objective) => objective.id === studio.objectiveId);
  const selectedTopic = practiceTopics.find((topic) => topic.id === initialSelected?.topicId);
  // Where the teacher is in the questions. An example outcome is already chosen, so a first visit opens on it.
  const [level, choice, setLevel] = useChoiceStep(LEVELS, selectedTopic ? 'outcome' : 'class', {
    grade: selectedTopic?.gradeOrAgeBand ?? '', subject: selectedTopic?.subject ?? '',
    // undefined: no term chosen; null: the catalogue has not recorded it.
    term: selectedTopic ? selectedTopic.term ?? null : undefined, topicId: selectedTopic?.id ?? '', objectiveId: studio.objectiveId,
  }, readChoice);
  const { grade, subject, term, topicId } = choice;
  const selected = available.find((objective) => objective.id === choice.objectiveId);
  const [search, setSearch] = useState('');
  const [picked, setPicked] = useState('');

  const ready = (topics: CurriculumTopic[]) => available.filter((objective) => topics.some((topic) => topic.id === objective.topicId)).length;
  const classes = [...new Set(practiceTopics.map((topic) => topic.gradeOrAgeBand))].sort();
  const classTopics = practiceTopics.filter((topic) => topic.gradeOrAgeBand === grade);
  const subjects = [...new Set(classTopics.map((topic) => topic.subject))].sort();
  const subjectTopics = classTopics.filter((topic) => topic.subject === subject);
  const terms = [...new Set(subjectTopics.map((topic) => topic.term))];
  const query = search.trim().toLowerCase();
  const termTopics = query
    // Search looks across the whole class and subject, so a teacher who knows the word skips the term.
    ? subjectTopics.filter((topic) => topic.title.toLowerCase().includes(query)
      || available.some((objective) => objective.topicId === topic.id && `${objective.objectiveText} ${practiceLabel(objective.id) ?? ''}`.toLowerCase().includes(query)))
    : subjectTopics.filter((topic) => topic.term === term);
  const topic = practiceTopics.find((candidate) => candidate.id === topicId);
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

  const ask = (next: Level) => setLevel(next);
  // The past-paper panel sits under the class question: go there if needed, then bring the panel into view.
  // It waits for the class question's own focus move, so the panel keeps the focus.
  const latestLevel = useRef({ level, setLevel });
  useEffect(() => { latestLevel.current = { level, setLevel }; });
  useEffect(() => {
    if (!showPaper) return;
    if (latestLevel.current.level !== 'class') latestLevel.current.setLevel('class');
    const timer = window.setTimeout(() => {
      const heading = document.getElementById('past-paper-heading');
      heading?.scrollIntoView?.({ block: 'start' }); heading?.focus({ preventScroll: true });
    }, 80);
    return () => window.clearTimeout(timer);
    // Only a new request moves the page (the latest level is read from a ref), so later choices are never pulled back.
  }, [showPaper]);
  const previousLevel = useRef(level);
  useEffect(() => {
    if (previousLevel.current === level) return;
    previousLevel.current = level;
    const frame = requestAnimationFrame(() => {
      const target = level === 'outcome' ? document.querySelector<HTMLInputElement>('input[name="outcome"]:checked') ?? document.getElementById('question-heading') : document.getElementById('question-heading');
      target?.scrollIntoView?.({ block: 'start' }); target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [level]);
  const chooseTopic = (next: CurriculumTopic) => {
    setSearch('');
    const plan = suggestedSectionPlan(periodsPerOutcome(next));
    // English has no Situation of Integration yet: its C1–C4 rubric is not an English writing rubric.
    studio.setSections(next.subject === 'English' ? { ...plan, integration: false } : plan);
    const first = available.find((objective) => objective.topicId === next.id);
    if (first) studio.chooseObjective(first.id);
    setLevel('outcome', { ...choice, topicId: next.id, term: next.term ?? null, objectiveId: first?.id ?? choice.objectiveId });
  };
  const chooseClass = (next: string) => {
    setSearch('');
    const options = [...new Set(practiceTopics.filter((topic) => topic.gradeOrAgeBand === next).map((topic) => topic.subject))];
    // A class with one subject skips the subject question.
    setLevel(options.length === 1 ? 'term' : 'subject', { ...choice, grade: next, subject: options.length === 1 ? options[0] ?? '' : '', term: undefined });
  };
  const chooseSubject = (next: string) => { setSearch(''); setLevel('term', { ...choice, subject: next, term: undefined }); };
  const chooseTerm = (next: number | null) => { setSearch(''); setLevel('topic', { ...choice, term: next }); };

  /** From the past-paper panel: jump to the outcome's class and topic, keeping the teacher's sections. */
  const pickOutcome = (objectiveId: string) => {
    const objective = available.find((candidate) => candidate.id === objectiveId);
    const at = practiceTopics.find((candidate) => candidate.id === objective?.topicId);
    if (!objective || !at) return;
    setSearch('');
    studio.chooseObjective(objective.id); setLevel('outcome', { grade: at.gradeOrAgeBand, subject: at.subject, term: at.term ?? null, topicId: at.id, objectiveId: objective.id });
    // Focus follows the choice, so the keyboard, screen reader and screen all agree on where the teacher is.
    setPicked(`Chosen: ${objective.gradeOrAgeBand}, ${practiceLabel(objective.id) ?? objective.topic}.`);
    focusSoon(() => document.querySelector<HTMLInputElement>('input[name="outcome"]:checked') ?? document.getElementById('question-heading'));
  };

  const aiMode = studio.modelProvider.state.status === 'ready' && studio.modelProvider.state.provider === 'meta';
  const demo = studio.modelProvider.state.status === 'ready' && studio.modelProvider.state.provider === 'mock';
  const generate = () => { studio.chooseObjective(choice.objectiveId); void studio.generate(choice.objectiveId).then((ok) => { if (ok && mounted.current) onGenerated(); }); };
  const trail: { level: Level; label: string }[] = [
    ...(grade ? [{ level: 'class' as const, label: grade }] : []),
    ...(subject && subjects.length > 1 ? [{ level: 'subject' as const, label: subject }] : subject ? [{ level: 'class' as const, label: subject }] : []),
    ...(level === 'topic' || level === 'outcome' ? [{ level: 'term' as const, label: term === null ? 'Term not recorded' : `Term ${term}` }] : []),
    ...(level === 'outcome' && topic ? [{ level: 'topic' as const, label: topic.title }] : []),
  ];
  const previous: Level | null = level === 'outcome' ? 'topic' : level === 'topic' ? 'term' : level === 'term' ? subjects.length > 1 ? 'subject' : 'class' : level === 'subject' ? 'class' : null;

  return <div>
    <div className="step-heading flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        <h1 id="step-title" tabIndex={-1}>Choose what to practise</h1>
        {/* A first-time teacher can simply press Generate: an example outcome is already chosen. */}
        <p>{level === 'outcome' && selected ? 'A learning outcome is selected. Check its source and your settings, then press Generate draft.' : 'Choose your class, subject, term, topic and outcome, one step at a time.'} You will check and edit the {aiMode ? 'AI-assisted' : 'prepared demo'} draft before Print.</p>
      </div>
      {/* Whole-term tools, kept quiet so a first-time teacher starts with one workbook. */}
      {(onPlanTerm || onTermTest) && <div className="flex flex-wrap gap-1">
        {onPlanTerm && <button type="button" className="button quiet" onClick={onPlanTerm}>Plan a whole term</button>}
        {onTermTest && <button type="button" className="button quiet" onClick={onTermTest}>Make an end-of-term test</button>}
      </div>}
    </div>
    {previous && <button type="button" className="button secondary mb-4" disabled={generating} onClick={() => ask(previous)}>Back to {previous === 'class' ? 'Class' : previous === 'subject' ? 'Subject' : previous === 'term' ? 'Term' : 'Topics'}</button>}
    {level !== 'outcome' && <p className="text-sm text-ink-muted">Select an option to continue. Your current workbook is kept.</p>}

    {/* Your choices so far: each one goes straight back to its question. */}
    {trail.length > 0 && <nav aria-label="Your choices" className="mb-5">
      <ol className="m-0 flex list-none flex-wrap items-center gap-2 p-0 text-sm">
        {trail.map((step, index) => <li key={`${step.level}-${index}`} className="flex items-center gap-2">
          {index > 0 && <span className="text-line" aria-hidden="true">›</span>}
          <button type="button" className="min-h-11 cursor-pointer rounded-pill border-[1.5px] border-action bg-action-tint px-3 font-display font-bold text-action hover:bg-surface"
            aria-label={`Change ${step.level}: ${step.label}`} onClick={() => ask(step.level)}>{step.label}</button>
        </li>)}
        {level !== 'outcome' && <li className="flex items-center gap-2"><span className="text-line" aria-hidden="true">›</span><span className="rounded-pill border-[1.5px] border-dashed border-line px-3 py-1.5 text-ink-muted">{QUESTIONS[level].replace('Which ', '').replace('?', '')}</span></li>}
      </ol>
    </nav>}
    <p className="sr-only" role="status">{picked}</p>

    <section aria-labelledby="question-heading" className={level === 'outcome' ? 'grid gap-4' : ''}>
      <div className={level === 'outcome' ? 'panel mb-0' : ''}>
        <h2 id="question-heading" tabIndex={-1} className={level === 'outcome' ? 'mb-1 text-lg' : 'mb-4 text-xl max-md:text-lg'}>{QUESTIONS[level]}</h2>

        {level === 'class' && <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-label="Class">
            {classes.map((option) => {
              const topics = practiceTopics.filter((candidate) => candidate.gradeOrAgeBand === option);
              const names = [...new Set(topics.map((candidate) => candidate.subject))].sort().join(' and ');
              return <button key={option} type="button" className={PICK_CARD} aria-pressed={option === grade} onClick={() => chooseClass(option)}>
                <strong className="font-display text-lg">{option}</strong><span className="text-sm text-ink-muted">{names}</span>
                <span className="text-sm text-ink-muted">{plural(ready(topics), 'outcome')} ready</span>
              </button>;
            })}
          </div>
          <div className="mt-6"><PaperUpload catalogue={catalogue} onPick={pickOutcome} demo={demo} /></div>
        </>}

        {level === 'subject' && <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label="Subject">
          {subjects.map((option) => {
            const topics = classTopics.filter((candidate) => candidate.subject === option);
            return <button key={option} type="button" className={PICK_CARD} aria-pressed={option === subject} onClick={() => chooseSubject(option)}>
              <strong className="font-display text-lg">{option}</strong><span className="text-sm text-ink-muted">{plural(ready(topics), 'outcome')} ready, in {plural(topics.length, 'topic')}</span>
            </button>;
          })}
        </div>}

        {level === 'term' && <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="Term">
          {terms.map((option) => {
            const topics = subjectTopics.filter((candidate) => candidate.term === option);
            return <button key={option ?? 'none'} type="button" className={PICK_CARD} aria-pressed={option === term} onClick={() => chooseTerm(option)}>
              <strong className="font-display text-lg">{option === null ? 'Term not recorded' : `Term ${option}`}</strong>
              <span className="text-sm text-ink-muted">{plural(topics.length, 'topic')} · {plural(ready(topics), 'outcome')} ready</span>
            </button>;
          })}
        </div>}

        {level === 'topic' && <>
          <label htmlFor="topic-search" className="sr-only">Search topics and outcomes</label>
          <input id="topic-search" type="search" className="mb-4 max-w-md" value={search} placeholder={`Search ${grade} ${subject}: fractions, bearings, HCF…`} onChange={(event) => setSearch(event.target.value)} />
          {termTopics.length === 0 && <p className="field-help">No topic matches “{search}”. Try a shorter word.</p>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Topic">
            {termTopics.map((candidate) => {
              const count = available.filter((objective) => objective.topicId === candidate.id).length;
              return <button key={candidate.id} type="button" className={PICK_CARD} aria-pressed={candidate.id === topicId} onClick={() => chooseTopic(candidate)}>
                <strong className="font-display text-md leading-snug">{candidate.title}</strong>
                <span className="text-sm text-ink-muted">{count} of {candidate.totalOutcomes} outcomes ready{query && candidate.term !== null ? ` · Term ${candidate.term}` : ''}</span>
                <span className="mt-auto inline-flex items-center gap-1 pt-1 text-sm font-bold text-action">Choose<IconArrowRight size={16} aria-hidden="true" /></span>
              </button>;
            })}
          </div>
        </>}

        {level === 'outcome' && <>
          <p className="mb-3 text-sm text-ink-muted">The coloured tags show the kind of learning the syllabus marks: knowledge (k), understanding (u), skills (s), generic skills (gs), or values and attitudes (v/a).</p>
          <fieldset className="m-0 mb-2 grid gap-2 border-0 p-0">
            <legend className="sr-only">Learning outcome</legend>
            {outcomes.map((objective) => <OutcomeOption key={objective.id} objective={objective} checked={objective.id === selected?.id} onChange={() => { studio.chooseObjective(objective.id); setLevel('outcome', { ...choice, objectiveId: objective.id }); }} />)}
          </fieldset>
          {topic && outcomes.length < topic.totalOutcomes && <p className="field-help m-0">{outcomes.length} of {topic.totalOutcomes} outcomes in this topic are ready.</p>}
          {selected && topic && <details className="rounded-control border border-line-soft bg-surface-subtle px-4 open:pb-4 [&_.provenance]:mb-3">
            <summary className="flex min-h-11 cursor-pointer items-center font-bold text-action">Syllabus details for this outcome</summary>
            <ProvenanceBlock kind="official" label="Learning outcome, syllabus wording" source={<><span>NCDC {selected.subject} Syllabus, copyright 2019</span><span>{selected.source.pageOrSection}</span>{selected.verification.status === 'verified' && <span>Wording checked {selected.verification.verifiedOn}</span>}{selected.source.url && <a href={selected.source.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-2">Official syllabus (NCDC PDF)<span className="sr-only"> (opens in a new tab)</span></a>}</>}>
              <p><SyllabusText text={selected.objectiveText} /></p>
            </ProvenanceBlock>
            {topic.competency && <ProvenanceBlock kind="official" label="Topic competency, syllabus wording" source={<span>{topic.competency.source.pageOrSection}</span>}><p>{topic.competency.text}</p></ProvenanceBlock>}
            {topic.plannedPeriods && <p className="field-help">Teaching time: {periodTimeText(topic.plannedPeriods)} at {PERIOD_MINUTES} minutes a period{topic.discrepancies.some((difference) => difference.field === 'periods') ? ' (the detailed syllabus page gives a different number)' : ''}.</p>}
            {topic.discrepancies.length > 0 && <div className="field-help"><p>The programme planner and the detailed syllabus label this topic differently. The studio follows the planner.</p>
              <ul>{topic.discrepancies.map((difference) => <li key={difference.field}>{difference.field}: planner “{difference.plannerValue}”, detailed syllabus “{difference.detailedValue}”.</li>)}</ul></div>}
          </details>}
        </>}
      </div>

      {level === 'outcome' && <section className="panel mb-0" aria-labelledby="sections-heading">
        <h2 id="sections-heading" className="text-lg">Your workbook</h2>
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
            {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((difficulty) => <label key={difficulty} className={CHOICE_CARD}>
              <input type="radio" name="difficulty" value={difficulty} checked={studio.difficulty === difficulty} onChange={() => studio.setDifficulty(difficulty)} />
              <span><strong>{DIFFICULTY_LABELS[difficulty].label}</strong><small>{DIFFICULTY_LABELS[difficulty].help}</small></span>
            </label>)}
          </fieldset>

          <details className="border-t border-line-soft pt-2 open:pb-2">
            <summary className="flex min-h-11 cursor-pointer items-center font-bold text-action">Fine-tune the questions</summary>
            {topic && <SuggestedSize periods={periodsPerOutcome(topic)} current={studio.sections} onUse={studio.setSections} />}
            <div className="mb-3 grid gap-3 sm:grid-cols-3">
              <CountField label="Guided practice" help="Stories that explain the idea." value={studio.sections.guided} max={SECTION_PLAN_LIMITS.guided} onChange={(value) => setPlan({ guided: value })} />
              <CountField label="Short-response items" help="Exam-style, no hints." value={studio.sections.short} max={SECTION_PLAN_LIMITS.short} onChange={(value) => setPlan({ short: value })} />
              <CountField label="Extended-response items" help="One situation, linked parts." value={studio.sections.extended} max={SECTION_PLAN_LIMITS.extended} onChange={(value) => setPlan({ extended: value })} />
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
      </section>}
    </section>

    {/* The one action of this screen, always in reach once an outcome is chosen. */}
    {level === 'outcome' && <div className="fixed inset-x-0 bottom-0 z-5 border-t border-line-soft bg-surface/95 shadow-bar backdrop-blur print:hidden xl:left-[248px]" aria-live="polite">
      <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 xl:px-6">
        <div className="min-w-0 flex-1 max-md:text-sm">
          <p className="m-0 truncate font-display font-bold">{selected ? practiceLabel(selected.id) ?? selected.topic : 'No outcome chosen'}</p>
          <p className="m-0 truncate text-sm text-ink-muted"><span className="sr-only">Your workbook: </span>{speaking
            ? `${studio.sections.extended} speaking-card ${studio.sections.extended === 1 ? 'set' : 'sets'}`
            : `${sectionSummary(studio.sections)} · ${DIFFICULTY_LABELS[studio.difficulty].label.toLowerCase()}`}</p>
        </div>
        {generating && <button className="button quiet" onClick={studio.cancel}>Cancel</button>}
        <button className={`button button-lg ${aiMode ? 'muse' : 'primary'} max-xs:w-full`} disabled={blocked !== null || generating} aria-busy={generating} aria-describedby={blocked ? 'generate-blocked' : undefined} onClick={generate}>
          <BusyButtonLabel busy={generating} pending="Generating draft…">{aiMode && <IconSparkles size={20} aria-hidden="true" />}Generate draft</BusyButtonLabel>
        </button>
        {(blocked && !generating) || generating || failure || (studio.review && studio.review.workbook.objectiveId !== selected?.id) ? <div className="basis-full">
          {studio.review && studio.review.workbook.objectiveId !== selected?.id && !generating && <p className="field-help m-0">Your current draft stays open until a new one is ready.</p>}
          {blocked && !generating && <p id="generate-blocked" className="field-help m-0">{blocked}</p>}
          {generating && <GeneratingStatus provider={studio.modelProvider.state.status === 'ready' ? studio.modelProvider.state.provider : null} />}
          {failure && <div className="message message-error my-1" role="alert"><strong>{failure.title}.</strong> {failure.detail}</div>}
        </div> : null}
      </div>
    </div>}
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
    <span><strong className="font-display">{practiceLabel(objective.id) ?? objective.topic}</strong><SyllabusText text={objective.objectiveText} className="text-sm leading-[1.6] text-ink-muted" /></span>
  </label>;
}

function GeneratingStatus({ provider }: { provider: 'mock' | 'meta' | null }) {
  return <div className="generating my-1 text-sm" role="status">
    <span className="spinner" aria-hidden="true" />
    <span>{provider === 'meta' ? 'Preparing the checked draft; Muse then rewrites the stories.' : 'Preparing the draft.'} Your current work is kept.</span>
  </div>;
}
