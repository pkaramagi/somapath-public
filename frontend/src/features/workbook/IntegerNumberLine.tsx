import { formatSignedInteger, integerNumberLine } from '@somapath/shared';

export function IntegerNumberLine({ value }: { value: number }) {
  const scale = integerNumberLine(value);
  return <div className="integer-number-line" role="img" aria-label={`Number line from ${scale.ticks[0]} to ${scale.ticks[4]}. The marked number is ${formatSignedInteger(value)}.`}>
    <div className="number-line-track">
      <span className="number-line-axis" />
      {scale.ticks.map((tick, index) => <div key={tick} className={`number-line-tick ${tick === 0 ? 'zero' : ''}`} style={{ left: `${index * 25}%` }}><span /><strong>{formatSignedInteger(tick)}</strong></div>)}
      <span className="number-line-marker" style={{ left: `${scale.markerPercent}%` }} />
    </div>
    <div className="number-line-key"><span>Negative: left of zero</span><span>Positive: right of zero</span></div>
  </div>;
}
