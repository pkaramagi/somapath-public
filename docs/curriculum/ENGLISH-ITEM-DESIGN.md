# English item design after the first built slice

**Status:** implementation specification and gap review, updated 2026-10-27. It describes SomaPath practice and a possible named UNEB sample preset; it is not an NCDC or UNEB specification and does not make generated workbooks official papers.

## 1. Evidence and authority

This revision compares the implemented English slice with:

1. the official UNEB 112/1 English Language sample paper and scoring guide for 2024;
2. the official NCDC S1-S2 sample assessment items and English syllabus;
3. the readable S1-S4 school papers and guides studied in docs/curriculum/ENGLISH-PAPER-STYLE.md; and
4. the current schemas, prepared bank, builder, Muse contract, validation and PDF rendering.

The syllabus alone establishes learning outcomes. Papers establish assessment patterns, not new outcomes. School papers show familiar practice but do not establish an official blueprint. The 2025 UNEB Paper 1 scan and the S1-S3 holiday-package scans were not read because they have no Markdown copies.

Third-party paper text must never be copied into prompts, passages, bank entries or model examples. Scores are proposals unless an identified preset deliberately reproduces a verified official scoring guide.

## 2. What is built

The first slice supports nine verified outcomes through four broad kinds.

| Class | Implemented outcomes | Built kind |
|---|---|---|
| S1 | punctuation; conjunctions; formal letter | punctuation, transform, functional |
| S2 | reported speech; relative clauses | transform |
| S3 | habitual past; quotation marks/apostrophes/hyphens; integrity composition | transform, punctuation, creative |
| S4 | letter of application and CV | functional |

The implementation path is:

- shared/src/english.ts maps the nine outcome IDs to a kind and permitted focus, and supplies punctuationProblem, transformProblem, writingProblem and commonProblems.
- backend/src/content/english/bank-types.ts and bank.ts hold prepared teaching notes, short items, proposed keys and writing tasks.
- backend/src/content/english/builder.ts turns every English response into the generic open question shape. It appends a warning that keys and scores are proposals.
- backend/src/adapters/model-client/english-authoring.ts lets Muse replace short-response and extended-writing items. Guided practice and the Situation of Integration remain prepared.
- shared/src/workbook.ts, shared/src/scoring.ts and shared/src/workbook-checks.ts provide the generic open-question, score and manual-assessment behavior.
- backend/src/adapters/pdf/sections.tsx prints student tasks separately from answer guidance.

### What matches the papers

- Punctuation, sentence joining, reported speech, relative clauses, habitual past and functional/creative writing are recognisable paper operations.
- Prepared items give a concise command and accept more than one answer where the bank anticipates genuine variation.
- Writing situations usually identify a communicative reason and use ordinary Ugandan school or community settings.
- Teacher keys are separated from student PDFs, open responses are marked manually, and generated keys are labelled as proposals.
- Muse receives server-selected class, topic and outcome context and cannot replace curriculum IDs.
- Strict JSON shapes, exact item counts, fixed IDs, broad length bounds and keep-prepared-on-failure behavior are sound foundations.

### What the built checks actually prove

The current validators are useful, but their claims must stay narrow.

- punctuationProblem proves that the source has no selected punctuation, the answer keeps the same lower-cased word sequence, begins with a capital and ends with a terminal mark. It does not prove that internal punctuation, proper-name capitalization or every acceptable variant is correct.
- transformProblem proves that a cue string occurs, that the answer is approximately one sentence, that at least 60% of selected content words remain and that it is not merely one unchanged source. It does not prove grammaticality or preservation of meaning. It can miss negation, changed agency, reordered relationships and misuse of the cue.
- writingProblem proves a broad class-level word range, two to six required points, a minimum situation length and a small banned-word check. It does not prove product, audience, purpose, register, factual accuracy, originality or outcome alignment.
- commonProblems rejects a short list of gendered titles and unsafe terms. The authoring prompt also forbids real people, brands and organisations, but code does not check those requirements.
- functional and creative short items have only prompt and guide strings. Muse writes both and code checks only shape and the small safety list; there is no independent correctness check.

