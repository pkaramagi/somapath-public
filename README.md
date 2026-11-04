# SomaPath — AI Workbook Studio

SomaPath helps teachers turn verified curriculum outcomes into editable, printable classroom material. Uganda lower-secondary workbooks support selected **Mathematics (Senior 1–4)** and **English (Senior 1–4)** outcomes, with a separate answer key. Zambia Nursery and Reception activity packs support adult-guided early learning.

*Soma* means "read" or "study" in Swahili, and *okusoma* means "to read" or "to study" in Luganda. SomaPath is a path for learning: from a syllabus outcome to a lesson a class can read and study.

**Muse writes, code checks.** Meta's Muse model writes supported assessment items, reads past papers and reviews wording. SomaPath calculates maths answers from structured task data and checks supported content rules. Checks cannot prove every story, English answer or teaching decision correct; a teacher reviews the draft before printing. Refused generated material keeps a labelled prepared version.

Built by Phillip Karamagi for Meta's Global AI Developer Hackathon 2026 (Indie track), entirely during the event (26 October – 4 November 2026). See [Built during the hackathon](#built-during-the-hackathon). The full write-up is in [docs/hackathon.md](docs/hackathon.md).

**Try it live:** <https://pkaramagi1--somapath-web.us-east.modal.run> (click **Try a sample lesson**). **Demo video (3 min):** <https://youtu.be/cVlFhn2_plY>

