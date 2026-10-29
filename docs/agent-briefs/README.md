# Briefs for helper agents

SomaPath has two subjects: **Mathematics** (built) and **English** (starting now). The lead agent works on the app code. Helper agents take the jobs below, which produce data, studies, specifications and reviews that the lead then builds on.

| # | Job | Brief | Main output |
|---|---|---|---|
| 1 | English curriculum catalogue (S1–S4) | [01-english-catalogue.md](01-english-catalogue.md) | Verified English themes, topics and outcomes, as catalogue JSON |
| 2 | English assessment style study | [02-english-style-study.md](02-english-style-study.md) | `docs/curriculum/ENGLISH-PAPER-STYLE.md` |
| 3 | English item types and how to check them | [03-english-item-design.md](03-english-item-design.md) | `docs/curriculum/ENGLISH-ITEM-DESIGN.md` |
| 4 | Maths drafts: teacher review | [04-maths-teacher-review.md](04-maths-teacher-review.md) | `docs/reviews/MATHS-DRAFT-REVIEW.md` |
| 5 | Hackathon README, screenshots and demo script | [05-demo-and-readme.md](05-demo-and-readme.md) | Screenshots, `docs/demo/VIDEO-SCRIPT.md`, `docs/demo/README-JUDGES.md` |
| 6 | Interface and accessibility review | [06-ui-review.md](06-ui-review.md) | `docs/reviews/UI-REVIEW.md` |
| 7 | More English outcomes: sort, rank and write content | [07-english-expansion.md](07-english-expansion.md) | `docs/curriculum/ENGLISH-COVERAGE.md`, new banks |
| 8 | Easier and Harder versions of an extended item (code) | [08-easier-harder-item.md](08-easier-harder-item.md) | Branch `job8-easier-harder` |
| 10 | A term timetable (scheme of work) drafted by Muse (code) | [10-term-timetable.md](10-term-timetable.md) | Branch `job10-term-timetable` |
| 11 | One-lesson plan drafted by Muse (code) | [11-lesson-plan.md](11-lesson-plan.md) | Branch `job11-lesson-plan` |
| 12 | "Common mistake" notes in the maths answer key (code) | [12-common-mistakes.md](12-common-mistakes.md) | Branch `job12-common-mistakes` |
| 13 | English speaking cards (code; no content) | [13-speaking-cards.md](13-speaking-cards.md) | Branch `job13-speaking-cards` |
| 14 | Hackathon demo video, recorded by script | [14-demo-video.md](14-demo-video.md) | `scripts/demo/`, `docs/demo/VIDEO-CAPTIONS.md` |
| 15 | Print quality check of every PDF (review) | [15-print-qa.md](15-print-qa.md) | `docs/reviews/PRINT-QA.md` |
| 16 | Accessibility and phone audit (review) | [16-accessibility-audit.md](16-accessibility-audit.md) | `docs/reviews/A11Y-AUDIT.md` |
| 17 | Local load test (review) | [17-load-test.md](17-load-test.md) | `docs/reviews/LOAD-TEST.md` |
| 18 | Submission pack and repository readiness | [18-submission-pack.md](18-submission-pack.md) | `docs/hackathon/*.md`, screenshots |
| 19 | Muse chooses the pictures; code draws and checks them (code) | [19-muse-picture-scenes.md](19-muse-picture-scenes.md) | Branch `job19-picture-scenes` |
| 20 | End-of-term test: Muse plans the paper, the studio builds and checks it (code) | [20-term-test-builder.md](20-term-test-builder.md) | Branch `job20-term-test` |
| 21 | **On hold (owner, 2026-10-28): do not start.** Muse writes the Situation of Integration; the studio calculates the guide (code) | [21-integration-authoring.md](21-integration-authoring.md) | Branch `job21-integration-authoring` |
| 22 | Release review before the Modal deployment: test, check errors and architecture, report a verdict (review only, no fixes) | [22-release-review.md](22-release-review.md) | Branch `job22-release-review` |
| 23 | Muse Image draws pictures, SAM 3.1 checks them: phase 1 Zambia take-home colouring scene; phase 2 Uganda guided-story and speaking-card pictures (code) | [23-drawn-and-counted-scenes.md](23-drawn-and-counted-scenes.md) | Branch `job23-drawn-scenes` |
| 24 | Job 22's release fixes, page numbers on every PDF, reordering questions, and visible checks (the "What the studio checked" receipt and "What the checks caught") (code). Due Friday 30 October | [24-release-fixes-and-visible-checks.md](24-release-fixes-and-visible-checks.md) | Branch `job24-release-fixes` |
| 25 | Final UI and UX review before shipping: walk every screen at 1280 and 360 px, fix small UI problems, test, report a ship verdict. Due Friday 30 October | [25-final-ui-review.md](25-final-ui-review.md) | Branch `job25-final-ui`, `docs/reviews/2026-10-30-final-ui-review.md` |

**Jobs 8, 10, 11, 12 and 13 are code jobs** (Job 9, local language, was dropped on 2026-10-28). For them, ground rule 3 is replaced: change only the files the brief needs, in your own worktree and branch; the lead reviews and merges. Muse writes all content; helper agents write code, prompts and tests only.

**Jobs 14 to 18 are review, recording and documentation jobs**: they do not edit app code.

**Ports** (so agents never collide): job 8 → 3101/5273, 10 → 3103/5275, 11 → 3104/5276, 13 → 3105/5277, 12 → 3106/5278, 14 → 3107/5279, 16 → 3108/5280, 17 → 3109, 18 → 3110/5282, 19 → 3111/5283, 20 → 3112/5284, 21 → 3113/5285. The owner's own app uses 3001/5173: never stop it.

**Overlaps to know about:** jobs 8 and 12 both touch `ActivityCard.tsx` (12 only its `Answer` component); job 11 adds a row to `ExportStep.tsx`; job 13 touches the English builder and authoring. The lead merges in the order they finish and resolves conflicts.

Jobs 1, 2, 4, 5 and 6 can start at once. Job 3 is best started after a first pass of jobs 1 and 2, but can begin from the syllabus and the NCDC sample items.

## Ground rules for every helper agent

1. Read `AGENTS.md` first. Its non-negotiable rules apply to you.
2. Work on your **own branch**, made from `s2-mathematics` (`git switch -c <job-name> s2-mathematics`). Do not commit to `s2-mathematics` or `master`, and do not push unless the owner asks.
3. Change **only the files your brief names**. Do not edit `backend/src`, `shared/src` or `frontend/src`; the lead agent owns the code. Report code problems in your output instead.
4. **No paid Muse calls**, and no API keys in any file or log. The app's demo mode needs no key. **Never create, overwrite, edit or delete `backend/.env`** (it may hold the owner's key); set `MODEL_PROVIDER=mock` in your shell instead. Work in your own git worktree, use your own ports, and never stop servers you did not start.
5. Third-party papers and notes are for learning style only: never copy their items, passages or stories into app content, data or demos. Keep the repository private.
6. Use the exact wording of official sources and record page references (printed page and PDF page). Never invent outcomes, sources, marks or approval claims.
7. Write for the reader named in your brief, in plain English. Finish with a short summary: what you did, what you are unsure about, and what the lead must decide.
