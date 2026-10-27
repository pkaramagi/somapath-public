# Job 4: Maths drafts, reviewed as an experienced Ugandan teacher

**Goal.** Read the prepared mathematics drafts the way a Ugandan secondary maths teacher would, and list everything that is wrong, unclear, unrealistic or unlike real papers. The lead fixes the code; you find the problems.

**How to see drafts (offline, no key needed).** In `backend/`, run
`node --import tsx scripts/sample-draft.ts <objective-id> <variation> <difficulty>`
(for example `UG-LS-MATH-2019-S3-T2-BUS3-E 3 medium`). Outcomes with practice are listed in `shared/src/practice-objectives.ts`. `scripts/dump-drafts.ts` prints many drafts at once. To see the PDFs, run `node --import tsx scripts/render-sample.ts <objective-id> <output-folder>`.

**Check every outcome (S1–S4), at least two variations each,** for:
- wrong or doubtful answers and worked solutions (recalculate them);
- English that learners with limited English would struggle with, and unclear questions;
- unrealistic numbers, prices, quantities or situations for Uganda;
- "Advise …" decision parts whose answer is forced, trivial or does not follow from the story;
- repetition between items in one draft, and method hints in assessment items;
- anything unlike the style in `docs/curriculum/UGANDA-PAPER-STYLE.md`.

**Write `docs/reviews/MATHS-DRAFT-REVIEW.md`:** start with the ten most important problems, then a table per class with outcome ID, variation, section, quoted text, problem, severity (wrong answer / misleading / awkward / minor) and a suggested fix.

**Files you may change:** `docs/reviews/MATHS-DRAFT-REVIEW.md` only.

**Reader:** the lead developer.
