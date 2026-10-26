---
name: ui-design-system
description: Visual design language, tokens, typography, layout, and print-parity rules for the AI Workbook Studio interface and printed workbook pages. Use this whenever designing, styling, or restyling any screen, component, color, font, spacing, icon, empty or error state, or the printed page. Also use it when the user says "make it look better", "polish the UI", "style this", or "it looks generic", even if they never mention design.
---

# UI Design System Skill

Works with `frontend-components` (how components are built), `frontend-ux-flows` (how screens behave), and `printable-pdf-generation` (how pages are exported). This skill decides how everything **looks**.

## Brief (confirm before restyling anything)
- **Subject:** printable early-math workbooks for Uganda (ECD and Primary 1–3).
- **Users:** teachers, parents/caregivers, and local content creators. Often on mid-range Android phones, shared or slow connections, and basic black-and-white printers. Children never use the app; they only see the printed page.
- **Primary job:** get from a verified objective to a printable, trustworthy workbook with as little friction as possible.

## Design direction
- **Sheet-first.** The A4 workbook preview is the hero of the product. The app chrome stays quiet so the sheet carries the personality.
- **Spend boldness in one place:** the typography and layout of the printed page. Everything around it is calm, high-contrast, and plain.
- **Two voices.** The app UI is a clear tool. The printed page is warm and child-friendly: large type, generous writing space, thick strokes.
- Do not drift into the generic generated look: cream background with serif and terracotta accent, near-black with a neon accent, identical rounded cards with soft shadows on everything, gradient washes, tracked-out all-caps eyebrow labels above headings, `→` on every button. If a choice appears on any similar project, make a choice specific to this subject instead.

## Tokens (starting point; keep them in one `tokens.css`)
```css
:root {
  --color-ink: #17231F;        /* body text */
  --color-ink-muted: #4A5A55;  /* secondary text */
  --color-paper: #FFFFFF;
  --color-surface: #F1F5F3;    /* panels behind the sheet */
  --color-line: #CBD5D1;
  --color-primary: #0F6B4F;    /* actions, focus, links */
  --color-on-primary: #FFFFFF;
  --color-highlight: #F2B705;  /* selection and "edited" marks; ink text on top only */
  --color-danger: #B3261E;
  --color-warning: #8A5A00;
  --color-success: #1B6B3A;

  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px;
  --space-6: 24px; --space-8: 32px; --space-12: 48px;

  --radius-control: 6px;       /* inputs, buttons */
  --radius-sheet: 2px;         /* the paper preview: nearly square, like real paper */
  --focus-ring: 3px solid var(--color-primary);
}
```
- Verify every text/background pair reaches at least 4.5:1 (3:1 for large text and UI borders) with a contrast checker before shipping.
- Define colors, spacing, and radii as tokens only. No raw hex or magic numbers inside components.
- No dark mode is required for the MVP. Do not spend hackathon time on it.

## Typography
- **App UI:** Atkinson Hyperlegible (designed for legibility). **Printed workbook headings and child-facing text:** Andika (designed for early readers; clear single-story `a` and `g`, distinct letterforms). Both are open-licensed.
- **Self-host fonts.** Do not load fonts from a third-party CDN at runtime: it adds latency, can fail offline, and cannot be used by the PDF renderer anyway. Ship TTF files for the PDF renderer; use WOFF2 in the browser.
- Always give a fallback stack (`system-ui, sans-serif`).
- UI scale: body 16px minimum, labels 14px minimum, line length under 75 characters, line-height 1.5 for body. Use at most four sizes in the app.
- Printed page: child-facing instructions 14–18pt, question text 16–20pt, answer-line spacing at least 1.5cm for ECD and Primary 1. Use tabular numerals where numbers align.
- Sentence case everywhere. No all-caps labels.

## Layout
- Two-pane on desktop: settings and editor on the left, live A4 sheet preview on the right. Single column on mobile with the preview behind a clearly labeled "Preview" step.
- Touch targets at least 44×44px. Spacing from the scale only.
- Structure should carry information: a border or a divider means a real grouping. Use numbering only for real sequences (the workbook's activities are one; settings fields are not).
- Do not chop everything into identical cards. Use one container style for "panel" and another for "sheet"; let the content set the hierarchy.

## Component visual rules
- **Buttons:** one primary action per screen region. Labels are verbs that say what happens: "Generate activities", "Download student workbook", "Download answer key".
- **Status:** never color alone. Pair color with an icon and a text label ("Check failed", "Edited by you", "Mock data").
- **Provenance chips:** visibly distinguish curriculum text, AI-generated text, and teacher-edited text (label plus mark, not only color). Show the selected objective and its source reference on the page.
- **Mock mode:** a persistent, plainly worded banner ("Demo data — not from the live model").
- **Empty states** tell the user the next action. **Error states** say what happened and how to fix it; they do not apologize and do not show stack traces.
- **Icons:** one icon set, one stroke weight, always with a text label for important actions.

## Print parity
- The preview must look like the export: same fonts, same page size, same margins, same line breaks. Build one shared layout spec (margins, type sizes, spacing constants) used by both the preview and the PDF generator.
- Everything must survive black-and-white printing: lines of at least 1.5pt, no pale grey essential content, no color-coded meaning, no tiny images.
- Provide a low-ink variant (outline shapes, no fills) as a setting rather than a separate design.

## Motion
- Motion answers an action (a card expands, a step completes, a download starts). No scroll-triggered reveals, no hover animation on everything, no decorative loops.
- Respect `prefers-reduced-motion`. Progress indicators must have a text equivalent.

## Accessibility floor (not optional)
- Visible keyboard focus on every control using `--focus-ring`. Real `<label>`s. Logical heading order. Live region for generation progress and errors.
- Works at 200% zoom and at 360px width without horizontal scrolling (except wide tables in their own scroll container).

## Self-critique before finishing
1. Is the printed sheet the most memorable thing on the screen? If something else wins, quiet it down.
2. Remove one decorative element.
3. Could this screen belong to any SaaS product? If so, change a choice that is subject-specific (type, sheet treatment, wording).
4. Print the preview in grayscale. Is every instruction still clear?
