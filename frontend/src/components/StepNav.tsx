export type Step = 'choose' | 'review' | 'export';
const STEPS: { id: Step; label: string; more?: string }[] = [
  { id: 'choose', label: 'Choose' },
  { id: 'review', label: 'Review', more: ' and edit' },
  { id: 'export', label: 'Export' },
];

/**
 * Progress through the three steps. A step is reachable once its inputs exist. An unavailable step stays
 * focusable (aria-disabled) and its reason is shown below the steps and linked with aria-describedby,
 * so keyboard and screen-reader users hear why, not only mouse users with a tooltip.
 */
export function StepNav({ current, available, onSelect }: {
  current: Step; available: Readonly<Record<Step, string | null>>; onSelect: (step: Step) => void;
}) {
  const blocked = STEPS.filter((step) => available[step.id] !== null);
  const reasons = [...new Set(blocked.map((step) => available[step.id]))];
  return <nav className="border-b border-line-soft bg-surface shadow-[0_1px_2px_rgb(22_32_46_/_0.04)] print:hidden" aria-label="Workbook steps">
    <ol className="mx-auto flex max-w-content list-none gap-2 overflow-x-auto px-3">
      {STEPS.map((step, index) => {
        const reason = available[step.id];
        const isCurrent = current === step.id;
        return <li key={step.id}>
          <button className={`flex min-h-13 cursor-pointer items-center gap-2 whitespace-nowrap border-0 border-b-[3px] bg-transparent px-4 font-semibold transition-colors duration-150 ${isCurrent ? 'border-action font-bold text-action' : 'border-transparent text-ink-muted'} ${reason !== null ? 'cursor-not-allowed opacity-60' : 'hover:bg-surface-subtle hover:text-ink'}`}
            aria-current={isCurrent ? 'step' : undefined}
            aria-disabled={reason !== null ? true : undefined} aria-describedby={reason !== null ? 'step-nav-reason' : undefined}
            onClick={() => { if (reason === null) onSelect(step.id); }}>
            <span className={`inline-grid h-[26px] w-[26px] place-items-center rounded-full border-[1.5px] text-sm font-bold ${isCurrent ? 'border-action bg-action text-on-action' : 'border-current'}`} aria-hidden="true">{index + 1}</span>
            {step.label}{step.more && <span className="hidden md:inline">{step.more}</span>}
          </button>
        </li>;
      })}
    </ol>
    {blocked.length > 0 && <p id="step-nav-reason" className="mx-auto mb-0 max-w-content px-4 pb-2 text-sm text-ink-muted">{blocked.map((step) => step.label).join(' and ')} {blocked.length === 1 ? 'is' : 'are'} not available yet. {reasons.join(' ')}</p>}
  </nav>;
}