| Muse writes the situation; SomaPath calculates every answer | Muse Image draws; SAM 3.1 counts every picture |
|---|---|
| ![A Muse-written extended item with the studio's worked answer and proposed scoring](docs/demo/video/05-answers-and-decision.png) | ![A Zambia Nursery picture sheet with counting rows](docs/demo/video/12-zambia-picture-sheet.png) |

*Screenshots from demo mode, 3 November 2026.*

## The problem

Uganda's lower-secondary curriculum is competency-based. Its syllabi set out learning outcomes, and its sample assessments ask learners to apply them to real situations: a short story, linked questions and a decision at the end. Zambia's early-childhood syllabi ask for play-based, adult-guided activities that the teacher observes rather than marks.

Teachers are expected to prepare this material themselves. For one lesson, a teacher has to:

- find the exact outcome in a long syllabus;
- explain the idea in simple English to learners who may still be learning the language;
- write questions set in places and situations the learners know;
- work every answer through in full, with the method steps that assessment rewards;
- lay it all out as pages a class can use on paper, often in schools with no projector and few textbooks, and keep the answers out of the learners' copy.

A general AI chatbot does not solve this. It can invent outcomes that are not in the syllabus, get calculations wrong while sounding confident, and produce text that still has to be checked and typed into a printable layout.

SomaPath starts from the verified syllabus instead. The model drafts the story and the questions; code checks the numbers and calculates the answers; the teacher reviews and edits; the studio prints two separate A4 PDFs. Whether this saves preparation time or improves learning has not been measured yet; teacher trials are the next step.

## What a teacher gets

A teacher picks a subject, class, topic and outcome (or uploads a past-paper page) and gets:

- **guided practice** — Ugandan stories in simple British English, with a worked example;
- **short-response items** — exam wording, no method hints;
- **extended items** — "Item n" with a Task line and linked parts; every maths item ends with an "Advise …" decision based on calculation; English extended items are reading passages, situational summaries or writing tasks;
- **a Situation of Integration** (maths) in the NCDC shape.

The teacher edits and reviews the draft, then downloads two A4 PDFs: the **student workbook** (no answers) and the **answer key** (full worked solutions, proposed scores, rubrics).

Zambia early-childhood packs (15 Nursery, 15 Reception) give a teacher card, a picture sheet, an observation checklist and a take-home assignment, printed in colour or in black and white. Muse draws the pictures and SAM 3.1 counts them; checked app icons are the backup.

The sidebar also has **Term plan**, **Term test** and lesson plans. Optional **School details and print heading** settings add a school name, logo, heading and date to print output; they stay on the device and are never sent to the model.

| Subject and class | Outcomes with practice |
|---|---|
| Mathematics Senior 1 | 31 of 69, all 14 topics ([coverage](docs/curriculum/S1-COVERAGE.md)) |
| Mathematics Senior 2 | all 57 ([coverage](docs/curriculum/S2-COVERAGE.md)) |
| Mathematics Senior 3 | 19 of 71, 8 of 13 topics ([coverage](docs/curriculum/S3-S4-COVERAGE.md)) |
| Mathematics Senior 4 | 5 of 16, 3 of 5 topics ([coverage](docs/curriculum/S3-S4-COVERAGE.md)) |
| English Senior 1–4 | 32 of 354, plus 16 speaking-card outcomes ([coverage](docs/curriculum/ENGLISH-COVERAGE.md)) |
| Zambia ECE Nursery and Reception | 30 activity packs |

## Quick start (demo mode, no API key, under five minutes)

You need **Node.js 22.15 or newer** (`.nvmrc` says 22) and Git.

```bash
git clone https://github.com/pkaramagi/somapath-public.git somapath
cd somapath
npm install
npm run dev
```

Open **http://127.0.0.1:5173/**. The API runs on port 3001 behind the Vite proxy. Without a key the app runs in **demo mode**: prepared, checked content and no model calls, always labelled.

A known-good path:

1. On Home, click **Try a sample lesson** (Senior 1, profit or loss as a percentage), then **Generate draft**.
2. On **Check**, turn on **Show answers and scoring** and tick **This part is right** on each part.
3. **Continue to print**, tick **I have reviewed this workbook**, and download the **Learners' copy** (no answers) and the **Teacher's copy** (full working).
4. **Switch to Zambia** in the sidebar for an early-childhood activity pack.

Other commands:

```bash
npm run check      # typecheck, lint, tests and production build
npm run dev:lan    # open the app from a phone on the same Wi-Fi
```

If npm reports a certificate-chain error behind a company proxy on Windows, run `$env:NODE_OPTIONS = '--use-system-ca'` before `npm install`.

## Live Muse mode

Copy `backend/.env.example` to `backend/.env` (do not overwrite an existing one; it may hold your key) and set:

```
MODEL_PROVIDER=meta
MODEL_API_KEY=<your Meta Model API key>
```

Restart with `npm run dev`. The key stays on the server and is never logged or sent to the browser. Live calls use API credit.

The main settings (all in `backend/.env.example`, checked by [backend/src/config.ts](backend/src/config.ts)):

| Variable | Default | Purpose |
|---|---|---|
| `MODEL_PROVIDER` | `mock` | `mock` (demo) or `meta` (live Muse) |
| `MODEL_API_KEY` | — | Meta Model API key; required for `meta` unless `BASETEN_API_KEY` is set |
| `META_MODEL_ID` | `muse-spark-1.3` | Text model |
| `PORT` / `HOST` | `3001` / `127.0.0.1` | API address |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Allowed browser origin (CORS) |
| `GENERATE_RATE_LIMIT_PER_MINUTE` | `5` | Per-IP generation limit |
| `MODEL_TIMEOUT_MS` / `MODEL_MAX_RETRIES` | `60000` / `0` | Call limits |
| `SCENE_SIGNING_SECRET` | — | At least 32 characters; required in production with a key |
| `STATIC_DIR`, `TRUST_PROXY`, `FEEDBACK_DIR` | — | Hosting only; see [docs/hosting.md](docs/hosting.md) |

## Hosting

One Node process serves the API and the built frontend.

```bash
docker compose up -d --build     # any host; serves on port 3001
modal deploy modal_app.py        # Modal; the key lives in a Modal secret
```

Steps, environment variables and the pre-launch checklist are in [docs/hosting.md](docs/hosting.md).

## How Meta's models are used

| Model | What it does | What code does around it |
|---|---|---|
| **Muse Spark** | Writes maths extended items (situation, numbers, linked parts) and English items; rewords guided stories in local settings; reviews wording | Parses every reply with Zod, calculates all maths answers and working, refuses items whose numbers are missing from the story or that leak an answer, and keeps a labelled prepared item when a reply is refused |
| **Muse (vision)** | Reads an uploaded past-paper page and proposes matching syllabus outcomes | Accepts only outcomes that exist in the catalogue; the teacher chooses |
| **Muse Image** | Draws Zambia picture sheets and Uganda story pictures | Code sets the counts, order and answers |
| **SAM 3.1** | Counts the objects in each drawing | A picture that fails the count is replaced by a checked app icon |

The model never writes answers, scores, IDs or curriculum outcomes. Protocols, the live-call log and measurements are in [docs/meta-api.md](docs/meta-api.md).

### When Muse's work fails a check

In AI mode a passage may show **Prepared wording** with the note **"The AI version failed a studio check, so the checked prepared version was kept."** An extended item can be labelled in the same way. This is intended behaviour, not an error.

Every Muse reply is checked before a teacher sees it, and anything that breaks a rule is refused:

- **A reworded story** is refused if Muse changed a number or a unit, dropped a required name or place, or added a hint about the method.
- **An extended item** is refused if its story leaves out a number one of the parts needs, gives away an answer, or asks for something the studio cannot calculate.

A wrong answer key would teach a whole class the wrong method, so the studio never repairs or guesses. It keeps the checked prepared version for the same outcome instead, and labels it. Each part of a draft is checked on its own, so the other passages and items can still be written by Muse. The draft still prints, and the teacher's edits are never lost.

- **Why it was refused:** open **What the studio checked** on the Check step. It lists the rule that failed.
- **To try again:** click **New version** on that section. This makes one more Muse call.
- **How often:** in our live tests most Muse items were accepted on the first try. Some outcomes are refused more often, for example when a skill needs data the studio cannot yet calculate. Each recorded refusal is in [docs/meta-api.md](docs/meta-api.md).

The same rule applies to pictures. A Muse drawing that SAM 3.1 cannot count exactly is replaced by a checked app icon, and the sheet still prints.

## How it is built

| Part | Built with |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4; maths shown with KaTeX; pictures from OpenMoji (CC BY-SA 4.0) |
| Backend | Node.js, Fastify, TypeScript, Zod; PDFs with `@react-pdf/renderer`; maths drawn with MathJax as SVG |
| Shared | Zod schemas, calculators and deterministic checks used by both |
| Tests | Vitest, all offline (no model calls) |

There is no database: the curriculum is versioned JSON in [backend/data/curriculum/](backend/data/curriculum/), drafts are saved in the teacher's browser, and no learner data is collected. Boundaries, API routes and limitations are in [docs/architecture.md](docs/architecture.md).

## Curriculum references

Every outcome in SomaPath comes from these curricula, quoted word for word with its page reference:

- National Curriculum Development Centre (NCDC), Uganda. *Mathematics Syllabus, Lower Secondary Curriculum* (revised, competency-based). © NCDC 2019. <https://ncdc.go.ug/wp-content/uploads/2024/02/Mathematics_Syllabus_compressed.pdf>
- National Curriculum Development Centre (NCDC), Uganda. *English Language Syllabus, Lower Secondary Curriculum*. © NCDC 2019. <https://ncdc.go.ug/wp-content/uploads/2024/02/ENGLISH_SYLLABUS_compressed.pdf>
- Curriculum Development Centre (CDC), Zambia. *Early Childhood Education Syllabi, 3 to 5 Years*. Lusaka: Zambia Educational Publishing House, 2024.

**Copyright and fair use.** These curricula remain the copyright of NCDC and CDC Zambia. SomaPath does not redistribute the official documents, and this repository does not contain them. The app quotes only short learning-outcome wording, each with its document and page reference, so that teachers can match their material to the syllabus. This limited quotation is used under fair use / fair dealing for educational, non-commercial purposes. NCDC and CDC have not reviewed or endorsed SomaPath. Scores and rubrics are proposals for teacher review, not an official marking scheme.

How each outcome was checked against its source is recorded in [docs/curriculum/sources/](docs/curriculum/sources/).

## What the checks caught

These are recorded cases, not hypothetical examples. See [the live-call record](docs/meta-api.md) and [the decisions](docs/decisions.md).

- A harder item stated a part's answer in the story and changed its decision. Human review found it; an answer-leak check now refuses that pattern and keeps the prepared item.
- Six speaking sets failed the full-sentence rule. Review found that commands were missing from the verb list; the check was corrected and the refused sets were not used.
- A later speaking set printed "oclock". Review left it out and added a spelling guard.
- "Let the child name it." in a Zambia take-home line triggered the personal-details check. This was a false positive: the check was corrected and saved replies passed offline re-checking, without another paid call.
- A 27 October extended-item reply hit its output cap and was rejected. Checked prepared items, labelled, are now kept when an item reply is incomplete.

The teacher-facing **What the studio checked** receipt shows the calculations, wording checks and refusal reasons recorded for the draft. It never appears in a learner PDF.

## Limitations

- Coverage is partial (see the table above). Uganda primary and ECD are not included.
- Automatic checks do not prove teaching quality, English answers or picture suitability; the teacher reviews before printing.
- No accounts or cloud history: drafts and settings stay on the device.
- No teacher trials or classroom impact have been measured yet.

## Built during the hackathon

**Everything in this repository was built during the hackathon.** Building started after the kickoff on 26 October 2026 at 12:00 PM EST. No code from before the event was used. The Git history shows every change with its date: 225 commits from the first one on 26 October (22:51 Kampala time, about four hours after kickoff) to submission.

| Dates | What was built |
|---|---|
| 26 Oct | First working version: Senior 1 maths workbook, curriculum catalogue format, PDF export |
| 27 Oct | NCDC-style sections (guided practice, short and extended items); Senior 2, 3 and 4 maths catalogue and practice; **Muse writes extended items while the studio calculates the answers**; Muse past-paper reading, wording review and local context; English catalogue (354 outcomes) and first English practice; Zambia early-childhood packs with Muse-written stories |
| 28 Oct | Easier and harder item versions, lesson plans, common-mistake notes, term plans, end-of-term tests, English speaking cards; full interface redesign; Modal and Docker hosting |
| 29 Oct | **Muse Image draws pictures and SAM 3.1 counts them**: Zambia counting rows, Uganda story and speaking-card pictures |
| 30–31 Oct | Sample lesson, teacher feedback page, school print headings, English listen-and-repeat playback, Muse-first Zambia sheets, privacy note, loading skeletons |
| 1–3 Nov | Public repository, README, licence and video script |

**What is not ours** and is used under its own licence: the open-source libraries listed in `package.json` (React, Fastify, Zod, React PDF, KaTeX, MathJax and others), the OpenMoji drawings (CC BY-SA 4.0), the fonts (OFL 1.1) and the short curriculum wording quoted from NCDC and CDC Zambia (see [Curriculum references](#curriculum-references) and [docs/THIRD-PARTY.md](docs/THIRD-PARTY.md)). The official curriculum documents and third-party papers used as local reference while building are not in this repository or its history.

## Where to read more

- [docs/hackathon.md](docs/hackathon.md) — the submission write-up.
- [docs/decisions.md](docs/decisions.md) — every product and teaching decision, with reasons.
- [docs/architecture.md](docs/architecture.md) — boundaries, API routes and limitations.
- [docs/demo/](docs/demo/) — video script and screenshots.
- [AGENTS.md](AGENTS.md) — rules for coding agents working on this repository.

## Licence and credits

SomaPath's code is released under the [MIT licence](LICENSE). The OpenMoji drawings remain under CC BY-SA 4.0 ("All emojis designed by OpenMoji – the open-source emoji and icon project"), the fonts under the SIL Open Font License, and the quoted curriculum wording remains the copyright of NCDC and CDC Zambia. See [docs/THIRD-PARTY.md](docs/THIRD-PARTY.md).
