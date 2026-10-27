# English item types and how code can check them

**Status:** design proposal for SomaPath's teacher-facing workbook studio. This is not an NCDC specification and does not claim that generated material is an official examination paper.

## Evidence and design boundary

The design follows the English catalogue and paper-style study produced by Jobs 1 and 2, the English syllabus, and the NCDC *Senior One/Senior Two English Language Sample Assessment Items* (2022). I reviewed the rendered sample pages as well as extracted text. The sample itself says it supplies examples to guide teachers setting other items for an integrated end-of-year paper; it is not a complete paper. Its teacher guidance describes Paper One as functional and creative writing, and Paper Two as grammar, comprehension and summary. The sample gives a maximum of three minutes for a short response and 40 minutes for an extended response within a two-hour paper, but those are features of this example, not defaults for every generated worksheet.

Observed examples:

- S1 short responses: give an antonym for an underlined word without changing meaning; punctuate an unpunctuated sentence.
- S1 extended response: write a formal letter to a head teacher in a transfer-school situation.
- S2 short responses: join two sentences using a supplied structure; state the meaning difference between two statements.
- S2 extended response: write a narrative from a supplied situation and title. The sample's situation includes a robbery; SomaPath should create new, age-appropriate situations and need not reproduce that scenario.

The sample's writing grids use relevance, accuracy, coherency and language, with detailed descriptors. The visible grids repeat features across criteria and add an undefined “excellence” point to the total. Treat them as evidence that analytic guidance is useful, not as a rubric to copy. Job 2 found no complete official past paper for these classes in the available sources and no S3/S4 sample paper. Therefore, do not label these items “exam-style” or infer unseen paper conventions.

## Design principles

1. **Curriculum data is authoritative.** Store `objectiveId`, class, topic, exact syllabus text and source/page on the server from the curriculum catalogue. Muse may receive the selected objective as context, but cannot invent, paraphrase or return curriculum IDs as trusted data. Preserve exact outcome wording in its own curriculum record.
2. **Muse drafts language; code checks contracts.** Treat every model response as untrusted. Use strict schemas, reject unknown fields, validate ranges and cross-field constraints, and reject invalid generated objects. Do not silently repair an item or ask code to infer missing curriculum facts.
3. **A structurally valid key is not a correct key.** Code can verify membership, exact string matches, arithmetic-free constraints, and passage quotations. It cannot establish that a paraphrase is faithful, a distractor is fair, a literary response is good, or a generated answer key is semantically correct. Those need curated accepted answers or teacher review.
4. **Keep student material and teacher material separate.** Prompts/passages go to the student workbook. Answer keys, evidence spans, marking guidance and review flags go to the teacher guide. Do not let an answer or rubric leak into a student-facing prompt.
5. **Keep English checks distinct from maths checks.** Reuse the maths pattern of “Muse writes, code checks” and strict discriminated schemas, but do not assume English answers can be calculated. The current `QuestionSchema` has an `open` question with a textual `assessmentGuide`; structured English types will require a later schema change. The current integration section already has support, resources and a four-criterion rubric shape. This document proposes interfaces only; it changes no code.
6. **Original and safe content.** Ask Muse for new passages and situations, not copied textbook/past-paper passages, prompts, stories or characters. Prefer ordinary Ugandan school and community contexts without asserting factual details the item does not need. Avoid real personal data, humiliating or traumatic scenarios, stereotypes, and unnecessary gender assumptions. Similarity and unsafe-content scans can flag risk but cannot certify originality or suitability; a teacher reviews flagged and sampled content.

## Common authoring envelope

The following is a conceptual TypeScript shape, not an implemented shared schema. Server-owned fields are deliberately outside Muse's payload.

