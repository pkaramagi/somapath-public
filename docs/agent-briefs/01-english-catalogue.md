# Job 1: English curriculum catalogue (S1–S4)

**Goal.** Add the Uganda lower-secondary **English** syllabus to the curriculum catalogue, exactly as the source states it, so the app can offer verified English outcomes.

**Sources** (`docs/curriculum/sources/uganda/lower-secondary/english/`):
- `ENGLISH_SYLLABUS_compressed.pdf-…/`: the syllabus. The rendered PDF (`*_origin.pdf`) is the authority; `full.md` is a machine extraction and may be wrong.
- The two abridged-curriculum (AEP) bundles: record where they differ from the full syllabus, but do not merge them.

**Model to follow.** The mathematics catalogue: `backend/data/curriculum/*.json`, its README, and the generator `backend/scripts/s34-catalogue.cjs`. Read the "Source notes" in `docs/curriculum/S3-S4-COVERAGE.md` for how discrepancies are kept.

**Do this.**
1. List every English theme, topic (with term, periods and competency) and learning outcome for S1–S4, with printed and PDF page numbers. Keep the source's wording, outcome markers such as (k, u, s, v/a) and lead-ins exactly.
2. Record differences between the programme planner and the detailed pages as discrepancies; never correct them silently.
3. Write `backend/scripts/english-catalogue.cjs`. It adds the English curriculum (a new `curriculumId`, for example `ug-lower-secondary-english-2019`, in `curricula.json`), its themes, topics and objectives to the catalogue JSON files, with IDs such as `UG-LS-ENG-2019-S1-T1-<CODE>-A`. Mark an entry verified only after checking it against the PDF page.
4. Write `docs/curriculum/ENGLISH-CATALOGUE.md`: counts per class, a topic table and source notes.
5. Run `npm run check` at the repo root. If a test counts catalogue entries for mathematics only and now fails, report it; do not edit tests in `backend/src`.

**Files you may change:** `backend/scripts/english-catalogue.cjs`, `backend/data/curriculum/*.json`, `docs/curriculum/ENGLISH-CATALOGUE.md`.

**Reader:** the lead developer, who will build English practice from this data.
