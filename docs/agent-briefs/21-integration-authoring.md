# Job 21: Muse writes the Situation of Integration (code)

> **On hold (owner, 2026-10-28): do not start this job.** Job 20 goes ahead alone; this brief is kept for later.

**Reader:** a helper agent doing a code job, and the lead agent who reviews and merges it.
**Worktree and branch:** `git worktree add ../somapath-job21 -b job21-integration-authoring s2-mathematics`, then `npm install`. Ports 3113 and 5285, demo mode (`MODEL_PROVIDER=mock`, set in your shell only).

## Goal

Today a Situation of Integration is a fixed template per topic in `backend/src/content/integration.ts`, and Muse only rewords its scenario. We want Muse to **write the whole task**:

- the scenario;
- the Support and Resources lines;
- the Task;
- the numbers the task depends on.

The studio still calculates every checkable value, writes the expected-solution guide and keeps the C1–C4 rubric structure. Muse writes; code checks. A refused task keeps the prepared one, with a label.

This is the same pattern Muse already uses for extended items. Copy it closely rather than inventing a new one.

## Read first

- `AGENTS.md`: the non-negotiables, the teaching approach and the paragraph on sections. A Situation of Integration has a scenario, support, resources, a task and a C1–C4 rubric. Marks and rubrics are proposals, never an official scheme. Also read `docs/agent-briefs/README.md`.
- **How Muse writes extended items** (your model): `backend/src/adapters/model-client/item-authoring.ts` and its tests. Note especially:
  - each checkable part is given as `task` data in the outcome's own skill schema (`authoringSchemaFor`), and the studio calculates the answer with `calculateMathTask`;
  - the closing decision is a part reference, a comparison and a threshold, from which code writes the guide;
  - the refusal rules: numbers missing from the story, method hints, gendered job titles, directions between real towns, a decision within 10% of its threshold, a story that states one of its own answers, and a command ending with "?".
- **The integration content now:**
  - `backend/src/content/integration.ts` (`IntegrationItem`: title, scenario, support, resources, task, guide, indicators);
  - `shared/src/workbook.ts` (`IntegrationSchema`, `RUBRIC_CRITERIA`, `RUBRIC_MARKS`);
  - `shared/src/workbook-checks.ts`;
  - the rubric rendering in `backend/src/adapters/pdf/`.
- **How the call is wired:** in `backend/src/adapters/model-client/meta-model-client.ts`, `generateWorkbookDraft` runs the rewording and item-authoring calls in parallel. Integration should run in the same parallel call set, either as a third call or by extending the item-authoring call, whichever keeps latency and tokens lower. Explain your choice.
- `docs/curriculum/S1-QUESTION-STYLE-REVIEW.md` (the teacher-guide integration examples) and `docs/curriculum/UGANDA-PAPER-STYLE.md`.

## What to build

1. **Schema for a Muse-written integration task.**
   - The text fields: title, scenario, support, resources and task, each within the existing content limits.
   - One to three **checkable steps**, each with a short label and `task` data in the outcome's skill schema, exactly as extended-item parts are.
   - An optional **decision** in the same form as the extended-item decision (part reference, comparison, threshold, `ifMet`, `ifNotMet`).
   - **Indicators** for C1 to C3: one or two short lines each, describing what a good response shows, without the answers. C4 (excellence) stays a fixed line from code.
   - Unknown fields are rejected.
2. **Checks, before any of it is accepted.** Reuse the extended-item rules, and add these:
   - every number that a step or the decision needs is in the scenario;
   - Support and Resources give no method and no answer (`hasMethodHint`, and no calculated value appears in them);
   - the task asks for a product (a plan, a timetable, a budget, a recommendation, a letter) and ends with what the learner must decide or advise;
   - no indicator states a calculated value;
   - the scenario sets a Ugandan setting with fictional named people and uses the varied places rule;
   - British spelling, no URLs, no learner data, no real people or brands.
3. **Build.** The studio calculates each step, then writes the teacher guide from the calculated values, in the same layout as the current guides: each step with its working and units, then the decision.
   - The rubric keeps `RUBRIC_CRITERIA` and `RUBRIC_MARKS`, with Muse's indicators where they passed and the prepared indicators where they did not.
   - The item is labelled as written by Muse, like `museItems`.
4. **Fallback.** Any broken rule keeps the prepared integration item and records the rule in `preparedPassages` or the kept list, as the extended items do. Never repair Muse's text.
5. **Prompt.**
   - Add the rules to the authoring prompt in plain English. Send the prepared integration item only as an `exampleOnly`, so Muse sees the shape without copying it.
   - Bump `PROMPT_VERSION` in `backend/src/config.ts`. It is `workbook_sections_v16` now.
   - Keep minimal reasoning, zero retries and a bounded token budget.
6. **Review screen.** No new controls are needed. A Muse-written integration card shows the existing Muse badge and line, for example "Muse wrote this Situation of Integration; the studio calculated the guide", and New version regenerates just that card through `focus`, as now.
7. **Docs.** Add an entry to `docs/decisions.md`, update the paragraph in `AGENTS.md` that lists what Muse writes, add a short section to `docs/architecture.md`, and add a note to `docs/meta-api.md` that no live call was made.

## Tests (offline only)

- Accept a good fake reply. Confirm the studio's calculated values appear in the guide, and that Muse's text appears unchanged.
- Refuse, and keep the prepared item for, each of these: a missing number; a method hint in Support; a calculated value in Resources or an indicator; a task with no decision or product; a gendered title; directions between real towns; a story that states its own answer; a command ending with "?"; an unknown field.
- A malformed reply keeps the prepared item and does not fail the whole draft.
- The student PDF shows the scenario, support, resources and task, and never the guide. The answer key shows the guide and the rubric with "Proposed classroom rubric, not an official marking scheme".
- Every topic with an integration builder still produces a prepared item that passes the checks. Use a loop over the outcomes, as the existing integration tests do.
- `npm run check` passes.

## Output

- Branch `job21-integration-authoring`.
- `docs/demo/job21/`: screenshots of Review at 1280 and 390, with a fake Muse-written integration task and answers on, plus the student and answer-key PDFs, all in demo mode with a fake reply.
- A short report: what changed, the prompt text, which rules refused what in your tests, and what the lead must check live. Two live calls are enough: one S1 and one S3 outcome.

## Rules

- Read `AGENTS.md` and `docs/agent-briefs/README.md` first.
- **No paid Muse calls.** The lead runs the live check.
- Never create, overwrite, edit or delete `backend/.env`. Never print a key.
- **You do not write teaching content.** Muse writes it, and the existing prepared templates stay the fallback. Your test fixtures must be obviously fake (for example "Test person A at Test place").
- No learner personal data. British English in every string.
- Commit on your branch only. Do not push, and stop only the servers you started.
- **Overlap:** Job 20 also changes the model-client port and both clients. Keep your changes there small. You may touch `item-authoring.ts`. Job 19 touches the Zambia authoring and the maths diagrams, so leave those alone.
