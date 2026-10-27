# Job 7: More English outcomes (sort, rank, then write prepared content)

**Goal.** SomaPath has English practice for 16 of the 354 verified English outcomes. Sort all 354 by item type, rank them by how often Ugandan papers examine them, then write prepared content for the **20 highest-ranked outcomes that fit an existing item type**. The lead developer reviews and merges your branch.

**Read first.**
- `AGENTS.md` and `docs/agent-briefs/README.md` (ground rules: own worktree, never touch `backend/.env`, no paid API calls, do not push).
- `shared/src/english.ts`: `ENGLISH_PRACTICE` (the 16 outcomes with practice, their kinds and focus lists) and every check (`punctuationProblem`, `transformProblem`, `writingProblem`, `miniPassageProblem`, `readingProblem`, `summaryProblem`, `sentenceProblem`, `commonProblems`).
- `backend/src/content/english/bank-types.ts`, `bank.ts` (existing banks: match their quality and format) and `bank.test.ts` (what every entry must pass).
- `docs/curriculum/ENGLISH-PAPER-STYLE.md`, `ENGLISH-ITEM-DESIGN.md` and `ENGLISH-CATALOGUE.md`.
- The exact outcome wording: `backend/data/curriculum/objectives-uganda-lower-secondary-english.json`.
- You may read the English papers in `docs/uganda/S1`–`S4` (files with "English") for style only. Never copy their passages, stories or questions.

**Part 1: sort and rank (write `docs/curriculum/ENGLISH-COVERAGE.md`).**
For every one of the 354 outcomes give: ID, class, topic, the item type it fits, and a priority. Item types:
- existing: `punctuation`, `transform` (grammar rewriting: tenses, voice, reported speech, conjunctions, relative clauses, conditionals, modals and similar), `functional` (letters, notices, invitations, speeches, minutes, CVs, emails, reports), `creative` (compositions, stories, poems, diaries), `comprehension` (understand texts), `summary`;
- new, built by the lead: `listening` (a read-aloud script with questions), `speaking` (task cards with a teacher checklist), `pronunciation` (word lists and sorting);
- `not printable` only when no printed task can serve it.
Priority: **high** if the supplied papers examine this skill often, **medium** if sometimes, **low** otherwise. Add a short table of counts per type and class, and say how you judged priority.

**Part 1 is done** (`docs/curriculum/ENGLISH-COVERAGE.md` is merged). Use its map; do not redo it.

**Part 2: content for 12 outcomes, written by hand.** A first attempt was rejected because it generated content with code: one template for every outcome, passages padded by repeating the same sentences, the same questions for every passage, and texts that were not about their outcome's topic. The tests now refuse all of that. In particular:
- `bank.ts` is plain data: no functions, arrow functions, loops, `.map` or `.repeat`. Write every item out in full.
- No sentence is repeated inside a passage; no passage, short passage or question set appears twice anywhere.
- Every passage, sentence and task is about its own outcome's topic and skill (a patriotism text is about patriotism; a passive-voice item practises the passive).

Choose 12 high-priority outcomes from `ENGLISH-COVERAGE.md` that have no practice yet, with this mix: **6 transform** (grammar outcomes; each item's `structure` is the form being practised), **3 functional**, **2 comprehension**, **1 summary**, spread across S1–S4. Fewer, excellent outcomes are better than many weak ones.

**Part 2 (original wording, still applies): content for each chosen outcome.**
For each chosen outcome:
1. Add an entry to `ENGLISH_PRACTICE` in `shared/src/english.ts` with the right kind, a short teacher-facing label, the class, and a focus list (for `transform`, the structures every answer must contain, such as "had", "if", "was … by").
2. Add a bank to `ENGLISH_BANK` in `backend/src/content/english/bank.ts`, with the same counts and quality as the existing banks of that kind (for example 14+ transform items and 3+ writing tasks; 12+ short passages and 3+ reading passages; 8+ format questions and 3+ writing tasks). Include `notes` (explanation, 4–6 key words, 3–6 steps, 2–4 mistakes, 3–5 summary lines).

**Hard rules for content.**
- **Every answer is a full sentence**: capital letter, end mark, subject and verb, correct grammar and punctuation. A word, a phrase or an unfinished sentence fails (`sentenceProblem`).
- **British English**, as used in Uganda (colour, centre, organise, practise as a verb).
- Every reading answer's `evidence` is copied exactly from its passage; vocabulary questions quote a word that is in the passage.
- List every correct answer a teacher should accept; each must contain the required structure.
- Original, age-appropriate content set in ordinary Ugandan life, with varied names and places; invented figures are never presented as real statistics; no real people, brands or organisations; no violence, crime, alcohol or romance; gender-neutral job titles.

**Files you may change:** `shared/src/english.ts` (only `ENGLISH_PRACTICE` entries), `backend/src/content/english/bank.ts`, `docs/curriculum/ENGLISH-COVERAGE.md`.

**Done means:** `npx vitest run src/content/english` (in `backend`) passes with no skips; `npm run check` passes at the repo root; `node --import tsx scripts/sample-draft.ts <objective-id> 2` reads naturally for several of your outcomes. Commit on your branch and report in under 200 words: the counts per type, the 12 outcomes you built, and anything you are unsure of.

**Reader:** the lead developer, who reviews and merges your work.
