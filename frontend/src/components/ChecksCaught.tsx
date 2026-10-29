/** Historical cases from docs/meta-api.md and docs/decisions.md; no invented model output. */
const CHECKS_CAUGHT = [
  "On 28 October, a harder item stated a part's answer in its story and changed the decision. Review caught it; a new answer-leak check now refuses that pattern and keeps the prepared item.",
  "Six speaking sets on 28 October failed the full-sentence check. Review found the verb list was too narrow for commands, so the check was corrected; the refused sets were not used.",
  "A later speaking set printed 'oclock'. Review left it out, and a new check now refuses that spelling. A checked prepared set stays available.",
  "A Zambia take-home line, 'Let the child name it.', triggered the personal-details check on 29 October. It was a false positive: the check was corrected and the saved reply passed offline re-checking, with no new paid call.",
  "An extended-item reply on 27 October hit its output cap and was rejected. The current rule keeps checked prepared items, labelled, when an item reply is incomplete.",
];
export function ChecksCaught() {
  return <section className="mt-8" aria-labelledby="checks-caught-heading"><h2 id="checks-caught-heading" className="text-lg">What the checks caught</h2>
    <p>Muse writes; the studio checks. Human review also finds limits in the checks themselves.</p>
    <ul className="pl-5">{CHECKS_CAUGHT.map((example) => <li key={example} className="mb-2">{example}</li>)}</ul>
  </section>;
}
