# Zambia early-childhood curriculum source

## Source record

Metadata below is recorded from the supplied Markdown and extraction metadata. It is an intake record, not a verified objective catalogue or a claim about current implementation.

| Field | Recorded value |
|---|---|
| Title | Early Childhood Education Syllabi |
| Country | Zambia |
| Developing body | Curriculum Development Centre, Lusaka |
| Publisher | Zambia Educational Publishing House |
| Publication year | 2024 |
| Overall age coverage | Ages 3 to 5, according to the preface |
| PDF length | 96 physical pages |
| Original source URL | Not supplied |
| Current implementation status | Stage 1 extraction complete for scoped English Language and Pre-Mathematics and Science content; not implemented |
| Objective verification | Source rows checked as documented in the extraction files; no objectives verified or promoted for the app catalogue |
| Rights | The supplied text carries an all-rights-reserved notice; redistribution permission has not been established |

## Files

- [Full extracted text](source/full.md): the supplied Markdown, including its original HTML tables.
- [Original PDF](source/b588d82e-8c89-4d90-9c7d-482da8c65549_origin.pdf): use rendered pages to check wording, table columns and printed page numbers.
- [Page-indexed extraction](source/b588d82e-8c89-4d90-9c7d-482da8c65549_content_list.json): text and table blocks with zero-based `page_idx` values.
- [Extraction layout](source/layout.json), the other extraction JSON files, and `source/images/`: retained with the source for traceability.
- [English Language Stage 1 extraction](../../../ZAMBIA-ECE-ENGLISH.md): Sections A and B, with source wording, page references, verification status and proposed delivery classifications kept separate from source content.
- [Pre-Mathematics and Science Stage 1 extraction](../../../ZAMBIA-ECE-PREMATHS.md): Sections A and B, with every competence checked against rendered PDF pages.

The complete uploaded bundle was moved into `source/` without changing file contents. Original upload folder:

```text
EARLY-CHILDHOOD-EDUCATION-Syllabi-3-to-5-Year-5-02-2024-FINAL-CORRECTED-FOR-PRINTING-23.pdf-e564f834-9947-4e09-8260-16373633480a
```

## Coverage

The supplied text includes English Language, Zambian Languages, Pre-Mathematics and Science, and Creative and Technology Studies. Keep the full source together; extract individual objectives into a separate catalogue after review.

Starting points for the workbook's numeracy content, using the supplied extraction's page mapping:

| Section | Location | Printed pages | Physical PDF pages (1-based) |
|---|---|---|---|
| A | Pre-Mathematics and Science introduction and guidance | 27-30 | 34-37 |
| A | Pre-Mathematics and Science competence tables | 31-36 | 38-43 |
| B | Pre-Mathematics and Science competence tables | 74-78 | 81-85 |

Physical PDF page = `page_idx + 1`. Record both physical and printed pages when reviewing an objective; the Markdown alone does not preserve page breaks.

## Review notes

1. **Age-label discrepancy:** the extracted Section A heading and contents say ages 4-5, while the language and Pre-Mathematics introductions describe Section A as ages 3-4 and Section B as ages 4-5. The Zambian Languages introduction calls these Nursery and Reception respectively. Preserve the source wording and confirm the discrepancy on rendered PDF pages before assigning app age labels.
2. **PDF text encoding:** direct text extraction from the supplied PDF produces garbled text. Use the supplied Markdown as a transcription aid and rendered PDF pages as the visual comparison source. Do not treat a successful text extraction as verification.
3. **Integrated learning area:** the source combines mathematics and science. Preserve the learning-area name and distinguish a specific competence from its suggested learning activities and expected standard. A broad competence must not lose its number ranges or other teaching constraints during extraction.
4. **Identifiers:** competence codes repeat across learning areas. App objective IDs must also distinguish country, curriculum edition, learning area and section so records cannot collide.
5. **Provenance:** the original download URL and implementation status remain unknown. Do not label this edition current or mark extracted objectives verified until the necessary source checks are complete.

## Stage 1 status

The scoped Stage 1 extraction is complete for Section A and Section B of **1.1 English Language** and **2.1 Pre-Mathematics and Science**. Every Pre-Mathematics and Science competence and every English Pre-reading and Pre-writing competence was compared with rendered PDF pages. Every English Listening and Speaking code was checked; the extraction file identifies the wording sample that was fully compared and labels the remaining column text as Markdown-only.

The two extraction files also record source discrepancies, merged-cell interpretations, page mappings and suggested small starting sets. Their delivery-fit and strand fields are explicitly project proposals, not syllabus content.

Nothing in these files is verified for or promoted into the app catalogue. A reviewer must compare the Stage 1 records with the PDF before Stage 2 format design begins. Do not create records under `backend/data/curriculum/` from this source record.
