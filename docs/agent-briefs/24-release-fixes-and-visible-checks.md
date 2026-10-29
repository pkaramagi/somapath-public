# Job 24: Release fixes, page numbers, reordering and visible checks (code)

**Reader:** a helper agent doing a code job, and the lead agent and project owner who review and merge it.
**Worktree and branch:** `git -c core.longpaths=true worktree add ../somapath-job24 -b job24-release-fixes s2-mathematics`, then `npm ci`. If `npm ci` fails with "Exit handler never called", `npm ci --offline` worked for Job 22. Use ports 3124 and 5296. Demo mode only (`MODEL_PROVIDER=mock` in your shell). **No paid model calls.**

**Deadline: finish and hand in by Friday 30 October 2026, end of day.** The owner records the demo video on Saturday 31 October, so everything here must be merged and working by then. If time runs short, work in the order below and hand in what is done; do not leave half-finished changes.

## Why

Job 22 reviewed the branch and found it **not ready** to deploy. Its report is on branch `job22-release-review` at `docs/reviews/2026-10-29-release-review.md`; read it in full first (`git show job22-release-review:docs/reviews/2026-10-29-release-review.md`). Each item below refers to a finding by its code (B1, S3 and so on).

Three requests come from the owner, after reading hackathon advice that weighs the demo and visible use of Meta's models heavily:
- page numbers on every PDF;
- reordering questions in a workbook;
- making the studio's checking **visible**.

The idea that sets SomaPath apart is that **Muse writes and the studio checks**. Today the checks run, but a teacher or judge barely sees them.

## Hard rules

- `AGENTS.md`: the non-negotiables apply. Model output is untrusted, never silently repaired, labelled, and reviewed by a human. Learners' copies never contain the answer key.
- **Never open, print or edit `backend/.env`.** No paid calls: use fakes and the mock.
- Do not stop servers or processes you did not start. **Job 23 is running in parallel** on `job23-drawn-scenes` (Muse Image pictures checked by SAM 3.1). It touches:
  - `backend/src/adapters/pdf/zambia-ece-document.tsx` (the take-home page);
  - `frontend/src/features/zambia-ece/ZambiaEceReviewStep.tsx`;
  - `shared/src/zambia-ece.ts`;
  - the image adapter.

  Keep your changes in those files small and local so the merges stay easy. Where your work needs Job 23's picture result (the receipt in Task 6), build against an optional field and show it only when present.
- Run `npm run check` before **every** commit; a type error broke Job 22's gate (B1). Write in British English.

## Already done by the lead

- **B1** is fixed in commit `7e9bcb2`. `npm run check` passes: 258 + 581 + 71 tests and the build.
- **B3 is resolved as policy, not a bug.** `AGENTS.md` ("Keep full worked solutions in the on-screen answers, learning examples and separate answer key") and `docs/decisions.md` make the **"Learn the idea" worked example** in the learners' copy intentional teaching. What must never appear in the learners' copy is an answer or working for a **practice item** (Sections A–C, integration, speaking), scoring notes or common-mistake notes.

  Your job for B3 is to **make that boundary explicit and tested** (Task 1), not to remove the guide.

## Tasks, in order

### 1. Release blockers and correctness (Job 22: B2, B3, S1, S5)
- **B2: demo label on every printed Zambia page.** Every page of every Zambia export needs a human-readable origin label in its footer: teacher card, picture sheet, practice pages, checklist and take-home assignment. For example: "Demo pack: prepared content", "Written by Muse", or "Written by Muse ahead of time; checked and reviewed". It must match the pack's provider and text labels. Add per-page PDF text assertions for demo and live packs.
- **B3: test the learners' copy boundary.** For a sample of workbooks across S1–S4 maths and English, extract the learners' PDF text and assert:
  - no practice item's expected answer;
  - no "Answer:" outside the "Learn the idea" page;
  - no scoring notes;
  - no common-mistake notes.

  Document the boundary in one line in `docs/decisions.md`.
