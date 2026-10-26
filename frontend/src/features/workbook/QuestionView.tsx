import { describeQuestion, questionMathText, mathTaskDiagram, openTaskDiagram, type Question } from '@somapath/shared';
import { TeachingDiagram } from './TeachingDiagram.tsx';
import { MathText } from '../../components/MathText.tsx';

export function QuestionView({ question, showAnswer = false }: { question: Question; showAnswer?: boolean }) {
  if (question.kind === 'math-task') {
    if (question.task.skill === 'business-case') return null;
    const diagram = mathTaskDiagram(question.task, showAnswer);
    return <><div className="question-equation question-equation-small"><MathText text={describeQuestion(question)} /></div>{diagram && <TeachingDiagram diagram={diagram} />}</>;
  }
  if (question.kind === 'open') return question.visual ? <TeachingDiagram diagram={openTaskDiagram(question.visual, showAnswer)} /> : null;
  if (question.kind === 'base-abacus') return <div className="abacus" role="img" aria-label={describeQuestion(question)}>
    {question.columns.map((count, index) => <div className="abacus-column" key={index}>
      <span className="abacus-rod" />
      <div className="bead-stack">{Array.from({ length: count }, (_, bead) => <span className="bead" key={bead} />)}</div>
      <span className="abacus-label">{question.base ** (question.columns.length - index - 1)}s</span>
    </div>)}
    <span className="abacus-base">Base {question.base}</span>
  </div>;
  if (question.kind === 'base-conversion') return <div className="question-equation" data-math-plain={describeQuestion(question)}><span>{question.digits}<sub>{question.fromBase}</sub></span><span className="equation-equals">=</span><span className="answer-blank">?</span><sub>{question.toBase}</sub></div>;
  if (question.kind === 'base-place-value') return <div className="question-equation" data-math-plain={describeQuestion(question)}>
    <span>{[...question.digits].map((digit, index) => <span key={index} className={index === question.digits.length - question.position - 1 ? 'marked-digit' : ''}>{digit}</span>)}<sub>{question.base}</sub></span>
    <span className="equation-hint">Value of the underlined digit in base ten</span>
  </div>;
  return <div className="question-equation question-equation-small"><MathText text={questionMathText(question)} /></div>;
}
