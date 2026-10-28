# SomaPath architecture

## End-of-term mathematics tests (Job 20)

`shared/src/term-test.ts` defines settings, blueprint and response/export schemas, the pure catalogue selection/checks, deterministic prepared selection, and proportional allocation of existing scoring-criterion weights. Only verified practice outcomes in the selected Uganda mathematics class/term are eligible. Selection cycles through available topics in catalogue order before choosing further outcomes. Settings allow 2–6 compulsory items and 30–180 whole minutes; observed school-paper patterns are explanatory, not an official format.

`POST /api/term-tests` is generation-rate-limited. A new paper uses one `ModelClient.planTermTest` call; the Meta adapter uses `term_test_blueprint_v1`, minimal reasoning, zero retries and `400 + 250 × itemCount` output tokens, capped by configuration. It sends only selected catalogue entries and bounded paper-style facts. Rejected/malformed/refused/truncated replies return a labelled prepared blueprint plus reasons. Timeouts, rate limits and service failures remain retryable errors. No blueprint text is logged. Teacher-edited blueprints use the same endpoint without any model call.

The service builds each selected outcome with `buildPreparedDraft`, using an extended item (or a short-response block), and rejects any workbook-check errors. There is no Muse item rewording, common-mistake call or integration authoring in this path. `POST /api/term-tests/export` requires the reviewed tick, rechecks the blueprint against the current server catalogue and rebuilds all items deterministically. It accepts no browser item text or answers. The new A4 document reuses the existing PDF sections, diagrams, maths and answer-key score tables, with optional scoring/heading parameters that preserve ordinary workbook defaults. Learning-guide worked examples are omitted. Student and scoring-guide files are separate; repeated static footers retain demo/review/proposal labels and item identifiers on every page.

`frontend/src/features/term-test/` provides Settings, Blueprint, Review and Export using Tailwind and existing component classes. Edits to outcomes/scores/removal rerun shared checks and invalidate the built version/review; rebuilding is explicit and costs no Muse call. Failed requests retain earlier edits; rejected-output fallbacks are offered explicitly without replacing the current draft until acceptance. Answers stay hidden until enabled. The shared on-screen answer block accepts the same proposed scoring criteria as the PDF. Session storage is guarded; incomplete edits trigger the unload/leave guard. No learner or school identifiers are collected. Job 20 demo artifacts and exact prompt strings are under `docs/demo/job20/`.

## Term planning (Job 10)

The Uganda Choose screen links to **Plan a term**. `shared/src/term-plan.ts` owns the strict request/response schemas, selection of verified term outcomes, feasibility checks, `checkTermPlan` and `preparedTermPlan`. A row is one 40-minute period; outcome order is the catalogue array order within a topic. Topic totals are exact at the default timetable, with a 10% tolerance after weeks or weekly lessons change. The default is 12 weeks and `ceil(sum(plannedPeriods) / 12)` weekly lessons: the current catalogue does not hold a separate weekly allocation. Infeasible schedules, unknown periods and topics without available outcomes are refused before calling a provider. A shorter adjusted timetable is feasible only when every topic can stay within 10% and still cover all its available outcomes; the prepared allocation shares necessary reductions across topics. Partial source coverage is stated explicitly.

`POST /api/plans/term` uses the existing provider selector, rate limit and safe error envelope. `services/plan-term.ts` loads the server catalogue, calls `ModelClient.planTerm`, and checks all output. The Meta adapter uses the existing structured JSON transport with independent prompt/schema version `term_plan_v1`, minimal reasoning and zero retries. No plan text is logged. Malformed or rejected output returns an explicitly labelled prepared allocation plus reasons; transport failures remain errors. The UI offers the prepared plan for the teacher to accept, retaining any earlier edits until acceptance. Mock mode makes no external call and says **Demo prepared plan**.

The prepared allocation contains catalogue topic labels and blank activity fields, with periods balanced over the weeks. It authors no lesson content. Muse writes titles and activities in AI mode. Text checks bound lengths, require single lines and flag common American spellings, URLs, contact information, titles/pairs of proper names and learner-data phrases. They cannot prove British English or identify every real person; impersonal wording is prompted and human review remains necessary.

