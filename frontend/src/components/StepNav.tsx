export type Step = 'choose' | 'review' | 'export';
const STEPS: { id: Step; label: string; more?: string }[] = [
  { id: 'choose', label: 'Choose' },
  { id: 'review', label: 'Review', more: ' and edit' },
  { id: 'export', label: 'Export' },
];

/** Progress through the three steps. A step is reachable once its inputs exist; the reason shows when it is not. */
export function StepNav({ current, available, onSelect }: {
  current: Step; available: Readonly<Record<Step, string | null>>; onSelect: (step: Step) => void;
}) {
  return <nav className="step-nav" aria-label="Workbook steps"><ol>
    {STEPS.map((step, index) => {
      const blocked = available[step.id];
      return <li key={step.id}>
        <button className={`step${current === step.id ? ' step-current' : ''}`} aria-current={current === step.id ? 'step' : undefined}
          disabled={blocked !== null} title={blocked ?? undefined} onClick={() => onSelect(step.id)}>
          <span className="step-number" aria-hidden="true">{index + 1}</span>{step.label}{step.more && <span className="wide-only">{step.more}</span>}
        </button>
      </li>;
    })}
  </ol></nav>;
}
