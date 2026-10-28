import type { TeachingDiagram as Diagram } from '@somapath/shared';

export function TeachingDiagram({ diagram }: { diagram: Diagram }) {
  return <svg className="my-2 block h-auto w-full max-w-[360px] text-ink" viewBox={`0 0 ${diagram.width} ${diagram.height}`} role="img" aria-label={diagram.label}>
    {diagram.lines.map((line, index) => <line key={`line-${index}`} x1={line.x1} x2={line.x2} y1={line.y1} y2={line.y2} stroke="currentColor" strokeWidth={line.dashed ? 0.5 : 1.5} strokeDasharray={line.dashed ? '2 3' : undefined} />)}
    {diagram.circles.map((circle, index) => <circle key={`point-${index}`} cx={circle.x} cy={circle.y} r={circle.radius} fill={circle.hollow ? 'var(--color-surface)' : 'currentColor'} stroke="currentColor" strokeWidth={1.5} />)}
    {diagram.labels.map((label, index) => <text key={`label-${index}`} x={label.x} y={label.y} fontSize="10" fill="currentColor">{label.text}</text>)}
  </svg>;
}
