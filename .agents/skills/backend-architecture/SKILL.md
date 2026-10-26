---
name: backend-architecture
description: Layering, composition root, configuration, error taxonomy, security, observability, and deployment structure for the Node.js/TypeScript Fastify backend. Use this whenever creating or restructuring backend code, adding an endpoint or service, wiring dependencies, handling errors, validating environment variables, preparing tests with fastify.inject, or deploying. Extends fastify-backend, which holds the baseline rules.
---

# Backend Architecture Skill

Baseline rules live in `fastify-backend`. This skill adds structure and decisions. When they differ, follow the stricter rule.

## Layers and dependency direction
```
routes (HTTP only)  →  services (use cases)  →  domain (pure logic)
                              ↓
                       adapters (Meta client, PDF renderer, curriculum repository)
```
- **routes/**: parse input with Zod, call one service function, map the result to HTTP. No business logic, no `fetch`, no PDF code.
- **services/**: one function per use case (`generateWorkbook`, `exportWorkbookPdf`). Orchestrate domain + adapters. Receive dependencies as arguments.
- **domain/** (schemas, validators, answer-key builder, prompt builder): pure functions. No I/O, no `process.env`, no logging. Easiest code to test, so keep as much logic here as possible.
- **adapters/**: wrap everything outside the process behind a small interface (`ModelClient`, `PdfRenderer`, `CurriculumRepository`). Swapping the Meta endpoint, the PDF library, or JSON-file storage for a database touches only an adapter.
- Imports point inward only: domain imports nothing from the other layers.

Target layout:
```
backend/src/
├── app.ts            # buildApp(deps): creates and returns the Fastify instance (no listen)
├── server.ts         # loads config, builds deps, calls app.listen, handles shutdown
├── config.ts         # Zod-validated env, fails fast with a clear message
├── routes/           # health.ts, curriculum.ts, workbooks.ts
├── services/         # generate-workbook.ts, export-pdf.ts
├── domain/           # schemas/, validators/, answer-key.ts, prompt-builder.ts
├── adapters/         # model-client/ (mock.ts, meta-http.ts, index.ts), pdf/, curriculum/
├── errors.ts         # AppError + error handler
└── plugins/          # cors, rate-limit, security headers, request-id
```
Splitting `app.ts` from `server.ts` is required: tests call `buildApp({ modelClient: fakeClient })` and use `app.inject()` without opening a port.

## Composition root and dependency injection
Wire dependencies in one place and pass them down. No module-level singletons that read the environment.
```ts
export interface Deps {
  modelClient: ModelClient;
  curriculum: CurriculumRepository;
  pdf: PdfRenderer;
  config: Config;
}
export function buildApp(deps: Deps) { /* register plugins and routes with deps */ }
```

## Configuration
- `config.ts` parses `process.env` with a Zod schema once at startup and exports a typed, frozen object. Missing or malformed values stop the server with a readable message.
- Use an explicit `MODEL_MODE=mock|live`. Mock is the default when credentials are absent, and responses include a flag so the UI can show the demo banner. Never silently fall back from live to mock after a failure.
- `FRONTEND_ORIGIN` controls CORS. Do not use `origin: true` or `*` outside local development.
- `.env.example` lists every variable with placeholder values.

## Error taxonomy
One class, one handler, stable codes:
```ts
type ErrorCode =
  | 'INVALID_INPUT' | 'NOT_FOUND' | 'RATE_LIMITED'
  | 'MODEL_UNAVAILABLE' | 'MODEL_TIMEOUT' | 'MODEL_OUTPUT_INVALID'
  | 'EXPORT_FAILED' | 'INTERNAL';
class AppError extends Error { constructor(public code: ErrorCode, message: string, public details?: unknown) { super(message); } }
```
- Services throw `AppError` for expected failures. The global error handler maps codes to status (400, 404, 429, 502, 504, 422, 500) and returns `{ "error": { "code", "message", "details?" } }`.
- Unknown exceptions become `INTERNAL` with a generic message; the real error goes to the log only.
- Never leak stack traces, prompts, provider messages, or keys in responses.

## Security and cost protection
- `@fastify/helmet`, a payload size limit, and per-route timeouts.
- `@fastify/rate-limit` on `/workbooks/generate` (the endpoint that costs money). A hosted demo without it can burn the entire API allowance.
- Re-validate the workbook with Zod on export. Never trust data just because the frontend produced it.
- Cap activity count, text lengths, and total payload.
- Do not log prompts, full model output, or any child or user data. Log request ID, route, status, duration, prompt version, model ID, and error code.

## Observability
- Request ID on every log line and returned in an `x-request-id` header.
- Log generation duration and number of repair attempts. These are the numbers worth showing in a demo or debugging a slow run.
- `GET /api/health` returns status and mode (`mock` or `live`) but never secrets.

## Process lifecycle
- Handle `SIGTERM`/`SIGINT` with `app.close()` for graceful shutdown.
- Compile with `tsc` for production (`node dist/server.js`) or document clearly that `tsx` is used at runtime. Pin the Node version in `package.json` `engines`.

## Testing seams
- Domain: plain unit tests with fixtures.
- Services: pass a fake `ModelClient` that returns scripted outputs (valid, malformed, slow, throwing).
- Routes: `buildApp(fakeDeps).inject(...)` for status, body shape, error envelope, and absence of secrets.
- PDF: render to a buffer and assert it starts with `%PDF`, has the expected page count, and that the student file does not contain answer strings.

## Definition of done
- Layers hold; no `process.env` outside `config.ts`; no `fetch` outside the Meta adapter.
- Every failure path returns the standard error envelope.
- `buildApp` is testable without a network port or credentials.
- Rate limiting, CORS origin, and payload limits are configured.
