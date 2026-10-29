# Meta Model API integration

## Job 20: term-test blueprints

`planTermTest` uses the existing structured chat-completion transport with the independently versioned `term_test_blueprint_v1` prompt/schema. The endpoint/model/protocol are unchanged. One initial request sends the selected verified Uganda mathematics practice catalogue (outcome IDs and exact wording, topic IDs/titles/periods), settings and the selected class's school-paper style facts. Muse returns only a bounded blueprint. Minimal reasoning, zero retries and `400 + 250 × itemCount` output tokens (900–1900), capped by the configured maximum, are used. The studio validates all output and builds/calculates items using existing prepared builders. Rebuilds and both exports make no model calls.

**No live call made by Job 20.** Fake clients/HTTP completions cover accepted replies, invented outcomes, topic repeats, totals, wording, malformed/refused/truncated output and timeouts. See `docs/demo/job20/MUSE-PROMPT.md` for the exact system prompt and sample user-message string, and `docs/demo/job20/README.md` for the one-call lead check. No prompts, blueprint prose, generated items or keys are logged.

## Job 10: term planning protocol

`term_plan_v1` adds a separately versioned prompt/schema through the existing verified chat-completion transport; it does not change the model, endpoint or global workbook prompt version. The server sends only the selected verified term catalogue (outcome IDs/text and topic periods), timetable settings and a feasible prepared allocation. Muse returns weeks of one-period lesson rows with outcome IDs, titles and activity lines. The shared checker rejects unknown/out-of-scope outcomes, missing coverage, reversed within-topic order, incorrect period totals, weekly capacity errors and bounded wording-rule failures. Rejections produce reasons and an explicit **Prepared plan** offer, never an accepted Muse label. Prepared plans contain topic labels and blank activities; **Demo prepared plan** is used in mock mode.

The call uses minimal reasoning, zero automatic retries and an output budget capped by the existing configuration (requested budget `500 + 140 * termPeriods`). Large terms may reach that configured cap; truncated replies are rejected and offer the prepared allocation. No paid Job 10 call has been made. The lead's live check must inspect teaching quality, impersonal British English, latency and whether the configured output cap is sufficient. Routine tests use fake model and HTTP clients.

