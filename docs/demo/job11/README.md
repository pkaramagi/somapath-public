# Job 11 verification

Branch: `job11-lesson-plan`, based on `s2-mathematics`.

`npm run check` passes: 165 shared, 519 backend and 50 frontend tests (734 total), plus typecheck, lint and production build. Existing registry lint warning and bundle-size warning remain. Acceptance tests cover invented references, answer leaks, stage order, materials limit, fake Meta acceptance, prepared-stage retention with reason, one A4 page, export review, rate limits, the Export row, PDF preview and edited export requests. Transport tests verify minimal reasoning, JSON schema and zero retries.

Screenshots from the actual mock app on API 3104 / app 5276:

- `export-1280.png`, `export-390.png`: Export step before opening the plan.
- `lesson-editor-1280.png`, `lesson-editor-390.png`: editable plan and real PDF preview.
- `pdf-1280.png`, `pdf-390.png`: PDF preview crops at the corresponding viewport widths.
- `lesson-plan-reviewed.pdf`: teacher-reviewed download after editing Starter in the browser.

Reproduce from the worktree root with `python docs/demo/job11/capture.py` and the two mock servers running. Uses the locally installed Python Playwright package; no app dependency was added. The browser check asserts no horizontal overflow at 390px.

No paid Muse calls. No changes to `backend/.env`. The owner must run the live Muse check. Wording and name checks are conservative heuristics: unfamiliar capitalised terminology may keep prepared text, and British spelling coverage is not exhaustive.
