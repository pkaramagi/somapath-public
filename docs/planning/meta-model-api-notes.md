name: meta-model-api
description: Integrate the Meta Model API into AI Workbook Studio to generate structured, curriculum-grounded learning content safely through the TypeScript/Fastify backend. The platform supports Uganda Early Childhood Education and Primary Education, plus Zambia curriculum content, using country-specific verified curriculum records. Use this whenever touching model calls, prompts, structured output, API keys or model IDs, retries, rate limits, provider error handling, mock mode, or cost and privacy settings (including contributor mode) — even if the user only says "connect the AI" or "call Meta".
---

# Meta Model API Skill — AI Workbook Studio

## Mission
Implement and maintain the real Meta Model API integration. The model drafts learning content for a user-selected, verified curriculum objective. Initial scope: Uganda Early Childhood Education and Primary Education; Zambia is the second country used to demonstrate that the same engine can adapt to a different curriculum. Content may include age-appropriate explanations, play-based activities, literacy and numeracy practice, teacher lesson activities, parent guidance, child practice, worksheets, and answer keys, depending on the selected objective and audience. Model output is a **draft, never an authority**: parse it, validate it deterministically where possible, preserve the official curriculum wording and source metadata, allow human editing, and only then export or publish it.

## Official documentation (re-check when behavior is unclear)
- API reference: https://dev.meta.ai/docs/api-reference
- Error handling: https://dev.meta.ai/docs/error-handling
- Structured output: https://dev.meta.ai/docs/structured-output
- Pricing and rate limits (includes contributor mode): https://dev.meta.ai/docs/pricing-rate-limits
- Chat Completions request schema: https://dev.meta.ai/docs/api-reference/chat-completions/schemas
- Quickstart, authentication, protocols, models, SDKs, prompt caching: https://dev.meta.ai/docs/quickstart · /authentication · /protocols · /models · /sdks · /prompt-caching
- Hackathon page: https://dev.meta.ai/events/global-hackathon

### Facts verified against the docs (2026-10-26)
| Topic | Documented behavior |
|---|---|
| Base URL | `https://api.meta.ai/v1` |
| Auth | `Authorization: Bearer $MODEL_API_KEY`; env var name is `MODEL_API_KEY`; keys look like `LLM_{id}_{secret}` |
| Endpoint we use | `POST /v1/chat/completions` (OpenAI-compatible). Also exist: `/v1/responses`, `/v1/messages`, `GET /v1/models`, `GET /v1/status` (unauthenticated) |
| Standard model | `muse-spark-1.3` (lowercase, hyphenated). Verify with `GET /v1/models` for the account |
| Contributor models | `muse-spark-1.3-contributor`, `muse-spark-1.2-contributor`: cheaper, but **content (prompts, files, responses) may be used to train future Meta models** |
| Structured output | Chat Completions parameter is `response_format` with `type: "json_schema"`. Decoding is constrained, so output conforms to the schema. (`text.format` is the Responses API equivalent and does nothing here.) |
| Rate limits | Per **team**, not per key. `muse-spark-1.3`: 3,000 RPM / 4M TPM. Contributor variants: 150 RPM. Headers: `x-ratelimit-{limit,remaining}-{requests,tokens}` |
| Pricing (muse-spark-1.3, per 1M tokens) | Input $1.25, cached input $0.15, output $4.25 |
| Error envelope | `{ "error": { "message", "type", "param", "code" } }`; branch on HTTP status and `type`, not on message text. Unknown paths return 404 with an **empty body** |

Treat this table as a snapshot. If the docs disagree, the docs win; update this file.

## Architecture
- Frontend: React + TypeScript + Vite. Backend: Node.js + TypeScript + Fastify. Validation: Zod.
- Model integration lives **only** in the backend. The browser never calls Meta and never sees the key.
- Provider code sits behind a small `ModelClient` interface in one adapter module (`src/services/meta-model.ts` in the starter; `src/adapters/model-client/` in the `backend-architecture` layout). Prompt text, schemas, and validators stay outside the adapter.
- A deterministic `MockModelClient` powers tests and demos with no key, network, or credits. Include representative fixtures for Uganda ECE, Uganda Primary, and Zambia Primary, clearly labeled as mock/demo content.

