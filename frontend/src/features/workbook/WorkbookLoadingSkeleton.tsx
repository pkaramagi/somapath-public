import { useEffect, useState } from 'react';

export function WorkbookLoadingSkeleton({ activityCount = 1, singleActivity = false }: { activityCount?: number; singleActivity?: boolean }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <section className="loading-workbook" aria-busy="true" aria-label={singleActivity ? 'Loading replacement activity' : 'Loading workbook content'}>
    <p role="status" aria-live="polite">{singleActivity ? 'Preparing a new activity…' : 'Preparing your learning guide and practice…'} {elapsed > 0 && <span>{elapsed} seconds elapsed.</span>}</p>
    <p className="field-help">Writing short scenarios around checked maths. Your current draft is kept until this is ready.</p>
    <div aria-hidden="true">
      {!singleActivity && <div className="skeleton-sheet"><div className="skeleton-bar skeleton-title" /><div className="skeleton-bar" /><div className="skeleton-bar skeleton-short" /><div className="skeleton-visual" /><div className="skeleton-bar" /><div className="skeleton-bar" /></div>}
      {Array.from({ length: Math.min(4, activityCount) }, (_, index) => <div className="skeleton-sheet" key={index}><div className="skeleton-bar skeleton-title" /><div className="skeleton-bar" /><div className="skeleton-bar skeleton-short" /><div className="skeleton-writing" /><div className="skeleton-bar" /><div className="skeleton-writing" /></div>)}
    </div>
  </section>;
}
