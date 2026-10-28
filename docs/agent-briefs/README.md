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
| 9 | Local-language key words and parent page (code) | [09-local-language.md](09-local-language.md) | Branch `job9-local-language` |
| 10 | A term timetable (scheme of work) drafted by Muse (code) | [10-term-timetable.md](10-term-timetable.md) | Branch `job10-term-timetable` |

**Jobs 8 to 10 are code jobs.** For them, ground rule 3 is replaced: change only the files the brief needs, in your own worktree and branch; the lead reviews and merges. They can run in parallel. Muse writes all content; helper agents write code, prompts and tests only.

Jobs 1, 2, 4, 5 and 6 can start at once. Job 3 is best started after a first pass of jobs 1 and 2, but can begin from the syllabus and the NCDC sample items.

## Ground rules for every helper agent

1. Read `AGENTS.md` first. Its non-negotiable rules apply to you.
2. Work on your **own branch**, made from `s2-mathematics` (`git switch -c <job-name> s2-mathematics`). Do not commit to `s2-mathematics` or `master`, and do not push unless the owner asks.
3. Change **only the files your brief names**. Do not edit `backend/src`, `shared/src` or `frontend/src`; the lead agent owns the code. Report code problems in your output instead.
4. **No paid Muse calls**, and no API keys in any file or log. The app's demo mode needs no key. **Never create, overwrite, edit or delete `backend/.env`** (it may hold the owner's key); set `MODEL_PROVIDER=mock` in your shell instead. Work in your own git worktree, use your own ports, and never stop servers you did not start.
5. Third-party papers and notes are for learning style only: never copy their items, passages or stories into app content, data or demos. Keep the repository private.
6. Use the exact wording of official sources and record page references (printed page and PDF page). Never invent outcomes, sources, marks or approval claims.
7. Write for the reader named in your brief, in plain English. Finish with a short summary: what you did, what you are unsure about, and what the lead must decide.
