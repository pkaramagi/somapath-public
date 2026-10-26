# AI Workbook Studio --- Hackathon Project Blueprint (TypeScript Edition)

**Event:** Meta Global AI Developer Hackathon 2026\
**Build window:** October 26--November 4, 2026\
**Project:** AI Workbook Studio: Uganda + Zambia Curriculum Navigator and Workbook Studio\
**Status:** Active build plan --- TypeScript-first architecture\
**Primary goal:** Prepare the product specification, architecture,
prompts, API integration plan, data model, validation rules,
implementation sequence, and submission checklist before the build
window, so implementation can proceed without avoidable planning pauses.

------------------------------------------------------------------------

## Architecture decision

**Use TypeScript end to end for the hackathon MVP.** The frontend is
React + TypeScript + Vite. The backend is Node.js + TypeScript, with
Fastify (or Express if the project already uses it), Zod for runtime
validation, and `pdf-lib` or `@react-pdf/renderer` for PDFs. Do not
build a separate Python/FastAPI service for the MVP.

Keep the model API key on the server in environment variables. The
browser must call our backend, never Meta directly with a secret key.
Keep the curriculum catalogue in a JSON file and avoid adding a database
until the complete workflow works.

## 1. Executive summary

AI Workbook Studio is a curriculum navigation and learning-materials platform that helps teachers, parents, and children understand official curriculum objectives and turn them into practical learning activities. The hackathon MVP will demonstrate the same configurable engine with verified, carefully scoped objectives from both Uganda and Zambia. Uganda will cover Early Childhood Education and Primary Education; to keep the build feasible, the first generated-content demonstration will focus on selected foundational learning objectives, especially early numeracy and literacy, rather than attempting every subject.

Users first choose a country and curriculum version, then a level/grade, subject, topic, and verified objective. The platform explains the objective in audience-specific language (teacher, parent, or learner), points to relevant source material where available, and uses Meta Model API to generate structured activities. Application code validates the response, supports editing, and exports a print-ready PDF with an answer key.

The product is not a generic homework-answering chatbot. Its core
workflow is:

**Country + curriculum version → verified objective → plain-language guidance → AI-generated activities → deterministic validation → human review/editing → print-ready workbook.**

### Initial target learners

-   Uganda: Early Childhood Education (use the applicable official ECD/ECCE framework, initially ages 3–6 where supported by the source) plus Primary Education. For the hackathon, curate a small sample of ECD learning outcomes and selected early-primary objectives; begin with foundational numeracy and include literacy where verified sources are available.
-   Zambia: a small verified set of early-primary objectives, initially mathematics, to demonstrate that the same product can adapt to a different national curriculum.
-   Do not imply that Uganda and Zambia have identical stages, grade labels, learning outcomes, or curriculum versions.
-   The demo should use comparable topic areas where source documents support it, without assuming the two curricula are identical.
-   Later expansion to more grades, subjects, and curriculum versions after the core workflow is reliable.

### Main users

-   Early-childhood educators and primary teachers.
-   Parents and caregivers.
-   Local educational-content creators and publishers.

### Value proposition

**Help families and educators understand what a curriculum expects—and turn it into practical learning, wherever they are.**

Do not claim that workbooks are officially approved by Uganda's National
Curriculum Development Centre (NCDC). Say "informed by" or "mapped to
supplied curriculum objectives" only when a specific objective has been
verified.

------------------------------------------------------------------------

## 2. Hackathon strategy

The event description says projects are evaluated on project
clarity/feasibility and technical skill, with equal weighting. The indie
track emphasizes creativity, technical ambition, and whether the project
works; the startup track emphasizes technical execution and production
readiness.

### Recommended approach

-   Target **Build for Your World**: the concrete problem is that curriculum documents, textbooks, and learning expectations can be difficult for parents, teachers, and children to navigate. Demonstrate this with Uganda and Zambia, showing the same engine adapting to two separately verified curricula.
-   Avoid presenting this as a generic AI education chatbot or a basic
    worksheet generator. The participant guide explicitly lists simple
    "AI for Education" chatbots among sample anti-projects. Our
    differentiation must be visible: verified objective selection,
    structured generation, deterministic answer checks, human editing,
    and separate printable workbook/answer-key exports.
-   Build a small, complete, working product rather than a broad
    unfinished platform.
-   Make Meta model usage central and visible in the demo.
-   Use deterministic code for arithmetic validation and PDF layout
    rather than trusting the model for everything.
-   Show an end-to-end user journey, not just a prompt and raw model
    response.
-   Keep a backup demo video and sample PDF in case the live API or
    network fails.
-   The repository must be public. Keep Git history and README notes
    clear about which features and code were created during the event.
-   Prepare a **three-minute demo video** showing the specific new
    functionality built during the hackathon.
-   Submit through the official event platform by **November 4, 2026, at
    9:00 PM Eastern Time**. This is approximately **November 5 at 4:00
    AM in Zambia**; target submission earlier on November 4 in Zambia
    time to leave a safety margin.

### One-minute demo narrative

1. Choose Uganda or Zambia and see that curriculum and source references change.
2. Select a verified objective and open its plain-language explanation.
3. Switch the audience view: teacher, parent, or child.
4. Generate structured activities through Meta Model API.
5. Show deterministic validation, edit one activity, and export an A4 workbook plus answer key.
6. Explain that country-specific curriculum data is configurable; do not imply the two curricula are interchangeable.

------------------------------------------------------------------------

## 3. Product scope

### Must-have MVP

1. Choose country (Uganda or Zambia) and a curriculum/source version.
2. Select a verified level/grade, subject, topic, and objective from country-specific local data.
3. Read an objective explanation written for teachers, parents, or learners.
4. Show source metadata and related available resources; clearly mark resource gaps.
5. Configure activity count and difficulty.
6. Generate structured content through Meta Model API.
7. Validate the response schema and run deterministic checks, especially for numeric answers and answer-key consistency.
8. Review and edit activities in the frontend.
9. Export A4 PDF pages and a separate answer key.
10. Show useful errors when generation, validation, or PDF export fails.
11. Include a README with setup instructions, architecture, sample output, country-specific source notes, and known limitations.