The UI and PDF must therefore say “structurally checked draft” rather than implying that English content or keys have been verified.

## 3. Comparison with the real papers

### Coverage and paper shape

| Evidence from papers | Built slice | Assessment |
|---|---|---|
| Reading comprehension occurs throughout S1-S4 and is compulsory in the official S4 Paper 1 sample. | No passage, evidence-span or reading-question type. | Major missing family. |
| Summary is proposed in NCDC S1-S2 Paper Two and compulsory in the official S4 sample. | No summary type, focus, idea set, exclusion rules, word counter or rough/fair-copy layout. | Major missing family. |
| Grammar and vocabulary use fill-ins, controlled rewrites, punctuation and meaning in context. | Punctuation and three transformation families exist; cloze, vocabulary in context, meaning contrast and many rewrite operations do not. | Useful but narrow. |
| Writing tasks state situation, role, audience, purpose and product; the official S4 guide can accept several products for one situation. | WritingTask has title, situation, task, requiredContent and words only. Product, role, audience, purpose, register and allowed alternatives are embedded in prose, if present. | Cannot validate prompt/rubric compatibility. |
| Competency-era papers use Item and Task and give explicit compulsory/choice rules. | The workbook uses guided, short, extended and integration sections. Short instructions always say answer all; there is no paper-level choice or response-location model. | Appropriate for practice, not paper assembly. |
| S4 Paper 1 has four items: summary and comprehension compulsory, then one of two writing tasks; three responses in two hours. | No English paper preset or choice rule. | Do not call current output exam-style. |

### Scores and rubrics

The current extended-writing rubric is always 15 proposed scores:

- task and content: 4;
- organisation: 3;
- format/register or development/voice: 3; and
- language: 5.

This is a reasonable classroom proposal, but it is not the official S4 sample guide. The S4 guide totals 11: Format 3, Content 3, then one each for Spelling, Tense, Punctuation, Sentence construction and Vocabulary/Register. The official sample also gives 3 for summary and 6 for six comprehension tasks.

The current punctuation and transformation questions receive two proposed scores each. The NCDC sample gives one score to tightly controlled responses. Either allocation can be used for practice, but the two-score version must not be presented as source-derived.

The English Situation of Integration is more problematic. It uses the shared C1-C4 rubric worth 3, 3, 3 and 1 and labels C4 “Excellence”. The student PDF says every such task is assessed by these four criteria, while the answer key says the shape and scores follow an NCDC S1 prototype guide. That is not the English writing grid observed in the official NCDC sample, and the undefined excellence bonus in that sample should not be automated. English should not inherit this claim.

Required rubric profiles:

~~~ts
type EnglishScoringProfile =
  | { id: "practice-analytic-v2"; status: "proposal"; criteria: EnglishCriterion[] }
  | { id: "uneb-2024-p1-summary"; status: "official-sample"; total: 3 }
  | { id: "uneb-2024-p1-comprehension"; status: "official-sample"; total: 6 }
  | { id: "uneb-2024-p1-writing"; status: "official-sample"; total: 11 };

type EnglishCriterion = {
  id: string;
  label: string;
  maxScore: number;
  evidence: string[];
  teacherJudgement: boolean;
};
~~~

For ordinary practice, the analytic profile should separate task fulfilment, product/format, content/organisation, register, sentence control, vocabulary, spelling and punctuation. The UI may group these visually, but data must not hide distinct judgements or count the same feature repeatedly. For the named UNEB 2024 sample preset, reproduce only its verified categories and caps. Do not generalise that 11-score profile to S1-S3 or to S4 Paper 2.

### Length evidence

| Class | Current validator | Prepared writing tasks | Paper evidence |
|---|---:|---:|---|
| S1 | 80-250 words | 80-200 | Readable passages are about 111-320 words. The official NCDC examples do not establish one universal writing range. |
| S2 | 100-300 | 100-180 | Readable prose/poem examples are about 117-731 words. The official examples do not establish one universal writing range. |
| S3 | 150-400 | 180-350 | Readable passages are about 339-743 words. School papers ask for 110-120 word summaries, 150-200 word dialogue and 350-400 word composition; these are not official defaults. |
| S4 | 150-450 | 250-400 | The official sample uses an approximately 438-word summary source, an approximately 728-word comprehension passage, about 100 words for the summary with a guide cap at 105, and 250-300 words for Section B writing. |

