# Job 14: The hackathon demo video, recorded by script

**Reader:** the owner (who submits the video) and the lead agent (who checks it).
**Worktree and branch:** `git worktree add ../somapath-job14 -b job14-demo-video s2-mathematics`, then `npm install`. Ports 3107 and 5279. Install tools you need in the worktree only (Playwright is available as `playwright-core` with Microsoft Edge at `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`; for ffmpeg use a portable copy outside the repository).

## Goal

A **2 minute 30 second** screen-recorded demo, 1920×1080, with burned-in captions and no voice needed, that shows a judge in Meta's Global AI Developer Hackathon (Indie track: creativity, technical ambition, whether it works) what SomaPath does and **what Muse does in it**. Plus the caption script as text, so the owner can record a voice-over if they want.

## Story (keep to this order and roughly these times)

1. **0:00–0:15. The problem.** Title card: "Teachers in Uganda and Zambia spend evenings writing practice from the syllabus." Then the landing page.
2. **0:15–0:45. Uganda maths.** Start in Uganda, choose S1 Mathematics, Number Bases, "Convert between bases", Standard lesson, Generate. Show the draft opening at once and the cards marked "Muse writing…" turning into "Written by Muse" (this needs AI mode; see below).
3. **0:45–1:10. Muse writes, code checks.** Show answers: the worked solution and proposed scoring; caption "Muse wrote the story and numbers. SomaPath calculated every answer."
4. **1:10–1:25. Past paper.** Start from a past paper with `docs/demo/sample-test-page.jpg`; show the matched outcomes.
5. **1:25–1:50. Zambia early years.** Nursery, "Counting fruit in Chipata", the picture sheet image, the parent page, "Download the whole pack".
6. **1:50–2:15. Export.** Both PDFs: the student workbook (no answers) and the answer key.
7. **2:15–2:30. Close.** "Muse writes. Code checks. You print." plus the repository name.

## How to record

- Write `scripts/demo/record-demo.mjs` (in your worktree) with Playwright: a fixed viewport of 1920×1080, `recordVideo`, slow and readable pacing (each caption on screen at least 3 seconds), a visible cursor (inject a small dot that follows the mouse), and smooth scrolling.
- **Mode:** record a full pass in **demo mode** (no key, no cost) first. For the Muse parts, the lead will run your script once in AI mode with the owner's approval; make the script take `--mode=demo|ai`. **Do not run it in AI mode yourself.**
- Captions: write them in `docs/demo/VIDEO-CAPTIONS.md` (time, caption text) and burn them in with ffmpeg (`subtitles` filter from an `.srt` you generate). Large, high-contrast text (white on a dark band, at least 40px at 1080p).
- Output to `docs/demo/out/` (add it to `.gitignore`; do not commit video files). Commit the script, the captions, the `.srt` generator and a short `docs/demo/RECORDING.md` on how to run it.

## Acceptance

- One MP4 under 3 minutes and under 100 MB; captions readable on a phone; no personal data, no API key, no browser chrome showing a private URL.
- A demo-mode recording exists and plays end to end. The lead checks it before anyone records the AI-mode version.

## Rules

Read `AGENTS.md` and `docs/agent-briefs/README.md`. Never touch `backend/.env`. No paid Muse calls (demo mode only). Do not edit app code; if the app misbehaves on camera, report it. Commit on your branch only.
