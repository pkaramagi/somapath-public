# Zambia ECE activity-pack design

> **Stage 2 design for review — not implemented.** This document defines a proposed printable activity-pack format for Zambia Early Childhood Education (ECE). It does not add catalogue data, application code or generated content. Stage 3 must wait for user and reviewer approval.

## 1. Scope and fixed decisions

This design covers only the verified starter set from the 2024 *Early Childhood Education Syllabi*:

- **Section A — Nursery, 3–4 years**
  - Pre-Mathematics and Science: `0.1.1.2.1`, `0.1.5.1.1`, `0.1.4.1.1`
  - English Language: `0.1.9.3.1`, `0.1.11.6.1`
- **Section B — Reception, 4–5 years**
  - Pre-Mathematics and Science: `0.2.1.2.1`, `0.2.1.3.1`
  - English Language: `0.2.8.2.1`

The packs are in English. The teacher is the main user. Each pack also includes one parent take-home page. Zambia remains separate from Uganda. Assessment is observational: there are no marks, scores or Uganda-style answer keys.

Official competence wording, hierarchy, expected standards, codes and source references come only from [ZAMBIA-ECE-PREMATHS.md](ZAMBIA-ECE-PREMATHS.md) and [ZAMBIA-ECE-ENGLISH.md](ZAMBIA-ECE-ENGLISH.md). Teacher instructions use corrected British English. The source record remains unchanged.

### 1.1 Starter-set traceability

The wording in the final two columns is exact source wording. It is locked catalogue content, not text for Muse to generate or edit.

| Learning area | Section | Code | Specific competence | Expected standard |
|---|---|---|---|---|
| Pre-Mathematics and Science | A | `0.1.1.2.1` | Recognise numbers. | Numbers 1-10 recognised correctly |
| Pre-Mathematics and Science | A | `0.1.5.1.1` | Use mathematical operations in everyday life | Mathematical operations used correctly. |
| Pre-Mathematics and Science | A | `0.1.4.1.1` | Create simple shapes | Shapes created successfully |
| Pre-Mathematics and Science | B | `0.2.1.2.1` | Recognise numbers. | Numbers 1-20 recognised correctly |
| Pre-Mathematics and Science | B | `0.2.1.3.1` | Recognise money | Recognise money up to K10 |
| English Language | A | `0.1.9.3.1` | Demonstrate left to right eye movement. | Left to right eye movement demonstrated correctly. |
| English Language | A | `0.1.11.6.1` | Trace lines and patterns using templates | Patterns traced and drawn using templates correctly |
| English Language | B | `0.2.8.2.1` | Sound out initial sounds in words | Initial sounds in given words sounded correctly. |

### 1.2 Source and display identities

- The printed malformed codes remain visible in source details: `02.3.3.1` and `02.9.6.1`.
- Their future application IDs use corrected codes: `0.2.3.3.1` and `0.2.9.6.1`.
- IDs follow `zm-ece-2024-{eng|pms}-{a|b}-{code}`, for example `zm-ece-2024-pms-a-0.1.1.2.1`.
- Section A displays **Nursery (3–4 years)**. Section B displays **Reception (4–5 years)**.
- Exact source wording is read-only. A separately labelled correction record supports teacher-facing spelling corrections without erasing what the PDF prints.

## 2. Relationship to the existing Uganda workbook

The current Uganda `Workbook` cannot represent an ECE pack without misleading fields. It assumes guided, short, extended and integration sections; questions and answers; proposed scores; a student workbook and answer key; and Uganda-specific content and PDF wording.

### 2.1 Reuse what is genuinely shared

| Existing capability | Reuse for Zambia ECE |
|---|---|
| `CountryCode`, language and model-provider enums | Reuse `ZM`, `en`, `mock` and `meta`. |
| Strict Zod parsing and unknown-field rejection | Reuse the validation pattern, not the Uganda workbook schema. |
| Validation issues with error/warning severity | Reuse the concept; add ECE-specific issue codes and messages. |
| Server-owned provenance | Reuse provider, prompt version, generation time and reviewed status. |
| Prepared content before a model call | Reuse: task data, quantities, icons, competence and checklist criteria exist before Muse is called. |
| Per-field prepared fallback and visible provenance | Reuse, with an explicit reason when Muse wording is rejected. |
| Three product steps | Keep **Choose**, **Review and edit**, **Export**, with ECE-specific content within them. |
| Server-rendered A4 preview | Reuse the preview principle and Blob lifecycle. |
| `@react-pdf/renderer` | Reuse the library, but create a separate ECE document and page components. |

### 2.2 Keep these separate

- Do not use `SectionPlan`, `Activity`, `Question`, `Integration`, score calculations, `checkWorkbook` or `ExportKind` for ECE.
- Do not call an ECE pack a student workbook or produce an answer key.
- Do not pass ECE through the Uganda `isPracticeObjective` registry or Uganda topic builders.
- Do not use the current Uganda prompt, place list, PDF header, NCDC 2019 footer or score language.
- Do not infer terms, teaching periods or a Uganda-style topic hierarchy where the Zambia source does not supply them.

## 3. Pack parts and print layout

One pack has four separately printable A4 parts. Each part is a separate PDF and preview so the teacher can print different quantities. A later “download print set” convenience may bundle files, but it must not merge teacher-only material into a learner or parent page.

| Part | Default printing | Purpose |
|---|---|---|
| Teacher activity card | One copy per teacher or group | Run the activity and understand its link to the exact competence. |
| Learner picture sheet | One copy per learner | Complete a low-text, picture-led task. |
| Observation checklist | One copy per group of up to 12 learners | Record observation levels without marks. |
| Parent take-home page | One copy per learner | Repeat one safe, simple activity at home and return brief feedback. |

