# SomaPath — AI Workbook Studio

SomaPath helps teachers turn verified curriculum outcomes into editable, printable classroom material. Uganda lower-secondary workbooks support selected **Mathematics (Senior 1–4)** and **English (Senior 1–4)** outcomes, with a separate answer key. Zambia Nursery and Reception activity packs support adult-guided early learning.

**Muse writes, code checks.** Meta's Muse model writes supported assessment items, reads past papers and reviews wording. SomaPath calculates maths answers from structured task data and checks supported content rules. Checks cannot prove every story, English answer or teaching decision correct; a teacher reviews the draft before printing. Refused generated material keeps a labelled prepared version.

Built for Meta's Global AI Developer Hackathon 2026 (Indie track). The full write-up is in [docs/hackathon.md](docs/hackathon.md).

## What a teacher gets

A teacher picks a subject, class, topic and outcome (or uploads a past-paper page) and gets:

- **guided practice** — Ugandan stories in simple British English, with a worked example;
- **short-response items** — exam wording, no method hints;
- **extended items** — "Item n" with a Task line and linked parts; every maths item ends with an "Advise …" decision based on calculation; English extended items are reading passages, situational summaries or writing tasks;
- **a Situation of Integration** (maths) in the NCDC shape.

The teacher edits and reviews the draft, then downloads two A4 PDFs: the **student workbook** (no answers) and the **answer key** (full worked solutions, proposed scores, rubrics).

Home's **Try a sample lesson** selects a verified Senior 1 profit/loss outcome and standard settings; the teacher explicitly generates the draft. Optional **School details and print heading** settings add a school name, PNG/JPEG logo, heading, date and instructions to print output. The settings stay on this device and are sent only for PDF rendering, not generation. Learner identity fields remain blank for handwriting. Uganda workbooks, lesson plans, term tests, browser-printed term plans and Zambia packs share the print settings.

At `/feedback`, teachers can describe one resource-preparation task, optionally report time estimates, and copy/download a response to share manually with Phillip. The form does not submit online or save responses. Anonymous quotation requires an explicit opt-in. Accounts and cloud history remain deferred; no teacher feedback or classroom impact is claimed before collection.

English speaking cards and teacher listening scripts offer **Listen**, **Slow** and **Stop** on Check. Choose an available English browser/device voice; installed voices are preferred, while online voices require an explicit selection and use the browser's speech service. This plays the existing teaching text for listen-and-repeat practice, not Muse-generated audio or automated pronunciation scoring. Nothing is recorded. Voice availability and pronunciation vary by device, so the teacher listens first. Playback stops when text changes or the teacher leaves Check; PDFs retain their existing teacher/learner boundaries.

| Subject and class | Outcomes with practice |
|---|---|
| Mathematics Senior 1 | 31 of 69, all 14 topics |
| Mathematics Senior 2 | all 57 |
| Mathematics Senior 3 | 19 of 71, 8 of 13 topics |
| Mathematics Senior 4 | 5 of 16, 3 of 5 topics |
| English Senior 1–4 | 32 of 354 (punctuation, grammar rewriting, letters and requests, composition, comprehension, summary, listening) |

Every outcome is the exact NCDC syllabus wording, checked against the PDF. Scores and rubrics are proposals for teacher review, not an official marking scheme; NCDC has not reviewed or approved SomaPath.

## Run it (demo mode, no API key, under five minutes)

Requires Node.js 22.15 or newer.

```powershell
npm install
npm run dev
```

Open **http://127.0.0.1:5173/**. Without a key the app runs in **demo mode**: prepared, checked content and no model calls, always labelled. A known-good path (checked end to end in a browser on 29 October 2026):

1. Choose **Uganda**. An example outcome is ready; to change it, use the chips: **Senior 1** → **Senior 3**, **Mathematics**, **Term 2**, **Business mathematics**, then **Calculate hire purchase**.
2. **Generate draft**. On **Check**, turn on **Show answers and scoring** and tick **This part is right** on each part.
3. **Continue to print**, tick **I have reviewed this workbook**, and download the **Learners' copy** (no answers) and the **Teacher's copy** (full working).
4. **Switch to Zambia** in the sidebar for an early-childhood activity pack (Nursery or Reception), printed in colour or in black and white.

The sidebar also has **Term plan** and **Term test**.

Home stays accessible on every visit; **Open the studio** uses your remembered country. **Explore** in either studio links to Home, About SomaPath and Creator. Workbooks and packs use **Choose → Check → Print**; term tests add a **Plan** step before Check. Choice screens, Zambia pack pages and term-tool steps support browser Back and Forward. Phillip Karamagi is SomaPath's sole creator; the Creator page keeps a neutral portrait until his photo is added.

On Windows, clone with `git clone -c core.longpaths=true …` or into a short folder: some source-document paths under `docs/curriculum/sources/` are longer than Windows allows by default.

To open the app from a phone on the same Wi-Fi, run `npm run dev:lan` instead and use `http://<this computer's IPv4 address>:5173/` (find it with `ipconfig`). Only the Vite server is exposed; the API stays on loopback behind the proxy. Allow Node.js through the Windows firewall for private networks if the phone cannot connect.

If npm reports a certificate-chain error and your organisation's certificate is in the Windows trust store, run `$env:NODE_OPTIONS = '--use-system-ca'` before `npm install`.

### Live Muse mode

