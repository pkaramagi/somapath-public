# Job 23: Muse Image draws the scene, SAM 3.1 counts it (code)

**Reader:** a helper agent doing a code job, and the lead agent and project owner who review and merge it.
**Worktree and branch:** `git -c core.longpaths=true worktree add ../somapath-job23 -b job23-drawn-scenes s2-mathematics`, then `npm ci`. Use ports 3123 and 5295. Build in demo mode (`MODEL_PROVIDER=mock` in your shell). Live calls are allowed only under **Budget** below.

## Why this job

The Meta hackathon asks entrants to push Meta's models. Today SomaPath uses one model family, Muse Spark, for text. This job adds two more Meta models, **Muse Image** and **SAM 3.1**, in a loop that can be verified: one model draws, the other checks, and the studio accepts the drawing only if the check passes. It is the kind of "verifiable agent" the hackathon sessions describe, and teachers can see the result on paper.

Job 19 ruled out generated images because image models get counts wrong and code could not check pixels. **SAM 3.1 removes the second reason**: it finds and counts the objects in an image. So a generated picture becomes acceptable when the counted objects must match checked data and SAM counts them exactly. Job 19's rule still holds for the learner sheet itself, as described next.

## The rule for this job

**Muse Image draws; SAM 3.1 counts; the studio decides.**
- The studio writes the image prompt from checked pack data: the place, the object, the exact count and the style. Neither the model nor the teacher writes it.
- SAM 3.1 segments the object named in the prompt. The drawing is accepted only if:
  - SAM finds **exactly** the required number of that object, each with confidence at or above a threshold;
  - no two boxes overlap by more than a set fraction;
  - SAM finds **no people** and **no text** (see Task 4).
- If no attempt passes, the pack keeps the studio's own drawn scene (`MarketScene` in `backend/src/adapters/pdf/zambia-ece-document.tsx`), labelled. A wrong picture never prints.
- The learner picture sheet does not change. It keeps the reviewed OpenMoji drawings, because each picture there is an answer a child circles. This job draws the **colouring scene on the take-home assignment** and, if time allows, a **story picture on the teacher card**.

## Proof that it works (done on 29 October 2026)

The lead made one live test (2 calls, about US$0.013):
- **Muse Image** (`muse-image-1.0`, Responses API) was given the prompt: "Black and white line art colouring page for children aged 4 to 5: a simple market stall table in Chipata, Zambia, with exactly 5 mangoes on the table, spaced apart, not overlapping. Thick clean outlines, white background, no shading, no text, no people."
  - It returned a clean 1920 × 1280 WebP line drawing in 11.8 s.
  - Usage: about 10,000 input tokens (8,000 cached) and 1,024 output tokens.
- **SAM 3.1** was given the noun "mango" and the same image as a `data:image/webp;base64,…` URL. In 2.9 s it returned **exactly 5 boxes**, with confidence 0.75–0.77 and no overlaps.

The image is at `docs/agent-briefs/assets/23-muse-mangoes.webp`. Use it as the test fixture.

## Read first

- `AGENTS.md`: the non-negotiables. Model output is untrusted. It is never silently repaired. Mock mode works with no key and is labelled. A human reviews before export.
- **The Zambia pack format and checks:**
  - `shared/src/zambia-ece.ts` (`ZambiaEcePackSchema`, `parentTakeHome.colouring`);
  - `shared/src/zambia-ece-checks.ts`;
  - `backend/src/content/zambia-ece/builder.ts`;
  - `backend/src/services/generate-zambia-ece-pack.ts` and `render-zambia-ece-pack.ts`.