All pages are A4 with a minimum 12 mm print-safe area. Essential meaning must survive black-and-white printing. A footer identifies the pack ID, page role, section/age, review status and whether live Muse or demo wording was used. The full model provenance appears on the teacher card and in the Review screen; it does not add clutter to the learner activity.

### 3.1 Teacher activity card — A4 portrait, one page

**Purpose:** give the teacher everything needed to run a 10–20 minute activity without consulting an answer key.

**Header, full width:**

- Zambia ECE, learning area, Section A/B and agreed age label;
- exact printed competence code and exact competence wording;
- topic and sub-topic;
- exact expected standard, labelled “Syllabus expected standard”;
- source physical and printed pages;
- a scope note when the pack practises only one facet of a broad competence;
- provenance label: Prepared, Written by Muse, Demo content, and/or Edited by you.

**Middle, two columns:**

- **Left:** materials from the local environment, preparation, safety and accessibility alternatives.
- **Right:** numbered steps, including “I do / we do / you do” where appropriate, and the exact short phrases under “What to say”.

**Bottom, full width:**

- a short read-aloud story;
- “How this links to the competence”, naming the structured task and observable behaviour;
- “What to notice”, pointing to the separate checklist without reproducing the checklist grid or assigning marks.

Teacher-facing body text should be at least 10.5 pt with 1.4 line spacing. Headings should be 15–18 pt. The card may use Atkinson Hyperlegible once the font is self-hosted and tested in the PDF renderer.

### 3.2 Learner picture sheet — A4 portrait, one page

**Purpose:** give the learner a clear, uncluttered surface for counting, circling, tracing, matching or colouring.

- Use 18 mm outer margins and at most three task bands in Nursery or four short bands in Reception.
- Use large code-generated drawings, normally at least 20 mm in their shortest dimension.
- Use one action pictogram plus, when needed, one action word: **Count**, **Circle**, **Match**, **Trace** or **Colour**.
- Use Andika for the few child-facing numerals or words, at 18–24 pt. Numerals used as trace forms may be larger.
- Keep lines at least 1.5 pt, with generous space for a crayon or pencil.
- No story, teacher notes, source wording, expected standard, observation level, expected answer, model provenance explanation or checklist content appears on this sheet.
- Do not print a solved example that reveals the same answer pattern as the task.
- Colour may support interest but never carry the only distinction. A low-ink outline version is the default.

The sheet may have a blank “Learner” line for handwriting after printing. SomaPath never asks for, stores or transmits the learner’s name.

### 3.3 Observation checklist — A4 landscape, one page

**Purpose:** help a teacher record what was observed while the learner handled objects, spoke, matched, traced or completed the sheet.

The top of the page shows:

- competence code and exact competence wording;
- the **exact expected-standard wording**, unchanged and labelled as syllabus wording;
- date/activity blanks completed on paper;
- a warning when this pack observes only part of a broad competence.

The grid has up to 12 blank learner rows, two to four observable indicators, one notes column, and one level per indicator:

- **Not yet (N):** the learner did not demonstrate the behaviour during this observation.
- **With help (H):** the learner demonstrated it after modelling, prompting or physical materials were provided.
- **Independently (I):** the learner demonstrated it without help during this observation.

These three level labels are **SomaPath proposals, not syllabus wording**. The syllabus supports observation, participation, scaffolding and gradual release towards independent activity, but it does not publish this rating scale. The legend must state this distinction. Levels are not converted to marks, totals, percentages or pass/fail decisions.

Each indicator is generated deterministically from the selected task type plus the source expected standard. The expected standard remains visible above the grid; authored indicators never replace it.

### 3.4 Parent take-home page — A4 portrait, one page

**Purpose:** let a parent or caregiver repeat one simple, safe activity using familiar home materials and return one short observation.

The page contains:

- a plain title and a one-sentence purpose;
- a short materials list using safe, readily available objects;
- no more than three numbered steps;
- one simple picture or number strip where necessary;
- a safety note where small objects are used;
- one feedback line: **“I noticed that my child…”**;
- an optional parent/caregiver initial and date line, completed only on paper.

It contains no teacher-only notes, model prompt, checklist grid, marks, expected answer or request for private family information. SomaPath does not collect or upload the feedback.

## 4. Structured activity types for the starter set

All learner visuals are rendered from checked task data. The model never supplies the data or the SVG. Each task is a member of a strict discriminated union. Shared fields are `id`, `kind`, `instructionIcon`, `observationIndicatorKey`, `iconStyle`, and `accessibilityDescription`.

### 4.1 Common deterministic rules

Every task must pass all applicable checks before preview or export:

- The task belongs to the selected competence’s allow-list.
- Every numeral, object count, operation and money amount stays within the source-backed limit for that section and activity facet.
- Each displayed object instance is generated from the structured count; no free-text label can claim a different count.
- The correct choice exists exactly once; distractors are distinct, in range and not visually marked as correct.
- A matching task is a complete one-to-one mapping with no missing or duplicate target.
- The learner sheet contains only approved action words, numerals, single letters where required, and icon descriptions that are not printed as body text.
- No arbitrary HTML, URL, uploaded image or model-produced drawing is accepted.
- Every icon key resolves to the local reviewed icon registry.
- SVGs have fixed view boxes, print-safe stroke widths and no clipped paths.
- The checklist indicator key exists and is allowed for the task/competence pair.
- Checks report errors; they never alter a count, answer, range, token or icon silently.

### 4.2 `count-and-circle`

**Starter competences:** `0.1.1.2.1`, `0.2.1.2.1`.

**Fields:** `groups[] { iconKey, shownCount, choices[], correctNumeral }`, `oralRange`, `writtenNumeralRange`, `maxGroups`, `layout`.

**Checks:**

