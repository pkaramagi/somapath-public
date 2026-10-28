import { useEffect, useRef, useState } from 'react';
import {
  activityMarks, activityTables, displayQuestionAnswer, questionTable, explainAnswer, questionCriteria, questionLabel, questionMarks, scoreText, scoringNotes, sectionHeading, showsPrintedTask,
  CONTENT_LIMITS, WORKBOOK_LIMITS,
  type Activity, type ModelProvider, type Question, type ValidationIssue, type Workbook,
} from '@somapath/shared';
import { Icon } from '../../components/Icon.tsx';
import { Badge } from '../../components/Badge.tsx';
import { MathText } from '../../components/MathText.tsx';
import { DataTableView } from '../../components/DataTableView.tsx';
import { QuestionView } from './QuestionView.tsx';
import { QuestionCopy } from './QuestionCopy.tsx';
import { copySelectedMath } from '../../lib/copy-maths.ts';

interface Props {
  workbook: Workbook; activity: Activity; original: Activity | undefined; provider: ModelProvider; edited: boolean;
  showAnswers: boolean; issues: ValidationIssue[]; busy: boolean;
  /** True while Muse's rewrite of an AI draft is still on its way; the card then shows the prepared wording as pending. */
  museWriting?: boolean;
  regenerating: { active: boolean; error: string | null }; canUndo: boolean;
  onSave: (activity: Activity) => void; onRevert: () => void; onRegenerate: () => void; onUndo: () => void; onDismissError: () => void;
}

function withAnswer(question: Question, answer: string): Question {
  return question.kind === 'open' ? question : { ...question, expectedAnswer: answer };
}

function Issues({ issues }: { issues: ValidationIssue[] }) {
  return <>{issues.map((issue, index) => <p key={index} className={`message message-${issue.severity === 'error' ? 'error' : 'warn'}`} role={issue.severity === 'error' ? 'alert' : undefined}>
    <strong>{issue.severity === 'error' ? 'Needs fixing:' : 'Check this:'}</strong> {issue.message}
  </p>)}</>;
}

