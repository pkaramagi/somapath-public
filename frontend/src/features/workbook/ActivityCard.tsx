import { SpeakingCards, SpeakingEditor } from './SpeakingCards.tsx';
import { WorkbookPictureControls } from './WorkbookPictureControls.tsx';
import { speakingGuide, storyPictureSourceText, type StoryPicture } from '@somapath/shared';
import { useEffect, useRef, useState } from 'react';
import {
  isOpenMuseModel, activityMarks, activityTables, displayQuestionAnswer, questionTable, explainAnswer, questionCriteria, questionLabel, questionMarks, scoreText, scoringNotes, sectionHeading, showsPrintedTask,
  CONTENT_LIMITS, WORKBOOK_LIMITS,
  type Activity, type ModelProvider, type Question, type ValidationIssue, type Workbook, type ScoringCriterion,
} from '@somapath/shared';
import { Icon } from '../../components/Icon.tsx';
import { Badge } from '../../components/Badge.tsx';
import { MuseSkeleton } from '../../components/MuseSkeleton.tsx';
import { MathText } from '../../components/MathText.tsx';
import { DataTableView } from '../../components/DataTableView.tsx';
import { QuestionView } from './QuestionView.tsx';
import { QuestionCopy } from './QuestionCopy.tsx';
import { ANSWER_BLOCK, ANSWER_LINE, READ_ALOUD, WORKING } from './styles.ts';
import { copySelectedMath } from '../../lib/copy-maths.ts';
import { EnglishAudioControls } from '../english-audio/index.ts';

interface Props {
  workbook: Workbook; activity: Activity; original: Activity | undefined; provider: ModelProvider; edited: boolean;
  showAnswers: boolean; issues: ValidationIssue[]; busy: boolean;
  /** True while Muse's rewrite of an AI draft is still on its way; the card then shows the prepared wording as pending. */
  museWriting?: boolean;
  regenerating: { active: boolean; error: string | null }; canUndo: boolean;
  /** Whether the teacher has marked this section as checked; undefined hides the control. */
  checked?: boolean; onCheck?: (checked: boolean) => void;
  onMoveQuestion?: (questionId: string, direction: -1 | 1) => void;
  onSave: (activity: Activity) => void; onRevert: () => void; onRegenerate: (adjust?: 'easier' | 'harder') => void; onUndo: () => void; onDismissError: () => void;
}

const MARKS = 'whitespace-nowrap rounded-pill border border-line-soft bg-surface-subtle px-2 py-0.5 text-sm font-bold text-ink-muted';
const SITUATION = 'mb-3 rounded-control border border-official-border bg-paper-warm px-4 py-3';
const EDITOR_FIELDSET = 'mb-3 rounded-control border border-line-soft bg-surface p-3 [&_legend]:px-1 [&_legend]:font-bold [&_legend]:text-official';

function withAnswer(question: Question, answer: string): Question {
  return question.kind === 'open' ? question : { ...question, expectedAnswer: answer };
}

/** Editing the first guided story or the speaking cards clears any picture, because its scene description may no longer match. */
function withClearedPictureOnStoryEdit(before: Activity, after: Activity): Activity {
  if (!after.picture || storyPictureSourceText(before) === storyPictureSourceText(after)) return after;
  const { picture: _cleared, ...rest } = after;
  return rest;
}

function Issues({ issues }: { issues: ValidationIssue[] }) {
  return <>{issues.map((issue, index) => <p key={index} className={`message message-${issue.severity === 'error' ? 'error' : 'warn'}`} role={issue.severity === 'error' ? 'alert' : undefined}>
    <strong>{issue.severity === 'error' ? 'Needs fixing:' : 'Check this:'}</strong> {issue.message}
  </p>)}</>;
}

