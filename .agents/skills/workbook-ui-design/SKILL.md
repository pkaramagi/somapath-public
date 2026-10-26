---
name: workbook-ui-design
description: Design and build the user interface for AI Workbook Studio, the React + TypeScript + Vite app where teachers, parents and children work with curriculum-grounded learning content for Uganda (Early Childhood and Primary) and Zambia. Use this whenever touching screens, components, layout, typography, colour, forms, loading/error/empty states, the objective picker, the workbook editor, the print/PDF worksheet view, mock-mode labelling, or UI copy, even if the user just says "make it look better", "polish the UI", "add a page" or "style this". Pair with the frontend-design skill for aesthetic direction and with meta-model-api for anything that shows provider state or generated content.
---

# Workbook UI Design: AI Workbook Studio

## What this UI is for

A teacher (or parent) picks a country, a verified curriculum objective and an audience, asks the model for a **draft**, reviews and edits it, and prints or exports it. The interface has one job beyond looking good: **keep the reader certain about what is official, what is generated, and what a person has edited.** The model's output is a draft and never an authority, so the design must never let it pass as curriculum text.

Design for the real setting before the demo setting. Assume a teacher on a mid-range Android phone or an old school laptop, patchy bandwidth, a shared printer that may be black-and-white, and a child who reads at an early-grade level. A beautiful screen that is slow, low-contrast or unprintable fails here.

## Start every UI task with this short plan

Follow frontend-design's two-pass process (plan, review the plan against the brief, then build), with these project inputs fixed:

1. **Who is looking?** Teacher (editing and printing), parent (reading and helping at home), or child (reading and doing). Different audiences get different density, type size and tone. See "Audience modes".
2. **What is the most important fact on this screen?** Usually the country and objective, or the provenance of a piece of text. Make that the strongest element.
3. **What can go wrong on this screen?** Name the loading, empty, error, mock and offline cases before drawing the happy path.

State the plan in a few lines (palette as 4 to 6 named hex values, type roles, layout concept, one principle), check it isn't the generic default, then build.

## Non-negotiable product rules (the "why" is in the model-API skill)

These come from how the system is built. Violating them misleads users, so treat them as layout constraints.

**1. Three kinds of text, always visibly different.** Every block of text belongs to exactly one:
- **Official**: exact curriculum wording and source metadata, read-only.
- **Generated**: model draft, not yet reviewed.
- **Edited / approved**: a person changed or confirmed it.

Encode the difference with more than colour: a distinct container treatment (e.g. an inset quotation block with a source line for Official; a plain surface with a "Draft" status for Generated), plus a text status label. Official text is never editable inline and never restyled to look like generated text. Generated content is never shown in the official style.

**2. Country and curriculum are explicit and never inferred.** Show the selected country, curriculum name, stage, grade or age band, and objective ID together as one persistent context bar on every screen after selection (editor, preview, export). Changing country is a deliberate action that clears the objective and warns before discarding work. Never default a country silently, and never offer an objective from one country under another's curriculum.

**3. Mock mode is always labelled.** When `provider: "mock"`, show a persistent "Demo content" marker on the screen and on the printed/exported page (footer or header). It must survive PDF export. Never let a mock draft look like a live one.

**4. No implied government approval.** Do not use national flags, coats of arms, ministry logos or official-looking seals, and do not choose a palette that reads as a ministry's identity. Add a quiet, always-reachable line: "Generated draft. Not an official curriculum resource." This line prints with the worksheet.

**5. Render model text as text.** Use React's default escaping. No `dangerouslySetInnerHTML`, no markdown-to-HTML on model output, no auto-linking. Editing uses plain `<textarea>` or contenteditable-free inputs.

**6. Surface problems; never fix silently.** Validation results split into **errors** (block export) and **warnings** (allow with acknowledgement). A wrong arithmetic answer is flagged on the item for the teacher to resolve, and the UI never quietly corrects it.

