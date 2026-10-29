/**
 * Converts the colour layer of the reviewed OpenMoji pictures into fill shapes, drawn under the black
 * outlines from openmoji-import.ts when a teacher prints in colour. Black-and-white printing is unchanged.
 *
 * OpenMoji: https://openmoji.org, licence CC BY-SA 4.0. Download the colour SVGs for the codes in
 * openmoji-icons.ts from https://raw.githubusercontent.com/hfg-gmuend/openmoji/master/color/svg/<code>.svg
 * into a folder (the hand, the ear and the nose use the medium-dark skin tone, <code>-1F3FE), then run:
 *   node --import tsx scripts/openmoji-colour-import.ts <folder>
 * The downloaded files are read as data only. Everything before the `line` group is the colour layer.
 * A rotated ellipse becomes an arc path; anything else the converter cannot represent stops the import.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { OPENMOJI_SHAPES } from '../../shared/src/openmoji-icons.ts';

/** Pictures of people's bodies use a skin tone closer to the children who use the packs. */
const SKIN_TONE: Record<string, string> = { '270B': '270B-1F3FE', '1F442': '1F442-1F3FE', '1F443': '1F443-1F3FE' };

type Fill = { kind: 'path'; d: string; colour: string } | { kind: 'circle'; cx: number; cy: number; r: number; colour: string }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; colour: string };

const attr = (tag: string, name: string): string | undefined => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
const num = (tag: string, name: string): number => {
  const value = Number(attr(tag, name));
  if (!Number.isFinite(value)) throw new Error(`Missing ${name} in ${tag.slice(0, 80)}`);
  return value;
};
const points = (tag: string): string[] => (attr(tag, 'points') ?? '').trim().split(/[\s,]+/).reduce<string[]>((pairs, value, index, all) => index % 2 ? pairs : [...pairs, `${value} ${all[index + 1]}`], []);
const round = (value: number) => Number(value.toFixed(4));

/** translate(...) and rotate(...) only: returns where the centre lands and the total rotation. */
function place(transform: string, cx: number, cy: number): { x: number; y: number; angle: number } {
  const steps = [...transform.matchAll(/(\w+)\(([^)]*)\)/g)].map(([, name, args]) => ({ name: name!, args: args!.trim().split(/[\s,]+/).map(Number) }));
  let x = cx, y = cy, angle = 0;
  for (const { name, args } of steps.reverse()) {
    if (name === 'translate') { x += args[0] ?? 0; y += args[1] ?? 0; }
    else if (name === 'rotate') {
      const [degrees = 0, ox = 0, oy = 0] = args;
      const radians = degrees * Math.PI / 180;
      const dx = x - ox, dy = y - oy;
      x = ox + dx * Math.cos(radians) - dy * Math.sin(radians); y = oy + dx * Math.sin(radians) + dy * Math.cos(radians); angle += degrees;
    } else throw new Error(`Unsupported transform ${name}`);
  }
  return { x, y, angle };
}

function convert(svg: string, code: string): Fill[] {
  const end = svg.search(/<g id="line"/);
  if (end < 0) throw new Error(`${code}: no line group.`);
  const layer = svg.slice(0, end);
  if (/<(?:use|image|text|mask|clipPath|linearGradient|radialGradient)\b|opacity=/.test(layer)) throw new Error(`${code}: unsupported SVG feature; review by hand.`);
  const fills: Fill[] = [];
  for (const [tag, name] of layer.matchAll(/<(path|circle|ellipse|line|polyline|polygon|rect)\b[^>]*>/g)) {
    const colour = (attr(tag, 'fill') ?? '#000000').toLowerCase();
    if (colour === 'none' || name === 'line' || name === 'polyline' && colour === 'none') continue;
    if (!/^#[0-9a-f]{3}([0-9a-f]{3})?$/.test(colour)) throw new Error(`${code}: fill ${colour} is not a plain colour.`);
    const transform = attr(tag, 'transform');
    if (transform && name !== 'ellipse') throw new Error(`${code}: transform on ${name}; review by hand.`);
    if (name === 'path') fills.push({ kind: 'path', d: attr(tag, 'd') ?? '', colour });
    else if (name === 'circle') fills.push({ kind: 'circle', cx: num(tag, 'cx'), cy: num(tag, 'cy'), r: num(tag, 'r'), colour });
    else if (name === 'ellipse' && !transform) fills.push({ kind: 'ellipse', cx: num(tag, 'cx'), cy: num(tag, 'cy'), rx: num(tag, 'rx'), ry: num(tag, 'ry'), colour });
    else if (name === 'ellipse') {
      const rx = num(tag, 'rx'), ry = num(tag, 'ry');
      const { x, y, angle } = place(transform!, num(tag, 'cx'), num(tag, 'cy'));
      const radians = angle * Math.PI / 180;
      const ex = rx * Math.cos(radians), ey = rx * Math.sin(radians);
      const arc = (px: number, py: number) => `A ${round(rx)} ${round(ry)} ${round(angle)} 1 0 ${round(px)} ${round(py)}`;
      fills.push({ kind: 'path', d: `M ${round(x + ex)} ${round(y + ey)} ${arc(x - ex, y - ey)} ${arc(x + ex, y + ey)} Z`, colour });
    } else if (name === 'polyline' || name === 'polygon') { const [first, ...rest] = points(tag); fills.push({ kind: 'path', d: `M ${first} ${rest.map((point) => `L ${point}`).join(' ')} Z`, colour }); }
    else { const x = num(tag, 'x'), y = num(tag, 'y'), w = num(tag, 'width'), h = num(tag, 'height'); fills.push({ kind: 'path', d: `M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z`, colour }); }
  }
  if (!fills.length || fills.some((fill) => fill.kind === 'path' && !/^\s*M/i.test(fill.d))) throw new Error(`${code}: no colour shapes, or a path without a starting point.`);
  return fills;
}

const folder = process.argv[2];
if (!folder) throw new Error('Usage: openmoji-colour-import.ts <folder with OpenMoji colour SVGs>');
const codes = Object.keys(OPENMOJI_SHAPES);
const entries = codes.map((code) => `  '${code}': ${JSON.stringify(convert(readFileSync(join(folder, `${SKIN_TONE[code] ?? code}.svg`), 'utf8'), code))},`);
const out = fileURLToPath(new URL('../../shared/src/openmoji-colour.ts', import.meta.url));
writeFileSync(out, `/**
 * GENERATED by backend/scripts/openmoji-colour-import.ts from OpenMoji colour SVGs. Do not edit by hand.
 *
 * All emojis designed by OpenMoji – the open-source emoji and icon project. License: CC BY-SA 4.0.
 * https://openmoji.org · https://creativecommons.org/licenses/by-sa/4.0/
 * Changes: only the colour layer is kept, as fill shapes drawn under the black outlines in openmoji-icons.ts;
 * rotated ellipses became arc paths; the hand, the ear and the nose use the medium-dark skin tone (1F3FE).
 */
import type { OPENMOJI_SHAPES } from './openmoji-icons.ts';
import type { ZambiaEceColourShape } from './zambia-ece-icons.ts';

export const OPENMOJI_COLOUR_FILLS = {
${entries.join('\n')}
} as const satisfies Record<keyof typeof OPENMOJI_SHAPES, readonly ZambiaEceColourShape[]>;
`);
console.log(`Wrote colour fills for ${codes.length} icons to ${out}`);
