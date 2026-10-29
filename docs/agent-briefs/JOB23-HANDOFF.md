# Job 23 hand-off: phase 1 (drawn and counted take-home scenes)

Written by the lead after review. The Job 23 agent built phase 1 offline but left it uncommitted, without this note, because it had no live key (it correctly did not open `backend/.env`).

## What was built
- `backend/src/adapters/image-client/`: Muse Image (`muse-image-1.0`, Responses API, PNG requested, web search and shell off) and SAM 3.1 (streamed, with confidence) clients; a strict SSE and box parser; `print-image.ts` (sharp: at most 1200 px, greyscale palette PNG, at most 250 KB); a mock client for demo mode.
- `backend/src/services/draw-zambia-ece-scene.ts`: the prompt from checked pack data only (`zambia_ece_picture_v1`); up to 2 drawings; accepted only on an exact count, every confidence at least 0.5, overlap at most 20%, and no person or text found; otherwise the studio-drawn scene is kept, with a plain reason.
- `backend/src/services/scene-signature.ts`: HMAC signature over the image hash, the pack context and the counts; re-checked on preview and export; a failure prints the studio-drawn scene. `SCENE_SIGNING_SECRET` is required in production when a Meta key is set (in development a random one is made at start, so pictures do not survive a restart).
- `shared/src/scene-picture.ts` (schema and limits), `parentTakeHome.picture` on the pack, the take-home PDF printing the picture with a credit line, and `ScenePictureControls.tsx` on Check (AI mode only).

## Lead's review fixes (29 October)
1. **Parser:** live SAM masks contain `<` and `>`, and the text ends with a newline, so every real non-empty reply was refused. The mask is now read up to the `|>` before the next record or the end, and trailing whitespace is ignored. A real reply is the test fixture (`sam-live-reply.test-data.txt`).
2. **SAM word:** SAM found 0 "mango" in clean line art but every mango as "fruit". `countObjects` tries the picture's name, then its group (`food` → fruit, `animal` → animal), still requiring the exact count.
3. Removed an unused duplicate signature module (`picture-signature.ts`).

## Live results
See `docs/meta-api.md` (Job 23 section). Run 2: **8 of 10 accepted first time**, all 8 correct by eye; the 2 refusals had the wrong number drawn (8 and 9 for 7). Contact sheet: `docs/agent-briefs/assets/job23/run2-contact-sheet.png`. Used: 20 Muse Image and 63 SAM calls, about US$0.36.

## Known limits
- A group word ("fruit") would also count other fruit if Muse Image drew some, which can only cause a refusal (count too high), not a wrong acceptance, unless SAM also misses a real object. No such case was seen.
- One drawing took up to 25 s; two attempts plus checks can take about a minute.
- Pictures are only for counting packs' take-home assignments in AI mode.
- **For Modal:** add `SCENE_SIGNING_SECRET` (32+ random characters) to the `somapath` secret, or the server refuses to start in production with a Meta key.

## Not done
Phase 2 (Uganda guided-story and speaking-card pictures) has not started; it waits for the lead's go-ahead.
