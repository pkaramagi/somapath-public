# Job 3: English item types and how to check them

**Goal.** Design the English item types SomaPath will generate and, for each one, how code can check what Muse writes. In mathematics the rule is "Muse writes, code checks": Muse proposes the item; code calculates the answer and refuses unsafe items (see `backend/src/adapters/model-client/item-authoring.ts` and the "Muse writes, code checks" entry in `docs/decisions.md`). English needs the same idea, adapted, because most English answers cannot be calculated.

**Read first:** `AGENTS.md`, the outputs of Jobs 1 and 2 (or their drafts), the NCDC English sample items, and the workbook sections in `shared/src/workbook.ts` (guided practice, short response, extended response, Situation of Integration).

**Write `docs/curriculum/ENGLISH-ITEM-DESIGN.md`.** For each item type (for example: reading comprehension with literal and inferential questions; vocabulary in context; cloze; sentence transformation such as tense, voice and reported speech; punctuation and spelling correction; summary; functional writing; composition; Situation of Integration), give:
1. What Muse writes and what stays fixed (instructions, rubric shapes).
2. The data shape: a JSON schema sketch in the style of `shared/src/s3b-tasks.ts`.
3. Deterministic checks. For example: the answer to a literal question must be a quoted span that exists in the passage; every multiple-choice option is distinct and exactly one is keyed; each cloze answer is in the given word bank; transformation answers list every acceptable form; passage and sentence length suit the class; no real people or brands; gender-neutral job titles; Ugandan settings.
4. What needs teacher judgement (essays, summaries), with a proposed rubric labelled as a proposal.
5. Which syllabus outcomes (from Job 1) each type serves.
6. A recommended first slice for the hackathon: three or four item types that give the strongest checked demo.

**Files you may change:** `docs/curriculum/ENGLISH-ITEM-DESIGN.md` only.

**Reader:** the lead developer, who will implement the first slice.