Create `backend/.env` from `backend/.env.example` **only if it does not exist yet** (never overwrite an existing one: it may hold your key), then set:

```
MODEL_PROVIDER=meta
MODEL_API_KEY=<your Meta Model API key>
```

Restart the backend. The key stays on the server and is never logged. Live calls use API credit; see [Meta setup and the live-call log](docs/meta-api.md).

## How it is built

| Part | Built with |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4; maths shown with KaTeX; pictures from OpenMoji (CC BY-SA 4.0) |
| Backend | Fastify, TypeScript; PDFs with `@react-pdf/renderer`; maths drawn with MathJax as SVG |
| Shared | Zod schemas, calculators and deterministic checks used by both |
| Muse | Chat Completions with `response_format: json_schema` (item schemas), image and PDF parts for past papers |

There is no database: the curriculum is versioned JSON in the repository, drafts are saved in the teacher's browser, and no learner data is collected.

Choose **Zambia** on the home page (or **Switch to Zambia** in the sidebar) for the early-childhood activity packs: 30 packs, 15 Nursery and 15 Reception, across Pre-Mathematics and Science and English Language. Each pack is a teacher card, a picture sheet for the child (when the activity uses one), an observation checklist and a take-home assignment with pictures; it prints in black and white (for photocopying and colouring in) or in colour. Teachers may edit the title, story, spoken prompts and take-home wording. ECE uses observation rather than marks and has no answer key. Its checked draft is saved separately in the teacher's browser and contains no learner records.

For Muse packs, Muse draws the sheet and extra-practice pictures first, automatically, and the drawings are saved and reused; checked app icons are the backup when Muse is unreachable or a picture fails its checks. Each page with Muse pictures carries one **Created by Muse** credit line. Counting rows retain their existing signed images. Circle choices and other pictured tasks can use separately checked individual Muse drawings, reused across practice pages; code keeps the task counts, order, sizes, letters, tracing and answers. Black-and-white and colour versions stay separate. Changing style or adding a practice page makes no model call; **Draw missing pictures** creates any new required drawings while preserving existing pictures and edits. App pictures remain the labelled backup. Teachers check each drawing's appearance and suitability; SAM checks do not prove teaching quality. Demo mode makes no image calls.

The Zambia picture-sheet view puts page selection, print style and Muse controls beside one tabbed A4 preview on desktop, and above it on phones. Tabs select the main sheet or up to three class/home practice pages. School headings are optional, checks sit in a disclosure, and review sign-off remains after the page journey. Previewing does not sign off the pack or enable downloads.

```powershell
npm run check     # typecheck, lint, tests and production build
```

## Hosting

One process serves the API and the built frontend. `modal deploy modal_app.py` puts it on Modal with the key held in a Modal secret; `docker compose up -d --build` runs the same image on any host. Steps, environment variables and the pre-launch checklist are in [docs/hosting.md](docs/hosting.md).

Developer tools (offline, no model calls), from `backend/`:

```powershell
node --import tsx scripts/sample-draft.ts UG-LS-MATH-2019-S3-T2-BUS3-E 3     # print a prepared draft
node --import tsx scripts/render-sample.ts UG-LS-ENG-2019-S2-T1-PARENTS-AND-CHILDREN-O ../tmp   # render both PDFs
node --import tsx scripts/decision-audit.ts                                   # extended items without a decision part
```

## Where to read more

- [docs/hackathon.md](docs/hackathon.md) — problem, Muse features, safety, demo script.
- [docs/decisions.md](docs/decisions.md) — every product and teaching decision, with reasons.
- [docs/architecture.md](docs/architecture.md) — boundaries, API routes and limitations.
- [docs/curriculum/](docs/curriculum/) — coverage per class and the studies of real Ugandan papers (`UGANDA-PAPER-STYLE.md`, `ENGLISH-PAPER-STYLE.md`, `ENGLISH-ITEM-DESIGN.md`).
- [docs/demo/VIDEO-SCRIPT.md](docs/demo/VIDEO-SCRIPT.md) and [docs/demo/screenshots/](docs/demo/screenshots/) — demo material.
- `AGENTS.md` — rules for coding agents working on this repository.

## Credits

Zambia ECE pictures: all emojis designed by OpenMoji – the open-source emoji and icon project. License: CC BY-SA 4.0. See [docs/THIRD-PARTY.md](docs/THIRD-PARTY.md).

## What the checks caught

These are recorded cases, not hypothetical examples. See [the live-call record](docs/meta-api.md) (27-29 October) and [the decisions](docs/decisions.md).

- A harder item stated a part's answer in the story and changed its decision. Human review found it; an answer-leak check now refuses that pattern and keeps the prepared item.
- Six speaking sets failed the full-sentence rule. Review found that commands were missing from the verb list; the check was corrected and the refused sets were not used.
- A later speaking set printed "oclock". Review left it out and added a spelling guard. A checked prepared set remains available.
- "Let the child name it." in a Zambia take-home line triggered the personal-details check. This was a false positive: the check was corrected and saved replies passed offline re-checking, without another paid call.
- A 27 October extended-item reply hit its output cap and was rejected. The current rule keeps checked prepared items, labelled, when an item reply is incomplete.

The teacher-facing **What the studio checked** receipt shows the calculations, wording checks and refusal reasons actually recorded for the draft. It never appears in a learner PDF. Automatic checks do not prove teaching quality.