## Multi-country curriculum and audience support

- Keep the Meta API adapter country-agnostic. Country-specific curriculum content belongs in a verified local curriculum dataset, not hard-coded into the provider adapter.
- Each curriculum objective should include: `countryCode`, `curriculumName`, `curriculumVersion` or effective date when known, `educationStage`, `gradeOrAgeBand`, `subject`, `topic`, `objectiveId`, exact official wording, source title, source URL or document reference, verification status, and last-verified date.
- Support Uganda Early Childhood Education and Primary Education first, and Zambia curriculum content as a second-country adaptation demonstration. Only include objectives that have been checked against authoritative sources; label unverified or proposed materials clearly.
- The selected objective is the source of truth. Generated material must not be represented as an official curriculum statement or officially approved resource.
- Support audience-specific outputs: `teacher` (lesson/activity guidance), `parent` (plain-language explanation and home support), and `child` (age-appropriate explanation and practice). Validate that the requested output type is appropriate for the objective and age band.
- Keep country and curriculum selection explicit in the UI and generation request. Never silently map an objective from one country's curriculum to another.
- For the hackathon MVP, use a small, manually verified objective set for Uganda ECE, Uganda Primary, and Zambia Primary rather than claiming complete national coverage.

## Configuration and credentials
```env
MODEL_PROVIDER=mock                 # mock | meta   (mock is the default)
MODEL_API_KEY=                      # server only; empty in .env.example
META_MODEL_BASE_URL=https://api.meta.ai/v1
META_MODEL_ID=muse-spark-1.3        # verify with GET /v1/models
ALLOW_CONTRIBUTOR_MODE=false        # must be true to use any "-contributor" model
MODEL_TIMEOUT_MS=60000
MODEL_MAX_RETRIES=2
MODEL_MAX_OUTPUT_TOKENS=4000
MODEL_REASONING_EFFORT=low          # none | minimal | low | medium | high
```
- Parse and validate these once in `config.ts`; **fail at startup** with a readable message if `MODEL_PROVIDER=meta` and the key is missing, or if the model ID ends in `-contributor` without `ALLOW_CONTRIBUTOR_MODE=true`.
- Never put the key in a `VITE_*` variable, bundle, browser storage, git, logs, screenshots, or error messages. Never print the Authorization header. Add `.env` to `.gitignore`.
- Never silently switch provider, model, or from live to mock. Fallbacks must be explicit in configuration and visible in the response (`provider: "mock"`).
- Do not assume hackathon acceptance means credits or API access are active: confirm in the dashboard and with one smoke call.

### Contributor mode (privacy decision)
This product serves educators, parents, and children’s learning content across more than one national curriculum. Default to standard-mode models. Use a `-contributor` model only as a deliberate, documented decision, and state it in the README and demo notes. Even in standard mode, send only the data below.

## Protocol and SDK
- Use **Chat Completions**. Do not implement Responses, Messages, tools, streaming, image generation, or search grounding unless a task requires them.
- The official docs show the `openai` npm SDK pointed at the Meta base URL. Prefer it over hand-written `fetch`: it gives typed errors and built-in retry with backoff that honors `Retry-After`.
- Configure `timeout` and `maxRetries` explicitly from config. **Do not add a second retry loop on top of the SDK's.**
- Do not copy example model IDs or parameters blindly; follow the current request schema.

## Request contract (Chat Completions)
Send exactly what is needed:
- `model`: from config. `messages`: a stable `system` message first, then one `user` message.
- `response_format`: `{ type: "json_schema", json_schema: { name: "workbook_draft", schema } }`.
- `max_completion_tokens`: bounded, from config. (`max_tokens` is deprecated.) It counts **reasoning tokens too**, so keep `reasoning_effort` low for this task or the JSON can be cut off.
- `reasoning_effort`: `low` by default (accepted values include `none`, `minimal`, `low`, `medium`, `high`).
- `store: false` (explicit; the default is false). Leave `n` unset (only 1 is supported). Do not use `stop` with reasoning models.
- `prompt_cache_key`: the prompt version string, to improve cache hits.
- `temperature`: moderate and fixed in code. `seed` is best-effort only; never promise identical output.
- Do **not** send names, emails, user IDs, school identifiers, or any child data. No `safety_identifier`/`user` values are needed because the app has no accounts.

