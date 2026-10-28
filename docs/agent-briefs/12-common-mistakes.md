# Job 12: "Common mistakes" notes in the maths answer key

**Reader:** the lead agent, who reviews your branch and runs the live Muse check.
**Worktree and branch:** `git worktree add ../somapath-job12 -b job12-common-mistakes s2-mathematics`, then `npm install`. Ports 3106 and 5278 (commands as in Job 11, with these ports).

## What the teacher gets

In the **answer key** (on screen with "Show answers" on, and in the answer-key PDF), under each short-response maths item: **"Common mistake: 162. A learner who reads 252₈ as base ten gets 162 … "**. One or two lines per item, telling the teacher which wrong answer to look for and why it happens.

## The key idea: code finds the wrong answers, Muse explains them

Muse must never invent a wrong answer, because it could be the right one, or not a real mistake. So:

1. **Code computes the likely wrong answers** for a task, from known error patterns of each skill. Examples:
   - Base conversion: reading the digits in base ten; using the wrong place values (base^1 for every column); reversing the remainders.
   - Fractions: adding numerators and denominators; not simplifying.
   - Percentages: dividing by the wrong whole; forgetting to multiply by 100.
   - Integers: sign errors (−a − b as a − b).
   - Area and perimeter: swapping them; forgetting units squared.
   Implement these as pure functions per skill in `shared/src/` (for example `shared/src/common-mistakes.ts`), each returning `{ code, wrongAnswer }` computed from the task data. Only include a mistake when its wrong answer differs from the correct answer.
2. **Muse writes one short sentence for each** (code, wrong answer, task), explaining the slip in teacher language: what the learner did and what to say to them.
3. **Code checks Muse's sentence**: it must contain the wrong answer exactly; it must not contain the correct answer; at most 200 characters; British English; no URLs. A failing sentence is replaced by a fixed sentence for that mistake code (write one plain fixed sentence per code, e.g. "This learner read the digits as a base-ten number.").

Start with the skills that have the most S1–S2 items (look at `shared/src/math-tasks.ts` and `practice-objectives.ts`). Aim for at least 5 skills with 2 or more mistake patterns each; list the skills you covered and those you did not.

## Build

- `shared/src/common-mistakes.ts`: patterns per skill + `commonMistakes(task)`; unit tests for each pattern with worked numbers.
- `shared/src/workbook.ts`: optional `mistakes?: Array<{ code, wrongAnswer, note, origin: 'muse' | 'prepared' }>` on maths questions (max 3).
- `backend`: in generation, after the draft is checked, attach mistakes. In demo mode use the fixed sentences. In AI mode, one extra Muse call for all mistake notes of the draft (`reasoning: 'minimal'`, no retries); on any failure keep the fixed sentences. Never log the text.
- Answer key PDF (`backend/src/adapters/pdf/`) and the on-screen `Answer` block in `ActivityCard.tsx`: a "Common mistake" line in a muted style, under the working. **Never in the student PDF** (add a test).

## Acceptance tests (offline)

- Pattern tests per skill with exact numbers; a pattern whose wrong answer equals the right answer is dropped.
- Muse note checks: missing wrong answer, contains the right answer, too long → each replaced by the fixed sentence.
- PDF text test: the answer key contains "Common mistake", the student PDF does not.
- `npm run check` passes; screenshot the answer key on screen and a PDF page.

## Rules

As Job 11. Never touch `backend/.env`; no paid Muse calls; you write code, patterns, fixed sentences and tests, not workbook items. Commit on your branch only.

**Overlap:** you and Job 8 both touch `ActivityCard.tsx` (you only the `Answer` component). Keep your change inside `Answer` so the merge is clean.
