import { useState } from 'react';
import { copyQuestionContent, type Question } from '@somapath/shared';

export function QuestionCopy({ question, showWorking, contextText }: { question: Question; showWorking: boolean; contextText?: string }) {
  const [feedback, setFeedback] = useState<{ question: Question; includeWorking: boolean; notice: string; manual: string } | null>(null);
  const visibleFeedback = feedback?.question === question && (!feedback.includeWorking || showWorking) ? feedback : null;
  const notice = visibleFeedback?.notice ?? '';
  const manual = visibleFeedback?.manual ?? '';
  const copy = async (format: 'plain' | 'latex', includeWorking: boolean) => {
    const content = copyQuestionContent(question, { format, includeWorking, ...(contextText ? { context: contextText } : {}) });
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable.');
      await navigator.clipboard.writeText(content);
      setFeedback({ question, includeWorking, manual: '', notice: `${includeWorking ? 'Question and full working' : 'Question'} copied as ${format === 'plain' ? 'plain text' : 'LaTeX'}.` });
    } catch { setFeedback({ question, includeWorking, manual: content, notice: 'Select the text below and copy it.' }); }
  };
  return <div className="copy-controls"><details><summary>Copy</summary><div className="copy-options">
    <button className="button quiet" onClick={() => void copy('plain', false)}>Copy question</button>
    <button className="button quiet" onClick={() => void copy('latex', false)}>Copy question as LaTeX</button>
    {showWorking && <><button className="button quiet" onClick={() => void copy('plain', true)}>Copy with full working</button>
      <button className="button quiet" onClick={() => void copy('latex', true)}>Copy with full working as LaTeX</button></>}
  </div><p className="field-help">Plain text keeps fractions, signs, bases and units. Use LaTeX in a document that supports LaTeX. Copy includes text only; use the PDF to keep diagrams.</p></details>
    <span role="status">{notice}</span>
    {manual && <label>Text to copy<textarea readOnly value={manual} onFocus={(event) => event.currentTarget.select()} /></label>}
  </div>;
}