```ts
type EnglishKind =
  | "vocabulary-in-context"
  | "sentence-edit"
  | "sentence-transformation"
  | "passage-response"
  | "functional-writing"
  | "creative-writing";

type EnglishItemRecord = {
  id: string;                  // server-generated stable ID
  classLevel: "S1" | "S2" | "S3" | "S4"; // server-selected
  objectiveId: string;         // selected catalogue record, never trusted from Muse
  kind: EnglishKind;
  prompt: string;
  studentMaterial?: string;    // short stimulus or original passage
  teacherKey?: unknown;        // type-specific; excluded from student export
  review: "needs-teacher-review" | "teacher-approved";
};
```

Each kind should have a strict schema with bounded text lengths, enumerated operations, no extra keys and required fields. Generate only one item kind per call in the first implementation, with the server setting the kind, class, selected outcome, number of items and constraints. This keeps failures local and makes validation errors diagnosable. Preserve the original model response and validation result for audit/debugging without presenting internal model details to learners.

## Item type contracts

### 1. Vocabulary in context

**Use:** meaning, synonym/antonym, topic vocabulary, or a short contextual word choice. The S1 NCDC example asks for an antonym of an underlined word. Begin with one clear operation and a single target; only offer multiple choice if the teacher requests it.

```ts
type VocabularyItem = {
  kind: "vocabulary-in-context";
  stimulus: string;                 // sentence or short original passage
  target: { text: string; spanStart: number; spanEnd: number };
  operation: "synonym" | "antonym" | "meaning-in-context";
  prompt: string;
  acceptedAnswers: string[];        // teacher-visible canonical/approved variants
};
```

**Muse writes:** a new sentence, target word, concise prompt and proposed answer variants. **Code checks:** offsets point to the exact target in the stimulus; target is non-empty; accepted-answer list is non-empty, distinct after conservative case/space normalization and within bounds; operation is allowed; no answer appears in the student prompt by accidental templating. If multiple choice is later added, require exactly one keyed option, distinct options, and a key that references an existing option. **Teacher judges:** whether the requested relation is valid in context, whether variants preserve the intended meaning, and whether distractors are plausible but unambiguous. Do not use a thesaurus lookup as proof of contextual correctness.

**Outcome mapping:** attach only an objective selected from the S1–S4 catalogue relevant to its topic. For the S1 punctuation task, the source example cites the S1 outcome “use punctuation marks appropriately(k)” (catalogue ID `UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-I`). Vocabulary questions should be linked to the vocabulary/meaning outcome actually selected for that lesson, not automatically linked to the NCDC sample's cited outcome.

### 2. Sentence editing (punctuation and capitalization)

**Use:** edit a supplied sentence for a named feature, matching the S1 sample's punctuation operation. Keep the edit target constrained; do not bundle spelling, grammar and punctuation in one item unless the outcome explicitly calls for it.

```ts
type SentenceEditItem = {
  kind: "sentence-edit";
  sourceText: string;
  operation: "punctuation" | "capitalization" | "specified-feature";
  feature?: string;                // required for specified-feature
  prompt: string;
  acceptedAnswers: string[];
  allowedNormalization: Array<"outer-space" | "repeated-space">;
};
```

**Muse writes:** an original sentence, operation, prompt and one or more proposed corrected forms. **Code checks:** operation/feature consistency; no empty sentence; answer and source limits; answer variants are unique under only the explicitly allowed normalization; required punctuation appears in the proposed form if the feature contract specifies it; unchanged words are preserved when the task requests punctuation-only editing. **Teacher judges:** whether the correction is actually correct, whether more than one valid correction exists, and whether the operation matches the outcome. For a robust hackathon demo, prefer teacher-authored or teacher-approved sentence/answer pairs. Code can compare against those approved answers exactly; it cannot validate every generated punctuation key in general.

**Outcome mapping:** exact catalogue objective selected by the teacher, for example the S1 `...AT-THE-MARKET-I` record above or S3 `UG-LS-ENG-2019-S3-T2-IDENTITY-CRISIS-I` (“use punctuation correctly: quotation marks, apostrophes and hyphens(k)”). Do not assign S3 features to S1 items merely because the item shape is shared.

