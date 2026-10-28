# Job 9: Local-language help from Muse

**Reader:** the lead agent, who reviews your branch and runs the live Muse check.
**Branch and worktree:** `git worktree add ../somapath-job9 -b job9-local-language s2-mathematics`. Use ports 3102 and 5274 (see Job 8 for the commands).

## What the teacher gets

1. **Uganda, "Learn the idea":** a "Key words in a local language" control. The teacher picks Luganda, Runyankore-Rukiga, Acholi, Lusoga or Ateso; Muse gives each key word and a one-line meaning in that language, shown **beside** the English, never instead of it.
2. **Zambia, Parent page:** a "Parent page in a local language" control. The teacher picks Bemba, Nyanja, Tonga or Lozi; Muse translates the parent page title, purpose, steps and safety note. The translation can be copied (for WhatsApp or SMS) and printed as a second parent page; the English page is always printed too.

Code cannot check a translation's meaning, so it is always labelled: **"Muse translation: check it with a fluent speaker before you share it."** It is a suggestion; it never replaces checked English content.

## What code must check (deterministic)

- The reply parses with a strict Zod schema with exactly the requested items, in order, by ID.
- Every number, unit and numeral in the English (digits, "K5", "50n", "10") appears unchanged in the translation.
- Names of people and places in the English (from the pack or the guide) appear unchanged.
- No URLs or HTML; each text is between half and three times the English length; no text is empty.
- A text that fails keeps the English, with the reason, like the existing "Prepared wording" pattern.

## Build

- `shared/src`: `TranslateRequestSchema` (`{ kind: 'key-words' | 'parent-page', language, items: [{ id, text }] (max 12), provider }`) and its response schema. Language lists as constants (Uganda and Zambia separately).
- `backend/src/adapters/model-client`: a `translate` method on `ModelClient` (mock returns a clearly labelled demo response such as the English text with "[demo]" and `demo: true`; meta calls Muse with a json_schema and `reasoning: 'minimal'`, no retries). Prompt: British English source, plain everyday words, keep numbers and names, no additions.
- `backend/src/services` + `POST /api/translate` with the generation rate limit. **Never log the text**, only counts and the language.
- `frontend`: the two controls, side-by-side display, the label, copy button with clipboard-failure fallback, and for Zambia an extra "Parent page (Bemba)" download that reuses the parent-page PDF renderer with the translated text. Controls at least 44px; Muse-styled (`badge-muse`, `message-muse`).

## Acceptance tests (offline)

- Shared schema tests; backend tests with a fake meta client for an accepted translation and for each rejection (changed number, dropped name, empty, too long, wrong IDs); frontend tests that the English stays visible and the label is shown; PDF test that the translated parent page renders on one A4 page.
- `npm run check` passes; screenshots at 1280 and 390px.

## Rules

As Job 8: read `AGENTS.md` and the brief README; never touch `backend/.env`; **no paid Muse calls**; you write code and prompts, not translations or content; no learner data; commit on your branch only; finish with a short report.
