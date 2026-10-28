import { useEffect, useMemo, useRef } from 'react';
import { mathTextParts, type MathPart } from '@somapath/shared';
import 'katex/dist/katex.min.css';

function MathExpression({ part }: { part: Extract<MathPart, { kind: 'math' }> }) {
  const element = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let active = true;
    void import('katex').then(({ default: katex }) => {
      if (!active || !element.current) return;
      try {
        katex.render(`\\displaystyle ${part.latex}`, element.current, { output: 'htmlAndMathml', displayMode: false, trust: false, throwOnError: true, strict: 'error', maxExpand: 100, maxSize: 10 });
      } catch { element.current.textContent = part.plain; }
    }).catch(() => { if (active && element.current) element.current.textContent = part.plain; });
    return () => { active = false; };
  }, [part.latex, part.plain]);
  return <span ref={element} className="math-expression mx-[0.15em]" data-math-plain={part.plain}>{part.plain}</span>;
}

/** Each source line remains in order. No HTML or model-supplied TeX is interpreted. */
export function MathText({ text }: { text: string }) {
  const lines = useMemo(() => text.split('\n').map(mathTextParts), [text]);
  return <span className={`math-text${lines.length > 1 ? ' math-text-multiline block' : ''}`}>{lines.map((parts, line) => <span className="math-text-line block" key={line}>
    {parts.map((part, index) => part.kind === 'math' ? <MathExpression key={index} part={part} /> : <span key={index}>{part.plain}</span>)}
  </span>)}</span>;
}