The current class-wide limits are product decisions, not source-backed class rules. A combined S4 application letter and CV is also not equivalent to a 250-300 word UNEB situational-writing response. Replace WRITING_WORDS with product/preset configuration:

~~~ts
type WordGuidance = {
  min?: number;
  max?: number;
  about?: number;
  hardMax?: number;
  basis: "teacher-set" | "product-default" | "verified-preset";
  sourceLabel?: string;
};
~~~

Passage bands should also be configurable by class, genre and purpose. The observed ranges are review evidence, not official limits. Use them to flag an unusual draft for teacher review, not to certify appropriateness.

### Instructions and printable space

The fixed writing instruction is clear for a workbook, but it is not enough for a paper preset. It does not encode Item/Task, compulsory or choice rules, answer-booklet directions, rough/fair copy, or allowed alternative products.

The PDF currently gives every extended open question six writing lines, including tasks asking for 250-400 words. This is materially misleading and unusable. A writing item needs length-aware pages or an explicit answer-booklet instruction. A summary preset needs rough and fair copy space when that mode is selected. Choice rules must appear once at section level, not be left for a teacher to infer.

## 4. Concrete implementation backlog

| Priority and gap | Concrete change | Files and checks | Affected parts |
|---|---|---|---|
| P0: writing prompts cannot be checked against the intended product | Replace WritingTask with WritingTaskV2 containing productOptions, role, audience, purpose, register, requiredContent, wordGuidance and rubricProfileId. Check that the learner-facing command names one permitted product and that the rubric matches every permitted product. | shared/src/english.ts; backend/src/content/english/bank-types.ts; bank.ts; builder.ts; english-authoring.ts | Muse, prepared bank, rubric, UI and PDF |
| P0: generated functional/creative keys are self-authored and unverified | Give controlled short items a typed operation plus curated accepted answers. If Muse supplies a guide without an independently checkable key, force reviewStatus = needs-teacher-review and never show “checked”. | shared/src/workbook.ts; shared/src/english.ts; english-authoring.ts; workbook-checks.ts | Muse, bank, key and teacher UI |
| P0: wrong rubric/source implication | Add versioned EnglishScoringProfile. Keep ordinary scoring labelled proposal; add source-specific UNEB profiles only inside the named preset. Remove the English claim that C1-C4 is the NCDC English writing shape. | builder.ts; shared/src/workbook.ts; shared/src/scoring.ts; frontend/src/features/workbook/ActivityCard.tsx; backend/src/adapters/pdf/sections.tsx | Rubric, UI and PDF |
| P0: insufficient printable response space | Render writing space from responseMode and word guidance: lined pages, rough/fair summary areas or answer-booklet direction. Never print six lines for a 250-word response. | backend/src/adapters/pdf/sections.tsx and its PDF tests | PDF |
| P1: transformation checks overclaim meaning preservation | Rename the present result to structuralCheck, add operation-specific fields and validators for subject, tense, polarity, required cue parts and forbidden duplicate pronouns. Treat semantic preservation as teacher review. | shared/src/english.ts; bank-types.ts; bank.ts; english-authoring.ts and tests | Muse, bank and key |
| P1: punctuation checks do not verify the named focus | Add requiredMarks and capitalizationTargets; check that every named feature is exercised, that source/answer token alignment is exact and that prepared accepted variants have been teacher approved. | shared/src/english.ts; bank-types.ts; bank.ts; english-authoring.ts | Muse and bank |
| P1: unsafe/original/factual rules exist mainly in prompt prose | Expand structured safety fields; check title as well as situation/task/content; reject personal-disclosure demands, real contact details and unsupported named-entity claims; add review flags for sensitive or factual content. Do not claim an automated originality guarantee. | shared/src/english.ts; english-authoring.ts; bank.test.ts; workbook-checks.ts | Muse, bank, UI warnings |
| P1: class-wide word limits masquerade as assessment evidence | Replace WRITING_WORDS with product/preset profiles and retain teacher-set mode. Validate min/max/about/hardMax relationships and display the basis. | shared/src/english.ts; builder.ts; english-authoring.ts; UI and PDF | Muse, bank, rubric and PDF |
| P1: no passage model | Add stable passage IDs, original-text provenance, word count, question references, exact evidence spans and class/purpose review bands. | shared/src/english.ts or a new shared English schema; bank-types.ts; builder.ts; english-authoring.ts | Muse, bank, key and PDF |
| P2: no paper assembly or choice rules | Add an EnglishPaperPlan with presetId, duration, sections, compulsory item IDs, choose count, response location and score profile. Keep the existing workbook plan as practice mode. | shared schema; backend builder; chooser UI; PDF heading/section renderer | UI and PDF; Muse should not set these fields |