function Answer({ question, activity }: { question: Question; activity: Activity }) {
  const criteria = questionCriteria(question, activity.section);
  return <div className="answer-block">
    <p className="answer-line"><strong>{question.kind === 'open' ? 'Assessment guidance' : 'Answer:'}</strong> {question.kind !== 'open' && <MathText text={displayQuestionAnswer(question)} />}</p>
    <div className="working"><MathText text={explainAnswer(question)} /></div>
    {criteria.length > 0 && <table className="scoring">
      <caption>Proposed scoring (not an official scheme)</caption>
      <thead><tr><th scope="col">Score</th><th scope="col">Award for</th></tr></thead>
      <tbody>{criteria.map((criterion, index) => <tr key={index}><td>{criterion.marks}</td><td>{criterion.evidence}</td></tr>)}
        {scoringNotes(question, activity.section).map((note) => <tr key={note}><td>Note</td><td>{note}</td></tr>)}</tbody>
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
  return <span className="prepared-label"><Badge kind="draft">Prepared wording</Badge><small>The AI version failed a studio check, so the checked prepared version was kept.</small></span>;
}

function InlineQuestionEditor({ question, section, label, sectionName, onSave, onCancel }: {
  question: Question; section: Activity['section']; label: string; sectionName: string;
  onSave: (next: Question) => void; onCancel: () => void;
}) {
  const [draft, setDraft] = useState(question);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  return <form className="inline-question-editor" aria-label={`Edit question ${label.replace(/\.$/, '')} in ${sectionName}`} onSubmit={(event) => { event.preventDefault(); onSave(draft); }}>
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

function QuestionDisplay({ activity, question, index, showAnswers, issues, prepared, sectionName, english, disabled, onSaveQuestion }: {
  activity: Activity; question: Question; index: number; showAnswers: boolean; issues: ValidationIssue[];
  prepared: boolean; sectionName: string; english: boolean; disabled: boolean; onSaveQuestion: (next: Question) => void;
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
  return <li className="question" id={question.id}>
    <div className="question-head">
      <span className="question-label">{label}</span>
      <div className="question-prompt">{activity.section === 'short' ? <MathText text={question.prompt} /> : <p>{question.prompt}</p>}{prepared && <PreparedLabel />}
        {activity.section !== 'extended' && <QuestionData question={question} />}</div>
      <div className="question-head-meta">
        {marks > 0 && <span className="marks">{scoreText(marks)}</span>}
        {!editingQuestion && <button ref={editTriggerRef} type="button" className="button quiet question-inline-edit-btn" disabled={disabled} onClick={() => setEditingQuestion(true)}>
          Edit question<span className="visually-hidden"> {cleanLabel} in {sectionName}</span>
        </button>}
      </div>
    </div>
    <div className="question-body">
      {editingQuestion ? <InlineQuestionEditor question={question} section={activity.section} label={label} sectionName={sectionName}
        onSave={(next) => { onSaveQuestion(next); closeInline(); }} onCancel={closeInline} /> : <>
        {question.kind === 'open' && question.script && <div className="read-aloud"><p className="read-aloud-label"><strong>Read aloud twice</strong> <span>For the teacher. Not printed in the student workbook.</span></p><p>{question.script}</p></div>}
        <QuestionView question={question} printed={showsPrintedTask(activity.section) && activity.section === 'guided'} showAnswer={showAnswers} />
        {showAnswers ? <Answer question={question} activity={activity} /> : question.kind !== 'open' && <div className="writing-lines" aria-hidden="true" />}
        <Issues issues={issues.filter((issue) => issue.questionId === question.id)} />
        <QuestionCopy question={question} showWorking={showAnswers} section={activity.section} textOnly={english} label={label} name={`${sectionName}, question ${cleanLabel}`} {...(activity.situation ? { context: activity.situation } : {})} />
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
  return <form ref={form} className="editor" aria-label={`Edit ${heading}`} onSubmit={(event) => { event.preventDefault(); onSave(draft); }}>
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
    {draft.questions.map((question, index) => <fieldset key={question.id} className="question-editor">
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

export function ActivityCard({ workbook, activity, original, provider, edited, showAnswers, issues, busy, museWriting = false, regenerating, canUndo, onSave, onRevert, onRegenerate, onUndo, onDismissError }: Props) {
  // While Muse writes, every passage is prepared wording by design, so the "failed a check" label waits for Muse's result.
  const prepared = new Set(museWriting ? [] : workbook.preparedPassages ?? []);
  // Muse rewrites every English item, and the maths stories and extended items; short maths items are fixed exam wording.
  const pending = museWriting && (workbook.objectiveId.startsWith('UG-LS-ENG-') || activity.section !== 'short');
  const [editing, setEditing] = useState(false);
  const [comparing, setComparing] = useState(false);
  const marks = activityMarks(activity);
  const errorCount = issues.filter((issue) => issue.severity === 'error').length;
  const titled = activity.section === 'extended' || activity.section === 'integration';
  const heading = sectionHeading(workbook.activities, activity.id);
  const name = titled && activity.section === 'extended' ? `${heading}, ${activity.title}` : heading;
  // Where focus goes after the next render: back to the Edit button that opened the editor, or to the
  // section heading when the control that was used disappears (Undo, Restore) or the content is replaced.
  const focusNext = useRef<'edit-top' | 'edit-footer' | 'heading' | null>(null);
  const openedFrom = useRef<'edit-top' | 'edit-footer'>('edit-footer');
  const editTop = useRef<HTMLButtonElement>(null);
  const editFooter = useRef<HTMLButtonElement>(null);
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
    (target === 'edit-top' ? editTop.current : target === 'edit-footer' ? editFooter.current : headingRef.current)?.focus();
  });
  const openEditor = (from: 'edit-top' | 'edit-footer') => { openedFrom.current = from; setEditing(true); };
  const closeEditor = () => { focusNext.current = openedFrom.current; setEditing(false); };
  return <article className={`activity-card section-${activity.section}${edited ? ' is-edited' : ''}`} id={activity.id} aria-labelledby={`${activity.id}-heading`} onCopy={copySelectedMath}>
    <header className="activity-head">
      <div>
        <h2 id={`${activity.id}-heading`} ref={headingRef} tabIndex={-1}>{heading}</h2>
        {titled && <p className="activity-title">{activity.title}</p>}
      </div>
      <div className="activity-status">
        {edited ? <Badge kind="edited">Edited</Badge>
          : pending ? <Badge kind="draft"><span className="spinner" aria-hidden="true" />Muse writing…</Badge>
            : workbook.museItems?.includes(activity.id) ? <Badge kind="draft">Written by Muse</Badge>
              : <Badge kind={provider === 'mock' ? 'demo' : 'draft'}>{provider === 'mock' ? 'Demo draft' : 'AI draft'}</Badge>}
        {errorCount > 0 && <Badge kind="error">{errorCount} to fix</Badge>}
        {marks > 0 && activity.section !== 'guided' && <span className="marks">{scoreText(marks)}</span>}
        {/* A second Edit button at the top, so long sections do not need scrolling to the footer. */}
        {!editing && <button ref={editTop} className="button secondary activity-edit-top" disabled={busy || regenerating.active} onClick={() => openEditor('edit-top')}><Icon name="edit" />Edit<span className="visually-hidden"> {name}</span></button>}
      </div>
    </header>

    {regenerating.active && !regenerating.error ? <p className="generating" role="status"><span className="spinner" aria-hidden="true" />Preparing a new version of this section. The current one stays until it is ready.</p>
      : editing ? <Editor activity={activity} heading={name} onCancel={closeEditor} onSave={(next) => { onSave(next); closeEditor(); }} />
        : <>
          <p className="instructions">{activity.instructions}</p>
          {activity.section === 'integration' && activity.integration ? <div className="situation integration">
            <p><strong>Scenario:</strong> {activity.situation}</p>
            <p><strong>Support:</strong> {activity.integration.support}</p>
            <p><strong>Resources:</strong> {activity.integration.resources}</p>
            <p><strong>Task:</strong> {activity.questions[0]?.prompt}</p>
          </div> : activity.situation && <div className="situation"><MathText text={activity.situation} />{activityTables(activity).map((table, index) => <DataTableView key={index} table={table} />)}</div>}
          {activity.script && <section className="read-aloud" aria-label={`Read aloud: ${activity.script.title}`}>
            <p className="read-aloud-label"><strong>Read aloud twice: {activity.script.title}</strong> <span>For the teacher. Not printed in the student workbook.</span></p>
            {activity.script.text.split(/\n+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </section>}
          {activity.passage && <section className="passage" aria-label={`Passage: ${activity.passage.title}`}><h3>{activity.passage.title}</h3>{activity.passage.text.split(/\n+/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</section>}
          {activity.situation && prepared.has(activity.id) && <PreparedLabel />}
          {!edited && workbook.museItems?.includes(activity.id) && <p className="field-help">{workbook.objectiveId.startsWith('UG-LS-ENG-')
            ? 'Muse wrote these items. SomaPath checked their structure (for example, a punctuation answer keeps every word and a rewrite uses the required structure). It cannot prove an answer key is complete: check the keys before marking.'
            : 'Muse wrote this item: the story, the numbers and the parts. SomaPath calculated every answer and the decision, and checked that the numbers are in the story.'}</p>}
          {activity.section === 'extended' && <p className="task-label"><strong>Task</strong></p>}
          {activity.section === 'integration' ? <>
            {showAnswers && activity.questions[0] && <div className="answer-block"><p className="answer-line"><strong>Expected solution outline</strong></p><div className="working"><MathText text={explainAnswer(activity.questions[0])} /></div></div>}
            {showAnswers && activity.integration && <table className="scoring rubric">
              <caption>Proposed rubric, 10 scores (criteria shape from the NCDC S1 teacher guide)</caption>
              <thead><tr><th scope="col">Criterion</th><th scope="col">Indicators</th></tr></thead>
              <tbody>{activity.integration.rubric.map((criterion) => <tr key={criterion.code}><td><strong>{criterion.code}</strong> /{criterion.marks}<br />{criterion.title}</td><td><ul>{criterion.indicators.map((indicator) => <li key={indicator}>{indicator}</li>)}</ul></td></tr>)}</tbody>
            </table>}
            <Issues issues={issues.filter((issue) => issue.questionId !== null)} />
          </> : <ol className="questions">{activity.questions.map((question, index) => <QuestionDisplay english={workbook.objectiveId.startsWith('UG-LS-ENG-')} key={question.id} activity={activity} question={question} index={index} showAnswers={showAnswers} issues={issues} prepared={prepared.has(question.id)} sectionName={heading} disabled={busy || regenerating.active} onSaveQuestion={(nextQuestion) => onSave({ ...activity, questions: activity.questions.map((candidate) => candidate.id === question.id ? nextQuestion : candidate) })} />)}</ol>}
          <Issues issues={issues.filter((issue) => issue.questionId === null)} />
        </>}

    {regenerating.error && <div className="message message-error" role="alert"><p>{regenerating.error}</p><button className="button quiet" onClick={() => { focusNext.current = 'heading'; onDismissError(); }}>Dismiss</button></div>}
    <p className="visually-hidden" role="status">{announcement}</p>
    {comparing && original && <details open className="original"><summary>Original draft of this section</summary>
      {original.situation && <p>{original.situation}</p>}
      <ol>{original.questions.map((question) => <li key={question.id}>{question.prompt}{question.kind !== 'open' && <> (answer: {question.expectedAnswer})</>}</li>)}</ol>
    </details>}

    {!editing && <footer className="activity-actions">
      <button ref={editFooter} className="button secondary" disabled={busy || regenerating.active} onClick={() => openEditor('edit-footer')}><Icon name="edit" />Edit<span className="visually-hidden"> {name}</span></button>
      <button className="button secondary" disabled={busy || working || museWriting} onClick={onRegenerate}><Icon name="refresh" />New version<span className="visually-hidden"> of {name}</span></button>
      {canUndo && <button className="button quiet" onClick={() => { focusNext.current = 'heading'; onUndo(); }}>Undo new version<span className="visually-hidden"> of {name}</span></button>}
      {edited && original && <button className="button quiet" aria-expanded={comparing} onClick={() => setComparing(!comparing)}>{comparing ? 'Hide original' : 'Show original'}<span className="visually-hidden"> of {name}</span></button>}
      {edited && original && <button className="button quiet" onClick={() => { focusNext.current = 'heading'; onRevert(); }}>Restore original<span className="visually-hidden"> of {name}</span></button>}
    </footer>}
  </article>;
}
