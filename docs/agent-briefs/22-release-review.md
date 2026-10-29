# Job 22: Release review before the Modal deployment

**Reader:** a helper agent doing a review job, and the lead agent and project owner who act on its report.
**Worktree and branch:** `git worktree add -c core.longpaths=true ../somapath-job22 -b job22-release-review s2-mathematics`, then `npm ci`. If the worktree fails with "Filename too long", run `git config --global core.longpaths true` first. Use ports 3122 and 5294. Run in demo mode only: set `MODEL_PROVIDER=mock` in your shell.

## Goal

Decide whether the `s2-mathematics` branch is ready to push and deploy to Modal, and say why. You **review and report; you do not fix**. The output is one report, `docs/reviews/2026-10-29-release-review.md`, committed on your branch, with a clear verdict:
- **Ready**;
- **Ready after these fixes** (with the list); or
- **Not ready** (with the blockers).

SomaPath is a Meta hackathon 2026 entry (deadline 4 November 2026, 9 PM ET), so rank findings by what matters before that date.

## Hard rules

- **Do not push, deploy, merge or run `modal deploy`.** Do not change code outside your report. If a fix is one obvious line, describe it in the report; do not make it.
- **Never open, print, copy or edit `backend/.env`.** It holds live keys. Do not print any environment variable whose name contains KEY or SECRET. To check settings, use `backend/.env.example` and `backend/src/config.ts`.
- **No paid model calls.** Keep `MODEL_PROVIDER=mock`, and do not run `backend/scripts/speaking-cards.ts`, `muse-probe.ts` or `zambia-pack-authoring.ts` live. Live behaviour is judged from code, tests and `docs/meta-api.md`.
- Do not stop servers or processes you did not start. Other agents and the owner may be running `npm run dev` on 3001 and 5173.
- Write in British English, plainly. Quote file paths with line numbers (`path/file.ts:123`) for every finding.

## Read first

- `AGENTS.md`: the non-negotiable rules, the current scope and the teaching rules. Every finding that breaks a non-negotiable is a blocker.
- `README.md`, `docs/architecture.md`, `docs/decisions.md` (newest entries last), `docs/hosting.md`, `docs/meta-api.md` and `docs/THIRD-PARTY.md`.
- `modal_app.py`, `Dockerfile`, `.dockerignore` and `docker-compose.yml`.
- `.agents/skills/testing-and-demo-readiness/SKILL.md`, which has the final checklist, and the area skills in `.agents/skills/` as needed.

## What to check

### 1. Build and tests
- `npm ci` and `npm run check` (typecheck, oxlint, Vitest in all three workspaces and the production build), from a clean worktree. Record the exact counts and every warning.
- `npm run build -w frontend`, then serve it as production does (see `docs/hosting.md`, `STATIC_DIR`). Load `/`, `/uganda` and `/zambia` directly, including a hard refresh on a deep link such as `/uganda/review`.

### 2. The app in a browser (demo mode)
Walk these paths at desktop width and at 390 px, and note console errors, broken controls, layout overflow and anything a first-time teacher would find confusing:
- **Uganda.** Follow the README's known-good path: Senior 3 → Mathematics → Term 2 → Business mathematics → Calculate hire purchase → Generate draft. Then on Check: show answers, tick each part and edit one question. On Print: sign off and download both PDFs. Then do one English outcome.
- **Term plan and Term test,** from the sidebar: draft, reorder, print one week, copy.
- **Zambia:**
  - one Nursery counting pack and one Reception English pack;
  - page through Check one page at a time, add a practice page for class and one for home, then remove one;
  - switch "Pictures in colour";
  - on Print, choose colour, then download the whole pack and one page.
- **The website:** Home (the carousel moves by itself and Pause works), About and Team. Switch country from the sidebar.

### 3. Correctness checks the tests may miss
- **Learners' copies:**
  - Open the PDFs. The learners' copy must contain no answers, working or scoring notes. Extract the text and search it.
  - The Zambia pages print one A4 page each, plus one per practice page.