export function Answer({ question, activity, criteria: proposed }: { question: Question; activity: Activity; criteria?: ScoringCriterion[] }) {
  const criteria = proposed ?? questionCriteria(question, activity.section);
  return <div className={ANSWER_BLOCK}>
    <p className={ANSWER_LINE}><strong>{question.kind === 'open' ? 'Assessment guidance' : 'Answer:'}</strong> {question.kind !== 'open' && <MathText text={displayQuestionAnswer(question)} />}</p>
    <div className={WORKING}><MathText text={explainAnswer(question)} /></div>
    {activity.section === 'short' && question.kind === 'math-task' && question.mistakes?.map((mistake) =>
      <p key={mistake.code} className="text-sm text-ink-muted"><strong>Common mistake: <MathText text={mistake.wrongAnswer} />.</strong> <MathText text={mistake.note} /> <span>({mistake.origin === 'muse' ? 'Muse explanation' : 'Prepared explanation'})</span></p>)}
    {criteria.length > 0 && <table className="scoring">
      <caption>Proposed scoring (not an official scheme)</caption>
      <thead><tr><th scope="col">Score</th><th scope="col">Award for</th></tr></thead>
      <tbody>{criteria.map((criterion, index) => <tr key={index}><td>{criterion.marks}</td><td><MathText text={criterion.evidence} /></td></tr>)}
        {scoringNotes(question, activity.section).map((note) => <tr key={note}><td>Note</td><td><MathText text={note} /></td></tr>)}</tbody>
    </table>}
  </div>;
}

/** Tax bands or frequency data printed from the question's checked task data. */
function QuestionData({ question }: { question: Question }) {
  const table = questionTable(question);
  return table ? <DataTableView table={table} /> : null;
}

/** Shown on a passage the AI did not reword because its version broke a rule. */
function PreparedLabel() {
  return <span className="my-1 mb-2 flex flex-wrap items-center gap-2 [&_small]:m-0"><Badge kind="draft">Prepared wording</Badge><small>The AI version failed a studio check, so the checked prepared version was kept.</small></span>;
}

