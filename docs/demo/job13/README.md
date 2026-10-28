# Job 13 verification

The app was run in mock mode on API 3105 and app 5277. No paid Muse calls or changes to `backend/.env`.

The fixtures are deliberately fake: Test role A to F, test situations, test prompts, test phrases and test rubric evidence. They are not teaching content or a prepared bank. The speaking bank and reviewed availability list remain empty.

## Evidence

- `review-1280.png`: Review with learner cards; teacher criteria hidden.
- `review-rubric-1280.png`: Review with teacher listening criteria and proposed rubric.
- `review-390.png`: phone Review with teacher guidance. No horizontal overflow.
- `card-grid-1280.png`, `card-grid-390.png`: real server-renderer PDF bytes drawn by the app's `PdfPages`.
- `test-speaking-student.pdf`, `test-speaking-answer-key.pdf`: separate fixture outputs.
- `test-workbook.json`: saved fake fixture used only by the capture script.

Reproduce from the worktree root with the mock servers running: `node --import tsx docs/demo/job13/render-fixture.ts`, then `python -X utf8 docs/demo/job13/capture.py`. Python Playwright is already installed locally; no app dependency was added. The capture script loads the fake draft into its isolated browser storage and intercepts the PDF preview request with the generated fixture bytes. This does not enable speaking outcomes or bypass production availability checks.

## Verification and handoff

`npm run check` passes with 175 shared, 523 backend and 49 frontend tests (747 total), plus typecheck, lint and production build. The existing registry lint warning and bundle-size warning remain. Tests cover schema/count boundaries, full sentences, phrase word counts, distinct roles, British spelling, URLs, names, learner disclosure, print density, all 69 catalogue mappings, unavailable API behaviour, fake Meta acceptance and prepared-item retention, one A4 page, a 2-by-3 grid at 12pt, student/teacher separation, Review display and editing.

The lead must obtain and review Muse-written bank content before enabling any speaking outcome. Live Muse was not tested. Name, sentence and spelling checks are conservative heuristics, not language assessment; the teacher judges appropriateness, relevance and speech. Full mapping with exact syllabus wording is in `docs/curriculum/ENGLISH-SPEAKING-CARDS.md`.
