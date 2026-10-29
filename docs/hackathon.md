# SomaPath for the Meta Global AI Developer Hackathon 2026

Track: Indie Developer. Theme: Build for Your World.

## The problem

Ugandan lower-secondary teachers follow a new competency-based curriculum from the National Curriculum Development Centre (NCDC). Classes are large, printed practice is scarce, and most textbooks and question banks still follow the old syllabus. Teachers need practice that:

- matches each exact syllabus outcome;
- is set in places and work their learners recognise;
- is written in simple English for learners who are still learning the language;
- prints as a student workbook and a separate answer key, with full working.

## What SomaPath does

A teacher chooses a subject (Mathematics or English), a class (Senior 1 to Senior 4), a topic and an outcome, or starts from a past paper. SomaPath prepares a workbook with:

- guided practice;
- short-response items;
- extended items with linked parts;
- a Situation of Integration, in the shape of the NCDC sample papers.

The teacher reviews and edits it, then prints two A4 PDFs: the student workbook and the answer key with worked solutions and proposed scores.

Coverage:

| Subject and class | Outcomes with practice | Topics covered |
|---|---|---|
| Mathematics Senior 1 | 31 of 69 | 14 of 14 |
| Mathematics Senior 2 | all 57 | 13 of 13 |
| Mathematics Senior 3 | 19 of 71 | 8 of 13 |
| Mathematics Senior 4 | 5 of 16 | 3 of 5 |
| English Senior 1–4 | 32 of 354 (first slice) | punctuation, sentence transformation, letters, composition, comprehension, summary |

Every outcome is copied word for word from the NCDC syllabus and checked against the PDF.

**Learning from real Ugandan papers.** The owner supplied about 150 Ugandan mathematics papers and scoring guides and 25 English papers and notes, including the real UNEB 2024 and 2025 Uganda Certificate of Education papers. We studied them for style only (`docs/curriculum/UGANDA-PAPER-STYLE.md`, `ENGLISH-PAPER-STYLE.md`) and changed SomaPath to match: assessed units are "Item n" with a "Task" line; every extended maths item ends with an "Advise …" decision based on calculation; "scores", not "marks"; money as "Shs 12,000"; tax bands and frequency data as tables; the English writing rubric uses the UNEB 2024 sample's categories. No item from any paper is copied.

## How SomaPath uses Muse (the Meta Model API)

The core design choice: **Muse writes, code checks.** Muse writes the assessment items, reads past papers and reviews wording; code calculates every answer and checks every item, so a model mistake can never put a wrong answer in front of a class.

0. **Muse writes the extended items (Muse Spark, structured output).**
   - For each extended item, Muse invents a new Ugandan situation in UNEB style: named people, realistic numbers, one to three linked calculation parts and a closing "Advise …" decision.
   - Each calculation part must be data in the outcome's own skill schema (for example hire purchase: cash price, deposit %, instalments), sent as the JSON schema of the response. Muse never writes an answer.
   - SomaPath calculates every answer and worked solution, checks that every number the answer uses is in the story, works out the right decision from the threshold Muse chose (refusing anything within 10% of it), and writes the assessment guide. It refuses method hints, gendered job titles and directions between real towns.
   - A refused item keeps the prepared, checked item and is labelled; accepted items carry a "Written by Muse" badge.
   - Live tests: a solar-fridge hire-purchase item in Kitgum (8.6 s), and two grouped-data items (maize harvests in Mubende, journey times in Arua; 12 s). All answers recalculated by hand were correct.

0b. **Muse writes English items too.** For English, Muse writes punctuation and sentence-transformation items, reading passages with questions, UNEB-style situational summaries and writing tasks. English answers cannot be calculated, so code checks what can be checked: a punctuation answer must keep every word in order and change only punctuation; a rewrite must use the required structure and keep the ideas; every reading answer and every summary point must be supported by words quoted exactly from its passage; passages and word targets must suit the class. Keys are labelled proposals for the teacher, and writing is marked with a fixed rubric, never a model-written one. Live test: four reported-speech items and a writing task in 7.4 s, all accepted.

1. **Start from a past paper (Muse Spark, vision and structured output).**
   - The teacher photographs or uploads an exam page they are allowed to use.
   - Muse reads it and lists each question with a short summary.
   - It maps each question to a syllabus outcome. The schema makes the outcome ID an enum of the verified catalogue, so Muse cannot invent an outcome.
   - The teacher picks a match, and SomaPath builds fresh, checked practice for that outcome.
   - The page is not stored, and Muse is told not to transcribe names.
   - Live test: the NCDC S1/S2 sample page was mapped correctly (abacus → S1 number bases; arrow diagram and domain/range → S2 mappings) in about 8 seconds.
