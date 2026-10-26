import { explainAnswer, type Workbook } from '@somapath/shared';
import { QuestionView } from './QuestionView.tsx';
import { MathText } from '../../components/MathText.tsx';
import { QuestionCopy } from './QuestionCopy.tsx';
import { copySelectedMath } from '../../lib/copy-maths.ts';

export function TopicLearningGuide({ workbook, onPractise }: { workbook: Workbook; onPractise: () => void }) {
  const guide = workbook.guide;
  if (!guide) return null;
  return <article className="learning-sheet" onCopy={copySelectedMath}>
    <div className="sheet-heading"><span className="lesson-number">01</span><span>Start with the skill</span><span className="draft-tag">Prepared learning guide</span></div>
    <h2>{guide.title}</h2><p className="lead">{guide.context}</p>
    <div className="integer-explanation"><h3>Understand the idea</h3><p>{guide.explanation}</p></div>
    <div className="worked-example"><span className="provenance-label">Work through an example</span>
      <QuestionView question={guide.example} showAnswer />
      <div className="working">{guide.example.kind !== 'open' && <span className="working-check" aria-hidden="true">✓</span>}<MathText text={explainAnswer(guide.example)} /></div>
      <QuestionCopy question={guide.example} showWorking />
    </div>
    {guide.example.kind === 'open' && <p className="notice warning">An adult checks drawings and data displays using the guidance. Automatic checks cannot assess the learner’s finished drawing.</p>}
    <div className="sheet-bottom"><span>Use the same skill in a new situation.</span><button className="button primary" onClick={onPractise}>Try the practice activities</button></div>
  </article>;
}