function InlineQuestionEditor({ question, section, label, sectionName, onSave, onCancel }: {
  question: Question; section: Activity['section']; label: string; sectionName: string;
  onSave: (next: Question) => void; onCancel: () => void;
}) {
  const [draft, setDraft] = useState(question);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  return <form className="my-2 mb-3 grid gap-2 rounded-control border-[1.5px] border-action bg-surface-subtle p-3" aria-label={`Edit question ${label.replace(/\.$/, '')} in ${sectionName}`} onSubmit={(event) => { event.preventDefault(); onSave(draft); }}>
    <label className="field-label">Question {label.replace(/\.$/, '')} wording
      <textarea ref={inputRef} rows={section === 'guided' ? 4 : 2} value={draft.prompt} maxLength={WORKBOOK_LIMITS.maxPromptLength} onChange={(event) => setDraft({ ...draft, prompt: event.target.value })} />
    </label>
    {draft.kind !== 'open' && <label className="field-label">Expected answer
      <input value={draft.expectedAnswer} maxLength={300} onChange={(event) => setDraft(withAnswer(draft, event.target.value))} />
      <small>The studio checks this answer against its own calculation.</small>
    </label>}
    <div className="button-row">
      <button type="submit" className="button primary">Save question</button>
      <button type="button" className="button quiet" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

function QuestionDisplay({ activity, question, index, showAnswers, issues, prepared, sectionName, english, disabled, onMoveQuestion, onSaveQuestion }: {
  activity: Activity; question: Question; index: number; showAnswers: boolean; issues: ValidationIssue[];
  prepared: boolean; sectionName: string; english: boolean; disabled: boolean; onMoveQuestion: ((questionId: string, direction: -1 | 1) => void) | undefined; onSaveQuestion: (next: Question) => void;
}) {
  const [editingQuestion, setEditingQuestion] = useState(false);
  const editTriggerRef = useRef<HTMLButtonElement>(null);
  const marks = questionMarks(question, activity.section);
  const label = questionLabel(activity.section, index);
  const cleanLabel = label.replace(/\.$/, '');
  const closeInline = () => {
    setEditingQuestion(false);
    queueMicrotask(() => editTriggerRef.current?.focus());
  };
  return <li className="scroll-mt-4 border-t border-line-soft py-3 first:border-t-0" id={question.id}>
    <div className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-start gap-2">
      <span className="inline-grid h-7 min-w-7 place-items-center rounded-md bg-official-bg px-1.5 text-sm font-bold text-official">{label}</span>
      <div className="[&_.math-text-line]:leading-[2] [&_p]:m-0"><p><MathText text={question.prompt} /></p>{prepared && <PreparedLabel />}
        {activity.section !== 'extended' && <QuestionData question={question} />}</div>
      {marks > 0 ? <span className={MARKS}>{scoreText(marks)}</span> : <span />}
    </div>
    <div className="pl-11 max-xs:mt-2 max-xs:pl-0">
      {editingQuestion ? <InlineQuestionEditor question={question} section={activity.section} label={label} sectionName={sectionName}
        onSave={(next) => { onSaveQuestion(next); closeInline(); }} onCancel={closeInline} /> : <>
        {question.kind === 'open' && question.script && <div className={READ_ALOUD}><p className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><strong>Read aloud twice</strong> <span className="text-sm text-ink-muted">For the teacher. Not printed in the student workbook.</span></p><p>{question.script}</p>{english && <EnglishAudioControls texts={[question.script]} label={`${sectionName}, listening script ${cleanLabel}`} />}</div>}
        <QuestionView question={question} printed={showsPrintedTask(activity.section) && activity.section === 'guided'} showAnswer={showAnswers} />
        {showAnswers ? <Answer question={question} activity={activity} /> : question.kind !== 'open' && <div className="my-2 h-14 bg-[repeating-linear-gradient(to_bottom,transparent_0_27px,var(--color-line-soft)_27px_28px)]" aria-hidden="true" />}
        <Issues issues={issues.filter((issue) => issue.questionId === question.id)} />
        {/* Quiet, right-aligned tools: the question is what the teacher reads first. */}
        <div className="flex flex-wrap items-center justify-end gap-x-1 print:hidden">
          {onMoveQuestion && (activity.section === 'guided' || activity.section === 'short') && <span className="inline-flex gap-1 print:hidden">
            <button type="button" className="button quiet" disabled={disabled || index === 0} aria-label={'Move question ' + (index + 1) + ' in ' + sectionName + ' earlier'} onClick={() => onMoveQuestion(question.id, -1)}>&uarr;</button>
            <button type="button" className="button quiet" disabled={disabled || index === activity.questions.length - 1} aria-label={'Move question ' + (index + 1) + ' in ' + sectionName + ' later'} onClick={() => onMoveQuestion(question.id, 1)}>&darr;</button>
          </span>}
          <QuestionCopy question={question} showWorking={showAnswers} section={activity.section} textOnly={english} label={label} name={`${sectionName}, question ${cleanLabel}`} {...(activity.situation ? { context: activity.situation } : {})} />
          {/* One question at a time, without opening the whole section. */}
          <button ref={editTriggerRef} type="button" className="button quiet mt-2 text-sm text-ink-muted hover:text-action" disabled={disabled} onClick={() => setEditingQuestion(true)}>
            <Icon name="edit" size={16} />Edit question<span className="sr-only"> {cleanLabel} in {sectionName}</span>
          </button>
        </div>
      </>}
    </div>
  </li>;
}

function Editor({ activity, heading, onSave, onCancel }: { activity: Activity; heading: string; onSave: (activity: Activity) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(activity);
  const setQuestion = (id: string, change: (question: Question) => Question) => setDraft({ ...draft, questions: draft.questions.map((question) => question.id === id ? change(question) : question) });
  const titled = activity.section === 'extended' || activity.section === 'integration';
  const form = useRef<HTMLFormElement>(null);
  // Opening the editor moves focus to its first field.
  useEffect(() => { form.current?.querySelector<HTMLElement>('input, textarea')?.focus(); }, []);
  return <form ref={form} className="grid gap-2 rounded-control border border-line-soft bg-surface-subtle p-3" aria-label={`Edit ${heading}`} onSubmit={(event) => { event.preventDefault(); onSave(draft); }}>
    {titled && <label className="field-label">Title<input value={draft.title} maxLength={WORKBOOK_LIMITS.maxTitleLength} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>}
    <label className="field-label">Instructions<textarea value={draft.instructions} maxLength={WORKBOOK_LIMITS.maxInstructionLength} onChange={(event) => setDraft({ ...draft, instructions: event.target.value })} /></label>
    {draft.script && <label className="field-label">Script to read aloud
      <textarea rows={8} value={draft.script.text} maxLength={3500} onChange={(event) => draft.script && setDraft({ ...draft, script: { ...draft.script, text: event.target.value } })} />
      <small>The questions quote this script. If you change it, check that every answer and quoted piece of evidence still matches.</small>
    </label>}
    {draft.passage && <label className="field-label">Passage
      <textarea rows={10} value={draft.passage.text} maxLength={4500} onChange={(event) => draft.passage && setDraft({ ...draft, passage: { ...draft.passage, text: event.target.value } })} />
      <small>The questions quote this passage. If you change it, check that every answer and quoted piece of evidence still matches.</small>
    </label>}
    {draft.situation !== undefined && <label className="field-label">{activity.section === 'integration' ? 'Scenario' : 'Situation'}
      <textarea rows={5} value={draft.situation} maxLength={WORKBOOK_LIMITS.maxSituationLength} onChange={(event) => setDraft({ ...draft, situation: event.target.value })} />
      {activity.facts?.length ? <small>Keep these numbers; the answers depend on them: {activity.facts.join(', ')}.</small> : null}
    </label>}
    {draft.integration && <>
      <label className="field-label">Support<textarea value={draft.integration.support} maxLength={CONTENT_LIMITS.support} onChange={(event) => draft.integration && setDraft({ ...draft, integration: { ...draft.integration, support: event.target.value } })} /></label>
      <label className="field-label">Resources<textarea value={draft.integration.resources} maxLength={CONTENT_LIMITS.support} onChange={(event) => draft.integration && setDraft({ ...draft, integration: { ...draft.integration, resources: event.target.value } })} /></label>
    </>}
    {draft.speaking && <SpeakingEditor item={draft.speaking} onChange={(speaking) => setDraft({ ...draft, speaking, questions: draft.questions.map((q) => q.kind === 'open' ? { ...q, assessmentGuide: speakingGuide(speaking), criteria: speaking.rubric.map((c) => ({ marks: c.marks, evidence: `${c.category}: ${c.evidence}` })) } : q) })} />}
    {!draft.speaking && draft.questions.map((question, index) => <fieldset key={question.id} className={EDITOR_FIELDSET}>
      <legend>{activity.section === 'integration' ? 'Task' : `Question ${questionLabel(activity.section, index)}`}</legend>
      <label className="field-label">Wording<textarea rows={activity.section === 'guided' ? 4 : 2} value={question.prompt} maxLength={WORKBOOK_LIMITS.maxPromptLength} onChange={(event) => setQuestion(question.id, (current) => ({ ...current, prompt: event.target.value }))} /></label>
      {question.kind !== 'open' && <label className="field-label">Expected answer
        <input value={question.expectedAnswer} maxLength={300} onChange={(event) => setQuestion(question.id, (current) => withAnswer(current, event.target.value))} />
        <small>The studio checks this answer against its own calculation.</small>
      </label>}
    </fieldset>)}
    <div className="button-row">
      <button type="submit" className="button primary">Save changes</button>
      <button type="button" className="button quiet" onClick={onCancel}>Cancel</button>
    </div>
  </form>;
}

export function ActivityCard({ workbook, activity, original, provider, edited, showAnswers, issues, busy, museWriting = false, regenerating, canUndo, checked, onCheck, onMoveQuestion, onSave, onRevert, onRegenerate, onUndo, onDismissError }: Props) {
  // While Muse writes, every passage is prepared wording by design, so the "failed a check" label waits for Muse's result.
  const prepared = new Set(museWriting ? [] : workbook.preparedPassages ?? []);
  // Muse rewrites every English item, and the maths stories and extended items; short maths items are fixed exam wording.
  const pending = museWriting && (workbook.objectiveId.startsWith('UG-LS-ENG-') || activity.section !== 'short');
  const [editing, setEditing] = useState(false);
  const [comparing, setComparing] = useState(false);
  // While Muse writes, the card shows a skeleton; the teacher can still open the prepared wording.
  const [peek, setPeek] = useState(false);
  const marks = activityMarks(activity);
  const errorCount = issues.filter((issue) => issue.severity === 'error').length;
  const titled = activity.section === 'extended' || activity.section === 'integration';
  const heading = sectionHeading(workbook.activities, activity.id);
  const name = titled && activity.section === 'extended' ? `${heading}, ${activity.title}` : heading;
  // Where focus goes after the next render: back to the Edit button that opened the editor, or to the
  // section heading when the control that was used disappears (Undo, Restore) or the content is replaced.
  const focusNext = useRef<'edit' | 'heading' | null>(null);
  const editTop = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const wasRegenerating = useRef(false);
  const working = regenerating.active && !regenerating.error;
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    // The New version button is disabled while working, so focus waits on the heading; it stays there when the new version arrives.
    if (wasRegenerating.current !== working) {
      focusNext.current = 'heading';
      const message = !working && !regenerating.error ? `The new version of ${name} is ready.` : '';
      queueMicrotask(() => setAnnouncement(message));
    }
    wasRegenerating.current = working;
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    (target === 'edit' ? editTop.current : headingRef.current)?.focus();
  });
  const openEditor = () => setEditing(true);
  const closeEditor = () => { focusNext.current = 'edit'; setEditing(false); };
  const english = workbook.objectiveId.startsWith('UG-LS-ENG-');
  const saveActivity = (next: Activity) => onSave(withClearedPictureOnStoryEdit(activity, next));
  const setPicture = (picture: StoryPicture | undefined) => {
    if (picture) onSave({ ...activity, picture });
    else {
      const { picture: _removed, ...rest } = activity;
      onSave(rest);
    }
  };
  return <article className={`activity-card mb-5 scroll-mt-24 rounded-card border-[1.5px] border-t-4 p-5 shadow-panel max-md:p-4 print:border-0 print:p-0 ${edited ? 'border-edited bg-edited-tint' : 'border-line-soft border-t-action bg-surface'}`} id={activity.id} aria-labelledby={`${activity.id}-heading`} onCopy={copySelectedMath}>
    <header className="mb-3 flex flex-wrap justify-between gap-2 border-b-[1.5px] border-line-soft pb-3">
      <div>
        <h2 id={`${activity.id}-heading`} ref={headingRef} tabIndex={-1} className="m-0 text-md text-ink">{heading}</h2>
        {titled && <p className="mb-0 mt-1 font-bold text-official">{activity.title}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {edited ? <Badge kind="edited">Edited</Badge>
          : pending ? <Badge kind="muse"><span className="spinner border-muse-border border-t-muse" aria-hidden="true" />Muse writing…</Badge>
            : workbook.museItems?.includes(activity.id) ? <Badge kind="muse">Written by Muse</Badge>
              : <Badge kind={provider === 'mock' ? 'demo' : 'muse'}>{provider === 'mock' ? 'Demo draft' : 'AI draft'}</Badge>}
        {provider === 'meta' && activity.model && <span className="text-sm text-ink-muted">{activity.model === 'prepared' ? 'Prepared questions' : isOpenMuseModel(activity.model) ? 'open Muse model on Baseten' : 'Muse on Meta'}</span>}
        {activity.notesModel && <span className="text-sm text-ink-muted">Mistake notes: {isOpenMuseModel(activity.notesModel) ? 'open Muse model on Baseten' : 'Muse on Meta'}</span>}
        {errorCount > 0 && <Badge kind="error">{errorCount} to fix</Badge>}
        {marks > 0 && activity.section !== 'guided' && <span className={MARKS}>{scoreText(marks)}</span>}
        {/* One Edit for the whole section, at the top; each question also has its own quiet Edit question. */}
        {!editing && <button ref={editTop} className="button secondary print:hidden" disabled={busy || regenerating.active} onClick={openEditor}><Icon name="edit" />Edit<span className="sr-only"> {name}</span></button>}
      </div>
    </header>

    {regenerating.active && !regenerating.error ? <MuseSkeleton label="Preparing a new version of this section. The current one stays until it is ready." parts={Math.min(4, Math.max(1, activity.questions.length))} />
      : editing ? <Editor activity={activity} heading={name} onCancel={closeEditor} onSave={(next) => { saveActivity(next); closeEditor(); }} />
        : pending && !peek ? <MuseSkeleton label={activity.section === 'extended' ? 'Muse is writing this situation and its parts…' : 'Muse is writing this section…'} parts={Math.min(4, Math.max(1, activity.questions.length))}>
          <button type="button" className="button quiet justify-self-start" onClick={() => setPeek(true)}>Read the prepared wording while you wait</button>
        </MuseSkeleton>
        : <>
          <p className="rounded-md bg-surface-subtle px-3 py-2 italic text-ink-muted"><MathText text={activity.instructions} /></p>
          {storyPictureSourceText(activity) !== null && <WorkbookPictureControls workbook={workbook} activity={activity} disabled={busy || regenerating.active || museWriting || errorCount > 0} onChange={setPicture} />}
          {activity.speaking && <SpeakingCards item={activity.speaking} showAnswers={showAnswers} />}
          {activity.section === 'integration' && activity.integration ? <div className={`${SITUATION} [&_p]:mb-2 [&_p:last-child]:mb-0`}>
            <p><strong>Scenario:</strong> <MathText text={activity.situation ?? ''} /></p>
            <p><strong>Support:</strong> {activity.integration.support}</p>
            <p><strong>Resources:</strong> {activity.integration.resources}</p>
            <p><strong>Task:</strong> {activity.questions[0]?.prompt}</p>
          </div> : !activity.speaking && activity.situation && <div className={SITUATION}><MathText text={activity.situation} />{activityTables(activity).map((table, index) => <DataTableView key={index} table={table} />)}</div>}
          {activity.script && <section className={READ_ALOUD} aria-label={`Read aloud: ${activity.script.title}`}>
            <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1"><strong>Read aloud twice: {activity.script.title}</strong> <span className="text-sm text-ink-muted">For the teacher. Not printed in the student workbook.</span></p>
            {activity.script.text.split(/\n+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            {english && <EnglishAudioControls texts={[activity.script.text]} label={`listening passage: ${activity.script.title}`} />}
          </section>}
          {activity.passage && <section className="my-3 rounded-control border border-line-soft bg-surface-subtle px-3 py-2 leading-[1.6] [&_p]:mb-2 [&_p:last-child]:mb-0" aria-label={`Passage: ${activity.passage.title}`}><h3 className="mb-2 text-center text-base">{activity.passage.title}</h3>{activity.passage.text.split(/\n+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</section>}
          {activity.situation && prepared.has(activity.id) && <PreparedLabel />}
          {!edited && workbook.museItems?.includes(activity.id) && <p className="field-help rounded-control bg-muse-tint px-3 py-2">{english
            ? 'Muse wrote these items; SomaPath checked their structure. Check the answer keys before marking.'
            : 'Muse wrote this story and its numbers. SomaPath calculated every answer.'}</p>}
          {activity.section === 'extended' && !activity.speaking && <p className="mb-1"><strong>Task</strong></p>}
          {activity.section === 'integration' ? <>
            {showAnswers && activity.questions[0] && <div className={ANSWER_BLOCK}><p className={ANSWER_LINE}><strong>Expected solution outline</strong></p><div className={WORKING}><MathText text={explainAnswer(activity.questions[0])} /></div></div>}
            {showAnswers && activity.integration && <table className="scoring [&_ul]:pl-4">
              <caption>Proposed rubric, 10 scores (criteria shape from the NCDC S1 teacher guide)</caption>
              <thead><tr><th scope="col">Criterion</th><th scope="col">Indicators</th></tr></thead>
              <tbody>{activity.integration.rubric.map((criterion) => <tr key={criterion.code}><td><strong>{criterion.code}</strong> /{criterion.marks}<br />{criterion.title}</td><td><ul>{criterion.indicators.map((indicator) => <li key={indicator}>{indicator}</li>)}</ul></td></tr>)}</tbody>
            </table>}
            <Issues issues={issues.filter((issue) => issue.questionId !== null)} />
          </> : <ol className="m-0 list-none p-0">{!activity.speaking && activity.questions.map((question, index) => <QuestionDisplay english={english} key={question.id} activity={activity} question={question} index={index} showAnswers={showAnswers} issues={issues} prepared={prepared.has(question.id)} sectionName={heading} disabled={busy || regenerating.active || museWriting} onMoveQuestion={onMoveQuestion} onSaveQuestion={(nextQuestion) => saveActivity({ ...activity, questions: activity.questions.map((candidate) => candidate.id === question.id ? nextQuestion : candidate) })} />)}</ol>}
          <Issues issues={issues.filter((issue) => issue.questionId === null)} />
        </>}

    {regenerating.error && <div className="message message-error" role="alert"><p>{regenerating.error}</p><button className="button quiet" onClick={() => { focusNext.current = 'heading'; onDismissError(); }}>Dismiss</button></div>}
    <p className="sr-only" role="status">{announcement}</p>
    {comparing && original && <details open className="mt-3 rounded-control bg-paper p-3"><summary className="flex min-h-11 cursor-pointer items-center font-semibold">Original draft of this section</summary>
      {original.situation && <p>{original.situation}</p>}
      <ol>{original.questions.map((question) => <li key={question.id}>{question.prompt}{question.kind !== 'open' && <> (answer: {question.expectedAnswer})</>}</li>)}</ol>
    </details>}

    {!editing && <footer className="mt-3 flex flex-wrap gap-2 border-t border-line-soft pt-3 print:hidden">
      {/* The teacher's own check of this part; any change to the part clears it again. */}
      {onCheck && <button type="button" className={`button ${checked ? 'primary' : 'secondary'}`} aria-pressed={checked} disabled={busy || working || museWriting} onClick={() => onCheck(!checked)}>
        <Icon name="check" />{checked ? 'Checked' : 'This part is right'}<span className="sr-only"> {name}</span></button>}
      <button className="button secondary" disabled={busy || working || museWriting} onClick={() => onRegenerate()}><Icon name="refresh" />New version<span className="sr-only"> of {name}</span></button>
      {activity.section === 'extended' && workbook.countryCode === 'UG' && workbook.objectiveId.includes('-MATH-') && <>
        <button className="button secondary min-h-11" disabled={busy || working || museWriting} onClick={() => onRegenerate('easier')}>Easier<span className="sr-only"> version of {heading}</span></button>
        <button className="button secondary min-h-11" disabled={busy || working || museWriting} onClick={() => onRegenerate('harder')}>Harder<span className="sr-only"> version of {heading}</span></button>
      </>}
      {canUndo && <button className="button quiet" onClick={() => { focusNext.current = 'heading'; onUndo(); }}>Undo last change<span className="sr-only"> of {name}</span></button>}
      {edited && original && <button className="button quiet" aria-expanded={comparing} onClick={() => setComparing(!comparing)}>{comparing ? 'Hide original' : 'Show original'}<span className="sr-only"> of {name}</span></button>}
      {edited && original && <button className="button quiet" onClick={() => { focusNext.current = 'heading'; onRevert(); }}>Restore original<span className="sr-only"> of {name}</span></button>}
    </footer>}
  </article>;
}