What goes in the prompt: country, curriculum/framework identifier and version, selected objective ID and exact verified wording, source metadata, education stage/class or age band, topic, intended audience (teacher, parent, or child), content type, activity count, difficulty, language, and print constraints. Include only the minimum data needed. Instruct the model to create content for the supplied objective only; never invent, silently modify, or present generated wording as official curriculum wording; never claim official approval; adapt explanations to the selected audience; give clear, age-appropriate instructions; provide one unambiguous expected answer for closed questions; avoid duplicates and questions needing missing context; and return only schema-matching JSON. Never treat Uganda and Zambia curriculum objectives as interchangeable.

## Structured output
- Use **two schemas**:
  1. A flat **model-facing** schema (no defaults, no length rules) converted with `z.toJSONSchema()`, with the `$schema` key removed. This constrains decoding.
  2. The stricter **domain** schema (`WorkbookSchema`) that re-validates every response.
- Provider limits for schemas: nesting depth ≤ 10; no recursive schemas (HTTP 400); at most 5,000 properties. If `strict: true` is ever set: root must be a plain object, every object needs `additionalProperties: false` and all keys in `required`, and no `oneOf`/`allOf`. Zod's object output already satisfies these; avoid unions in the model-facing schema.
- Constrained decoding guarantees **shape, not correctness**. A well-formed answer can still be mathematically wrong, off-level, or duplicated. Deterministic checks and human review stay mandatory.

## Handling the response
Check in this order; any failure is a typed error, never a partial success:
1. `choices[0]` exists.
2. `message.refusal` is empty and `finish_reason` is not `content_filter` → else `refused`.
3. `finish_reason` is not `length` → else `truncated` (never parse cut-off JSON).
4. `message.content` is a non-empty string (it can be `null`) → else `malformed`.
5. `JSON.parse` succeeds → else `malformed`. Do not strip code fences or "fix" JSON silently.
6. Domain schema accepts it → else one bounded repair attempt, then a clear 422.
Record `usage` (prompt, completion, `cached_tokens`, `reasoning_tokens`), `finish_reason`, model, duration, and the response `id`.

## Runtime validation and safety
- Validate route input with Zod before calling the provider.
- After schema validation run deterministic checks: activity count and required fields; stable IDs and objective association and country/curriculum provenance; age-band and content-type constraints; arithmetic answers recomputed in code for numeracy tasks; allowed ranges and operations; duplicate or ambiguous activities where reliable; answer-key consistency where applicable. Do not claim that generic automated checks prove full curriculum alignment. Separate hard errors from warnings.
- Never silently change a wrong answer. Surface it for the teacher.
- Treat model text as untrusted data: render as text only, never as HTML or code.
- Keep official objective wording and source metadata visibly distinct from generated and user-edited content.

## Reliability and error handling
Map provider failures to a small internal set, and to safe API errors that never echo provider messages:

| Provider signal | Internal kind | Retry? | API response |
|---|---|---|---|
| 429 `rate_limit_error` | `rate_limited` | Yes: SDK backoff, honor `Retry-After` | 429 + `Retry-After` |
| 500 (incl. model-output parse failure) | `unavailable` | Yes (SDK) | 502 |
| 503 `service_overloaded` / `backend_unavailable` / `server_shutting_down` | `unavailable` | Yes (SDK; header says wait) | 502 |
| Client timeout, or 504 `gateway_timeout` | `timeout` | **No blind retry**: reduce work (fewer activities, lower `max_completion_tokens`/`reasoning_effort`) or stream | 504 |
| 401 `invalid_api_key` / 403 | `auth` | No | 502 + server log (our misconfiguration) |
| 402 `billing_error` | `billing` | No | 502 + server log |
| 400 / 413 | `bad_request` | No (fix the request) | 502 + server log |
| 404 `model_not_found` | `unavailable` | No | 502 + server log |
| `finish_reason: length` | `truncated` | One repair attempt | 422 after repair |
| refusal / `content_filter` | `refused` | No | 422 |
| Empty or invalid JSON | `malformed` | One repair attempt | 422 after repair |

