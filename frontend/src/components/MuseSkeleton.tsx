import type { ReactNode } from 'react';

const LINE = 'h-3 rounded-pill bg-muse-border animate-pulse motion-reduce:animate-none';

/**
 * The shape of a section while Muse writes it: a story box, then numbered parts with writing lines. Screen readers
 * hear the label once; the grey bars are hidden from them. The pulse stops for reduced motion.
 */
export function MuseSkeleton({ label, parts = 3, children }: { label: string; parts?: number; children?: ReactNode }) {
  return <div className="grid gap-3 rounded-control border border-muse-border bg-muse-tint/40 p-3">
    <p role="status" className="m-0 flex items-center gap-2 text-sm font-bold text-muse"><span className="spinner border-muse-border border-t-muse" aria-hidden="true" />{label}</p>
    <div className="grid gap-2" aria-hidden="true">
      <div className="grid gap-2 rounded-control border border-line-soft bg-surface p-3">
        <div className={`${LINE} w-11/12`} /><div className={`${LINE} w-full`} /><div className={`${LINE} w-4/5`} /><div className={`${LINE} w-2/3`} />
      </div>
      {Array.from({ length: parts }, (_, index) => <div key={index} className="flex items-start gap-3 py-1">
        <span className="font-bold text-ink-muted">({String.fromCharCode(97 + index)})</span>
        <div className="grid flex-1 gap-2 pt-1"><div className={`${LINE} ${index % 2 ? 'w-3/4' : 'w-5/6'}`} /><div className={`${LINE} w-1/2`} /></div>
      </div>)}
    </div>
    {children}
  </div>;
}
