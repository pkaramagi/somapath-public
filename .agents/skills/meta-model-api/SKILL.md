---
name: meta-model-api
description: Integrate the Meta Model API behind a server-side adapter with typed inputs, resilient calls, and validated structured outputs.
---

# Meta Model API Skill

## Use this skill when
Configuring the Meta model endpoint, authentication, request payloads, model selection, structured generation, retries, or provider-specific error handling.

## Rules
- Confirm the exact endpoint, model identifier, authentication method, request limits, and current terms from official hackathon/API documentation. Never invent endpoint paths or model names.
- Keep credentials on the backend. Read them from environment variables and provide an `.env.example` with placeholder values only.
- Hide provider-specific details behind a `ModelClient` interface so the application can use a mock client in tests and demos.
- Send only the minimum necessary data to the provider. Avoid sending personal or identifying student information.
- Ask for structured JSON output when supported, but always treat the result as untrusted.
- Parse and validate model responses with Zod. Reject invalid shapes; do not silently coerce broken output into apparently valid content.
- Use bounded timeouts and limited retries for transient errors. Do not retry invalid requests indefinitely.
- Handle rate limits, authentication errors, server errors, malformed responses, and timeouts distinctly.
- Log request IDs, durations, and error categories where useful, but do not log secrets or full sensitive prompts.
- Do not claim that generated content is factually or curriculum correct solely because the API returned successfully.

## Testing
- Use a mock `ModelClient` for normal tests; tests must not require a live API key.
- Test valid structured output, malformed JSON, missing fields, provider errors, timeouts, and rate limits.
- Keep a documented manual smoke test for the real API.

## Definition of done
- Provider configuration follows verified official documentation.
- The frontend never receives the API secret.
- All responses pass schema and domain validation before use.
