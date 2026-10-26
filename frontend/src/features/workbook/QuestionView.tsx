import { dataTable, describeQuestion, questionMathText, mathTaskDiagram, openTaskDiagram, type OpenVisual, type Question } from '@somapath/shared';
import { TeachingDiagram } from './TeachingDiagram.tsx';
import { MathText } from '../../components/MathText.tsx';

function Abacus({ question }: { question: Extract<Question, { kind: 'base-abacus' }> }) {
  return <div className="abacus" role="img" aria-label={describeQuestion(question)}>
    {question.columns.map((count, index) => <div className="abacus-column" key={index}>
      <span className="abacus-rod" />
      <div className="bead-stack">{Array.from({ length: count }, (_, bead) => <span className="bead" key={bead} />)}</div>
      <span className="abacus-label">{question.base ** (question.columns.length - index - 1)}s</span>
    </div>)}
    <span className="abacus-base">Base {question.base}</span>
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
    {showLine && <div className="question-equation"><MathText text={questionMathText(question)} /></div>}
    {diagram && <TeachingDiagram diagram={diagram} />}
  </>;
}
