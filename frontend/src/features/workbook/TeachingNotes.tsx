import { calculateIntegerAnswer, explainAnswer, type Workbook } from '@somapath/shared';
import { MathText } from '../../components/MathText.tsx';
import { QuestionView } from './QuestionView.tsx';
import { IntegerNumberLine } from './IntegerNumberLine.tsx';
import { WORKING } from './styles.ts';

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
  return <details className="mb-4 rounded-control border border-official-border bg-official-bg">
    <summary className="flex min-h-11 cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 font-bold text-official"><span>Learn the idea: key words, steps and a worked example</span><small>Prints as page 1 of the student workbook</small></summary>
    <div className="border-t border-official-border bg-surface px-4 pb-4 pt-3 [&_h3]:mb-2 [&_h3]:text-base [&_h3]:text-official [&_ol]:grid [&_ol]:gap-1 [&_ol]:pl-6 [&_section]:mb-4 [&_ul]:grid [&_ul]:gap-1 [&_ul]:pl-6">
      {guide.teacherNote && <aside className="mb-4 rounded-control border border-edited-border bg-edited-bg px-4 py-3 [&_p]:my-1" aria-label="For the teacher">
        <strong>For the teacher</strong>
        <p>{guide.teacherNote.opening}</p>
        <small>Source: {guide.teacherNote.source}</small>
      </aside>}
      {guide.keyWords && <section><h3>Key words</h3>
        <dl className="m-0 grid gap-2">{guide.keyWords.map((word) => <div key={word.term} className="grid gap-x-3 gap-y-1 sm:grid-cols-[180px_minmax(0,1fr)]"><dt className="font-bold">{word.term}</dt><dd className="m-0 text-ink-muted"><MathText text={word.meaning} /></dd></div>)}</dl>
      </section>}
      {guide.startingPoint && <section><h3>What you already know</h3><p><MathText text={guide.startingPoint} /></p></section>}
      <section><h3>The idea</h3><p><MathText text={guide.context} /></p><p><MathText text={guide.explanation} /></p></section>
      {guide.steps && <section><h3>Steps</h3><ol>{guide.steps.map((step) => <li key={step}><MathText text={step} /></li>)}</ol></section>}
      <section><h3>Worked example</h3>
        {integer?.ok && <IntegerNumberLine value={Number(integer.answer)} />}
        <QuestionView question={example} printed showAnswer />
        <div className={WORKING}><MathText text={explainAnswer(example)} /></div>
      </section>
      {guide.mistakes && guide.mistakes.length > 0 && <section><h3>Watch out</h3><ul>{guide.mistakes.map((mistake) => <li key={mistake}><MathText text={mistake} /></li>)}</ul></section>}
      {guide.summary && <section className="rounded-control bg-official-bg px-4 py-3"><h3>Summary</h3><ul>{guide.summary.map((point) => <li key={point}><MathText text={point} /></li>)}</ul></section>}
    </div>
  </details>;
}
