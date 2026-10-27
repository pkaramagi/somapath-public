# Review of Zambia ECE content drafts, batches 01 and 02

> **Outcome (2026-10-28):** all sixteen packs were revised along these lines and built into `backend/src/content/zambia-ece/starter-set-2.ts`. The unrelated matching sheets were replaced by a new circle-the-pictures task with reviewed rules and ten new drawings, and the four speaking-only packs are supported with three printed pages. See `docs/decisions.md`.

Reviewed on 2026-10-28. Files: `docs/content-drafts/zambia-ece/batch-01.json` (packs 1–8) and `batch-02.json` (packs 9–16). Reader: the agent preparing the next revision, and whoever adds the packs to `backend/src/content/zambia-ece/builder.ts`.

## Verdict

The writing is good: plain stories, sensible I do / We do / You do steps, careful safety notes and short parent pages. All 16 codes and competence names match `docs/curriculum/ZAMBIA-ECE-PREMATHS.md` and `ZAMBIA-ECE-ENGLISH.md`, every quoted learning activity is exact (see 3 below for one exception), every count matches its correct numeral, and there are no American spellings.

**Not ready to build yet.** Several picture sheets use pictures that have nothing to do with the competence, because the pictures they need do not exist yet. Packs 1, 2, 10, 12, 13, 15 and 16 are close to ready.

## Must fix

1. **Picture sheets that do not practise the competence.** Where a needed picture was missing, unrelated pictures were used instead. A child cannot learn the competence from these sheets.

   | Pack | Problem |
   |---|---|
   | 3 Managing waste (A) | All three items match the same picture (a pot): banana → pot, bottle top → pot, stick → pot. There is nothing to choose between. Needs `bin-outline`. |
   | 4 Caring for our body (A) | Matches cup → cup, plate → plate, pot → pot. Kitchen items do not practise caring for the body. Needs `hand-outline` and `soap-outline`. |
   | 5 Day and night (A) | Matches sun, book and tree to themselves. Only the sun relates to day and night. Needs `moon-outline`. |
   | 8 The five senses (B) | Matches sun, orange, bird and stone to themselves. This does not link a sense to a body part. Needs `eye-outline` and `ear-outline`. |
   | 6 Grouping living things (B) | cow → tree, goat → leaf, bird → nest, cat → plate. The rule linking each pair is unclear, and the sheet does not group living and non-living things. |
   | 7 Sorting waste (B) | maize → leaf, bottle top → pot, book → book. The sorting rule is unclear to a child and to the teacher. |
   | 9 Time and daily routines (B) | sun → book, pot → plate, tree → nest. These pairs do not show activities of the day. |
   | 14 Big and small (A) | pot → basket, cup → spoon, ball → leaf. The sheet prints every picture at the same size, so "big" and "small" cannot be seen. A size task needs a new task kind that draws two sizes. |

   Fix: either draw the missing pictures first (list them under `picturesNeeded` with a description; they need review like the existing drawings), or choose a task whose pictures already exist and whose rule a child can see. Say the matching rule in one sentence on the teacher card ("Match each animal to where it lives").

2. **`rightOrder` uses the wrong IDs** in packs 1, 2, 6, 7, 9, 10 and 14. It must list `pairId` values (for example `k5-pair`), not picture names or short names (`k5`, `nest-outline`).

3. **Pack 5 activity wording.** The source has one bullet: "Identifying visible components of day (sun) and night (moon, stars). Creating patterns using natural materials such as clouds , shadows....". The draft splits it into two. Quote the bullet whole.

## Product decision needed

4. **Oral-only packs (12 Telling my name, 13 Action commands, 15 Clean food and water, 16 Caring for books)** set `learnerSheet` to `null`. The app schema requires a picture sheet, and the screens and PDFs show four pages. Supporting oral-only packs means: a schema change (optional sheet), three printed pages instead of four, the Choose screen saying "3 pages to print", and checklist indicators without task links. The content itself is good.

## Small points

- Pack 15: the story uses mangoes but the teacher step holds up an orange. Use one fruit.
- Pack 15: say in the safety note that an adult handles the water and that learners do not drink from the washing bowl.
- Pack 12: keep "My name is …" spoken only. Nothing about a child's name is written on any page (no learner data).
- Packs 1 and 2: matching identical coins and identical shapes is fine for Nursery.

## Prompt for the next revision

> Revise `docs/content-drafts/zambia-ece/batch-01.json` and `batch-02.json` following `docs/reviews/ZAMBIA-ECE-DRAFTS-REVIEW.md`. Work in your own worktree and branch. Do not touch `backend/.env` and do not stop servers you did not start. For each pack in "Must fix" item 1, either propose the missing pictures (in `picturesNeeded`, with a plain description of the outline drawing in a 64 × 64 box) and use them, or replace the task with one whose existing pictures make the competence visible, and add the matching rule as one sentence on the teacher card. Fix every `rightOrder` to list `pairId` values. Quote source activities whole. Do not change the oral-only packs' format; that waits for a product decision. Use British English. Do not edit app code. Commit the revised drafts and notes, and list what changed per pack.
