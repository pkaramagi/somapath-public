import { useEffect, useState } from 'react';

/**
 * What a teacher sees while Muse works on something slow, such as drawing and checking a picture: a pulsing
 * placeholder, the steps, the seconds so far and a Cancel button. Screen readers hear the status once; the
 * seconds counter is not announced. The pulse stops for reduced motion.
 */
export function MuseWorking({ title, steps, expected, onCancel }: {
  title: string; steps: readonly string[]; expected: string; onCancel?: () => void;
}) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  // Side by side only when the panel itself is wide enough; in a narrow settings column it stacks.
  return <div className="@container"><div className="grid gap-3 rounded-control border border-muse-border bg-muse-tint p-3 @md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
    <div className="grid aspect-[3/2] max-h-28 w-full place-items-center @md:max-h-none rounded-control border-2 border-dashed border-muse-border bg-surface animate-pulse motion-reduce:animate-none" aria-hidden="true">
      <span className="spinner" />
    </div>
    <div className="grid content-start gap-2">
      <p role="status" aria-live="polite" className="m-0 font-bold text-muse">{title}</p>
      <ol className="m-0 grid gap-1 pl-5 text-sm">{steps.map((step) => <li key={step}>{step}</li>)}</ol>
      <p className="m-0 text-sm text-ink-muted"><span aria-hidden="true">{seconds} s · </span>{expected}</p>
      {onCancel && <button type="button" className="button quiet justify-self-start" onClick={onCancel}>Cancel</button>}
    </div>
  </div></div>;
}
