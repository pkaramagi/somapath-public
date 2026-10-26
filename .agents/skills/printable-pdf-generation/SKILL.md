---
name: printable-pdf-generation
description: Produce clean, reliable A4 printable math workbooks and separate answer keys from validated workbook data.
---

# Printable PDF Generation Skill

## Use this skill when
Creating or updating PDF export, page layout, print preview, page breaks, worksheet styling, or answer-key generation.

## Requirements
- Use the project's selected PDF library consistently; prefer `pdf-lib` for direct PDF manipulation or `@react-pdf/renderer` if component-based PDF layout is more maintainable.
- Generate A4 pages with consistent margins and a predictable print-safe layout.
- Use validated structured data as the source of truth; do not generate PDF markup directly from raw model text.
- Escape or render user/model text safely. Do not interpret generated text as HTML or executable content.
- Use readable type sizes, high contrast, and ample writing space for children.
- Prevent headings from being stranded at the bottom of a page and avoid splitting a question from its answer space where possible.
- Include workbook title, grade/year, topic, objective reference, page numbers where useful, and clear student name/date fields if appropriate.
- Keep the student workbook and answer key as separate exports. Do not reveal answers in the student-facing version.
- Ensure answer-key values are derived from validated activity data and deterministic calculations where possible.
- Test long instructions, many activities, special characters, multi-page output, and empty/invalid content.
- Make downloads use clear filenames and correct MIME types.

## Definition of done
- PDF opens in common readers and prints at A4 size.
- Content does not clip or overlap.
- Page breaks and writing areas are usable.
- Student and answer-key PDFs are distinct and correct.
