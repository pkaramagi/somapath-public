# SomaPath project decisions

Last updated: 2026-10-31 (Africa/Johannesburg).

This is the central record of decisions from the project guide and our conversation. It separates user requests, implementation choices and unfinished work. Read [Scope](#scope) and the [30–31 October consolidation](#2026-10-31-session-consolidation-and-current-state) for the current position. Dated entries retain the history; later scope decisions supersede the earlier behaviour they identify. Older blueprints in `docs/planning/` do not override the current scope or `AGENTS.md`.

## 2026-10-28: Job 20 end-of-term mathematics test builder

Muse chooses a proposed paper blueprint only: eligible outcome IDs, item order/type/difficulty, proposed item scores and brief reasons. Code checks membership, verification/practice availability, topic spread, necessary-only repeats, a gentler first item, whole scores/ranges, totals and bounded wording. Rejected, malformed, refused or truncated replies use a clearly labelled prepared blueprint with reasons; timeouts and service failures retain the teacher's work and offer retry. No item wording, answer, worked solution, citation or score-step scheme is written by Muse in this feature.

Existing prepared builders supply and calculate every item, and workbook checks must pass. Proposed item totals (5–40) are distributed proportionally across the existing scoring criteria by largest remainder; evidence wording and worked solutions are unchanged. All items are compulsory, with 2–6 items and a teacher-selected duration. This is a classroom proposal, not an official UNEB paper format. Teachers can swap outcomes, remove items or adjust scores, then rebuild with no model call. A fresh review is needed after edits. Separate student and scoring-guide PDFs are rebuilt and checked on the server. Job 21 remains on hold; no integration-authoring work is included.

## 2026-10-28: Job 10 term timetable

Requested: a Muse-drafted scheme of work, reached from Uganda Choose, for the selected subject, class and term. Teachers choose teaching weeks and weekly lessons, review/edit titles and activities, move period rows, print a landscape A4 table or copy it, and open a workbook for a row's verified outcome. Catalogue outcome membership, coverage, order, topic periods and week capacity are checked in code. Invalid Muse output is rejected with reasons and an explicit prepared-plan offer; earlier edits are retained until replacement is accepted.

Implementation choices for lead review: weekly lessons default to the topic period total divided over 12 weeks, rounded up, because no separate weekly allocation is stored. A lesson row is one 40-minute period. Prepared/demo plans use topic labels with blank activity lines, so code does not author teaching content. Some catalogue terms are partial; the screen and printout state that limitation. Settings must fit source period totals within the permitted tolerance so a prepared fallback is always possible. Changed schedules permit a 10% period-total variation, with necessary prepared-plan reductions shared across topics without dropping any available outcome. Text guards detect common spelling, name and personal-data patterns, with human review for their semantic limits. Live Muse verification is reserved for the lead; Job 10 uses mock and fake clients only.

Lead review on merge: a lesson line that breaks a wording rule now keeps the prepared wording for that lesson only, and the response lists it under `kept`; structural problems (outcomes, order, period totals) still replace the whole plan. Lesson titles may use title case: only a capitalised pair after a lowercase word counts as a name there, and the official topic title is exempt. Screen and print styles moved from a separate CSS file into `index.css`.

## Scope

| Decision | Source and status |
|---|---|
| Start Uganda with lower secondary. Defer primary. | User decision. The user is still checking primary materials; this is not a verified statement about national curriculum policy. |
| Start with Mathematics, Senior 1, then expand through verified source material. | The initial S1 slice is implemented. The app now also has S2 mathematics, selected S3/S4 mathematics and English practice; use `AGENTS.md` and the subject coverage records for exact availability and limitations. |
| Expand S1 topic coverage before further paid testing. | User decision. Representative practice now spans all 14 topics and 31 selected outcomes; 38 other source outcomes remain pending. |
| Keep Uganda and Zambia curricula separate. | Project rule. Uganda lower-secondary workbooks and Zambia Nursery/Reception activity packs have separate catalogues, contracts and studio journeys. Zambia ECE packs are implemented; supplied Zambia O-level references do not imply implemented O-level practice. |
| Keep mainstream lower secondary separate from AEP. | Curriculum-grounding rule. AEP levels must not be treated as mainstream S1-S4 classes. |

## Curriculum files and verification

| Decision | Details |
|---|---|
| Accept original PDFs and Markdown extraction bundles. | The user can add existing files without renaming or restructuring them first. We organise them after inspection. |
| Keep all source files together. | Preserve the original PDF, `full.md`, images and extraction metadata. MinerUI output is a transcription aid; selected outcomes are checked against rendered PDF pages. |
| Group Uganda references by subject. | Maths belongs in `docs/curriculum/sources/uganda/lower-secondary/math/`; English belongs in `english/`. The shared textbook specification stays at the lower-secondary level. This folder choice was explicitly requested by the user. |
| Use structured JSON for the application catalogue. | Keep reference documents under `docs/curriculum/sources/` and runtime records under `backend/data/curriculum/`. No database for the MVP. |
| Preserve official wording. | Do not simplify or rewrite quoted syllabus outcomes. Record source title, page references, country, class, stable application ID and verification status. Teaching explanations are separate generated content. |
| Keep coverage auditable. | The original S1 practice slice has 31 source-checked outcomes across 14 topics against 69 source bullets. This is not the size of the whole current catalogue. Track each class/subject in [S1 coverage](curriculum/S1-COVERAGE.md), [S2 coverage](curriculum/S2-COVERAGE.md), [S3/S4 coverage](curriculum/S3-S4-COVERAGE.md) and [English coverage](curriculum/ENGLISH-COVERAGE.md). Availability is representative practice, not complete teaching or assessment of every skill within a broad outcome. |
| Keep verification claims narrow. | Here, verified means the selected wording and source placement were checked against the supplied PDF. It does not establish current implementation status, educational quality of generated work, or official approval. |
| Preserve the syllabus hierarchy explicitly. | The initial S1 implementation has four source-backed themes and 14 topic records linking its 31 practice outcomes through `topicId`. Expanded catalogues retain explicit source-backed relationships. Topics hold class, subject, term, exact competency, source pages and discrepancies. The UI follows Term → Theme → Topic → Learning outcome; competencies remain separate from the specific outcomes. |
| Keep both source claims where labels differ. | Navigation uses the programme planner. Detailed claims remain alongside it for Algebra 1's theme, reflection periods and the differing coordinates, construction and line-equation titles. These are source differences, not silently corrected errors. |

### What 2019 means

The supplied Uganda Mathematics Syllabus carries **copyright 2019** on printed page 1 (physical PDF page 3). The year is a source-document identifier, not a school year or proof that the document is the latest syllabus. A 2024 download URL does not establish a new edition.

The runtime curriculum's `effectiveStatus` remains `unknown`. Current implementation status and any later revisions have not been confirmed.

The UI and PDF now explicitly display **"NCDC Mathematics Syllabus · copyright 2019"**. The About view explains that this does not confirm the latest edition. Internal IDs containing `2019` remain stable.

## Teaching style requested by the user

Expansion requirements (2026-10-26): cover a first usable set across all 14 mapped S1 topics before further paid testing. Topic availability must not imply every outcome is implemented. Content follows the exact source outcomes and their intended skills; scenarios support those skills. Use varied fictional people and settings across Uganda, including Fort Portal, Nebbi, Arua and Kalangala. State quantity units explicitly (bags, litres, kilograms and shillings); keep prices realistic and avoid overusing Mama Mary. Improve generation speed by preparing checked maths locally and requesting scenario wording from Meta. Clarity takes priority over making stories brief. Add accessible content-loading skeletons, including single-activity regeneration, while preserving existing drafts after failure. Defer paid provider benchmarks until the expansion is ready; offline correctness checks continue during development.

1. **Use simple English.** Write short sentences, use familiar words and explain one idea at a time.
2. **Explain new maths words.** Introduce words such as base, digit, place value, remainder and abacus with a small example before relying on them.
3. **Start with a believable story.** Use named fictional characters, familiar places and a clear reason to count or calculate. Avoid flat prompts such as "A produce stall records a count in base five."
4. **Use the user's example as the model.** Mama Mary has a mango stall at Nakasero Market. During the busy mango season, she puts mangoes into bundles of five so she can count them quickly.
5. **Follow the learning sequence:** story → visual or idea → worked steps → learner practice.
6. **Keep the story and maths consistent.** Numbers, objects, units and answers must agree. Fictional counting rules are teaching devices, not factual claims about how a real market operates.
7. **Keep official and generated text distinct.** Simple explanations must not be presented as official syllabus wording.

For example:

> Mama Mary has two groups of five mangoes. That makes 10 mangoes. She has three more. So she has 13 mangoes altogether.

The content library now varies 23 fictional adult names and 20 Ugandan settings, including Fort Portal, Nebbi, Arua and Kalangala as requested. Prices and quantities retain explicit units. Real places are settings, not claims about actual routes or bearings. No learner personal information is collected.

## Interface and workbook behaviour

- Build a working interface the user can open, with real interactions. The current local preview is `http://127.0.0.1:5173/` while the development server is running.
- Keep the selected country, class, topic and source outcome visible. Source wording is read-only.
- Provide an explanation, a visual example and worked steps before practice.
- Allow activity text and expected answers to be edited. Re-run checks after changes; never silently correct a wrong answer.
- Preserve the current draft when generation or export fails. Keep the draft in browser `sessionStorage` so a refresh in the same tab can restore it.
- Regenerating one activity keeps the other activities and edits. Allow undo of the latest replacement.
- Replace the regenerated activity's title along with its questions, so the title still matches its story. Cancelled topic changes keep the current draft and editor view.
- Edits and regeneration clear the previous review approval. Require human review before export.
- Use an actual server-rendered PDF for print preview, so preview and download share the same layout.
- Export the student workbook and practice answer key as **separate PDFs**. Explained worked examples belong in student learning pages; practice answers belong in the answer key.
- Label demo content on screen and in print. Do not claim that mock content came from a live model.

## Technical choices

These choices follow the project guide and current implementation; they are not separate user approvals of every technical detail.

| Area | Choice |
|---|---|
| Frontend | React + TypeScript + Vite; features, generic components and a typed API client |
| Backend | Node.js + TypeScript + Fastify; separate app construction and server entry point |
| Contracts and checks | Shared Zod schemas; pure, deterministic maths checks; all model output treated as untrusted |
| PDF | `@react-pdf/renderer`, A4, separate export kinds, vector diagrams and print-safe contrast |
| Storage | JSON curriculum catalogue and browser session storage; no database or accounts for the MVP |
| Model mode | Explicit mock or Meta mode; checked mathematics and guides prepared in the content layer; clear AI scenario wording only; full solutions prepared locally; no silent fallback |
| Security | Server-only secrets, validated configuration, restricted CORS, security headers, request limits and generation rate limits |
| Privacy | No collection of learner names or other children's personal data; no full prompts or generated content in runtime logs |
| Iconography | `@tabler/icons-react` for clean, consistent 24x24 vector iconography instead of ad-hoc SVG paths |
| Typography | **Atkinson Hyperlegible** for adult UI chrome (clarity of numbers/symbols); **Andika** for child/learner sheet & question text (literacy letterforms); core **Helvetica** for PDF print parity |
| Target audience | **Teachers & Parents/Caregivers** operate the studio UI. **Learners/Children** receive and work on the printed A4 worksheets (children do not interact with the digital studio) |
| Testing | Vitest, Fastify injection tests, React Testing Library and jsdom; typecheck, Oxlint and Vite build |
| Current visual direction | Paper-white worksheet surfaces, navy source text, teal actions, Atkinson Hyperlegible & Andika typography, and responsive layouts. |

## Current state and open work

- **Working:** representative practice for 31 verified outcomes across all 14 S1 topics, including all nine integer outcomes. The UI shows exact source wording, term and partial-coverage counts. See `docs/curriculum/S1-COVERAGE.md`.
- **Content/provider separation:** authored content and varied scenarios live under `backend/src/content/`. A typed registry selects reusable question families. Providers receive a checked plan and contain no topic branches. Meta returns only short question prompts; maths, units, expected answers, IDs, titles and guides stay prepared.
- **Checked:** workspace typechecks, lint, offline tests and production build pass. Coverage includes hierarchy links, class/subject/country consistency, source discrepancies, cancellation, saved drafts and forged-context rejection. The hierarchy update also rendered 28 A4 PDFs across all 14 topics, checking competency/theme text and layout. No paid Meta call was made. Final suite: **132 tests**.
- **Loading, speed and assessment:** accessible skeletons cover whole drafts and single-activity regeneration, report actual elapsed time and respect reduced motion. Two activities, minimal reasoning, compact JSON and zero automatic retries are the defaults. Plotting, construction and data tasks carry adult-assessment warnings. Actual live speed remains to be measured; real-browser review of the expansion is pending.
- **Browser review completed (2026-10-26):** visual review conducted in real browser at `http://127.0.0.1:5173/`. The workflow works end-to-end (generation, learning guide, practice editing with arithmetic re-checks, PDF preview rendering, review sign-off, and separate student & answer key downloads).
- **Local host convention:** dev servers explicitly bind to `127.0.0.1` (Vite port 5173, Fastify port 3001) to prevent IPv6 `localhost` resolution mismatches and stale port proxying.
- **UI visual enhancements (in progress):**
  - Brand header with official SomaPath logo (`somapath-logo-192.png`) and clean typography.
  - Upgraded studio navigation: modern segmented tabs with step numbering, active highlights, and real-time validation badges.
  - Tactile form controls: modern toggle switch for "Show answers & working", refined input focus rings, and cleaner activity cards.
  - Richer pedagogical graphics: enhanced market mango grouping cards, authentic wooden abacus styling with 3D bead effects, and A4 paper elevation for print preview.
- **Still needed:** confirm the current Uganda syllabus revision and implementation status.
- **Still needed:** the other 38 source outcomes, deeper exercises within broad available outcomes, and classroom review.
- **Live Meta milestone:** the user reports USD 150 credit at dev.meta.ai and configured the key privately. The adapter follows checked official Chat Completions and structured-output documentation, uses the standard Muse Spark 1.3 model and applies existing schema/maths validation. One-activity live requests produced two checked questions and actual separate A4 PDFs. Story review prompted clearer instructions for realistic shilling amounts and explicit debt repayment. Account balance and expiry were not checked; no claim is made that all live stories pass educational review.
- **Provider behaviour:** demo, AI practice, prepared guides and edits remain distinct. Saved drafts retain their provenance, including earlier live drafts. Cross-provider regeneration is blocked. Changed quantities/units, required names/places, IDs or injected answer fields are rejected instead of silently repaired. Limits do not enforce a dollar budget.
- **Official context:** theme and competency text come from the catalogue, never model output or editable workbook fields. They are supplied as read-only drafting context. Preview/export resolves current source context by objective ID, so earlier saved drafts gain the hierarchy without changes to their content. Competencies print in guides/keys; theme, term and topic remain in page footers. The wording prompt version was then `workbook_scenarios_v5` (now `workbook_sections_v8`); live timing remains unmeasured.
- **HTTPS startup:** backend dev/start commands enable Node's system certificate store after a local certificate-chain failure was reproduced. TLS verification remains on. Minimum Node version is now 22.15.
- **Local activation:** the private backend configuration is set to Meta mode. The restarted app reports `modelProvider: meta`, and its proxy serves the actual PDF preview successfully. Saved demo workbooks remain demo-labelled until the user generates a new draft.
- **Still needed:** a live smoke/latency check of the new scenario protocol after expansion, broader content review, production hosting and account usage monitoring.
- **Still needed:** review remaining curriculum outcomes and resolve recorded source discrepancies before using them as verified records.

## Supporting records

- [Agent rules and teaching preferences](../AGENTS.md)
- [Setup and demo instructions](../README.md)
- [Architecture and API behaviour](architecture.md)
- [Meta API setup and live smoke-test record](meta-api.md)
- [Curriculum catalogue conventions](../backend/data/curriculum/README.md)
- [Senior 1 practice coverage and boundaries](curriculum/S1-COVERAGE.md)
- [Senior 1 topic map and source-review record](curriculum/sources/uganda/lower-secondary/math/S1-TOPIC-MAP.md)
- [Uganda source register](curriculum/sources/uganda/lower-secondary/README.md)
- [Zambia source register](curriculum/sources/zambia/README.md)
- [Zambia early-childhood review notes](curriculum/sources/zambia/early-childhood/README.md)

When a new decision is made, update this record. Also update `AGENTS.md` if it changes a rule future agents should follow. Mark proposed changes and unfinished work clearly instead of recording them as completed.


### Full working and clearer English (2026-10-26)

- Preserve the full method because working is assessed: rule, substituted values, intermediate arithmetic, conversions and simplification, final answer with units, and a check where useful. Do not invent official marks or claim an official marking scheme.
- Expanded deterministic solutions for fractions/decimals, percentages, algebra, line equations, prime factors, HCF/LCM, sequences, bearings, business, time and base arithmetic. Drawing/data guidance includes the method and assessment checks. The same solution functions serve examples, on-screen answers and separate answer-key PDFs, including older drafts.
- Revised prepared scenarios and Meta instructions: familiar words, short complete sentences, one idea at a time, enough context about the person/place/situation, explicit quantities, and a clear question. No arbitrary minimum story length. Clarity takes priority over shortening output for speed.
- Shared story limit is 800 characters; assessment guidance is capped at 1200. Meta wording protocol was v5 at the time (now v7, capped at 400 + 450 per passage); output budget is capped at 700 + 700 times the activity count, or the configured maximum if lower. Maths and solutions stay local; minimal reasoning and zero automatic retries remain. No paid call was made.
- Answer-key activities start on fresh pages; long worked solutions may continue onto additional pages. Draft wording already saved in the browser stays as edited; generate a new draft to see the new scenario templates.

Validation for this update: 169 offline tests pass, alongside typechecks and lint. Rendered 62 PDFs for all 31 supported outcomes (student and answer key); checked printable bounds and footer clearance. Visually reviewed sample fraction, algebra, base arithmetic, sequence and reflection solutions. No paid Meta call was made; v5 live wording and timing remain untested.


### Maths notation and careful copying (2026-10-26)

- Display fractions, expressions and worked steps using mathematical notation while keeping explanations in simple English. Maths remains checked in structured data; the model does not generate executable TeX. Rendered notation is derived, not another editable/stored answer. Preserve every source line and the full working.
- Use lazy-loaded KaTeX with bundled fonts and MathML on screen, and MathJax 4 vector output in the existing React PDF exports. Both use the same notation source. Unsupported/ambiguous source stays literal. No paid call is added.
- Copy offers plain text and LaTeX separately. Question-only copies never add an answer. Full working requires the answers to be shown. Clipboard errors reveal selectable text, and stale working is hidden after changing a question or hiding answers. Selection copying keeps complete fractions, signs, base labels, units and line breaks without duplicate MathML. Native Windows line endings are preserved.
- Copy is text only. Table counts are included; graphical questions identify the missing figure and ask the user to keep the student PDF diagram. PDF maths is vector artwork; use the app copy controls for dependable text rather than assuming PDF selection will reconstruct fractions.
- Fixed mobile navigation overflow discovered during the actual browser review. Increased working text and fraction sizes and separated each solution row for legibility.
- Checked 62 PDFs across all 31 supported outcomes: 232 pages, no printable-bound or footer collisions in text or maths drawings. Visually reviewed fraction, base and algebra outputs. Browser checks at desktop and 360-pixel width verified actual plain/LaTeX clipboard values, selection copying, answer exclusion and no horizontal overflow. All browser generation responses were offline mock fixtures; no Meta credit was used.
Final notation checks: typechecks, lint, 217 offline tests and production build pass. Browser clipboard, selection, mobile layout and solution-row checks pass. No paid Meta call was made.

### Ugandan question-setting concern (2026-10-26)

The user questioned whether our current questions reflect how mathematics questions are set in Uganda. Review of the supplied NCDC S1/S2 sample original PDF (pages 2–4), also checked on NCDC's site, found an important gap: our independent, often scaffolded question templates do not implement the reference's mix of short response and extended, linked tasks with scoring evidence. Syllabus coverage, local names, clear English, correct arithmetic and good typesetting do not by themselves establish assessment authenticity. See [the question-setting review and original proposed example](curriculum/S1-QUESTION-STYLE-REVIEW.md). Future design must benchmark the reference rather than reproduce questions or transplant S2/UCE skills into S1. The user later chose the full NCDC blend; see "NCDC sections and the 3-step studio" below. No paid call or app behaviour change was made in this review.

### NCDC sections and the 3-step studio (2026-10-26)

The user asked for a review of the questions, the UI flow and the UX, and approved a plan with three choices: the full NCDC blend of question types, a 3-step flow, and Meta writing stories only under stricter rules.

- **Question style.** Workbooks are built from sections: guided practice, short-response items, extended items (one situation with linked parts) and an optional Situation of Integration. The structure follows the NCDC S1/S2 sample items and the S1 prototype teacher guide (scenario, support, resources, task; C1–C4 marked 3/3/3/1). All 31 available outcomes support every section. Short items are exam-style sentences built from checked data. Situations of Integration are original, one per skill. Marks and rubric indicators are proposals for teacher review, not an official marking scheme. See [the question-style review](curriculum/S1-QUESTION-STYLE-REVIEW.md).
- **Content quality.** One builder per topic family replaces the two legacy pipelines and the name-swapping rewrite, which caused wrong pronouns. Characters carry their own pronouns. Story frames vary (cooperatives, SACCOs, bus parks, school bells, health centres, boda boda stages). Difficulty changes number size and steps. Repeated and trivial items are errors. Line equations print as y = x − 1; years are singular when there is one.
- **Edit safety.** Extended items record the numbers their answers depend on (`facts`). Short items must keep their checked numbers. Either edit is reported, never repaired.
- **Meta.** Meta rewords teaching passages only (prompt version `workbook_sections_v8`). Short items and part questions are fixed. A plan with no passages makes no paid call. No paid call was made during this change.
- **UI.** Three steps under a context bar: Choose (search, topics by term, outcome cards, section plan), Review and edit (sections, Save/Cancel editing, a new version per section with Undo, Show original, Restore original, answers and marking switch), and Export (checklist, both PDF previews, two downloads). Every disabled control states why. Confirmations are in-page dialogs. Drafts are kept in `localStorage` under a new versioned key, so drafts saved before this change do not reopen. Styles follow the skill tokens (16px base, 14px minimum, visible borders and focus ring), mobile first.
- **Verification.** Typecheck, lint, 232 offline tests and the production build pass. All 31 outcomes × 3 difficulties × 20 variations generated with no checked errors. PDFs were rendered and visually reviewed for several outcomes. The full journey was driven in headless Edge at 1280px and 360px against a mock API: generate, edit, reload, restore, sign off, preview, and both downloads, with no console errors and no horizontal overflow.
- **Still open.** Classroom review of item demand and wording, treatment of consequential errors in marking, a live Meta check of reworded situations, and the 38 S1 outcomes not yet available.

### Planned periods and topic time (2026-10-27)

- Each topic shows the syllabus planner's planned periods (15 per topic in Term 1, 12 in Terms 2 and 3) with the time they represent, on the topic list, the context bar and the PDF header. Reflection notes the source conflict (planner 12, detailed page 10).
- One period is 40 minutes, as confirmed by the user. The supplied mainstream syllabus does not state a period length, so this is recorded as a project setting (`PERIOD_MINUTES` in `shared/src/curriculum.ts`), not a syllabus fact.
- Periods are displayed only. They do not change how many items a workbook contains; the teacher still chooses.
- Meta rejections now log a reason (the rule and passage ID, never the text), and the rewording check compares numbers by value, so "08:00" and "8:00" or "−3" and "3 below zero" agree. The user-facing message says the AI wording was not used and why.

### Topic explanations, Ugandan exam style and answer layout (2026-10-27)

- **Topic explanations** now follow the chapter order in the NCDC textbook specification: key words, "What you already know", the idea, steps, a worked example, mistakes to avoid and a summary (`backend/src/content/topic-notes.ts`). There are 14 topic notes and 30 skill notes, written in original simple English. Each topic has a teacher note citing the NCDC S1 prototype teacher's guide, or the syllabus's suggested learning activities for Algebra 1 and Business arithmetic, which the prototype guide does not cover. Learners see the explanation as page 1 of the student workbook; the teacher note appears on screen and in the answer key only.
- **Ugandan exam style.** The user pointed to public collections of Ugandan S1 papers and notes (github.com/Fresh-Teacher: s1-past-papers, s1, s1-notes). These are unlicensed third-party documents, so they were studied for style only; nothing was copied, and they are not stored in the repository. Findings applied:
  - 4 marks per short-response item and 5 per extended part.
  - "Without using a calculator, work out…" for fraction and decimal items.
  - Base-to-base conversions (for example, base two to base six) at the harder level.
  - Integration tasks addressed to the learner ("As a mathematics learner, …").
  - The notes contain several mathematical errors, so they were not used for content.
- **AI fallback.** A passage whose AI rewording breaks a rule keeps its prepared wording and is labelled "Prepared wording", with a notice. Answers are never touched. The rule broken is logged, never the text. Replies that break the contract itself (shape or IDs) are still rejected whole.
- **Answer layout.** "Answer:" and the value share one line. Working is indented under a rule, and the marking table sits below it. Only fractions, powers and base subscripts are typeset in the PDF; other lines are plain text, so working stays aligned. Maths glyphs are scaled to match the body text, and there is more space between typeset lines.
- **Workbook size from teaching time.** When a teacher chooses a topic, the section counts are pre-filled from the outcome's teaching time: the topic's planned periods divided by its syllabus outcomes. Under 2.5 periods gives 2 guided, 4 short and 1 extended item. From 2.5 to under 5 adds an item to each and a Situation of Integration (3/6/1). From 5 periods up gives 4/8/2 with a Situation of Integration. A note explains the suggestion, the teacher can change any count, and a button restores the suggestion.
- **Varied story settings.** Each guided skill has about ten story settings, such as ten journeys, ten business settings for each calculation and ten record books for bases. A draft uses each setting once before it repeats any. `backend/scripts/story-repeats.ts` and a registry test check that the worked example and guided items in one draft never share a setting.
- **Data tables.** When a story says "the table shows", the workbook prints a real table with borders, on screen and in the PDF. Its columns are headed by the category and what was counted, such as "Grain" and "Kilograms sold". The chart below the table shows only the empty axes; the bars appear only in answers and worked examples.
- **AI rewording keeps each story's own shape (prompt `workbook_sections_v8`).** Live Meta wording turned different settings into one template ("X is a trader in Y. She buys Z. The buying cost is …"). It also added "Loss means …", which told the learner the outcome, and it dropped the question. The prompt now asks Meta to keep each story's setting, events and order, to keep the question, and never to reveal a result. A passage keeps its prepared wording when the AI gives away profit or loss, drops the question, or opens the same way as another reworded story whose prepared opening was different.
- **Percentage profit or loss.** Guided stories ask for the "percentage profit or loss", so the learner decides which it is. Short items name it ("Find the percentage loss"), as Ugandan papers do. About one item in three is a loss. Without other expenses, the working uses C.P. and S.P. instead of "total cost".
- **Wider cast and settings.** The cast now has about 100 names from many regions and 70 towns. Shared pools in `backend/src/content/settings.ts` hold jobs and offices (such as LC chairperson, VHT member, bursar, matron, extension officer and SACCO treasurer), 30 businesses with goods, 25 community events, and invented schools, hospitals, clubs, companies and places of worship. Only the town in those names is real, so no story makes a claim about a real organisation. Business and time short items now vary their setting instead of always reading "Goods bought for …".

## 2026-10-27: Senior 2 mathematics

- **Order and depth.** The user chose S2 first, then S3, then S4, with about two representative outcomes per topic as in S1. S3/S4 question style will come from papers the user supplies.
- **S2 catalogue.** All 13 S2 topics are recorded with their sources; 21 outcomes in 12 topics have practice. See [S2-COVERAGE.md](curriculum/S2-COVERAGE.md). Vectors and translation waits for column-vector notation.
- **Class picker.** The Choose step starts with a Senior 1 / Senior 2 choice; the header and PDF filenames show the class.
- **Notation.** Surds (√), set symbols (∪, ∩, ′), inequalities (≤, ≥, <, >) and π are typeset on screen and in the PDF, because Helvetica cannot print them. Universal set is U; "A only" is written n(A ∩ B′). π is given as 22/7 or 3.142, as in Ugandan papers.
- **Style sources.** The NCDC S1/S2 sample items and syllabus sample assessment strategies ground the question shapes. Fresh-Teacher S2 papers and notes were studied for style only; they mix old-curriculum and S1 content and contain errors, so no item is copied.
- **Repository.** The project is kept in a private GitHub repository during development (branches master, ncdc-sections-redesign, s2-mathematics). A public copy with the official source documents removed from its history was published for the hackathon on 2 November 2026.

## 2026-10-27: All S2 outcomes, less repetition, Muse features for the hackathon

- **Hackathon.** SomaPath is entered in Meta's Global AI Developer Hackathon (submission due 2026-11-04, 9 PM ET). The user chose Muse features first, then a few S3/S4 topics; full S3/S4 and English follow the hackathon. Small paid live calls are approved (about 50, each logged in `docs/meta-api.md`).
- **All 57 S2 outcomes** have practice, including Vectors and translation (column vectors are written "(3 over −2)" and typeset as columns).
- **Repetition.** Explanations are said once per draft: a sentence repeated word for word in a later guided story is dropped, unless it is a question or carries a number. Every outcome (S1 and S2) has a second, different extended scenario for the second extended item.
- **Diagrams** are drawn by code from checked data for distance–time graphs, number lines (open and filled circles), inequality regions, Venn regions, vectors, enlargement, rotation, right-angled triangles and arrow diagrams. Muse Image is not used for maths diagrams because it cannot guarantee exact labels.
- **Muse features.** (1) Past paper → outcomes: Muse reads a photo or PDF and maps each question to an outcome ID restricted to the verified catalogue; the file is not stored. (2) Local context: one teacher line sets stories where learners live; with it, towns may change but names, numbers and units stay locked. (3) Wording review: suggestions are kept only when their quote exists and their numbers are unchanged, and are applied only by the teacher.
- **Gender-neutral roles.** Story names are random, so job titles are gender-neutral (a live Muse review caught "Ssemwanga, the matron"); a test enforces this.

## 2026-10-27: Learning from Ugandan papers

- **Purpose of `docs/uganda`.** The user supplied about 150 S1–S4 papers, scoring guides and notes as learning material to improve the questions, scoring and Muse prompts. Findings are in [UGANDA-PAPER-STYLE.md](curriculum/UGANDA-PAPER-STYLE.md); the real UNEB UCE 2024 and 2025 papers are the strongest evidence. Stories and numbers stay our own: the papers contain many errors.
- **Items and tasks.** Extended items are headed "Section C: Item 1", with the situation, a bold "Task" line and parts (a), (b), (c). Instructions use the 2025 UNEB verb: "Respond to all parts of this item."
- **Scores, not marks.** New-curriculum papers and guides say "scores". Answers with a unit get a separate unit score, as in the UNEB sample guide. Every part's scoring table carries "Accept any other correct method", and decision parts add "Accept either decision when the reason follows from correct figures". The answer key ends each extended item with a Part / Score / Total table. Totals stay at about 4 per short item and 5 per part; they are proposals.
- **Money.** Assessment text writes "Shs 12,000"; guided stories keep "12,000 shillings". The Muse unit check treats Shs and shillings as the same unit.
- **Real places.** Muse is told that real towns are settings only: no distances or bearings between real places, no invented national facts, no real armed groups or violence (prompt `workbook_sections_v11`).
- **Tax bands and rates in questions** are stated "for this question" and are not Uganda's current PAYE rates; hire purchase, depreciation and exchange figures are likewise teaching values. Results that would be part-shillings or fractional people are rejected by the calculators, never rounded.
- **Every extended item ends with a decision.** All 224 extended items (S1–S4) end with an advice or decision part based on calculation, and each situation ends with what the person must decide. New limits are drawn at least 10% (or 2 whole units) from the computed value so either decision can occur without rounding doubts, and are protected as facts. A test enforces this; `backend/scripts/decision-audit.ts` lists any gaps.

## 2026-10-27: Muse writes, code checks

- **Muse writes the extended items.** Because Muse is central to the hackathon entry, Muse now writes each extended item (situation, numbers, linked parts, closing decision) instead of only rewording prepared ones. Checkable parts are task data in the outcome's skill schema; the studio calculates answers, works out the decision from Muse's threshold (refused within 10%), writes the guide and checks facts, hints, gendered titles and real-town directions. A refused item keeps the prepared item, labelled. Items Muse wrote show "Written by Muse". Outcomes without a calculated skill (drawing and data-collection outcomes, the S1 bean-trader case study) keep prepared items.

## 2026-10-27: English begins; tables; review fixes

- **English (first slice).** Nine verified English outcomes have practice: punctuation (S1, S3), sentence transformation (S1 conjunctions, S2 reported speech, S2 relative clauses, S3 habitual past), functional writing (S1 formal letter, S4 letter of application) and creative writing (S3 composition on integrity). The English catalogue (354 outcomes) is loaded; outcomes without practice stay hidden.
- **English: Muse writes, code checks.** Muse writes the short items and writing tasks; guided items are prepared. Code checks what it can: a punctuation item keeps every word in order and changes only punctuation; a transformation uses the required structure and keeps the source's ideas; a writing task is complete, safe and within the class word range. Code cannot prove a key is the only correct answer, so every English key says it is a proposal; writing is marked by the teacher with a fixed rubric template (task and content 4, organisation 3, format and register or development 3, language 5), never a model-written rubric. A failed item keeps the prepared one, labelled. Nothing English is reworded.
- **Tables.** Tax bands and frequency data are printed as tables derived from the checked task data, as UNEB papers present them.
- **Units on answers.** A bare-number answer is shown with the unit its question names and with thousands separators (display only).
- **Helper agents.** Briefs in `docs/agent-briefs/`; reviews in `docs/reviews/`; each agent works on its own branch and worktree.

### Fixes from the teacher review of the drafts

- **Situations of Integration carry their own data.** Every number, condition and threshold a task needs is in the scenario or task text; Support gives hints only (a test checks that no number appears only in Support). Prompted by the review in `docs/reviews/MATHS-DRAFT-REVIEW.md` (PROB-G, INT-F).
- **Decimals are worked as decimals.** Addition and subtraction line up the decimal points (10.25 − 2.00 = 8.25), multiplication counts decimal places and division makes the divisor a whole number. Fraction addition uses the lowest common denominator and does not rescale fractions that already share it. Base addition and subtraction are worked in columns in the given base, with base ten only as a check.
- **Stories fit their numbers.** "Part of one whole" stories (a garden, a book) are used only when every part and the total are at most one; decimal practice uses kilograms and litres. Real-world quadratic stories have exactly one positive root and say why the negative one is rejected. Multi-storey buildings with lifts are set in large towns.
- **Linear programming uses whole-number corners** where possible; a fractional corner is never used to work out a profit. The working tests the whole-number points next to it instead.
- **Assessment items do not give the equations to form.** Extended quadratic items ask the learner to form the equation; guided simultaneous-equation stories ask the learner to write the two equations. Naming the method stays only where the outcome is the method (SIMEQ-A, SIMEQ-B, ALG2-E).

### English fixes from the paper study and item-design review

- **Writing rubric** uses the categories of the UNEB 2024 English sample scoring guide: format (or form) 3, content 3, then one score each for spelling, tense, punctuation, sentence construction and vocabulary or register (11). The allocation is labelled a SomaPath proposal; word ranges are labelled SomaPath suggestions.
- **Controlled items score 1**, as in the NCDC S1–S2 sample items.
- **Writing space** in the student PDF follows the task: about one line per ten words asked for, up to two pages.
- **No English Situation of Integration** until an English rubric exists; the C1–C4 shape is not an English writing grid.
- **Muse-written guides for open English questions** are marked "not checked"; the note on Muse items says SomaPath checks structure, not that a key is complete.
- **Writing tasks say "You may invent names and details"**, so no learner has to disclose personal or family information.
- **British English** is required in every Muse prompt (Uganda uses British English).

## 2026-10-27: Zambia ECE (Stage 1 decisions)

- **Scope.** Zambia ECE covers Section A and Section B for two learning areas only: **1.1 English Language** within Pre-Literacy and Language, and **2.1 Pre-Mathematics and Science**. Zambian Languages and Creative and Technology Studies are deferred.
- **Language.** Materials will be English first.
- **Audience.** The teacher is the main user. Each pack will also have a parent take-home activity because the syllabus asks for parental feedback.
- **PROPOSED Stage 2 format — not approved.** The pack would be an activity pack, not a Uganda-style workbook: a teacher activity card with materials, steps, what to say and a read-aloud story; a learner picture sheet for counting, circling, tracing, matching and colouring with almost no text; a separate observation checklist built from the expected standard with no marks; and a parent take-home page.
- **Separation from Uganda.** Zambia remains a separate curriculum. Nothing from this Stage 1 extraction goes into the application catalogue.
- **Stage boundary.** Stage 1 is source extraction and rendered-PDF verification only. Format design, catalogue modelling and implementation wait for review.

## 2026-10-27: Zambia ECE (Stage 1 review decisions)

Stage 1 was reviewed against rendered PDF pages (printed pages 1, 11, 31, 32, 34, 57, 63, 75 and 78, among others) and accepted. The user decided:

- **Age labels.** Section A is **3–4 years (Nursery)** and Section B is **4–5 years (Reception)**. Three introductions agree on this; the Section A heading on printed page 1 ("SECTION A: 4 - 5 YEARS") is treated as a printing error. The app shows these labels; the source record keeps the printed heading and the discrepancy note.
- **Duplicated rows.** Printed page 34 repeats the two Section A rows on page 33 (`0.1.2.1.1`, `0.1.3.1.1`). This is a printing duplicate; each competence is counted once.
- **Malformed codes.** The printed Section B English codes `02.3.3.1` and `02.9.6.1` are shown to teachers as printed, but app identifiers use the corrected forms `0.2.3.3.1` and `0.2.9.6.1`.
- **Spelling.** Teacher-facing text uses **corrected spelling in British English** (for example "batter system" → "barter system", "livings things" → "living things", "colored" → "coloured", "min computers" → "mini computers"). Corrections change spelling only, never meaning, number ranges or codes. The Stage 1 source records keep the printed wording, and each correction must be listed beside the original so a reviewer can trace it.
- **Still open.** Listening and Speaking rows marked "Markdown only, not checked" must be fully checked against the PDF before they are used in a pack.

## 2026-10-27: Zambia ECE (Stage 2 review decisions)

The Stage 2 design (`docs/curriculum/ZAMBIA-ECE-PACK-DESIGN.md`) was reviewed and approved with these amendments:

- **Muse writes the scene, code checks it.** As with Uganda extended items, Muse proposes the pack scene as structured data: setting, objects chosen from the reviewed icon allow-list, counts, groups and match pairs, within the competence's limits. Code checks every value (range, allow-list, one-to-one matching, count equality) before rendering. A refused scene keeps the prepared scene and is labelled. Muse still writes the read-aloud story and spoken prompts. It never writes competences, standards, codes, checklist indicators or IDs.
- **Lighter Nursery sheets.** A Section A (3–4 years) learner sheet has at most two task bands and about six learner responses. Reception keeps the design limits.
- **Currency registry.** Record the Heritage Series (launched 31 March 2025: coins 5n, 10n, 50n, K1, K2, K5; K10 banknote) and the earlier notes that remain legal tender, such as the old K2 and K5 notes, with source and check date.
- **Catalogue registration.** `zm-ece-2024` is registered in `backend/data/curriculum/curricula.json` alongside its new catalogue file.
- **Open questions answered.** Four separate downloads (no ZIP yet); 12-learner landscape checklist; checklist indicators locked; parent page keeps the feedback line and the paper-only initial/date line; schematic money icons until permission for official images; the agent drafts name/picture/object allow-lists for user review; Muse provenance appears on the teacher card and in the app, not on the parent page.
- **Syllabus wording — provisional.** For the hackathon demo, teacher cards and checklists show the exact competence and expected standard with a source reference (title, 2024, printed page). The syllabus is marked all rights reserved; permission must be settled before any public release. This decision is provisional.
- **Demo / AI switch.** The top bar has a "Demo | AI (Muse)" switch for new drafts, past-paper reading and the wording check. The server keeps its configured mode as the default and also offers the other one: demo always, AI only when a key is set (the health check lists `availableProviders`). The choice is remembered in the browser. A new version of one section always uses its draft's own mode, so a draft never mixes the two. Asking for AI mode without a key gives a clear error, never a silent switch to demo.
- **English answers are full sentences.** Every proposed English answer, prepared or written by Muse, must be a full, correctly punctuated, grammatical sentence; code refuses fragments (no capital or end mark, under four words, no verb, an unfinished ending, unclosed quotation marks). Learner instructions and scoring say a short or unfinished sentence scores nothing, as in Ugandan marking. English items copy as plain text only; LaTeX copy is for mathematics.
- **English listening.** Four listening outcomes (S1 travel announcements, S1 rules at a new school, S2 a talk on rights and responsibilities, S4 news bulletins). The teacher reads a script aloud twice; the script is printed only in the answer key and shown to the teacher on screen, never in the student workbook. Every answer must quote the script exactly and be a full sentence; scripts suit the class (90–200 words at S1 to 160–320 at S4). Speaking and pronunciation are planned next: task cards with a teacher checklist, and word lists with sorting tasks.

## 2026-10-27: Zambia ECE pictures, colouring and illustrations

The user asked for more drawings in the early-childhood packs: more objects to count, colouring pictures and story illustrations.

- **Picture library.** Pictures are shared outline data (`shared/src/zambia-ece-icons.ts`), drawn in code, never by an image model, so every count stays checkable. There are 32 pictures: food, animals, everyday objects and nature. Each shows one object. `backend/scripts/zambia-ece-icon-sheet.tsx` draws them all on one A4 review sheet.
- **Held back.** The sun is not a counting object, so Muse cannot choose it for counting and the checks refuse it in count groups. The goat, cow and dog were redrawn (rounded bodies, side-view heads) and returned to counting. A Zambian ECE teacher should review every picture before release.
- **Names approved.** The user approved the 20 fictional names Muse may use (Bwalya, Bupe, Chanda, Chileshe, Chipo, Chisomo, Kondwani, Likando, Luyando, Mapalo, Misozi, Monde, Mulenga, Musonda, Mutinta, Mwansa, Mweemba, Namukolo, Tandi, Thandiwe).
- **Colour and count.** The parent take-home page has a market-stall scene to colour, showing a checked number of the pack's counting object on the table. The teacher card shows the same scene small. When Muse's scene is accepted, the colouring scene uses Muse's object. People are not drawn.
- **Learner sheet unchanged.** The Nursery sheet keeps its two task bands and six responses; the colouring scene is not a learner-sheet task.

## 2026-10-27: Zambia ECE starter set complete (Stage 3d)

All eight starter competences now have a prepared, checked activity pack: Nursery (3–4 years) Recognise numbers, Use mathematical operations in everyday life, Create simple shapes, Demonstrate left to right eye movement and Trace lines and patterns using templates; Reception (4–5 years) Recognise numbers, Recognise money and Sound out initial sounds in words. Exact wording, codes and pages come from the Stage 1 extraction.

- **New picture tasks.** Adding and taking away (crossed-out pictures are taken away), tracing shapes, tracing pre-writing patterns, matching a picture to the same picture, and initial sounds (the teacher says each picture's name; the learner circles the one that starts with the letter's sound). Each has deterministic checks: the source limits "sum of 5" and "difference of 4" are catalogue data; a sound row must have exactly one picture with that reviewed first sound.
- **Money pictures** are simple labelled drawings of the 50n, K1, K2 and K5 coins and the K10 note, not copies of official designs. The teacher card asks for real money or authorised copies under supervision.
- **Muse.** Muse writes the scene, story and spoken prompts for the two count-and-trace packs only. In AI mode the other six packs return their prepared content, labelled on every field "Muse does not write this activity yet". Extending Muse to them needs per-pack prompt jobs and checks.
- **Spelling.** The printed "shorty lines" is recorded with the correction "short lines"; teacher-facing text uses the correction.
- **Known gaps.** Letters on the sound sheet use Helvetica (two-storey "a"); a self-hosted Andika font with a single-storey "a" is still to do. The sound pictures and their spoken names need checking by a Zambian ECE teacher.

## 2026-10-27: Zambia ECE screens redesigned for teachers

Follows [docs/reviews/ZAMBIA-ECE-UX-REVIEW.md](reviews/ZAMBIA-ECE-UX-REVIEW.md).

- **Choose.** One card per activity with its plain name, purpose and two checked object drawings. "You will get 4 pages to print" and "Collect before the lesson" show before the pack is created. Codes, competence and expected standard sit in a collapsed "Syllabus details". The catalogue response carries `previews` (title, purpose, materials, icon keys), taken from each prepared pack.
- **Review.** The four pages are shown as cards in print order (Teacher card, Picture sheet, Checklist, Parent page), as readable text. Each card has one status line, and the teacher card and parent page each have one Edit button. "Undo my changes" appears only after an edit. One page-level demo notice replaces the per-field labels. The picture sheet is drawn on screen from the real PDF with pdf.js (loaded only when needed), so it matches the paper and works on phones. Other pages can be shown the same way on request.
- **Export.** There are two checks (no private information; practises part of the competence) instead of four, because the review sign-off covers the rest. One main button, "Download the whole pack", gives a single four-page PDF in print order (`part: 'whole-pack'`); the four single-page downloads remain. One reason line explains why downloads are disabled.
- **Icons.** Controls use Tabler icons. Object pictures use the same checked outline drawings as the printed sheet.

## 2026-10-28: Uganda Choose screen reorganised

The Choose screen now has four numbered steps: 1 Subject and class (labelled rows, with "Start from a past paper" underneath), 2 Topic, 3 Learning outcome, and 4 Your workbook. Step 4 holds difficulty, how many questions with the suggested size, the Situation of Integration, an optional "Make the stories local" section, the summary and Generate. On a wide screen the topic list is a sidebar and steps 3 and 4 sit beside it. Teaching-time detail moved into the outcome's syllabus details, and the breadcrumb no longer nests brackets.

## 2026-10-28: Zambia ECE starter set 2 (sixteen more packs) and speaking-only packs

The sixteen content drafts in `docs/content-drafts/zambia-ece/` were reviewed (`docs/reviews/ZAMBIA-ECE-DRAFTS-REVIEW.md`), revised and built into `backend/src/content/zambia-ece/starter-set-2.ts`. The catalogue now holds 24 competences (15 Nursery, 9 Reception), each checked against the rendered syllabus page in the Stage 1 extraction.

- **Circle-the-pictures task.** A new learner-sheet task kind: the teacher says a reviewed rule for each numbered row ("Circle the living things", "Circle the rubbish that goes in the bin", "Circle the part of the body we hear with", "Circle the big one") and the child circles the pictures that fit. `ZAMBIA_ECE_CIRCLE_RULES` in `shared/src/zambia-ece-icons.ts` lists, for each rule, the pictures that fit and the pictures that clearly do not; a row may only use reviewed pictures and must contain at least one of each, so every row has one checkable answer. Size rules draw one picture big and small. The teacher card prints the rule for each row. This replaced the drafts' unrelated matching tasks.
- **New pictures.** Moon, star, banana peel, empty tin, crumpled paper, soap, toothbrush, eye, ear and hand, drawn in the same 64 × 64 outline style. They need the same Zambian ECE teacher review as the others.
- **Speaking-and-doing packs.** A catalogue record may carry `delivery: 'oral'`. Such a pack has no picture sheet (`learnerSheet.tasks` is empty), its checklist indicators are not linked to tasks, and it prints three pages; the learner-sheet export is refused rather than printed blank. The Choose, Review and Export screens show three pages for these packs. Four Nursery English competences use this: tell own name, respond to commands, talk about food hygiene and handle books.
- **Drafts kept.** The agent drafts stay under `docs/content-drafts/` as the record of what was proposed; the built packs differ where the review required it.
- **Open for teacher review.** The rule lists (what counts as living, rubbish, keeps-clean), the new drawings, and whether Reception teachers want written + and − signs.

## 2026-10-28: AI drafts show the prepared draft first, then Muse's wording

In AI mode the studio used to show a spinner for up to a minute, then the whole draft. Now `POST /api/workbooks/generate` accepts `stage: 'prepared'`, which returns the checked prepared draft at once (about 200 ms) without calling Muse; every passage is listed in `preparedPassages` because that is what it is until Muse's version passes the checks. The frontend shows that draft immediately, marks the cards Muse will rewrite as "Muse writing…", then sends the same request without a stage and swaps Muse's result in when it arrives.

- **Edits survive.** A card the teacher edited while Muse was writing keeps the teacher's version; Muse's draft replaces only unedited cards. Labels (`preparedPassages`, `museItems`) are merged per card.
- **Failure keeps the draft.** If Muse fails or is stopped, the prepared draft stays, labelled "Prepared wording", with one plain notice. The teacher can also stop Muse from the notice.
- **While Muse writes,** "New version" and "Continue to export" wait, so nothing swaps under an export or a regeneration. Sign-off is cleared when Muse's wording lands, as for any content change.
- **Demo mode is unchanged:** one call, no stage.
- Two requests per AI draft count against the generation rate limit.

## 2026-10-28: Frontend styling moved to Tailwind 4

The UI agent's redesign (commit 965cf35) installed Tailwind but styled the screens in 860 lines of hand-written CSS. The screens are now styled with Tailwind utilities and the old `frontend/src/styles/*.css` files are gone.

- **Tokens live once, in `@theme`** (`frontend/src/index.css`): the colour system, the type scale, radii, shadows, fonts and this app's breakpoints (xs 480, sm 640, md 700, lg 820, xl 900, 2xl 1000). The default palette, type scale, radii and shadows are replaced, so no utility can produce a colour outside the system or text under 14px.
- **A small component layer** (`@layer components`) holds the primitives used on every screen: button variants, badges, messages, the official-wording block, panel and step heading, form controls, the subject and class pills, the spinner, data and scoring tables, and the skip links. Everything else is utilities in the JSX; repeated utility strings are named constants next to the component that uses them.
- **Accessibility rules enforced while migrating:** every control is at least 44px tall and no visible text is under 14px (the audit now reports only native checkboxes inside 44px labels and KaTeX internals). The per-question Edit control moved below each question so phone-width questions keep the full width. The on-screen "Learner name" line, which the PDF does not print, was removed.
- **Print:** elements that should not print carry `print:hidden`; the body prints white.
- Tests that need a DOM hook keep a semantic class (`paper-upload`, `about-coverage`, `math-text-multiline`, `pdf-page`); the hook carries no styling.

## 2026-10-28: A warmer, clearer look

The user found the UI dull, wordy and unclear, and asked for a blend of modern SaaS, a friendly education app and an East African feel.

- **Palette** (all text pairs WCAG AA): cream paper, deep green for actions, sun yellow and terracotta accents, ink navy for text. **Indigo is reserved for Muse**, with a sparkle icon, so judges see where Muse works (mode switch, badges, past paper, local stories, Generate in AI mode).
- **Type:** Plus Jakarta Sans for headings and buttons; Atkinson Hyperlegible stays for body text; Andika for printed-sheet titles.
- **Local feel:** a kitenge-style triangle band (green, sun, terracotta) along the top of every page.
- **Landing page:** one headline ("Exam-ready practice, in minutes."), two start buttons, a sample sheet showing a Muse-written item and a code-checked answer, "How it works" in three steps, two country cards, and a dark Muse strip.
- **Flow:** a white sticky header; a stepper with ticks for done steps; numbered sun dots for each stage of the Choose screens; on the Uganda Choose screen the size presets and difficulty come first, the exact counts sit under "Fine-tune the questions", and Generate lives in a bar fixed to the bottom of the screen.
- **Less text:** demo notice, headings, help text and Muse notes cut to one line where possible; the Review screen has one Muse notice instead of three.

## 2026-10-28: Muse writes the wording of every Zambia pack

In AI mode, Muse used to write only the two count-and-trace packs; the other 22 said "Muse does not write this activity yet". Now every pack is Muse-written in one of two modes (`ZambiaEceGenerationInput.mode`):

- **Scene mode** (the two counting packs, unchanged): Muse also chooses the place, names, counting object and counts; code checks every count and choice.
- **Wording mode** (every other pack): the scene, pictures and learner sheet stay prepared and checked. Muse rewrites the read-aloud story and the spoken prompts. Code checks that the story keeps the place and every name; that no story or prompt adds a number its prepared text did not have; that every quoted phrase a prompt practises ("My name is ...", "Wash the fruit!") survives word for word; that every action word (circle, trace, wash, …) is kept; and the usual URL, personal-data, safety, answer-hint and British-spelling rules. A text that fails keeps its prepared wording with the reason shown; a malformed reply keeps the whole prepared pack, labelled.

## 2026-10-28: Adjust one extended mathematics item
Review offers Easier and Harder next to New version for Uganda mathematics extended items. Each requests only the focused item, stepping the draft difficulty down or up with clamping. Demo mode returns checked prepared content. In AI mode Muse receives the adjusted example and a bounded instruction; all existing checks and prepared-wording fallback labels apply. Replacement uses the existing undo. Paid verification remains with the lead.

## 2026-10-28: teacher-only common mistake notes
Short-response mathematics answers can show code-computed diagnostic wrong answers with brief teacher explanations. Muse explains slips only; it does not choose wrong answers or change calculations. Invalid explanations retain fixed text, labelled prepared. Demo mode always uses fixed explanations. Notes appear under working on screen when answers are shown and in the separate answer key, never in student PDFs. These are possible slips for teacher review, not diagnoses of an individual learner.

- 2026-10-28 (Job 11): Add a separate, teacher-only 40-minute lesson plan on Uganda Export. Code fixes stage order/times and official outcome wording. Demo text is assembled from the workbook; Muse drafts bounded teaching text in AI mode, with labelled prepared passages when checks reject it. Teacher review gates its separate PDF download. No paid calls made during implementation.

- 2026-10-28 (Job 13): Add speaking-card structure, Muse checking, Review editing and a separate student cut-out grid / teacher rubric. Route only outcomes already classified as speaking. Keep the prepared speaking bank and availability list empty until the lead adds reviewed Muse output. All screenshots and new examples use explicitly fake test fixtures.

## 2026-10-28: first live speaking sets, and checks corrected against real Muse output
Muse wrote speaking-card sets for 18 outcomes in a live, reviewed batch (`backend/scripts/speaking-cards.ts`, raw replies saved for offline re-checks). The lead reviewed every set and added 16 to the speaking bank unchanged; those outcomes are now offered. The first runs showed that several checks were wrong for spoken cues rather than learner answers. Command prompts need no listed verb but must not open like a fragment. A word after a subject pronoun counts as a situation's verb. Title-case role labels pass when they contain a role word. The set title is a heading. The cards print at 11pt Courier: 15 lines of 37 characters, measured against the real sets. Each relaxation is tested, and names, titles, learner data, URLs and American spelling are still refused. On the Choose screen, a speaking outcome shows one "Card sets" count in place of the section controls.

## 2026-10-28: live fixes to Muse-written items, lesson plans and mistake notes
- An extended item is refused when its story states the answer to one of its own parts (values of 100 or more, other than the decision threshold). A live Harder item restated a monthly amount as a 4-month total, built a part on it and flipped the decision.
- A part that is a command (Find, Calculate, Work out …) must end with a full stop; the prompt says so (`workbook_sections_v16`) and a check refuses "Calculate …?".
- A lesson-plan reply that is malformed, refused or truncated keeps the prepared plan with a label instead of failing the request.
- Muse's common-mistake notes now receive the studio's meaning of each mistake code, so each hint fits its slip.
- Zambia wording-mode packs are stamped `zambia_ece_wording_v1`.

## 2026-10-28: OpenMoji pictures for Zambia ECE
The owner chose OpenMoji (CC BY-SA 4.0) over EmojiOne, whose only free version is dated and whose successor's licence is restrictive. 31 pictures were replaced with OpenMoji black outline drawings, each checked to show exactly one object so counting tasks stay correct (a single rooster, not a chicken face; an open book; a ladybird for "insect"). Our own drawings stay where OpenMoji has no single-object match or no local item: groundnut (the emoji shows two), maize, cassava, bottle top, plate (the emoji adds cutlery), stick, pot, leaf (the emoji shows two), banana peel, empty tin (the emoji has a food label), crumpled paper and the shapes. The drawings are converted, not redrawn, by `backend/scripts/openmoji-import.ts`, and keep OpenMoji's 72 box; renderers scale them and match the studio's line weight. Every Zambia PDF page that prints one, and the Zambia studio screen, carries the credit. See `docs/THIRD-PARTY.md`.

## 2026-10-28: UI overhaul, in the logo's colours
The owner approved mock-up v3 (`docs/design/ui-overhaul/v3.html`) and asked for it to be built step by step. Colours come from the SomaPath logo (navy text, green actions deepened to pass WCAG AA, blue syllabus wording, sun highlights) on a cool white page; boxes have no coloured side stripes. Home, About and Team are website pages with a top header; the studios share one sidebar, a drawer on phones. The breadcrumb bar and the demo banner are gone: the sidebar shows the mode, and a demo-made Zambia pack keeps a "Demo pack" label. Choose asks one question per screen (country, class, subject, term, topic, outcome; Zambia: class, learning area, activity) with a trail of chips back to any choice, and the steps are named Choose, Check and Print. Teachers tick each part on Check; any change to a part clears its tick, and Print shows the count while the review tick stays the sign-off. The syllabus letters (k, u, s, gs, v/a) are explained as words, as the syllabus itself defines them; the exact wording is unchanged in Syllabus details.

## 2026-10-29: Reception English packs, more pictures, take-home assignment
- Six more Reception English competences are in the Zambia catalogue (0.2.7.1.1, 0.2.7.2.1, 0.2.8.1.1, 0.2.8.6.1, 0.2.8.7.1, 0.2.9.8.1), copied exactly from the checked source notes. The studio plans each pack's sheet (checked task data) and states its coverage; Muse wrote the teaching wording in one reviewed batch (`backend/scripts/zambia-pack-authoring.ts`), labelled "Written by Muse ahead of time; checked and reviewed". 0.2.8.6.1 records the source misprint "po;" as "pot".
- 19 more OpenMoji pictures (outline and colour) and new circling rules (animal sounds, rhymes, fruit, animals, things we wear) and strokes (standing, slanting, humps).
- The parent page is now the Take-home assignment, done with an adult. Every one has pictures: the stall scene for counting packs, otherwise pictures from the child's sheet to colour and name.

## 2026-10-29: Practice pages on request
On Check, a teacher can add up to three practice pages to a pack with a picture sheet: the same task kinds and rules with new pictures and numbers, made by the studio from reviewed pictures and rules (no model call) and run through the same checks as the sheet. Each page is for class (printed after the picture sheet) or to take home (printed after the take-home assignment). Practice pages have no story scene, so their counts and pairs are checked against themselves; every other rule is unchanged. A line "For the adult" names each row's rule and pictures, because the teacher card names only the main sheet.

## 2026-10-29: Two Muse hosts, Meta first and Baseten as backup
The owner has keys for Meta's API and for Baseten, which serves the open Muse model. Both are Muse, so Baseten is the backup host rather than a different model: it answers only when Meta's service fails (unreachable, timeout, rate limit, key or billing), runs through the same checks, and the draft says which model wrote it. Rule-breaking replies never switch hosts.

## 2026-10-29: Push the models through image generation, not marking
To use Meta's models more fully for the hackathon, the owner chose image generation: Muse Image draws pictures and SAM 3.1 checks them (Job 23, `docs/agent-briefs/23-drawn-and-counted-scenes.md`). Reading learners' photographed answers for marking is not being built for now; it would also bring children's work into the studio. Learner picture sheets keep the reviewed OpenMoji drawings.


## 2026-10-29: Job 23 phase 1 - drawn and counted take-home scenes

Muse Image draws; SAM 3.1 counts; the studio decides. Only counting packs' take-home colouring scenes may receive a generated image. The learner picture sheet still uses reviewed OpenMoji drawings. This narrow scope supersedes the Job 19 prohibition only for this verified take-home scene. No Uganda picture support or teacher-card story picture was added.

A fixed `zambia_ece_picture_v1` prompt uses the checked place, approved object's English label and required count. One request allows at most two image attempts, with three SAM noun checks per attempt (object, person, text) and one shared configured deadline. Every required object needs confidence >=0.5; any pair overlapping more than 20% of the smaller inclusive-pixel box refuses the drawing. Any person or text detection refuses it, even at low confidence. An incomplete/malformed stream is an error, never evidence of zero matches.

The initial 0.5 threshold follows the brief and leaves room below the lead's reported mango detections (0.75-0.77). It is not a calibrated reliability claim. No new live experiment was possible without an inherited Meta credential; object/person/text reliability and the ten-drawing pass rate remain for review.

The Responses API supports PNG through image_generation.output_format. Backend-only sharp 0.34.5 (Apache-2.0) is still needed to bound dimensions/storage, flatten and greyscale the result, and handle the supplied WebP fixture. PNGs fit within 1200x1200 and 250,000 bytes; input decoding is capped at 8 megapixels/10MiB. SAM checks these final printable pixels, not a different source image. No model count or wrong image is repaired.

An HMAC binds the final bytes, dimensions, check metadata and current competence/place/object/count. Preview/export reverify it; failed proofs print the labelled studio scene instead. SCENE_SIGNING_SECRET is generated once per development process if missing, never written to a file. With a Meta key in production it is mandatory and must be shared across containers; key rotation/restarts of an ephemeral development key invalidate old pictures safely. The UI keeps the current picture and edits if a redraw fails, and changes clear sign-off.

Docker/Modal dependency execution still needs an available Docker daemon; optional Linux glibc/musl packages are recorded in the lockfile. Existing Muse Spark prompts are unchanged. Phase 2 is explicitly deferred until phase-1 review.

- 2026-10-29 (Job 24): Learners' PDFs include the Learn the idea worked example; practice-item answers/working, scoring notes and common-mistake notes belong only in the separate teacher's copy.

- 2026-10-29 (Job 24): Every HTTP drafting request has one 90-second model budget across primary, backup and optional notes. Notes are skipped with under 5 seconds left and otherwise capped at 8 seconds; checked prepared notes remain. Per-host MODEL_TIMEOUT_MS remains a shorter cap. Provenance belongs to each workbook section and follows regeneration and Undo.

- 2026-10-29 (Job 24): Check shows a teacher-only evidence receipt. The server records unchanged-passage checks and a bounded refusal code per section; Undo carries that evidence. Old drafts without evidence make no new claim. Edited drafts explicitly need re-checking. The optional SAM count line appears only when Job 23's matching accepted count is present. Receipts never enter learner PDFs.


## 2026-10-29: Job 23 phase 2 - Uganda guided-story and speaking-card pictures

Phase 2 extends the Muse Image + SAM 3.1 verified picture loop to Uganda workbooks in two places only:
- **Section A (`guided`):** at most one picture per guided section, illustrating the first guided story (`questions[0]`). Sections B (`short`), C (`extended`), and Situations of Integration never carry generated pictures so an illustration cannot hint at or alter an independent assessment method.
- **English speaking-card sets (`speaking`):** at most one picture per speaking-card set, built from the set's shared situation and printed at the top of the learners' cut-out cards page while keeping all six cards on one A4 page.

The four-step pipeline (`POST /api/workbooks/picture`, prompt version `uganda_story_picture_v1`) runs in AI mode only:
1. **Muse Spark scene description (`ModelClient.describeStoryScene`):** returns a strict JSON object (`setting`, `place`, `people` 0–2 generic phrases, `objects` 1–3 nouns).
2. **Deterministic description check (`checkStorySceneDescription`):** refuses (never repairs) any description whose `place` or `objects` do not appear in the story/card text (allowing standard plural inflection), or that contains any digit, number word, price/currency/quantity word, answer value, or capitalised name/title in `people`.
3. **Muse Image line-art prompt (`buildStoryImagePrompt`):** requests clean black-and-white line art of everyday life in Uganda on a white background with no text, numbers, signs, labels or money.
4. **SAM 3.1 verification (`storySceneRefusal` and `countStoryNoun`):** accepts an image only when `text` has 0 boxes, `person` boxes at confidence >= 0.5 equal `description.people.length` (and 0 boxes at any confidence when `people` is empty), every listed `object` has at least 1 box at confidence >= 0.5, and—for a maths guided story with a countable noun—the counted object is either not drawn at all (0 boxes) or drawn in the exact quantity stated in the question (`allowedCount` in 1..12, confidence >= 0.5, overlap <= 20%). `countStoryNoun` tries the noun first, then its group (`fruit` or `animal`).

Accepted pictures are HMAC-signed (`signStoryPicture`) over the PNG SHA-256 digest, dimensions, activity ID, section, source text, description and SAM counts. Editing the first guided story or speaking cards clears the picture in the UI, `checkWorkbook` flags stale descriptions (`ITEM_TEXT_CHANGED`), and preview/export strip any tampered or stale picture with `X-Scene-Warning: picture-unverified`. Offline tests cover all refusal and acceptance paths; live pass-rate measurement is left for the lead's key.

## 2026-10-30: Creator page, current product copy and clearer navigation

The owner confirmed that SomaPath is his independent project: Phillip Karamagi is the sole creator. The Creator page replaces the unfinished Team presentation, with a neutral portrait until Phillip adds his photo. There are no school, reviewer, contact or team placeholders, and no invented biography. The existing /team address remains valid.

Home always displays the website, including for returning teachers and on reload. Open the studio uses the remembered country. How it works opens its own section. Both studio sidebars use Explore for Home, About SomaPath and Creator; these links are website information, not support services.

Home and About distinguish Uganda workbooks and speaking cards from Zambia early-childhood activity packs. Copy explains separate Uganda learner/teacher files, Zambia observation rather than marks, the term and lesson tools, prepared content, Muse Image, SAM 3.1 and OpenMoji. Automated checks do not replace teacher assessment.

Keep the existing visual system. Printed-page examples remain available on phones, all three main step names stay visible, and public navigation collapses before it becomes cramped. The studio drawer contains keyboard focus and returns it on Escape.

Workbooks and packs retain Choose, Check and Print. Term tests use Choose, Plan, Check and Print, with Plan for reviewing the blueprint. Term plans use Choose, Check and Print links to the corresponding sections of the same page. Add explicit Back and Continue controls and explain unavailable stages. Choice screens, Zambia pack-page tabs and term-tool stages record their location in the URL fragment so browser Back and Forward follow those stages. Saved drafts and teacher review requirements remain in force; reloading a term test requires fresh sign-off before downloading.

The inner-choice history also retains the selected class, subject/area, term, topic and outcome, rather than only the stage. A late drafting response must not move a teacher away from another page. Zambia creation can be cancelled and is aborted on leaving. Term-tool catalogue loading and failures have explicit recovery controls.

The owner asked to remove the focus boxes around titles. Headings and non-interactive section/navigation reading targets still receive focus after navigation, without an outline. Buttons, links and form controls keep their visible keyboard-focus indicators.

The owner asked for larger images and a single Muse Image credit in the UI. The Home counting example puts the picture across the sample page with the answer choices below, and keeps one attribution badge. Studio picture previews use the available width, capped at 760px, with their original proportions; counting rows stack instead of shrinking into two columns. Successful drawing notices say Picture ready (or give an updated-row count), leaving the persistent attribution as the single credit. Refusal and failure messages remain visible. This changes the UI only, not printed picture sizes or PDF credits.

## 2026-10-30: Term-plan layout and ease of use

The owner asked for a clearer term-plan layout. Choose, Check and Print now show separate screens instead of scrolling to parts of one long page. Choose groups class/subject/term and timetable settings, with a summary of coverage and timetable capacity, a way to restore the suggested timetable, and a shortcut to the saved plan. Replacement still asks before overwriting a draft.

Check shows one week at a time. Desktop has a week navigator; smaller screens use a labelled week selector. Previous week and Next week keep edits. Lesson title and Activity labels are visible, activity fields have more writing space, syllabus details stay read-only, and Earlier/Later and Make a workbook remain available. Blank activity lines and prepared wording are explained without being silently filled.

Print has one review sign-off and a single whole-term/week selector. It explains A4 landscape printing and saving as PDF; Copy term plan always copies the whole term. Editing or moving a lesson clears sign-off. Existing shared checks, source wording, lesson allocation and the printed table remain in use. Stage changes still use browser history. A late response does not change the stage after the teacher has navigated elsewhere.

## 2026-10-30: Clear workbook file controls and container PDF fix

The owner reported that Print controls were not working and questioned the empty page boxes. Remove decorative file thumbnails and their silent background PDF requests. Learner and teacher files use plain rows; each Preview opens the actual PDF immediately below its file, with loading, visible errors and an explicit retry. Keep downloads separate and require human sign-off. Put the blocked reason beside the files with a Review workbook action that focuses the checkbox.

The public demo smoke check reproduced learner PDF HTTP 500 while the teacher key succeeded. Node/tsx launched at the repository root missed the backend JSX configuration, so the learner diagram component threw `React is not defined`; Vitest's JSX transform hid the runtime issue. Modal and Docker now explicitly select the backend tsconfig. A separate Node process regression covers real demo generation, both previews and both reviewed exports without credentials or model calls. The fix requires redeployment.

## 2026-10-30: Centre counting pictures within their printed rows

The owner reported that coins on the Zambia picture sheet looked misplaced. A counting picture group inherited `flex: 1` from horizontal groups while nested in a column, collapsing its allocated height and letting icons cross the row divider. Give the counting group its measured height without flex growth, preserving the existing icon sizes, counts, choices and two-row arrangement for larger groups. Nursery money, Reception money and count-and-trace sheets are rendered for visual verification; coin-label positions are checked against the middle choice in both money sheets, including a seven-coin group.

## 2026-10-30: Pop-up confirmations

The owner confirmed temporary pop-up notifications for routine confirmations. Use a shared in-app stack for completed downloads, clipboard copies, accepted/removed/restored pictures, cancelled drawing and newly saved workbook drafts/activity packs. Keep model refusals, partial picture failures, clipboard fallbacks, generation progress, validation and required review steps on the page. Origin badges and saved-draft navigation remain persistent product information.

Show up to three confirmations, deduplicate identical messages, and dismiss after 6.5 seconds. Pause while hovered or keyboard-focused, provide a close button, announce politely without moving focus, and return focus after keyboard dismissal when the previous control still exists. The mobile stack sits above bottom controls and does not print. No notification bell, history, browser permission, external service or new package. Save notifications follow a confirmed successful write for a new draft, without repeating on every edit or on restoration.

## 2026-10-30: Generation history — storage choice pending

The owner asked whether users can access their generation history. Current persistence keeps the latest Uganda workbook and Zambia pack in local storage, plus current term tools in session storage; it does not keep a generation library. A history view would retain past drafts with dates and source-backed class/topic labels, allowing reopening, editing and the existing reviewed export flow. The choice between browser/device-only history without login and account-based history across devices is pending; no history implementation or storage migration has been made yet.

## 2026-10-30: Submission-facing project write-up; login deferred

With four days remaining before the owner's submission, improve the public project write-up around the implemented product. Home explains the classroom preparation problem, the printed outputs and the Choose/Check/Print journey. About explains the project purpose, source-backed coverage, distinct roles of Muse/code/teacher, examples from recorded review, current limits and the actual draft/provider data flow. Creator remains Phillip Karamagi's independent project, with his photo still to be added and no invented biography, institutions, adoption figures or impact claims. The page description covers both Uganda and Zambia.

The owner explicitly deferred login. No accounts, cloud-synced history or unimplemented features are presented as available. Retain the existing app journeys and visual system; focus this round on accurate, clearer writing.

The owner also requested a stronger workflow. Keep the three main screens and make the source → draft → checks/editing → human review → preview/download sequence explicit on Home and About. Choose screens distinguish a selected outcome/activity from a generated draft, and Check/Print explain the next action. One workbook readiness reason now controls Print navigation, Continue and download eligibility: blocking draft errors must be resolved, and ongoing Muse writing must finish or be explicitly stopped before Print. A direct Print link in either state returns to Check. Human sign-off still gates downloads while valid drafts can be previewed before sign-off; no additional review requirement is introduced. Existing edits and the separate learner/teacher files remain protected.

## 2026-10-30: Visible progress on long actions

The owner requested loaders or skeletons on drafting and generation buttons. Use a shared decorative spinner with explicit pending text and `aria-busy` on the active action, including workbook/pack generation, term planning/test building, wording review, paper reading and PDF preparation. Preserve the existing disabled/repeat-click guards, cancellation controls and saved drafts. Existing Muse section skeletons and picture progress panels remain; no fake progress percentage or claim that demo mode calls Muse. Reduced motion stops animation while the pending text remains visible. Routine completion still uses pop-up confirmations, while failures and required review stay on the page.

## 2026-10-30: Screen loading and a warm demo container

The owner accepted screen loading and one warm Modal container as the first performance changes for the submission period. Load country studios and the Uganda editor, Print and term tools on demand; keep the Uganda session hook mounted between screens so edits, review status and in-flight generation remain intact. Show a status while screen code downloads, preserve navigation, and focus headings after the screen mounts. Keep the existing reload recovery for failed code downloads. Do not change model behaviour or weaken validation for speed.

Set `min_containers=1` in `modal_app.py` for the next deployment, with the existing 600-second scale-down window for extra containers. This incurs idle compute cost. Return it to `0` and redeploy after judging. Deployment remains the owner's step; no live deployment or paid model benchmark is part of this change.

## 2026-10-30: Submission improvements and school documents

The owner approved the sample-lesson entry, a real checking example, a feedback facility, school-ready printing and refreshed submission notes. Phillip will seek teachers and plans to record the video on Sunday. Do not invent teacher responses, schools, endorsements or measured impact. Accounts remain deferred; the no-login feedback page supports copying/downloading observations for manual sharing, with optional anonymous-quote permission and no response persistence or online submission.

The sample selects a verified S1 profit/loss percentage outcome because its calculated skill supports Muse-authored extended items. It sets ordinary lesson defaults without changing the normal initial objective or triggering generation. Existing work stays until the usual successful replacement, with edited-draft confirmation. A dated seven-requested/eight-drawn tomato case makes an actual recorded refusal visible on Home and About. It is not presented as a live check or general accuracy claim.

The owner requested school-document functionality after discussing school logos and learner identity lines. Optional school name/logo, heading, term/occasion, date and instructions are saved per device and used in print requests only. This explicitly permits school branding while preserving the rule against collecting children's data: learner name, class/stream, admission number and date lines are blank for handwriting, with no learner identity input or storage. Source, provider and teacher-review labels remain. Re-encode bounded raster logos before rendering; never load an arbitrary URL or SVG supplied as a logo. Apply the same profile to Uganda workbook/key, lesson/test PDFs, Zambia packs and browser-printed term plans. Preserve readable card/diagram sizes when a branded document needs more space.

Refresh the write-up and recording script around one source-to-print task and the distinct roles of Muse, code and teacher. Remove absolute correctness promises, outdated screen labels, unimplemented-image claims and fictional-testimonial framing. No paid model run, video recording, outreach or live deployment is included in these changes.

## 2026-10-30: English classroom playback

The owner asked about pronunciation teaching in English and approved the proposed teacher-operated Listen/Slow/Stop controls. Add browser/device speech playback to existing English speaking-card phrases and teacher listening scripts, including both activity-level and per-question scripts. Do not invent outcomes, generate new pronunciation claims or change the English curriculum coverage. This is listen-and-repeat support: the teacher judges the voice and assesses speaking. No microphone, learner recording, transcription, account, audio file storage or automated pronunciation scoring is added.

Muse provides the existing text, not the synthesized voice. Prefer an installed English voice (British English where available). Identify every voice as on-device or an online service. If only online voices exist, require the teacher to choose one explicitly before playback; explain that the browser sends text to that speech service. Do not claim all voices are offline. No extra Muse call or app speech endpoint is needed.

Allow one example at a time, normal or 0.75 speed, with explicit replay and Stop. Read only selected useful phrases or the supplied listening script, never rubric/answer fields. Stop for edits, selection changes, voice changes, page exit, print and leaving Check, including navigation before a lazy destination has finished loading. Unsupported or failed speech leaves the written material and core workbook journey usable. Audio controls do not print and do not change student/teacher PDF contents.

## 2026-10-31: Practice previews and Muse-first counting pictures

This entry records the first implementation. The later Muse-across-practice and review-layout decision replaces Preview/Hide controls with tabs and extends Muse pictures to extra practice; the saved-image and print-version decisions below remain in force.

The owner requested previews for added practice pages. Open a real A4 PDF preview when adding one, allow Preview/Hide for each existing page, and retain class/home selection and removal. Track the chosen page by stable ID so deleting an earlier page does not preview the wrong content. Use the same colour, school heading, deterministic checks and renderer as downloads. Preview failures allow retry and preserve the pack. Downloads still require review; previewing alone never signs off a pack.

The owner clarified that existing Muse drawings should be reused, with both colour and black-and-white versions, rather than automatically drawing again when a pack is created. Store independently checked/signed versions and preserve existing monochrome rows and their signatures. Selecting a print style reuses the corresponding saved pictures without a model call; Draw can create or replace that version explicitly. An accepted version is primary on the picture sheet. Missing, refused or unavailable rows use the app's checked SomaPath/OpenMoji pictures. Keep backup selection secondary and put the duplicate standalone drawing gallery behind inspection details. The actual printed-sheet preview is the main view. Extra practice still uses its own checked icons and task data; main-sheet drawings are not reused for different quantities. No paid live call or deployment is part of implementation verification.

The owner explicitly requested the credit **Created by Muse**. Show `Created by Muse Image` on accepted picture-sheet content in the UI and PDF, and label app backup pictures separately. Credit the selected version only; a saved monochrome drawing does not make a colour sheet Muse-created. Muse draws the colour version itself; colour preparation must no longer discard its colours. Both versions undergo the same count, people/text and signature checks. Existing monochrome pixels cannot recover their original colours; keep them and let the teacher draw a colour version once when needed.

## 2026-10-31: Muse pictures across the sheet and practice; clearer review layout

The owner requested Muse pictures for Circle as well as counting, including extra practice pages, with **Created by Muse** visible as a tag on the pictures. Preserve existing signed counting rows. Add reusable, individually checked and signed object pictures for Circle and the picture types used by extra practice. Code places and repeats them using the existing checked task data, preserving picture choices, rules, counts, sizes, tracing and answers. Never send the correct choice or rule to image generation. A failed or unavailable drawing keeps the earlier accepted image or the app backup. Store each colour/monochrome version separately and skip valid saved drawings when drawing missing pictures. No automatic generation on pack creation, style changes or adding a practice page.

The owner also requested tabbed previews and a review-page reorganisation. Use one main/practice preview pane with accessible tabs and stable page selection after removals. Put optional practice pages first, then the print style, optional school heading and Muse drawing controls; show the preview beside those settings on desktop and after them on mobile. Use one colour selector. Put backup controls under the drawing button in a separate compact disclosure. Put automated-check details in a disclosure and the changed-draft notice beside final sign-off. Keep the main teacher/picture/checklist/home page journey and explicit teacher review before downloads.

Changing colour/monochrome can select different Muse artwork, so it clears picture-review sign-off. Applying new drawings or changing practice pages also requires review again. School print settings retain their existing separate behaviour.

SAM's exact-name/object-count check is a filter, not proof of recognisability or educational correctness. Teachers review every generated picture, especially classification, sound and size tasks. Keep tests offline; no paid generation or deployment is included in this change.

## 2026-10-31: Session consolidation and current state

This closes the work discussed on 30–31 October, through implementation commit `5b2e624`. The final choices below take precedence over intermediate proposals in this session. This is a record of implemented behaviour and remaining work, not a new curriculum-coverage or live-service approval claim.

### Public pages and the teacher journey

- **Creator and project identity:** Phillip Karamagi is the sole creator. Replace Team wording and unfinished placeholders with an accurate independent-project description; keep `/team` working. Phillip will add his portrait later. No school/team affiliation, endorsement, invented biography or contact is added.
- **Public write-up:** improve Home, About and Creator around the classroom preparation problem, actual Uganda/Zambia outputs, partial source-backed coverage and the distinct roles of Muse, code and teacher. Put About SomaPath and the other public pages under Explore, rather than presenting them as support services. Keep a real, dated seven-requested/eight-drawn tomato refusal example separate from live demonstrations and accuracy claims.
- **Navigation and readiness:** retain Choose → Check → Print for workbooks and packs. Keep clear Back/Continue controls, browser-history-aware choices and saved edits. Late responses must not move the teacher away from another screen. Draft errors and pending writing block Print appropriately; valid drafts may be previewed before sign-off, while downloads require review. Term tests retain their additional blueprint Plan stage.
- **Term plans:** separate Choose, Check and Print screens; review one week at a time with a desktop navigator or mobile selector. Keep lesson edits and movement, curriculum wording, timetable capacity checks and landscape A4 printing. Editing/moving lessons clears review.
- **Visual and action feedback:** remove focus outlines from reading targets/titles while preserving visible focus on controls. Remove decorative file thumbnails and silent PDF requests. Use real PDF previews with loading, errors and retry. Routine copy/download/save/picture confirmations use accessible temporary pop-ups; failures, refusals, progress and required review stay on the page. Long actions have honest pending labels/loaders, repeat-click guards and cancellation where supported.

### Submission, storage and school documents

- **Sample lesson:** Home selects the existing verified S1 profit/loss outcome and ordinary defaults without calling Muse automatically or replacing current work. Normal confirmation and successful-replacement rules protect edited drafts.
- **Teacher feedback:** provide the no-login feedback page for copy/download and manual sharing with Phillip. Responses are not submitted online or persisted. Anonymous quotation needs opt-in. Phillip will seek teacher feedback; do not claim teacher trials or impact before evidence is collected.
- **School print settings:** optional school name/logo, heading, term/occasion, date and instructions are saved per device and sent only to print rendering, never Muse. Normalize bounded PNG/JPEG logos. Apply the heading to the supported workbook, teacher key, lesson/test, Zambia pack and term-plan print paths. Learner identity fields remain blank lines on paper, not collected inputs. Keep learner answers and teacher working/scoring in separate files.
- **Deferred:** login, accounts, cross-device storage and a generation-history library remain unimplemented. Current-draft storage is not a history feature. Phillip's portrait, teacher outreach and the planned Sunday recording remain owner tasks unless separately completed. No fabricated testimonials, submission video or deployment completion is recorded here.

### Hosting, PDF reliability and performance

- **Modal setup:** the owner reported authenticating Modal and deploying the app. The repository hosts Fastify and the built frontend together. Keep API keys and signing material server-side, with configuration guidance and placeholders only in committed documentation. Never record real credentials or generated secret values here. Native Linux optional-dependency lockfile checks address the Rolldown/container build failure; the React/tsx PDF runtime regression uses the actual backend tsconfig rather than relying only on Vitest's transform.
- **PDF and picture layout:** use the same renderer for preview and export. Preserve learner/teacher separation and review gates, keep page numbering clear and fix the counting-group flex sizing that let coin pictures cross row dividers. Preserve checked counts, choices, physical drawing sizes and larger-group layouts.
- **Screen loading and demo warmth:** load studios/editor/print/term screens on demand while preserving the session hook and drafts. Show loading and recovery states. Keep one warm Modal demo container (`min_containers=1`), with extra containers eligible to scale down after 600 idle seconds. Idle compute is billed; return the minimum to zero after judging if scale-to-zero is wanted. These changes do not claim faster model generation. The recorded initial-JavaScript reduction is a build-size comparison, not a paid latency benchmark.
- **Release boundary:** changes were committed and pushed on `s2-mathematics`. The owner handles redeployment using `python -m modal deploy modal_app.py`; a push is not evidence that the live site has the latest version. New live image-quality/latency benchmarks were not run as part of these changes.

### English classroom playback

- Add phrase selection and Listen, Slow (0.75) and Stop to English speaking cards and teacher listening scripts. Play only the supplied phrase/script, without answers or rubric guidance. This is teacher-led listen-and-repeat support using a browser/device voice, clearly distinguished from Muse; it does not synthesize audio through Muse.
- Prefer an installed English voice; require explicit selection of an online voice and explain its speech-service processing. Handle delayed/missing voices and playback failures. No automatic speech, microphone, learner recording, transcription, audio storage or pronunciation score is added.
- Keep one active example and stop it on relevant edits, selection/voice changes, print, page exit and leaving Check, including a lazy navigation destination. Unsupported audio must leave editing, reading and PDFs usable. Device voice quality still needs a listening check before class.

### Final Zambia pictures and preview organisation

- **Muse first, app backup:** reuse existing accepted Muse counting rows and separately checked object drawings for Circle and pictured extra-practice tasks. Preserve exact choices and task data; code controls repetitions, order, sizes, tracing, letters and answers. App drawings/OpenMoji remain the labelled backup when the corresponding Muse picture is absent, refused, unavailable or fails its proof. SAM checks are not educational approval.
- **Colour and black and white:** keep independently checked/signed versions and preserve existing monochrome signatures. Changing style, opening a pack or adding practice makes no image call. Draw missing pictures fills only missing/invalid assets; explicit redraw can replace the selected version. Keep successful earlier pictures, edits and the other style after a failed attempt. The earlier automatic-drawing-on-creation proposal was not retained.
- **Reuse and validation:** one individual drawing can serve the same required object across Circle and extra practice; do not reuse a whole counting-row image for a different quantity. Bind proofs to competence, object identity or checked row, print style, final pixels and check metadata. Exact-name checks are required for individual choices; do not substitute a broad animal/fruit match. Bound images, stored variants, request size, attempts and deadline; draw individual objects with two workers. Prune unused practice assets and strip stale/tampered proofs before rendering.
- **Visible tags:** show **Created by Muse** on each Muse picture in UI inspection and PDF output. Credit only the actual selected-page/style artwork; app backups receive no Muse tag. Keep tags inside individual-picture bounds so dense counting rows do not overlap. The standalone inspection gallery is secondary to the real PDF preview.
- **Extra practice and tabs:** keep up to three optional class/home pages, with the normal checked task-generation rules. Use one preview pane with Picture sheet, Practice 1, Practice 2 and Practice 3 tabs as applicable. Adding a page selects it; stable IDs keep the correct page selected after another page is removed. Arrow keys, Home and End move focus/selection. Unmount inactive previews and clean up requests/object URLs. Retry failures without losing edits.
- **Page order and layout:** put optional pages first, then one print-version selector, optional school heading and Muse controls. On desktop, keep the tabbed preview beside settings; on phones, put it after them. Align practice Use/Remove controls, put backup options below the draw button in their own disclosure, collapse source/check details and keep the changed-draft notice beside final review. Changing artwork, practice or colour/monochrome clears picture sign-off; preview navigation alone does not.

### Implementation and verification references

| Commit | Work recorded |
|---|---|
| `6094fff` | Public/creator copy, navigation/workflow, term-plan polish, notifications, file controls, deployment PDF runtime and counting-layout fixes. |
| `48709aa` | Visible progress on drafting and file preparation. |
| `2b2234a` | Deferred screen loading and warm Modal demo container; `fb3f6f4` is its whitespace cleanup. |
| `85669e6` | Sample lesson, teacher feedback, school-branded printing and submission notes. |
| `ab419a2` | English device-voice listen-and-repeat controls and lifecycle/error handling. |
| `eaa617c`, `c708fc6` | Practice PDF previews, saved colour/monochrome versions and picture attribution; automatic drawing from the intermediate implementation was removed. |
| `5b2e624` | Circle/extra-practice Muse objects, visible picture tags, tabbed preview, reorganized Check and print-version review reset. |

Verification through `5b2e624` includes typechecking, lint, the production build, 273 shared + 697 backend + 145 frontend tests covered across full and targeted runs, and built-app checks for 12 page routes and 21 JavaScript assets. App tests now wait for enabled Generate/Listen controls and allow a bounded five-second asynchronous screen wait. PDF render inspection covered the main Circle/counting sheet, extra practice and a dense ten-object practice layout, using explicitly simulated image/check fixtures rather than a live model claim. A further 312 pack variations with three extra pages stayed within the 32-object limit (maximum observed: 29).

Browser access was unavailable for the final reorganized-screen visual pass. Offline interactions and PDF renders do not establish live Muse output quality, native speech quality or latest live-deployment status. Leave those as explicit follow-up checks, along with the deferred owner tasks above; do not describe them as completed.

## 2026-10-31: Zambia picture review fixes (Muse first, icons as backup)

The owner asked for the Check screen to present Muse pictures first and app icons as the backup, within the decision above that no image call starts automatically. Implemented:

- A Muse drawing now belongs to the whole Check screen (`useSheetPictureDrawing`), so it continues while the teacher reads another page. It is cancelled only by Cancel or by leaving Check, and the result still merges into the latest edits.
- Wording treats icons as the stand-in: "Backup icons are standing in for N pictures. Draw them with Muse." Demo packs say demo pictures instead. Once every picture is drawn, Redraw becomes a secondary button.
- The Picture sheet header badge shows whose pictures are printed: **Muse is drawing the pictures**, **Backup icons in use (N)** or **Created by Muse; pictures and counts checked**.
- On the other pages of a Muse pack, a short notice says when the sheet is being drawn or still has backup icons, with a link to the picture sheet. It never starts a drawing.
- The take-home control "Use the drawn scene" is now "Use the studio backup scene".

Follow-up from the owner's screenshot (1920 px, drawing in progress):

- The Muse progress panel stacks when its own box is narrow (a container query), instead of squeezing its text into a 10 px column. This applies everywhere the panel is used.
- The picture-sheet settings column is wider (320–380 px), so its buttons no longer wrap.
- The Muse panel shows one count ("0 of 8 black-and-white pictures drawn by Muse", split into counting rows and single pictures when both exist) and one status line. The duplicate "Selected version" line is removed, and the Draw button is hidden while the progress panel (with Cancel) is showing.
- The print preview says when it is showing backup icons, or that Muse is still drawing.
- Preview tabs appear only when practice pages give a choice; a lone "Picture sheet" tab is no longer shown.

Offline tests only; no paid call was made. The reorganized screen still needs a browser check.

## 2026-10-31: Muse draws first; icons only as backup; one credit per page

The owner decided that Muse should draw the picture-sheet pictures first and save them, with app icons only as the backup, including when Muse cannot be reached. **This supersedes "Changing style, opening a pack or adding practice makes no image call" in the consolidation entry above.**

- For a Muse (`meta`) pack with a picture sheet, Check starts drawing the missing pictures for the selected print version as soon as they are needed: opening the pack, switching colour/black and white, or adding a practice page. It runs in the background while the teacher reads other pages.
- Each missing set is tried automatically once per browser tab. A refusal, Cancel or unreachable Muse never triggers repeated paid calls; the teacher can still press Draw. Saved, valid drawings are never redrawn automatically. Demo packs make no call.
- Accepted pictures are saved in the pack (on this device) and reused. If Muse is unreachable or a picture fails its checks, the checked app icons stay in place, with "Muse could not be reached… backup icons are in use". Edits are kept.
- New pictures change the pack, so the review sign-off must be ticked again, as before.
- Cost: each newly opened Muse pack, version switch or new practice page with missing pictures makes one paid image request.

While Muse draws, the print preview shows a page-shaped skeleton (two bands of picture blocks and a status line) instead of a page of icons that is about to change; the real preview returns when the drawing finishes. When no picture is accepted, the message no longer begins "Other pictures". The PDF footer now says "Prepared scene; Muse Image drew pictures" when Muse pictures are printed for that version.

Live check (see `docs/meta-api.md`): 7 of 8 pictures accepted first time on Nursery 0.1.1.1.1; the refused stone kept its icon; an invalid-key run kept every icon.

The owner also said the **Created by Muse** tag is not needed on every picture. This supersedes the per-picture tag in "Visible tags" above. Each PDF page that uses Muse pictures now carries one credit line ("Pictures on this page: Created by Muse Image (Meta) and checked with SAM 3.1…"). Backup icons keep their separate credit line. The inspection list has one Muse line instead of a tag on each image.

Offline tests only; no paid call was made.

## 2026-10-31: Spacing on counting and Circle rows

The owner asked for enough space between pictures on counting and Circle rows. The PDF now keeps at least 16 pt between neighbouring pictures. Counting groups shrink only as much as the gaps need (five pictures print at 72 pt beside the numbers; larger groups stay in rows of five). Circle rows keep the gap between and around their pictures, scaling a row's pictures alike so big still looks bigger than small. This applies to Muse pictures and backup icons on the main sheet and extra practice. A Muse counting row is one image, so spacing inside it depends on the drawing; the prompt already asks for objects that do not touch. A stricter SAM spacing check would need live testing and is not part of this change.

## 2026-10-31: Saving teacher feedback privately

The owner asked to store feedback from members of the public instead of relying on copy/download. **This supersedes "Responses are not submitted online or persisted" in the consolidation entry above.** Owner choices: a Modal Volume (not a hosted database or spreadsheet), readable only by the owner.

- `POST /api/feedback` checks the answers with the shared `FeedbackSubmissionSchema` (strict: unknown fields such as an email are refused; three answers of 3–600 characters; optional whole minutes 1–480; quote permission defaults to No). Body limit 8 KB; 5 responses per minute per address.
- Each response is one JSON file (`date-uuid.json`) with the answers, a random ID and the time received. No IP address, name, contact or school details are stored. The log records only the ID, never the answers. Responses never go to Muse.
- Production uses the `somapath-feedback` v2 Volume mounted at `/data`; Modal commits it in the background and on shutdown. Without `FEEDBACK_DIR` there is no route, and Send fails gracefully to copy/download.
- Reading is through `modal volume get` only. No web reading page: a token-protected endpoint would see only its own container's files, while the CLI is complete and has no attack surface.
- Responses are private. Public quotation remains opt-in per response, chosen by the owner. No public feedback page.

Also fixed: the Muse drawing skeleton overflowed its column (tall picture blocks widened the A4-shaped box); it now has a fixed width, hidden overflow and shorter blocks.

## 2026-10-31: Privacy note and self-hosted fonts

The owner asked whether a cookie banner is needed. SomaPath sets no cookies and has no analytics or advertising trackers; browser storage holds only what the teacher asked for (current draft, country, Demo/AI choice, school print settings; session storage for term tools), which is strictly necessary storage. No cookie banner was added. This is a description of the app, not legal advice.

- Google Fonts was the only third-party request (it sends the visitor's IP address to Google). The duplicate Google link was removed; the bundled `@fontsource` files, now including Atkinson Hyperlegible italics, are served by SomaPath. A browser check found no requests outside SomaPath.
- A `/privacy` page, linked from the website footer and the feedback form, states what stays on the device, what the server receives and does not keep, the host's request logs (IP address and time, as Fastify and Modal record them), what goes to Muse in AI mode (including uploaded exam pages, and the Baseten fallback), private feedback storage, and online speech voices. Keep it current when data handling changes.

## 2026-10-31: Past paper visible, in the menu, with a record of checked papers

The owner said starting from a past paper should not be hidden and asked for a record of reviewed papers.

- The Uganda Choose screen shows **Start from a past paper** as an open section under the class question (it was a collapsed panel). The Uganda sidebar has **From a past paper** under Make: it opens Choose, returns to the class step when needed, and scrolls to and focuses the section. The Choose step's own `#step` address is unchanged.
- **Papers you have checked** lists the last 10 checked papers on this device (`somapath.papers.v1`): file name, date and Muse's matches with their outcomes, checked against the schema when read back. The uploaded page itself is never stored. The newest paper opens in the list, so each result appears once; each entry has Practise this outcome, Remove and a Clear all. Demo results are labelled Demo example. No server storage or accounts; the Privacy page says so.

## 2026-11-02: Public repository for the hackathon

The hackathon needs a public repository. The owner chose a new public repository that keeps the commit history, so the dates show the work was built over time. The private repository stays as it is.

- The public copy is made from a mirror of the private repository. `git filter-repo` removes the official curriculum documents, their extracted text and page images, and the third-party papers from every commit. Commit dates and messages are kept.
- The code is under the MIT licence. OpenMoji drawings (CC BY-SA 4.0), fonts (OFL 1.1) and quoted curriculum wording keep their own terms.
- The README's references list the curricula only: the NCDC mathematics and English syllabi and the CDC Zambia early-childhood syllabi. Sample papers, assessment items, past papers and teacher guides are not listed as references. The README states that SomaPath does not redistribute the official documents and quotes short outcome wording under fair use / fair dealing for education.

## 2026-11-03: Curriculum links and the Zambia wording

- Every English outcome, topic and theme now links to the official NCDC English syllabus PDF, as the maths records already did. Syllabus details on Choose show an **Official syllabus (NCDC PDF)** link, so anyone can check the cited page.
- The Zambia early-childhood catalogue keeps its short competence quotations, each with its page, under the same fair-use / fair-dealing statement as Uganda. The book has no public web address and is not redistributed. Permission from CDC Zambia is to be requested after the hackathon.
