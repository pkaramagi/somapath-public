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


---

# Job 23 hand-off: phase 2 (Uganda guided-story and speaking-card pictures)

Built on `job23b-story-pictures` from `s2-mathematics` (`c428f56`), preserving both of the lead's phase 1 review fixes (real SAM masks with `<` and `>` and trailing whitespace, and noun-then-group SAM queries).

## What was built
1. **Shared contracts and deterministic checks (`shared/src/scene-picture.ts`, `shared/src/workbook.ts`, `shared/src/workbook-checks.ts`):**
   - `STORY_SCENE_PROMPT_VERSION = 'uganda_story_picture_v1'`, `StorySceneDescriptionSchema` (`setting`, `place`, `people` 0–2 generic phrases, `objects` 1–3 nouns), `StoryCountedObjectCheckSchema` (`noun`, `allowedCount`, `samCount`), `AcceptedStoryPictureSchema`, `PreparedStoryPictureSchema`, `storyPictureAlt`, and `storyTermInText` (handles regular plural and `-ies` / `-es` inflection so a singular noun like `basket` or `mango` matches `baskets` or `mangoes` in the story).
   - Optional `picture: StoryPictureSchema` on `ActivitySchema`, `storyPictureSourceText(activity)` (returns the first guided question's prompt for `section === 'guided'`, or the joined title and role/situation lines for `activity.speaking`, and `null` for all other sections), plus `DrawWorkbookPictureRequestSchema` and `DrawWorkbookPictureResponseSchema`.
   - `checkSection` rejects `activity.picture` on any section other than `guided` or `speaking`, and raises `ITEM_TEXT_CHANGED` if the story or speaking cards were edited so that `picture.description.place` or any noun in `picture.description.objects` no longer appears in the text.
2. **Muse Spark scene-description adapter and deterministic checks (`backend/src/adapters/model-client/story-scene.ts`, `meta-model-client.ts`, `create-model-client.ts`):**
   - `ModelClient.describeStoryScene` calls Muse Spark with structured JSON schema `uganda_story_picture_v1`, `reasoning_effort: 'minimal'`, `max_completion_tokens: 300`, and zero retries (and is wired into `withBackup` on `create-model-client.ts` for Baseten failover on service errors; Muse Image and SAM 3.1 remain Meta-only).
   - `checkStorySceneDescription` refuses (never repairs) any description where:
     - `place` or any noun in `objects` does not appear in the story/card text;
     - any digit or number word (`zero`..`thousand`, `dozen`, `pair`, `half`, `quarter`) appears in `setting`, `place`, `people`, or `objects`;
     - any price, currency or quantity word (`shilling`, `shs`, `ugx`, `price`, `cost`, `amount`, `total`, `answer`, `score`, `mark`, `percent`) appears;
     - any capitalised name or forbidden likeness word (`named`, `called`, `mr`, `mrs`, `miss`, `mama`, `mzee`, `teacher`, `officer`) appears in `people`, or `people` lacks an allowed generic person phrase (`woman`, `man`, `girl`, `boy`, `child`, `trader`, `farmer`, `shopkeeper`, `tailor`, `carpenter`, `vendor`, `nurse`, `clerk`, `driver`, `customer`, `student`, `learner`, `parent`, `adult`, `elder`);
     - any answer value from the question leaks into the description;
     - `objects` contains duplicates or overlaps with the extracted counted object noun when `allowedCount === null` (i.e. when the counted quantity is outside 1..12 or comes from the answer).
   - `extractCountedObject(question)` inspects the first guided question's prompt and structured task data to find a concrete countable noun (`mango`, `bag`, `basket`, `box`, `crate`, `jerrycan`, `bottle`, `pot`, `tin`, `sack`, `book`, `pen`, `pencil`, `notebook`, `chair`, `bench`, `table`, `stool`, `desk`, `brick`, `pole`, `plank`, `seedling`, `tree`, `pineapple`, `orange`, `pawpaw`, `banana`, `tomato`, `onion`, `cabbage`, `egg`, `loaf`, `fish`, `chicken`, `hen`, `goat`, `cow`, `sheep`, `bicycle`, `wheelbarrow`, `drum`, `bucket`, `cup`, `plate`, `shirt`, `dress`, `mat`, `ball`, `packet`, `bundle`). If the prompt states a single unambiguous count in `1..12` that is not the expected answer, `allowedCount` is that integer; otherwise `allowedCount` is `null` (meaning 0 of that noun may be drawn).
   - `buildStoryImagePrompt` composes the Muse Image prompt from the checked description only: clean black-and-white line art of everyday life in Uganda, white background, no text/numbers/labels/signs/money, and when a counted object has `allowedCount === null`, an explicit instruction not to draw that noun.
3. **SAM 3.1 verification, HMAC signing, and service (`backend/src/services/scene-verification.ts`, `scene-signature.ts`, `draw-workbook-scene.ts`):**
   - `storySceneRefusal` checks SAM 3.1 detections on the print-converted PNG:
     - `text` must have `0` boxes;
     - `person` boxes with `confidence >= 0.5` must equal `description.people.length` (and if `people.length === 0`, any person box at any confidence refuses the image);
     - every noun in `description.objects` must have at least `1` box with `confidence >= 0.5`;
     - for a maths guided question with a `countedObject`: if `allowedCount === null`, any box for the counted noun refuses the image; if `allowedCount` is `1..12`, SAM must find either `0` boxes (the picture did not draw the counted noun at all) OR `>= allowedCount` total boxes with exactly `allowedCount` boxes at `confidence >= 0.5` and pairwise overlap `<= 0.2`.
   - `countStoryNoun` follows the lead's phase 1 fix: it queries SAM 3.1 for the noun first, and if SAM returns `0` boxes and the noun belongs to a known group (`mango`, `orange`, `pineapple`, `pawpaw`, `banana`, `tomato` → `'fruit'`; `chicken`, `hen`, `goat`, `cow`, `sheep`, `fish` → `'animal'`), it queries the group word.
   - `signStoryPicture`, `storyPictureIssue`, `workbookPictureIssue`, and `workbookPictureForExport` bind the SHA-256 image digest, dimensions, activity ID, section, source text, description, object/person/counted-object counts, and prompt/model versions with `SCENE_SIGNING_SECRET`.
   - `POST /api/workbooks/picture` runs under the generation rate limit and 768 KiB body limit. `POST /api/workbooks/preview` and `POST /api/workbooks/export` verify every activity's picture signature and strip any unverified or stale picture with header `X-Scene-Warning: picture-unverified` instead of printing an unverified image.
4. **PDF rendering (`backend/src/adapters/pdf/sections.tsx`, `speaking-cards.tsx`) and Check UI (`frontend/src/features/workbook/WorkbookPictureControls.tsx`, `ActivityCard.tsx`):**
   - Guided-story pictures print in the **student workbook only**, above question 1 in Section A, at `220 × 143 pt` with the credit line `"Picture drawn by Muse Image (Meta) and checked by SAM 3.1"`. The answer key omits the picture. Page count stays within the unillustrated workbook's page count `+ 1`.
   - Speaking-card pictures print at the top of the learners' speaking-cards page (`180 × 92 pt`), compacting card padding slightly when present so all 6 cut-out cards remain in 2 columns × 3 rows on **one A4 page** at the required 11pt Courier print size.
   - `WorkbookPictureControls` appears on Section A (`guided`) and speaking-card activities on Check: in AI mode it offers **Draw picture with Muse**, **Draw another**, and **Remove**, shows the `"Drawn by Muse Image · checked by SAM 3.1"` badge and checked alt text, and preserves edits if a call fails. Editing the first guided question or the speaking cards automatically clears `activity.picture` on save (`withClearedPictureOnStoryEdit`).

## Offline verification and test coverage
- `shared/src/scene-picture.test.ts` (9 tests): schema bounds, plural matching in `storyTermInText`, section restrictions (`guided` and `speaking` only), and `ITEM_TEXT_CHANGED` when story edits remove the picture's place or objects.
- `backend/src/adapters/model-client/story-scene.test.ts` (20 tests): refuses nouns or places missing from the story, digits or number words, prices/currency/answer leaks, capitalised names or titles in `people`, and duplicate objects; verifies `extractCountedObject`, `singularCountedNoun`, `storyNounGroup`, and `buildStoryImagePrompt`.
- `backend/src/services/draw-workbook-scene.test.ts` (11 tests): tests demo-mode refusal, non-guided section refusal, invalid Muse Spark scene description refusal, missing object refusal, wrong person count refusal, text detection refusal, **deliberately wrong counted-object quantity refusal**, exact counted-object acceptance (and 0-drawn acceptance), noun-to-group (`mango` → `fruit`) fallback, and end-to-end verification using the real saved `23-muse-mangoes.webp` and `sam-live-reply.test-data.txt` (3 segmented mangoes: accepted when the story has 3 mangoes, refused when the story has 5 mangoes).
- `backend/src/adapters/pdf/speaking-cards.test.ts` & `backend/src/scene-app.test.ts` (11 tests): verifies speaking-card PDF stays 1 A4 page with a picture and all 6 cards, guided-story PDF prints the picture in the student workbook only within `+1` page, and `/api/workbooks/picture`, `/preview`, and `/export` sign, accept, and strip tampered pictures with `X-Scene-Warning: picture-unverified`.
- `frontend/src/features/workbook/WorkbookPictureControls.test.tsx` (3 tests): verifies demo-mode message, AI-mode draw/display/remove flow, and that editing question 1 clears the picture while editing question 2 keeps it.

## What could not be verified offline (for the lead's live run)
- Because this workspace has no live `MODEL_API_KEY` (and `backend/.env` was not opened), the live measurement batch (**10 guided sections across at least 5 topics and 3 speaking-card sets**, within the phase 2 ceiling of 40 Muse Spark, 40 Muse Image, and 200 SAM 3.1 calls) has not been run yet.
- When running the live batch:
  1. Record the first-attempt and two-attempt pass rates, SAM counts, and cost in `docs/meta-api.md` and in this hand-off.
  2. Inspect every accepted guided-story and speaking-card image by eye for visual quality, cultural appropriateness for Ugandan classrooms, and any uncounted background items.

## Phase 2: lead's review, merge and live results (29 October)
Merged into `s2-mathematics` with Job 24. Merge fixes: the story-scene call passes through the backup host and Job 24's shared deadline (its wrapper listed methods by name and dropped it, so every picture request was refused); a question move that changes the first Section A question removes the picture (Undo restores it).

Live fixes (see `docs/meta-api.md`, Job 23 phase 2): the 250-token cap cut off every description (now 1,200); a picture needs at least one listed object found and keeps only those in its signed description; people may be any short lowercase role, keeping the story's gender; every noun the question gives a number for is guarded. Final run: 5 of 6 accepted first time, all checked by eye.

Known limits: Muse Image sometimes ignores "do not draw"; the checks then refuse the picture and the story prints without one. Pictures take about 20-40 s.