### 3. Sentence transformation / meaning contrast

**Use:** combine, rewrite or compare sentences under an explicit instruction. This covers the S2 sample's supplied joining structure and “state the difference in meaning” operation. The latter is short constructed response, not automatically a closed-answer grammar drill.

```ts
type SentenceTransformationItem = {
  kind: "sentence-transformation";
  sourceText: string | [string, string];
  operation: "join-with-structure" | "rewrite-with-structure" | "explain-meaning-contrast";
  requiredStructure?: string;       // required for join/rewrite
  prompt: string;
  acceptedAnswers?: string[];       // for teacher-approved closed transformation only
  meaningPoints?: string[];         // for contrast; marking guide, not automatic key
};
```

**Muse writes:** original source sentence(s), supplied structure where required, prompt, and proposed answer or meaning points. **Code checks:** the structure is present exactly where required; the source and target have bounded lengths; answer variants are distinct; a supplied canonical accepted answer matches a server-approved transformation record if that mode is used; contrast responses have at least one teacher-facing meaning point. **Teacher judges:** grammaticality, whether meaning is retained when required, whether alternative valid forms exist, and whether an explanation is accurate. A generated list of meaning points is a suggested marking guide, never a machine-verified truth. Do not claim semantic equivalence from string similarity.

**Outcome mapping:** use the exact selected grammar outcome. The S2 NCDC sample points to the S2 outcome for joining ideas and to the outcome on the difference between “used to” and “be used to”; the S3 catalogue includes `UG-LS-ENG-2019-S3-T1-CHILDHOOD-MEMORIES-B` for correct habitual-past use. The official objective ID and full wording must come from the curriculum catalogue, not from Muse.

### 4. Passage response (comprehension and summary)

**Use:** original short passage with literal retrieval, inference or evidence-based response; summary is a distinct task with its own criteria. A passage should be authored once and questions should refer to it by stable local ID.

```ts
type PassageResponseItem = {
  kind: "passage-response";
  passageId: string;
  passage: string;                  // original, not copied source text
  operation: "retrieve" | "infer" | "summarize";
  prompt: string;
  evidenceQuote?: string;           // exact contiguous span in passage
  keyPoints?: string[];             // teacher-visible guide; required for summary
  acceptedAnswers?: string[];       // optional, only for closed/literal response
  maxWords?: number;                // teacher-set constraint; no global default
};
```

**Muse writes:** passage, questions, evidence quote, answer suggestions and summary key points. **Code checks:** passage/question length bounds; `evidenceQuote` is an exact substring of the passage; referenced passage exists; summary has key points; configured word limit is a positive bounded integer; no passage or answer is duplicated into the wrong export. For literal items with a teacher-approved key, compare normalized answers against the approved list. **Teacher judges:** whether the evidence supports the answer, whether inference is fair, whether the passage is age-appropriate and original, whether summary points are complete, and whether a learner's paraphrase merits credit. Quote containment is only a traceability check; a quoted span may be irrelevant or insufficient. Do not automatically grade summaries or open comprehension responses by keyword coverage.

**Outcome mapping:** attach a reading/comprehension or summary outcome from the selected class/topic. Relevant catalogue examples include S1 “summarize printed materials (s)” (`UG-LS-ENG-2019-S1-T1-FINDING-INFORMATION-E`) and S2 “know the general principles of summary writing (k, gs)” (`UG-LS-ENG-2019-S2-T3-LEISURE-G`). Verify the exact source record before attaching.

### 5. Functional writing

**Use:** a bounded real-world product with a clear audience and purpose: letter, email, notice, report, invitation, application, minutes or another product supported by the selected outcome. Keep role, audience, purpose, register and product explicit. The NCDC S1 example is a formal letter; the syllabus provides progression to formal/business letters and job applications in later classes.

