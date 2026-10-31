import { useState } from 'react';
import { useNotify } from '../../lib/notifications.ts';
import { copyQuestionContent, type Question, type Section } from '@somapath/shared';

type CopyOptions = { format: 'plain' | 'latex'; includeWorking: boolean };
const MENU_ITEM = 'block min-h-11 w-full cursor-pointer rounded-control border-0 bg-transparent px-2 text-left hover:bg-action-tint';

/** One small menu per question. Copies the checked source text, never the rendered glyphs. */
export function QuestionCopy({ question, showWorking, section, label, context, name, textOnly = false }: {
  question: Question; showWorking: boolean; section?: Section; label?: string; context?: string;
  /** English: plain text only. LaTeX is for mathematics. */
  textOnly?: boolean;
  /** Which question this menu copies, for screen readers, e.g. "Section B: Short-response items, question 2". */
  name?: string;
}) {
  const notify = useNotify();
  const [feedback, setFeedback] = useState<{ question: Question; includeWorking: boolean; notice: string; manual: string } | null>(null);
  const visible = feedback?.question === question && (!feedback.includeWorking || showWorking) ? feedback : null;
  const copy = async ({ format, includeWorking }: CopyOptions) => {
    const content = copyQuestionContent(question, { format, includeWorking, ...(section ? { section } : {}), ...(label ? { label } : {}), ...(context ? { context } : {}) });
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable.');
      await navigator.clipboard.writeText(content);
      setFeedback(null);
      notify(`${includeWorking ? 'Question and full working' : 'Question'} copied as ${format === 'plain' ? 'plain text' : 'LaTeX'}.`);
    } catch { setFeedback({ question, includeWorking, manual: content, notice: 'Copying is blocked here. Select the text below and copy it.' }); }
  };
  return <div className="mt-2 flex flex-wrap items-center gap-2 print:hidden">
    <details className="relative open:max-md:basis-full">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-md px-3 text-sm font-semibold text-ink-muted after:ml-1 after:content-['▾'] hover:bg-action-tint hover:text-action [&::-webkit-details-marker]:hidden">Copy{name && <span className="sr-only"> {name}</span>}</summary>
      <div className="absolute right-0 z-4 mt-1 min-w-[240px] rounded-control max-md:static max-md:w-full max-md:min-w-0 border border-line bg-surface p-2 shadow-menu">
        <button className={MENU_ITEM} onClick={() => void copy({ format: 'plain', includeWorking: false })}>Question as text</button>
        {!textOnly && <button className={MENU_ITEM} onClick={() => void copy({ format: 'latex', includeWorking: false })}>Question as LaTeX</button>}
        {showWorking && <><button className={MENU_ITEM} onClick={() => void copy({ format: 'plain', includeWorking: true })}>{textOnly ? 'With the answer guide, as text' : 'With full working, as text'}</button>
          {!textOnly && <button className={MENU_ITEM} onClick={() => void copy({ format: 'latex', includeWorking: true })}>With full working, as LaTeX</button>}</>}
        {!textOnly && <p className="field-help mb-0 px-2 pt-1">Diagrams are not copied. Use the PDF for diagrams.</p>}
      </div>
    </details>
    <span role="status" className="text-sm font-semibold text-error">{visible?.notice ?? ''}</span>
    {visible?.manual && <label className="field-label w-full">Text to copy<textarea readOnly value={visible.manual} onFocus={(event) => event.currentTarget.select()} /></label>}
  </div>;
}
