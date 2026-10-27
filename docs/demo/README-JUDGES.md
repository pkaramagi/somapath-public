# SomaPath — AI Workbook Studio

> **Meta Global AI Developer Hackathon 2026**  
> **Track:** Indie Developer — *Build for Your World*  
> **Repository:** `d:\projects\somapath`  
> **Live Demo Video Script:** [`docs/demo/VIDEO-SCRIPT.md`](VIDEO-SCRIPT.md)  
> **Demo Screenshots:** [`docs/demo/screenshots/`](screenshots/)  

---

## 1. What SomaPath Is and Who It Is For

**SomaPath** is a teacher-facing studio that turns verified national curriculum outcomes into editable, printable A4 workbooks and separate answer keys for Ugandan lower-secondary schools.

### The Problem in Uganda
Uganda is implementing a competency-based lower-secondary curriculum developed by the National Curriculum Development Centre (NCDC). Teachers face immense day-to-day hurdles:
- **Large classes:** Typically 50 to 80 learners per classroom.
- **Outdated learning materials:** Most existing textbooks and commercial question booklets still follow the old, rote-memorisation syllabus.
- **Language barriers:** Learners are taught in English while speaking regional languages (Luganda, Runyankore-Rukiga, Luo, etc.) at home. Complex idioms and dense textbook prose trip learners up before they can attempt the maths.
- **No answer keys or working:** Teachers spend hours hand-writing worked solutions on chalkboards because question banks omit intermediate arithmetic.

### What SomaPath Delivers
A teacher selects a class (**Senior 1** or **Senior 2**), a topic, and a verified syllabus outcome, or uploads a photo of an exam page. SomaPath prepares an authentic, editable four-part workbook following NCDC sample papers:
1. **Guided Practice:** Relatable teaching stories that introduce the mathematical concept one step at a time in simple English.
2. **Short-Response Items:** Exam-style questions without hints, requiring independent method selection.
3. **Extended Items:** Realistic Ugandan situations with linked sub-questions (a), (b), (c) and a closing *"Advise …"* decision.
4. **Situation of Integration:** A comprehensive real-world scenario with support, resources, task, and a criterion-referenced assessment rubric (C1–C4).

The teacher reviews the draft, optionally customises the local setting or requests a wording review, and exports **two separate A4 PDFs**:
- A **Student Workbook** with learning guides, diagrams, and writing space — **strictly zero answers**.
- An **Answer Key** with complete step-by-step working, intermediate arithmetic, and proposed scoring guides.

### Verified Curriculum Scope
Every single outcome in SomaPath is transcribed verbatim from official NCDC syllabus documentation and checked against original syllabus publications:
- **Senior 1 Mathematics:** 31 verified outcomes across all 14 syllabus topics.
- **Senior 2 Mathematics:** All 57 verified outcomes across all 13 syllabus topics (100% S2 coverage).

---

## 2. Quickstart: Run in Demo Mode in Under 5 Minutes

SomaPath includes a **fully offline, zero-cost Demo Mode** (`MODEL_PROVIDER=mock`). It uses pre-computed, verified Ugandan stories and tasks with deterministic calculation and PDF generation. **No Meta API key, credit card, or network calls are required.**

### Prerequisites
- **Node.js:** 22.15.0 or newer
- **OS:** Windows, macOS, or Linux

### Step-by-Step Launch

1. **Clone the repository and install dependencies:**
   ```bash
   git clone <repo-url> somapath
   cd somapath
   npm install
   ```

2. **Configure environment for Demo Mode:**
   Copy `backend/.env.example` to `backend/.env` (the defaults run in mock mode):
   ```bash
   # On Windows PowerShell:
   Copy-Item backend/.env.example backend/.env
   # On Linux / macOS:
   cp backend/.env.example backend/.env
   ```
   Verify that `backend/.env` contains:
   ```ini
   MODEL_PROVIDER=mock
   MODEL_API_KEY=
   ```

3. **Start the studio:**
   ```bash
   npm run dev
   ```
   - Frontend starts at: **`http://127.0.0.1:5173`**
   - Backend API starts at: **`http://127.0.0.1:3001`**

4. **Try the Demo Journey in the Browser:**
   - Open **`http://127.0.0.1:5173`**.
   - Notice the yellow top banner clearly identifying **"Demo mode: drafts use prepared stories with checked maths. No AI service is used."**
   - Click **Senior 2**, choose **Mappings and relations**, select **Find the domain and range**, and click **Generate draft**.
   - On the **Review and edit** step, toggle **"Show answers and scoring"** to view complete working and proposed scores.
   - Navigate to **Export**, review the checklist, preview either PDF, and download both the **Student workbook** and **Answer key**.

