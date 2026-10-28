import { formatSignedInteger, integerNumberLine } from '@somapath/shared';

export function IntegerNumberLine({ value }: { value: number }) {
  const scale = integerNumberLine(value);
  return <div className="my-3 max-w-[420px]" role="img" aria-label={`Number line from ${scale.ticks[0]} to ${scale.ticks[4]}. The marked number is ${formatSignedInteger(value)}.`}>
    <div className="relative h-14">
      <span className="absolute inset-x-0 top-[18px] h-0.5 bg-ink" />
      {scale.ticks.map((tick, index) => <div key={tick} className="absolute top-2.5 grid -translate-x-1/2 justify-items-center gap-1" style={{ left: `${index * 25}%` }}><span className="h-4 w-0.5 bg-ink" /><strong className="text-sm">{formatSignedInteger(tick)}</strong></div>)}
      <span className="absolute top-3 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-action" style={{ left: `${scale.markerPercent}%` }} />
    </div>
    <div className="flex justify-between text-sm text-ink-muted"><span>Negative: left of zero</span><span>Positive: right of zero</span></div>
  </div>;
}
