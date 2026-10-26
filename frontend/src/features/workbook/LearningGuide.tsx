import { explainAnswer, type Workbook } from '@somapath/shared';
import { QuestionView } from './QuestionView.tsx';
import { IntegerLearningGuide } from './IntegerLearningGuide.tsx';
import { TopicLearningGuide } from './TopicLearningGuide.tsx';
import { MathText } from '../../components/MathText.tsx';
import { QuestionCopy } from './QuestionCopy.tsx';
import { copySelectedMath } from '../../lib/copy-maths.ts';

function MangoGroup({ count, label }: { count: number; label: string }) {
  return <div className="mango-group"><div className="mango-dots" aria-label={`${count} mangoes`}>
    {Array.from({ length: count }, (_, index) => <span className="mango" key={index} />)}
  </div><span>{label}</span></div>;
}

export function LearningGuide({ workbook, onPractise }: { workbook: Workbook; onPractise: () => void }) {
  const guide = workbook.guide;
  if (!guide) return null;
  if (guide.example.kind === 'math-task' || guide.example.kind === 'open') return <TopicLearningGuide workbook={workbook} onPractise={onPractise} />;
  if (guide.example.kind === 'signed-integer' || guide.example.kind === 'integer-expression') return <IntegerLearningGuide workbook={workbook} onPractise={onPractise} />;
  return <article className="learning-sheet" onCopy={copySelectedMath}>
    <div className="sheet-heading"><span className="lesson-number">01</span><span>A familiar place to start</span><span className="draft-tag">{workbook.provider === 'mock' ? 'Demo draft' : 'Prepared learning guide'}</span></div>
    <h2>{guide.title}</h2>
    <p className="lead">{guide.context}</p>
    <div className="market-illustration" aria-label="Two groups of five mangoes and three single mangoes make thirteen mangoes">
      <div className="market-canopy"><span /><span /><span /><span /><span /><span /><span /></div>
      <div className="mango-equation"><MangoGroup count={5} label="one group of 5" /><MangoGroup count={5} label="one group of 5" />
        <span className="fruit-plus">+</span><MangoGroup count={3} label="3 single mangoes" />
        <span className="fruit-total"><strong>13</strong><span>mangoes altogether</span></span>
      </div>
      <div className="market-caption"><span>Count the bundles and single mangoes.</span><span>Same count. A different way to write it.</span></div>
    </div>
    <div className="concept-columns"><div><span className="concept-label">In base five</span><div className="large-number">23<sub>5</sub></div><p>The 2 means two groups of five.<br />The 3 means three single mangoes.<br />The small 5 tells us the base.</p></div>
      <div className="concept-rule"><strong>2 × 5 + 3 × 1 = 13</strong><p>Two groups of five make 10. Add the three single mangoes: 10 + 3 = 13. So 23 in base five means 13 in base ten.</p></div></div>
    <details className="explanation-details"><summary>Why does the base matter?</summary><p>{guide.explanation}</p></details>
    <div className="worked-example"><span className="provenance-label">Let’s work through an example</span><p>{guide.example.prompt}</p>
      <QuestionView question={guide.example} /><div className="working"><IconCheck /> <MathText text={explainAnswer(guide.example)} /></div><QuestionCopy question={guide.example} showWorking /></div>
    <div className="sheet-bottom"><span>Now try counting on your own.</span><button className="button primary" onClick={onPractise}>Try the practice activities <span aria-hidden="true">›</span></button></div>
  </article>;
}
function IconCheck() { return <span className="working-check" aria-hidden="true">✓</span>; }
