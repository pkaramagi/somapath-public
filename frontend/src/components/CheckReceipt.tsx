/** Teacher-facing evidence, never part of the learner print layout. */
export function CheckReceipt({ lines }: { lines: string[] }) {
  return <section className="mb-4 rounded-control border border-line-soft bg-surface-subtle p-3 text-sm print:hidden" aria-label="What the studio checked">
    <h2 className="mb-2 text-base">What the studio checked</h2>
    <p className="mb-1">{lines[0]}</p>
    <details><summary className="inline-flex min-h-11 cursor-pointer items-center font-semibold">Show details</summary>
      <ul className="mb-0 pl-5">{lines.slice(1).map((line) => <li key={line}>{line}</li>)}</ul>
    </details>
  </section>;
}
