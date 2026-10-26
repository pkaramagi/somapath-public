# SomaPath — AI Workbook Studio

SomaPath turns a verified curriculum outcome into an explanation, worked example and editable practice workbook. Uganda Senior 1 Mathematics now has representative practice for **31 of 69 outcomes across all 14 topics**. Simple English and varied fictional people and places across Uganda introduce the maths, with explicit quantity units. See the [coverage and remaining work](docs/curriculum/S1-COVERAGE.md).

## Run locally

Use Node.js 22.15 or newer. Backend startup uses the system's trusted certificates for HTTPS API calls.

```powershell
npm install
npm run dev
```

Open **http://127.0.0.1:5173/** and click **Generate draft**. The API runs at `http://127.0.0.1:3001`. No API key is needed in the default, explicitly labelled mock mode. In live mode, Meta writes clear scenarios in simple English around locally prepared and checked mathematics. Full worked solutions appear on screen and in the separate answer key. Learning guides remain prepared examples.

If npm reports a certificate-chain error and your organisation's certificate is in the Windows system trust store, use Node's system certificate store for the install:

```powershell
$env:NODE_OPTIONS = '--use-system-ca'
npm install
```

For optional server settings, copy `backend/.env.example` to `backend/.env`; the server loads it on startup. Keep secrets out of git. To use live generation, set `MODEL_API_KEY` privately and `MODEL_PROVIDER=meta`, then restart the backend. See [Meta setup, limits and smoke test](docs/meta-api.md). Live calls use API credit; mock mode makes no provider calls.

## Try the demo

1. Choose **Term → Theme → Topic → Learning outcome**. Read the exact topic competency and outcome beside the selectors. The picker shows how many source outcomes currently have practice and identifies recorded source differences. Generate a draft; the default is two activities for a shorter wait.
2. Read the scenario and worked example, then open **Practice & edit**.
   Equations and worked solutions use proper fraction and base notation. Open **Copy** below a question to copy plain text or LaTeX. Turn on **Show answers & working** to copy the full solution. Text copying excludes diagrams; keep the PDF figure with graphical tasks. Supplied table counts are included. For reliable equation text, use these app controls instead of selecting formula glyphs in a PDF viewer.
3. Edit an activity or expected answer. Incorrect answers are flagged and block export; they are never silently corrected. Drawings and data displays require adult assessment using the provided guidance.
4. Regenerate one activity, or undo that replacement. Other edits stay intact. Loading skeletons show which content is being prepared, with actual elapsed time.
5. Open **Print preview** to see the actual student PDF layout.
6. Review the content, then download the student workbook and answer key as **separate PDFs**.

The draft is stored in browser `sessionStorage` and survives refreshes in the same tab. No learner names, accounts or personal data are collected. PDFs include source-backed theme/topic context, with the exact topic competency in the guide and answer key. Worked examples are explained in student pages; practice answers stay in the separate key. Changing server mode does not relabel a saved draft. Existing drafts gain current catalogue context at preview/export without changing their saved content.

## Checks and structure

```powershell
npm run check
```

This runs workspace typechecks, lint, tests and the frontend production build. See [architecture](docs/architecture.md) for boundaries, API routes and current limitations.

Read the [project decisions](docs/decisions.md) for the current scope, teaching preferences and open questions. Start agent work with `AGENTS.md`: it lists the project rules, which skills to combine per task, and which rule wins when skills disagree.

## Current curriculum scope

Uganda starts with **lower secondary**; primary is deferred. Add the source PDF or complete Markdown extraction bundle under [`docs/curriculum/sources/uganda/lower-secondary/`](docs/curriculum/sources/uganda/lower-secondary/README.md). This decision supersedes the Uganda ECD / Primary 1–3 scope in older plans and skill examples.

Zambia references remain a separate country catalogue. All curriculum wording, source verification, model validation and separate student/answer-key export requirements still apply. The current runtime catalogue and practice registry cover 31 selected S1 outcomes. Availability is representative practice rather than complete teaching or assessment of every skill in an outcome; 38 other source outcomes remain pending.

The [Senior 1 topic map](docs/curriculum/sources/uganda/lower-secondary/math/S1-TOPIC-MAP.md) covers all 14 planned topics. The [runtime catalogue](backend/data/curriculum/README.md) contains 31 source-checked outcomes across the three terms. The displayed 2019 is the supplied syllabus's copyright year. Its curriculum implementation status remains unknown; source verification is not official approval of generated workbooks.

## Skills (14)

**Original eight (unchanged)**
1. `fastify-backend` — Fastify API conventions, validation, security, route testing.
2. `frontend-components` — accessible, reusable React components and UI states.
3. `react-typescript-architecture` — baseline frontend conventions.
4. `meta-model-api` — safe server-side Meta Model API integration.
5. `zod-workbook-validation` — structured output schemas and deterministic checks.
6. `printable-pdf-generation` — A4 workbook and separate answer-key PDFs.
7. `curriculum-grounding` — verified Uganda curriculum objective handling.
8. `testing-and-demo-readiness` — tests and a reliable hackathon demo.

**New five**
9. `ui-design-system` — visual language, tokens, typography, print parity, accessibility floor.
10. `frontend-ux-flows` — the end-to-end journey as a state machine, editing, recovery, downloads, low-bandwidth behavior.
11. `frontend-architecture` — feature structure, boundaries, shared contracts, API client, tooling.
12. `backend-architecture` — layers, composition root, config, error taxonomy, security, observability.
13. `clean-code-patterns` — code principles, the approved pattern set, review checklist.
14. `workbook-ui-design` — curriculum provenance, scenario-based drafts and workbook-specific interface guidance.

## Skill files
Extract at the project root. It creates `AGENTS.md` and `.agents/skills/<name>/SKILL.md`. If your coding tool expects a different folder (for example `.claude/skills/`), copy the skill folders there and keep `AGENTS.md` at the root.

The `.agents/skills/` files provide guidance. Application code lives in `shared/`, `backend/` and `frontend/`.
