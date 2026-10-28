# Job 10: A term timetable (scheme of work) drafted by Muse

**Reader:** the lead agent, who reviews your branch and runs the live Muse check.
**Branch and worktree:** `git worktree add ../somapath-job10 -b job10-term-timetable s2-mathematics`. Use ports 3103 and 5275 (see Job 8 for the commands).

## What the teacher gets

A new **"Plan a term"** screen in the Uganda studio (reached from the Choose screen). The teacher picks a subject, class and term, the number of teaching weeks (default 12) and lessons per week (default from the syllabus periods, editable). Muse drafts a week-by-week scheme of work: for each week, the outcomes taught, a short lesson title for each, and one line on the activity. The teacher reviews and edits it, then prints it as an A4 landscape table or copies it. Each row has a **"Make a workbook"** button that opens the Choose screen on that outcome.

## What code must check (deterministic)

Muse plans; code checks the plan against the catalogue. Reject and explain (never silently fix):

- Every outcome ID is from the chosen class, subject and term in the catalogue. No invented outcomes.
- Every outcome of the term appears at least once; none appears in a week before its topic's earlier outcomes unless the catalogue order allows it (keep catalogue order within a topic).
- Each topic's lessons add up to its `plannedPeriods` (within ±10% when the teacher changed the weeks or lessons per week).
- No week has more lessons than lessons per week; weeks are numbered 1 to N with no gaps.
- Lesson titles and activity lines are short (title at most 60 characters, activity at most 160), British English, no URLs, no names of real people, no learner data.
- If Muse's plan fails, show the reasons and offer a **prepared plan** built by code alone (topics in catalogue order, periods spread evenly), labelled "Prepared plan".

## Build

- `shared/src`: the plan schema and a pure `checkTermPlan(plan, catalogue, settings)` returning issues; a pure `preparedTermPlan(...)`.
- `backend`: `planTerm` on `ModelClient` (mock returns the prepared plan labelled demo), a service and `POST /api/plans/term`; never log plan text.
- `frontend`: the screen, an editable table (titles and activity lines editable; outcomes and periods only by moving rows, re-checked on each change), print styles for an A4 landscape table, and the "Make a workbook" link.

## Acceptance tests (offline)

- `checkTermPlan` unit tests for each rule, including an invented outcome ID and a period total that is off.
- Backend tests with a fake meta client: accepted plan; rejected plan falls back to the prepared plan with reasons.
- Frontend test: generate, edit a title, the check re-runs, "Make a workbook" opens Choose on that outcome.
- `npm run check` passes; screenshots at 1280 and 390px.

## Rules

As Job 8: read `AGENTS.md` and the brief README; never touch `backend/.env`; **no paid Muse calls**; you write code and prompts, not lesson content; commit on your branch only; finish with a short report.
