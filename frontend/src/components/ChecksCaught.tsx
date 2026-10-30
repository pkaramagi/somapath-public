/** Historical cases from docs/meta-api.md and docs/decisions.md; no invented model output. */
const CHECKS_CAUGHT = [
  "Human review found a harder maths item that gave away an answer in its story. An added check now refuses that pattern and keeps the prepared item, with a visible label.",
  "An incomplete extended-item reply was rejected. The teacher keeps a labelled, checked prepared item instead of receiving a partly written question.",
  "Review found rules that refused valid speaking instructions and a Zambia take-home prompt. The rules were corrected; the Zambia reply passed a fresh check, and the refused speaking sets were left out.",
];
export function ChecksCaught() {
  return <section className="mt-8" aria-labelledby="checks-caught-heading"><h2 id="checks-caught-heading" className="text-lg">Learning from real review</h2>
    <p>In a recorded counting-picture test, a request for seven tomatoes produced a drawing with eight. The drawing was refused. In the app, a refused drawing leaves the current picture in place.</p>
    <dl className="my-4 grid gap-4 border-y border-line-soft py-4 sm:grid-cols-3">
      <div><dt className="text-sm text-ink-muted">Requested</dt><dd className="m-0 font-bold">7 tomatoes</dd></div>
      <div><dt className="text-sm text-ink-muted">Drawing, checked by eye</dt><dd className="m-0 font-bold">8 tomatoes</dd></div>
      <div><dt className="text-sm text-ink-muted">Result</dt><dd className="m-0 font-bold text-error">Refused</dd></div>
    </dl>
    <p className="text-sm text-ink-muted">Recorded development test, 29 October 2026. Muse Image drew the picture; SAM 3.1 was used to check it. This example is not a live test or a guarantee that every error is detected. You still review every page.</p>
    <details><summary className="min-h-11 cursor-pointer font-bold">More cases that changed the checks</summary>
      <ul className="pl-5">{CHECKS_CAUGHT.map((example) => <li key={example} className="mb-2">{example}</li>)}</ul>
    </details>
  </section>;
}