### Should-have if time allows

-   Black-and-white and low-ink print styles.
-   Optional illustrations or image generation, if the selected Meta
    model endpoint and access support it.
-   Regenerate one activity without regenerating the entire workbook.
-   Locally familiar examples such as fruit, household objects, school
    items, and market settings, used appropriately.
-   Save the current workbook in browser state or backend storage during
    a session.

### Explicitly out of scope for the hackathon MVP

-   User accounts, payments, subscriptions, and marketplaces.
-   Full curriculum coverage across all grades in either country.
-   Automatic claims of curriculum compliance or official approval without verified source mapping.
-   A claim that Uganda and Zambia share the same curriculum or grade expectations.
-   Training a model from scratch or fine-tuning a model.
-   Complex publisher management.
-   Dependence on image generation for the core workflow.
-   Unverified OCR of arbitrary curriculum documents.
-   Student profiling or collection of children's personal information.

------------------------------------------------------------------------

## 4. Learning content and curriculum grounding

### Source-of-truth policy

Use official curriculum materials separately for each country. Maintain small, curated country-specific catalogues in the repository for the MVP rather than asking the model to recall a curriculum from memory. Verify Uganda objectives against applicable National Curriculum Development Centre (NCDC) documents and Zambia objectives against the applicable Curriculum Development Centre (CDC) / Ministry of Education documents. Record the curriculum title/version and effective status; distinguish currently used curriculum material from proposed or future revisions. Do not mix objectives across countries.

### Uganda scope and official source starting points

For Uganda, the product should support both **Early Childhood Education** and **Primary Education**. NCDC describes Early Childhood Care and Education as supporting holistic development through play-based learning, and its published structure distinguishes birth–3, pre-primary ages 3–6, and transition into primary ages 6–8. For a practical MVP, use the official Learning Framework for ECD (3–6 years) as an initial source and treat other age bands as separate scope that requires its own verified source.

For primary, use the relevant official NCDC curriculum materials and preserve the distinction between Primary 1–3 thematic learning areas, Primary 4 transition, and Primary 5–7 subject-based curriculum as described in NCDC materials. Do not flatten these into one generic “primary” structure. The platform's data model should allow the country-specific stages and labels to differ.

Official Uganda starting points to review and cite in `docs/curriculum-sources.md`:

- NCDC Directorate overview: https://ncdc.go.ug/directorates/
- NCDC ECD Learning Framework page: https://ncdc.go.ug/books/learning-framework/
- NCDC Primary One curriculum page: https://ncdc.go.ug/books/primary-one/
- NCDC Primary Two curriculum page: https://ncdc.go.ug/books/curriculum-p-2/
- NCDC Primary Three thematic curriculum page: https://ncdc.go.ug/books/p-3-thematic/
- NCDC FAQ on primary learning areas and ECCE: https://ncdc.go.ug/faq/
- Ministry of Education and Sports policy page, including the ECCE Policy 2025: https://www.education.go.ug/policies-and-regulations-2/

NCDC reported on 16 October 2026 that it had discussed a revised lower-primary curriculum with the World Bank. Therefore, mark the status and date of each source in the catalogue; do not present a proposed or under-review curriculum as already implemented. Verify the exact curriculum document and applicable implementation status before labelling an objective “current.”

Before adding any objective, record: - `objective_id` - `country` -
`curriculum_level` - `grade_or_age_band` - `subject` - `topic` -
`objective_text` - `source_title` - `source_url` -
`source_page_or_section` - `verification_status` - `notes`

Use only objectives that have been checked against the original
document. If the objective or page reference cannot be verified, mark it
as `unverified` and do not present it as an official curriculum
objective.

### Suggested initial topic coverage

ECD: - Matching and sorting. - Comparing more/fewer/same. - Counting
real objects. - Recognizing small quantities and numerals where
age-appropriate. - Shapes and spatial language. - Repeating patterns. -
Informal comparison of length, size, weight, and capacity through play.

Primary 1--3, based on verified objectives: - Number recognition and
place value. - Counting and ordering. - Addition and subtraction. -
Patterns. - Shapes and space. - Measurement. - Simple word problems. -
Fractions or multiplication only where the verified grade objective
supports them.

### Curriculum navigation and audience views

The product solves a navigation problem, not just a worksheet-generation problem. Users should be able to understand what a verified objective means and what practical action follows from it.

For every selected objective, provide three views using the same verified source record:

- **Teacher view:** learning intention, suggested lesson/activity sequence, materials, observation/check-for-understanding ideas, and printable practice.
- **Parent/caregiver view:** plain-language explanation, simple at-home activity using common materials, prompts to ask the child, and signs of understanding. Avoid assuming the parent has a textbook or specialist training.
- **Learner view:** short, age-appropriate explanation, worked example, practice task, and supportive feedback. Do not expose children to open-ended unmoderated chat as the primary interface.

Show the official source, country, curriculum version, grade/level, and verification status beside the objective. Where official textbooks or guides are available, link to them or cite their title/page; do not fabricate book availability or page references. If a resource is missing, say so and offer a clearly labelled supplementary activity.

### Two-country adaptation demonstration

The MVP must prove that country support is a data/configuration feature, not hard-coded branding. Use a shared application schema with separate source records for Uganda and Zambia. The country selector must change the available curriculum versions, grade/level labels, objectives, source citations, and relevant terminology. Keep common rendering and validation code shared, while retaining curriculum-specific objective text and constraints.

Suggested data files:

- `backend/src/data/curricula.json` — country, curriculum identifier, title, version, effective status, issuing body, source URL, and notes.
- `backend/src/data/curriculum-objectives-uganda.json` — only verified Uganda objectives.
- `backend/src/data/curriculum-objectives-zambia.json` — only verified Zambia objectives.
- `docs/curriculum-sources.md` — source register, verification date, and known gaps for both countries.

