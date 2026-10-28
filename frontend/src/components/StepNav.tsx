import { IconCheck } from '@tabler/icons-react';

export type Step = 'choose' | 'review' | 'export';
const STEPS: { id: Step; label: string; more?: string }[] = [
  { id: 'choose', label: 'Choose' },
  { id: 'review', label: 'Review', more: ' and edit' },
  { id: 'export', label: 'Export' },
];

/**
 * Progress through the three steps, drawn as a stepper: done steps carry a tick, the current one is
 * filled. A step is reachable once its inputs exist. An unavailable step stays focusable
 * (aria-disabled) and its reason is shown below the steps and linked with aria-describedby.
 */
export function StepNav({ current, available, onSelect }: {
  current: Step; available: Readonly<Record<Step, string | null>>; onSelect: (step: Step) => void;
}) {
  const blocked = STEPS.filter((step) => available[step.id] !== null);
  const reasons = [...new Set(blocked.map((step) => available[step.id]))];
  const currentIndex = STEPS.findIndex((step) => step.id === current);
  return <nav className="mx-auto max-w-content px-4 pt-5 xl:px-6 print:hidden" aria-label="Workbook steps">
    <ol className="m-0 flex list-none items-center gap-2 p-0">
      {STEPS.map((step, index) => {
        const reason = available[step.id];
        const isCurrent = current === step.id;
        const done = index < currentIndex;
        return <li key={step.id} className="flex flex-1 items-center gap-2 last:flex-none">
          <button className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-pill border-0 px-2 md:px-3 font-display font-bold transition-colors ${isCurrent ? 'bg-ink text-on-action' : done ? 'bg-action-tint text-action' : 'bg-transparent text-ink-muted'} ${reason !== null ? 'cursor-not-allowed opacity-60' : isCurrent ? '' : 'hover:bg-surface hover:text-ink'}`}
            aria-current={isCurrent ? 'step' : undefined}
            aria-disabled={reason !== null ? true : undefined} aria-describedby={reason !== null ? 'step-nav-reason' : undefined}
            onClick={() => { if (reason === null) onSelect(step.id); }}>
            <span className={`inline-grid h-7 w-7 place-items-center rounded-full text-sm ${isCurrent ? 'bg-sun text-ink' : done ? 'bg-action text-on-action' : 'border-[1.5px] border-line'}`} aria-hidden="true">{done ? <IconCheck size={16} stroke={3} /> : index + 1}</span>
            <span className={isCurrent ? '' : 'max-md:sr-only'}>{step.label}</span>{step.more && <span className="hidden md:inline">{step.more}</span>}
          </button>
          {index < STEPS.length - 1 && <span className={`h-0.5 flex-1 rounded-full ${done ? 'bg-action' : 'bg-line-soft'}`} aria-hidden="true" />}
        </li>;
      })}
    </ol>
    {blocked.length > 0 && <p id="step-nav-reason" className="sr-only">{blocked.map((step) => step.label).join(' and ')} {blocked.length === 1 ? 'is' : 'are'} not available yet. {reasons.join(' ')}</p>}
  </nav>;
}
