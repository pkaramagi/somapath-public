import { useState } from 'react';
import { explainAnswer, displayQuestionAnswer, workbookOriginLabel, WORKBOOK_LIMITS, type ModelProvider, type Activity, type Question, type ValidationIssue } from '@somapath/shared';
import { Icon } from '../../components/Icon.tsx';
import { QuestionView } from './QuestionView.tsx';
import { WorkbookLoadingSkeleton } from './WorkbookLoadingSkeleton.tsx';
import { MathText } from '../../components/MathText.tsx';
import { QuestionCopy } from './QuestionCopy.tsx';
import { copySelectedMath } from '../../lib/copy-maths.ts';
import { businessCaseStory, businessCaseMarks, businessCaseScoringText } from '@somapath/shared';

interface Props {
  activity: Activity; index: number; provider: ModelProvider; edited: boolean; showAnswers: boolean; issues: ValidationIssue[];
  onEdit: (activity: Activity) => void; onRegenerate: () => void; regenerating: boolean; busy: boolean;
}
function changeExpectedAnswer(question: Question, answer: string): Question {
  switch (question.kind) {
    case 'base-conversion': case 'base-place-value': case 'base-arithmetic': case 'base-abacus':
    case 'signed-integer': case 'integer-expression':
    case 'math-task':
      return { ...question, expectedAnswer: answer };
    case 'open': case 'arithmetic': case 'counting': return question;
  }
}
export function ActivityEditor({ activity, index, provider, edited, showAnswers, issues, onEdit, onRegenerate, regenerating, busy }: Props) {
  const [editing, setEditing] = useState(false);
  if (regenerating) return <article id={activity.id} className="activity-card"><WorkbookLoadingSkeleton singleActivity /></article>;
  return <article id={activity.id} className={`activity-card ${edited ? 'activity-edited' : ''}`} onCopy={copySelectedMath}>
    <header className="activity-heading"><span className="activity-number">{String(index + 1).padStart(2, '0')}</span>
      <div><span className="provenance-label">{edited ? 'Edited by you' : workbookOriginLabel(provider)}</span><h3>{activity.title}</h3></div>
      <button className="button quiet" onClick={() => setEditing(!editing)} disabled={busy}><Icon name="edit" />{editing ? 'Finish editing' : 'Edit'}</button></header>
    {editing ? <div className="edit-fields">
      <label>Activity title<input value={activity.title} maxLength={120} onChange={(event) => onEdit({ ...activity, title: event.target.value })} /></label>
      <label>Instructions<textarea value={activity.instructions} maxLength={400} onChange={(event) => onEdit({ ...activity, instructions: event.target.value })} /></label>
    </div> : <p className="activity-instructions">{activity.instructions}</p>}
    <p className="provenance-label">{activity.format === 'assessment' ? 'Assessment-style task · original draft' : 'Classroom practice'}</p>
    {activity.caseStudy && <div className="case-study"><h4>The situation</h4><p>{businessCaseStory(activity.caseStudy)}</p></div>}
    {activity.questions.map((question, questionIndex) => <div className="practice-question" key={question.id}>
      <span className="question-number">{activity.caseStudy ? `(${String.fromCharCode(97 + questionIndex)})` : `${questionIndex + 1}.`}</span><div className="question-content">
        {editing ? <label>Question context<textarea value={question.prompt} maxLength={WORKBOOK_LIMITS.maxPromptLength} onChange={(event) => onEdit({ ...activity,
          questions: activity.questions.map((current) => current.id === question.id ? { ...current, prompt: event.target.value } : current),
        })} /></label> : <p>{question.prompt}</p>}
        <QuestionView question={question} showAnswer={showAnswers && !editing} />
        {question.kind === 'math-task' && question.task.skill === 'business-case' && <p className="field-help">{businessCaseMarks(question.task)} proposed marks</p>}
        {editing && 'expectedAnswer' in question && typeof question.expectedAnswer === 'string' && <div className="answer-editor"><label htmlFor={`${question.id}-answer`}>Expected answer</label><input id={`${question.id}-answer`} aria-describedby={`${question.id}-answer-help`} value={question.expectedAnswer} maxLength={question.kind === 'math-task' ? 300 : question.kind === 'signed-integer' || question.kind === 'integer-expression' ? 18 : 12} onChange={(event) => onEdit({ ...activity,
          questions: activity.questions.map((current) => current.id === question.id ? changeExpectedAnswer(current, event.target.value) : current),
        })} /><small id={`${question.id}-answer-help`}>Changing an answer runs the maths checks again.</small></div>}
        {showAnswers && !editing ? <div className="answer-explanation"><strong>{question.kind === 'open' ? 'Assessment guidance' : <>Answer: <MathText text={displayQuestionAnswer(question)} /></>}</strong><p><MathText text={explainAnswer(question)} /></p></div> : !editing && question.kind !== 'open' && <div className="writing-lines" aria-label="Space to show your working" />}
        {showAnswers && !editing && question.kind === 'math-task' && question.task.skill === 'business-case' && <div className="answer-explanation"><MathText text={businessCaseScoringText(question.task)} /></div>}
        {!editing && <QuestionCopy question={question} showWorking={showAnswers} {...(activity.caseStudy ? { contextText: businessCaseStory(activity.caseStudy) } : {})} />}
        {issues.filter((issue) => issue.questionId === question.id).map((issue, issueIndex) => <p className={`inline-issue ${issue.severity}`} role={issue.severity === 'error' ? 'alert' : 'status'} key={issueIndex}>{issue.severity === 'error' ? 'Needs fixing: ' : 'Check this: '}{issue.message}</p>)}
      </div></div>)}
    <footer className="activity-footer"><span>{issues.some((issue) => issue.severity === 'error') ? 'Resolve the checks above' : '✓ Maths checks passed · review the wording too'}</span>
      <button className="button quiet" disabled={busy || regenerating} onClick={onRegenerate}><Icon name="refresh" />{regenerating ? 'Generating this activity…' : 'Regenerate this activity'}</button></footer>
  </article>;
}