Every row is a future code change. This Job 3 branch changes design documentation only.

## 5. Revised contracts for the existing slice

### Common envelope

Server-owned curriculum and assessment metadata must stay outside Muse's response.

~~~ts
type EnglishItemRecord<T> = {
  id: string;
  className: "Senior 1" | "Senior 2" | "Senior 3" | "Senior 4";
  objectiveId: string;
  topicId: string;
  payload: T;
  origin: "prepared" | "muse";
  structuralStatus: "passed" | "failed";
  reviewStatus: "needs-teacher-review" | "teacher-approved";
  scoringProfileId: string;
};
~~~

Muse may draft learner material and suggested teacher guidance. Code owns IDs, outcome links, allowed operations, profiles, section rules and export separation. A Muse-authored answer is never independent verification.

### Punctuation

~~~ts
type PunctuationItem = {
  kind: "punctuation";
  source: string;
  focus: Array<"capital-letter" | "full-stop" | "comma" | "question-mark" |
    "quotation-mark" | "apostrophe" | "hyphen">;
  capitalizationTargets: string[];
  acceptedAnswers: string[];
  teacherNote: string;
};
~~~

Code checks exact token preservation; no selected punctuation in source; at least one exercised feature for every focus value; valid terminal mark; exact capitalization targets; unique accepted variants; safe text. The bank test asserts the focus is allowed by the outcome. A teacher confirms punctuation correctness and whether the answer list is complete.

### Sentence transformation

~~~ts
type TransformationItem = {
  kind: "transformation";
  operation: "join" | "reported-speech" | "relative-clause" | "habitual-past";
  sources: string[];
  requiredStructure: string;
  requiredIdeas: Array<{ id: string; sourceSpan: string }>;
  polarity: "positive" | "negative" | "mixed";
  acceptedAnswers: string[];
  teacherNote: string;
};
~~~

Code checks allowed operation and structure, exact source-span existence, required cue parts, one-sentence form where appropriate, polarity retention and operation-specific invariants. It may report lexical overlap but must not call that proof of meaning. The teacher judges grammar, equivalence and additional valid forms.

### Functional and creative writing

~~~ts
type WritingTaskV2 = {
  kind: "functional-writing" | "creative-writing";
  situation: string;
  productOptions: string[];
  role: string;
  audience: string;
  purpose: string;
  register: "formal" | "neutral" | "informal" | "varies-by-product";
  task: string;
  requiredContent: string[];
  wordGuidance: WordGuidance;
  responseMode: "workbook-lines" | "rough-and-fair" | "answer-booklet";
  rubricProfileId: string;
};
~~~

Code checks non-empty communicative fields, product/outcome allowlists, product/register/rubric compatibility, content count, length configuration, task/product agreement, response-space compatibility, safe fictional details and no teacher guidance in learner text. Teachers judge relevance, development, product conventions, organisation, register and language.

The current formal-letter rubric must not hard-code addresses, date, salutation and closing for every functional item. The S4 application tasks also require a CV, and future S4 situations may allow an email, invitation or memo. Product-specific format features belong in the chosen rubric profile.

