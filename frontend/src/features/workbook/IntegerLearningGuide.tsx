import { calculateIntegerAnswer, explainAnswer, formatSignedInteger, type Workbook } from '@somapath/shared';
import { IntegerNumberLine } from './IntegerNumberLine.tsx';
import { QuestionView } from './QuestionView.tsx';
import { MathText } from '../../components/MathText.tsx';
import { QuestionCopy } from './QuestionCopy.tsx';
import { copySelectedMath } from '../../lib/copy-maths.ts';

export function IntegerLearningGuide({ workbook, onPractise }: { workbook: Workbook; onPractise: () => void }) {
  const guide = workbook.guide;
  if (!guide || (guide.example.kind !== 'signed-integer' && guide.example.kind !== 'integer-expression')) return null;
  const result = calculateIntegerAnswer(guide.example);
  if (!result.ok) return <p className="notice error" role="alert">Check the worked example: {result.error}</p>;
  const value = Number(result.answer);
  return <article className="learning-sheet" onCopy={copySelectedMath}>
    <div className="sheet-heading"><span className="lesson-number">01</span><span>A familiar place to start</span><span className="draft-tag">{workbook.provider === 'mock' ? 'Demo draft' : 'Prepared learning guide'}</span></div>
    <h2>{guide.title}</h2><p className="lead">{guide.context}</p>
    <section className="integer-visual" aria-label="Understand the signed number">
      <h3>Start at zero. Which way do we go?</h3>
      <IntegerNumberLine value={value} />
      <p className="number-line-reading">Our worked example reaches <strong>{formatSignedInteger(value)}</strong>.</p>
      {guide.example.kind === 'integer-expression' && guide.example.answerUnit === 'thousands-of-shillings' && <p className="field-help">The numbers on this line are in thousands of shillings.</p>}
    </section>
    <div className="integer-explanation"><h3>What do these numbers mean?</h3><p>{guide.explanation}</p></div>
    <div className="worked-example"><span className="provenance-label">Let’s work through an example</span><p>{guide.example.prompt}</p>
      <QuestionView question={guide.example} /><div className="working"><span className="working-check" aria-hidden="true">✓</span><MathText text={explainAnswer(guide.example)} /></div>
      <QuestionCopy question={guide.example} showWorking />
    </div>
    <div className="sheet-bottom"><span>Now try a new story on your own.</span><button className="button primary" onClick={onPractise}>Try the practice activities <span aria-hidden="true">›</span></button></div>
  </article>;
}
