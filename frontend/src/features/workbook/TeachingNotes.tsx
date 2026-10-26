import { calculateIntegerAnswer, explainAnswer, type Workbook } from '@somapath/shared';
import { MathText } from '../../components/MathText.tsx';
import { QuestionView } from './QuestionView.tsx';
import { IntegerNumberLine } from './IntegerNumberLine.tsx';

/**
 * The topic explanation, in the order the NCDC textbook specification gives for a chapter:
 * key words, a starting point, the idea, the steps, a worked example, mistakes to avoid and a summary.
 * It prints as page 1 of the student workbook. The teacher note stays on screen and in the answer key.
 */
export function TeachingNotes({ workbook }: { workbook: Workbook }) {
  const guide = workbook.guide;
  if (!guide) return null;
  const example = guide.example;
  const integer = example.kind === 'signed-integer' || example.kind === 'integer-expression' ? calculateIntegerAnswer(example) : null;
  return <details className="teaching-notes">
    <summary><span>Learn the idea: key words, steps and a worked example</span><small>Prints as page 1 of the student workbook</small></summary>
    <div className="teaching-body">
      {guide.teacherNote && <aside className="teacher-note" aria-label="For the teacher">
        <strong>For the teacher</strong>
        <p>{guide.teacherNote.opening}</p>
        <small>Source: {guide.teacherNote.source}</small>
      </aside>}
      {guide.keyWords && <section><h3>Key words</h3>
        <dl className="key-words">{guide.keyWords.map((word) => <div key={word.term}><dt>{word.term}</dt><dd>{word.meaning}</dd></div>)}</dl>
      </section>}
      {guide.startingPoint && <section><h3>What you already know</h3><p>{guide.startingPoint}</p></section>}
      <section><h3>The idea</h3><p>{guide.context}</p><p><MathText text={guide.explanation} /></p></section>
      {guide.steps && <section><h3>Steps</h3><ol className="steps">{guide.steps.map((step) => <li key={step}><MathText text={step} /></li>)}</ol></section>}
      <section><h3>Worked example</h3>
        {integer?.ok && <IntegerNumberLine value={Number(integer.answer)} />}
        <QuestionView question={example} printed showAnswer />
        <div className="working"><MathText text={explainAnswer(example)} /></div>
      </section>
      {guide.mistakes && guide.mistakes.length > 0 && <section><h3>Watch out</h3><ul>{guide.mistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}</ul></section>}
      {guide.summary && <section className="summary"><h3>Summary</h3><ul>{guide.summary.map((point) => <li key={point}><MathText text={point} /></li>)}</ul></section>}
    </div>
  </details>;
}
