---
name: frontend-architecture
description: Folder structure, module boundaries, typed API client, shared contracts, state management, error handling, and tooling for the React + TypeScript + Vite frontend. Use this whenever creating the frontend project, adding a feature or module, deciding where code belongs, sharing types with the backend, adding a dependency, or reviewing frontend structure. Extends react-typescript-architecture, which holds the baseline rules.
---

# Frontend Architecture Skill

Baseline rules live in `react-typescript-architecture`. This skill adds structure, boundaries, and decisions. When they differ, follow the stricter rule.

## Structure (feature-first)
```
frontend/src/
├── app/                 # App shell, providers, error boundary, top-level routes (if any)
├── features/
│   ├── curriculum/      # objective picker, hooks, curriculum types
│   ├── workbook/        # setup form, editor, validation summary, session reducer
│   └── export/          # preview, export panel, download helper
├── components/          # generic, domain-free UI (Button, Field, Notice, Spinner)
├── lib/
│   ├── api/             # the ONLY place that calls fetch
│   ├── errors.ts        # ApiError -> UserFacingError mapping
│   └── storage.ts       # guarded sessionStorage helpers
├── styles/tokens.css    # design tokens (see ui-design-system)
└── main.tsx
```
- Each feature exposes a small public surface through `index.ts`. Other features import from the index, never from deep paths.
- `components/` never imports from `features/`. `features/` may import from `components/` and `lib/`. `lib/` imports from neither. Enforce this with an ESLint import rule.
- Colocate a feature's tests, hooks, and types with the feature.

## Shared contracts (one source of truth)
The Zod schemas define the API. Do not hand-copy types into the frontend.
- **Preferred:** an npm workspace with a `shared/` package that exports the Zod schemas and inferred types (`Workbook`, `Objective`, `GenerateRequest`, `ValidationResult`). Both `frontend` and `backend` import from it.
- **Fallback if time is short:** generate types from the backend (for example from its OpenAPI output) or keep one copy of the schema file and add a contract test that fails when shapes drift.
- Parse every API response at the boundary: `const data: unknown = await res.json(); return WorkbookResponseSchema.parse(data);`. Components only ever receive validated, typed data.

## API client
- One module (`lib/api`) with functions like `listObjectives()`, `generateWorkbook(req, signal)`, `exportPdf(workbook, kind, signal)`.
- Every function takes an `AbortSignal`, returns typed data or throws a typed `ApiError` (`kind: 'network' | 'invalid-input' | 'not-found' | 'rate-limited' | 'upstream' | 'invalid-output' | 'server'`).
- Base URL from `import.meta.env.VITE_API_BASE_URL` (public value only). Use the Vite dev proxy locally.
- Never read provider secrets here. No `VITE_META_*` variables, ever.

## State
- Local state first. Lift only when two siblings need it.
- The workbook journey uses one `useReducer` session machine (see `frontend-ux-flows`) in `features/workbook`, provided through a small context. No Redux, Zustand, or similar unless a concrete problem appears that this cannot solve.
- Server data (objective list) loads once through a small hook with loading and error states. A data-fetching library is optional and must be justified in `docs/architecture.md`.
- Derive values (counts, validation badges) during render instead of storing them.

## Errors and resilience
- A top-level error boundary shows a recoverable screen and never a blank page.
- All async effects clean up (abort on unmount).
- Never render model text as HTML. No `dangerouslySetInnerHTML`.

## Tooling (set up on Day 1)
- `tsconfig`: `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` if it does not cause friction, path alias `@/` for `src/`.
- ESLint with `typescript-eslint` (recommended + strict-type-checked), `react-hooks`, and `jsx-a11y`. Prettier or equivalent for formatting.
- Vitest + React Testing Library. Mock at the `lib/api` boundary, not inside components.
- Scripts: `dev`, `build`, `typecheck`, `lint`, `test`. All must pass before a commit to `main`.

## Dependency policy
Before adding a package, answer: what problem does it solve today, what is its size, and can 30 lines of code replace it? Prefer the platform (`fetch`, `URL`, `Intl`, `<dialog>`, CSS) over libraries. Record each non-obvious dependency and why in `docs/architecture.md`.

## Performance
- Lazy-load the preview/PDF-related code. Memoize only after measuring.
- Keep lists keyed by stable IDs (`activityId`), never array indexes.

## Definition of done
- Dependency directions hold and lint enforces them.
- No `fetch` outside `lib/api`; no `any`; no duplicated domain types.
- Responses are parsed at the boundary.
- Typecheck, lint, tests, and build all pass.
