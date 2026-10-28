# Job 10 handoff

Branch: `job10-term-timetable`, based on `s2-mathematics`. Worktree: `D:\projects\somapath-job10`. Do not push or merge this branch as part of this job.

Built a term planner with shared schemas/checks and a prepared allocation, a rate-limited `/api/plans/term` endpoint, mock and Meta adapter methods, editable and movable period rows, review-gated copy/landscape printing, safe fallback offers and exact-outcome workbook navigation. Session storage retains edits and provenance. No lesson content was written for this feature; demo/prepared rows contain source topic labels and blank activity lines.

Screenshots from the actual mock app:

- [1280px setup and draft](term-plan-1280.png)
- [1280px table](term-plan-table-1280.png)
- [390px setup](term-plan-390.png)
- [390px table](term-plan-table-390.png)

Browser verification checks title rejection/recovery, human-review gating, exact-outcome navigation, zero horizontal overflow at both widths and no browser errors. A local browser print is inspected for A4 landscape size, repeated headings and whole rows; intermediate PDFs/renders stay in ignored `tmp/job10/`.

Offline verification: `npm run check` passes (typecheck, lint, 173 shared tests, 518 backend tests, 51 frontend tests, production build). The existing `registry.ts` lint warning and Vite bundle-size warning remain non-blocking. Tests include an unavailable-practice outcome opening exactly in Choose, plus fallback offers retaining prior edits until acceptance.

Run locally in PowerShell (two terminals, from this worktree):

```powershell
$env:MODEL_PROVIDER='mock'; $env:MODEL_API_KEY=''; $env:PORT='3103'; $env:FRONTEND_ORIGIN='http://127.0.0.1:5275'; npm run dev -w backend
$env:VITE_PORT='5275'; $env:VITE_BACKEND_PORT='3103'; npm run dev -w frontend
```

Open `http://127.0.0.1:5275`, choose Uganda, then **Plan a term**. Neither command creates or changes `backend/.env`. Use **Mathematics / Senior 1 / Term 1 / 12 weeks / 5 lessons per week** as the known mock case. It allocates 60 periods to 18 available outcomes and labels the 10 missing source outcomes clearly.

Lead review needed: the live Muse check (not run; no paid calls), language/name guard limits, teaching quality and large-term output caps. The catalogue lacks an explicit weekly lesson field; the derived default is explained in the UI. A term with unknown periods, no verified outcomes for a topic or insufficient timetable capacity is blocked before generation. Some verified English outcomes have no workbook practice yet; their links open the exact outcome in Choose with generation disabled and an explanation.
