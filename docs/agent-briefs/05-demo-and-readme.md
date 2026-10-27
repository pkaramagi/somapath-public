# Job 5: Hackathon README, screenshots and demo script

**Goal.** Prepare what the hackathon judges will read and watch. SomaPath is in the Indie Developer track, judged on creativity, technical ambition and whether it works. Read `docs/hackathon.md`, `README.md` and `AGENTS.md` first.

**Run the app in demo mode (no key).** Work in your own worktree. **Never create, copy over, edit or delete `backend/.env`** — it may hold the owner's API key. Instead start the API with the variable set in your shell, on ports nobody else uses: in `backend/`, `MODEL_PROVIDER=mock PORT=3101 node --import tsx src/server.ts`, and in `frontend/`, `npx vite --port 5201` with the API proxy pointed at 3101 (or ask the lead for a demo instance). Do not stop processes you did not start. Demo mode does not show Muse-written items; describe those from `docs/hackathon.md` and leave a placeholder where the lead will record live Muse screens.

**Do this.**
1. Take clear screenshots at desktop width and at 360 px: choosing a class and outcome; a draft with an extended "Item" and its "Advise …" part; answers and the scoring table; the export step; one page of each PDF (student workbook and answer key). Save them in `docs/demo/screenshots/`.
2. Write `docs/demo/VIDEO-SCRIPT.md`: a 3-minute script following one teacher (for example in Kabale), with what to click, say and show at each step, matching the demo script in `docs/hackathon.md`. Mark the live Muse moments: "Written by Muse" items, past paper → outcomes, local context, wording review.
3. Write `docs/demo/README-JUDGES.md` for the lead to merge into `README.md`: what SomaPath is and who it is for, how to run it in demo mode in under five minutes, and how Muse is used ("Muse writes, code checks").

Do not claim official approval, official marks or accuracy beyond what `docs/hackathon.md` states.

**Files you may change:** `docs/demo/**`.

**Reader:** the hackathon judges.
