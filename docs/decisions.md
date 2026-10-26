# SomaPath project decisions

Last updated: 2026-10-26 (Africa/Johannesburg).

This is the central record of decisions from the project guide and our conversation. It separates user requests, implementation choices and unfinished work. Older blueprints in `docs/planning/` are background material; they do not override the current scope below.

## Scope

| Decision | Source and status |
|---|---|
| Start Uganda with lower secondary. Defer primary. | User decision. The user is still checking primary materials; this is not a verified statement about national curriculum policy. |
| Start with Mathematics, Senior 1. | User decision; in progress. |
| Expand S1 topic coverage before further paid testing. | User decision. Representative practice now spans all 14 topics and 31 selected outcomes; 38 other source outcomes remain pending. |
| Keep Uganda and Zambia curricula separate. | Project rule. Zambia references are preserved, but they are not part of the current working Uganda demo. |
| Keep mainstream lower secondary separate from AEP. | Curriculum-grounding rule. AEP levels must not be treated as mainstream S1-S4 classes. |

## Curriculum files and verification

| Decision | Details |
|---|---|
| Accept original PDFs and Markdown extraction bundles. | The user can add existing files without renaming or restructuring them first. We organise them after inspection. |
| Keep all source files together. | Preserve the original PDF, `full.md`, images and extraction metadata. MinerUI output is a transcription aid; selected outcomes are checked against rendered PDF pages. |
| Group Uganda references by subject. | Maths belongs in `docs/curriculum/sources/uganda/lower-secondary/math/`; English belongs in `english/`. The shared textbook specification stays at the lower-secondary level. This folder choice was explicitly requested by the user. |
| Use structured JSON for the application catalogue. | Keep reference documents under `docs/curriculum/sources/` and runtime records under `backend/data/curriculum/`. No database for the MVP. |
| Preserve official wording. | Do not simplify or rewrite quoted syllabus outcomes. Record source title, page references, country, class, stable application ID and verification status. Teaching explanations are separate generated content. |
| Keep coverage auditable. | The runtime catalogue has 31 source-checked outcomes across 14 S1 topics. The source has 69 bullets. Availability is representative practice, not complete teaching or assessment of every skill within a broad outcome. |
| Keep verification claims narrow. | Here, verified means the selected wording and source placement were checked against the supplied PDF. It does not establish current implementation status, educational quality of generated work, or official approval. |
| Preserve the syllabus hierarchy explicitly. | Implemented: four source-backed themes and 14 topic records link all 31 outcomes through `topicId`. Topics hold class, subject, term, exact competency, source pages and discrepancies. The UI follows Term → Theme → Topic → Learning outcome; competencies remain separate from the specific outcomes. |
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
- **Official context:** theme and competency text come from the catalogue, never model output or editable workbook fields. They are supplied as read-only drafting context. Preview/export resolves current source context by objective ID, so earlier saved drafts gain the hierarchy without changes to their content. Competencies print in guides/keys; theme, term and topic remain in page footers. The current wording prompt version is `workbook_scenarios_v5`; live timing remains unmeasured.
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
- Shared story limit is 800 characters; assessment guidance is capped at 1200. Meta wording protocol is v5; output budget is capped at 700 + 700 times the activity count, or the configured maximum if lower. Maths and solutions stay local; minimal reasoning and zero automatic retries remain. No paid call was made.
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

The user questioned whether our current questions reflect how mathematics questions are set in Uganda. Review of the supplied NCDC S1/S2 sample original PDF (pages 2–4), also checked on NCDC's site, found an important gap: our independent, often scaffolded question templates do not implement the reference's mix of short response and extended, linked tasks with scoring evidence. Syllabus coverage, local names, clear English, correct arithmetic and good typesetting do not by themselves establish assessment authenticity. See [the question-setting review and original proposed example](curriculum/S1-QUESTION-STYLE-REVIEW.md). Future design must benchmark the reference rather than reproduce questions or transplant S2/UCE skills into S1. The proposed question types, shared scenarios, subparts and scoring structure are not yet implemented. The optional preference question remains open. No paid call or app behaviour change was made in this review.