`features/term-plan/` keeps an editable draft in guarded session storage with provider and edit provenance. Checks rerun on text edits and row swaps; edits clear review. Copy/print require a valid, reviewed plan. Clipboard failures are visible. Print CSS produces an A4 landscape table, repeats context/provenance with the column headings, and keeps rows together. Screen rows become labelled blocks on phones. **Make a workbook** selects that exact verified outcome in Choose; outcomes without implemented practice remain visible there with generation disabled and an explanation.

Local verification uses `MODEL_PROVIDER=mock`, API port 3103 and app port 5275. Job 10 never needs `backend/.env`. Browser screenshots and the handoff are in `docs/demo/job10/`; offline tests cover shared rules, fake Meta responses, fallback retention, editing, row moves, review gating, clipboard failure and workbook navigation.

## Current coverage

Uganda Senior 1 mathematics has representative practice for 31 verified outcomes across all 14 mapped topics. The supplied source has 69 S1 outcome bullets; the other 38 are not selectable yet. Broad outcomes can contain skills beyond the initial exercises. Read [coverage and boundaries](curriculum/S1-COVERAGE.md) before describing a topic as complete. Uganda primary and AEP remain outside this working slice. Zambia ECE has one separate Stage 3a mock pack for `0.1.1.2.1`; it is not part of the Uganda workbook catalogue or UI.

## Curriculum, content and providers

The curriculum catalogue is the source of truth for exact objectives and source references. Separate theme and topic records establish Class → Subject → Term → Theme → Topic → Learning outcome. Topics carry exact competencies, source order, source-outcome counts and page-backed discrepancies. Outcomes link through topicId. The loader checks parent identity, country, stage, class, subject, verification and content mapping. The shared practice registry contains content routing keys and question-family rules; it no longer duplicates source titles, terms or counts.

The interface filters topics by term and theme and displays the exact topic competency separately from the specific outcome. Navigation follows the programme planner. Differing detailed headings/themes/periods remain visible with both page references. One catalogue response loads objectives, topics and themes, avoiding an extra metadata request.

## Workbook sections (NCDC style)

A workbook is built from a section plan (`sections` in the generate request), following the NCDC S1/S2 sample assessment items and the S1 prototype teacher guide. See [the question-style review](curriculum/S1-QUESTION-STYLE-REVIEW.md).

| Section | Activity ID | What it holds | Marks |
|---|---|---|---|
| Guided practice | `guided` | Teaching stories that may explain the method, plus the printed maths line | None |
| Short-response items | `short` | One exam-style sentence per item, generated from the checked data (`shared/src/item-text.ts`) | 2–3 per item |
| Extended response | `extended-1`, `extended-2` | One shared `situation`, 2–4 linked parts (a)(b)(c), and `facts`: the numbers the checked parts depend on | 3–4 per part |
| Situation of Integration | `integration` | Scenario, Support, Resources and Task, with a C1–C4 rubric (3/3/3/1) | 10 |

Marks are derived from the checked question every time they are shown (`shared/src/scoring.ts`), so they cannot drift from the answers. They are labelled as proposals, not an official marking scheme. The integration rubric keeps the teacher guide's criteria and marks; its indicators are authored.

`checkWorkbook` adds section rules to the maths checks: section structure, rubric marks, situation `facts` still present after edits or rewording (`SITUATION_CHANGED`), short items still containing their checked numbers (`ITEM_TEXT_CHANGED`), repeated or trivial items (errors), and method hints in assessment wording (`METHOD_HINT`, a warning). Practice items are compared for duplicates across guided and short sections; linked parts only within their own item, because a small task space such as eight compass directions would otherwise run out.

## Curriculum, content and providers

The content layer in backend/src/content prepares the learning guide, structured questions, units, expected answers, titles and fictional scenarios. `registry.ts` assembles the sections from one `TopicBuilder` per topic family (`topics/*.ts`): each supplies guided items and one extended item; `integration.ts` supplies a Situation of Integration per skill. A seeded generator (`random.ts`) makes a draft reproducible from its variation, and the registry retries until every item is distinct and non-trivial. `characters.ts` pairs each fictional name with its pronouns and varies names and places across Uganda. Real locations are settings; invented maps and journeys do not claim actual geography.

