# SomaPath — AI Workbook Studio

SomaPath turns a verified curriculum outcome into an editable workbook in the NCDC style: guided practice, short-response items, extended items with linked parts and a Situation of Integration, with a separate answer key. Uganda Senior 1 Mathematics now has representative practice for **31 of 69 outcomes across all 14 topics**. Simple English and varied fictional people and places across Uganda introduce the maths, with explicit quantity units. See the [coverage and remaining work](docs/curriculum/S1-COVERAGE.md).

## Run locally

Use Node.js 22.15 or newer. Backend startup uses the system's trusted certificates for HTTPS API calls.

```powershell
npm install
npm run dev
```

Open **http://127.0.0.1:5173/** and click **Generate draft**. The API runs at `http://127.0.0.1:3001`. No API key is needed in the default, explicitly labelled mock mode. In live mode, Meta rewords the teaching stories and situations in simple English; the numbers, questions, answers and marks are prepared and checked by the studio. Full worked solutions appear on screen and in the separate answer key.

If npm reports a certificate-chain error and your organisation's certificate is in the Windows system trust store, use Node's system certificate store for the install:

```powershell
$env:NODE_OPTIONS = '--use-system-ca'
npm install
```

For optional server settings, copy `backend/.env.example` to `backend/.env`; the server loads it on startup. Keep secrets out of git. To use live generation, set `MODEL_API_KEY` privately and `MODEL_PROVIDER=meta`, then restart the backend. See [Meta setup, limits and smoke test](docs/meta-api.md). Live calls use API credit; mock mode makes no provider calls.

## Try the demo

The studio has three steps. The bar at the top always shows the topic and outcome, and whether the draft is a demo.

1. **Choose.** Search or pick a topic (grouped by term), then a learning outcome; the card shows its exact syllabus wording. Choose what to include: guided practice, short-response items, extended-response items and an optional Situation of Integration. Then choose the difficulty and click **Generate draft**.
2. **Review and edit.** The draft appears as sections, the same as the printed workbook. Turn on **Show answers and scoring** to see full working and the proposed marks. Each section has **Edit** (with Save and Cancel), **New version** (with Undo), **Show original** and **Restore original**. Wrong answers and edits that remove a checked number are flagged and block export; they are never silently corrected. **Learn the idea** holds the explanation and worked example, which print as page 1.
3. **Export.** Work through the checklist, preview either PDF, then download the student workbook and the answer key as **separate PDFs**. The student workbook never contains answers.

Open **Copy** below a question to copy plain text or LaTeX. Text copying excludes diagrams; keep the PDF figure with graphical tasks.

The draft is saved in this browser (`localStorage`) and reopens after a refresh. No learner names, accounts or personal data are collected. Marks and rubrics are proposals for teacher review, not an official NCDC marking scheme.

Choose **Zambia** above the studio to use the separate ECE activity-pack flow. The current Nursery starter pack covers `0.1.1.2.1 Recognise numbers.` In mock mode it is clearly labelled as demo content. Teachers review and may edit the title, story, spoken prompts and parent wording, then preview and download four separate A4 files: teacher card, learner picture sheet, observation checklist and parent take-home page. The ECE pack uses observation rather than marks and has no answer key.

Developer tools (offline, no model calls), run from `backend/`:

```powershell
node --import tsx scripts/dump-drafts.ts 5 INT-H     # print prepared drafts and any checked errors
node --import tsx scripts/render-sample.ts UG-LS-MATH-2019-S1-T1-INT-H ../tmp   # render both PDFs
```

## Checks and structure

```powershell
npm run check
```

This runs workspace typechecks, lint, tests and the frontend production build. See [architecture](docs/architecture.md) for boundaries, API routes and current limitations.

Read the [project decisions](docs/decisions.md) for the current scope, teaching preferences and open questions. Start agent work with `AGENTS.md`: it lists the project rules, which skills to combine per task, and which rule wins when skills disagree.

## Current curriculum scope

Uganda starts with **lower secondary**; primary is deferred. Add the source PDF or complete Markdown extraction bundle under [`docs/curriculum/sources/uganda/lower-secondary/`](docs/curriculum/sources/uganda/lower-secondary/README.md). This decision supersedes the Uganda ECD / Primary 1–3 scope in older plans and skill examples.

Zambia ECE remains a separate country catalogue and UI flow. Its first implemented pack is the Section A Nursery competence `0.1.1.2.1`; Reception and other competences are not yet available. Uganda lower-secondary availability remains representative practice rather than complete teaching or assessment of every skill in an outcome.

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