- **Maths display:** `x^2`, fractions, bases (such as 121₅) and roots must show as maths on screen and in both PDFs, in every section, including Section A (Guided practice) and the "Learn the idea" page. Search the PDF text for a raw `^`.
- **Labels:**
  - Demo drafts are always labelled as demo.
  - A draft written on Baseten is labelled "open Muse model on Baseten".
  - Muse-written Zambia wording is labelled as written by Muse and reviewed.
- **Privacy:** no learner personal data is collected; prompts and replies are never logged in full. Check the logging calls (`request.log`, `logger`, `console`) in `backend/src`.

### 4. Architecture and code quality
- Do the boundaries hold?
  - Shared Zod schemas are the API contract.
  - Every model reply is parsed and checked, and never repaired.
  - Providers contain no topic branches.
  - The PDF and the screen use the same checked data.
- Check the Muse host logic in `backend/src/adapters/model-client/create-model-client.ts`: Meta first, Baseten as the backup only on service failures, with the draft labelled. Is the timeout budget sensible if Meta times out and Baseten then also runs? Name any user-visible delay.
- Look for:
  - dead code;
  - duplicated logic between `frontend` and `backend`;
  - very large files that hide bugs;
  - `any` or unchecked casts at boundaries;
  - error paths that lose a teacher's edits.
- Check accessibility: labels, focus after step changes, keyboard use of the carousel and the Zambia page tabs, and contrast.

### 5. Readiness for Modal
- **Secrets:** `modal_app.py` and `docs/hosting.md` must cover both live keys (`MODEL_API_KEY` for Meta, and `BASETEN_API_KEY` for the Baseten backup) through Modal secrets, with nothing in the image.
  - Confirm that `.dockerignore` excludes `backend/.env`, `docs/` (the copyrighted syllabus PDFs) and `node_modules`.
  - Confirm the image builds from a clean checkout. A local `docker build` is enough; do not deploy.
- **Production settings:** confirm the following against `backend/src/config.ts`:
  - `NODE_ENV=production`;
  - `FRONTEND_ORIGIN`;
  - `TRUST_PROXY`;
  - the rate limits;
  - `SHOW_UNVERIFIED_OBJECTIVES=false`.
- **Cold start and resources:** check the image size, the cold start (the curriculum JSON and the PDF fonts load at start), memory for PDF rendering, and the Modal timeout compared with the longest request. That request is a Meta timeout followed by a Baseten call.
- **Health:** check what `/api/health` returns in mock and in live configurations. Does it reveal anything it should not?
- **Licences:** OpenMoji (CC BY-SA 4.0) is credited on screen and in the PDFs. List the other third-party assets, with their licences.

### 6. Repository hygiene
- **Large and secret files:** check for secrets or keys anywhere in git history (`git log -p` searches for `api_key`, `Bearer`, `sk-`). Flag large binaries added to the repository.
- **Long paths:** some paths under `docs/curriculum/sources/` are longer than Windows allows by default. Say whether they should be shortened before the repository goes public.
- **Docs that disagree with the code:** check step names, counts (Zambia has 30 packs: 15 Nursery and 15 Reception) and the commands.

## The report

Use this structure in `docs/reviews/2026-10-29-release-review.md`:

1. **Verdict** in one line, then three to five sentences on why.
2. **Blockers:** must fix before pushing or deploying.
3. **Should fix before 4 November:** real problems, but not blockers.
4. **Can wait:** polish and longer-term architecture.
5. **What was checked:** commands with their results and counts, the browser paths walked, screenshots (save them under `docs/reviews/2026-10-29/`), and what was *not* checked and why (for example, live Muse calls).
6. **Modal deployment checklist:** the exact steps and settings to use, including both secrets, ready for the owner to follow.

For every finding, give:
- the severity (blocker, should fix or can wait);
- where it is (`path:line`, or the screen and the steps to reproduce it);
- what happens and why it matters to a teacher or to the deployment;
- the smallest fix.

Separate what you saw happen from what you infer from code. Do not pad the report: if an area is fine, say so in one line.

When you finish, commit only the report and its screenshots on `job22-release-review`, and stop. Do not push. The lead will read the report and decide.