One provider interface receives this prepared plan and the source-backed theme/competency context. Mock mode returns the plan without a network call. Meta mode rewords only teaching passages: guided stories, extended situations and integration scenarios. Short items, part questions, support, resources and tasks stay as fixed exam wording, and a plan with no passages makes no paid request. The model returns `{ passages: [{ id, text }] }` through schema-constrained JSON. Unknown properties, wrong IDs, changed numbers or units, missing names or places, and new method hints in assessment passages cause rejection. No answer repair or silent fallback occurs. Worked solutions are derived locally from structured questions. Human review still checks meaning: text guards cannot prove that a story is educationally correct.

## Mathematical notation and copying

`shared/src/math-notation.ts` derives display parts and LaTeX from the existing checked mathematical descriptions and complete worked solutions. Every part retains its exact plain source. A small arithmetic formatter supports the current fractions, grouped expressions, signs, powers and explicit base annotations; ambiguous or unsupported text stays literal. English prose, official curriculum wording and model scenarios are not interpreted as arbitrary TeX. Workbook JSON and saved drafts do not gain another stored answer or rendered-maths field.

The browser's `MathText` component lazy-loads KaTeX with locally bundled CSS/fonts, accessible MathML and strict rendering with trust disabled. It never injects model HTML. Working lines have their own spacing so stacked fractions remain readable. `backend/src/adapters/pdf/math-svg.tsx` uses MathJax 4 with local font data to convert the same notation to vector paths for React PDF. It preserves nested viewports and clipping. A render prepares each distinct expression once, with no model request, CDN or raster equation images. Browser and PDF share the notation source; their font engines differ.

