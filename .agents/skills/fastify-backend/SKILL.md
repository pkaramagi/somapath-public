---
name: fastify-backend
description: Build and maintain the AI Workbook Studio Node.js/TypeScript API using Fastify, with secure configuration, validation, error handling, and tests.
---

# Fastify Backend Skill

## Use this skill when
Creating or changing API routes, Fastify plugins, request lifecycle hooks, server configuration, error handling, logging, CORS, timeouts, or backend tests.

## Project conventions
- Use Node.js and TypeScript. Keep strict TypeScript enabled; avoid `any`.
- Keep route registration, business logic, schemas, and external-service clients separated.
- Prefer small Fastify plugins and route modules over one large server file.
- Validate all external input at the boundary with the project's Zod schemas.
- Keep secrets and provider API keys on the server. Never expose them to browser code or return them in errors/logs.
- Read configuration from environment variables, validate required settings at startup, and provide a safe mock mode for local development.
- Configure CORS narrowly for the known frontend origin; do not use wildcard origins with credentials.
- Set reasonable request timeouts and payload limits. Return clear, non-sensitive errors.
- Use Fastify's logger; do not log full prompts, student information, secrets, or unnecessarily large generated content.

## API design
- Use consistent JSON responses and HTTP status codes.
- Keep the initial API small: health check, curriculum objective listing, workbook generation, and validation/export support as defined by the project blueprint.
- Make generation failures recoverable and distinguish invalid input, provider failure, timeout, and internal error.
- Do not trust generated model output. Parse it, validate it, and run deterministic content checks before returning it.
- Do not add a database unless the project requirements explicitly change.

## Testing requirements
- Use `fastify.inject()` for route tests where practical.
- Test valid requests, malformed input, missing configuration, provider errors, timeouts, and unexpected exceptions.
- Ensure the server closes cleanly after tests.
- Add tests for every bug fix and meaningful route behavior.

## Definition of done
- Types and Zod validation pass.
- Errors are predictable and do not leak secrets.
- Tests pass.
- API behavior and environment variables are documented.
