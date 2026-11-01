# AI Workbook Studio — Agent Guide

AI Workbook Studio turns a **verified curriculum objective** into an editable, printable workbook with a separate answer key.
Flow: verified objective → AI-generated activities (Meta model, server-side) → deterministic validation → human review and edit → A4 PDF export.

**Stack:** React + TypeScript + Vite (frontend), Node.js + TypeScript + Fastify + Zod (backend), `@react-pdf/renderer` (PDF), Vitest. No database for the MVP.

Project decisions and outstanding questions are recorded in [docs/decisions.md](docs/decisions.md). Keep that record current when the user changes scope, teaching preferences or product behaviour.

## Current curriculum scope
- Uganda starts with **lower secondary**: S1 and S2 mathematics are implemented; S3 and S4 mathematics are partly implemented; English has a first slice of 32 outcomes, plus 16 speaking-card outcomes from reviewed Muse sets (`docs/curriculum/ENGLISH-SPEAKING-CARDS.md`; `shared/src/english.ts`, `docs/curriculum/ENGLISH-COVERAGE.md`, `backend/src/content/english/`, `docs/curriculum/ENGLISH-*.md`). Primary is deferred while the user checks the curriculum materials. Uganda ECD is outside this starting scope.
- Zambia source material remains separate, including the supplied early-childhood and O-level references. Source availability alone does not make content verified or implemented.
- This scope decision supersedes the Uganda ECD / Primary 1–3 scope in older planning documents and skill examples. Keep their source-verification, validation, privacy and separate-export rules.
- Use the exact subject, year/level labels and learning outcomes in the supplied syllabus. Do not assume early-maths activity types or answer checks cover lower-secondary subjects.
- Official source documents and past papers are kept outside the repository (`../somapath-reference/`; see `docs/curriculum/sources/README.md`); never commit them or their extracted text. Source records and notes stay in `docs/curriculum/sources/`. Verify source records before adding objectives to the application catalogue.
- Themes and topics are source-backed catalogue entities. Outcomes link through `topicId`; topics hold term, theme reference, exact competency and source discrepancies. Preserve planner and detailed-page claims separately. Never infer hierarchy from notes or ask the model to invent it. Source labels, terms and counts come from the catalogue; shared practice keys are content routing only.

## Non-negotiable rules (all skills assume these)
1. The curriculum dataset is the source of truth for objectives. The model never invents objectives, citations, or approval claims.
2. All model output is untrusted: parse with Zod, then run deterministic checks. Never silently fix a wrong answer.
3. API keys stay on the server. No `VITE_*` secrets. Mock mode works with no credentials and is always labeled.
4. The student workbook and the answer key are **separate** PDFs. Student files never contain answers.
5. No collection of children's personal data. Never log prompts or generated content in full.
6. A human reviews before export. A failed call never destroys the user's edits.
7. Protect the core journey first; optional features (images, extra grades) come last.

## Teaching approach requested by the user
- Explain concepts in simple English: short sentences, familiar words and one idea at a time. Explain a new maths word when it first appears, using the story or a small example. Prefer "number" or "how many" to "quantity", and explain words such as base, digit, place value, remainder and abacus before relying on them.
- Use concrete stories with named fictional characters, familiar places and a practical reason to do the maths. Give enough context for learners with limited English: short complete sentences, one idea at a time, explicit quantities and a clear question. Do not shorten away meaning to improve speed. For example, Mama Mary at Nakasero Market groups mangoes in fives during the busy season to count her stock.
- Keep full worked solutions in the on-screen answers, learning examples and separate answer key. Show the rule, substitution, intermediate arithmetic, conversions or simplification, and final answer with units. Show equation operations on both sides and check answers where useful. Method steps matter for assessment; do not invent official mark allocations.
- Maths notation and copying must preserve meaning. Derive LaTeX from checked question data and original working, keep English separate, and retain a plain-text copy source with explicit fractions, signs, bases and units. Never interpret arbitrary model or edited text as TeX commands. Question-only copies exclude answers; full working is a separate action available when answers are shown. Copy controls must report clipboard failures, preserve line breaks and identify diagrams that are not included. Keep supplied table counts. Use the app copy controls for reliable text; PDF formula glyphs are vectors.
- Follow scenario → visual/concept → worked steps → learner practice. Avoid generic prompts such as "A produce stall records a count in base five" when a relatable story can explain the task.
- Make the maths quantities and units consistent throughout the story. Fictional counting conventions are teaching devices, not factual claims about how a real market operates.
- Vary fictional names and places across Uganda, including Fort Portal, Nebbi, Arua and Kalangala. Avoid overusing Mama Mary. State quantity units explicitly: bags, litres, kilograms, minutes and shillings as appropriate. Scenarios serve the exact learning outcome and its intended skill.
- Keep generated teaching stories distinct from exact official curriculum wording.
- Ground question-setting style in the supplied NCDC S1/S2 assessment samples and supporting teacher guide, as well as the syllabus outcomes. Read `docs/curriculum/S1-QUESTION-STYLE-REVIEW.md`. Preserve a distinction between guided practice, short response and extended response. A town/name substitution is not sufficient assessment grounding. Extended tasks need meaningful context and linked parts; avoid giving away the method in independent assessment. Use only verified S1 skills when consulting combined S1/S2 material. Workbooks are built from sections: guided practice, short-response items, extended items (one situation, linked parts, `facts` the answers depend on) and an optional Situation of Integration (scenario, support, resources, task, C1–C4 rubric). Marks and rubrics are proposals, never an official scheme.

