# Third-party material and licences

The full copyright notices and licence texts for assets shipped with the frontend bundle are also distributed at [`/THIRD-PARTY-NOTICES.txt`](../frontend/public/THIRD-PARTY-NOTICES.txt) (copied into `frontend/dist/THIRD-PARTY-NOTICES.txt` during `npm run build` and linked from the About page).

## Curriculum wording (NCDC Uganda and CDC Zambia)

The catalogue quotes short learning-outcome wording from the NCDC *Mathematics Syllabus* and *English Language Syllabus* (Lower Secondary Curriculum, © NCDC 2019) and from the CDC Zambia *Early Childhood Education Syllabi, 3 to 5 Years* (2024). These curricula remain the copyright of NCDC and CDC Zambia. SomaPath does not redistribute the official documents, and this repository does not contain them. Each quoted outcome carries its document and page reference so that teachers can match material to the syllabus. This limited quotation is used under fair use / fair dealing for educational, non-commercial purposes. NCDC and CDC have not reviewed or endorsed SomaPath. SomaPath's MIT licence does not cover the quoted wording.

## 1. OpenMoji pictures (CC BY-SA 4.0)

All emojis designed by OpenMoji – the open-source emoji and icon project. License: CC BY-SA 4.0.

- Source: <https://openmoji.org> (black outline and colour SVGs from <https://github.com/hfg-gmuend/openmoji>)
- Licence: Creative Commons Attribution-ShareAlike 4.0 International, <https://creativecommons.org/licenses/by-sa/4.0/>
- Used for 50 Zambia ECE pictures (31 imported 2026-10-27; 19 more added 2026-10-29 for Reception English and take-home pages: fruit, animals, everyday objects, sky and body parts). The list, with the reason each was chosen, is in `backend/scripts/openmoji-import.ts`.
- Changes:
  - Outline SVGs were converted to the studio's shape list (lines, polylines, polygons and rectangles became paths) by `backend/scripts/openmoji-import.ts`. Coordinates and shapes are unchanged. The renderers scale them from OpenMoji's 72 × 72 box and draw them with the studio's line weight.
  - Colour SVGs from the same repository (the hand, the ear and the nose use the medium-dark skin tone, `-1F3FE`) were converted by `backend/scripts/openmoji-colour-import.ts` into fill shapes drawn under the black outlines. Rotated ellipses became arc paths; colours and coordinates are unchanged.
- The converted drawings in `shared/src/openmoji-icons.ts` and `shared/src/openmoji-colour.ts` remain under CC BY-SA 4.0. Any changed version of them must be shared under the same licence.
- Credit is shown where the pictures appear: in the footer of every Zambia PDF page that prints one ("Pictures: OpenMoji (openmoji.org), CC BY-SA 4.0"), at the foot of the Zambia studio screen, on the About page and in `README.md`.
- OpenMoji does not endorse SomaPath.
- The studio's own custom drawings (groundnut, maize cob, cassava root, bottle top, plate, stick, pot, leaf, banana peel, empty tin, crumpled paper and the four geometric shapes) are original to SomaPath.

The studio's own drawings (groundnut, maize cob, cassava root, bottle top, plate, stick, pot, leaf, banana peel, empty tin, crumpled paper and the four shapes) are SomaPath's.

## Generated take-home scenes (Job 23 phase 1)

Muse Image output is labelled "Picture drawn by Muse Image (Meta) and counted by SAM 3.1". It is not an OpenMoji drawing and is not represented as covered by OpenMoji's CC BY-SA licence. Runtime image bytes stay in the pack; the supplied lead fixture remains in the brief's assets.

