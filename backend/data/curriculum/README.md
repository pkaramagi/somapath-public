# Curriculum catalogue

The application reads `curricula.json`, `themes-*.json`, `topics-*.json` and `objectives-*.json` through `loadJsonCurriculumRepository`. The loader parses each file with the shared Zod schemas and checks parent links and context before serving records. No database is required.

## Hierarchy and competencies

Four verified themes group the 14 S1 topics. Each topic records its class, subject, term, planner title, detailed title, source-outcome count and exact competency. Competencies retain source grammar; only whitespace and ligatures are normalized. Each of the 31 outcomes links to its topic through `topicId`. Its existing `topic` display string is retained for compatibility and checked against the parent.

Themes belong to the curriculum and can be reused across terms. A topic records its own term, rather than making a theme belong exclusively to one term. Theme and competency fields may be null when not recorded; the app does not invent missing structure.

The navigation uses programme-planner labels. Structured discrepancies retain both claims and page references for Algebra 1's theme, reflection periods and differing topic titles. The detailed source title does not overwrite the planner title. All 14 competencies were visually checked against PDF pages 18–30; the four theme labels and topic relationships were checked against the planner on PDF page 15.

The loader rejects missing/cross-country/cross-curriculum parents, mismatched class/subject/topic labels, unverified parents of verified records, incorrect content mappings and source counts below the number of catalogued outcomes. Other/legacy catalogues may omit `topicId` when no topic entities exist; missing context is not invented.

## Uganda Senior 1 catalogue

- Curriculum: `ug-lower-secondary-mathematics-2019`, mainstream lower secondary.
- Country and class: Uganda, Senior 1.
- All three terms: 31 selected outcomes across 14 topics. The supplied S1 source has 69 outcome bullets; the remaining 38 are not yet selectable.
- Source: supplied NCDC Mathematics Syllabus, copyright 2019, printed pages 16-28 (physical PDF pages 18-30).
- [Practice coverage and boundaries](../../../docs/curriculum/S1-COVERAGE.md).
- [Full Senior 1 topic map and source-review record](../../../docs/curriculum/sources/uganda/lower-secondary/math/S1-TOPIC-MAP.md).

`verified` means that the selected outcome's wording, class, topic and source placement were compared with rendered pages of the supplied PDF on the recorded date. It does not mean that the app, generated activities or workbook are officially approved. The curriculum's `effectiveStatus` remains `unknown`: this intake does not establish which edition is currently implemented.

## Transcription and identifiers

`objectiveText` stores one learning-outcome bullet, including its source markers such as `(u s)`. The shared column lead-in is "The learner should be able to:". Bullet symbols or letter labels are omitted from the text, line wrapping is collapsed to spaces, and typographic ligatures are represented by their ordinary letters. Wording and punctuation are otherwise retained. `source.pageOrSection` records the printed page, physical PDF page and outcome locator. Term, theme and the topic competency are retained in `notes`.

IDs such as `UG-LS-MATH-2019-S1-T1-NB-001` and `UG-LS-MATH-2019-S1-T1-INT-A` are application identifiers, not official curriculum codes. Keep them stable. Number Bases has unlettered bullets, numbered in source order; Working with Integers has source labels a-i.

## Adding records

1. Keep the raw source in `docs/curriculum/sources/` with its PDF, images and extraction metadata.
2. Extract exact learning outcomes from the appropriate programme and edition. AEP, teacher-guide examples and assessment items are distinct references.
3. Check selected wording, markers, class and placement against the rendered PDF. Record uncertain records as `unverified` with a reason; do not put them into verified-only selection.
4. Preserve source constraints and distinguish official guidance from application choices.
5. Run the catalogue loader tests after adding or changing records.

The shared practice registry selects structured maths or manual drawing/data tasks for each available outcome. The content layer prepares and checks the plan; mock mode returns it, and live Meta mode rewrites its short scenarios without changing the maths. Demo or AI provenance is labelled, learning guides remain prepared, and all output requires human review before export. Practice availability does not certify complete coverage of a broad outcome.
