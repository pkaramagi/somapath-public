# Job 18: Submission pack and repository readiness

**Reader:** the owner (who submits) and the lead agent (who checks).
**Worktree and branch:** `git worktree add ../somapath-job18 -b job18-submission s2-mathematics`, then `npm install`. Ports 3110 and 5282, demo mode.

## Goal

Everything the hackathon submission needs except the video (Job 14), and a check of whether the repository is safe to make public if the rules require it. Submission deadline: **4 November 2026, 9 PM ET**.

## Tasks

1. **Rules check.** Find and read the official Meta Global AI Developer Hackathon 2026 submission rules (Indie track). List every required item (repository access, video length, description length, team details, licence, use of Meta models) in `docs/hackathon/SUBMISSION-CHECKLIST.md` with the source link and a status for each. If you cannot reach the rules, say so; do not guess.
2. **Facts sweep.** The app changed a lot today. Grep `README.md`, `docs/hackathon.md`, `docs/landing/index.html` and `docs/demo/*.md` for counts and claims and correct them against the code and catalogue: number of outcomes per class and subject, Zambia packs (24: 15 Nursery, 9 Reception), what Muse does (stories, extended items, English items, past paper, wording check, all Zambia wording), demo and AI modes. List each change in your report. **Do not invent numbers**: count them with a script from `backend/data/curriculum/` and `shared/src/practice-objectives.ts`.
3. **Screenshots.** Fresh screenshots of the new design at 1280×800 and 390×844: welcome, Uganda Choose, Uganda Review (answers on), Export, Zambia Choose, Zambia Review with the picture sheet. Save to `docs/demo/screenshots/` with clear names, replacing outdated ones.
4. **Project description** for the submission form: a 50-word, a 150-word and a 300-word version in `docs/hackathon/DESCRIPTION.md`. Plain English, British spelling, specific about what Muse does and what code checks, no claims we cannot back up (no "official", no "approved by NCDC").
5. **Public-readiness check** (do not change visibility; report only):
   - list files in Git that must not be public: third-party exam papers and notes under `docs/uganda/`, any copyrighted syllabus PDFs, anything with a key or personal data;
   - run a secret scan over the history (`gitleaks` or `trufflehog`, installed outside the repo) and report findings without printing the secrets;
   - check the licence situation (is there a LICENSE file; what would be needed).
   Write `docs/hackathon/PUBLIC-READINESS.md` with what must move out before the repository can be public, and the exact commands the owner could run.

## Rules

Read `AGENTS.md` and `docs/agent-briefs/README.md`. No paid calls; never touch `backend/.env`; do not edit app code. Never print a key, even partly. Commit on your branch only; the owner decides what to publish.
