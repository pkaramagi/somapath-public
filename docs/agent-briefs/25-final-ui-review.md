# Job 25: Final UI and UX review before shipping (review, fix and test)

**Reader:** a helper agent doing a review-and-fix job, and the lead agent and project owner who review and merge it.
**Worktree and branch:** `git -c core.longpaths=true worktree add ../somapath-job25 -b job25-final-ui s2-mathematics` (from commit `e177280` or later), then `npm ci`. If `npm ci` fails with "Exit handler never called", use `npm ci --offline`. Use ports **3125 (API) and 5297 (web)**. Demo mode only: set `MODEL_PROVIDER=mock` in your shell. **No paid model calls.**

**Deadline: Friday 30 October 2026, end of day.** The owner records the demo video on Saturday 31 October and then ships. Work in the order below. Hand in what is finished; never leave a half-finished change.

## Goal

Before shipping, make sure a teacher using SomaPath for the first time can always answer three questions on every screen:
- Where am I?
- What do I do next?
- How do I go back?

Find and fix what is confusing, broken, cramped, inconsistent or hard to use, on desktop and on a phone. Then prove it with tests and screenshots.

**You may edit the frontend** (components, copy, layout, styles) where it is needed. Keep each fix small and local. Do not redesign screens that already work, and do not change the product's behaviour, content or rules.

## Hard rules

- `AGENTS.md` applies in full. Its non-negotiables override any UX idea:
  - the learners' copy never shows answers;
  - a person reviews before export;
  - demo mode is always labelled;
  - a failed call never loses the teacher's edits;
  - no learner personal data.
- **Never open, print or edit `backend/.env`.** No paid calls. To show AI states, intercept requests in the browser as described under "How to test" below.
- **Muse writes the content.** Do not write or edit teaching content, items, packs or prompts. Do not change backend checks or the content builders. If a content problem shows in the UI, list it in the report for the lead.
- Do not stop servers you did not start. The owner's app runs on 3001/5173.
- Write in **British English** and keep copy plain and short: short sentences, one idea at a time, no model jargon or raw IDs shown to teachers.
- Run `npm run check` (typecheck, oxlint, Vitest, build) before **every** commit. Commit in small steps with clear messages.

## Read first

- `AGENTS.md`, `README.md`, `docs/decisions.md` (product decisions you must keep).
- Skills: `ui-design-system`, `frontend-ux-flows`, `frontend-components`, `frontend-architecture`. Where they disagree, follow the precedence list in `AGENTS.md`.
- Earlier reviews, so you do not repeat fixed work or undo decisions:
  - `docs/reviews/UI-REVIEW.md`
  - `docs/reviews/ZAMBIA-ECE-UX-REVIEW.md`
  - `docs/reviews/2026-10-30*`
  - `docs/reviews/ui/`
  - the Job 16 accessibility audit, if present.

## What to cover

Walk every screen as a first-time teacher, at **1280 px and 360 px** wide, and also at **768 px** for the layout breakpoints.

| Area | Screens and states |
|---|---|
| Public pages | Landing page (carousel, country cards, "How it works", "What Muse does here"), About, Team |
| Uganda studio | Choose → Check → Print for S1 maths, S3/S4 maths and S1 English; settings; term plan; term test; past-paper upload; current workbook |
| Zambia studio | Choose → Check (one page at a time, with tabs and Back/Next) → Print, for one Nursery and one Reception pack; extra practice pages; take-home assignment; colour or black-and-white printing |
| Switching | Uganda ↔ Zambia from the sidebar; Demo ↔ AI (Muse) mode; browser Back and Forward; a page reload in the middle of each step; opening a deep link such as `/uganda/review/...` directly |
| Busy and failure states | Generating; Muse writing (the new skeleton cards); regenerating one section; drawing a picture (the MuseWorking panel); cancel; slow, failed and refused requests; rate limit; offline |
| Empty and edge states | No outcome chosen; a draft with check errors; sign-off cleared by an edit; very long names and stories; many sections; a pack with no picture sheet |

For each screen, check:

1. **Way-finding.**
   - The step strip and page heading say where the teacher is.
   - There is always exactly one obvious primary action.
   - Back and Next go where expected.
   - Nothing jumps to another step by itself.
   - Earlier bugs the owner hit: choosing Uganda jumped to Review, and switching country went to the landing page. Make sure neither has come back.