- `shownCount === correctNumeral` for every group.
- The SVG renderer emits exactly `shownCount` icon instances.
- Section A picture groups and written numerals stay within `1-5`; the teacher’s oral counting range may be `1-10`.
- Section B object counting may reach `1-20`; written numeral identification, matching and writing stay within `1-10` for this starter design.
- Each choice set contains the correct numeral once and contains no duplicate.
- Nursery has no more than three groups; Reception has no more than four.

**Checklist derivation:** “Counts the pictured objects and identifies the matching numeral within [checked range].” The range comes from task data and is subordinate to the exact expected standard shown above the grid.

### 4.3 `match-left-to-right`

**Starter competences:** `0.1.9.3.1`, with number-group variants for `0.1.1.2.1` and `0.2.1.2.1`.

**Fields:** `pairs[] { pairId, left: VisualRef, right: VisualRef }`, `rightOrder[]`, `direction: 'left-to-right'`, `lineStart`, `lineEnd`, `maxPairs`.

**Checks:**

- Every `pairId` occurs exactly once on each side.
- `rightOrder` is a permutation and is not already fully aligned with the left order.
- Nursery uses two to four pairs; Reception uses two to five.
- Number-group variants obey the section range.
- The print layout leaves a clear line corridor and no crossing line is pre-drawn.

**Checklist derivation:** for English, use the task-linked indicator “Matches related pictures from left to right”; the exact standard remains **“Left to right eye movement demonstrated correctly.”**

### 4.4 `trace-number`

**Starter competences:** `0.1.1.2.1`, `0.2.1.2.1`.

**Fields:** `numerals[]`, `traceGlyphKey`, `repetitions`, `startDot`, `directionCues`, `strokeWidth`, `practiceBoxes`.

**Checks:**

- Section A numerals stay within `1-5`; Section B numerals stay within `1-10`.
- Each numeral maps to a reviewed SVG trace path; model or user text cannot become an SVG path.
- The solid exemplar and dotted trace forms represent the same numeral.
- Minimum trace size, contrast and spacing are enforced.

**Checklist derivation:** “Traces the selected numerals using the provided template.” This reflects the source learning activity, while the exact expected standard remains visible separately.

### 4.5 `trace-pattern`

**Starter competence:** `0.1.11.6.1`.

**Fields:** `patterns[] { kind, repetitions, startPoint, endPoint }`, where `kind` is one of `horizontal`, `vertical`, `left-to-right-sideways`, `short-line`, `tall-line`, `zigzag`, `circle`; `difficultyStep`, `practiceRows`.

**Checks:**

- Only reviewed pattern kinds are accepted.
- Every dotted path stays inside its practice row and has a continuous, printable route.
- The direction matches the task definition where direction matters.
- There is enough separation for a broad crayon stroke.
- No letter or numeral is introduced by a pattern task.

**Checklist derivation:** “Traces and draws the selected lines or patterns using the template.” The exact standard is **“Patterns traced and drawn using templates correctly”.**

### 4.6 `picture-operation`

**Starter competence:** `0.1.5.1.1`.

**Fields:** `operation: 'add' | 'take-away'`, `iconKey`, `startCount`, `changeCount`, `result`, `panels`, `responseMode: 'circle-numeral' | 'draw-result'`.

**Checks:**

- Addition satisfies `startCount + changeCount === result` and `result <= 5`.
- Take-away satisfies `startCount - changeCount === result`, `result >= 0` and `result <= 4`.
- The first and changed groups contain exactly the stored counts.
- A learner panel does not print the result or a solved final group.
- Nursery uses one operation per row and familiar identical objects; mixed units are rejected.

**Checklist derivation:** “Uses concrete or pictured objects to add up to the sum of 5” or “...subtract up to the difference of 4”, selected from the operation and its validated values. The exact standard is **“Mathematical operations used correctly.”**

### 4.7 `shape-trace-and-match`

**Starter competence:** `0.1.4.1.1`.

**Fields:** `shapes[] { shapeKey, size, orientation, traceable }`, `taskMode: 'trace' | 'match' | 'continue-pattern' | 'construct-with-materials'`, `materials[]`, `patternSequence[]`.

**Checks:**

- Shape keys resolve to reviewed geometric SVGs.
- Matching has a one-to-one answer; pattern continuation has one deterministic next shape.
- Size or colour is never the sole distinction unless that attribute is the stated task.
- The sheet does not claim to assess every activity listed under this broad source competence.
- The teacher card carries a facet note such as “This pack practises creating, tracing and comparing simple shapes.”

**Checklist derivation:** “Creates, traces or matches the selected simple shapes using the provided materials.” The exact standard is **“Shapes created successfully”.**

### 4.8 `money-circle-and-match`

**Starter competence:** `0.2.1.3.1`. It may later support the Section A K5 facet after review.

**Fields:** `currencyFamily`, `items[] { denominationNgwee, form: 'coin' | 'banknote', iconKey }`, `targetAmountNgwee`, `taskMode: 'identify' | 'match-value' | 'count-total' | 'sequence'`, `choices[]`.

**Checks:**

- Convert all values to ngwee; `100N === K1`.
- Section B targets and totals do not exceed K10. A future Section A task must not exceed K5.
- Each denomination is in the reviewed Bank of Zambia registry for the selected currency family.
- Current Heritage-family values relevant up to K10 are `5N`, `10N`, `50N`, `K1`, `K2`, `K5` coins and the `K10` banknote. The full current family is maintained as versioned data, not prompt text.
- The form is correct: K5 and K2 are coins in the current family; K10 is a banknote.
- No high-fidelity security features, serial numbers or misleading “real money” claim are generated.
- A correct choice exists once and totals are recomputed from denomination data.

