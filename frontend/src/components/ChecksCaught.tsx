/** Historical cases from docs/meta-api.md and docs/decisions.md; no invented model output. */
const CHECKS_CAUGHT = [
  "Human review found a harder maths item that gave away an answer in its story. An added check now refuses that pattern and keeps the prepared item, with a visible label.",
  "An incomplete extended-item reply was rejected. The teacher keeps a labelled, checked prepared item instead of receiving a partly written question.",
  "Review found rules that refused valid speaking instructions and a Zambia take-home prompt. The rules were corrected; the Zambia reply passed a fresh check, and the refused speaking sets were left out.",
];
export function ChecksCaught() {
  return <section className="mt-8" aria-labelledby="checks-caught-heading"><h2 id="checks-caught-heading" className="text-lg">Learning from real review</h2>
    <p>Recorded tests and reviews have changed the app. They show why both automated checks and human judgment matter:</p>
    <ul className="pl-5">{CHECKS_CAUGHT.map((example) => <li key={example} className="mb-2">{example}</li>)}</ul>
  </section>;
}