### Run Test Suite & Static Verification
Run all workspace typechecks, linter checks, test suites, and frontend production build:
```bash
npm run check
```
*(408 automated tests in Vitest verify configuration, schemas, mathematical solvers, authoring rules, and PDF rendering).*

---

## 3. How SomaPath Uses Muse (The Meta Model API)

### Core Architectural Principle: *Muse Writes, Code Checks*
Generative AI models are gifted storytellers but unreliable calculators. In a classroom, an AI model that invents an incorrect arithmetic result or prints a flawed answer key destroys teacher trust.

SomaPath enforces a strict boundary: **The model invents context, prose, and scenarios. Pure, deterministic code calculates every answer, checks every quantity, and renders every diagram.**

```
+-------------------------------------------------------------+
|                     TEACHER INTERFACE                       |
|   Select Outcome / Upload Past Paper / Add Local Context   |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|              MUSE (Meta Model API: Muse Spark)              |
|  - Structured Item Authoring (schema-constrained JSON)      |
|  - Vision Mapping (past paper photo -> syllabus enum)       |
|  - Story Rewording (simple English, local setting)          |
|  - Cultural & Clarity Reviewer                              |
+-------------------------------------------------------------+
                              |
                     Untrusted AI Output
                              |
                              v
+-------------------------------------------------------------+
|              DETERMINISTIC VALIDATION ENGINE                |
|  1. Zod runtime schema validation                           |
|  2. Mathematical calculation engine (calculates answers)    |
|  3. Story integrity check (every number in working exists)  |
|  4. Decision threshold check (refuses borderline <= 10%)    |
|  5. Anti-bias checks (no method hints, neutral job titles)  |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|                    A4 PDF EXPORT ENGINE                     |
|  - Vector SVG diagrams rendered from verified task data     |
|  - Page 1: "Learn the idea" conceptual guide                |
|  - Separate Student Workbook (zero answers) & Answer Key    |
+-------------------------------------------------------------+
```

### The 4 Concrete Muse Capabilities

#### 0. Extended Item Authoring (Muse Spark, Structured Output)
- **What Muse does:** For extended assessment tasks, Muse generates an authentic Ugandan situation in UNEB style: fictional characters with authentic names across Uganda (Aber in Hoima, Ssekandi in Butaleja, Mukasa in Mukono), realistic economic and community numbers, one to three linked calculation parts, and a closing *"Advise …"* decision.
- **How it is constrained:** Muse outputs parts as typed data in the outcome's own skill schema (e.g. cash price, deposit percentage, instalment counts). **Muse never writes the answer.**
- **How code checks it:** SomaPath calculates every answer and worked solution, verifies that every quantity used in the solution appears in the story text, computes the advice threshold, and rejects any decision within 10% of the boundary to prevent ambiguity. It rejects method hints, gendered job titles, and unrealistic directions. Accepted items receive a *"Written by Muse"* badge; rejected items seamlessly fall back to verified prepared items.

#### 1. Start from a Past Paper (Muse Spark Vision + Structured Output)
- **What Muse does:** A teacher snaps a photo or uploads a PDF of a paper-based exam. Muse reads the questions, summarises each problem, and identifies which national syllabus outcome it tests.
- **How it is constrained:** The JSON schema constrains the target outcome ID to an enum of our verified curriculum catalogue. **Muse cannot hallucinate an outcome that does not exist in the official syllabus.**
- **Result:** The teacher clicks *"Practise this outcome"*, and the studio loads fresh, checked practice for that specific competency.

#### 2. Local Context Rewording (Muse Spark Rewording)
- **What Muse does:** A teacher enters a one-sentence local setting, such as:  
  `near Lake Bunyonyi; most families grow Irish potatoes and catch crayfish`  
  Muse rewords the teaching stories and situation passages to reflect this community reality in simple English.
- **How code checks it:** SomaPath runs deterministic diff checks on every passage. All numbers, units, names, and question objectives must be strictly preserved. If an AI reword alters a quantity or drops a question, the passage reverts to its prepared version with a *"Prepared wording"* label.

#### 3. Wording Reviewer (Muse Spark Reviewer Mode)
- **What Muse does:** Muse audits the workbook draft for idioms that confuse second-language learners, excessively long sentences, ambiguous questions, or culturally mismatched settings.
- **How code checks it:** Suggestions are only shown to the teacher if the exact quoted phrase exists verbatim in the passage and the suggestion preserves all numbers. The teacher reviews and applies suggestions individually; all applied edits are re-run through the validation pipeline.