```ts
type FunctionalWritingItem = {
  kind: "functional-writing";
  situation: string;
  product: "formal-letter" | "informal-letter" | "email" | "notice" |
           "report" | "invitation" | "minutes" | "application" | "other";
  role: string;
  audience: string;
  purpose: string;
  register: "formal" | "neutral" | "informal";
  requiredContent: string[];
  wordRange?: { min: number; max: number }; // teacher-selected, optional
  rubric: EnglishRubric;
};
```

**Muse writes:** a fresh situation and prompt-specific details; it may suggest a rubric, but the application should choose an approved rubric template. **Code checks:** product/register compatibility rules (e.g. formal application cannot be marked informal); non-empty role/audience/purpose; non-empty, bounded required-content list; `min <= max` and sensible configured bounds; rubric structure and mark totals; no leaked teacher-only rubric in learner prompt. **Teacher judges:** whether the product fits the situation and outcome, whether required content is appropriate, and the learner's meaning, organization, format, register and language. Do not attempt automatic prose scoring for the first release.

**Outcome mapping examples:** S1 formal-letter format `UG-LS-ENG-2019-S1-T3-TRAVEL-Q`; S3 formal letter `UG-LS-ENG-2019-S3-T3-BANKING-MONEY-M`; S4 CV and application `UG-LS-ENG-2019-S4-T2-APPLYING-FOR-A-JOB-C`. Each prompt must use the selected class's exact outcome wording; these examples illustrate progression, not interchangeable targets.

### 6. Creative writing

**Use:** narrative, diary, autobiography, poem, review or other creative product when supported by the class/topic outcome. Supply a clear task, intended form, point of view or role when needed, and any required content/features. Do not turn a creative prompt into a checklist of arbitrary language features.

```ts
type CreativeWritingItem = {
  kind: "creative-writing";
  genre: "narrative" | "diary" | "autobiography" | "poem" | "review" | "other";
  situation: string;
  title?: string;
  pointOfView?: string;
  requiredFeatures?: string[];
  wordRange?: { min: number; max: number };
  rubric: EnglishRubric;
};
```

**Muse writes:** new age-appropriate prompts and optional titles. **Code checks:** genre is allowed by the selected configuration; a required situation exists; title and point-of-view constraints are honored when specified; range and rubric totals are valid; prompts do not request harmful, humiliating or personally identifying content. **Teacher judges:** relevance, development, organization, voice, audience/genre fit and language. Do not score originality by a feature counter, infer learner intent, or automatically mark open prose.

## Rubrics, marking guides and answer keys

For open writing, use a transparent analytic rubric that separates the dimensions and avoids double-counting. A proposal is:

```ts
type EnglishRubric = {
  version: string;
  criteria: Array<{
    id: string;
    name: string;
    marks: number;                 // bounded integer; criterion-specific
    descriptors: Array<{ level: string; description: string }>;
  }>;
};
```

Possible criteria (configure by task and class; not official NCDC criteria):

- **Task and content:** addresses the prompt and includes relevant required content.
- **Organization:** ideas are ordered and connected in a way that suits the form.
- **Audience, purpose and form:** uses an appropriate product structure and register.
- **Language:** meaning is clear and vocabulary, grammar, spelling and punctuation are appropriate to the taught level.

Rubric wording and mark totals are teacher-approved, versioned and visible before learners respond. A fixed four-criterion `C1`–`C4` shape in the existing workbook integration type may be reused internally only if the criteria are explicitly named and explained; those codes carry no English meaning by themselves. For short constructed responses, provide a type-specific guide (accepted answers, meaning points or evidence), with partial credit rules explicit. Keep exact-answer checks for controlled, teacher-approved closed items. Never treat a model-authored answer key as independent verification.

The NCDC sample grids should not be copied into a default rubric: they have overlapping descriptors and an extra “excellence” point not included in the stated total. Do not score handwriting, use an undefined bonus, or award marks for a feature unrelated to the outcome. A teacher must be able to edit scoring before export.

## Validation pipeline