- Never retry 400, 401, 402, 403, 404, or 413 unchanged.
- Rate limits are shared by the whole team. Read `x-ratelimit-remaining-*` headers and log low values; also keep an app-level rate limit on the generate route so one visitor cannot burn the allowance.
- Apply request-size and activity-count limits (MVP maximum 10 activities).
- Do not call the model for edits that can be done locally. Regenerate one activity, not the whole workbook.
- Do not log full prompts or generated worksheets. Log request ID, provider, model, duration, token usage, finish reason, retry count, and error kind.

## Cost controls
- Put stable content (system prompt, schema) **first** in every request and variable content last, so prompt caching applies (cached input is about 8× cheaper). Keep the system prompt identical across calls and version it (`PROMPT_VERSION`).
- Keep `max_completion_tokens` and `reasoning_effort` as low as quality allows. Log `cached_tokens` and `reasoning_tokens` to tune.

## TypeScript interface
```ts
export interface WorkbookGenerationInput {
  objectiveId: string;
  objectiveText: string;
  grade: string;
  topic: string;
  activityCount: number;
  difficulty: "easy" | "medium" | "challenging";
  language: string;
  repairFeedback?: string;           // set only on the single repair attempt
}

export interface ModelDraft {
  provider: "mock" | "meta";         // the UI must label "mock" as demo data
  raw: unknown;                      // untrusted until the domain schema accepts it
  meta: { model: string; durationMs: number; requestId?: string; finishReason?: string;
          usage?: { promptTokens: number; completionTokens: number; cachedTokens: number; reasoningTokens: number } };
}

export interface ModelClient {
  generateWorkbookDraft(input: WorkbookGenerationInput, opts?: { signal?: AbortSignal }): Promise<ModelDraft>;
}
```
Throw a typed `ModelClientError` with a `kind` from the table above. Routes translate kinds to HTTP; services never see SDK types.

## Testing (no live key, no credits)
- Unit-test config (defaults, missing key, contributor guard), prompt building, and response parsing.
- Test the adapter against a **local fake HTTP server** that records the request: assert the path (`/v1/chat/completions`), bearer header, `response_format.type === "json_schema"`, `max_completion_tokens` present and `max_tokens` absent, `store: false`, and no user data. Assert the failure cases in the table (401, 402, 400, 429 with `Retry-After`, 503, 504, truncated, refusal, invalid JSON) and that provider messages never leak.
- Route tests use `app.inject()` with a fake `ModelClient`: success, invalid input (model not called), repair then success, repair exhausted, each error mapping, and mock labeling.
- Use sanitized fixtures; never commit real responses containing secrets or private data.
- Keep a documented manual smoke test for the live API (one small request, 2 activities) and run it only when the key and quota are confirmed.

## Implementation workflow
1. Re-read the pages linked above that relate to the change.
2. Inspect existing structure and dependencies before editing.
3. Verify the model ID with `GET /v1/models`; confirm it is not a `-contributor` model unless intended.
4. Implement config → adapter → mock → routes, with tests first for error mapping.
5. Run lint, typecheck, tests, and the production build.
6. Run one live smoke test only after configuration is confirmed.
7. Document env vars, setup, troubleshooting, mock/demo mode, and the contributor-mode decision in the README.

## Definition of done
- The integration matches the current official docs, and the verified-facts table is up to date.
- The key stays server-side and out of logs, git, and error messages; startup fails clearly when live mode is misconfigured.
- Standard-mode model by default; contributor mode only by explicit opt-in.
- Every response passes schema and deterministic checks before the UI or PDF sees it.
- Truncated, refused, malformed, rate-limited, timed-out, and unavailable cases are bounded, tested, and understandable to the user.
- Mock mode works without credentials and is always labeled.
- The core workflow remains usable when the provider is down.