[Meta Model API terms](https://dev.meta.ai/legal/terms-of-service), checked 29 October 2026 (last updated 9 October), govern API outputs. Section 4.1 allocates content rights as between the parties to the extent permitted by law, while retaining responsibility for output use and recognising possible third-party rights. This is not an assurance of unique output or absence of third-party rights. Standard model IDs are used, tools/search are disabled and store:false is requested; this does not override Meta's safety-processing terms.

The backend uses sharp 0.34.5 under Apache-2.0 for print conversion and size bounds. Its binary libvips dependencies carry their own bundled licences/notices, including LGPL-2.1-or-later for libvips; retain those notices and normal dynamic native packages. [Installation/platform guidance](https://sharp.pixelplumbing.com/install/) covers Linux glibc/musl builds. Conversion runs locally and sends no new data to a third-party converter. The learner-sheet OpenMoji assets and their credits are unchanged.

## 2. Self-hosted fonts (SIL Open Font License 1.1)

Bundled in the frontend via `@fontsource/*` (WOFF/WOFF2 files in `frontend/dist/assets/`; full OFL 1.1 text in `node_modules/@fontsource/*/LICENSE` and shipped in `/THIRD-PARTY-NOTICES.txt`). Exported A4 PDFs use the PDF standard built-in Helvetica font family.

- **Andika** (`@fontsource/andika`): Copyright (c) 2004–2022 SIL International (<https://software.sil.org/andika/>). Licensed under the SIL Open Font License, Version 1.1 (<https://scripts.sil.org/OFL>), with Reserved Font Name "Andika".
- **Atkinson Hyperlegible** (`@fontsource/atkinson-hyperlegible`): Copyright 2020 Braille Institute of America, Inc. (<https://brailleinstitute.org/freefont>). Licensed under the SIL Open Font License, Version 1.1 (<https://scripts.sil.org/OFL>), with Reserved Font Name "Atkinson Hyperlegible".
- **Plus Jakarta Sans** (`@fontsource/plus-jakarta-sans`): Copyright 2020 The Plus Jakarta Sans Project Authors (<https://github.com/tokotype/PlusJakartaSans>). Licensed under the SIL Open Font License, Version 1.1 (<https://scripts.sil.org/OFL>), with Reserved Font Name "Plus Jakarta Sans".

## 3. Icons and on-screen mathematics (MIT License)

- **Tabler Icons** (`@tabler/icons-react`): Copyright (c) 2020–2026 Paweł Kuna (<https://tabler.io/icons>). Licensed under the MIT License (`node_modules/@tabler/icons-react/LICENSE`).
- **KaTeX** (`katex`, including bundled `KaTeX_*` WOFF/WOFF2/TTF font assets in `frontend/dist/assets/`): Copyright (c) 2013–2020 Khan Academy and other contributors (<https://katex.org/>). Licensed under the MIT License (`node_modules/katex/LICENSE`).

## 4. PDF preview worker and PDF vector mathematics (Apache License 2.0)

- **PDF.js** (`pdfjs-dist`, including the bundled worker `pdf.worker.min-*.mjs` in `frontend/dist/assets/`): Copyright Mozilla Foundation and contributors (<https://mozilla.github.io/pdf.js/>). Licensed under the Apache License, Version 2.0 (<https://www.apache.org/licenses/LICENSE-2.0>, `node_modules/pdfjs-dist/LICENSE`).
- **MathJax** (`@mathjax/src`, used server-side in `backend/src/adapters/pdf/math-svg.tsx` to convert checked LaTeX into SVG vector paths for React PDF): Copyright 2009–2024 The MathJax Consortium (<https://www.mathjax.org/>). Licensed under the Apache License, Version 2.0 (<https://www.apache.org/licenses/LICENSE-2.0>, `node_modules/@mathjax/src/LICENSE`).


## Generated Uganda guided-story and speaking-card pictures (Job 23 phase 2)

Guided-story and speaking-card illustrations generated through `POST /api/workbooks/picture` use the same Muse Image (`muse-image-1.0`) and SAM 3.1 (`sam-3.1`) endpoints, local `sharp` greyscale PNG conversion (`<= 1200 px`, `<= 250 KB`), and Meta Model API terms as phase 1, and are credited in the student PDF as `"Picture drawn by Muse Image (Meta) and checked by SAM 3.1"`. Runtime image bytes remain inside the signed workbook draft.