For the demo, choose a comparable foundational theme (for example counting or early number concepts) only if verified objectives exist in both selected source sets. Uganda should additionally demonstrate an Early Childhood objective and a Primary Education objective, making clear that ECD is not simply another primary grade. Show the different objective/source metadata side by side, then generate materials from each objective. This is the proof of adaptability. Do not invent objectives to make the comparison look complete.

### Age-appropriateness rules

-   ECD instructions should be short and concrete; use pointing,
    circling, matching, colouring, drawing, and handling objects.
-   Do not assume independent reading ability for younger children.
-   Avoid dense text and tiny images.
-   Provide ample space for writing or drawing.
-   Use a gradual progression from recognition to practice and
    application.
-   Do not force every activity type into every topic.
-   Use culturally familiar examples without stereotyping.
-   Provide teacher/parent guidance where useful.
-   Use black-and-white-friendly visuals by default.

------------------------------------------------------------------------

## 5. Core user journey

1.  User opens the workbook studio.
2.  User chooses education stage and grade/age band.
3.  User chooses a topic.
4.  App displays learning objectives from the curated curriculum
    catalogue.
5.  User chooses an objective and workbook settings.
6.  Frontend submits the request to the Node.js/TypeScript API.
7.  API retrieves the objective record and builds the prompt.
8.  API calls the configured Meta Model API.
9.  API parses and validates the structured response with Zod.
10. API runs deterministic checks on questions and answers where
    possible.
11. If validation fails, API returns clear issues or performs one
    bounded repair attempt.
12. Frontend displays editable activities and validation status.
13. User edits or regenerates an individual activity.
14. User previews the pages.
15. API generates a print-ready PDF and answer key.
16. User downloads the files.

Do not require a login for the MVP unless the hackathon infrastructure
requires it.

------------------------------------------------------------------------

## 6. Proposed architecture --- TypeScript-first

### Frontend

-   React
-   TypeScript
-   Vite
-   React Router only if multiple pages are needed
-   Use the UI library most familiar to the team; avoid spending
    hackathon time on design-system setup.
-   Fetch or Axios for API calls.

Main screens/components: - `HomePage` - `WorkbookSetupPage` -
`CurriculumObjectivePicker` - `WorkbookSettingsForm` -
`GenerationProgress` - `WorkbookEditor` - `ActivityCard` -
`ValidationSummary` - `WorkbookPreview` - `ExportPanel` -
`ApiErrorNotice`

### Backend

-   Node.js (current LTS)
-   TypeScript
-   Fastify for a lightweight API server (Express is acceptable if
    already scaffolded)
-   Zod for request/response validation and runtime schemas
-   Native `fetch` or the currently documented Meta-compatible SDK,
    depending on official API docs
-   `pdf-lib` for PDF generation, or `@react-pdf/renderer` if
    component-based PDF layouts prove faster
-   Vitest for unit and integration tests

Suggested backend modules: - `backend/src/server.ts` -
`backend/src/routes/workbooks.ts` - `backend/src/routes/curriculum.ts` -
`backend/src/schemas/curriculum.ts` -
`backend/src/schemas/workbook.ts` -
`backend/src/services/meta-model.ts` -
`backend/src/services/prompt-builder.ts` -
`backend/src/services/response-parser.ts` -
`backend/src/services/validator.ts` -
`backend/src/services/pdf-generator.ts` -
`backend/src/repositories/curriculum-repository.ts` -
`backend/src/data/curricula.json` plus country-specific objective JSON files

### Storage

For the first MVP: - Curated curriculum objectives: JSON file in the
repository. - Generated workbook: in-memory request/session object or
temporary server-side file. - Do not add a database until persistence is
demonstrably needed.

Later: - PostgreSQL for saved workbooks and curriculum records. - Object
storage for PDFs and illustrations.

### Suggested repository layout

``` text
ai-workbook-studio/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── features/workbooks/
│   │   ├── pages/
│   │   ├── lib/api.ts
│   │   └── types/
│   └── package.json
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── data/
│   │   ├── repositories/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── server.ts
│   ├── tests/
│   └── package.json
├── docs/
│   ├── architecture.md
│   ├── prompt-design.md
│   └── curriculum-sources.md
├── .env.example
├── .gitignore
└── README.md
```

------------------------------------------------------------------------

## 7. Meta Model API integration

### Verified starting configuration

Use current Meta Model API documentation as the source of truth:

-   Quickstart: <https://dev.meta.ai/docs/quickstart>
-   API overview: <https://dev.meta.ai/docs/overview>
-   Chat Completions:
    <https://dev.meta.ai/docs/protocols/chat-completions>
-   Structured output: <https://dev.meta.ai/docs/structured-output>
-   Models: <https://dev.meta.ai/docs/models>
-   Pricing and rate limits:
    <https://dev.meta.ai/docs/pricing-rate-limits>

The current quickstart documents:

-   Base URL: `https://api.meta.ai/v1`
-   Initial model choice: `muse-spark-1.3`
-   API key environment variable: `MODEL_API_KEY`
-   OpenAI-compatible API options, including Chat Completions and
    Responses.
-   Structured output through JSON Schema where supported by the
    selected endpoint/model.

Use `muse-spark-1.3` as the initial model for text-based worksheet
generation, but keep the model ID configurable. Re-check the live
official documentation and account access before the first real API
call; do not assume every model, feature, quota, or credit is enabled on
every account.

### Configuration

Use these server-side environment variables:

``` dotenv
MODEL_API_KEY=
META_MODEL_BASE_URL=https://api.meta.ai/v1
META_MODEL_ID=muse-spark-1.3
MODEL_PROVIDER=mock
```

-   `MODEL_API_KEY` is the secret shown in the Meta Model API dashboard.
-   `META_MODEL_BASE_URL` defaults to the documented base URL.
-   `META_MODEL_ID` defaults to the documented starting model, but
    remains configurable.