2. **Stories set where the learners live (Muse Spark, rewording).**
   - The teacher can add one line such as "near Lake Bunyonyi; most families grow Irish potatoes and catch crayfish".
   - Muse rewrites the teaching stories and situations in that world, in simple English.
   - Code then checks every passage. Numbers, units and names must be unchanged. No method hints may be added in assessment items. The question must be kept. Profit or loss must not be given away. Two stories must not be flattened into one template.
   - A passage that fails keeps its prepared wording and is labelled. Answers are never touched.
3. **Check the wording (Muse Spark as a reviewer).**
   - Muse reviews the draft for unclear sentences, hard words, ambiguous questions and unrealistic or culturally unsuitable settings.
   - The server keeps a suggestion only if its quote really appears in the passage and the suggestion keeps the quote's numbers.
   - The teacher applies or dismisses each suggestion; applied edits are rechecked.
   - In a live test, Muse caught a real bug in our own content: a male character described as "the matron". We then made all job titles gender-neutral and added a test.

**Why not Muse Image for diagrams?** Maths diagrams must match the numbers exactly: graphs, number lines, Venn diagrams, grids and triangles. Muse Image has no fixed seed and no guarantee that it renders the right labels, so diagrams are drawn by code from the checked data, on screen and in the PDF.

## Safety and privacy

- **Teacher-only:** the Meta API terms require users aged 18 or over, and no learner ever talks to the model.
- **Human review:** a person reviews every workbook before export.
- **API keys:** they stay on the server and are never logged.
- **Logging:** only counts and durations, never prompts, uploads or model text.
- **Demo mode:** works with no key and is always labelled.
- **Standard mode only:** contributor (training) model variants are blocked by default.
- **Untrusted model output:** it is parsed with Zod and checked deterministically. A reply that breaks its contract is rejected, never repaired.

## Architecture

| Part | Built with |
|---|---|
| Frontend | React 19 and TypeScript (Vite), Tailwind CSS 4, maths shown with KaTeX, OpenMoji pictures |
| Backend | Fastify and TypeScript, PDFs from `@react-pdf/renderer`, maths drawn with MathJax as SVG |
| Shared | Zod schemas, calculators and checks used by both |
| Muse | Chat Completions with `response_format: json_schema`, `reasoning_effort` minimal or low, image and PDF content parts |

## Demo script (about 3 minutes)

1. Open SomaPath, choose **Uganda**, and make sure the sidebar shows **Muse is on** (AI (Muse) mode). On Choose, use the class chip to pick **Senior 2**.
2. In "Start from a past paper", upload the NCDC sample page. Muse lists the questions and their outcomes. Click "Practise this outcome" on the domain-and-range question.
3. Under "Where your learners live", type the local context ("near Lake Bunyonyi …") and press **Generate draft**. On **Check**, show the extended items marked "Written by Muse": a new story, linked parts and an "Advise …" decision, with answers calculated by SomaPath (switch on "Show answers and scoring"). Show the guided stories set by Lake Bunyonyi and the diagrams.
4. Click "Check wording with Muse". Apply one suggestion.
5. Change the chips to English, Senior 2, "Report what people said". Generate: Muse writes new items; show the accepted answers and the note that SomaPath checked their structure.
6. **Continue to print**: download the Learners' copy and the Teacher's copy, and show the worked solutions, the scoring tables and the writing rubric.
7. **Switch to Zambia**: open a Reception English pack (wording written by Muse and reviewed), page through Check one page at a time, and print the picture sheet in colour.

## Phase-1 picture-loop demo (Job 23, pending live review)

In an AI-mode Zambia counting pack, open Check > Take-home assignment and choose **Draw a picture with Muse**. Show the result's required/SAM counts and confidence/attempt details, then the preview and take-home PDF credit. Show a failed/refused attempt keeping the current picture, and **Use the drawn scene** as the reversible alternative. In demo mode explain that the studio scene is retained with no image call. Do not claim a measured live pass rate yet: this implementation used fake transports and the supplied lead fixture. Guided-story and speaking-card picture demos belong to phase 2 and have not been implemented.


## Phase-2 picture-loop demo (Job 23 phase 2, pending live measurement)

In an AI-mode Uganda mathematics or English workbook on **Check**, open **Section A: Guided practice** (or a speaking-card set) and click **Draw picture with Muse**. Muse Spark extracts a number-free, name-free scene description from the first guided story (or shared speaking situation), Muse Image draws black-and-white line art, and SAM 3.1 verifies that every listed object is present, the person count matches, no text appears, and any counted maths object appears either 0 times or in the exact quantity from the question. Show the `"Drawn by Muse Image · checked by SAM 3.1"` badge, then open **Print** to show the illustration and credit line in the learners' PDF (and omitted from the answer key). Editing the first guided story or speaking cards clears the picture automatically.
