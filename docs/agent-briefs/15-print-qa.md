# Job 15: Print quality check of every PDF

**Reader:** the lead agent, who fixes what you find.
**Worktree and branch:** `git worktree add ../somapath-job15 -b job15-print-qa s2-mathematics`, then `npm install`. No servers needed (use the render scripts directly).

## Goal

Every PDF the app can export should print cleanly on A4 in black and white. Find every place where it does not. **Do not fix the app code; report.**

## What to render

- **Uganda:** for **every** practice outcome (use `isPracticeObjective` and the catalogue in `backend/data/curriculum/`), render the student workbook and answer key in demo mode with the full plan (2 guided, 4 short, 1 extended, plus integration for maths), at all three difficulties. `backend/scripts/render-sample.ts` shows how; write `backend/scripts/qa-render-all.ts` in your worktree that loops and writes to a scratch folder outside the repo.
- **Zambia:** every pack, whole pack (`part: 'whole-pack'`).

## What to check, automatically where possible

Use `pdfjs-dist` (already a dependency) or Python with PyMuPDF to extract text and page geometry:

1. **Page counts**: answer key and student workbook page counts per outcome; flag any workbook over 8 pages and any Zambia part over 1 page.
2. **Overflow**: text outside the page margins (any text box beyond 20pt from the edge), and text cut off at a page bottom.
3. **Separation**: the student PDF must contain no answer text (compare against each item's expected answer and the phrase "Proposed scoring"). This is a non-negotiable rule; any hit is critical.
4. **Orphans**: a section heading as the last line of a page; a question number separated from its question.
5. **Fonts**: missing glyphs (boxes or blanks) for ₈, ², ×, ÷, −, π, °, K, ngwee; list any outcome where a character did not render.
6. **Greyscale**: render each page to an image in greyscale at 150 dpi and flag pages where text contrast is low (for example text lighter than 40% grey).
7. **Sample by eye**: open 15 PDFs across classes and subjects and look at them. Note anything ugly or confusing to a teacher.

## Output

`docs/reviews/PRINT-QA.md`, written for the lead: a summary table (outcomes checked, PDFs, failures by type), then each problem with the outcome ID, file, page, a short description, a cropped screenshot path, and how serious it is (critical: answer in student PDF or text cut off; major: overflow or missing glyph; minor: layout). Commit the report and the QA script on your branch. Do not commit the PDFs.

## Rules

Read `AGENTS.md` and `docs/agent-briefs/README.md`. No paid calls, never touch `backend/.env`, do not edit `backend/src`, `shared/src` or `frontend/src`.
