# Colour, tokens and components

Read this before styling anything: buttons, fields, badges, cards, messages, the context bar. It is the project's default look. The user's own brand or a later design decision overrides it; if so, keep the **roles** and change the values.

## Contents
1. Design intent
2. Colour tokens (with verified contrast)
3. Type, spacing, radius
4. Buttons
5. Fields and selects
6. Badges and provenance blocks
7. Messages (inline and banner)
8. Context bar and activity card
9. Tokens as CSS

## 1. Design intent

- **Calm and clear.** Cool, quiet paper-white surfaces with one confident action colour. The interface should recede so the learning content is the loudest thing.
- **One action colour.** Teal marks things you can do. It never marks content status. This stops "clickable" being confused with "official".
- **Official is navy.** Curriculum wording is the authority, so it gets the most serious colour and a heavy left rule.
- **Deliberately not national colours.** Do not build the identity from the Ugandan or Zambian flag colours (black/yellow/red, green/red/black/orange). It would imply official endorsement. The status colours below appear only as small, labelled signals.
- **Colour never works alone.** Each status pairs colour + icon + word, and survives greyscale printing through border style (see `print-and-worksheets.md`).
- **Spend boldness once.** The strongest element is the context bar (country, curriculum, objective). Buttons and fields stay plain.

## 2. Colour tokens

Contrast ratios were computed, not estimated. AA needs 4.5:1 for text and 3:1 for UI boundaries.

| Token | Hex | Role | Contrast |
|---|---|---|---|
| `--paper` | `#F6F7F9` | Page background | ink on it 14.6:1 |
| `--surface` | `#FFFFFF` | Cards, fields, print | ink on it 15.6:1 |
| `--ink` | `#1B2433` | Body text | see above |
| `--ink-muted` | `#4A5568` | Secondary text, help text | 7.5:1 on surface |
| `--line` | `#6B7686` | Field and control borders | 4.6:1 on surface |
| `--line-soft` | `#D5DAE1` | Decorative dividers only | not for controls |
| `--action` | `#0B6E6E` | Primary buttons, links, selected state | white on it 6.1:1 |
| `--action-hover` | `#095A5A` | Hover | white on it 8.0:1 |
| `--action-press` | `#074747` | Pressed | |
| `--official` | `#1E3A68` | Official curriculum text, context bar | on `#EAEFF8` 9.8:1 |
| `--official-bg` | `#EAEFF8` | Official block fill | |
| `--draft` | `#4A5568` | Generated, unreviewed (neutral) | |
| `--edited` | `#4B2F8F` | Human-edited | on `#F0EBFA` 8.6:1 |
| `--edited-bg` | `#F0EBFA` | | |
| `--warn` | `#7A4F00` | Warnings ("Check this") | on `#FFF4D6` 6.5:1 |
| `--warn-bg` | `#FFF4D6` | | |
| `--error` | `#A61E16` | Errors, destructive | on `#FDECEA` 6.5:1; white on it 7.5:1 |
| `--error-bg` | `#FDECEA` | | |
| `--success` | `#1B5E34` | Saved, reviewed | on `#E8F4EC` 6.9:1 |
| `--success-bg` | `#E8F4EC` | | |
| `--focus` | `#1E3A68` | Focus ring | 11.3:1 on surface |

Rules:
- Disabled controls may fall below 4.5:1 (exempt), but must still be recognisably disabled by more than colour (reduced weight plus `cursor: not-allowed`, and a stated reason nearby).
- Do not add colours without giving them a role in this table.
- Dark mode is optional. If added, redefine the same tokens and check contrast again. Print is always light.

## 3. Type, spacing, radius

- **Type scale** (screen): 14 / 16 / 18 / 22 / 28 / 36 px, base 16 (17–18 for parent screens, 20+ for child screens). Weights: 400 body, 600 labels and buttons, 700 headings. Line height 1.5 body, 1.2 headings.
- **Spacing scale**: 4, 8, 12, 16, 24, 32, 48 px. Use only these.
- **Radius**: two values. `6px` for controls (buttons, fields, badges); `12px` for larger containers. Don't mix in a third. Official blocks use `4px` on the right and a straight left edge for the heavy rule.
- **Shadows**: avoid. Separate with borders and spacing. A single small shadow is allowed only on floating layers (menus).
- **Touch targets**: at least 44 × 44 px with at least 8 px between neighbours.

## 4. Buttons

Four variants. One **primary** per view.

| Variant | Use | Look |
|---|---|---|
| Primary | The single main action: **Generate draft**, **Export PDF** | Fill `--action`, white text, 600 weight |
| Secondary | Other real actions: **Edit**, **Preview print** | Surface fill, 2px `--action` border, `--action` text |
| Quiet | Low-emphasis: **Cancel**, **Show original draft** | No border, `--action` text, underline on hover |
| Destructive | **Change country** (discards work), **Delete** | Fill `--error`, white text; only after a confirmation step |

States:
- **Hover**: darker fill (`--action-hover`). Not a size change or a lift.
- **Pressed**: `--action-press`.
- **Focus-visible**: 3px `--focus` ring with 2px offset, on every variant. Never remove outlines.
- **Disabled**: keep it in the layout, reduce emphasis, and show **why** in text beside it ("Fix 2 errors to export"). Don't hide the button.
- **Loading**: keep the label and width, replace the icon area with a small indicator and set `aria-busy="true"`. Change label to the progress form ("Generating draft") and keep the button unclickable. Text carries the meaning, not the spinner.

