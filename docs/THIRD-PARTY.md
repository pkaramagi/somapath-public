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
