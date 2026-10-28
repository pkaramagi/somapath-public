# Job 11: A one-lesson plan drafted by Muse

**Reader:** the lead agent, who reviews your branch and runs the live Muse check.
**Worktree and branch:** `git worktree add ../somapath-job11 -b job11-lesson-plan s2-mathematics`, then `npm install` in it. Ports 3104 (API) and 5276 (app):
`PORT=3104 FRONTEND_ORIGIN=http://127.0.0.1:5276 MODEL_PROVIDER=mock npm run dev -w backend` and `VITE_PORT=5276 VITE_BACKEND_PORT=3104 npm run dev -w frontend`.

## What the teacher gets

On the Uganda **Export** step, a third download beside the student workbook and answer key: **"Lesson plan (40 minutes)"**. In AI mode Muse drafts a plan for teaching the chosen outcome with *this* workbook; in demo mode a prepared plan built by code is used, labelled "Demo". The teacher previews it, can edit the text on screen, and downloads it as a one-page A4 PDF (teacher-only; it never goes into the student PDF).

## Shape of the plan (fixed by code, not by Muse)

Five stages in this order, with minutes that **code** assigns from the 40 minutes (Muse never sets times):

| Stage | Minutes | Muse writes |
|---|---|---|
| Starter | 5 | One question or quick task linking to what learners know (`guide.startingPoint` is a good source) |
| Teach | 10 | How the teacher explains the idea, using the workbook's own worked example |
| Guided practice | 10 | Which guided items to do together, by their section label (e.g. "Section A, questions 1 and 2") |
| Independent practice | 10 | Which short or extended items learners do alone, by section label |
| Plenary | 5 | One exit question and what to look for |

Plus: **Materials** (at most 5 short lines) and **Differentiation** (one line for learners who need support, one for those who finish early).

## What code must check (deterministic)

- Strict Zod schema; exactly the five stages in order; Materials ≤ 5; each text 10–400 characters.
- Every item reference ("Section B, question 3", "Section C: Item 1") must exist in the workbook (parse the references; reject the stage if one is invented).
- The outcome text in the header is the catalogue wording, filled in by code, never by Muse.
- No numbers in Muse's text except those that appear in the workbook item it refers to, and the minutes code assigned.
- No answers: reject a stage that contains any item's expected answer string.
- British English, no URLs, no names of real people, no learner names or data.
- A stage that fails keeps the prepared stage text, labelled with the reason (same pattern as `preparedPassages`).

## Build

- `shared/src/lesson-plan.ts`: schema, the fixed stage list and minutes, `checkLessonPlan(plan, workbook)` returning issues, and `preparedLessonPlan(workbook)` (pure; builds sensible stage text from the workbook: section labels, the guide's starting point and summary).
- `backend`: `draftLessonPlan` on `ModelClient` (mock → prepared plan with `demo: true`; meta → Muse with json_schema, `reasoning: 'minimal'`, no retries); `POST /api/lesson-plans` with the generation rate limit; a one-page A4 PDF renderer in `backend/src/adapters/pdf/` (`POST /api/lesson-plans/export`, requires `reviewed: true` like the workbook export). Never log plan text.
- `frontend/src/features/export/`: "Lesson plan" row in the Download panel with Preview (drawn with `PdfPages`), on-screen editing of each stage, and Download. Muse styling (`badge-muse`) on Muse-written stages. Controls at least 44px, text at least 14px.

## Acceptance tests (offline)

- `checkLessonPlan`: invented item reference, answer leak, wrong stage order, too many materials, each fails.
- Backend: fake meta client accepted; a stage with an invented reference keeps the prepared text and the reason; the PDF is exactly one A4 page for the default workbook.
- Frontend: Lesson plan row appears on Export; preview loads; an edit to a stage is sent in the export request.
- `npm run check` passes; screenshots of the Export step and the PDF at 1280 and 390px.

## Rules

Read `AGENTS.md` and `docs/agent-briefs/README.md` first. Never touch `backend/.env`. No paid Muse calls. You write code, prompts and tests, not lesson content (the prepared plan is built by code from the workbook). Commit on your branch only; do not push or merge. Finish with what you built, test results, and anything unsure.

**Overlap:** Job 8 edits `ActivityCard.tsx`; you should not need to. If you must touch `ExportStep.tsx` heavily, keep the change to adding a row.