2. **Disabled controls explain why** ("Tick both boxes above to download"), near the control.
3. **Messages.**
   - Notices appear where the teacher is looking, not off-screen or in a corner. The owner saw a popup in the top corner rather than the middle.
   - Each message shows once. The owner saw a doubled message.
   - Wording is plain, and says what happened and what to do next.
4. **Layout.**
   - No horizontal scroll at 360 px.
   - No overlapping or clipped text.
   - Consistent spacing and margins (the owner asked for margins on syllabus details).
   - Labels sit next to their controls: the "Use" label sat apart from its dropdown.
   - Long pages are broken up: the Zambia Check page was once one very long page.
   - No repeated explanation blocks a returning teacher must scroll past: the "What you get" block repeated.
5. **Consistency.**
   - The same names for the same things everywhere: Choose, Check and Print; learners' copy and teacher's copy; Demo and AI (Muse).
   - Buttons, badges and the Muse purple are used consistently.
   - The KindTag colours (k, u, s…) are consistent.
6. **Accessibility basics.**
   - Keyboard-only use through each journey, with visible focus.
   - Focus moves sensibly after each step change and dialog.
   - Every control has a name.
   - Status messages are announced once.
   - Touch targets are at least 44 px.
   - Text contrast is at least 4.5:1.
   - Reduced motion is respected.
7. **Errors.**
   - No console errors or page errors.
   - No React key or act warnings in tests.
   - No broken images.
   - No "The studio could not open" crash screen in any flow.
8. **Showing the AI** (this matters for the hackathon judges). Where Muse wrote, drew or checked something, the UI says so clearly and truthfully:
   - "Written by Muse"
   - "Drawn by Muse Image · counted by SAM 3.1"
   - "What the studio checked"

   Demo content must never look like AI output.

## How to test

- **Unit and component tests:** `npm run check`. Add or update tests in `frontend/src/**/*.test.tsx` for every behaviour you fix: focus, disabled reasons, navigation, messages shown once.
- **Browser runs:** use `playwright-core` with the installed Edge (`C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`, headless). Install `playwright-core` in a scratch folder outside the repo; do not add it to the repo's dependencies. Drive each journey, collect `pageerror` and console errors, and screenshot every screen at 1280 and 360 px.
- **AI states without paid calls:** intercept with `page.route`.
  - **Workbook:**
    - answer `POST /api/workbooks/generate` with `stage: 'prepared'` by fetching the mock version and setting `workbook.provider = 'meta'`;
    - leave the second (Muse) request unanswered to hold the skeleton on screen;
    - or answer it with the mock to show the finished state.
  - **Pictures:** return fixed JSON for `/api/workbooks/picture`, `/api/zambia-ece/packs/scene` and `/api/zambia-ece/packs/sheet-pictures`:
    - accepted and refused results;
    - a 503 response;
    - a never-answered request, to test Cancel.
- Save screenshots to `docs/reviews/ui/2026-10-30/` as small PNGs, with before and after for each fix. Keep the folder under about 5 MB.

## Fix or report?

- **Fix:** small UI problems such as layout, spacing, copy, focus, labels, disabled reasons, duplicated messages, navigation bugs, console errors, missing busy states and inconsistent names.
- **Report, do not fix:**
  - anything that changes product behaviour or a decision in `docs/decisions.md`;
  - backend, content or PDF problems;
  - new features;
  - anything risky to finish by Friday.

  Give each one a severity and a suggested fix.

## Hand-in

1. Commits on `job25-final-ui`, each passing `npm run check`.
2. `docs/reviews/2026-10-30-final-ui-review.md` with:
   - a one-paragraph verdict: **ready to ship / ready with listed risks / not ready**;
   - a table of findings, with columns ID, screen, width, severity (blocker / major / minor), what a teacher sees, status (fixed in `<commit>` / reported) and screenshot;
   - the journeys you walked and their results;
   - the console and page errors found (should be none at the end);
   - the reported items for the lead, in priority order.
3. A short note at the top of the report on anything the owner should look at before recording on Saturday.
4. Do not merge, push or deploy. The lead reviews and merges.