**7. Human review gates export.** Export/print is enabled only after the user has had the chance to review. A review step (even a single "I've checked this draft" confirmation per workbook) is part of the flow, and what was confirmed is recorded in the document's footer status.

## Audience modes

Same engine, three presentations. Pick the mode from the requested output type, not from guesswork.

| | Teacher | Parent | Child |
|---|---|---|---|
| Goal | Review, edit, print | Understand, help at home | Read, do, feel successful |
| Density | Compact, editable, side-by-side official vs draft | Relaxed, one idea per block | Very sparse, one task per area |
| Body size | 16px screen, 11–12pt print | 17–18px screen, 12pt print | 20px+ screen; print per the size table in `references/print-and-worksheets.md` |
| Tone | Plain, professional | Warm, plain language, no jargon | Short sentences, concrete words, encouraging but not patronising |
| Controls | Full | Few, large | Fewest; mostly read and print |

Child-facing printed pages matter more than child-facing screens: most young learners will meet this content on paper. Design the print layout as a first-class output, not an afterthought (see the reference file).

## Visual direction guardrails

Aesthetic detail lives in frontend-design; these are the project-specific constraints on it.

- **Mood**: calm, clear, trustworthy, friendly to children without becoming a cartoon. A classroom is a place people concentrate. Spend the "one bold thing" on the objective/context header or on the child worksheet header, and keep the editor itself quiet.
- **Palette and components**: use the default tokens, button variants, field styles, badges and context bar in `references/tokens-and-components.md` (contrast already verified). Teal is the only action colour, navy is reserved for official curriculum text, and status colours are small labelled signals. Don't invent new colours without giving them a role, and keep every status distinction readable in greyscale print. Avoid the cream-plus-terracotta and dark-plus-acid-accent defaults, and don't build the identity from national flag colours.
- **Type**: use legible, open-letterform faces with a single-storey **a** and **g** option for early-grade child content (young readers learn those shapes). Use a system font stack as the fallback and do not make the app depend on a font download to be usable; keep web fonts to one or two families, subset, with `font-display: swap`. Verify the chosen face renders any non-English language selected (Luganda, Bemba, Nyanja, etc. need correct diacritics and extended Latin). Default to line length under 70 characters.
- **Layout**: mobile first (design at 360px wide), single column, then widen to a two-pane editor (context and official text on one side, draft on the other) from about 900px. No horizontal scroll at any width, tap targets at least 44px, and visible keyboard focus everywhere.
- **Motion**: respond to actions only (generate, save, confirm). No decorative entrance animations. Honour `prefers-reduced-motion`. Loading must not rely on animation to be understood.
- **Imagery**: prefer simple inline SVG and CSS over photographs and large images; keep the app light on slow connections. Illustrations for children must be culturally neutral or locally appropriate and never a stock image of a specific person. Never include images of real children.
- **Colour is never the only signal.** Pair every colour with a label, icon or pattern.

## The core screens and what each must do

Buttons, fields and badges: `references/tokens-and-components.md`. States and copy: `references/states-and-copy.md`. Summary:

1. **Setup**: choose country → education stage → grade/age band → subject/topic → objective. Show only verified objectives. Show a "Verified on [date]" note and source reference on each. Show a count ("12 verified objectives available") so the limited MVP set is honest rather than looking broken. Then choose audience, content type, activity count (max 10), difficulty, language.
2. **Generating**: the call can take up to the 60-second timeout. Show a determinate-feeling status with plain words (what's happening, roughly how long), allow cancel, and never trap the user in a spinner. Keep the setup summary visible.
3. **Editor**: context bar on top; official objective in a read-only block; draft below. Each activity is its own item with status (Generated / Edited), its own edit, and its own **Regenerate this activity** (never force a whole-workbook regeneration for one item). Validation messages attach to the item they concern.
4. **Preview and export**: a true print preview using the real print stylesheet, with footer (country, curriculum, objective ID, "Generated draft", demo marker if mock, date). Answer keys are a separate page or section that a teacher can omit from the child copy.
5. **Provider/status**: if the provider is down the **core workflow stays usable**: let people open, edit and print saved work. Offer demo content as an explicit, labelled choice rather than an automatic fallback.

## Forms and input

- Label every field visibly (not placeholder-only). Use native `<select>`, `<input>`, `<button>`, `<fieldset>/<legend>` before custom widgets; they work better on cheap phones and with screen readers.
- Dependent selectors (country → stage → grade → objective) reset downstream fields when upstream changes, and say so.
- Validate with the same limits as the Zod route schema (e.g. 1–10 activities) and show the limit in the field's help text. Don't make users discover limits by failing.
- Preserve in-progress edits across accidental navigation and refreshes (in memory, plus an explicit "Save to this device" if persistence is added). Never store anything about children. See privacy below.

## Errors, loading and empty states

Map the backend's error kinds to calm, specific, actionable messages. Never show provider text, stack traces or request IDs as the main message. Say what happened, whether the user's work is safe, and what to do next. Sentence case, active voice, no apology and no blame. Full table and copy patterns are in `references/states-and-copy.md`.

Rate-limited (429) responses include a retry time: show it, and disable the button until it elapses instead of letting users hammer it.

## Accessibility and low-resource quality floor

Build to this without announcing it:
- WCAG 2.2 AA contrast for text and UI components; verify greyscale print contrast too.
- Full keyboard use and visible `:focus-visible` rings; logical heading order; landmarks; `aria-live="polite"` for generation progress and validation updates; `aria-busy` while loading.
- Language: set `lang` on the document and on any content in another language so screen readers and hyphenation behave.
- Respect `prefers-reduced-motion` and `prefers-color-scheme` if dark mode is offered (the printed output is always light).
- Performance: target a small initial bundle, lazy-load the editor and PDF code, no layout shift, works at 360px on a throttled connection. Test with CPU and network throttling before calling a screen done.
- Text scaling: layout survives 200% browser zoom and larger system font sizes.

## Privacy in the interface

The app has no accounts and must collect no child data. Do not add fields for a child's name, class lists, photos or school identifiers. If a worksheet needs a name line, render it as a blank line to be written on paper, never as stored data. If the contributor-mode (training-data) model is ever enabled, show a plain notice wherever generation is triggered.

## Component and code conventions

- React function components and hooks, TypeScript strict. Keep presentational components free of fetch calls; data access sits in one API layer calling the Fastify backend.
- Design tokens as CSS custom properties (colour, spacing scale, radius, type scale, status roles); no hard-coded hex values in components. Print overrides live in one `@media print` stylesheet.
- Reuse a small set of primitives (Button, Field, Select, StatusBadge, ProvenanceBlock, ContextBar, InlineMessage, ActivityCard) and give them a consistent API; resist one-off variants.
- `ProvenanceBlock` takes `kind: "official" | "generated" | "edited"` and is the *only* way to render curriculum or draft text, so rule 1 cannot drift.
- Test the states that matter: render each provenance kind, mock labelling, each error kind, empty, loading, and the print stylesheet. Check with a screen-reader pass and a keyboard-only pass.

## Final review checklist (run before saying a screen is done)

- [ ] Can a teacher tell, at a glance, which text is official, generated and edited, in colour **and** in greyscale?
- [ ] Are country, curriculum, stage/grade and objective ID visible and consistent on this screen?
- [ ] Is mock/demo content unmistakable, including on the printout?
- [ ] No flags, crests or ministry-style branding; "not an official resource" line present where content is shown or printed.
- [ ] Works at 360px, with keyboard only, at 200% zoom, with reduced motion.
- [ ] Loading, empty, error (each kind) and provider-down states exist and use the approved copy patterns.
- [ ] Print preview matches the real print output; answer key can be omitted.
- [ ] No child data collected; no `dangerouslySetInnerHTML`; no provider text leaked to the UI.
- [ ] Copy is plain, consistent (same action name throughout the flow), and age-appropriate for its audience.
- [ ] Removed one decoration that wasn't earning its place.