## 6. Next item types to build

The ranking balances frequency in the studied papers with how much code can check honestly.

### 1. Passage comprehension

**Why first:** comprehension appears across the supplied S1-S4 papers and is compulsory in the official S4 sample. Literal questions are strongly checkable; inference remains teacher-led.

~~~ts
type ReadingSet = {
  kind: "reading-set";
  passage: {
    id: string;
    text: string;
    genre: "informational" | "narrative" | "dialogue" | "poem";
    provenance: "prepared-original" | "muse-original";
    wordCount: number;
  };
  questions: Array<
    | { id: string; operation: "literal"; prompt: string;
        acceptedAnswers: string[]; evidenceSpans: TextSpan[]; score: 1 }
    | { id: string; operation: "inference" | "trait" | "feeling" | "message" | "lesson";
        prompt: string; acceptableClaims: string[]; evidenceSpans: TextSpan[];
        requiresReason: true; score: 1 }
    | { id: string; operation: "vocabulary-in-context";
        prompt: string; target: TextSpan; acceptedAnswers: string[]; score: 1 }
  >;
};

type TextSpan = { start: number; end: number; exactText: string };
~~~

**Muse writes:** an original passage, questions and suggested guides. **Fixed/server-owned:** class, outcome, permitted operations, question mix, score profile and length review band. **Code checks:** every span matches the passage exactly; IDs and references exist; literal keys are supported by evidence; target offsets are exact; questions and answers do not leak into the passage; operations progress from retrieval at S1 toward inference, justification and transfer at S3-S4; no question secretly requires outside knowledge. **Teacher judges:** factual reliability, fairness, inferred claims, accepted variants, literary quality and age suitability.

### 2. Focused summary

**Why second:** summary is part of NCDC's proposed S1-S2 Paper Two, appears in S3 school papers and is compulsory in the official S4 sample. Word count and evidence coverage are checkable; synthesis is not.

~~~ts
type SummaryTask = {
  kind: "summary";
  passageId: string;
  focus: string;
  ideaUnits: Array<{ id: string; evidenceSpans: TextSpan[]; teacherLabel: string }>;
  excludedDetails: Array<{ evidenceSpan: TextSpan; reason: string }>;
  wordGuidance: WordGuidance;
  titleRequired: boolean;
  paragraphMode: "single" | "teacher-set";
  responseMode: "workbook-lines" | "rough-and-fair" | "answer-booklet";
  scoringProfileId: string;
};
~~~

**Muse writes:** original source text, focus and proposed idea/evidence mapping. **Fixed:** word-count algorithm, preset constraints, response layout and score profile. **Code checks:** exact evidence spans; distinct idea IDs; positive, internally consistent word guidance; S4 named preset about 100/hard maximum 105; no excluded detail duplicated as a required idea; no model answer on learner pages. **Teacher judges:** relevance, synthesis, paraphrase, coherence, grammar and whether an idea is expressed accurately. Do not auto-mark a learner summary from keywords.

### 3. Vocabulary-in-context and cloze

**Why third:** vocabulary, fill-ins and contextual grammar recur in S1-S3 papers and NCDC's proposed Paper Two. A constrained word bank gives the strongest deterministic English check after punctuation.

~~~ts
type ClozeItem = {
  kind: "cloze";
  textWithPlaceholders: string;
  wordBank: Array<{ id: string; text: string }>;
  blanks: Array<{
    id: string;
    placeholder: string;
    acceptedOptionIds: string[];
    feature: "meaning" | "tense" | "agreement" | "preposition" | "connector";
  }>;
  allowOptionReuse: boolean;
};
~~~

**Muse writes:** original context and proposed options. **Fixed:** selected feature and counts. **Code checks:** every placeholder occurs exactly once; every answer references the bank; bank values are distinct after conservative normalisation; every blank has at least one accepted option; reuse rules hold; inserting an option reconstructs valid plain text; no blank is solvable only from a proper name or unsupported fact. **Teacher judges:** contextual correctness, ambiguity and distractor quality. Start with prepared, teacher-approved banks before accepting Muse keys.