- **S1: raw `^` in compound interest.**
  - `A = P × (1 + r/100)^n` prints raw: `shared/src/math-notation.ts` treats only some letters as variables. Add `r` and other checked formula letters (`P`, `A`, `n` and so on, as used in our formulas) without turning English words into maths. There are tests for "a" as an article; keep them passing.
  - Render the teacher-opening note (`react-pdf-renderer.tsx`, about line 100) through the maths component, and add it to the prepared maths list.
  - Add a regression test: the hire-purchase learners' copy and teacher's copy contain no raw `^`. Then scan every outcome's learners' copy for a raw `^` in one test, or a script if a test is too slow, and fix what you find.
- **S5: one page means one page.** "Download one page at a time" must give exactly that page. Either:
  - add export targets for each practice page (`practice-1` and so on), so the picture-sheet download is just the picture sheet; or
  - relabel the buttons to say what they include.

  Prefer real single pages. Keep "whole pack" as it is.

### 2. Page numbers on every PDF (owner request)
Add "Page N of M" to the footer of every page, using react-pdf's `render={({ pageNumber, totalPages }) => …}` on a fixed footer:
- the student workbook;
- the teacher's copy;
- the term-test paper and its scoring guide;
- the lesson plan and term plan, if they are PDFs;
- every Zambia export, including the whole pack and single pages.

Keep the existing footer text, and avoid colliding with the OpenMoji credit line. Tests: extract text and check that the page numbers run 1..M on a multi-page workbook and a whole Zambia pack.

### 3. Pagination polish (Job 22 C2)
- Keep a section heading with its first question; no heading alone at the bottom of a page.
- No empty shaded answer fragment before a page break in the teacher's copy.

Use `wrap={false}` and `minPresenceAhead` sensibly. Check by rendering the bases, quadratics and hire-purchase workbooks and looking at every page.

### 4. Reorder questions in a workbook (owner request)
On Check, a teacher can move a question up or down **within its section** (Sections A and B; in Section C, the parts of an extended item keep their order, because the parts are linked).
- Follow the term planner's pattern: ↑ and ↓ buttons with clear accessible names ("Move question 2 in Section B earlier"), disabled at the ends.
- Renumbering, the copy text, the PDFs and the scores all follow the new order.
- A move counts as an edit: it clears the part's "This part is right" tick and the review sign-off, as other edits do, and Undo restores the order.
- Add reducer tests and one App test.

### 5. Backup-host provenance and the time budget (Job 22: S2, S4)
- **S2: provenance per section.** When one section is regenerated, record which model wrote it (Meta `muse-spark-1.3` or the open model on Baseten), so labels stay true after mixed regenerations and after Undo.
  - Prefer a per-activity field over the single workbook `model`.
  - Carry the model through term plans, term tests and Zambia packs where Muse wrote content, and show "open Muse model on Baseten" where it applies.
  - Test mixed hosts with fakes.
- **S4: one deadline for the whole request.** Today Meta can time out (60 s), then Baseten gets another 60 s, and then the common-mistake notes get their own time.
  - Give each request one overall deadline, shared by the primary, the backup and the optional notes, for example 90 s.
  - When little time is left, skip the optional notes and keep the checked prepared content. Never make a teacher wait about four minutes.
  - Test with slow fake transports, and record the chosen budget in `docs/decisions.md` and `docs/hosting.md`. Modal's HTTP window is 150 s.

### 6. Make the checking visible (owner request)
**a. "What the studio checked" receipt.** A short, plain receipt on Check, for workbooks and Zambia packs, so a teacher (and a judge) can see what was verified. Build it from data the studio already has. Where data is missing, add a small server-set field. Never claim a check that did not run. Example lines:
- "23 answers calculated by SomaPath, not by Muse." (Count the checkable questions.)
- "Every number in Muse's stories matches the question."
- "2 passages kept the prepared wording because Muse's version broke a rule: the story stated its own answer; a quantity changed."
  - Today the workbook keeps only the ids of kept passages (`preparedPassages`). Keep the rule for each, as a short code mapped to plain English, so the receipt can say why.
- "Muse wrote 1 extended item; SomaPath checked its numbers and the decision margin."
- For Zambia: "Counts, choices and pictures checked against the syllabus limits."
- When Job 23 is merged: "SAM 3.1 counted 5 mangoes in Muse Image's picture."
- In demo mode, say plainly that prepared content was checked and that Muse did not write it.