The denomination registry must cite the [Bank of Zambia banknotes and coins page](https://www.boz.zm/currency/banknotes-and-coins), checked on 2026-10-27. Permission and reproduction guidance for any official currency imagery must be resolved before official images are used. Until then, the learner sheet uses clearly schematic denomination icons and the teacher card recommends real coins/notes or authorised teaching replicas where safe and lawful.

**Checklist derivation:** “Recognises and counts the selected Zambian money values up to K10.” The exact standard is **“Recognise money up to K10”.**

### 4.9 `initial-sound-picture-match`

**Starter competence:** `0.2.8.2.1`.

**Fields:** `soundKey`, `letterGlyph`, `pictures[] { iconKey, spokenWord, initialSoundKey, isTarget }`, `targetCount`, `teacherPronunciation`, `responseMode: 'circle' | 'match'`.

**Checks:**

- The sound comes from the reviewed starter set represented in the source examples: `s`, `a`, `t`, `i`, `l`, `p`, `n`.
- Each picture word has a reviewed British-English spoken label and a deterministic initial-sound mapping.
- At least one target and one distractor are present; the target count is stored and checked.
- No word label is required on the learner sheet. The teacher says the picture names aloud.
- Homographs, dialect-dependent labels and ambiguous initial sounds are excluded until reviewed locally.

**Checklist derivation:** “Sounds out the selected initial sound and identifies pictures whose spoken names begin with it.” The exact standard is **“Initial sounds in given words sounded correctly.”**

## 5. Pictures and accessibility

### 5.1 Rendering choice

Use code-generated SVG and a reviewed local icon registry. Do not use Muse Image or any generative image system for learner tasks. Counts, pair identities, shape geometry and denomination labels must be inspectable in data and reproducible in the browser and PDF.

### 5.2 Starter icon set

The starter registry needs:

- **Local foods and produce:** orange, mango, banana, tomato, groundnut pod and maize cob;
- **Animals:** chicken, chick, goat, cow, dog, cat, fish and bird;
- **Everyday objects:** cup, spoon, plate, basket, bottle top, stone, stick, pencil, book, ball and toy car;
- **Shapes and marks:** circle, square, triangle, rectangle, straight line, short/tall line, zigzag, dotted trace line and direction/start dot;
- **Actions:** count, circle, match, trace, colour, add/together and take away;
- **Money:** schematic `5N`, `10N`, `50N`, `K1`, `K2`, `K5` coin icons and `K10` banknote icon for the starter range;
- **Initial-sound pictures:** a reviewed unambiguous picture word for each of `s`, `a`, `t`, `i`, `l`, `p`, `n`, plus reviewed distractors.

Icons must not imply that one food, animal, household arrangement or occupation represents all Zambian communities. A Zambian ECE teacher or curriculum reviewer must approve the icon names and recognisability before release.

### 5.3 Accessibility requirements

- High contrast in colour and greyscale; no colour-only answer distinction.
- Outline variant suitable for colouring and low-ink printing.
- Minimum 1.5 pt essential strokes and generous white space.
- Consistent viewpoint and visual scale within one counting group.
- Avoid decorative objects that can be mistaken for countable items.
- Browser preview supplies accessible SVG titles/descriptions and a text summary for the teacher. The learner PDF remains visual and is used with teacher narration.
- Do not place objects on patterned backgrounds.
- Use clear single-storey `a` and `g` in Andika where letters appear.
- Support left-to-right layout without mirroring or ambiguous crossing paths.

## 6. Muse role: meaningful, bounded and visible

The product principle remains **Muse writes; code checks**. Muse is meaningful because it supplies fresh, local, natural teacher language—not because it controls the curriculum or picture task.

### 6.1 Muse may write

- the short read-aloud story;
- two to four spoken teacher prompts around locked task tokens;
- optionally, the parent activity introduction and encouragement sentence.

The server supplies a fictional character name and one approved Zambian place such as Chipata, Mongu, Kasama, Livingstone or Solwezi. Muse must use them as a setting only and must not assert invented facts about the real place. The server also supplies allowed object tokens and task tokens. For example, Muse may return “Touch each {{object}} once. How many can you see?”; code replaces the approved token with the checked object word. Token substitution is normal rendering, not repair.

### 6.2 Muse never writes or changes

- competence, topic, sub-topic, component, expected standard or source reference;
- competence ID, task ID, printed code or canonical code;
- numbers, number ranges, counts, operations, targets, correct matches, denominations or currency form;
- icon keys, SVG, checklist indicators, observation levels or review status;
- expected answers, marks, scores or an answer key;
- learner names, family facts, addresses, contacts, health details or any child data.

### 6.3 Response contract

Use a strict, ECE-specific structured response with only:

```ts
type ZambiaEceMuseText = {
  story: { slotId: 'read-aloud'; text: string };
  prompts: Array<{ slotId: string; text: string }>;
  parentText?: { slotId: 'parent-introduction'; text: string };
};
```

The response has no numeric data fields. Approved placeholders are enums in the response schema and must be preserved exactly. Story, prompt and parent-text lengths are bounded independently.

### 6.4 Rejection rules

Reject or keep the prepared field when Muse:

- adds, removes, rewrites or duplicates a locked quantity token;
- writes a digit or number word outside an approved token;
- returns unknown fields, wrong slot IDs, missing slots or duplicate slots;
- adds an out-of-range number, unsupported denomination or unapproved place/name;
- supplies a method hint or answer in an independent learner prompt;
- contradicts the task, picture, competence or expected standard;
- introduces American spelling where the checked British equivalent is required;
- asks for personal information or invites disclosure about a child or family;
- includes unsafe handling, ingestion, road, water, fire, sharp-object or choking-risk instructions;
- uses shaming, threats, stereotypes, violence, politics, religion as an assumption, URLs, HTML or advertising;
- turns an approved fictional name into a claim about a real person.

A wrong strict response shape rejects the whole model response. A content failure in one text slot keeps the prepared text for that slot and records the rule and slot ID. It is visibly labelled **Prepared wording — Muse version rejected: [plain-language reason]** in Review and on the teacher card. Never rewrite, repair or partially edit Muse output silently.

### 6.5 Mock mode and provenance

Mock mode uses the same pack builder and checks but returns fixed prepared story/prompt fixtures without credentials or a network call. The UI keeps a persistent **“Demo content — not from live Muse”** banner. Exported teacher cards say **Demo wording**. Live accepted fields say **Written by Muse**; teacher changes say **Edited by you**. The learner picture sheet contains no authorship badge because it contains only checked code-generated task data.

## 7. Data-model sketch

### 7.1 Recommendation

Use a **separate `ZambiaEcePack` type**, while reusing small atomic types for country, language, provider and provenance. Do not add ECE variants to the current `Workbook` question union.

This keeps impossible concepts—scores, answers, extended items and Situations of Integration—out of ECE data. It also allows the four-page export to be mandatory. The trade-off is some duplicated metadata and a separate generation/export service. A future shared `PrintableDraftBase` may be extracted after both products are stable; Stage 3 should not refactor the Uganda schema merely to remove a few repeated fields.

### 7.2 Catalogue record

```ts
type ZambiaEceCompetence = {
  id: `zm-ece-2024-${'eng' | 'pms'}-${'a' | 'b'}-${string}`;
  curriculumId: 'zm-ece-2024';
  countryCode: 'ZM';
  educationStage: 'early-childhood';
  section: 'A' | 'B';
  level: 'Nursery' | 'Reception';
  ageBand: '3–4 years' | '4–5 years';
  learningArea: 'English Language' | 'Pre-Mathematics and Science';
  component?: 'Listening and Speaking' | 'Pre-reading' | 'Pre-writing';
  topic: { code: string; exactName: string };
  subTopic: { code: string; exactName: string };
  canonicalCode: string;       // corrected app code
  printedCode: string;         // exactly as printed
  exactCompetence: string;
  exactLearningActivities: string[];
  exactExpectedStandard: string;
  source: {
    title: 'Early Childhood Education Syllabi';
    year: 2024;
    physicalPages: number[];
    printedPages: number[];
    verification: 'checked-against-rendered-page';
  };
  teacherTextCorrections: Array<{
    fieldPath: string;
    printed: string;
    correctedBritish: string;
    reason: 'spelling-or-obvious-print-error';
  }>;
  allowedTaskKinds: ZambiaEceTask['kind'][];
  coverageNotes: string[];
};
```

The exact fields are immutable source data. Corrections are separate and traceable. The malformed printed codes are never lost even though `canonicalCode` drives the ID.

### 7.3 Pack record

```ts
type AuthoredText = {
  text: string;
  origin: 'prepared' | 'muse' | 'teacher';
  slotId: string;
  rejectedMuseReason?: string;
};

type ZambiaEcePack = {
  id: string;                  // UUID, server-owned
  competenceId: ZambiaEceCompetence['id'];
  catalogueVersion: 'zm-ece-2024-stage3-v1';
  countryCode: 'ZM';
  language: 'en';
  provider: 'mock' | 'meta';
  promptVersion: string;
  generatedAt: string;
  reviewed: boolean;
  focus: { facet: string; limitations: string[] };
  teacherCard: {
    title: string;
    materials: Array<{ iconKey?: string; text: string; quantity?: number }>;
    preparation: string[];
    steps: string[];
    spokenPrompts: AuthoredText[];
    readAloud: AuthoredText;
    safetyNotes: string[];
    accessibilityAlternatives: string[];
    competenceLink: string;
  };
  learnerSheet: {
    title?: string;
    tasks: ZambiaEceTask[];
    lowInk: true;
  };
  observationChecklist: {
    exactExpectedStandard: string; // copied from catalogue, never modelled
    levels: ['not-yet', 'with-help', 'independently'];
    indicators: Array<{ key: string; text: string; derivedFromTaskIds: string[] }>;
    learnerRows: 12;
  };
  parentTakeHome: {
    title: string;
    introduction: AuthoredText;
    materials: string[];
    steps: string[];
    safetyNote?: string;
    feedbackPrompt: 'I noticed that my child…';
  };
};

type ZambiaEceTask =
  | CountAndCircleTask
  | MatchLeftToRightTask
  | TraceNumberTask
  | TracePatternTask
  | PictureOperationTask
  | ShapeTraceAndMatchTask
  | MoneyCircleAndMatchTask
  | InitialSoundPictureMatchTask;
```

No answer object is stored or exported. The task relationship that code uses to validate a correct match or count is internal structured data; it is not an answer key and is not rendered on learner pages.

## 8. Teacher UI flow

The existing top-level three steps remain, but Zambia gets ECE-specific panels and language.

### 8.1 Choose

1. **Country:** Uganda or Zambia. Selecting Zambia loads only the Zambia ECE catalogue and does not mix Ugandan stages or outcomes.
2. **Section and age:** Nursery (Section A, 3–4 years) or Reception (Section B, 4–5 years).
3. **Learning area:** English Language or Pre-Mathematics and Science.
4. **Topic and sub-topic:** source-backed labels only.
5. **Competence:** only verified starter competences with implemented task kinds are selectable. Show exact competence, exact expected standard, source pages and any facet limitation.
6. **Pack focus:** choose one supported task emphasis when a competence has several activities, such as count and circle, trace, or match. Defaults form a valid pack.
7. **Local setting (optional):** one short teacher line about familiar surroundings, with a warning not to enter learner names or private details.

The primary button is **Create activity pack**. In mock mode, a persistent banner says **Demo content — not from live Muse** before the teacher generates.

### 8.2 Review and edit

Use four labelled sections matching the printed files: Teacher card, Learner sheet, Observation checklist, Parent take-home.

The teacher may:

- edit the pack title, read-aloud story, spoken prompts and parent wording;
- choose supported local materials or icons from reviewed lists;
- change structured counts, numerals or operations only through bounded controls that immediately rerun checks;
- reorder supported tasks where the age layout still fits;
- switch low-ink preview on or off;
- restore prepared wording or request a new Muse version for a text slot;
- add a private-to-print teacher note that is not sent to Muse.

The teacher may not edit:

- competence ID, printed/canonical code, hierarchy, age mapping, exact competence or source pages;
- exact expected-standard wording;
- observation-level definitions;
- raw SVG paths, answer relationships or arbitrary denominations.

Every text field displays its provenance. An edit changes its label to **Edited by you** and clears review sign-off. A failed generation, check or export retains the current pack and edits. At 360 px, parts are stacked and preview opens as a separate view; desktop may show editor and A4 preview side by side. All controls work by keyboard with visible focus and 44 px touch targets.

### 8.3 Export

The export checklist says:

- task data and range checks passed;
- teacher has read safety and manual-observation notes;
- teacher has reviewed the story, prompts, pictures and local suitability;
- no private learner information was entered;
- the pack practises the stated facet and does not claim full coverage where limited.

Provide four previews and four downloads:

- **Download teacher activity card**
- **Download learner picture sheet**
- **Download observation checklist**
- **Download parent take-home page**

There is no “answer key” download. Preview and export use the same ECE renderer and validated pack data. Each disabled download explains why it is blocked.

## 9. Fully written example pack

### 9.1 Catalogue context

- **Pack title:** Counting fruit in Chipata
- **Section:** A — Nursery, 3–4 years
- **Learning area:** Pre-Mathematics and Science
- **Topic:** `0.1.1` — EXPLORING MY WORLD
- **Sub-topic:** `0.1.1.2` — Numbering things
- **Specific competence:** `0.1.1.2.1` — **Recognise numbers.**
- **Syllabus expected standard:** **Numbers 1-10 recognised correctly**
- **Source pages:** physical 38–39; printed 31–32
- **Pack facet:** oral counting `1 - 10`; picture counting, numeral matching and tracing `1-5`. One pack observation must not be presented as proof that every part of the expected standard has been mastered.

### 9.2 Teacher activity card

**Purpose**

Learners count aloud from 1 to 10, count groups of 1 to 5 objects, choose the matching numeral and trace numerals 1 to 5.

**Materials from the local environment**

- five clean bottle tops;
- five stones or beans that are too large to swallow;
- teacher-made numeral cards 1, 2, 3, 4 and 5;
- one learner picture sheet and one crayon or thick pencil per learner.

**Safety**

Use objects too large to swallow. Keep bottle tops and stones under adult supervision. Replace loose objects with large picture cards where a learner may mouth objects.

**Preparation**

1. Put the numeral cards in order.
2. Make groups of one to five bottle tops.
3. Check that every learner sheet is clear in black and white.

**Read aloud — Written by Muse in this example**

> Chileshe and Tandi are at a fruit stall in Chipata. They are helping to put oranges into small baskets. Each basket has a numeral card. Chileshe touches each orange while counting. Tandi checks the card beside the basket. They work together so each group matches its numeral. Can we help them count?

Chileshe and Tandi are fictional. Chipata is used only as a setting; the story makes no claim about a real person or business.

**What to say**

1. “Let us count aloud together from 1 to 10.”
2. “Touch each orange once. How many oranges can you see?”
3. “Circle the numeral that matches the group.”
4. “Start on the left. Draw a line to the group that matches each numeral.”
5. “Trace each numeral slowly from the start dot.”

In the model contract, `1`, `10`, the object and each action are locked task tokens. Muse writes the surrounding natural language but cannot choose or change them.

**Steps**

1. **I do:** show one group of bottle tops. Touch each object once while counting. Place the matching numeral card beside it.
2. **We do:** count a new group together and invite learners to choose its card.
3. **You do with objects:** give a learner a group of up to five safe objects and ask for the matching card.
4. **You do on paper:** read each picture-sheet instruction aloud. Do not point to the correct choice.
5. Observe the learner’s counting, matching and tracing. Record one level per indicator on the separate checklist.

**How this links to the competence**

The oral routine uses the source range `1 - 10`. The object, picture, matching and tracing tasks use the source teaching limit `1-5`. The sheet supports recognition; the teacher’s observation of handling and speech is equally important.

### 9.3 Learner picture sheet

The printed sheet contains only the action pictogram/word, drawings, numerals and trace paths below. It does not print this explanatory prose.

**Band 1 — Count / Circle**

- Two large orange outlines; choices `1  2  3`.
- Four large orange outlines; choices `3  4  5`.
- Five large orange outlines; choices `4  5  1`.

The learner circles one numeral in each row. Nothing is pre-circled.

**Band 2 — Match**

- Left column: `1`, `3`, `5`.
- Right column, deliberately shuffled: a group of three mango outlines; a group of five bottle-top outlines; one cup outline.
- Empty line corridors run from left to right. No answer lines are pre-drawn.

**Band 3 — Trace**

- One large solid exemplar followed by two dotted forms for each numeral `1`, `2`, `3`, `4`, `5`.
- Each dotted form has one start dot and enough space for a broad crayon line.

### 9.4 Structured activity data

```ts
{
  oralRange: { min: 1, max: 10 },
  tasks: [
    {
      id: 'count-fruit', kind: 'count-and-circle',
      groups: [
        { iconKey: 'orange-outline', shownCount: 2, choices: [1, 2, 3], correctNumeral: 2 },
        { iconKey: 'orange-outline', shownCount: 4, choices: [3, 4, 5], correctNumeral: 4 },
        { iconKey: 'orange-outline', shownCount: 5, choices: [4, 5, 1], correctNumeral: 5 }
      ],
      writtenNumeralRange: { min: 1, max: 5 }
    },
    {
      id: 'match-groups', kind: 'match-left-to-right', direction: 'left-to-right',
      pairs: [
        { pairId: 'one', left: { numeral: 1 }, right: { iconKey: 'cup-outline', count: 1 } },
        { pairId: 'three', left: { numeral: 3 }, right: { iconKey: 'mango-outline', count: 3 } },
        { pairId: 'five', left: { numeral: 5 }, right: { iconKey: 'bottle-top-outline', count: 5 } }
      ],
      rightOrder: ['three', 'five', 'one']
    },
    {
      id: 'trace-one-to-five', kind: 'trace-number',
      numerals: [1, 2, 3, 4, 5], traceGlyphKey: 'andika-numeral-dotted-v1',
      repetitions: 2, startDot: true, practiceBoxes: false
    }
  ]
}
```

### 9.5 Checks this example must pass

- Competence ID resolves to Section A `0.1.1.2.1` and its task allow-list.
- Oral range is exactly within `1 - 10`; picture and written numeral values are within `1-5`.
- The three object groups render exactly 2, 4 and 5 oranges.
- Each choice set contains its stored correct numeral exactly once and has no duplicate.
- The match task is bijective; `rightOrder` is a valid shuffled permutation.
- The one-, three- and five-object groups contain exactly their stored counts.
- Every trace numeral resolves to the reviewed numeral SVG and has the required start dot, size and spacing.
- Learner-sheet text is limited to approved action words and numerals.
- No learner page contains teacher notes, expected standard, checklist content or correct markings.
- Story and prompts contain the required fictional names and Chipata, preserve every locked token, contain no unknown number, and ask for no personal information.
- The exact standard is present on the observation checklist without alteration.
- No marks, scores, totals or answer-key export exist.

### 9.6 Observation checklist

**Specific competence:** `0.1.1.2.1` — Recognise numbers.

**Syllabus expected standard:** **Numbers 1-10 recognised correctly**

**Pack limitation:** This observation samples oral counting 1–10 and picture/numeral work 1–5. Repeat observations are needed before making a broader judgement.

| Learner | Counts aloud from 1 to 10 | Counts a group of 1–5 objects | Matches a 1–5 group to its numeral | Traces numerals 1–5 from the template | Notes |
|---|---|---|---|---|---|
|  | N / H / I | N / H / I | N / H / I | N / H / I |  |
|  | N / H / I | N / H / I | N / H / I | N / H / I |  |
|  | N / H / I | N / H / I | N / H / I | N / H / I |  |

The actual printed checklist provides 12 blank rows and the full N/H/I legend. It does not calculate a total.

### 9.7 Parent take-home page

**Title:** Count safe objects at home

**Purpose:** Help your child recognise small groups and match them to numerals.

**You need:** up to five safe, large objects such as spoons, cups or bottle tops, plus the printed numeral strip `1 2 3 4 5`.

1. Put between 1 and 5 objects on a cloth or table.
2. Ask your child to touch and count each object.
3. Ask your child to point to the numeral that shows how many objects there are. Change the group and try again twice.

**Safety:** Stay with the child. Do not use small objects if the child may put them in their mouth.

**Feedback:** I noticed that my child… ______________________________________________

Parent/caregiver initial: ____________________  Date: ____________________

No response is uploaded or stored by SomaPath.

## 10. Out of scope and risks

### 10.1 Out of scope for the starter build

- English Listening and Speaking records that remain labelled “Markdown only, not checked”; they require complete rendered-PDF row verification before use.
- Science-specific packs such as shadows, sinking/floating and mixtures. They need separate safety, materials and observation design.
- Zambian Languages and Creative and Technology Studies.
- Learner login, digital learner completion, camera assessment, automatic handwriting/image marking or storage of observations.
- Marks, scores, pass/fail labels, Uganda-style answer keys or Situation of Integration rubrics.
- AI-generated pictures or diagrams.
- Translation beyond English.

### 10.2 Known risks

- **Rights:** the supplied syllabus states all rights reserved and has no supplied source URL or redistribution permission. Legal/product review must decide how much official wording may appear in a distributed pack. The design minimises reproduction but still needs the exact competence and expected standard on teacher pages.
- **Currency imagery:** current denominations are verified, but permission and anti-counterfeit rules for reproducing official banknote/coin artwork are unresolved. Use schematic icons until cleared.
- **Currency change:** denomination data is time-sensitive and needs a source date/version. It must not live as unreviewed prompt prose.
- **Broad competences:** one sheet may cover only one facet. The UI, checklist and PDF must state the limitation and avoid a full-coverage claim.
- **Cultural recognition:** icons, fictional names, household materials and spoken picture labels need review by Zambian ECE teachers across more than one region.
- **English exposure:** a picture label that seems obvious to an author may be unfamiliar or named differently. Teacher narration and reviewed vocabulary are required.
- **Fine-motor variation:** tracing precision varies at ages 3–5. Observation descriptors must record support, not penalise a developing grip or disability.
- **Print quality:** basic printers may distort pale dotted paths or small coin detail. Render tests must include greyscale and low-resolution printing.
- **Privacy:** paper checklists may contain learner names after printing; the application must not receive, save or send them to Muse.
- **Model limits:** text checks cannot prove cultural suitability, warmth or teaching quality. Teacher review remains mandatory.

## 11. Stage 3 build plan

The smallest safe build is one end-to-end mock pack for `0.1.1.2.1`, followed by the remaining starter task types. No live paid call is needed for routine work.

### Step 1 — strict Zambia ECE contracts and starter catalogue

Add:

- `shared/src/zambia-ece.ts` — catalogue, pack, authored-text and discriminated task schemas;
- `shared/src/zambia-ece-checks.ts` — pure range, count, mapping, denomination, text and pack-part checks;
- `shared/src/zambia-ece.test.ts` and `shared/src/zambia-ece-checks.test.ts`;
- `backend/data/curriculum/zm-ece-2024.json` — only the eight reviewed starter competences, with exact source and correction metadata.

Change `shared/src/index.ts` only to export the new contracts. Reuse atomic country/language/provider types. Do not change `WorkbookSchema` yet.

### Step 2 — deterministic prepared pack and icons

Add:

- `backend/src/content/zambia-ece/builder.ts`;
- `backend/src/content/zambia-ece/bank.ts`;
- `shared/src/zambia-ece-icons.ts` or an equivalent shared visual specification;
- reviewed SVG components for browser and PDF rendering.

Build a valid prepared `0.1.1.2.1` pack in mock mode. Then add match, trace-pattern, picture-operation, shape and initial-sound tasks. Add money last after currency-image review.

### Step 3 — separate generation service and model contract

Add:

- `backend/src/services/generate-zambia-ece-pack.ts`;
- `backend/src/adapters/model-client/zambia-ece-authoring.ts`;
- fake-transport tests for accepted, malformed, unsafe and rejected text;
- a provider method dedicated to ECE text slots rather than returning `WorkbookDraft`.

The prepared pack is checked before the model call and checked again after text is attached. Mock mode returns checked fixtures. No automatic retry or silent repair.

### Step 4 — ECE PDF renderer

Add:

- `backend/src/adapters/pdf/zambia-ece-document.tsx`;
- one component per page role;
- a Zambia ECE PDF input/renderer interface;
- self-hosted Andika and Atkinson font assets after licence and render testing.

Add preview/export endpoints with an ECE part enum: `teacher-card`, `learner-sheet`, `observation-checklist`, `parent-take-home`. Keep the Uganda student/answer-key endpoint contract unchanged.

### Step 5 — three-step ECE UI

Add an ECE route/feature boundary, for example `frontend/src/features/zambia-ece/`, containing country/section selection, four-part review and four-part export. Reuse generic panel, focus, error and Blob-download helpers where their types are not workbook-specific. Do not add ECE conditions throughout Uganda question components.

### Step 6 — required tests and review artefacts

Tests must cover:

- exact starter IDs, printed/canonical code handling and age labels;
- every minimum/maximum range, including sum 5, difference 4, Section A `1-5`/`1 - 10`, Section B `1-20`/`1-10`, K5 and K10;
- object/SVG instance count equality;
- invalid match permutations, missing answers and out-of-range distractors;
- current denomination/form registry and money totals;
- no unauthorised text on learner sheets;
- exact expected-standard presence and absence of marks/scores;
- strict Muse fields, tokens, place/name retention, British spelling, privacy and safety rejection;
- visible prepared fallback and demo labels;
- teacher edits retained after model/export failure;
- separate A4 PDFs with no teacher/checklist leakage into learner or parent pages;
- rendered-page clipping, greyscale, low-ink, 360 px, 200% zoom and keyboard-only flow.

Before Stage 3 is accepted, render all four example PDFs and inspect them visually at A4 size. The reviewer should compare the competence and expected standard with the Stage 1 source records and check every pictured count by hand.

## 12. Open questions for approval

These do not reopen the agreed scope, ages, codes, spelling or observation-only assessment:

1. Should Stage 3 ship four separate downloads only, or also offer one optional ZIP containing the four unchanged PDFs?
2. Is a 12-learner landscape observation grid the preferred default, or should the first build use one portrait checklist per learner?
3. Should checklist indicators remain locked and task-derived, or may a teacher edit their wording while the exact expected standard stays locked?
4. Should the parent page request only the feedback line, or also keep the optional caregiver initial/date fields shown in the example?
5. Is schematic currency imagery acceptable for the first build, pending permission to use official Bank of Zambia images?
6. Which fictional Zambian names, picture labels and local objects should be in the reviewed starter allow-lists?
7. Should Muse provenance appear only in the UI and teacher card, as recommended, or also in a small footer on the parent page?
8. What distribution permission has been obtained for reproducing exact syllabus competence and expected-standard wording in exported packs?

Stage 3 begins only after these design choices and the worked example are reviewed.

## 13. Stage 2 review amendments (approved 2026-10-27)

These amendments take precedence over earlier sections where they differ. See the Stage 2 review decisions in `docs/decisions.md`.

1. **Muse proposes the scene (§6).** Add a structured `scene` to the Muse response: setting (approved place), objects chosen from the icon allow-list, and the counts, groups and pairs for each task, all within the competence limits. Code checks every value before rendering. A refused scene keeps the prepared scene and is labelled "Prepared scene — Muse version rejected: [reason]". Muse never writes competences, standards, codes, checklist indicators or IDs.
2. **Nursery load (§3.2, §4, §9).** A Section A learner sheet has at most two task bands and about six learner responses. The §9 example must be reduced accordingly (for example, count-and-circle plus tracing 1–3, or count plus match).
3. **Currency (§4.8).** The registry records the Heritage Series and earlier denominations that remain legal tender, with source and check date.
4. **Catalogue registration (§11 Step 1).** Register `zm-ece-2024` in `backend/data/curriculum/curricula.json`.
5. **Open questions (§12).** Questions 1–7 are answered in `docs/decisions.md`. Question 8 is answered provisionally: exact wording with a source reference for the hackathon demo, with permission to be settled before public release.
