# SomaPath - Meta Global AI Developer Hackathon 2026

Track: Indie Developer. Theme: Build for Your World.
Builder: Phillip Karamagi, independent creator and developer. No school partnership, teacher endorsement or classroom impact is claimed without evidence.

## Submission pitch

SomaPath helps a teacher turn a verified curriculum outcome into classroom practice they can edit, check and print. It combines exact syllabus references, locally relevant AI drafting, explicit content checks and teacher review. The final outputs are real A4 documents: a learner workbook and a separate teacher key, or a Zambia early-childhood activity pack.

The problem is concrete: preparing one lesson involves choosing the outcome, explaining an idea, writing useful questions, working through the answers and laying out printable pages. SomaPath connects those tasks. Preparation-time savings and classroom learning improvements remain hypotheses to test, not measured project results.

## A focused first experience

Home's **Try a sample lesson** opens a supported Senior 1 Mathematics outcome about expressing profit or loss as a percentage (`UG-LS-MATH-2019-S1-T3-BUS-B`). The exact source and the lesson settings remain visible. The visitor explicitly chooses **Generate draft**; opening the sample never spends model credit or substitutes a canned AI result.

The sample preserves any existing saved workbook until a new draft succeeds. Existing edited work keeps its replacement confirmation. The chosen provider stays labelled: Demo uses prepared material; AI mode requests Muse content.

## What is implemented

- Uganda lower-secondary Mathematics and English practice for selected source-checked outcomes. Scope is partial. Exact source wording, catalogue availability and the coverage records remain authoritative: [S1](curriculum/S1-COVERAGE.md), [S2](curriculum/S2-COVERAGE.md), [S3/S4](curriculum/S3-S4-COVERAGE.md), [English](curriculum/ENGLISH-COVERAGE.md) and [speaking cards](curriculum/ENGLISH-SPEAKING-CARDS.md).
- Uganda workbooks support guided practice, short-response items and extended items. Supported mathematics plans can include a Situation of Integration. English does not use the mathematics integration rubric.
- Zambia Nursery and Reception packs include a teacher card, observation checklist, take-home assignment and a picture sheet where appropriate. Practice pages and whole-pack or individual-page printing are available. No marks or answer key are assigned to these packs.
- Term planning, mathematics term tests, 40-minute lesson plans, wording review and past-paper-to-outcome matching support the preparation workflow.
- Optional school branding adds a school name, raster logo, document heading, date and instructions to print output. Learner identity fields are blank for handwriting. Branding is kept on the device and sent only for PDF rendering, not to the model.
- No accounts or cloud generation history. Saved drafts and print settings remain on the current device; the term tools use session storage.

## Where Meta's models contribute

**Muse Spark writes supported mathematics extended items.** It proposes a situation, structured numbers and linked parts using the selected outcome's skill schema. SomaPath calculates answers and working from that data, checks facts against the story and refuses unsupported or inconsistent items. Other passages can be reworded while fixed short-response wording and calculations remain under studio control. Some outcome families use prepared items with Muse rewording rather than model-authored calculations; show the actual provenance badges.

**Muse Spark also writes supported English items.** Checks can verify punctuation-only changes, required structures, quoted passage evidence and length constraints. These checks cannot prove language quality, inference correctness or educational suitability. Proposed English keys and rubrics require teacher judgment.

**Muse vision maps a permitted exam page to the catalogue.** It proposes outcome matches for a teacher to inspect. It cannot create catalogue outcomes. Use the app's supplied demonstration page or material the presenter may share; leave out learner names and work.

**Muse reviews wording.** Suggestions must quote existing text and preserve checked numbers. Nothing changes until the teacher applies it.

**Muse Image draws selected illustrations; SAM 3.1 checks them.** A drawing that fails the configured count/content checks is refused, leaving the current picture in place. Mathematical graphs and diagrams are drawn by code from checked task data. SAM checks and human inspection have limitations; a successful check is not proof that a picture is educationally correct.

## A real checking example

A recorded development test on 29 October requested seven tomatoes and produced a drawing with eight. The drawing was refused. This case appears on Home and About as a historical example, not a new live test. The app's picture checks preserve the current image when a new one is refused. See [the live-test record](meta-api.md) for sample sizes, failures, fixes and limited observations. Do not present small development batches as a general accuracy benchmark.

## Teacher feedback

`/feedback` provides a no-login form for one resource-preparation task. It asks what was tried, what helped, what needs to change, optional self-reported times and willingness to use the app again. Teachers can opt in to an anonymous quote. They copy or download a text response and share it manually with the person who invited them. Responses are not submitted online, persisted by the app or automatically published. No child names or contact details are requested.

Phillip will seek teachers independently. Until actual responses are collected, do not show testimonials, user counts, school affiliations or time-saving percentages. Small trials should state their sample size and method; self-reported times are not a controlled evaluation.

## Engineering evidence and limits

- Shared Zod contracts and deterministic checks parse and constrain model output. Calculation checks do not prove every story, diagram or teaching decision correct.
- The checked prepared draft appears first while Muse writes; labelled refusals retain prepared material and failed requests preserve edits.
- Teacher review gates downloads. Learner PDFs exclude answer keys; teacher working and proposed scores are separate.
- Server-side keys, bounded inputs, generation rate limits and metadata-only logs protect the public service. No child personal data is collected.
- Offline tests cover source scope, calculations, rejected output, retained edits, browser history and separate PDF exports. Tests are engineering evidence, not proof of classroom impact.
- Screens load on demand. The measured initial Home JavaScript size fell by about 24% in the 30 October build. That is a bundle-size result, not a live generation-speed claim.
- Modal is configured for one warm container after redeployment during judging, with idle compute cost. The latest public deployment still needs a release check; configuration is not evidence that a live deployment has been updated.

## Demonstration and release

Use [the updated video script](demo/VIDEO-SCRIPT.md) for one source-to-print journey. The presenter is Phillip. Any imagined classroom scenario must be described as an example, not a teacher testimonial. Record actual application output; identify edited waiting time and any historical clips. Keep other features as short supporting examples.

Before submission, redeploy, inspect mobile and desktop navigation, generate a live draft within the agreed call budget, and open both downloaded PDFs. Inspect every page of the sample learner workbook and key, including long questions and page breaks. A paid live run or fresh browser inspection is not implied by an offline test pass.

Official event information: https://events.cerebralvalley.ai/e/meta-ai-developer-hackathon . Check the accepted participant's submission portal for the final rules, required assets and deadline. Do not confuse application selection criteria with project judging criteria.
