# Print and worksheet design

Read this when working on the print preview, PDF export, worksheet layout, answer keys, or anything a child will read or write on.

Most learners will meet this content on paper, often photocopied or printed in black-and-white on A4. The numeric values below are sensible starting points, not standards: test them on a real printout with real teachers and adjust.

## Contents
1. Page setup
2. Type sizes by audience and stage
3. Worksheet anatomy
4. Writing space and answer areas
5. Black-and-white and low-ink rules
6. Answer keys
7. Footer and provenance on paper
8. Early childhood (ECE) specifics
9. CSS skeleton

## 1. Page setup

- Default **A4 portrait**, margins at least 15 mm (printers clip edges, and teachers punch holes).
- One worksheet = whole pages. Avoid breaking an activity across pages: use `break-inside: avoid` on each activity.
- Leave out interface chrome in print: nav, buttons, badges that only matter on screen. Keep provenance and demo markers.
- The printed output is always light: white background, near-black ink, no dark-mode inheritance.

## 2. Type sizes by audience and stage

| Reader | Body size (print) | Line spacing | Notes |
|---|---|---|---|
| ECE learners (early reading/pre-reading) | 20–28 pt for letters/words children copy or trace; 16–18 pt for instructions | 1.6+ | Use a face with single-storey **a** and **g**. One idea per area. Lots of white space. |
| Lower primary | 16–18 pt | 1.5 | Short sentences. |
| Upper primary | 13–14 pt | 1.4–1.5 | |
| Parent guidance | 12 pt | 1.4 | Plain language; short paragraphs. |
| Teacher notes / answer key | 11–12 pt | 1.3 | Denser is acceptable. |

Never set body text below 11 pt anywhere on paper. Do not use all-caps for sentences children read. Capitalise as it is normally written, because children are learning that.

## 3. Worksheet anatomy

Top to bottom:
1. **Title** (topic, plain words) and a blank **Name ____ Date ____** line (a printed blank, never stored data).
2. **Instruction**: one short sentence in a consistent position, with an action verb ("Circle", "Write", "Match", "Count").
3. **Activities**, numbered only because they are a real sequence a child follows. Each begins with its own instruction when it differs.
4. **Footer** (see section 7).

A worksheet should be completable without the teacher re-reading it aloud, except for ECE where the teacher is expected to guide.

## 4. Writing space and answer areas

- Give more room than seems necessary: children write larger than adults. Allow roughly 1.5 to 2 cm line height for early-grade handwriting lines; confirm with a printed test.
- Use ruled lines or boxes for answers, drawn in light grey (not colour-dependent).
- Number problems with generous spacing for working-out in numeracy.
- Do not put answer areas where a printer margin may cut them.
- Provide tracing and matching aids with thick, high-contrast strokes (at least 1.5 pt).

## 5. Black-and-white and low-ink rules

- Every distinction must survive greyscale. Test by printing or converting to greyscale before approval.
- Use borders, patterns, bold and icons instead of colour fills to separate regions.
- No full-page tints or dark header bands (ink-heavy and illegible when photocopied).
- Illustrations: simple line art, thick outlines, no gradients, no small detail that fills in when photocopied.

## 6. Answer keys

- A separate section starting on a new page, headed "Answer key (teacher copy)", so it can be omitted from the child copy.
- Toggle in the preview: **Include answer key** / **Leave out answer key**; default depends on audience (leave out for child copies, include for teacher copies).
- Each answer lines up with the numbered activity. For open-ended activities state "Answers vary" and give a short guide of what to look for.
- If a computed answer differs from the model's answer, the validation flag appears here too; the key is not printable until the teacher resolves it.

## 7. Footer and provenance on paper

Every page carries a small footer (9–10 pt is acceptable here only):

- Country and curriculum name, stage, grade or age band
- Objective ID
- "Generated draft. Not an official curriculum resource."
- "Reviewed by teacher" only if the user confirmed the review in the UI (and the date)
- "Demo content" when `provider: "mock"`, and make it prominent enough that a photocopy still shows it
- Page number (x of y)

The official objective wording, if printed, appears in a block that is visibly a quotation with its source reference, never merged into generated text.

## 8. Early childhood (ECE) specifics

- Prefer pictures, oral and movement-based tasks over reading-heavy tasks; the printed page is often a prompt for the teacher or caregiver.
- Parent-facing ECE pages are about **how to do the activity at home**: materials found at home, steps, and what to look for. Keep to a handful of steps.
- Do not show any text that implies assessment pass/fail for young children.
- Avoid scoring boxes and ranking language.

## 9. CSS skeleton

```css
@page { size: A4; margin: 15mm; }

@media print {
  html { font-size: 12pt; background: #fff; color: #000; }
  .no-print, nav, .toolbar, button { display: none !important; }
  .activity { break-inside: avoid; }
  .answer-key { break-before: page; }
  .provenance-official { border: 1.5pt solid #000; }   /* survives greyscale */
  .provenance-draft    { border: 1.5pt dashed #000; }  /* distinct from official in B&W */
  .demo-marker { display: block; font-weight: 700; border: 1.5pt solid #000; padding: 2mm; }
  a[href]::after { content: none; }  /* never print URLs in the middle of text */
}
```

Check the PDF path (library or browser print) against the same stylesheet so the preview, browser print and exported PDF match.