### Why Generative Images are Not Used for Maths Diagrams
Mathematical diagrams (arrow diagrams for relations, number lines for integers, Cartesian grids, Venn diagrams, geometric solids) require exact pixel-level and coordinate-level precision. Generative image models cannot guarantee exact coordinate geometry or fixed seeds. In SomaPath, **all mathematical diagrams are drawn deterministically as vector SVG graphics directly from checked data**, both in the browser and in the `@react-pdf/renderer` PDF engine.

---

## 4. Architecture, Privacy, and Safety Floor

| Layer | Technologies & Design Decisions |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, KaTeX for interactive math typesetting. Responsive CSS tested from 1440px desktop down to 360px mobile. No Tailwind ad-hoc utility clutter. |
| **Backend** | Fastify, TypeScript, `@fastify/helmet`, `@fastify/rate-limit`, `@fastify/cors`. Runs locally or on standard Node servers. |
| **Validation** | Zod runtime schemas across both frontend and backend (`@somapath/shared`). Deterministic mathematical solvers. |
| **PDF Generation** | `@react-pdf/renderer` with MathJax SVG diagram synthesis. Produces clean, vector-sharp A4 printouts. |
| **Model API** | Meta Model API (`muse-spark-1.3`), `response_format: json_schema`, minimal reasoning effort for latency efficiency. |

### Safety and Privacy Guarantees
- **Teacher-Only:** Built exclusively for adult educators (18+); no children or students interact with the AI service.
- **Zero Child Data Collection:** SomaPath collects no student names, accounts, student work, or tracking telemetry. Drafts persist solely in the educator's browser `localStorage`.
- **Server-Side Secrets:** API keys are never exposed to the client or committed to source control.
- **No Training On Teacher Prompts:** Contributor/training model endpoints are blocked by default.
- **Human Review Before Print:** Teachers must check a confirmation box acknowledging their review of wording and appropriateness before downloading print-ready PDFs.

---

## 5. Tour of Demo Screenshots

All screenshots are stored in [`docs/demo/screenshots/`](screenshots/):

| Screenshot | Desktop View (1280px) | Mobile View (360px) | Key Details |
|---|---|---|---|
| **1. Choose Step** | [`01-choose-desktop.png`](screenshots/01-choose-desktop.png) | [`01-choose-360px.png`](screenshots/01-choose-360px.png) | Senior 2 selected, Mappings & Relations, Domain & Range outcome, syllabus citations, Past Paper upload option. |
| **2. Extended Item** | [`02-draft-extended-desktop.png`](screenshots/02-draft-extended-desktop.png) | [`02-draft-extended-360px.png`](screenshots/02-draft-extended-360px.png) | Authentic Ugandan story in Butaleja/Hoima, linked parts (a)-(c), and part (d) *"Advise Ssekandi whether the buyer will take the maize..."*. |
| **3. Answers & Scoring** | [`03-answers-scoring-desktop.png`](screenshots/03-answers-scoring-desktop.png) | [`03-answers-scoring-360px.png`](screenshots/03-answers-scoring-360px.png) | "Show answers and scoring" toggled on: full intermediate working, calculated answer sets, proposed scoring table (scores, evidence, notes). |
| **4. Export Step** | [`04-export-step-desktop.png`](screenshots/04-export-step-desktop.png) | [`04-export-step-360px.png`](screenshots/04-export-step-360px.png) | Verification checklist (maths passed, teacher notes read, teacher reviewed), separate download cards for student workbook and answer key. |
| **5. Student PDF** | [`05-pdf-student-workbook.png`](screenshots/05-pdf-student-workbook.png) | — | Page 1 of the printable A4 Student Workbook: "Learn the idea", Key words, What you already know, The idea, Steps, Worked example (**zero answers**). |
| **6. Answer Key PDF** | [`06-pdf-answer-key.png`](screenshots/06-pdf-answer-key.png) | — | Printable A4 Answer Key: Complete worked solutions, intermediate steps, and criterion-referenced proposed scoring tables. |

---

## 6. Official Curriculum Disclaimer

SomaPath is an independent educational tool created for the Meta Global AI Developer Hackathon 2026. Learning outcomes, competencies, and topic allocations are grounded in the Uganda National Curriculum Development Centre (NCDC) Lower Secondary Mathematics Syllabus (copyright 2019). 

SomaPath makes **no claim of official endorsement, certification, or adoption by the NCDC or the Uganda Ministry of Education and Sports**. Proposed scores, mark distributions, and integration rubrics are suggestions for teacher guidance and review, not official UNEB examination scoring schemes.
