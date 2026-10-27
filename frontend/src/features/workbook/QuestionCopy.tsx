import { useState } from 'react';
import { copyQuestionContent, type Question, type Section } from '@somapath/shared';

type CopyOptions = { format: 'plain' | 'latex'; includeWorking: boolean };

/** One small menu per question. Copies the checked source text, never the rendered glyphs. */
export function QuestionCopy({ question, showWorking, section, label, context, name, textOnly = false }: {
  question: Question; showWorking: boolean; section?: Section; label?: string; context?: string;
  /** English: plain text only. LaTeX is for mathematics. */
  textOnly?: boolean;
  /** Which question this menu copies, for screen readers, e.g. "Section B: Short-response items, question 2". */
  name?: string;
}) {
  const [feedback, setFeedback] = useState<{ question: Question; includeWorking: boolean; notice: string; manual: string } | null>(null);
  const visible = feedback?.question === question && (!feedback.includeWorking || showWorking) ? feedback : null;
  const copy = async ({ format, includeWorking }: CopyOptions) => {
    const content = copyQuestionContent(question, { format, includeWorking, ...(section ? { section } : {}), ...(label ? { label } : {}), ...(context ? { context } : {}) });
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable.');
      await navigator.clipboard.writeText(content);
      setFeedback({ question, includeWorking, manual: '', notice: `${includeWorking ? 'Question and full working' : 'Question'} copied as ${format === 'plain' ? 'plain text' : 'LaTeX'}.` });
    } catch { setFeedback({ question, includeWorking, manual: content, notice: 'Copying is blocked here. Select the text below and copy it.' }); }
  };
  return <div className="copy-controls">
    <details className="menu"><summary>Copy{name && <span className="visually-hidden"> {name}</span>}</summary><div className="menu-items">
      <button onClick={() => void copy({ format: 'plain', includeWorking: false })}>Question as text</button>
      {!textOnly && <button onClick={() => void copy({ format: 'latex', includeWorking: false })}>Question as LaTeX</button>}
      {showWorking && <><button onClick={() => void copy({ format: 'plain', includeWorking: true })}>{textOnly ? 'With the answer guide, as text' : 'With full working, as text'}</button>
        {!textOnly && <button onClick={() => void copy({ format: 'latex', includeWorking: true })}>With full working, as LaTeX</button>}</>}
      {!textOnly && <p className="field-help">Diagrams are not copied. Use the PDF for diagrams.</p>}
    </div></details>
    <span role="status" className="copy-status">{visible?.notice ?? ''}</span>
    {visible?.manual && <label className="field-label">Text to copy<textarea readOnly value={visible.manual} onFocus={(event) => event.currentTarget.select()} /></label>}
  </div>;
}
