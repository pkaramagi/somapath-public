# Job 20 report: end-of-term test builder

Branch: `job20-term-test`, from `s2-mathematics`. Worktree: `D:\projects\somapath-job20`. No push or merge was performed. Job 21 was not started.

Built the mathematics term-test journey: **Settings → Blueprint → Review → Export**. Muse plans a bounded blueprint; the studio checks it against verified practice outcomes, then builds and calculates every item with the existing prepared builders. No teaching items or solutions were authored for this job. Test-only prose is explicitly labelled FAKE. The teacher can swap outcomes, remove items and change proposed scores. Checks rerun on every edit; rebuilding uses no model call. Failed requests retain edits. Answers are initially hidden. Separate student and scoring-guide downloads require review and rebuild content on the server.

The proposed item total is distributed proportionally across the existing scoring-criterion weights using largest remainder. Worked solutions and scoring evidence stay unchanged. Scores, formats and papers are proposals, with no official or approval claim. No learner or school identifiers are collected; the school's line is blank on paper. The feature adds no CSS file or dependency. Existing PDF/answer components gained optional scoring inputs without changing normal workbook defaults.

## Verification

`npm run check` passes: typecheck, lint, **256 shared tests, 565 backend tests and 61 frontend tests**, then production build. The existing registry lint warning and Vite chunk-size warning remain non-blocking. Coverage includes prepared blueprints across every available class/term and 2–6 items, each invalid blueprint rule, fake Meta failures and labels, checked built items, no model call on rebuild, exact proposed score sums, separate answer-free student PDFs, reviewed-only export, per-page demo/proposal footers, blueprint edits/swaps/removal and retained edits after failure. The prepared fallback is explicitly offered; earlier edits remain until the teacher accepts it.

Local Chromium verification found no page errors and no sideways scrolling at 1280 or 390 pixels. Settings, Blueprint, Review and Export were captured at both widths; extra answer-visible Review screenshots demonstrate the worked solutions. Both PDFs were downloaded through the demo app and rendered page by page for layout inspection.

| Screen | 1280 px | 390 px |
|---|---|---|
| Settings | [Desktop](settings-1280.png) | [Phone](settings-390.png) |
| Blueprint | [Desktop](blueprint-1280.png) | [Phone](blueprint-390.png) |
| Review, answers hidden | [Desktop](review-1280.png) | [Phone](review-390.png) |
| Review, answers shown | [Desktop](review-answers-1280.png) | [Phone](review-answers-390.png) |
| Export | [Desktop](export-1280.png) | [Phone](export-390.png) |

- [Demo student paper](demo-term-test-student.pdf)
- [Demo scoring guide](demo-term-test-scoring-guide.pdf)
- [Exact Muse prompt text, including the complete example user-message string](MUSE-PROMPT.md)

## What was not done and why

No paid or live Muse call was made, as instructed. Live planning quality, latency and token sufficiency are therefore unmeasured. The wording guards detect common American spellings, name patterns, URLs and personal-data phrases; they cannot establish all British English or identify every real person, so teacher review remains necessary. Only currently verified outcomes with implemented practice are offered; this is a sample test, not full curriculum coverage. Duration is teacher-selected, not a calculated pacing guarantee.

The PDFs use repeated static demo/review/proposal footers and item identifiers. Dynamic physical-page numbers were not retained because that footer text did not render reliably in this renderer build; all required content and provenance render. The school name is deliberately blank. No optional Muse rewording or Situation of Integration authoring was added.

## One live call for the lead

Use the existing privately configured AI mode, **Mathematics / Senior 1 / Term 1 / 3 items / 90 minutes**, and click **Plan term test once**. Its output budget is 1150 tokens, with minimal reasoning and zero retries. Confirm the single request returns a balanced blueprint with exact eligible outcome IDs, a gentler first item, plausible proposed scores, a correct total and clear impersonal British-English reasons. Accepted output must say **Muse planned this paper**; refused output must instead show the prepared label and reasons.

Check that all items still say **Prepared items and worked solutions** and match the selected outcomes. Turn answers on and inspect the full working and rescaled score steps. Swap an outcome or change scores and rebuild, then export both files: none of those actions should make another Muse call. Confirm the student file has no answers/learning-guide example, the guide has full working and the proposal label, and the live planning provenance survives on every PDF page. Inspect latency and any truncation in the single initial call without logging the prompt or blueprint text.

## Run locally in demo mode

Two PowerShell terminals in this worktree:

```powershell
$env:MODEL_PROVIDER='mock'; $env:MODEL_API_KEY=''; $env:PORT='3112'; $env:FRONTEND_ORIGIN='http://127.0.0.1:5284'; npm run dev -w backend
$env:VITE_PORT='5284'; $env:VITE_BACKEND_PORT='3112'; npm run dev -w frontend
```

Open `http://127.0.0.1:5284`, choose Uganda, then **Term test** beside **Plan a term**. The shell settings do not create or change `backend/.env`. Only servers started for this job are stopped.