The additional runtime dependencies serve distinct output boundaries: `katex` in the frontend and `@mathjax/src` in the backend. A custom fraction layout engine would duplicate established typesetting logic; browser HTML cannot be embedded directly in the existing React PDF document. No database or extra endpoint is added. References: [KaTeX options](https://katex.org/docs/options), [KaTeX security](https://katex.org/docs/security), [MathJax Node modules](https://docs.mathjax.org/en/latest/server/direct.html).

`QuestionCopy` copies from source data rather than glyphs or the MathML DOM. Question-only copies exclude answers. Full working is available when answers are shown; its manual fallback is hidden again when answers are hidden. A denied/unavailable clipboard produces selectable text rather than a false success message. Text clears from the display when the question changes. LaTeX copies contain escaped prose and inline math delimiters, with paragraph separators for working lines. Plain copies keep explicit slash fractions, bases and units. Supplied table counts are retained; diagram questions carry a note to keep the student PDF figure. Ordinary selection copy replaces complete maths runs with their plain source and retains line breaks, avoiding duplicate MathML and flattened numerator/denominator text. Windows may use native CRLF line endings.

PDF formulas are printable vectors, not selectable semantic maths. Use the app's copy controls for reliable plain text or LaTeX. Screen MathML accessibility does not establish equivalent accessibility in the PDF.

## Boundaries

- shared/src contains Zod contracts, the practice registry, pure calculations, semantic checks and browser/PDF diagram specifications. Number Bases, directed integers and the newer mathematics task union have bounded structured operands. Answers are independently recomputed; mismatches are reported without changing them.
- backend/src/content contains pure authored teaching content and prepared task builders. It imports shared contracts, not provider transport. Adding an outcome changes this layer and the shared registry, rather than adding a Meta client.
- backend/src/services looks up the verified source, prepares and validates a plan before spending credit, calls the provider, validates the resulting workbook and attaches server-owned provenance. PDF requests are validated again.
- backend/src/adapters/model-client handles provider selection, HTTP, response parsing, deadlines and error categories. It has no topic branches or imports from topic builders. Native fetch avoids another SDK dependency.
- backend/src/app.ts constructs Fastify for injection tests. Config controls CORS, generation rate limits, request limits and security headers. Secrets remain on the server; logs contain metadata and safe error names rather than full prompts, results or credentials.
- backend/src/server.ts loads validated configuration, wires dependencies and starts listening. Dev/start commands use Node's system certificate store and tsx import; Node 22.15+ is required. TLS verification stays enabled.
- frontend/src/lib/api is the only frontend fetch boundary and parses API responses. Features contain curriculum selection, the workbook reducer/editor and lazy PDF preview. Fonts remain self-hosted. KaTeX is the frontend maths dependency; MathJax stays on the backend for PDF vectors.

## Question families and assessment

The newer math-task union covers large-number reading/writing, number properties, prime factors, common factors/multiples, divisibility, rational/decimal calculations, percentage conversions, percentages of amounts, coordinate work/reflection, sequences, bearings, triangle angles, line equations, elementary algebra, business calculations and journey time. Each available outcome is also checked against its permitted task subtype.

Fraction calculations use integer numerators and denominators. Decimal exercises require terminating results within supported precision; no repeating result is silently rounded. Business answers include expenses where appropriate and display shillings. Duration questions explicitly record next-day travel. Question and answer displays share quantity-unit formatting.

Open tasks carry bounded construction or chart data plus assessment guidance. They trigger manual-assessment warnings. Coordinate plotting also requires adult review of the learner's actual mark. Automatic checks validate the supplied answer key and task structure; they do not assess work on a printed page.

## Loading, editing and recovery

The studio is three steps under one context bar (country, class, topic, outcome and a Demo or AI marker):

1. **Choose** (`features/curriculum/ChooseStep.tsx`): searchable topics grouped by term with readiness counts, outcome cards in syllabus wording, the section plan and difficulty, and Generate with its status and any error in place. Choosing another outcome does not discard the current draft.
2. **Review and edit** (`features/workbook/ReviewStep.tsx`, `ActivityCard.tsx`): the draft as sections, the official outcome beside it, a "Show answers and scoring" switch, and per-section Edit (Save/Cancel), New version (with Undo on that card), Show original and Restore original. The learning guide is folded into "Learn the idea". A sticky bar counts items to fix and links to the first one.
3. **Export** (`features/export/ExportStep.tsx`): a checklist (maths checks, then the teacher notes listed above one review sign-off that covers them), previews of both PDFs and two downloads. Every disabled control says why.

**Routes** (`frontend/src/lib/router.ts`, History API, no router dependency): `/` is the welcome page (a returning teacher goes straight to their country); `/uganda` opens the saved draft or Choose; `/uganda/choose`, `/uganda/review`, `/uganda/export`, `/uganda/term-plan`; `/zambia` and `/zambia/choose|review|export`. The address is the source of truth for the step, so Back, Forward, refresh and bookmarks work. Review or Export without a draft shows Choose and corrects the address; an unknown address goes to `/`. A static host must serve `index.html` for these paths (Vite does in development and preview). JSON responses over 32 KB are gzipped when the browser accepts it (the curriculum list drops from about 540 KB to about 33 KB); the Vite dev and preview proxy was seen to stall on responses above about 512 KiB, and PDFs stay well below that.

The session reducer retains the previous workbook until a new draft succeeds and keeps the generated original for comparison and restore. Edits clear the review sign-off and the page says so. Replacing an edited draft asks first, in an in-page dialog. Regenerating one section sends the draft's own plan with `focus: <activity id>`; the server prepares the same plan and returns only that activity, with stable IDs. Provider changes do not relabel saved drafts; regeneration across provider modes is blocked. Drafts are saved in `localStorage` under a versioned key (`somapath-s1-workbook-v2`) and parsed through the shared schema; drafts from before the section redesign are not loaded. `lib/errors.ts` turns error codes into plain messages; provider text is never shown.

## Speed and cost controls

Meta receives only selected context and concise prompts, not an instruction block for every topic or the full syllabus. It returns wording rather than solving and serializing the full mathematics. Reasoning defaults to minimal; completion tokens are capped at 400 + 450 per passage and the configured ceiling. Automatic transient retries default to zero; explicit configuration permits at most two within one total deadline. Long Retry-After waits are returned to the user. Completion response size is bounded at 256 KiB.

These are latency-oriented design changes, not a measured speed guarantee. No paid call or live latency benchmark was made during the 14-topic expansion, as requested. Earlier 8-10 second smoke calls used the previous full-question generation protocol. See [Meta setup and verification](meta-api.md). Limits do not enforce the account's dollar balance.

## API and print

GET /api/health reports provider and prompt version without secrets. GET /api/objectives returns verified country-specific records. POST /api/workbooks/generate returns a checked draft. POST /api/workbooks/preview returns the actual unreviewed student PDF, or the answer key when `kind` is `answer-key`. POST /api/workbooks/export requires human review and returns either the student or answer-key PDF, never both together.

The student PDF opens with the learning guide, then the sections with headings ("Section A: Guided practice"), marks in the margin, boxed situations and writing space; it never contains answers. The answer key adds full working, a proposed marking table per question and the integration rubric. The renderer is split into `pdf/diagrams.tsx`, `pdf/sections.tsx` and the document in `react-pdf-renderer.tsx`; `activityMathTexts` lists every text typeset as maths so each expression is prepared once.

The browser preview uses the server-rendered A4 document. Source context is resolved from the server repository by objective ID at generation and again at preview/export. It is not copied into the editable workbook, so legacy drafts keep their content and clients cannot forge the printed official context. Guides and keys include the exact topic competency; page footers retain theme, term and topic. Source discrepancies print with both claims and references. Larger bottom margins reserve room for the extra footer context.

Shared vector specifications draw coordinate grids, compass figures, construction space and chart data/reference bars in browser and PDF. Student plotting grids remain unanswered; reference points/bars belong in the answer key or explained guide. Multi-line titles have explicit line heights, and activity headings stay with their first question. PDFs use built-in Helvetica and identify demo/AI provenance, review status, source ID and copyright 2019.

### Zambia ECE Stage 3c boundary

Zambia ECE uses separate strict `ZambiaEceCatalogueRecord` and `ZambiaEcePack` contracts beside the Uganda `Workbook`; it does not add ECE variants to `WorkbookSchema`. The only implemented competence is the rendered-page-checked Section A Nursery record `zm-ece-2024-pms-a-0.1.1.2.1`. Catalogue-owned limits, context and expected-standard wording remain outside model control. Every assembled pack is checked again for source identity, ranges, picture counts, choices, task load, icon references, expected-standard fidelity and the absence of answer, mark and score fields.

`POST /api/zambia-ece/packs/generate` uses the configured provider and the same per-IP generation rate limit as Uganda generation. Mock mode returns the prepared pack with “Demo content — not from live Muse”. Meta mode makes one bounded, zero-retry structured request through a dedicated model-client method. Muse may propose only an allow-listed place, one or two allow-listed fictional names, an allow-listed object icon, count groups, a read-aloud story and fixed-ID spoken prompts. The adapter parses the exact response shape; deterministic code checks every scene value and every text safety rule. A rejected scene or text slot keeps checked prepared content with a visible reason. Shape and transport failures keep the complete prepared pack under Meta provenance; they never relabel it as mock content. Logs contain provider, duration, refusal status and slot IDs only—not prompts or generated wording.

`POST /api/zambia-ece/packs/generate` accepts the teacher's explicit Demo or AI provider choice and uses the same server-owned provider selection as Uganda; an unavailable AI mode returns `MODEL_UNAVAILABLE` and is never replaced silently with demo content. `GET /api/zambia-ece/catalogue` exposes only implemented ECE records, while `POST /api/zambia-ece/packs/check` runs catalogue, task and safe teacher-text checks without changing the pack. Preview and export accept one of four part names and parse and recheck the complete pack before calling the separate ECE React PDF renderer. The outputs are individual A4 teacher-card, learner-sheet, observation-checklist and parent-take-home PDFs; there is no answer key. The learner sheet has no provenance and renders code-generated SVG instances directly from checked counts.

The frontend chooses the country before entering the existing three steps. Uganda continues through its existing components and session. Zambia is isolated under `frontend/src/features/zambia-ece/`: Choose filters to the ECE catalogue; Review locks syllabus, standard, counts and task data while allowing title, story, prompt and parent-wording edits; Export requires four explicit acknowledgements and offers four previews and downloads. Teacher edits receive visible provenance, clear the review sign-off and are retained after check, preview or export errors. The strict Zambia pack session is stored separately in the browser, and its original provider provenance survives country and next-draft mode changes. Server checks reject links, HTML and requests for family or learner personal data without silently rewriting the text. Other competences, task families and local-setting input remain Stage 3d work.

## Verification and remaining work

Routine verification is offline: mathematical reference cases, scope rejection, all supported prepared plans across difficulty/variation/size boundaries, fake Meta transport responses, Fastify injection, React interaction/loading/recovery tests, typechecks, lint and production build. Temporary A4 rendering checks cover separate student and answer-key PDFs for every available outcome. The maths update passed an actual desktop and 360-pixel browser review, including clipboard/selection copying and row spacing. Broader keyboard, zoom and accessibility review across every flow remains pending; browser maths/copy screenshots are temporary QA artifacts.

Remaining work includes the 38 other S1 outcomes, deeper exercise coverage within broad outcomes, source discrepancies/current-edition confirmation, classroom content review, live protocol/latency checks after expansion, and production hosting/usage monitoring. No database is required for this slice.

## Common-mistake diagnostics (Job 12)
After normal draft validation, the generation service computes short-response diagnostics using pure shared functions. Only percentage-amount, sequence-term, missing-angle, algebra and common-factor tasks are currently supported. Other skills return no diagnostics. The optional ModelClient.explainMistakes seam makes one batched minimal-reasoning call with zero retries; the service parses its reply and validates each note independently. Failed calls, malformed replies and invalid notes keep fixed explanations with prepared provenance. Diagnostic text is never logged. Notes are rendered only in on-screen answers and the separate answer-key PDF.

### Lesson plan (Job 11)

`shared/src/lesson-plan.ts` fixes the five stages and their 5/10/10/10/5 minutes, builds the demo plan from the workbook and checks references, text bounds, expected-answer leaks, numbers and wording. `ModelClient.draftLessonPlan` returns untrusted text; the service keeps prepared text and reports a reason for rejected passages. No new dependencies or environment variables. Official outcome wording is resolved from the catalogue on the server.

`POST /api/lesson-plans` uses the generation rate limit and the saved workbook provider. The mock client needs no credentials. The Meta adapter uses the existing JSON-schema transport with minimal reasoning and zero retries. `POST /api/lesson-plans/preview` draws the actual teacher PDF; `/export` requires `reviewed: true`. Both parse the edited plan and check changed passages. Student and answer-key rendering are untouched.

The Export row owns its editor state, invalidates review and preview after edits, and preserves edits after failed requests. It uses `PdfPages` for preview. Name detection deliberately rejects unfamiliar capitalised words as well as personal-data patterns; it can reject legitimate subject terminology. British spelling checks catch common variants, not every possible wording error. Teachers still review every plan. Live Muse testing remains for the lead.

### Speaking cards (Job 13)

Speaking is an English routing kind with a strict `SpeakingItemSchema`, stored on `Activity.speaking`. It carries four to six cards, three listen-for criteria and a fixed ten-score proposed rubric (content 3, fluency 2, language accuracy 3, interaction 2). Teacher guidance and question scoring are derived from that payload. `checkWorkbook` checks the payload, outcome routing and derived guidance after edits. These are structural checks, never automatic assessment of speech.

`ENGLISH_SPEAKING_OUTCOMES` maps only the 69 speaking classifications in the existing coverage record to verified catalogue IDs. `ENGLISH_SPEAKING_BANK` is empty with a lead TODO; `REVIEWED_SPEAKING_OUTCOME_IDS` is empty too. Mapped outcomes are therefore not available and the API refuses generation before calling a provider. To enable an outcome, the lead must add reviewed Muse content and its ID to the availability list; speaking uses extended sections only. No fake fixture is imported by production code.

The existing English Muse schema accepts speaking sets in extended items. Failed wording keeps the prepared set and its reason; no bank means no generation. The existing bounded server-only Meta transport is reused without a new endpoint or dependency.

Student speaking pages have a dedicated two-column, three-row A4 grid with dashed cuts. The shared 12pt Courier line budget rejects overfilled cards rather than reducing the type or clipping text. Four/five-card sets leave unused grid positions empty. The answer key renders listen-for criteria and the rubric separately; the learner renderer never reads those fields. Review displays editable cards; edited teacher guidance is derived again and checked.

Safety checks reject personal-data requests, URLs, common American spellings and proper-name patterns. These conservative heuristics can reject legitimate capitalised terms and do not prove semantic safety or correctness. A teacher reviews every set.
