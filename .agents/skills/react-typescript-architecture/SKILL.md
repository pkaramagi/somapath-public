---
name: react-typescript-architecture
description: Maintain a simple, strongly typed React and TypeScript frontend architecture for AI Workbook Studio.
---

# React + TypeScript Architecture Skill

## Guidelines
- Use the existing React + TypeScript + Vite setup unless there is a documented reason to change it.
- Organize by feature where practical: `features/workbook`, `features/curriculum`, `components`, `lib`, and `types`.
- Keep API access in a small typed client module rather than scattering `fetch()` calls across components.
- Define shared request/response types and keep them aligned with backend schemas.
- Use `unknown` for untrusted data, then narrow it with runtime validation.
- Avoid `any`, duplicate domain types, circular imports, and premature abstractions.
- Keep state and dependencies simple for the hackathon MVP. Do not add a state-management library without a clear need.
- Use environment variables only for public frontend configuration. Never put provider secrets in `VITE_*` variables.
- Make errors actionable and user-friendly while preserving technical details in development logs only.
- Keep curriculum objective identifiers stable and pass IDs rather than relying on display labels.

## Quality checks
- Run lint, typecheck, tests, and production build after meaningful changes.
- Add regression tests for bugs.
- Document architecture decisions that affect setup or contribution.
