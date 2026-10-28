# Job 20: End-of-term test builder (code)

**Reader:** a helper agent doing a code job, and the lead agent who reviews and merges it.
**Worktree and branch:** `git worktree add ../somapath-job20 -b job20-term-test s2-mathematics`, then `npm install`. Ports 3112 and 5284, demo mode (`MODEL_PROVIDER=mock`, set in your shell only).

## Goal

A teacher picks a class, a term and a test length, and gets an end-of-term mathematics test in the style of Ugandan school papers. The student paper and the scoring guide are separate. Teachers spend hours on this today.

The rule for this job: **Muse plans the paper; the studio builds and checks every item.**

- Muse returns a *blueprint*: which verified outcomes to test, in what order, how many items, and the scores for each.
- The studio checks the blueprint, then builds every item from its existing prepared builders. Every answer is calculated by code, as now.
- Muse never writes an answer, a score scheme, an outcome or a citation.

## Read first

- `AGENTS.md`, especially the non-negotiables and the teaching approach. Also `docs/agent-briefs/README.md`.
- `docs/curriculum/UGANDA-PAPER-STYLE.md`. Section 3 gives the paper shapes by class. School papers are built from **items**: a situation, then linked parts. They say **scores**, not marks, and S1 papers have 2 to 5 compulsory items in 1 h 30 min to 2 h. Use what it records; do not invent an official format.
- `docs/curriculum/S1-COVERAGE.md`, `S2-COVERAGE.md` and `S3-S4-COVERAGE.md`. Only outcomes with practice can be tested (`isPracticeObjective`).
- The Job 10 term planner, which is the closest existing feature: `shared/src/term-plan.ts`, `backend/src/services/plan-term.ts`, `backend/src/adapters/model-client/term-plan-prompt.ts` and `frontend/src/features/term-plan/`. It selects a term's verified outcomes from the catalogue, asks Muse for a bounded plan, checks it, and falls back to a prepared plan. Follow the same pattern.
- How a workbook is built and exported:
  - `backend/src/services/generate-workbook.ts`
  - `backend/src/content/registry.ts` (`buildPreparedDraft`)
  - `shared/src/workbook-checks.ts`
  - `shared/src/scoring.ts`
  - `backend/src/adapters/pdf/`

## What to build

1. **Shared schemas and checks** in a new `shared/src/term-test.ts`.
   - **Settings:** subject (Mathematics only in this job), class, term, number of items (2 to 6), and duration.
   - **Blueprint:** an ordered list of items. Each item has an `outcomeId`, an item kind (`extended`, or a short-response block if you add one) and its scores. The blueprint also has a total and a one-line reason per item for the teacher, such as "covers the main skill of Topic 3".
   - **`checkBlueprint`, pure.** It checks that:
     - every outcome is verified, in the chosen class and term, and has practice;
     - no outcome repeats unless the term has fewer outcomes than items;
     - the topics are spread out, with no more than one item per topic unless needed;
     - the scores are whole numbers within a sensible range, and the total equals the sum;
     - the reasons are short, British English and contain no names, URLs or learner data.
   - Invalid text is never repaired.
   - **`preparedBlueprint`:** a deterministic blueprint for demo mode and for fallback. It spreads the items evenly across the term's topics in catalogue order.
2. **Muse call.** Add `planTermTest` to the model-client port, alongside `planTerm`.
   - The mock client returns `preparedBlueprint`.
   - The Meta adapter uses one structured JSON-schema call with minimal reasoning, zero retries and a bounded token budget.
   - It sends only the catalogue entries for the term (IDs, exact outcome wording, topic titles and periods) and the paper-style facts it needs. Nothing about learners.
   - The prompt asks Muse to balance topics and difficulty, to put a gentler item first, and to explain each choice in one line.
3. **Service and route.** Add `POST /api/term-tests` using the generation rate limit.
   - It asks for the blueprint, checks it, and falls back to the prepared blueprint with labelled reasons if Muse's reply is malformed, refused, truncated or fails the checks. Follow how `plan-term.ts` handles each error kind.
   - It then builds each item with the existing prepared builders, using the outcome's extended item. If an outcome has no extended item, use its short-response items as one block.
   - Run `checkWorkbook`-style checks on every item. A test that fails the checks is not returned.
   - The response says which parts Muse planned ("Muse planned this paper") and which are prepared.
   - Muse rewording of item stories is **not** part of this job. It would multiply the paid calls per test.
4. **Screen.** Add a "Term test" entry point beside the term planner, using the existing step style and Tailwind components (`.panel`, `.button`, `.badge-muse` and so on). No new CSS file.
   - **Settings:** class, term, number of items, duration.
   - **Blueprint view:** each item with its outcome wording, topic, scores and Muse's reason. The teacher can remove an item, swap its outcome for another available one in the term, or change its scores, and the checks run again on every edit.
   - **Review:** the built items, with answers shown only when the teacher turns them on, as in the workbook Review.
   - **Export:**
     - a **student paper** PDF with a front page (school name left blank to fill in, class, term, duration, "Answer all items", total scores) and no answers;
     - a separate **scoring guide** PDF with the worked solutions and score steps from the existing answer-key components;
     - the label "Proposed scores, not an official marking scheme" on the guide;
     - a reviewed tick required before download, as for workbooks.
5. **Docs.**
   - `docs/decisions.md`: one entry on what Muse decides, what code checks and what happens on failure.
   - `docs/architecture.md`: a short section.
   - `docs/meta-api.md`: the call, its token budget and "no live call made by Job 20".

## Tests (offline only)

- **`checkBlueprint`:** reject each invalid case listed in task 1, and accept the prepared blueprint for every class and term that has enough practice outcomes. Use a loop over the catalogue, not one example.
- **Fake Meta replies:**
  - a good blueprint is used and labelled;
  - a blueprint with an invented outcome, a repeated topic, a wrong total, an American spelling or a name falls back to the prepared blueprint with a reason;
  - a malformed reply falls back the same way;
  - a timeout is an error the teacher can retry.
- **Build:** every item in a built test passes `checkWorkbook` with no errors. The student PDF contains no answers, and the scoring guide does.
- **Frontend:** the blueprint edit, swap and remove actions re-run the checks, and an edit after a failed request is kept.
- `npm run check` passes.

## Output

- Branch `job20-term-test`.
- `docs/demo/job20/`: screenshots at 1280 and 390 of the settings, the blueprint, Review and Export, plus the two PDFs, all in demo mode. Check that there is no sideways scrolling at 390 px.
- A short report: what you built, what you could not do and why, the prompt text, and what the lead must check in one live call.

## Rules

- Read `AGENTS.md` and `docs/agent-briefs/README.md` first.
- **No paid Muse calls.** The lead runs the live check.
- Never create, overwrite, edit or delete `backend/.env`. Never print a key.
- **You do not write teaching content.** Items come from the existing builders. Your fixtures must be obviously fake.
- Use only verified outcomes and their exact wording. Never claim the test is official or approved.
- No learner personal data. British English in every string.
- Commit on your branch only. Do not push, and stop only the servers you started.
- **Overlap:** Job 21 also changes the model-client port, `meta-model-client.ts` and `mock-model-client.ts`. Add your method beside the others and keep the change small, so the merge stays simple.