- **The PDF:** `backend/src/adapters/pdf/zambia-ece-document.tsx`, specifically `ZambiaEceParentTakeHomePage`, `MarketScene` and the colour-print context.
- **The screens:**
  - `frontend/src/features/zambia-ece/ZambiaEceReviewStep.tsx` (the take-home card; the picture-sheet card shows the pattern for page-level actions);
  - `ZambiaEcePdfPreview.tsx`;
  - `zambia-ece-session.ts` (the draft is saved in the browser's `localStorage`).
- **Model access:**
  - `backend/src/config.ts`;
  - `backend/src/adapters/model-client/create-model-client.ts` (Meta first, with Baseten as the backup for Muse Spark only; Baseten has no image or SAM models);
  - `docs/meta-api.md`, for the call log and the Baseten notes.
- **The official docs.** Check them before coding; formats may have changed:
  - https://dev.meta.ai/docs/sam/segmenting, which covers the request, the streamed `<|box;…|><|mask;…|>` format and `metadata.include_confidence`;
  - https://github.com/meta-models/meta-model-cookbook/tree/main/05_muse_image, the Responses API cookbook (the image is in `output[].type === 'image_generation_call'`, `result` = base64);
  - https://dev.meta.ai/docs/pricing-rate-limits. Muse Image costs $0.01 per image and SAM costs $2.50 per 1,000 images.

## Tasks

### 1. An image adapter (backend)
Add `backend/src/adapters/image-client/` with an interface such as:

```ts
interface SceneImageClient {
  draw(prompt: string, options: { signal?: AbortSignal }): Promise<{ bytes: Buffer; mime: 'image/webp' | 'image/png' | 'image/jpeg'; durationMs: number }>;
  segment(image: { bytes: Buffer; mime: string }, noun: string, options: { signal?: AbortSignal }): Promise<Array<{ x1: number; y1: number; x2: number; y2: number; confidence: number }>>;
}
```

- **Meta implementation.** Use `muse-image-1.0` through `POST /v1/responses` and `sam-3.1` through `POST /v1/responses` with `stream: true`.
  - Parse the server-sent events. Join the `response.output_text.delta` deltas, then parse each `<|box;x1=…;y1=…;x2=…;y2=…;w=…;h=…;c=…|>` record.
  - An empty `output_text` means no match.
  - Use the existing key (`MODEL_API_KEY`), timeouts and error kinds (`ModelClientError`).
  - Never log the key, the image or the SSE body; log durations and counts only.
- **Mock implementation:** returns "not available", so demo mode keeps the drawn scene with no network.
- **Parser tests:** test the SSE and box parser against recorded samples, including no match, several matches and a malformed record (which is refused, not repaired).

### 2. Turning images into something the PDF can print
`@react-pdf/renderer` prints PNG and JPEG, not WebP.
- Either ask Muse Image for PNG, if the API has an output-format option (check the docs and record what you find), or convert on the server.
- If you add a dependency such as `sharp`, justify it in `docs/decisions.md`, check its licence and its Docker/Modal build, and keep it in `backend/` only.
- Downscale to a sensible print size, for example 1200 px wide, and cap the stored size, for example under 250 KB. The draft lives in `localStorage` with the rest of the pack.

### 3. The scene service (backend)
Add `backend/src/services/draw-zambia-ece-scene.ts`:
- **Input:** a checked pack, and which picture to draw: `take-home` (a colouring scene for counting packs) or, as a stretch, `story` (a teacher-card picture).
- **Build the prompt from checked data only:**
  - the approved place (`scene.setting.place`);
  - the counted object's English label (`ZAMBIA_ECE_OBJECT_ICONS[...]`);
  - the exact count from `parentTakeHome.colouring`, or the checked task;
  - fixed style text: black and white line art, thick outlines, white background, no shading, no text, no people, nothing overlapping, suitable for 4–5-year-olds.

  Keep the prompt template in one versioned constant (`zambia_ece_picture_v1`).
- **Verify, then accept or refuse.** Run SAM with the object's label as the noun. Accept only if:
  - the count equals the required count;
  - every confidence is at or above a threshold. Start at 0.5, and record the value and the reason you chose it;
  - no pair of boxes overlaps by more than about 20% of the smaller box;
  - SAM finds 0 for "person" and 0 for "text" (two more SAM calls at $0.0025 each). If those nouns work poorly, say so and keep only what is reliable.
- **Attempts:** up to 2 per request (the price is low, but latency matters), then fall back to the drawn scene with a plain reason. Example: "Muse Image drew 6 mangoes; SAM counted them, so the drawn scene was kept."
- **Result, recorded on the pack:**
  - origin;
  - model ids;
  - prompt version;
  - required count;
  - SAM count;
  - the confidences, rounded;
  - attempts;
  - duration.

  A teacher must be able to see it ("Drawn by Muse Image · SAM 3.1 counted 5 mangoes").

### 4. Trust the picture at export time
The pack goes to the browser and comes back on export, so a picture could be swapped.
- When a picture is accepted, the server signs a hash of the image bytes, the required count and the SAM count with an HMAC.
- Add a server secret (`SCENE_SIGNING_SECRET`; in development, make one at start if it is missing, and record that in `.env.example`).
- On preview and export, check the signature. If it fails, drop the picture and print the drawn scene, with a check issue. Never trust a client-supplied count.
- Add the picture to `ZambiaEcePackSchema` as an optional, strict object, with size limits and a mime enum, and test that a tampered image or count is refused.

### 5. The PDF
On the take-home assignment, print the accepted picture where `MarketScene` is now drawn, at the same size, with a small credit line: "Picture drawn by Muse Image (Meta) and counted by SAM 3.1".
- In **colour** print mode it stays black and white line art, because it is for colouring in.
- **Each part still fits on one A4 page.** Extend the existing page-count tests.

### 6. The screens
On Check, the **Take-home assignment** card (counting packs only) gets:
- **Draw a picture with Muse.** Shown in AI mode only; in demo mode it explains why it is unavailable.
- A progress line: "Muse is drawing… SAM is counting the mangoes…".
- Then the picture with its badge, plus **Draw another** and **Use the drawn scene**.
- A failure keeps the current picture and edits, and shows the plain reason.
- Changing the picture clears the sign-off, as other changes do.

The preview shows the result. Keep it accessible: alt text from checked data, such as "Market stall in Chipata with 5 mangoes on the table", and announce the status politely.

### 7. Stretch: a story picture on the teacher card
Only after 1–6 are done and reviewed. A picture of the story's scene for the teacher to hold up while reading. The prompt comes from the place, the two characters (described only as "two young children", with no names, faces or likeness of real people) and the pack's objects. Verify the counted object if there is one, and "person" equals 2. If it is not reliable, stop and report.

## Budget and live calls

- Build and test **offline**, with recorded fixtures and the mock.
- Live calls: **at most 30 Muse Image calls and 90 SAM calls** (about US$0.55 in total) across the whole job, unless the owner raises it. These are Meta credits, not Muse Spark calls.
- Log every live batch in `docs/meta-api.md` with the date, the counts, the results and the cost.
- Use the live calls to measure how often the first attempt passes. Run 10 drawings across 3 objects and counts from 3 to 7, and report the pass rate, the SAM counts and any wrong acceptances you spot by eye. **Look at every accepted image yourself.**
- Never print or log the key. Never open or edit `backend/.env`; read settings through `backend/src/config.ts`.

## Out of scope

- The learner picture sheet. It keeps the OpenMoji drawings.
- Uganda workbooks.
- Muse Voice Transcribe.
- Changing Muse Spark prompts.
- Baseten (it has no image models).
- Storing images anywhere except the pack.

## Done when

- `npm run check` passes: typecheck, lint, all tests and the build.
- New tests cover:
  - the SSE and box parsing;
  - the accept and refuse rules (wrong count, low confidence, overlaps, a person or text found);
  - the fallback and its label;
  - the HMAC refusing a swapped image or count;
  - the PDF staying one page per part;
  - demo mode never calling the network.
- In AI mode on a counting pack, a teacher can draw a picture, see "SAM 3.1 counted 5 mangoes", preview it, and print it on the take-home assignment. In demo mode, nothing changes, and the reason is shown.
- Docs:
  - `docs/decisions.md` (the rule, the threshold and why);
  - `docs/architecture.md` (the new adapter and service);
  - `docs/meta-api.md` (the call log and the measured pass rate);
  - `docs/THIRD-PARTY.md` (generated images and Meta's terms for them);
  - `docs/hackathon.md` (one demo step: draw, count, print).
- Hand-off note, `docs/agent-briefs/JOB23-HANDOFF.md`: what was built, the measured pass rate with example images, the known limits, and anything you could not verify.

Commit on `job23-drawn-scenes` in small steps. Do not push or merge. The lead reviews and merges.
