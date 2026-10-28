# Job 19: Muse chooses the pictures (code)

**Reader:** a helper agent doing a code job, and the lead agent who reviews and merges it.
**Worktree and branch:** `git worktree add ../somapath-job19 -b job19-picture-scenes s2-mathematics`, then `npm install`. Ports 3111 and 5283, demo mode (`MODEL_PROVIDER=mock`, set in your shell only).

## Why

Judges should see Muse doing visible, meaningful work, and today most pictures are fixed. Muse writes the words, but it does not decide what a learner sees. We want Muse to **compose picture content**, while code keeps every picture correct and printable.

The rule for this job: **Muse chooses and describes; code draws and checks.** Muse returns a structured *scene*, such as which objects, how many of each, where they sit, and what the caption says. The studio draws that scene from its own reviewed drawings and checks it against the task. Muse never returns pixels, SVG paths or image URLs in this job.

Why not let a model generate the images?

- Image models are unreliable at exact counts. A counting sheet with four mangoes when the key says five is worse than no picture.
- Code cannot check generated pixels.
- The learner sheets must print cleanly in black and white on a school printer.
- It is not known whether the Meta API offers image generation for our model. See Task 1.

## What exists already (read before you start)

- **Zambia counting scenes.** Muse already proposes a counting scene (objects, groups, counts) for the 2 counting packs (`zambia_ece_scene_v2`). Code draws it from `shared/src/zambia-ece-icons.ts` and checks every count.
  - See `backend/src/adapters/model-client/zambia-ece-authoring.ts`, `backend/src/services/generate-zambia-ece-pack.ts` and `shared/src/zambia-ece-checks.ts`.
  - The other 22 Zambia packs use **wording mode**: the picture tasks stay prepared, and Muse rewrites only the story and the prompts.
- **Zambia picture tasks.**
  - `circle-pictures` (with `ZAMBIA_ECE_CIRCLE_RULES`: living, rubbish, night-sky, see-with and so on)
  - `count-and-circle`
  - `match-left-to-right`
  - `picture-operation`
  - `initial-sound`
- **Maths diagrams.** These are drawn from checked task data in `shared/src/math-diagrams.ts`, `s2-diagrams.ts` and `s3c-diagrams.ts`, and rendered in the PDF and on screen.
- **Rules:** `AGENTS.md`, in particular non-negotiables 1, 2, 5 and 7. Also `docs/agent-briefs/README.md`, and the memory rule that **Muse writes content; helper agents never write packs or items themselves**.

## Tasks

1. **Check the API, do not guess.**
   - Read the official Meta API documentation (see `docs/meta-api.md` for the links we use).
   - Record in `docs/meta-api.md` whether the model we call (`muse-spark-1.3`) or any other model on our account can generate images, at what cost, and with what output format and licence terms. Quote and link the source.
   - If you cannot reach the documentation, say so.
   - Do not make any paid call. The lead decides later whether an optional, clearly labelled illustration is worth exploring. It is out of scope for this job.
2. **Zambia: Muse composes the picture task in wording mode.**
   - Extend the wording-mode schema so that, for each `circle-pictures` and `count-and-circle` task, Muse may choose the pictures from the reviewed icon keys. For example, for "circle the living things", Muse picks which living and non-living icons appear and in what order.
   - Code must check that every chosen key exists, that every circle task obeys its `ZAMBIA_ECE_CIRCLE_RULES` yes/no list, and that each row has the right number of answers and distractors.
   - Code must also check that counts match the catalogue limits, and that the spoken prompt still matches the pictures.
   - If any check fails, the prepared task is kept and labelled, as wording mode already does. Never repair Muse's choice.
   - Keep the prepared task as the demo-mode content.
3. **Uganda maths: Muse sets the scene of an extended item's diagram.**
   - Where an extended item already has a diagram kind that has a free setting, Muse may name the setting from a fixed list, such as a farm plot, a school compound or a market stall layout. Data charts are the obvious one, where Muse chooses the category labels and the chart title to match its story.
   - Code checks that the labels match the story text and the task data exactly.
   - The numbers in a diagram always come from the checked task data, never from Muse.
   - If no diagram kind has a safe free setting, say so in your report. Do not invent one.
4. **More drawings, only if needed.** If Task 2 needs icons that do not exist, add simple, black-and-white, line-art SVG icons to `zambia-ece-icons.ts` in the existing style, with recognisable everyday Zambian objects. List each new icon in your report with a screenshot of the icon sheet (`backend/scripts/zambia-ece-icon-sheet.tsx`). Icons are drawings, not teaching content.
5. **Show it.**
   - Muse-chosen pictures must be visibly labelled as Muse's choice on Review, in the same way as the existing Muse badge.
   - The teacher can swap a picture back to the prepared one with the existing Undo.
   - The student PDF carries no Muse label beyond the existing provenance line.

## Tests (offline only)

- Fake Meta replies that pass, and replies that break each rule: an unknown icon key, a wrong yes/no picture, a count outside the limits, a prompt that no longer matches, unknown fields, and pixels or URLs in any field. The schema forbids them.
- The prepared task is kept, with a reason, whenever a rule is broken.
- The student PDF never contains answers, and the answer key marks the right pictures.
- The existing tests and `npm run check` pass.

## Output

- Branch `job19-picture-scenes` with the code and tests.
- `docs/demo/job19/`: screenshots at 1280 and 390 of Review with Muse-chosen pictures, and the rendered student and answer PDFs for one Zambia pack and one maths item, all in **demo mode** with a fake Muse reply.
- `docs/decisions.md`: one entry describing what Muse may choose, what code checks, and what happens when a check fails.
- `docs/architecture.md`: a short section, plus the API finding from Task 1 in `docs/meta-api.md`.
- A short report listing what you changed, what you could not do and why, and anything the lead must check live.

## Rules

- Read `AGENTS.md` and `docs/agent-briefs/README.md` first.
- **No paid Muse calls.** The lead runs the live check.
- Never create, overwrite, edit or delete `backend/.env`. Never print a key.
- **You do not write content.** No stories, prompts or picture choices of your own beyond test fixtures that are obviously fake (for example "Test icon A"). Muse writes the content; code checks it.
- No learner personal data. British English in every string.
- Commit on your branch only. Do not push, and stop only the servers you started.
