# Job 13: English speaking cards

**Reader:** the lead agent, who reviews your branch and runs the live Muse check.
**Worktree and branch:** `git worktree add ../somapath-job13 -b job13-speaking-cards s2-mathematics`, then `npm install`. Ports 3105 and 5277.

## What the teacher gets

For English outcomes about **speaking** (discussions, interviews, debates, giving directions, dialogue, oral presentations; find them in `docs/curriculum/ENGLISH-COVERAGE.md` and the catalogue), a new item type: **speaking cards**. A page of 4 to 6 role cards that learners use in pairs or small groups. Each card has: a role ("You are the customer"), a situation in one or two sentences, 3 prompts to say or ask, and useful phrases. The teacher's version adds what to listen for (3 short criteria) and a 10-score proposed rubric: content, fluency, language accuracy, interaction.

Speaking cannot be marked by code, so the rubric is a proposal and the teacher assesses by listening, as with the existing writing tasks.

## How it fits

Read first: `shared/src/english.ts` (outcomes, checks such as `sentenceProblem`), `backend/src/content/english/builder.ts` and `bank.ts` (prepared English content), `backend/src/adapters/model-client/english-authoring.ts` (Muse-written English items and their checks), and `docs/curriculum/ENGLISH-ITEM-DESIGN.md`. The listening items (teacher-only script) are the closest pattern.

## Build

1. **Shape (shared):** a `speaking` English item kind with `cards: Array<{ role, situation, prompts: string[3], phrases: string[2..5] }>` (4–6 cards), `listenFor: string[3]`, and the rubric. Add it to the English outcome map only for outcomes the catalogue marks as speaking. Do not invent outcomes; list which you mapped and why, quoting the outcome wording.
2. **Checks (deterministic):**
   - every prompt and situation is a full sentence (use `sentenceProblem`);
   - every useful phrase is short (2–8 words);
   - British spelling, no URLs, no real people's names, and no personal questions about the learner ("Where do you live?" is not allowed; "Ask your partner about a place they like" is allowed);
   - roles within a card set are different;
   - counts within limits.
3. **Prepared content:** the prepared bank must be written by **Muse**, not by you. Build the item type, checks, rendering and Muse path, and leave the prepared bank for the speaking outcomes **empty with a TODO** that the lead fills from reviewed Muse output. Until then those outcomes stay "not yet available" in the catalogue (`isPracticeObjective` false). The structure must still be fully tested with a test fixture.
4. **Muse path:** extend `english-authoring.ts` with a `speaking` schema and rules; on failure keep the prepared item (once the bank exists) or report the outcome as unavailable.
5. **Rendering:** student PDF prints the cards in a cut-out grid (2 by 3 on A4, dashed cut lines, large text at least 12pt); the answer key prints listenFor and the rubric; on screen they show in Review like other English items. The teacher-only parts never appear in the student PDF (add a test).

## Acceptance tests (offline)

- Schema and every check, with passing and failing fixtures.
- Student PDF has the cards and no rubric; answer key has the rubric.
- Frontend renders the cards in Review.
- `npm run check` passes; screenshot the PDF card grid.

## Rules

As Job 11. **You write no English content**: no cards, situations or phrases beyond test fixtures (test fixtures must be clearly fake, e.g. "Test role A"). Commit on your branch only.