## Which skills to combine
| Task | Use these skills |
|---|---|
| Add or change a backend endpoint | `backend-architecture` + `fastify-backend` + `zod-workbook-validation` + `clean-code-patterns` |
| Meta API integration | `meta-model-api` + `backend-architecture` + `testing-and-demo-readiness` |
| Curriculum data | `curriculum-grounding` + `zod-workbook-validation` |
| New screen or flow | `frontend-ux-flows` + `frontend-components` + `ui-design-system` + `frontend-architecture` |
| Restyle or polish UI | `ui-design-system` + `frontend-components` |
| Project structure or dependency decision | `frontend-architecture` / `backend-architecture` + `react-typescript-architecture` |
| PDF layout or export | `printable-pdf-generation` + `ui-design-system` (print parity) + `zod-workbook-validation` |
| Any code review or refactor | `clean-code-patterns` + the area skill |
| Pre-submission | `testing-and-demo-readiness` + all non-negotiables above |

## Precedence when skills disagree
1. Non-negotiable rules above and `curriculum-grounding` / `zod-workbook-validation`.
2. `backend-architecture` and `frontend-architecture` (they extend, and are stricter than, `fastify-backend` and `react-typescript-architecture`).
3. `frontend-ux-flows` and `frontend-components`.
4. `ui-design-system` (visual decisions never override accessibility or correctness).
5. `clean-code-patterns` applies throughout; it never justifies adding abstraction the current task does not need.

## Current implementation and remaining gaps
- There is practice for 31 source-checked S1 outcomes across all 14 S1 topics and for all 57 S2 outcomes across 13 topics. Read `docs/curriculum/S1-COVERAGE.md` and `docs/curriculum/S2-COVERAGE.md` before claiming coverage: 38 S1 source outcomes remain unavailable and broad outcomes may be only partly exercised. S3/S4 have practice for 24 outcomes in 11 topics, chosen from what Ugandan papers examine most (see `docs/curriculum/S3-S4-COVERAGE.md` and `docs/curriculum/UGANDA-PAPER-STYLE.md`). Muse features: story rewording (with an optional teacher local context), past paper → outcomes (vision), and a wording review; see `docs/hackathon.md`.
- `app.ts` builds Fastify for `inject()` tests; `server.ts` loads configuration and starts listening. CORS uses validated `FRONTEND_ORIGIN`; helmet and generation rate limits are registered before routes.
- The explicit provider flag is `MODEL_PROVIDER=mock|meta`. Providers receive a prepared, checked plan from `backend/src/content/`; they contain no topic branches. Muse **writes extended items** for calculated skills (`adapters/model-client/item-authoring.ts`): the situation, the numbers and the linked parts, with every checkable part given as task data in the outcome's own skill schema and the closing decision given as a part reference, a comparison and a threshold. The studio calculates every answer, writes the decision guide, and refuses an item whose numbers are missing from the story, whose decision is within 10% of the threshold, or that has method hints, gendered job titles or directions between real towns; a refused item keeps the prepared item and is labelled. Muse also rewords the other teaching passages (guided stories, integration scenarios); short items, support, resources and tasks are fixed exam wording. Worked solutions, expected answers, scores, IDs and learning guides are never written by the model. Unknown output fields, changed quantities/units, missing required names/places or new method hints in assessment passages are rejected. Never silently fall back or repair a model answer.
- Minimal reasoning, output caps by passage count and zero automatic retries are the speed defaults. The default plan is 2 guided, 4 short and 1 extended item. The UI is three steps (Choose, Check, Print); regenerating one section uses `focus`; failed calls retain edits. Paid latency benchmarks are deferred until the expanded content is ready for user testing.
- Keep source wording unchanged; copyright 2019 is not proof of the latest syllabus edition. Graphical tasks require explicit human-assessment guidance and warnings, with no claim that automatic checks assess the learner's drawing.
- Meta integration references and the limited live smoke-test record are in `docs/meta-api.md`. Recheck official documentation before changing the model or protocol. Keep normal tests offline and never print the key. A saved draft keeps its provider label; do not mix providers through single-activity regeneration.

## Working method
1. Read the relevant skills, then state the smallest change that achieves the goal.
2. Implement; keep domain logic pure and boundaries parsed.
3. Verify: typecheck, lint, tests, and the affected user-facing behavior.
4. Update the README or `docs/architecture.md` when structure or setup changes.
