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
  return <nav className="step-nav" aria-label="Workbook steps"><ol>
    {STEPS.map((step, index) => {
      const reason = available[step.id];
      return <li key={step.id}>
        <button className={`step${current === step.id ? ' step-current' : ''}`} aria-current={current === step.id ? 'step' : undefined}
          aria-disabled={reason !== null ? true : undefined} aria-describedby={reason !== null ? 'step-nav-reason' : undefined}
          onClick={() => { if (reason === null) onSelect(step.id); }}>
          <span className="step-number" aria-hidden="true">{index + 1}</span>{step.label}{step.more && <span className="wide-only">{step.more}</span>}
        </button>
      </li>;
    })}
  </ol>
  {blocked.length > 0 && <p id="step-nav-reason" className="step-nav-reason">{blocked.map((step) => step.label).join(' and ')} {blocked.length === 1 ? 'is' : 'are'} not available yet. {reasons.join(' ')}</p>}
  </nav>;
}