Official documentation checked on 2026-10-26. The user reports receiving USD 150 credit through [dev.meta.ai](https://dev.meta.ai/); the account balance and credit expiry were not independently checked.

## Setup

Copy `backend/.env.example` to `backend/.env` if the local file does not exist. Set the key privately in that file:

```dotenv
MODEL_PROVIDER=meta
MODEL_API_KEY=your-private-key
META_MODEL_BASE_URL=https://api.meta.ai/v1
META_MODEL_ID=muse-spark-1.3
ALLOW_CONTRIBUTOR_MODE=false
MODEL_TIMEOUT_MS=60000
MODEL_MAX_RETRIES=0
MODEL_MAX_OUTPUT_TOKENS=4000
MODEL_REASONING_EFFORT=minimal
GENERATE_RATE_LIMIT_PER_MINUTE=5
```

Restart the backend after changing `.env`. The file is ignored by git; never put the key in chat, frontend variables, screenshots or logs. `GET /api/health` reports `modelProvider: "meta"` when live mode is running and never returns credentials. For mock mode, set `MODEL_PROVIDER=mock`; it requires no key. A live failure never falls back to mock content.

The backend dev/start commands use Node's `--use-system-ca` flag so HTTPS calls trust the operating system's certificate store alongside Node's bundled certificates. This resolves the certificate-chain error observed on this Windows machine. Certificate verification remains enabled. Node 22.15 or newer is required; see the [Node 22.15 release](https://nodejs.org/en/blog/release/v22.15.0). For other Node commands, use `NODE_OPTIONS=--use-system-ca` when needed.

## Verified provider contract

- [Authentication](https://dev.meta.ai/docs/authentication): server-side bearer token in the Authorization header.
- [Chat completions](https://dev.meta.ai/docs/protocols/chat-completions): POST `https://api.meta.ai/v1/chat/completions`; `model`, `messages`, `max_completion_tokens`, configured reasoning effort, and non-streaming responses. Output is read from `choices[0].message.content`; only a normal `stop` finish is accepted.
- [Reasoning](https://dev.meta.ai/docs/reasoning): minimal is the shortest supported reasoning pass. Scenario rewriting now defaults to minimal; low remains configurable. None is unsupported and is not sent.
- [Structured output](https://dev.meta.ai/docs/structured-output): `response_format.type: "json_schema"`. The compact wording schema is generated with Zod and requires the prepared activity count and two prompt entries per activity. IDs are checked against the prepared plan. Strict mode is omitted: Meta documents normalization in this mode, and the server parses returned JSON against the exact Zod contract.
- [Errors](https://dev.meta.ai/docs/error-handling): authentication, billing, rate limits, invalid requests, timeouts and transient server failures are handled separately. Provider bodies and keys are never returned to the browser or logged.
- [Pricing and limits](https://dev.meta.ai/docs/pricing-rate-limits) and [terms](https://dev.meta.ai/legal/terms-of-service): the standard `muse-spark-1.3` model is the default. Contributor variants remain blocked unless explicitly opted into in configuration.

The configured destination is restricted to the official Meta API URL; redirects are rejected. No additional SDK dependency is required: the adapter uses Node's native fetch.

## What the model generates

The current `workbook_scenarios_v5` protocol rewrites only question prompts. The content layer prepares and checks the mathematics first. The model receives the exact verified outcome, source-backed term/theme/topic competency, class/topic context, original fictional stories and printed task descriptions. It returns compact activity/question IDs and clear rewritten prompts with enough context for learners with limited English. It does not generate or change official hierarchy, expected answers, mathematical operands, title, guide, source references or provider claims. It does not receive credentials in the prompt, existing teacher edits, full source documents or learner data.

Returned prompts must retain the plan's numeric quantities, measurement units, required fictional names and Ugandan settings. Unknown output fields or mismatches are rejected, without a repair call or silent replacement. The prepared guide and mathematics remain unchanged. The UI distinguishes **AI practice draft**, **Prepared learning guide**, **Demo content** and **Edited by you**. Saved earlier live drafts keep their provenance. Source wording remains read-only, and provenance survives PDF export.

Prepared answers are checked before the provider call and again after the wording is attached. Human edits are rechecked too. Invalid answers, missing fields, wrong task subtypes and unsupported arithmetic are rejected. Numerical/text guards do not establish that a story is realistic or educationally suitable: an adult reviews wording, units and answers before export. Printed drawings and data tasks require explicit human assessment.

## Bounded calls and recovery

- One deadline covers the complete provider operation, including any retry wait and response reads; the default is 60 seconds.
- The default permits zero retries to avoid an unexpected second wait or paid request. Configuration permits up to two for explicit HTTP 429, 500, 502 or 503 responses only. Enabled retry waits honour Retry-After, otherwise use exponential backoff with jitter. A wait beyond ten seconds or the remaining deadline is returned to the caller.
- Authentication, billing, invalid requests, malformed/truncated/refused output, network failures and timeouts do not trigger another paid request automatically.
- Completion output is capped at the smaller of `MODEL_MAX_OUTPUT_TOKENS` and `700 + 700 × activityCount`; HTTP response bodies are capped at 256 KiB. The UI defaults to two activities. Generation retains the per-IP rate limit. These limits do not read or enforce the account's remaining dollar balance.
- Previous edits survive failures. Single-activity regeneration is blocked when the saved draft's provider differs from the current server mode; this prevents mixing demo and live content under one provenance label. Start a new draft to change modes.

## Verification and manual smoke test

Routine tests use prepared plans and fake HTTP responses and never require the local key or spend credit. They cover all 31 supported outcomes, quantity/unit/name/ID preservation, rejected answer injection, safe errors, retries, deadlines, malformed/refused/truncated output, size limits, wrong-answer rejection, source scope, loading skeletons, recovery, provider labels, session restoration and separate PDFs.

To smoke-test live mode, start the API and frontend, confirm the live service status, choose one supported outcome, select one activity and generate once. Inspect the story, its units, the expression and both expected answers; preview the actual PDF. After human review, download the student workbook and answer key separately. Check that AI draft labels remain visible and practice answers stay out of the student file. Avoid automatic loops or a full outcome sweep against a paid account.

Historical live verification used two small Working with Integers outcome-e requests under the earlier full-question protocol, taking roughly 8 and 10 seconds. That protocol asked the model to generate structured maths as well as wording. During the subsequent 14-topic expansion, no additional paid request was made, at the user's request. The new compact scenario protocol and its latency still need a live smoke check after expansion; no measured speedup is claimed. Temporary earlier artifacts stay under ignored `tmp/meta-review/`, and offline expansion PDFs under `tmp/s1-expansion-review/`; neither contains a key.

## Live call log (approved budget: about 50 small calls during the hackathon week)

| Date | Feature | Calls | Result |
|---|---|---|---|
| 2026-10-27 | Past paper → outcomes (`/api/papers/analyse`), NCDC S1/S2 sample items page 2 as a JPEG | 1 | HTTP 200 in 7.6 s. All three questions mapped correctly: abacus → S1 NB-001, arrow diagram → S2 MAP-A, domain and range → S2 MAP-B. |
| 2026-10-27 | Review wording (`/api/workbooks/review`), 9 passages of a prepared S1 BUS-B draft | up to 3 | Two attempts were cut off when the watching dev server restarted mid-request (they may or may not have reached Meta); the third returned HTTP 200 in 15.4 s with four verified suggestions. One found a real content bug: a male character called "the matron" (fixed: gender-neutral roles only). |

No key, page content or model text is written to logs; the server logs only counts and durations.

| 2026-10-27 | Story rewording with a local context (prompt `workbook_sections_v9`), S1 BUS-B, 2 guided + 1 extended | 2 | Both HTTP 200 in about 6–7 s; every passage accepted (none kept prepared wording). First run kept the original towns (they were locked), which read oddly ("a shop in Entebbe near people who dig Irish potatoes"). With a local context, towns are now settings Muse may change; the second run set all three stories near Lake Bunyonyi in Kabale. This is also the first live check of the sections protocol since the redesign. |

Running total: about 6 live calls.
| 2026-10-27 | Past paper → outcomes, our own demo exam page (`docs/demo/sample-test-page.jpg`, 7 questions across S1–S3) | 1 | HTTP 200 in 11.0 s. All mapped correctly: base conversion → S1 NB-002, sets → S2 SET-B, inequality → S2 INEQ-C, determinant → S3 MAT-C, compound interest (a, b) → S3 BUS3-B, Pythagoras journey → S2 LA-C; the histogram question was correctly left unmatched (no practice yet). |

Running total: about 7 live calls.
| 2026-10-27 | Transcribing 4 scanned reference PDFs the user supplied (`backend/scripts/transcribe-scans.ts`, PDF file parts) | 4 | All HTTP 200, 12–16 s each, 15 pages in total. Spot check of the S3 sample questions matched the scan word for word (bearings N45°W, 425 m, 725 m, a tax-band table). |

Running total: about 11 live calls.
| 2026-10-27 | Transcribing 6 more scanned reference papers (new-curriculum UCE 2024–2025: UNEB UCE Mathematics 1 2025, UCE Paper 1 2024, WAKISHA 2024 paper and scoring guide, UTEC 2024 marking guide, KAMSSA mock 2024) | 6 | All HTTP 200, 15–43 s each (43 s for the 15-page UTEC guide, which returned 14 pages). Spot check of UNEB 2025 page 3 (Item 3, drinks matrix and two-coin probability) matched the scan word for word. 37 older or duplicate scans were not sent. |

Running total: about 17 live calls.
| 2026-10-27 | Muse writes extended items (prompt `workbook_sections_v12`): each generation sends the item-writing request and the passage rewording in parallel | 6 requests (3 generations) | 1st: item request truncated at the 2,000-token cap (reasoning tokens count), so the budget became 1,500 + 2,500 per item and the default ceiling 8,000. 2nd (S3 BUS3-E): HTTP 200 in 8.6 s; a new solar-fridge hire-purchase item in Kitgum was accepted; HP price 2,760,000 and extra 360,000 calculated by the studio; decision vs a limit of 250,000. 3rd (S3 DATA3-E, two items): 12 s; maize harvests in Mubende (mean 39.6, median 39.1) and journey times in Arua (median 32.4, IQR 9.7); all recalculated by hand and correct. The integration scenario rewording kept its prepared wording once (added or lost a number). |

Running total: about 23 live calls.

| 2026-10-27 | English item writing, first live run (prompt `workbook_sections_v13`): S2 reported speech, 4 short items and 1 writing task, one request | 1 | HTTP 200 in 7.4 s; all 5 items accepted by the checks. Correct back-shift and accepted variants; British spelling ("behaviour"). One source sentence capitalised "The" after a quotation — a slip the structural checks cannot catch, so keys stay teacher-reviewed. |
| 2026-10-27 | Transcribing 4 English scans (UNEB UCE English Paper 1 2025; S1–S3 holiday packages 2026) | 4 | All HTTP 200, 14–26 s each. Spot check of UNEB 2025 page 2 (Item 1, a situational summary of about 120 words) matched the scan word for word. |

Running total: about 28 live calls.
| 2026-10-27 | English comprehension, first live run: S3 banking and money, 3 short passages and 1 long passage, one request | 1 | HTTP 200 in 19.6 s; all items accepted. Every answer came with evidence quoted exactly from its passage; a mix of literal, inference, vocabulary and opinion questions. Muse repeated the title as the passage's first line; the builder now strips it. |

Running total: about 29 live calls.
| 2026-10-27 | Reliability batch: 9 generations (6 maths, 3 English), 2 sections guided, 3 short, 1 extended | 15 | All HTTP 200 in 6.5–19 s; no checked errors in any draft. English 3 of 3 fully written by Muse and accepted (punctuation, application letter, summary). Maths: Muse items accepted for S1 fractions, S2 similar figures and S4 linear programming; refused (prepared item kept, labelled) for S3 simultaneous equations and S3 income tax ("a part uses a number the situation does not give") and S3 sine/cosine rule ("data the studio cannot calculate"). Story rewording kept one passage ("changed a unit"). |
| 2026-10-27 | Retest of two refused skills after prompt rules for digits and valid triangles (prompt v14) | 4 | Sine/cosine rule refused again (data not calculable). Simultaneous equations: the item reply broke its contract and failed the whole draft (HTTP 422). Fixed: an unusable item reply now keeps every prepared item, labelled, so the draft still arrives; refusals now record the calculator's reason. |

| 2026-10-27 | Zambia ECE activity pack, first live run (`zambia_ece_scene_v1`): Nursery 0.1.1.2.1 Recognise numbers, AI mode, one request | 1 | HTTP 200 in about 6 s. Scene accepted: Chipata, Bwalya and Bupe, oranges, groups of 3, 2 and 4; all four PDFs rendered and every count checked by hand. The story had no numbers but did not show counting. One prompt was refused and labelled. Three prompts passed the checks but changed the task ("circle the big group", a touch prompt without "how many", tracing only 1), and each group had two choices. Fixed offline: each spoken prompt now has a stated job that code checks, the story must show counting, and each group has exactly three choices. Re-run live; see the next row. |

| 2026-10-27 | Zambia ECE re-test after the prompt-job fix (`zambia_ece_scene_v2`), same competence, AI mode, one request | 1 | HTTP 200 in about 6 s. Scene accepted: Chipata, Bwalya and Chanda, mangoes, groups of 2, 5 and 3 with three choices each; PDFs rendered and counts checked by hand. The story now shows counting; three prompts were accepted and kept their jobs (count from one to ten, touch and ask how many, trace each numeral). The circle prompt was refused only for not naming the object; that rule was dropped offline because the prompt's job is the numeral. No model text in the server log. |

Running total: about 50 live calls of the approved ~50.

On 2026-10-28 the owner approved 30 more calls, then raised the batch to up to 50.

| Date | Feature | Calls | Result |
|---|---|---|---|
| 2026-10-28 | S1 percentages (FPD-I) workbook, 2 guided, 4 short, 1 extended (`workbook_sections_v15`), with common-mistake notes | 3 | HTTP 200 in 13.6 s. Muse's extended item and mistake notes accepted; one guided passage kept its prepared wording. Slips: a part read "Calculate how much …?", and the notes gave the same hint for two different mistakes. Fixed offline: a command must end with a full stop (prompt v16 and a check), and each mistake code is now sent with its meaning. |
| 2026-10-28 | Lesson plan on that workbook | 2 | First call: HTTP 502 after 10.7 s; the service hid the cause. Fixed: an unusable reply now keeps the prepared plan, labelled, and service failures carry the error kind. Second call: HTTP 200 in 6.3 s; clear British English stages that refer to real items; two lines kept prepared text for a wrong item reference; the plenary drifted to fraction operations from the topic summary. |
| 2026-10-28 | Speaking cards, 6 outcomes (script `backend/scripts/speaking-cards.ts`) | 6 | All refused: the full-sentence check needs a listed verb, and command prompts ("Greet the seller politely.") have none. Raw replies were not saved. |
| 2026-10-28 | Speaking cards, same 6, raw replies saved | 6 | Refused for the verb rule and the 13-line print budget. The sets were good. Fixed offline and re-checked against the saved replies with no new calls: command prompts, a verb after a subject pronoun, 11pt cards with 15 lines of 37 characters (measured), title-case role labels with a role word, and an exempt set title. All 6 then passed and were reviewed and added. |
| 2026-10-28 | Term plan, S1 Mathematics term 1, 12 weeks × 5 | 1 | HTTP 200 in 17.8 s. 60 lessons in syllabus order; every Muse line passed; none kept prepared wording. |
| 2026-10-28 | Harder version of the FPD-I extended item | 2 | HTTP 200 in 13.2 s, but wrong: the story stated part (a)'s answer as "in 4 months … Shs 384,000 in total", part (c) was built on it, and the decision flipped. Fixed: an item whose story states one of its own answers (100 or more) is refused. |
| 2026-10-28 | Zambia wording mode, Nursery English 0.1.1.1.1 Tell own name | 1 | HTTP 200 in 5.8 s; story and 3 spoken prompts accepted and labelled. The pack carried the scene prompt version; fixed to `zambia_ece_wording_v1`. |
| 2026-10-28 | Speaking cards through the app, S1 market role-play | 1 | HTTP 200 in 12.2 s; a new 4-card set accepted first time; no errors. |
| 2026-10-28 | Harder retry with the new rule | 1 | HTTP 200 in 10.8 s; correct answers and a clear decision margin; commands still ended with "?". |
| 2026-10-28 | Extended item with prompt v16 (app, then `backend/scripts/muse-probe.ts`) | 2 | App: Muse's item refused and the prepared item kept (reason not visible from the app). Probe: accepted; every command ends with a full stop; answers correct. |
| 2026-10-28 | Speaking cards, 12 more outcomes | 12 | 10 accepted, 2 refused (a 3-word situation sentence; "Club Secretary" missing from the role words, since added). On review, 1 accepted set printed "oclock" and was left out; a check now refuses it. 16 speaking outcomes now have a reviewed Muse set. |

| 2026-10-28 | End-of-term test blueprint (`term_test_blueprint_v1`), S1 term 1, 3 items, 90 minutes | 1 | HTTP 200 in 3.8 s; accepted first time ("Muse planned this paper"). Easy short item on directed numbers (10), medium extended item on converting bases (20), challenging extended item on fraction problems (30); total 60; three topics; clear one-line reasons. The studio built every item from prepared, checked content. |

| 2026-10-28 | Zambia pack, Nursery 0.1.1.2.1 Recognise numbers, AI mode (made by a browser check of the new Check page; not planned) | 1 | Accepted: "Scene chosen by Muse; pictures and counts checked" (mangoes). |

| 2026-10-29 | Reception English pack wording, 6 competences (script `backend/scripts/zambia-pack-authoring.ts`) | 6 | All HTTP 200 in 5.9–11.0 s; all six passed the schema, story and step checks, every pack check and the one-page print check first time. One take-home line ("Let the child name it.") later tripped the personal-details check as a false positive; the check was corrected and the saved replies re-checked offline with no new call. Reviewed: all six set in Chipata; two small grammar slips kept as written. |

| 2026-10-29 | Baseten probe: open Muse model `meta-models/muse-spark-open-1026` at `https://inference.baseten.co/v1`, tiny JSON-schema request | 2 | Both HTTP 200 (4.4 s, 2.8 s). With a 300-token cap and `reasoning_effort: minimal` the model spent 297 tokens reasoning and returned no content (`finish_reason: length`); with `low` and room to spare it used about 340 reasoning tokens and returned valid schema JSON. Hence `MODEL_REASONING_HEADROOM`. |

| 2026-10-29 | Model listing (free) for both keys, then one Muse Image + SAM 3.1 check: a line-art market stall with exactly 5 mangoes | 2 (US$0.0125) | The Meta key lists muse-wonder-1.0, muse-image-1.0, sam-3.1, muse-voice-transcribe-1.0 and the Spark models; Baseten lists meta-models/muse-spark-open-1026. Muse Image: HTTP 200 in 11.8 s, a clean 1920 × 1280 WebP colouring page. SAM 3.1 (`mango`): HTTP 200 in 2.9 s, exactly 5 boxes, confidence 0.75–0.77, no overlaps. Basis for Job 23. |

Running total for this batch: about 47 Muse Spark calls (plus the 2 image/SAM calls above) of the approved 50.

## Zambia ECE scene authoring (Stage 3b)

Zambia ECE uses a separate `zambia_ece_scene_v2` structured-output call for the single implemented competence `0.1.1.2.1`. The request contains only the catalogue competence, catalogue limits, the prepared task kinds and counts, fixed prompt slot IDs, and reviewed allow-lists for places, fictional names and SVG icon keys. It does not send the expected standard, source pages, full syllabus activities, checklist indicators, IDs, credentials or child data.

Muse proposes the scene, read-aloud story and spoken prompts. The response schema rejects unknown fields. Code then checks all counts and choices against the catalogue, enforces the task-load limit and allow-lists, checks that the story shows counting and that each spoken prompt still does its stated job (count aloud across the oral range; touch and ask how many; circle the matching numeral; trace each numeral), and screens every text slot for unapproved number tokens, answer hints, personal-data requests, unsafe instructions, URLs, HTML and a small American-spelling list. The complete assembled pack passes the shared deterministic pack checker before it is returned. No response is repaired and no retry is made automatically. A refused component keeps prepared wording with a plain visible reason; malformed or transport-failed calls keep the complete prepared pack under Meta—not demo—provenance.

The call uses minimal reasoning and a maximum of 1,800 completion tokens, further bounded by the server-wide configured ceiling. Offline tests use fake transports. The first live run is recorded in the call log above. Any further live check must be one reviewed request within the approved budget.

Job 8: workbook_sections_v15 adds bounded easier/harder instructions. Existing acceptance checks remain unchanged. Live verification is deferred to the lead; development uses mock mode.

## Job 12: optional common-mistake explanations
One additional call after the checked draft, only when supported short-response tasks have diagnostics. The studio supplies mistake codes, computed wrong answers and task data; Muse explains them in at most 200 characters without solving. The call uses reasoning minimal, zero retries, a bounded schema and token allowance. Every note must contain its exact wrong answer, omit the calculated correct answer, use British spelling and contain no URL; otherwise a fixed sentence is retained. Any call failure retains all fixed notes. Development and tests are offline; no live verification has been performed. Existing workbook authoring prompts and their version are unchanged.

## Baseten (open Muse model): the backup host

There are two Muse hosts. Meta's API (`MODEL_API_KEY`, `muse-spark-1.3`) answers first. Baseten serves the open Muse model (`meta-models/muse-spark-open-1026`) through an OpenAI-compatible endpoint, so the same client works; set `BASETEN_API_KEY` (the first setup used the name `BASTENX_API_KEY`, which is also read).

- **Backup only on service failures** (`create-model-client.ts`): when Meta is unreachable, times out, is rate-limited or rejects the key or billing, the same request goes to Baseten once. A reply that breaks a rule (malformed, truncated, refused) does not switch hosts: the usual checks keep prepared wording and label it.
- **Labelled:** a workbook keeps the model that wrote it (`model`); Baseten drafts read "AI draft (open Muse model on Baseten)" on screen and in the PDF header, and the server logs only the reason for the switch.
- **Baseten alone:** with no `MODEL_API_KEY`, Baseten answers every request.
- **Reasoning room:** the open model reasons before it answers (about 350 tokens on a tiny request, even at `minimal`), so `BASETEN_REASONING_HEADROOM` (default 2000) is added to each request's output cap; without it small requests end with `finish_reason: length` and no content. Its replies carry a `reasoning_content` field, which the client ignores. Structured output (`response_format: json_schema`) works. Calls are billed by Baseten.

## Job 23 phase 1 - image and segmentation protocol (29 October 2026)

Official sources checked before implementation:
- [SAM concept prompts, streamed records and confidence](https://dev.meta.ai/docs/sam/segmenting).
- [Muse Image cookbook](https://github.com/meta-models/meta-model-cookbook/tree/main/05_muse_image).
- [Image generation controls](https://dev.meta.ai/docs/image-generation): Responses output items carry image_generation_call.result; the image_generation tool accepts output_format:png. Default WebP is therefore not required.
- [Pricing](https://dev.meta.ai/docs/pricing-rate-limits): $0.01/generated image and $0.0025/image segmentation.

The separate `zambia_ece_picture_v1` prompt uses only checked pack scene fields. Both calls use POST https://api.meta.ai/v1/responses and MODEL_API_KEY, not Baseten. Image generation asks for PNG and disables search/shell, store:false. SAM uses stream:true, include_confidence:"true", mask_encoding:"one_bit", store:false. Its completed deltas are joined and parsed strictly. A malformed stream is refused; it never becomes an empty detection result. The complete request shares a configured deadline and permits at most two drawings, with three noun checks per drawing. No existing Spark prompt/version was changed.

| Date | New live batch | Muse Image calls | SAM calls | Results | Cost |
|---|---|---:|---:|---|---:|
| 2026-10-29 | Job 23 implementation | 0 | 0 | No live batch: no MODEL_API_KEY was inherited by the process. backend/.env was not opened. Fake transports and the supplied lead WebP fixture were used. | $0.00 |
| 2026-10-29 | Lead's live check, run 1 (10 drawings: mango, orange, tomato; counts 3 to 7) | 10 | 18 | 0 of 10 accepted. Every drawing had the right number of objects on inspection, but SAM found 0 "mango"/"orange" in the line art, and the parser refused every non-empty reply: real one-bit masks contain < and >, and the text ends with a newline. | $0.15 |
| 2026-10-29 | Lead's diagnosis (same saved drawings) | 0 | 10 | "mango" 0, "fruit" 3 (confidence 0.87) on a 3-mango drawing; the lead's original WebP gave 5 both before and after the PNG conversion, so conversion was not the cause. A real reply was saved as the parser fixture. | $0.03 |
| 2026-10-29 | Lead's live check, run 2, after the parser fix and the name-then-group SAM word | 10 | 35 | **8 of 10 accepted first time** (15 to 25 s each). All 8 checked by eye: exactly the required count. The 2 refusals were correct: the drawings showed 8 tomatoes and 9 oranges for 7 required. No person or text found in any drawing. | $0.19 |

Measured first-attempt pass rate (run 2): **8 of 10**, with no wrong acceptance found by eye; the two refusals were drawings with the wrong number. With two attempts per request, a teacher should rarely get the studio-drawn fallback. Phase 1 live use so far: 20 Muse Image and 63 SAM 3.1 calls (about US$0.36) of the 30 and 90 allowed.


## Job 23 phase 2 - Uganda guided-story and speaking-card picture protocol (29 October 2026)

Phase 2 adds one structured Muse Spark call (`uganda_story_picture_v1`, `reasoning_effort: "minimal"`, `max_completion_tokens: 300`, zero retries) before the existing Muse Image + SAM 3.1 pipeline for `POST /api/workbooks/picture`. Muse Spark proposes `{ setting, place, people, objects }` from the first guided question or speaking-card set; deterministic code refuses any description with missing story nouns/place, digits or number words, prices/quantities/answers, or capitalised names/titles. Muse Image then draws black-and-white line art (up to 2 attempts) and SAM 3.1 verifies 0 `text` boxes, exact `person` count, `>= 1` box per listed object (`confidence >= 0.5`), and—when the guided question has a counted object—either 0 boxes or the exact `allowedCount` (`confidence >= 0.5`, overlap `<= 0.2`), querying the noun first and then its group (`fruit` or `animal`).

| Date | New live batch | Muse Spark calls | Muse Image calls | SAM calls | Results | Cost |
|---|---|---:|---:|---:|---|---:|
| 2026-10-29 | Job 23 phase 2 implementation | 0 | 0 | 0 | Offline implementation and test suite only (no live key in worktree; `backend/.env` not opened). Tested against fake transports and the saved `23-muse-mangoes.webp` + `sam-live-reply.test-data.txt` fixtures. Live batch (10 guided sections across >=5 topics + 3 speaking-card sets) ready for the lead. | $0.00 |
