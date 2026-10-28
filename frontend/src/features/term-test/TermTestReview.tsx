import { activityTables, checkWorkbook, questionLabel, questionTable, scoreText, termTestQuestionCriteria, type TermTest } from '@somapath/shared';
import { DataTableView } from '../../components/DataTableView.tsx';
import { MathText } from '../../components/MathText.tsx';
import { QuestionView } from '../workbook/QuestionView.tsx';
import { Answer } from '../workbook/ActivityCard.tsx';

export function TermTestReview({ test, showAnswers }: { test: TermTest; showAnswers: boolean }) {
  return <div className="grid min-w-0 gap-5">{test.items.map((item, index) => {
    const activity = item.workbook.activities[0];
    if (!activity) return null;
    const scores = test.blueprint.items[index]?.scores ?? 0;
    const warnings = checkWorkbook(item.workbook, item.outcomeId);
    return <article key={index} className="panel min-w-0 break-words" aria-labelledby={`test-item-${index}`}>
      <h2 id={`test-item-${index}`}>Item {index + 1}: {activity.title}</h2><p className="badge badge-draft">Prepared item · {scoreText(scores)} (proposed)</p>
      <p>{activity.instructions}</p>
      {activity.situation && <div className="my-3 rounded-control border border-line bg-paper-warm p-4"><MathText text={activity.situation} /></div>}
      {activityTables(activity).map((table, row) => <DataTableView key={row} table={table} />)}
      {warnings.map((issue, row) => <p key={row} className="message message-warn">{issue.message}</p>)}
      {activity.questions.map((question, part) => <div key={question.id} className="mt-5 min-w-0">
        <p><strong>{questionLabel(activity.section, part)}</strong> <MathText text={question.prompt} /></p>
        {activity.section === 'short' && questionTable(question) && <DataTableView table={questionTable(question)!} />}
        <QuestionView question={question} printed={false} showAnswer={showAnswers} />
        {showAnswers && <Answer question={question} activity={activity} criteria={termTestQuestionCriteria(activity, scores, question)} />}
      </div>)}
    </article>;
  })}</div>;
}