1. The teacher selects class, objective, item kind, and any constraints. Server loads the exact curriculum record and item-kind configuration.
2. Muse receives a minimal prompt with original-content instruction, class/outcome context and JSON schema. It is asked to draft only the fields for that kind; no arbitrary IDs, source citations, marks, or trusted curriculum metadata.
3. Parse strict schema and reject malformed JSON, unknown keys, wrong kind, invalid lengths, missing fields or counts. Do not repair values silently.
4. Run deterministic cross-field checks: references, spans, answer membership, exact passage quotation, rubric totals, operation-specific requirements and student/teacher export separation.
5. Apply heuristic safety/originality checks and flag uncertain results. These checks support review; they do not certify suitability or copyright status.
6. Require teacher review for generated keys, constructed-response guides, passages and all open writing prompts/rubrics. Store approval state. Only teacher-approved items enter a printable workbook; teacher may edit or reject.
7. Produce learner pages without keys and teacher pages with accepted answers, evidence, rubric, outcome ID/source reference and review status. Keep mark totals consistent in code, but teacher decides whether the scoring itself is pedagogically sound.

## Recommended first hackathon slice

Build these four, with constrained scope:

1. **Sentence editing (punctuation):** directly evidenced by S1 sample and a syllabus outcome; deterministic comparison is straightforward when teachers approve the source/canonical answer pair.
2. **Sentence transformation:** directly evidenced by S2 sample (join with supplied structure and explain a meaning contrast); showcases one closed, answer-bank mode and one teacher-marked constructed response.
3. **Functional writing:** the S1 formal letter pattern is explicit and the later syllabus offers a clear progression. It demonstrates the workbook's value while keeping assessment teacher-led through a transparent rubric.
4. **Creative writing:** the S2 narrative is directly evidenced and complements functional writing. Keep prompts original and safe; teacher judges prose rather than an automatic score.

These span short responses and extended writing while exercising distinct validation boundaries. For the hackathon, keep the vocabulary item as a small optional variation of sentence editing, not a fifth independent pipeline. Defer generated comprehension passages, summaries and automatic marking until passage provenance, evidence selection, and teacher review UX are settled. If implementation capacity allows only three, defer creative writing because a minimally useful writing/rubric review path can be demonstrated first with functional writing; the NCDC sample still supports bringing it into the next slice.

## Open questions for the lead developer

1. Should English structured item kinds extend the shared `QuestionSchema`, or should v1 store an English-specific payload beside the current `open` question to avoid widening the maths question union?
2. Does the hackathon need only teacher-approved answer banks for machine-checkable short responses, or may Muse-proposed keys be displayed as unverified suggestions? Recommendation: unverified suggestions must not be used for auto-marking or exported as trusted keys before teacher approval.
3. Which rubric representation should be canonical for English: the integration `C1`–`C4` shape with explicit names, or a separate criterion/descriptor schema that supports varied writing tasks? Recommendation: keep explicit names and descriptors in the data even if the renderer maps them onto four display columns.
4. Who owns the approved class-specific item configuration (allowed genres, word ranges, mark bands and review requirements), and where is teacher approval recorded?
5. Should a teacher be allowed to set time/word limits freely, or should these remain unset unless supported by the selected assignment or an identified source? There is no basis here for universal defaults.

## Source files reviewed

- `docs/curriculum/ENGLISH-CATALOGUE.md` and `docs/curriculum/ENGLISH-PAPER-STYLE.md` from their respective job branches.
- `docs/curriculum/sources/uganda/lower-secondary/english/ENGLISH_SYLLABUS_compressed.pdf` and its catalogue records.
- `docs/curriculum/sources/uganda/lower-secondary/english/ncdc-english-sample-assessment-items-s1-s2-2022.pdf` (rendered pages reviewed).
- `backend/src/adapters/model-client/item-authoring.ts`.
- `shared/src/s3b-tasks.ts` and `shared/src/workbook.ts`.
- `docs/decisions.md`, “Muse writes, code checks”.
