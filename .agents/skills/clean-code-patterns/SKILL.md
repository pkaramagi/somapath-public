---
name: clean-code-patterns
description: Code quality rules and the small set of design patterns to use in AI Workbook Studio (adapter, registry/strategy, factory, Result, pure core with impure shell), plus a review checklist. Use this whenever writing, refactoring, or reviewing any TypeScript code in the project, choosing a pattern, naming things, structuring functions, handling errors, or when the user asks for "clean", "well-designed", "maintainable", or "production-quality" code.
---

# Clean Code and Patterns Skill

Applies to frontend and backend. Architecture-specific placement rules are in `frontend-architecture` and `backend-architecture`.

## Core principles
1. **Pure core, impure shell.** Put decisions in pure functions (validators, prompt builder, answer-key builder, layout calculations). Keep I/O (HTTP, files, the model) at the edges.
2. **Parse, don't validate.** Turn `unknown` into a typed value once at the boundary with Zod. After that, the types carry the guarantee. Do not re-check the same thing deep inside the code.
3. **Make illegal states unrepresentable.** Use discriminated unions and `as const` unions instead of loose strings, optional flags, or booleans that interact.
4. **One source of truth.** The answer key is derived from questions. Types are derived from schemas. Layout constants live in one module used by both the preview and the PDF.
5. **Small, named, single-purpose.** A function does one thing, fits on a screen, and has a name that says what it does. Avoid boolean parameters; pass an options object or split the function.
6. **Readability over cleverness.** Prefer early returns to deep nesting. Prefer `map`/`filter`/`find` over index loops when it reads better. Comments explain *why*, not *what*.
7. **Rule of three.** Duplicate once. Abstract on the third occurrence, and only if the copies change for the same reason.

## Patterns to use (and where)
| Pattern | Use in this project | Why |
|---|---|---|
| **Adapter** | `ModelClient`, `PdfRenderer`, `CurriculumRepository` | Isolate vendors and swap implementations (mock, live, DB) |
| **Factory** | `createModelClient(config)` | One place decides mock vs live |
| **Registry / Strategy** | Per-activity-type validators and renderers keyed by `activityType` | Add a type without editing conditionals |
| **Result type** | Validators and parsers that can fail in expected ways | Callers must handle failure; no exception control flow |
| **State machine (reducer)** | Frontend workbook session | No impossible UI states |
| **Dependency injection** | `buildApp(deps)`, service function arguments | Testable without network or credentials |

Do not add patterns beyond these without a stated, current need (no abstract factories, no event buses, no generic repositories for a JSON file).

### Registry with exhaustiveness
```ts
const validators = {
  counting: validateCounting,
  addition: validateArithmetic,
  subtraction: validateArithmetic,
  matching: validateMatching,
  pattern: validatePattern,
  drawing: noAutoCheck,
  circling: noAutoCheck,
  other: noAutoCheck,
} satisfies Record<ActivityType, (a: Activity) => Issue[]>;
// Adding a new ActivityType without a validator fails typecheck.
```

### Result for expected failures
```ts
type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };
const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
const err = <E>(error: E): Result<never, E> => ({ ok: false, error });
```
Use `Result` for things users can cause or models can get wrong (bad output, wrong answer). Use thrown `AppError` for failures that should stop the request. Never use `catch {}` that swallows.

### Exhaustive switches
End every `switch` on a union with `const _exhaustive: never = value;` so new cases force a compile error.

## TypeScript rules
- `strict` on. No `any`; use `unknown` and narrow. No non-null `!` without a comment explaining why it is safe.
- Prefer `type` unions and `readonly` data. Do not mutate inputs; return new objects.
- Export types derived from Zod (`z.infer`), not hand-written duplicates.
- Named exports; avoid default exports except where a framework requires them.
- No magic numbers or strings: name them (`MAX_ACTIVITIES`, `REQUEST_TIMEOUT_MS`).

## Naming
- Functions are verbs (`buildAnswerKey`, `validateArithmetic`), types are nouns (`Workbook`), booleans read as questions (`isDirty`, `hasIssues`).
- Use the domain's words: objective, activity, question, workbook, answer key. Not "item", "data", "stuff", "manager", "helper", "util".
- Files are named for what they contain; no `utils.ts` dumping ground. Split by responsibility.

## Error handling
- Expected failure → `Result` or a typed `AppError`. Bugs → let them throw and be logged.
- Error messages say what happened and what to do. Include the identifier that helps debugging (question ID, objective ID), never secrets or prompts.
- Handle each failure in one layer: log and translate at the boundary, not in every function.

## Testing as design
- Test names state behavior: `flags an addition question whose expected answer is wrong`.
- Arrange–Act–Assert. One reason to fail per test. Fixtures are small and named.
- Test the pure core heavily; test the shell with fakes. Every bug fix adds a regression test.
- Never assert on implementation details (private helpers, call counts) when a behavior assertion exists.

## Review checklist (run before every commit)
- [ ] Does each function do one thing, and does its name say so?
- [ ] Is every external input parsed at the boundary?
- [ ] Any `any`, unchecked cast, swallowed error, or leftover `console.log`?
- [ ] Any logic in a route handler or component that belongs in the domain layer?
- [ ] Duplicated knowledge (types, constants, layout numbers)?
- [ ] Is a pattern used because of a current need, not habit?
- [ ] Do tests cover the success path, a failure path, and a boundary value?
- [ ] Would a new teammate understand this file without asking you?

## Definition of done
- Typecheck, lint, tests pass; checklist above is clean.
- No dead code, commented-out code, or TODOs without an owner and a reason.
