import { dataTable, describeQuestion, questionMathText, mathTaskDiagram, openTaskDiagram, type OpenVisual, type Question } from '@somapath/shared';
import { TeachingDiagram } from './TeachingDiagram.tsx';
import { MathText } from '../../components/MathText.tsx';

function Abacus({ question }: { question: Extract<Question, { kind: 'base-abacus' }> }) {
  return <div className="relative mb-6 mt-2 inline-flex items-end gap-3 border-b-[3px] border-ink p-3" role="img" aria-label={describeQuestion(question)}>
    {question.columns.map((count, index) => <div className="relative grid h-[120px] w-7 justify-items-center" key={index}>
      <span className="absolute inset-y-0 w-0.5 bg-ink" />
      <div className="absolute bottom-0 flex flex-col-reverse gap-0.5">{Array.from({ length: count }, (_, bead) => <span className="h-2.5 w-[22px] rounded-md border border-action-press bg-action" key={bead} />)}</div>
      <span className="absolute -bottom-6 text-sm">{question.base ** (question.columns.length - index - 1)}s</span>
    </div>)}
    <span className="absolute -right-[72px] bottom-0 text-sm text-ink-muted">Base {question.base}</span>
  </div>;
}

function DataTable({ visual }: { visual: Extract<OpenVisual, { kind: 'data-chart' }> }) {
  const table = dataTable(visual);
  return <table className="data-table">
    {visual.title && <caption>{capitalise(visual.title)}</caption>}
    <thead><tr><th scope="col">{table.category}</th><th scope="col">{table.countLabel}</th></tr></thead>
    <tbody>{table.rows.map((row) => <tr key={row.label}><th scope="row">{row.label}</th><td>{row.count}</td></tr>)}</tbody>
  </table>;
}
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/**
 * The checked data behind a question: the printed maths line (guided practice only) and any diagram.
 * Extended parts and short items carry their numbers in the wording, so `printed` is false for them.
 */
export function QuestionView({ question, printed, showAnswer = false }: { question: Question; printed: boolean; showAnswer?: boolean }) {
  if (question.kind === 'open') return question.visual ? <>
    {question.visual.kind === 'data-chart' && <DataTable visual={question.visual} />}
    <TeachingDiagram diagram={openTaskDiagram(question.visual, showAnswer)} />
  </> : null;
  if (question.kind === 'base-abacus') return <Abacus question={question} />;
  const diagram = question.kind === 'math-task' ? mathTaskDiagram(question.task, showAnswer) : null;
  const showLine = printed && !(question.kind === 'math-task' && question.task.skill === 'business-case');
  return <>
    {showLine && <div className="my-2 overflow-x-auto text-md"><MathText text={questionMathText(question)} /></div>}
    {diagram && <TeachingDiagram diagram={diagram} />}
  </>;
}
