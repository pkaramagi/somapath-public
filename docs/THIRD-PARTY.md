# Third-party material

## OpenMoji pictures

All emojis designed by OpenMoji – the open-source emoji and icon project. License: CC BY-SA 4.0.

- Source: <https://openmoji.org> (black outline SVGs from <https://github.com/hfg-gmuend/openmoji>)
- Licence: Creative Commons Attribution-ShareAlike 4.0, <https://creativecommons.org/licenses/by-sa/4.0/>
- Used for 50 Zambia ECE pictures (31 from 2026-10-27; 19 more added 2026-10-29 for Reception English and take-home pages) (fruit, animals, everyday objects, sky and body parts). The list, with the reason each was chosen, is in `backend/scripts/openmoji-import.ts`.
- Changes: the SVG elements were converted to the studio's shape list (lines, polylines, polygons and rectangles became paths) by `backend/scripts/openmoji-import.ts`. Coordinates and shapes are unchanged. The renderers scale them from OpenMoji's 72 × 72 box and draw them with the studio's line weight.
- Colour printing: the colour layer of the same pictures (colour SVGs from the same repository; the hand, the ear and the nose use the medium-dark skin tone, `-1F3FE`) is converted by `backend/scripts/openmoji-colour-import.ts` into fill shapes drawn under the black outlines. Rotated ellipses became arc paths; colours and coordinates are unchanged. They are in `shared/src/openmoji-colour.ts`.
- The converted drawings in `shared/src/openmoji-icons.ts` and `shared/src/openmoji-colour.ts` remain under CC BY-SA 4.0. Any changed version of them must be shared under the same licence.
- Credit is shown where the pictures appear: in the footer of every Zambia PDF page that prints one ("Pictures: OpenMoji (openmoji.org), CC BY-SA 4.0") and at the foot of the Zambia studio screen.
- OpenMoji does not endorse SomaPath.

The studio's own drawings (groundnut, maize cob, cassava root, bottle top, plate, stick, pot, leaf, banana peel, empty tin, crumpled paper and the four shapes) are SomaPath's.

## Generated take-home scenes (Job 23 phase 1)

Muse Image output is labelled "Picture drawn by Muse Image (Meta) and counted by SAM 3.1". It is not an OpenMoji drawing and is not represented as covered by OpenMoji's CC BY-SA licence. Runtime image bytes stay in the pack; the supplied lead fixture remains in the brief's assets.

[Meta Model API terms](https://dev.meta.ai/legal/terms-of-service), checked 29 October 2026 (last updated 9 October), govern API outputs. Section 4.1 allocates content rights as between the parties to the extent permitted by law, while retaining responsibility for output use and recognising possible third-party rights. This is not an assurance of unique output or absence of third-party rights. Standard model IDs are used, tools/search are disabled and store:false is requested; this does not override Meta's safety-processing terms.

The backend uses sharp 0.34.5 under Apache-2.0 for print conversion and size bounds. Its binary libvips dependencies carry their own bundled licences/notices, including LGPL-2.1-or-later for libvips; retain those notices and normal dynamic native packages. [Installation/platform guidance](https://sharp.pixelplumbing.com/install/) covers Linux glibc/musl builds. Conversion runs locally and sends no new data to a third-party converter. The learner-sheet OpenMoji assets and their credits are unchanged.


## Generated Uganda guided-story and speaking-card pictures (Job 23 phase 2)

Guided-story and speaking-card illustrations generated through `POST /api/workbooks/picture` use the same Muse Image (`muse-image-1.0`) and SAM 3.1 (`sam-3.1`) endpoints, local `sharp` greyscale PNG conversion (`<= 1200 px`, `<= 250 KB`), and Meta Model API terms as phase 1, and are credited in the student PDF as `"Picture drawn by Muse Image (Meta) and checked by SAM 3.1"`. Runtime image bytes remain inside the signed workbook draft.