### 4. Product-aware situational writing

**Why fourth:** functional and creative writing occur at every level, and the official S4 sample permits several products. This extends the existing writing path rather than creating another generic prose type.

Use WritingTaskV2 above plus product profiles:

~~~ts
type ProductProfile = {
  id: string;
  allowedOutcomeIds: string[];
  requiredFormatFeatures: string[];
  allowedRegisters: Array<"formal" | "neutral" | "informal">;
  compatibleRubricProfiles: string[];
  defaultWordGuidance?: WordGuidance;
};
~~~

Add email, memo, invitation, speech, dialogue and personal account only where a verified outcome permits them. Code checks profile/outcome compatibility and prompt/rubric agreement. Muse drafts the situation and wording; the server chooses the product profile. Teachers judge communicative success and language.

Poetry response, visual/information transfer and oral/listening observation should follow later. They occur less consistently in the current paper set or need media and teacher-observation workflows that the print-first implementation does not yet have.

## 7. Unsafe or misleading behavior to correct

1. **“Checked” can be misunderstood.** Structural validation does not verify English correctness. Display both structuralStatus and reviewStatus.
2. **Generated guides are circular evidence.** For functional and creative short items Muse writes the prompt and its guide. Until a teacher approves it, it is a suggestion, not a key.
3. **The transformation overlap check can accept changed meaning.** Negation, agency and relationships need operation-specific checks and teacher review.
4. **The banned-word regex is not a safeguarding system.** It misses abuse, forced relationships, humiliating discipline, personal disclosure and many factual risks. It also does not enforce the prompt's ban on real people, brands or organisations.
5. **Some prepared tasks ask for personal or family experience.** Always permit an invented response. Identity, culture, family finance, work, health and relationships must not force disclosure.
6. **Real-place details can look factual.** A town name is harmless context; claims about roads, institutions, wildlife, health, prices or services need verification or fictionalisation.
7. **One letter layout is taught too absolutely.** Valid formal-letter conventions vary. The bank already partly acknowledges block layout; profiles should make permitted variants explicit.
8. **The fixed 15-score rubric and C1-C4 integration rubric can look official.** Their proposal/source labels must appear wherever totals appear.
9. **Six PDF lines contradict the requested response length.** This is the most immediate learner-facing defect.
10. **Class-wide word windows imply authority they do not have.** Show whether a range is teacher-set, a SomaPath default or part of a verified named preset.

## 8. Recommended release order and lead decisions

Implement in this order:

1. correct writing data, rubric profiles, review labels and PDF space before expanding coverage;
2. add passage comprehension with prepared, teacher-approved passages and keys;
3. add focused summary on the same passage infrastructure;
4. add constrained vocabulary/cloze, then enable Muse only after prepared-bank tests are strong; and
5. expand situational-writing product profiles outcome by outcome.

The lead developer must decide:

- whether the next release is practice only or also includes a clearly named UNEB 2024 Paper 1 sample preset;
- whether English uses dedicated discriminated question schemas or continues storing typed payloads beside the generic open question;
- where teacher approval is persisted, since an in-memory draft cannot establish durable approval;
- whether English Situation of Integration remains available before an English-specific rubric is implemented; and
- whether teacher-set word guidance is the default outside verified presets.

## 9. Source and code paths reviewed

- docs/curriculum/ENGLISH-CATALOGUE.md
- docs/curriculum/ENGLISH-PAPER-STYLE.md
- backend/data/curriculum/objectives-uganda-lower-secondary-english.json
- shared/src/english.ts
- shared/src/workbook.ts
- shared/src/workbook-checks.ts
- shared/src/scoring.ts
- backend/src/content/english/bank-types.ts
- backend/src/content/english/bank.ts
- backend/src/content/english/builder.ts
- backend/src/adapters/model-client/english-authoring.ts
- backend/src/adapters/pdf/sections.tsx
- the readable paper copies inventoried in docs/uganda/english_download_manifest.csv through the Job 2 study
