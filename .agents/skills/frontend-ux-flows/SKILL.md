---
name: frontend-ux-flows
description: Screen flow, state machine, editing behavior, error recovery, and download handling for the AI Workbook Studio frontend. Use this whenever building or changing the main workbook journey (choose objective, generate, review, edit, preview, export), form behavior, loading and retry logic, unsaved-edit protection, or low-bandwidth behavior — even if the request is just "wire up the frontend" or "connect it to the API".
---

# Frontend UX Flows Skill

Works with `frontend-components` (building blocks), `ui-design-system` (looks), and `frontend-architecture` (where code lives).

## The one journey
1. **Choose** a stage, topic, and verified objective.
2. **Configure** activity count, difficulty, language, print style.
3. **Generate** (server call).
4. **Review** the validation summary and activities.
5. **Edit** text, reorder, regenerate one activity.
6. **Preview** the A4 pages.
7. **Export** the student workbook and, separately, the answer key.

Protect this path above everything else. Optional features never block it.

## Model the flow as an explicit state machine
Avoid piles of booleans (`isLoading`, `hasError`, `isDone`). Use one discriminated union so impossible states cannot exist:

```ts
type Session =
  | { phase: 'choosing' }
  | { phase: 'generating'; request: GenerateRequest; startedAt: number }
  | { phase: 'reviewing'; workbook: Workbook; validation: ValidationResult; dirty: boolean }
  | { phase: 'failed'; error: UserFacingError; lastRequest: GenerateRequest; keptWorkbook?: Workbook }
  | { phase: 'exporting'; workbook: Workbook; kind: 'student' | 'answer-key' };
```
Drive it with `useReducer`. Components receive the slice they need through props.

## Rules per step
- **Choose:** only verified objectives are selectable by default. Show the source reference beside the objective. Send the objective **ID**, never a display label.
- **Generate:** disable the button while running and show progress text that says what is happening. Support cancel with `AbortController`. Show an honest elapsed state; do not fake a percentage.
- **Review:** show hard errors before warnings. Each issue links to the activity and question it concerns. Never auto-correct a wrong answer; show the check's reasoning and let the teacher decide.
- **Edit:** edits apply to local state immediately. Mark edited fields with the "Edited by you" label. Re-run local checks cheaply (the same Zod schema and arithmetic checks, if shared) when text changes, or require re-validation before export.
- **Regenerate one activity:** replace only that activity; keep all others and all edits. Offer undo for the replaced activity.
- **Export:** send the current edited workbook to the server, receive a `Blob`, and trigger a download with a clear filename (`workbook-p1-counting-student.pdf`, `workbook-p1-counting-answer-key.pdf`). Revoke object URLs afterwards. Never put answers in the student file.

## Error recovery
- Map server errors to user-facing messages in one place (`lib/errors.ts`): invalid input, objective not found, model unavailable/rate limited, model output rejected, export failed, network down.
- A failed generation or export **never discards the user's edits**. Keep `keptWorkbook` and offer "Try again".
- Warn before leaving or starting over when `dirty` is true (`beforeunload` for tab close, a confirm step in the UI for "Start over").
- Persist the in-progress workbook to `sessionStorage` (wrapped in try/catch) so an accidental refresh on a flaky mobile connection does not lose work.

## Low-bandwidth and low-end device behavior
- Keep the initial bundle small: lazy-load the PDF/preview module with `React.lazy`; no heavy UI kits, no icon packs imported wholesale.
- Self-hosted fonts only, with `font-display: swap`.
- Treat the network as unreliable: timeouts, retry for idempotent GETs only, never double-submit generation (disable and debounce).
- Test at a throttled "slow 4G" profile and at 360px width.

## Forms
- Validate on blur and on submit with the same Zod schema as the API. Show messages next to the field and in a summary.
- Defaults must produce a valid request so a first-time user can click "Generate" immediately.
- Keep the form usable with the keyboard alone, in logical tab order.

## Microcopy
- Buttons name the action ("Generate activities", "Download answer key"). Toasts reuse the same verb ("Answer key downloaded").
- Errors: what happened, what to do next. No jargon ("schema", "422"), no apologies, no blame.

## Definition of done
- Every phase has a designed screen: empty, loading, success, error.
- Edits survive an API failure and a page refresh.
- Student and answer-key downloads are separate and correct.
- A keyboard-only run-through of the whole journey works.
