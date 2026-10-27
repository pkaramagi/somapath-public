# Zambia early childhood: UX review

Reviewed on 2026-10-27 in demo mode at 1280 px and 390 px, for the Nursery "Recognise numbers" pack (Choose → Review and edit → Export). Reader: whoever implements the changes.

A nursery or reception teacher wants to know three things quickly: **what will I get, what do I need, and how do I run it with the children**. The current screens are correct and safe but read like a data form: syllabus codes first, every sentence an open text box, and the picture sheet (the part children use) shown as a blank grey box.

## What works

- Three steps, the same as the Uganda studio; Demo / AI switch; edits can be restored one by one.
- Exact syllabus wording and source are kept and shown.
- Four separate printables, each with a preview; no marks or answer key for this age.

## Problems, most important first

1. **The review page is a wall of 14 open text boxes** (about 3,900 px on a laptop, 5,500 px on a phone). Every box repeats a status badge, a "Restore prepared wording" button and the sentence "Restore is unavailable because this wording has not been edited". A teacher cannot see the pack as it will print.
2. **The learner picture sheet is a blank grey box on screen.** It is the most important part for this age and the only part with pictures. It must be visible as pictures, not an embedded PDF that may not render (it did not render in Edge headless, and embeds are unreliable on phones).
3. **"What you get" and "what you need" are missing from Choose.** The teacher must create a pack before learning that it has four parts, which materials to collect (oranges, bottle tops, cups) or how long it takes.
4. **Syllabus codes lead the Choose screen** ("0.1.1.2.1", "0.1.1 EXPLORING MY WORLD"). Codes matter for records but should sit under the plain-language name of the activity.
5. **Export asks for four tick-boxes** before any download; two repeat the review sign-off. Each disabled Download button repeats the same reason. There is no single "Download the whole pack" action, so printing means four downloads.
6. **Demo labels repeat on every field** ("Demo content — not from live Muse" appears 12+ times). One clear page-level notice is enough; per-item labels should show only where a part differs (edited, or kept because Muse's version failed).
7. **The locked syllabus block at the top of Review repeats Choose** and pushes the pack below the fold.

## Proposed design

**Choose**
- One card per activity, named in plain words ("Recognise numbers 1 to 10"), with a small picture from the sheet, the age (Nursery 3–4 / Reception 4–5), the time (for example 20–30 minutes) and the materials to collect.
- "You will get 4 printable pages": teacher card, picture sheet, observation checklist, parent page, each with a one-line purpose and a thumbnail.
- Syllabus code, competence and expected standard in a collapsed "Syllabus details" section.

**Review — show the pack as it prints, edit on request**
- Four tabs or stacked cards in print order: **Teacher card · Picture sheet · Checklist · Parent page**.
- Each card shows the content as readable text (story as a paragraph, prompts as a numbered list, steps as a list) with one **Edit** button per card. Editing opens that card's text fields; **Save** / **Cancel** / **Undo my changes** appear only while editing or after an edit.
- The picture sheet is drawn on screen with the same checked icons and numerals as the PDF (a simple grid of pictures and numerals), with "Pictures and counts are checked and cannot be edited".
- One status line per card: "Prepared", "Written by Muse", "Edited by you" or "Prepared wording kept: Muse's version failed a check".
- One sign-off at the bottom: "I have read the pack and checked the pictures".

**Export**
- One primary button: **Download the whole pack (4 pages)** as a single PDF in print order, plus the four separate downloads underneath.
- One short checklist (two items at most): "No learner names or private information" and "This pack practises part of the competence". The review sign-off covers the rest.
- One reason line when downloads are disabled, not one per button.

**Language and size for this age group**
- Plain words: "picture sheet" rather than "learner sheet"; "how to run it" rather than "spoken prompts".
- Larger tap targets and text on phones; no element under 44 px tall.

## Who changes what

- Frontend (Choose, Review, Export screens and styles): `frontend/src/features/zambia-ece/*.tsx`, `frontend/src/styles/*.css`.
- Backend, only for the single combined PDF: `backend/src/adapters/pdf/zambia-ece-document.tsx` and the export route.
- An on-screen picture sheet needs the icon data from `shared/src/zambia-ece-icons.ts` (read-only use).