-   `MODEL_PROVIDER=mock` enables local development and demo without API
    calls. Add a documented live mode, such as `MODEL_PROVIDER=meta`,
    once the adapter is implemented.

Do not put the secret in a `VITE_*` variable, browser code, browser
storage, Git, screenshots, or error messages. Keep `.env` ignored by Git
and commit only `.env.example` with blank values/placeholders. The
frontend calls our Fastify backend; it must never call Meta directly
with the secret key.

### API protocol and implementation

For the initial text-only generation MVP, use Meta's documented Chat
Completions interface unless a verified implementation reason favors the
Responses API. Follow the exact request and response shape in the
current docs. Do not invent SDK methods, endpoint paths, request fields,
or model IDs.

Implement a provider adapter in a dedicated module, for example
`src/lib/meta-model-client.ts`, behind a provider-neutral application
interface:

``` typescript
export interface MetaModelClient {
  generateWorkbookContent(input: {
    systemPrompt: string;
    userPrompt: string;
    responseSchema: Record<string, unknown>;
  }): Promise<unknown>;
}
```

This is an application-level interface sketch, not a claim that a
specific SDK exposes this exact method. Keep prompt construction, route
logic, provider request/response handling, and domain validation in
separate modules.

### Structured output

Prefer Meta's JSON Schema-constrained structured output when supported
by the selected endpoint and model. The Chat Completions protocol
documents `response_format` with `type: "json_schema"` and a JSON
schema. Use `required` fields and `additionalProperties: false` where
appropriate. If using the Responses API instead, follow its documented
structured-output parameter shape; do not reuse Chat Completions
parameters blindly.

Structured output guarantees the response shape only to the extent
documented by the API; it does **not** prove mathematical correctness,
curriculum accuracy, age appropriateness, or educational quality. After
parsing, validate with Zod and run deterministic domain checks.

### Workbook generation contract

Send only the minimum data needed:

-   Selected verified curriculum objective ID and exact wording.
-   Grade/age band and topic from our local verified curriculum
    catalogue.
-   Activity count, difficulty, and worksheet preferences validated by
    the backend.
-   The required JSON schema and content constraints.

Do not send children's names, personal data, account credentials, or
other unnecessary identifiers. Prompt the model to create
age-appropriate activities for the supplied objective only, avoid
inventing curriculum standards, include clear instructions and expected
answers, and return a draft for validation and human review---not a
claim of official curriculum approval.

### API behavior and reliability requirements

-   Validate the inbound request with Zod before calling Meta.
-   Set sensible request timeouts and request/prompt size limits.
-   Catch authentication, rate-limit, network, timeout, server, and
    model-response errors separately.
-   Do not retry indefinitely. Retry only transient failures with a
    small bounded retry count.
-   Validate the provider response and generated workbook schema with
    Zod.
-   Recalculate arithmetic answers in application code; never rely on
    the model as the final answer checker.
-   Keep a mock Meta client so tests and the main demo do not require
    live API access or credits.
-   Log request IDs, durations, model ID, and error categories where
    useful, but never log API keys or Authorization headers.
-   Do not assume a specific API credit balance or rate limit. Check the
    account's current Billing page and official documentation.
-   Never silently switch providers or models. Any fallback must be
    explicit and visible.

------------------------------------------------------------------------

## 7A. Hackathon credits and account access

The participant guide provided for this event states that accepted
participants are eligible to claim **\$150 in Meta Model API credits**,
but at the time of that guide the claim link was marked "coming soon."
Each participant must claim individually by **November 4, 2026, at 9:00
PM Eastern Time**. Do not assume credits are applied until the account's
Billing page confirms them.

-   Check the participant guide and the hackathon Discord
    `#announcements` channel for the official claim link.
-   After claiming, check the Meta Model API Billing page to confirm
    credits are active.
-   The guide says a payment card must be attached to use credits.
    Review billing terms and set a spend-limit notification before live
    testing.
-   Credits may be subject to account conditions. Do not make unverified
    claims about eligibility or available balance.
-   Keep `MODEL_PROVIDER=mock` as the default until live access is
    confirmed.

The guide also lists separate request forms for Baseten and Modal
credits and warns that partner credits are not guaranteed. They are
optional; do not make the core application depend on them.

------------------------------------------------------------------------

## 8. Prompt architecture

Use composable prompt sections rather than one huge prompt hard-coded
into a route.

### A. Stable system prompt

``` text
You are an educational content designer supporting Early Childhood Education and Primary Education in Uganda and Zambia. Work only from the country-specific curriculum record supplied by the application.

Generate accurate, age-appropriate curriculum explanations and learning activities based on the objective, country, education stage, audience view, and learner information supplied by the application. The requested output may be teacher guidance, parent guidance, child-friendly explanation, classroom activity, practice task, or printable workbook content.

Use only the supplied curriculum objective as the official
curriculum reference. Do not invent official curriculum wording,
citations, standards, or approval claims.

Follow the requested output schema exactly. If required information
is missing, identify the missing information rather than inventing it.

Instructions for young learners must be short and concrete. ECD
activities should not assume that children can independently read.
Use familiar, respectful, locally relevant contexts when appropriate.

Provide correct expected answers for closed-ended questions.
For open-ended activities, describe acceptable responses or a
simple assessment guide.

Do not include unsafe activities, stereotypes, or unnecessary
personal-data requests. Do not include decorative prose that makes
the worksheet harder to print or use.
```

### B. Curriculum context

Inject verified fields from the selected curriculum record: - country -
curriculum level - grade or age band - subject - topic - learning
objective - source title and page/section reference

Do not ask the model to invent these fields.

### C. User configuration

Include: - activity count - difficulty - language - preferred activity
types - local-context preference - page/printing constraints - whether
teacher/parent guidance is required

### D. Output schema

Use a Zod schema as the source of truth and derive JSON Schema from it
when practical. A suggested logical shape:

``` json
{
  "workbook_title": "string",
  "country": "Uganda",
  "curriculum_level": "string",
  "grade_or_age_band": "string",
  "topic": "string",
  "learning_objective": "string",
  "teacher_guidance": "string",
  "activities": [
    {
      "activity_id": "string",
      "title": "string",
      "activity_type": "counting",
      "instructions": "string",
      "questions": [
        {
          "question_id": "string",
          "prompt": "string",
          "items": [],
          "expected_answer": "string",
          "explanation": "string"
        }
      ],
      "illustration_brief": "string",
      "layout_hint": "string"
    }
  ],
  "answer_key": [
    {
      "question_id": "string",
      "answer": "string",
      "explanation": "string"
    }
  ]
}
```

Treat this as a draft schema. Refine fields based on activity types and
the PDF renderer. Avoid duplicating answer data unnecessarily; use one
source of truth for both activity content and answer-key output.

### E. Example generation request

``` text
Country: Uganda
Education stage: Early Childhood Development
Age band: 4–5 years
Subject: Mathematics
Topic: Counting objects
Verified learning objective: [insert exact verified objective]
Activity count: 5
Difficulty: Beginner
Language: Simple English
Printing: A4, black-and-white friendly

Generate a progression of activities. Use concrete objects, short
instructions, and tasks such as pointing, matching, counting,
circling, or drawing when appropriate. Do not assume independent
reading ability. Supply expected answers for closed-ended questions.
Return only content matching the requested schema.
```

### Prompt versioning

-   Store prompt templates in source control.
-   Give each template a version identifier,
    e.g. `workbook_generation_v1`.
-   Keep a small set of test inputs and expected quality criteria.
-   Compare outputs when prompts change.
-   Do not rely on a prompt alone for mathematical correctness.

------------------------------------------------------------------------

## 9. Curriculum data model

Start with a curated JSON file, not a complex database.

Example record:

``` json
{
  "objective_id": "UG-ECD-MATH-001",
  "country": "Uganda",
  "curriculum_level": "Early Childhood Development",
  "grade_or_age_band": "Ages 4–5",
  "subject": "Mathematics",
  "topic": "Counting",
  "objective_text": "REPLACE WITH VERIFIED OBJECTIVE",
  "source_title": "REPLACE WITH OFFICIAL NCDC DOCUMENT TITLE",
  "source_url": "REPLACE WITH VERIFIED OFFICIAL URL",
  "source_page_or_section": "REPLACE WITH VERIFIED PAGE OR SECTION",
  "verification_status": "unverified",
  "notes": "Do not use as an official objective until checked against source."
}
```

Do not ship placeholder objective text as if it were real curriculum
content. Before demoing curriculum alignment, replace placeholders with
verified content from official NCDC documents and record page/section
references.

### Curriculum endpoint

Suggested: - `GET /api/curriculum/levels` -
`GET /api/curriculum/grades?level=ecd` -
`GET /api/curriculum/topics?level=ecd&grade=ages-4-5` -
`GET /api/curriculum/objectives?level=ecd&grade=ages-4-5&topic=counting`

Only return verified objectives in the default user-facing picker.
Unverified records may be available in development tooling but must be
clearly marked.

------------------------------------------------------------------------

## 10. API design

Suggested endpoints:

### `GET /api/health`

Returns service health and whether required configuration is present,
without exposing secrets.

### `GET /api/curriculum/...`

Returns curated levels, topics, and verified objectives.

### `POST /api/workbooks/generate`

Request:

``` json
{
  "objective_id": "UG-ECD-MATH-001",
  "activity_count": 5,
  "difficulty": "beginner",
  "language": "en",
  "print_style": "black_and_white"
}
```

The backend should retrieve the curriculum objective by ID, validate the
request, assemble prompts, call the model, parse the response, validate
content, and return a workbook object with validation results.

### `POST /api/workbooks/validate`

Accepts an edited workbook and returns validation issues and warnings.

### `POST /api/workbooks/{workbook_id}/activities/{activity_id}/regenerate`

Regenerates one activity, if persistent workbook IDs are implemented.
For a no-database MVP, accept the relevant workbook/activity payload
instead.

### `POST /api/workbooks/export-pdf`

Accepts a validated workbook and export options; returns a PDF file
response.

Avoid adding endpoints the MVP does not need. Keep the API contract
documented in the README.

------------------------------------------------------------------------

## 11. Validation strategy

Validation is a core product feature and a key differentiator.

### Level 1: Schema validation

-   Required fields are present.
-   Activity count is within the allowed limit.
-   Activity and question IDs are unique.
-   Values use allowed enums.
-   Strings are within length limits.
-   The response is valid JSON.

### Level 2: Content rules

-   Instructions match the age band.
-   No unsupported curriculum claims.
-   No empty questions or missing answers for closed-ended questions.
-   Avoid duplicate or near-duplicate activities.
-   Questions stay within the selected objective and difficulty.
-   ECD content does not rely on advanced reading.
-   Page layout hints use supported values.

### Level 3: Deterministic maths checks

Where possible, store structured operands and operations instead of only
free-text questions. For example:

``` json
{
  "question_type": "arithmetic",
  "operand_a": 3,
  "operation": "addition",
  "operand_b": 2,
  "expected_numeric_answer": 5
}
```

A deterministic TypeScript function can verify the result. For counting
and visual quantity questions, ensure the number of displayed items
matches the stated answer. For open-ended drawing tasks, use a
teacher/parent rubric rather than pretending they have one exact answer.

### Level 4: Human review

Show validation status and let the user edit every activity before
export. Validation should help the teacher, not hide uncertainty.

### Failure handling

-   First validation failure: return structured issues.
-   Optional single repair request to the model if time allows.
-   Validate the repaired response again.
-   If still invalid, show errors and let the user retry or edit.
-   Never silently export a known-invalid answer key.

------------------------------------------------------------------------