Show it as a compact panel near the top of Check: one line each, with a "Show details" toggle, accessible and not shouting. It is **teacher-facing only**: it is never printed in the learners' copy. A three-line version may go in the teacher's copy footer or opening box; keep it within the page budget. Tests: the receipt for a demo draft, a Muse draft with kept passages, and a Zambia pack.

**b. "What the checks caught": real failures from our own log.** Add a short section to `README.md` and to the About page (`frontend/src/components/SitePages.tsx`). It shows real cases where Muse's output was wrong and the studio refused it, quoted from `docs/meta-api.md` and `docs/decisions.md`. Examples to check and use:
- Muse wrote a "harder" story that stated part (a)'s answer, which flipped the decision. A check now refuses an item whose story states its own answer.
- Speaking sets were refused for the full-sentence rule and for printing "oclock".
- A Zambia take-home line was flagged by the personal-details check (and the check was then corrected because it was a false positive). Say that honestly.
- Truncated or broken replies were rejected, and the prepared wording was kept.

Keep it factual, three to six examples, each with what Muse did, what the check did and what the teacher got instead. No invented examples.

### 7. Docs and hosting (Job 22: S3, S6, S7, C5)
- **S3:** `docs/hosting.md` and `modal_app.py` must name both secrets (`MODEL_API_KEY`, `BASETEN_API_KEY`) and the Baseten settings. Warn against recreating the Modal secret without the existing fields; prefer editing it in Modal's dashboard. Use the field table in the Job 22 report's checklist.
- **S6: stale counts and descriptions.**
  - The About page says 24 Zambia packs; it is 30 (15 Nursery, 15 Reception).
  - `docs/architecture.md` still describes one pack and an empty speaking bank.
  - `docs/meta-api.md` has paragraphs that call old protocols "current".

  Fix them, and mark historical text as historical.
- **S7:** extend `docs/THIRD-PARTY.md` with the shipped fonts (Andika, Atkinson Hyperlegible, Plus Jakarta Sans: SIL OFL 1.1), Tabler Icons and KaTeX (MIT), and PDF.js and MathJax (Apache-2.0). Check that the licence notices required by each are shipped or linked.
- **C5:** fix the lint warning in `backend/src/content/registry.ts:191`.

### 8. The release gate (Job 22 B4)
Job 22 could not run a browser or Docker. You can drive a real browser on this Windows machine with `playwright-core` and the installed Microsoft Edge (`executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'`, headless). Write the driver scripts outside the repository, for example in your scratch folder.
- Walk every path in the Job 22 table at 1280 px and 390 px:
  - Uganda maths and English: choose, generate, check, reorder, edit, print, download;
  - the term plan and term test;
  - both Zambia packs, with practice pages, colour and single pages;
  - Home (carousel and Pause), About and Team, and switching country.

  Record console errors, overflow and anything broken. Save screenshots under `docs/reviews/2026-10-30/`.
- **Docker:** if Docker Desktop is running, `docker build -t somapath-release .` and run it in mock mode, as in the Job 22 checklist step 3. If the daemon is not reachable, say so. Do not start or reconfigure Docker yourself; the owner can start it.
- From a fresh clone, run `npm ci` and `npm run check`, and record the counts.

## Out of scope

- Job 23's pictures. Integrate only the optional receipt line.
- The demo video (Saturday, with the owner).
- Making the repository public, and removing source documents from history (a separate owner decision).
- Shortening long paths (C4).
- Bundle splitting (C1). Mention it in the hand-off if you measure anything.
- Live Muse calls.

## Done when

- `npm run check` passes from a fresh clone, with zero type errors and zero lint warnings in files you touched.
- B2, B3 (boundary tested), S1, S5, S2, S4, S3, S6, S7 and C2 are fixed, each with a test where it can be tested.
- Every PDF has "Page N of M". Questions can be reordered within a section. The receipt shows on Check for workbooks and Zambia packs. "What the checks caught" is in the README and on the About page.
- The browser walk is done at both widths, with screenshots, and the Docker result is recorded.
- `docs/agent-briefs/JOB24-HANDOFF.md` lists:
  - every finding and its fix (file and test);
  - what you could not do and why;
  - the fresh-clone test counts;
  - any conflicts expected when merging with `job23-drawn-scenes`.

Commit in small steps on `job24-release-fixes`. Do not push or merge. The lead reviews, merges Job 23 and Job 24, and runs the Modal checklist with the owner.