Shape and layout:
- Height 44 px (48 px on child and parent screens), horizontal padding 20 px, radius 6 px, text 16 px sentence case, no all-caps, no trailing arrows.
- Icon + text buttons put the icon on the left with 8 px gap; icon-only buttons need an `aria-label` and a visible tooltip, and are used only for well-known actions (close, delete).
- On mobile, the primary action may be full-width at the bottom of the form. On desktop it sits left-aligned under the last field, with secondary actions after it.
- Keep a button's label identical to its result vocabulary (see `states-and-copy.md` section 7).

## 5. Fields and selects

- Visible label above the field (16px, 600). Help text below in `--ink-muted`. Required fields marked with the word "required" rather than only an asterisk.
- Control: surface fill, 1.5px `--line` border, 6px radius, 44px min height, 16px text (never smaller, since iOS zooms on small inputs).
- Focus: same 3px focus ring plus border colour `--official`. Error: 2px `--error` border, an error icon, and message text below, linked with `aria-describedby`.
- Prefer native `<select>` for country, stage, grade, objective. A long objective list gets a search box above a listbox only if native select proves unusable.
- Group related controls in `<fieldset>` with `<legend>` (for example Audience: Teacher / Parent / Child as radio cards with 44px+ hit area, label and short description).
- Number of activities: a stepper or a select with 1–10 and the limit in the help text.

## 6. Badges and provenance blocks

**Badges** are small status labels: 14px, 600 weight, radius 6px, padding 2px 8px, icon + word.

| Badge | Colour | Icon (suggested) |
|---|---|---|
| Official | `--official` on `--official-bg` | shield-check or book |
| Draft | `--draft` text on `--surface`, 1.5px dashed `--draft` border | pencil-outline |
| Edited | `--edited` on `--edited-bg` | pencil-filled |
| Reviewed | `--success` on `--success-bg` | check |
| Check this | `--warn` on `--warn-bg` | triangle |
| Needs fixing | `--error` on `--error-bg` | octagon / x |
| Demo content | `--ink` on `--warn-bg`, 2px solid `--ink` border | flask or tag |

**Provenance block** (the one component for all curriculum or draft text):
- *Official*: `--official-bg` fill, 6px `--official` left rule, source line beneath in 14px (source title, reference, "Verified {date}"), no edit controls.
- *Draft*: `--surface` fill, 1.5px dashed `--draft` border, "Draft" badge.
- *Edited*: `--surface` fill, 1.5px solid `--edited` border, "Edited" badge.

Border style (solid heavy vs dashed vs thin solid) is what carries the distinction in greyscale. Don't remove it for aesthetics.

## 7. Messages

- **Inline message** (near the thing): 4px left rule in the status colour, status-bg fill, icon + bold first sentence + optional second sentence + optional action. `role="alert"` for errors, `role="status"` for the rest.
- **Banner** (page-level): same pattern, full width of the main region, dismissible only for success and info.
- Never use toast pop-ups for errors; they disappear before a teacher can read them. Toasts are acceptable only for "Saved" confirmations, with `role="status"` and 5 seconds minimum.

## 8. Context bar and activity card

**Context bar**: the project's memorable element. Full-width strip at the top of every screen after selection. `--official` fill, white text; contents in one line on desktop and two on mobile: Country · Curriculum · Stage/grade · Objective ID, plus **Change country** as a quiet-on-dark button. The demo marker, if mock, sits in this bar too so it can't be missed. Keep text white on navy (contrast 11+:1).

**Activity card**: `--surface`, 1px `--line-soft` border (decorative edge is fine because the content is the boundary), 12px radius, 16–24px padding. Header row: activity number (only because the activities are a true sequence), status badge, and actions (**Edit**, **Regenerate this activity**). Validation messages sit directly under the content they concern. Don't turn everything else on the page into identical cards; use cards for activities only, and plain layout elsewhere.

## 9. Tokens as CSS

```css
:root {
  --paper:#F6F7F9; --surface:#FFFFFF; --ink:#1B2433; --ink-muted:#4A5568;
  --line:#6B7686; --line-soft:#D5DAE1;
  --action:#0B6E6E; --action-hover:#095A5A; --action-press:#074747;
  --official:#1E3A68; --official-bg:#EAEFF8;
  --draft:#4A5568;
  --edited:#4B2F8F; --edited-bg:#F0EBFA;
  --warn:#7A4F00; --warn-bg:#FFF4D6;
  --error:#A61E16; --error-bg:#FDECEA;
  --success:#1B5E34; --success-bg:#E8F4EC;
  --focus:#1E3A68;
  --space-1:4px; --space-2:8px; --space-3:12px; --space-4:16px;
  --space-5:24px; --space-6:32px; --space-7:48px;
  --radius-control:6px; --radius-container:12px;
}

.btn { min-height:44px; padding:0 20px; border-radius:var(--radius-control);
       font:600 16px/1 var(--font-ui); border:2px solid transparent; cursor:pointer; }
.btn-primary { background:var(--action); color:#fff; }
.btn-primary:hover { background:var(--action-hover); }
.btn-primary:active { background:var(--action-press); }
.btn-secondary { background:var(--surface); color:var(--action); border-color:var(--action); }
.btn-quiet { background:transparent; color:var(--action); }
.btn-destructive { background:var(--error); color:#fff; }
.btn:focus-visible { outline:3px solid var(--focus); outline-offset:2px; }
.btn[disabled] { opacity:.55; cursor:not-allowed; }

@media (prefers-reduced-motion: reduce) { * { transition:none !important; animation:none !important; } }
```

Define `--font-ui` with a system-font fallback stack so nothing depends on a font download.