## 12. PDF generation

Use `pdf-lib` (or `@react-pdf/renderer`) for print-ready PDFs.

### PDF requirements

-   A4 page size.
-   Clear title and grade/age-band label.
-   Learning objective displayed in teacher-facing metadata, not
    necessarily on every child-facing page.
-   Large, legible type.
-   Adequate margins and writing/drawing space.
-   Black-and-white-friendly default.
-   Avoid relying on color alone to communicate meaning.
-   Keep each activity together on a page where practical.
-   Include page numbers where useful.
-   Put the answer key in a separate section or separate PDF.
-   Keep text selectable where possible.
-   Ensure page breaks do not split questions from their answer options.

### Illustration approach

The core workflow must work without generated images. Use vector shapes
and simple reusable illustrations for early counting, matching,
patterns, and geometry. If a permitted Meta image-generation endpoint is
available, add generated images as an optional enhancement.

Generated illustrations should not contain essential numerals or written
instructions; render those with PDF text/vector code to avoid text
errors.

------------------------------------------------------------------------

## 13. Frontend behavior and design

The interface should be simple enough for a teacher to use without
technical training.

### Page 1: Start a workbook

Fields: - Education stage. - Age band or grade. - Subject (MVP:
mathematics). - Topic. - Verified learning objective. - Number of
activities. - Difficulty. - Print style. - Generate button.

Disable generation until required fields are valid. Explain where
objectives come from.

### Page 2: Generation progress

Show understandable stages: - Preparing curriculum context. - Generating
activities. - Checking structure and answers. - Preparing editable
workbook.

Only show stages that correspond to real backend work; do not fake
progress.

### Page 3: Workbook editor

-   Activity cards with title, instructions, questions, illustration
    brief, and answers.
-   Edit text in place.
-   Show validation warnings beside the relevant activity.
-   Regenerate one activity if supported.
-   Reorder or remove activities only if the PDF logic supports it.
-   Keep an answer-key view for the teacher/parent.

### Page 4: Preview and export

-   Preview page layout.
-   Export learner workbook.
-   Export answer key.
-   Show remaining warnings before export.

### Accessibility and usability

-   Keyboard-operable controls.
-   Clear labels and error messages.
-   Good contrast.
-   Responsive layout.
-   Do not use tiny child-facing text just to fit more content on a
    page.

------------------------------------------------------------------------

## 14. Testing plan

### Unit tests

-   Curriculum lookup returns only verified objectives.
-   Zod request schema rejects invalid activity counts and difficulty
    values.
-   Prompt builder includes the correct curriculum record and age rules.
-   Response parser rejects malformed JSON.
-   Validation catches duplicate IDs and missing answers.
-   Arithmetic validator catches wrong answers.
-   PDF generation creates a valid PDF with expected page count and
    text.

### Integration tests

-   Use a mocked Meta client so tests do not require API credits.
-   Test successful generation and invalid model responses.
-   Test timeout, authentication error, rate limit, and malformed
    output.
-   Test edited workbook validation.
-   Test PDF export from a known-good fixture.

### Manual test matrix

At minimum: 1. ECD counting. 2. ECD shapes/patterns. 3. Primary 1 number
recognition. 4. Primary 1 addition/subtraction, only where supported by
a verified objective. 5. A deliberately malformed model response. 6. A
mathematically incorrect answer. 7. A long instruction that risks
breaking the page layout. 8. API unavailable. 9. Export with no
illustrations. 10. Export after the user edits an activity.

### Demo-quality acceptance criteria

-   A new workbook can be generated end to end from the UI.
-   The output is grounded in a verified objective.
-   At least five useful activities are produced.
-   The validator detects at least one deliberately injected error in
    tests.
-   The user can edit content before export.
-   The PDF opens and prints correctly on A4.
-   The answer key corresponds to the final edited workbook.
-   Setup instructions work from a clean checkout.
-   The demo does not expose the API key.

------------------------------------------------------------------------

## 15. Ten-day execution plan

The event description gives October 26--November 4 as the build window
and November 4 at 9:00 PM Eastern Time as the submission deadline.
Confirm the official deadline and timezone before submission.

  -----------------------------------------------------------------------
  Date                    Main objective          Deliverable
  ----------------------- ----------------------- -----------------------
  Oct 26                  Confirm API access and  First successful Meta
                          set up repo             API request

  Oct 27                  Verify curriculum       Initial verified ECD
                          sources and build       and Primary 1
                          catalogue               objectives

  Oct 28                  Implement prompts and   Structured activity
                          schemas                 generation

  Oct 29                  Implement validation    Tested schema and maths
                                                  checks

  Oct 30                  Build workbook setup    Working frontend flow
                          and editor UI           

  Oct 31                  Implement PDF export    First printable
                                                  workbook

  Nov 1                   Improve local context   Polished ECD/Primary 1
                          and visuals             examples

  Nov 2                   Integrate and test full End-to-end working
                          workflow                application

  Nov 3                   Documentation, demo,    Release candidate and
                          bug fixes               backup demo

  Nov 4                   Final tests and         Submitted project
                          submission              before the deadline
  -----------------------------------------------------------------------

### Priority rule

If time becomes tight, protect this order:

1.  Meta API call works.
2.  Structured activities generate.
3.  Mathematical validation works.
4.  PDF export works.
5.  UI polish.
6.  Optional image generation.

Do not sacrifice the complete workflow to add optional features.

------------------------------------------------------------------------

## 16. Daily working routine

At the start of each development day: 1. Read this plan and the current
task list. 2. Pick one deliverable that can be completed and tested. 3.
Make the smallest implementation that achieves it. 4. Run tests and
verify the user-facing behavior. 5. Update the README and this plan with
what changed. 6. Commit working code. 7. Record blockers and the exact
next action.

Avoid changing frameworks mid-project. Avoid large refactors after Day 7
unless a critical bug requires them.

------------------------------------------------------------------------

