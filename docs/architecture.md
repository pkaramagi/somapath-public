# SomaPath architecture

## Current coverage

Uganda Senior 1 mathematics has representative practice for 31 verified outcomes across all 14 mapped topics. The supplied source has 69 S1 outcome bullets; the other 38 are not selectable yet. Broad outcomes can contain skills beyond the initial exercises. Read [coverage and boundaries](curriculum/S1-COVERAGE.md) before describing a topic as complete. Uganda primary, S2-S4, Zambia and AEP remain outside this working slice.

## Curriculum, content and providers

The curriculum catalogue is the source of truth for exact objectives and source references. Separate theme and topic records establish Class → Subject → Term → Theme → Topic → Learning outcome. Topics carry exact competencies, source order, source-outcome counts and page-backed discrepancies. Outcomes link through topicId. The loader checks parent identity, country, stage, class, subject, verification and content mapping. The shared practice registry contains content routing keys and question-family rules; it no longer duplicates source titles, terms or counts.

The interface filters topics by term and theme and displays the exact topic competency separately from the specific outcome. Navigation follows the programme planner. Differing detailed headings/themes/periods remain visible with both page references. One catalogue response loads objectives, topics and themes, avoiding an extra metadata request.

The content layer in backend/src/content prepares the learning guide, structured questions, units, expected answers, titles and fictional scenarios. Its registry selects reusable number, geometry, algebra and everyday-maths builders. The existing Number Bases and directed-integer builders live here too. A shared scenario library varies names and places across Uganda. Real locations are settings; invented maps and journeys do not claim actual geography.

One provider interface receives this prepared plan and the source-backed theme/competency context. Mock mode returns the plan without a network call. Meta mode rewrites only the question prompts in simple English, using schema-constrained JSON. Stories may use up to 800 characters to explain who, where, what each quantity means and what to find. Shared content limits apply to the model schema, workbook parser and editor. Worked solutions are derived locally from structured questions; they include intermediate calculations, conversions, simplification, units and checks. Answer-key activities start on separate pages and full solutions can continue across pages. It cannot change the mathematical fields, expected answers, title, IDs, guide or curriculum metadata. Unknown properties, incorrect IDs, changed numeric quantities/units, or missing required fictional names/places cause rejection. No answer repair or silent fallback occurs. Human review still checks meaning: text guards cannot prove that an explanation or story is educationally correct.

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

The session reducer retains the previous workbook until a new draft succeeds. Whole-workbook generation shows an accessible learning-guide and activity skeleton; single-activity regeneration shows a skeleton for that activity. Skeletons report actual elapsed time, use no fake percentage and respect reduced-motion preferences. Failed/cancelled generation retains the previous edits.

The default is two activities, with two questions each. Teachers can choose one through four. Regeneration replaces one complete activity, including its title, preserves other edits and supports undo. Edits invalidate review. Provider changes do not relabel saved drafts; regeneration across provider modes is blocked. Browser session storage is parsed through the shared schema. Existing Number Bases and integer drafts remain readable.

## Speed and cost controls

Meta receives only selected context and concise prompts, not an instruction block for every topic or the full syllabus. It returns wording rather than solving and serializing the full mathematics. Reasoning defaults to minimal; completion tokens are capped by activity count and the configured ceiling. Automatic transient retries default to zero; explicit configuration permits at most two within one total deadline. Long Retry-After waits are returned to the user. Completion response size is bounded at 256 KiB.

These are latency-oriented design changes, not a measured speed guarantee. No paid call or live latency benchmark was made during the 14-topic expansion, as requested. Earlier 8-10 second smoke calls used the previous full-question generation protocol. See [Meta setup and verification](meta-api.md). Limits do not enforce the account's dollar balance.

## API and print

GET /api/health reports provider and prompt version without secrets. GET /api/objectives returns verified country-specific records. POST /api/workbooks/generate returns a checked draft. POST /api/workbooks/preview returns the actual unreviewed student PDF. POST /api/workbooks/export requires human review and returns either the student or answer-key PDF, never both together.

The browser preview uses the server-rendered A4 document. Source context is resolved from the server repository by objective ID at generation and again at preview/export. It is not copied into the editable workbook, so legacy drafts keep their content and clients cannot forge the printed official context. Guides and keys include the exact topic competency; page footers retain theme, term and topic. Source discrepancies print with both claims and references. Larger bottom margins reserve room for the extra footer context.

Shared vector specifications draw coordinate grids, compass figures, construction space and chart data/reference bars in browser and PDF. Student plotting grids remain unanswered; reference points/bars belong in the answer key or explained guide. Multi-line titles have explicit line heights, and activity headings stay with their first question. PDFs use built-in Helvetica and identify demo/AI provenance, review status, source ID and copyright 2019.

## Verification and remaining work

Routine verification is offline: mathematical reference cases, scope rejection, all supported prepared plans across difficulty/variation/size boundaries, fake Meta transport responses, Fastify injection, React interaction/loading/recovery tests, typechecks, lint and production build. Temporary A4 rendering checks cover separate student and answer-key PDFs for every available outcome. The maths update passed an actual desktop and 360-pixel browser review, including clipboard/selection copying and row spacing. Broader keyboard, zoom and accessibility review across every flow remains pending; browser maths/copy screenshots are temporary QA artifacts.

Remaining work includes the 38 other S1 outcomes, deeper exercise coverage within broad outcomes, source discrepancies/current-edition confirmation, classroom content review, live protocol/latency checks after expansion, and production hosting/usage monitoring. No database is required for this slice.