## 17. Risks and mitigations

  ---------------------------------------------------------------------
  Risk                               Mitigation
  ---------------------------------- ----------------------------------
  Meta API access or model           Verify access immediately; isolate
  identifier differs from            API code in one adapter; keep a
  expectations                       mock for local UI work

  Rate limits or API outages         Bounded retries, clear errors,
                                     cached sample output for
                                     development, recorded backup demo

  Hallucinated curriculum alignment  Curated official-source catalogue;
                                     record page/section references; do
                                     not let the model invent
                                     objectives

  Wrong mathematical answers         Structured question data,
                                     deterministic validators, human
                                     review

  Poor PDF layout                    Keep content schema independent of
                                     layout; use known page templates
                                     and test PDFs early

  Generated image errors             Make image generation optional;
                                     use vector illustrations as
                                     fallback

  Scope creep                        Limit initial grades/topics; no
                                     authentication or payments in MVP

  Deadline pressure                  Complete end-to-end workflow by
                                     Nov 2; reserve Nov 3--4 for
                                     stabilization and submission

  Unclear competition requirements   Read official rules and
                                     selected-participant instructions
                                     immediately when available
  ---------------------------------------------------------------------

------------------------------------------------------------------------

## 18. Privacy, safety, and responsible use

-   Do not collect children's names, faces, school identifiers, or other
    personal information for the MVP.
-   Use fictional examples and generic learner profiles.
-   Keep API keys in environment variables and out of Git.
-   Avoid storing generated content longer than necessary unless the
    user explicitly saves it.
-   Be clear that the tool assists educators and does not replace
    teacher judgment.
-   Keep a human review step before exporting.
-   Do not reproduce large portions of copyrighted curriculum documents
    in generated workbooks without checking permissions.
-   Maintain source references for curriculum alignment and verify all
    claims.

------------------------------------------------------------------------

## 19. Submission package

Prepare the following: - Public or reviewer-accessible Git repository,
if required or useful. - README with problem, target users,
architecture, setup, API configuration, and limitations. - Clear
statement of how Meta models are used. - Short demo video or reliable
live demo. - At least one sample generated PDF. - A simple architecture
diagram. - Test instructions and known limitations. - Screenshots of the
working interface. - Clear disclosure of which parts are generated by AI
and which are validated or rendered by code.

Before submission, verify the current official event rules for
repository visibility, hosting, demo links, use of Meta models, and
submission fields.

------------------------------------------------------------------------

## 20. Immediate pre-hackathon checklist

### Planning and access

-   [ ] Application submitted.
-   [ ] Acceptance confirmed before relying on participant-only access.
-   [ ] Official rules and waiver reviewed.
-   [ ] Track selected.
-   [ ] Meta Model API access and `muse-spark-1.3` availability
    verified.
-   [ ] `MODEL_API_KEY` configured only on the server.
-   [ ] API limits, structured-output support, and permitted model usage
    recorded.
-   [ ] Official \$150 credits claim link checked; Billing page confirms
    any applied credits.
-   [ ] Public repository and three-minute demo video plan ready.
-   [ ] New hackathon work is clearly identifiable in Git history and
    README.

### Technical preparation

-   [ ] Repository created.
-   [ ] Frontend and backend start locally.
-   [ ] `.env.example` created with no secrets.
-   [ ] Meta client adapter skeleton prepared.
-   [ ] Zod workbook schemas prepared.
-   [ ] Curriculum source inventory prepared.
-   [ ] PDF layout proof of concept prepared.
-   [ ] Mock model client available for tests.

### Content preparation

-   [ ] Uganda official Early Childhood Development / Early Childhood Care and Education framework located and reviewed.
-   [ ] Uganda official Primary Education curriculum materials located and reviewed for selected grades and learning areas.
-   [ ] Initial Uganda ECD learning outcomes verified against source pages/sections.
-   [ ] Initial Uganda Primary Education objectives verified against source pages/sections.
-   [ ] Initial Zambia primary objectives verified against applicable official sources.
-   [ ] Current, proposed, and historical curriculum materials clearly distinguished.
-   [ ] Age-appropriateness rules reviewed.
-   [ ] Sample workbook outline drafted.

------------------------------------------------------------------------

## 21. Definition of done

The hackathon MVP is complete when a user can select Uganda or Zambia and a verified country-specific curriculum record; for Uganda, choose an Early Childhood or Primary Education objective; view a plain-language explanation for a teacher, parent, or learner; generate suitable activities using an available Meta model; receive a validated structured response; edit the content; and download a correctly formatted A4 PDF with an answer key where appropriate. The demo must also show that source metadata and available objectives change with the selected country/stage, without exposing secrets or making unsupported curriculum claims.

**Guiding principle:** Make one complete workbook workflow reliable,
then expand. A working, verifiable educational tool is stronger than a
long list of features that do not work end to end.

## Required development skills (coding-agent skills)

Use focused, reusable skills so implementation stays consistent across
the hackathon. These are project-specific instructions for the coding
agent, not runtime dependencies.

### Priority 1 --- Create these first

#### 1. `fastify-backend`

**Purpose:** Build and maintain the Node.js + TypeScript API using
Fastify.

The skill should instruct the coding agent to: - Follow current Fastify
and TypeScript conventions. - Register routes, plugins, hooks, and error
handlers cleanly. - Validate request parameters, bodies, and responses
with Zod. - Define typed route contracts and consistent API error
responses. - Configure CORS only for required frontend origins. - Keep
secrets server-side; never expose `META_API_KEY` through Vite client
variables. - Add health checks, request timeouts, bounded retries, and
safe logging. - Separate route handlers from services and
repositories. - Test success paths, validation failures, timeouts, and
upstream API errors. - Avoid adding a database, authentication, or extra
infrastructure unless the MVP requires it.

Suggested skill file: `.agents/skills/fastify-backend/SKILL.md`

#### 2. `frontend-components`

**Purpose:** Build reusable, accessible React + TypeScript components
for the workbook studio.

The skill should instruct the coding agent to: - Prefer small,
composable components with typed props. - Reuse consistent design tokens
and existing UI primitives rather than duplicate controls. - Build
`WorkbookSetupForm`, `CurriculumObjectivePicker`, `GenerationProgress`,
`ActivityCard`, `WorkbookEditor`, `ValidationSummary`,
`WorkbookPreview`, `ExportPanel`, and `ApiErrorNotice`. - Provide
loading, empty, success, warning, and error states. - Make forms
keyboard-accessible, label controls, show useful inline errors, and
maintain readable contrast. - Keep API calls and business logic outside
presentation components. - Avoid fake progress and avoid silently
discarding edited workbook content. - Support desktop and mobile while
prioritizing a clean workbook workflow. - Use the existing component
library if one is chosen; don't add another without a clear reason.

Suggested skill file: `.agents/skills/frontend-components/SKILL.md`

#### 3. `react-typescript-architecture`

**Purpose:** Keep frontend feature structure, state, API client, and
types maintainable.

Include feature-based folders, strict TypeScript, typed API responses,
reusable hooks where justified, loading/error handling, and avoiding
`any` or duplicated data models.

Suggested skill file:
`.agents/skills/react-typescript-architecture/SKILL.md`

### Priority 2 --- Add when the core skeleton is in place

#### 4. `meta-model-api`

Use the current official quickstart and docs. Start with base URL
`https://api.meta.ai/v1`, model `muse-spark-1.3`, and server-side
`MODEL_API_KEY`; keep model/provider configurable. Prefer JSON Schema
structured output where supported, then validate with Zod and
recalculate arithmetic answers in code. Keep provider-specific code
isolated and provide a mock client for tests.

Suggested skill file: `.agents/skills/meta-model-api/SKILL.md`

#### 5. `zod-workbook-validation`

Define Zod schemas for generation requests and workbook responses.
Validate IDs, activity counts, required answers, allowed activity types,
string lengths, and answer-key consistency. Keep deterministic
arithmetic checks separate from model generation.

Suggested skill file: `.agents/skills/zod-workbook-validation/SKILL.md`

#### 6. `printable-pdf-generation`

Create print-ready A4 workbook and answer-key PDFs from validated data.
Use one selected library (`pdf-lib` or `@react-pdf/renderer`), readable
type, safe margins, page-break rules, and black-and-white-friendly
layouts. Test PDF export early.

Suggested skill file: `.agents/skills/printable-pdf-generation/SKILL.md`

#### 7. `curriculum-grounding`

Manage a small curated catalogue of verified Uganda Early Childhood and Primary Education objectives, plus a separate small catalogue of verified Zambia primary objectives. For the hackathon, prioritize a few foundational numeracy objectives and add literacy only where official sources have been reviewed. Store source title, official URL,
page/section, and verification status. Never let the model invent
official objectives or imply NCDC approval.

Suggested skill file: `.agents/skills/curriculum-grounding/SKILL.md`

#### 8. `testing-and-demo-readiness`

Use Vitest and mocked model calls to test schemas, arithmetic
validation, API errors, editing, and PDF export without consuming API
credits. Maintain a known-good sample workbook and backup demo path.

Suggested skill file:
`.agents/skills/testing-and-demo-readiness/SKILL.md`

### Skill implementation order

1.  `fastify-backend`
2.  `frontend-components`
3.  `react-typescript-architecture`
4.  `meta-model-api`
5.  `zod-workbook-validation`
6.  `printable-pdf-generation`
7.  `curriculum-grounding`
8.  `testing-and-demo-readiness`

**Important:** Start with the first two skills. The Fastify skill owns
server/API conventions; the frontend-components skill owns reusable UI
components and interaction states. Share API contracts and TypeScript
types through a small common contract or documented API schema instead
of duplicating assumptions.

## 22. TypeScript implementation notes

-   Keep model-provider logic isolated in `src/services/meta-model.ts`
    so the API endpoint or SDK can change without rewriting the
    application.
-   Use Zod to validate both incoming requests and model-generated
    workbook objects at runtime.
-   Keep arithmetic validation deterministic and separate from AI
    generation.
-   Generate the PDF from the validated workbook data, not directly from
    raw model output.
-   Never place `META_API_KEY` in Vite variables such as
    `VITE_META_API_KEY`; Vite-prefixed variables are exposed to browser
    code.
-   Use a mock Meta client for local development and automated tests so
    UI work can continue when credits or API access are unavailable.
-   Choose one PDF library after a small proof of concept; do not spend
    time supporting multiple PDF engines.
-   Do not add Modal or Baseten unless their model-serving features
    solve a demonstrated need. They are optional providers, not required
    parts of the core architecture.


## 13. Updated product thesis: curriculum navigation across countries

**Problem statement:** Parents, teachers, and children can find it difficult to interpret curriculum documents, identify what a learner should know at a particular stage, locate relevant learning materials, and translate an objective into practice. This platform helps them navigate verified curriculum information and act on it.

**Product promise:** Select a country, curriculum version, grade, and objective; understand the objective in plain language; choose a teacher, parent, or learner view; generate and check practice activities; and print a workbook with an answer key.

**Hackathon scope discipline:** Support both Uganda and Zambia in the demonstration, but do not attempt to digitize both full curricula. A small number of verified objectives per country is enough to demonstrate the adaptable architecture. The quality bar is source traceability and correct separation of curricula, not the number of objectives.

**Success criteria:**

- The country selector loads distinct, verified Uganda and Zambia source records.
- Each objective displays its source, curriculum version/status, grade/level, and verification state.
- Teacher, parent, and learner views provide meaningfully different explanations and next steps.
- Generated activities remain linked to the selected objective.
- Automated checks catch seeded arithmetic/answer-key errors.
- A user can edit and export a workbook and separate answer key.
- README and demo explicitly state what is verified, what is supplementary AI-generated material, and what remains out of scope.
