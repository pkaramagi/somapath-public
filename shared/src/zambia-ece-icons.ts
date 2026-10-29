import { OPENMOJI_BOX, OPENMOJI_SHAPES } from './openmoji-icons.ts';
import { OPENMOJI_COLOUR_FILLS } from './openmoji-colour.ts';

/**
 * Reviewed outline drawings for Zambia ECE learner sheets. Every drawing is plain shapes in a 64 × 64
 * box, so any renderer draws the same picture and tests can inspect it. A drawing shows one object,
 * so a group of N drawings is N things to count. Recognisability still needs review by a Zambian ECE
 * teacher before release.
 */
export type ZambiaEceIconShape =
  | { kind: 'path'; d: string; fill?: 'ink' }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill?: 'ink' }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; fill?: 'ink' }
  | { kind: 'text'; x: number; y: number; size: number; value: string };

/** A coloured area drawn under the outline when a pack is printed in colour. */
export type ZambiaEceColourShape =
  | { kind: 'path'; d: string; colour: string }
  | { kind: 'circle'; cx: number; cy: number; r: number; colour: string }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; colour: string };

export type ZambiaEceIconCategory = 'food' | 'animal' | 'object' | 'nature' | 'shape' | 'money' | 'body';

interface ZambiaEceIcon {
  label: string;
  article: 'a' | 'an';
  plural: string;
  category: ZambiaEceIconCategory;
  /** Whether one drawing is one thing to count. */
  countable: boolean;
  /** False when Muse must not choose it as the counting object (money is chosen by the prepared pack). */
  museChoice?: false;
  /** The reviewed first sound of the spoken label, for initial-sound tasks. Absent when the first sound is a blend or ambiguous. */
  initialSound?: ZambiaEceInitialSound;
  shapes: readonly ZambiaEceIconShape[];
  /** OpenMoji's colour layer, for colour printing; the studio's own drawings stay outlines. */
  colourFills?: readonly ZambiaEceColourShape[];
  /** The drawing's square box: 64 for the studio's own drawings, 72 for OpenMoji. Renderers scale to fit. */
  box?: 64 | 72;
  /** Where the drawing comes from; OpenMoji drawings need the credit line on any page that prints them. */
  source?: 'openmoji';
}

/** The starter sounds named in the source (s, a, t, i, l, p, n) and reviewed distractor sounds. */
export type ZambiaEceInitialSound = 's' | 'a' | 't' | 'i' | 'l' | 'p' | 'n' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'm';
export const ZAMBIA_ECE_TARGET_SOUNDS = ['s', 'a', 't', 'i', 'l', 'p', 'n'] as const;

const path = (d: string): ZambiaEceIconShape => ({ kind: 'path', d });
/** A reviewed OpenMoji drawing (CC BY-SA 4.0), unchanged, in its own 72 × 72 box. */
const openmoji = (code: keyof typeof OPENMOJI_SHAPES): { shapes: readonly ZambiaEceIconShape[]; colourFills: readonly ZambiaEceColourShape[]; box: typeof OPENMOJI_BOX; source: 'openmoji' } =>
  ({ shapes: OPENMOJI_SHAPES[code], colourFills: OPENMOJI_COLOUR_FILLS[code], box: OPENMOJI_BOX, source: 'openmoji' });

function bottleTopCrimp(): string {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = index * Math.PI / 4;
    const point = (radius: number) => `${(32 + Math.cos(angle) * radius).toFixed(1)} ${(32 + Math.sin(angle) * radius).toFixed(1)}`;
    return `M ${point(23)} L ${point(27)}`;
  }).join(' ');
}

export const ZAMBIA_ECE_OBJECT_ICONS = {
  // Food
  'orange-outline': { label: 'orange', article: 'an', plural: 'oranges', category: 'food', countable: true, ...openmoji('1F34A') },
  'mango-outline': { label: 'mango', article: 'a', plural: 'mangoes', category: 'food', countable: true, initialSound: 'm', ...openmoji('1F96D') },
  'banana-outline': { label: 'banana', article: 'a', plural: 'bananas', category: 'food', countable: true, initialSound: 'b', ...openmoji('1F34C') },
  'groundnut-outline': { label: 'groundnut', article: 'a', plural: 'groundnuts', category: 'food', countable: true, shapes: [
    path('M 32 7 C 43 7 46 18 41 26 C 38 30 38 34 41 38 C 46 47 43 58 32 58 C 21 58 18 47 23 38 C 26 34 26 30 23 26 C 18 18 21 7 32 7 Z'),
    path('M 27 16 L 37 16 M 26 47 L 38 47'),
  ] },
  'maize-outline': { label: 'maize cob', article: 'a', plural: 'maize cobs', category: 'food', countable: true, shapes: [
    { kind: 'ellipse', cx: 32, cy: 27, rx: 11, ry: 20 },
    path('M 25 15 L 39 15 M 22 23 L 42 23 M 22 31 L 42 31 M 24 39 L 40 39 M 32 8 L 32 46'),
    path('M 21 30 C 15 42 19 54 30 59 C 27 51 27 44 29 40'),
    path('M 43 30 C 49 42 45 54 34 59 C 37 51 37 44 35 40'),
    path('M 30 59 L 32 62 L 34 59'),
  ] },
  'tomato-outline': { label: 'tomato', article: 'a', plural: 'tomatoes', category: 'food', countable: true, initialSound: 't', ...openmoji('1F345') },
  'cassava-outline': { label: 'cassava root', article: 'a', plural: 'cassava roots', category: 'food', countable: true, shapes: [
    path('M 10 20 C 18 12 36 20 52 42 C 56 48 53 52 47 49 C 32 42 16 33 10 27 C 7 24 7 22 10 20 Z'),
    path('M 22 20 C 20 25 21 29 24 32 M 36 30 C 34 35 35 39 38 41'),
    path('M 10 20 L 6 14'),
  ] },
  // Animals
  'chicken-outline': { label: 'chicken', article: 'a', plural: 'chickens', category: 'animal', countable: true, ...openmoji('1F413') },
  'chick-outline': { label: 'chick', article: 'a', plural: 'chicks', category: 'animal', countable: true, ...openmoji('1F425') },
  'goat-outline': { label: 'goat', article: 'a', plural: 'goats', category: 'animal', countable: true, initialSound: 'g', ...openmoji('1F410') },
  'cow-outline': { label: 'cow', article: 'a', plural: 'cows', category: 'animal', countable: true, initialSound: 'c', ...openmoji('1F404') },
  'dog-outline': { label: 'dog', article: 'a', plural: 'dogs', category: 'animal', countable: true, initialSound: 'd', ...openmoji('1F415') },
  'cat-outline': { label: 'cat', article: 'a', plural: 'cats', category: 'animal', countable: true, initialSound: 'c', ...openmoji('1F408') },
  'fish-outline': { label: 'fish', article: 'a', plural: 'fish', category: 'animal', countable: true, initialSound: 'f', ...openmoji('1F41F') },
  'bird-outline': { label: 'bird', article: 'a', plural: 'birds', category: 'animal', countable: true, initialSound: 'b', ...openmoji('1F426') },
  'ant-outline': { label: 'ant', article: 'an', plural: 'ants', category: 'animal', countable: true, initialSound: 'a', ...openmoji('1F41C') },
  'insect-outline': { label: 'insect', article: 'an', plural: 'insects', category: 'animal', countable: true, initialSound: 'i', ...openmoji('1F41E') },
  // Everyday objects
  'bottle-top-outline': { label: 'bottle top', article: 'a', plural: 'bottle tops', category: 'object', countable: true, shapes: [
    { kind: 'circle', cx: 32, cy: 32, r: 23 },
    { kind: 'circle', cx: 32, cy: 32, r: 16 },
    path(bottleTopCrimp()),
  ] },
  'cup-outline': { label: 'cup', article: 'a', plural: 'cups', category: 'object', countable: true, initialSound: 'c', ...openmoji('2615') },
  'spoon-outline': { label: 'spoon', article: 'a', plural: 'spoons', category: 'object', countable: true, ...openmoji('1F944') },
  'plate-outline': { label: 'plate', article: 'a', plural: 'plates', category: 'object', countable: true, initialSound: 'p', shapes: [
    { kind: 'ellipse', cx: 32, cy: 34, rx: 27, ry: 15 },
    { kind: 'ellipse', cx: 32, cy: 34, rx: 16, ry: 8 },
  ] },
  'basket-outline': { label: 'basket', article: 'a', plural: 'baskets', category: 'object', countable: true, initialSound: 'b', ...openmoji('1F9FA') },
  'ball-outline': { label: 'ball', article: 'a', plural: 'balls', category: 'object', countable: true, initialSound: 'b', ...openmoji('26BD') },
  'pencil-outline': { label: 'pencil', article: 'a', plural: 'pencils', category: 'object', countable: true, initialSound: 'p', ...openmoji('270F') },
  'book-outline': { label: 'book', article: 'a', plural: 'books', category: 'object', countable: true, initialSound: 'b', ...openmoji('1F4D6') },
  'stone-outline': { label: 'stone', article: 'a', plural: 'stones', category: 'nature', countable: true, ...openmoji('1FAA8') },
  'stick-outline': { label: 'stick', article: 'a', plural: 'sticks', category: 'nature', countable: true, shapes: [
    path('M 8 49 L 52 14 L 56 18 L 12 53 Z'),
    path('M 34 31 L 38 20 L 41 21'),
  ] },
  'pot-outline': { label: 'pot', article: 'a', plural: 'pots', category: 'object', countable: true, initialSound: 'p', shapes: [
    path('M 15 26 C 6 34 8 54 22 57 L 42 57 C 56 54 58 34 49 26'),
    { kind: 'ellipse', cx: 32, cy: 25, rx: 18, ry: 5 },
    path('M 11 33 L 5 33 M 53 33 L 59 33'),
  ] },
  'leaf-outline': { label: 'leaf', article: 'a', plural: 'leaves', category: 'nature', countable: true, initialSound: 'l', shapes: [
    path('M 10 52 C 10 26 30 10 54 10 C 54 34 38 54 10 52 Z'),
    path('M 10 52 L 42 22 M 22 41 L 22 31 M 30 33 L 30 22 M 22 41 L 32 42 M 30 33 L 40 34'),
  ] },
  'tree-outline': { label: 'tree', article: 'a', plural: 'trees', category: 'nature', countable: true, initialSound: 't', ...openmoji('1F333') },
  'nest-outline': { label: 'nest', article: 'a', plural: 'nests', category: 'nature', countable: true, initialSound: 'n', ...openmoji('1FABA') },
  'sun-outline': { label: 'sun', article: 'a', plural: 'suns', category: 'nature', countable: false, initialSound: 's', ...openmoji('2600') },
  'moon-outline': { label: 'moon', article: 'a', plural: 'moons', category: 'nature', countable: false, ...openmoji('1F319') },
  'star-outline': { label: 'star', article: 'a', plural: 'stars', category: 'nature', countable: false, ...openmoji('2B50') },
  // Added 2026-10-29 (OpenMoji) for Reception English and take-home pages. A first sound is given only when the
  // spoken name starts with one clear sound: sheep, chair, shoe (digraphs) and broom, frog (blends) have none.
  'egg-outline': { label: 'egg', article: 'an', plural: 'eggs', category: 'food', countable: true, initialSound: 'e', ...openmoji('1F95A') },
  'apple-outline': { label: 'apple', article: 'an', plural: 'apples', category: 'food', countable: true, initialSound: 'a', ...openmoji('1F34E') },
  'bone-outline': { label: 'bone', article: 'a', plural: 'bones', category: 'object', countable: true, museChoice: false, initialSound: 'b', ...openmoji('1F9B4') },
  'sheep-outline': { label: 'sheep', article: 'a', plural: 'sheep', category: 'animal', countable: true, ...openmoji('1F411') },
  'pig-outline': { label: 'pig', article: 'a', plural: 'pigs', category: 'animal', countable: true, initialSound: 'p', ...openmoji('1F416') },
  'bat-outline': { label: 'bat', article: 'a', plural: 'bats', category: 'animal', countable: true, initialSound: 'b', ...openmoji('1F987') },
  'frog-outline': { label: 'frog', article: 'a', plural: 'frogs', category: 'animal', countable: true, ...openmoji('1F438') },
  'hat-outline': { label: 'hat', article: 'a', plural: 'hats', category: 'object', countable: true, initialSound: 'h', ...openmoji('1F452') },
  'cap-outline': { label: 'cap', article: 'a', plural: 'caps', category: 'object', countable: true, initialSound: 'c', ...openmoji('1F9E2') },
  'axe-outline': { label: 'axe', article: 'an', plural: 'axes', category: 'object', countable: true, museChoice: false, initialSound: 'a', ...openmoji('1FA93') },
  'pen-outline': { label: 'pen', article: 'a', plural: 'pens', category: 'object', countable: true, initialSound: 'p', ...openmoji('1F58A') },
  'house-outline': { label: 'house', article: 'a', plural: 'houses', category: 'object', countable: true, museChoice: false, initialSound: 'h', ...openmoji('1F3E0') },
  'bucket-outline': { label: 'bucket', article: 'a', plural: 'buckets', category: 'object', countable: true, initialSound: 'b', ...openmoji('1FAA3') },
  'broom-outline': { label: 'broom', article: 'a', plural: 'brooms', category: 'object', countable: true, ...openmoji('1F9F9') },
  'chair-outline': { label: 'chair', article: 'a', plural: 'chairs', category: 'object', countable: true, ...openmoji('1FA91') },
  'bed-outline': { label: 'bed', article: 'a', plural: 'beds', category: 'object', countable: true, museChoice: false, initialSound: 'b', ...openmoji('1F6CF') },
  'shoe-outline': { label: 'shoe', article: 'a', plural: 'shoes', category: 'object', countable: true, ...openmoji('1F45F') },
  'log-outline': { label: 'log', article: 'a', plural: 'logs', category: 'nature', countable: true, initialSound: 'l', ...openmoji('1FAB5') },
  // Rubbish, for sorting what goes in the bin (not counting objects)
  'peel-outline': { label: 'banana peel', article: 'a', plural: 'banana peels', category: 'object', countable: false, shapes: [
    path('M 29 8 L 35 8 L 35 20 L 29 20 Z'),
    path('M 28 20 L 36 20 L 37 30 C 45 34 53 43 56 54 C 49 51 43 46 38 41 L 36 56 C 34 59 30 59 28 56 L 26 41 C 21 46 15 51 8 54 C 11 43 19 34 27 30 Z'),
  ] },
  'tin-outline': { label: 'empty tin', article: 'an', plural: 'empty tins', category: 'object', countable: false, shapes: [
    { kind: 'ellipse', cx: 32, cy: 14, rx: 16, ry: 5 },
    path('M 16 14 L 16 50 C 16 57 48 57 48 50 L 48 14'),
    path('M 16 26 C 16 31 48 31 48 26 M 16 40 C 16 45 48 45 48 40'),
  ] },
  'paper-outline': { label: 'crumpled paper', article: 'a', plural: 'pieces of crumpled paper', category: 'object', countable: false, shapes: [
    path('M 12 30 L 20 15 L 32 20 L 44 11 L 53 25 L 56 40 L 46 53 L 32 48 L 18 54 L 9 42 Z'),
    path('M 20 15 L 28 32 L 18 54 M 44 11 L 37 30 L 46 53 M 28 32 L 37 30 M 9 42 L 28 32 M 37 30 L 56 40'),
  ] },
  // Keeping clean
  'soap-outline': { label: 'soap', article: 'a', plural: 'bars of soap', category: 'object', countable: false, ...openmoji('1F9FC') },
  'toothbrush-outline': { label: 'toothbrush', article: 'a', plural: 'toothbrushes', category: 'object', countable: false, ...openmoji('1FAA5') },
  // Parts of the body, for the senses (not counting objects)
  'eye-outline': { label: 'eye', article: 'an', plural: 'eyes', category: 'body', countable: false, ...openmoji('1F441') },
  'ear-outline': { label: 'ear', article: 'an', plural: 'ears', category: 'body', countable: false, ...openmoji('1F442') },
  'hand-outline': { label: 'hand', article: 'a', plural: 'hands', category: 'body', countable: false, ...openmoji('270B') },
  'nose-outline': { label: 'nose', article: 'a', plural: 'noses', category: 'body', countable: false, initialSound: 'n', ...openmoji('1F443') },
  // Shapes, for tracing and matching (not counting objects)
  'circle-shape': { label: 'circle', article: 'a', plural: 'circles', category: 'shape', countable: false, shapes: [{ kind: 'circle', cx: 32, cy: 32, r: 24 }] },
  'square-shape': { label: 'square', article: 'a', plural: 'squares', category: 'shape', countable: false, shapes: [path('M 10 10 L 54 10 L 54 54 L 10 54 Z')] },
  'triangle-shape': { label: 'triangle', article: 'a', plural: 'triangles', category: 'shape', countable: false, shapes: [path('M 32 8 L 57 54 L 7 54 Z')] },
  'rectangle-shape': { label: 'rectangle', article: 'a', plural: 'rectangles', category: 'shape', countable: false, shapes: [path('M 4 18 L 60 18 L 60 46 L 4 46 Z')] },
  // Money: schematic drawings labelled with their value; not copies of official designs
  'coin-50n': { label: '50 ngwee coin', article: 'a', plural: '50 ngwee coins', category: 'money', countable: true, museChoice: false, shapes: [
    { kind: 'circle', cx: 32, cy: 32, r: 17 }, { kind: 'text', x: 32, y: 37, size: 13, value: '50n' },
  ] },
  'coin-k1': { label: 'K1 coin', article: 'a', plural: 'K1 coins', category: 'money', countable: true, museChoice: false, shapes: [
    { kind: 'circle', cx: 32, cy: 32, r: 21 }, { kind: 'circle', cx: 32, cy: 32, r: 16 }, { kind: 'text', x: 32, y: 38, size: 16, value: 'K1' },
  ] },
  'coin-k2': { label: 'K2 coin', article: 'a', plural: 'K2 coins', category: 'money', countable: true, museChoice: false, shapes: [
    path('M 32 8 L 50 15 L 56 33 L 47 50 L 30 56 L 14 47 L 8 30 L 16 14 Z'), { kind: 'text', x: 32, y: 38, size: 16, value: 'K2' },
  ] },
  'coin-k5': { label: 'K5 coin', article: 'a', plural: 'K5 coins', category: 'money', countable: true, museChoice: false, shapes: [
    { kind: 'circle', cx: 32, cy: 32, r: 26 }, { kind: 'circle', cx: 32, cy: 32, r: 20 }, { kind: 'text', x: 32, y: 38, size: 17, value: 'K5' },
  ] },
  'note-k10': { label: 'K10 note', article: 'a', plural: 'K10 notes', category: 'money', countable: true, museChoice: false, shapes: [
    path('M 3 17 L 61 17 L 61 47 L 3 47 Z'), path('M 8 22 L 56 22 L 56 42 L 8 42 Z'), { kind: 'text', x: 32, y: 37, size: 13, value: 'K10' },
  ] },
} as const satisfies Record<string, ZambiaEceIcon>;

export type ZambiaEceObjectIconKey = keyof typeof ZAMBIA_ECE_OBJECT_ICONS;

/** Objects Muse may choose for children to count: one plain thing per drawing. */
export const ZAMBIA_ECE_COUNTABLE_ICON_KEYS = (Object.keys(ZAMBIA_ECE_OBJECT_ICONS) as ZambiaEceObjectIconKey[])
  .filter((key) => { const icon: ZambiaEceIcon = ZAMBIA_ECE_OBJECT_ICONS[key]; return icon.countable && icon.museChoice !== false; });

/**
 * Rules for "circle the pictures" rows. The teacher says the rule; the learner circles every picture
 * that fits it. Each rule lists the pictures that fit (`yes`) and those that clearly do not (`no`);
 * a picture in neither list cannot be used with that rule, so every row has one checkable answer.
 * Size rules show one picture drawn big or small.
 */
export const ZAMBIA_ECE_CIRCLE_RULES = {
  living: { say: 'Circle the living things.',
    yes: ['chicken-outline', 'chick-outline', 'goat-outline', 'cow-outline', 'dog-outline', 'cat-outline', 'fish-outline', 'bird-outline', 'ant-outline', 'insect-outline', 'tree-outline'],
    no: ['stone-outline', 'cup-outline', 'ball-outline', 'book-outline', 'pot-outline', 'spoon-outline', 'plate-outline', 'pencil-outline', 'basket-outline', 'bottle-top-outline'] },
  rubbish: { say: 'Circle the rubbish that goes in the bin.',
    yes: ['peel-outline', 'tin-outline', 'paper-outline'],
    no: ['book-outline', 'ball-outline', 'cup-outline', 'orange-outline', 'pencil-outline', 'spoon-outline'] },
  'keeps-clean': { say: 'Circle the things we use to keep our body clean.',
    yes: ['soap-outline', 'toothbrush-outline'],
    no: ['ball-outline', 'stone-outline', 'book-outline', 'pencil-outline', 'pot-outline'] },
  'night-sky': { say: 'Circle what we see in the sky at night.', yes: ['moon-outline', 'star-outline'], no: ['sun-outline'] },
  'day-sky': { say: 'Circle what we see in the sky in the daytime.', yes: ['sun-outline'], no: ['moon-outline', 'star-outline'] },
  'see-with': { say: 'Circle the part of the body we see with.', yes: ['eye-outline'], no: ['ear-outline', 'hand-outline'] },
  'hear-with': { say: 'Circle the part of the body we hear with.', yes: ['ear-outline'], no: ['eye-outline', 'hand-outline'] },
  'touch-with': { say: 'Circle the part of the body we touch and feel with.', yes: ['hand-outline'], no: ['eye-outline', 'ear-outline'] },
  // Reception English (added 2026-10-29). Each picture is reviewed as fitting or not fitting the spoken rule.
  moo: { say: 'Circle the animal that says moo.', yes: ['cow-outline'], no: ['sheep-outline', 'cat-outline', 'dog-outline', 'chicken-outline', 'pig-outline'] },
  baa: { say: 'Circle the animal that says baa.', yes: ['sheep-outline'], no: ['cow-outline', 'cat-outline', 'dog-outline', 'chicken-outline', 'pig-outline'] },
  meow: { say: 'Circle the animal that says meow.', yes: ['cat-outline'], no: ['cow-outline', 'sheep-outline', 'dog-outline', 'chicken-outline', 'pig-outline'] },
  woof: { say: 'Circle the animal that says woof.', yes: ['dog-outline'], no: ['cow-outline', 'sheep-outline', 'cat-outline', 'chicken-outline', 'pig-outline'] },
  'rhymes-with-cat': { say: 'Circle the pictures that rhyme with cat.', yes: ['hat-outline', 'bat-outline'], no: ['dog-outline', 'sun-outline', 'cup-outline', 'pen-outline', 'egg-outline'] },
  'rhymes-with-log': { say: 'Circle the pictures that rhyme with log.', yes: ['dog-outline', 'frog-outline'], no: ['cat-outline', 'sun-outline', 'cup-outline', 'hat-outline', 'bed-outline'] },
  fruit: { say: 'Circle the fruit.', yes: ['orange-outline', 'mango-outline', 'banana-outline', 'apple-outline'], no: ['ball-outline', 'cup-outline', 'stone-outline', 'shoe-outline', 'pen-outline', 'chair-outline'] },
  animals: { say: 'Circle the animals.', yes: ['cow-outline', 'goat-outline', 'dog-outline', 'cat-outline', 'pig-outline', 'sheep-outline'], no: ['cup-outline', 'ball-outline', 'chair-outline', 'bucket-outline', 'house-outline', 'apple-outline'] },
  'we-wear': { say: 'Circle the things we wear.', yes: ['hat-outline', 'cap-outline', 'shoe-outline'], no: ['cup-outline', 'ball-outline', 'chair-outline', 'bucket-outline', 'egg-outline'] },
  big: { say: 'Circle the big one.', size: 'big' },
  small: { say: 'Circle the small one.', size: 'small' },
} as const satisfies Record<string, { say: string; yes?: readonly ZambiaEceObjectIconKey[]; no?: readonly ZambiaEceObjectIconKey[]; size?: 'big' | 'small' }>;
export type ZambiaEceCircleRule = keyof typeof ZAMBIA_ECE_CIRCLE_RULES;

/** Dotted shapes to trace, in the same 64 x 72 box as the numerals. */
export const ZAMBIA_ECE_SHAPE_TRACES = {
  circle: { path: 'M 32 12 C 46 12 56 22 56 36 C 56 50 46 60 32 60 C 18 60 8 50 8 36 C 8 22 18 12 32 12', start: { x: 32, y: 12 }, model: 'circle-shape' },
  square: { path: 'M 10 14 L 54 14 L 54 58 L 10 58 Z', start: { x: 10, y: 14 }, model: 'square-shape' },
  triangle: { path: 'M 32 10 L 57 60 L 7 60 Z', start: { x: 32, y: 10 }, model: 'triangle-shape' },
} as const;
export type ZambiaEceShapeTrace = keyof typeof ZAMBIA_ECE_SHAPE_TRACES;

/** Wide pre-writing patterns traced from left to right, in a 200 x 64 box. */
export const ZAMBIA_ECE_PATTERN_TRACES = {
  'sideways-line': { path: 'M 14 32 L 186 32', start: { x: 14, y: 32 }, viewBox: { y: 16, height: 32 } },
  // Reception pre-writing strokes (0.2.9.8.1): standing, right-slanting and left-slanting lines, and humps (semicircles).
  'standing-lines': { path: 'M 20 10 L 20 54 M 46 10 L 46 54 M 72 10 L 72 54 M 98 10 L 98 54 M 124 10 L 124 54 M 150 10 L 150 54 M 176 10 L 176 54', start: { x: 20, y: 10 } },
  'right-slanting-lines': { path: 'M 14 54 L 32 10 M 40 54 L 58 10 M 66 54 L 84 10 M 92 54 L 110 10 M 118 54 L 136 10 M 144 54 L 162 10 M 170 54 L 188 10', start: { x: 14, y: 54 } },
  'left-slanting-lines': { path: 'M 14 10 L 32 54 M 40 10 L 58 54 M 66 10 L 84 54 M 92 10 L 110 54 M 118 10 L 136 54 M 144 10 L 162 54 M 170 10 L 188 54', start: { x: 14, y: 10 } },
  humps: { path: 'M 14 50 A 12 12 0 0 1 38 50 A 12 12 0 0 1 62 50 A 12 12 0 0 1 86 50 A 12 12 0 0 1 110 50 A 12 12 0 0 1 134 50 A 12 12 0 0 1 158 50 A 12 12 0 0 1 182 50', start: { x: 14, y: 50 } },
  'tall-short-lines': { path: 'M 20 10 L 20 54 M 46 30 L 46 54 M 72 10 L 72 54 M 98 30 L 98 54 M 124 10 L 124 54 M 150 30 L 150 54 M 176 10 L 176 54', start: { x: 20, y: 10 } },
  zigzag: { path: 'M 14 50 L 38 14 L 62 50 L 86 14 L 110 50 L 134 14 L 158 50 L 182 14', start: { x: 14, y: 50 } },
  circles: { path: 'M 22 32 C 22 21 31 16 38 16 C 47 16 54 23 54 32 C 54 41 47 48 38 48 C 29 48 22 41 22 32 M 72 32 C 72 21 81 16 88 16 C 97 16 104 23 104 32 C 104 41 97 48 88 48 C 79 48 72 41 72 32 M 122 32 C 122 21 131 16 138 16 C 147 16 154 23 154 32 C 154 41 147 48 138 48 C 129 48 122 41 122 32', start: { x: 22, y: 32 } },
} as const;
export type ZambiaEcePatternTrace = keyof typeof ZAMBIA_ECE_PATTERN_TRACES;

export const ZAMBIA_ECE_NUMERAL_TRACES = {
  1: { path: 'M 18 23 L 31 10 L 31 63', start: { x: 18, y: 23 } },
  2: { path: 'M 15 22 C 17 8 43 7 47 21 C 50 32 38 41 17 59 L 49 59', start: { x: 15, y: 22 } },
  3: { path: 'M 15 16 C 26 7 44 10 47 22 C 49 30 41 35 31 36 C 41 36 49 42 48 51 C 46 64 28 68 15 58', start: { x: 15, y: 16 } },
  4: { path: 'M 43 9 L 13 45 L 52 45 L 43 45 L 43 64', start: { x: 43, y: 9 } },
  5: { path: 'M 49 11 L 20 11 L 17 34 C 29 28 47 31 49 46 C 51 62 30 69 14 58', start: { x: 49, y: 11 } },
  6: { path: 'M 44 12 C 30 8 16 20 16 40 C 16 56 24 63 33 63 C 43 63 48 56 48 48 C 48 39 41 34 33 34 C 25 34 18 39 16 46', start: { x: 44, y: 12 } },
  7: { path: 'M 14 11 L 50 11 L 26 63', start: { x: 14, y: 11 } },
  8: { path: 'M 32 9 C 24 9 17 14 17 21 C 17 28 24 32 32 36 C 41 40 49 45 49 52 C 49 59 42 64 32 64 C 22 64 15 59 15 52 C 15 45 23 40 32 36 C 40 32 47 28 47 21 C 47 14 40 9 32 9', start: { x: 32, y: 9 } },
  9: { path: 'M 47 24 C 47 15 41 10 33 10 C 24 10 17 16 17 24 C 17 32 24 37 32 37 C 40 37 47 32 47 24 L 47 40 C 47 54 40 63 22 63', start: { x: 47, y: 24 } },
  10: { path: 'M 6 22 L 15 12 L 15 63 M 40 11 C 30 11 25 22 25 37 C 25 52 30 63 40 63 C 50 63 55 52 55 37 C 55 22 50 11 40 11 Z', start: { x: 6, y: 22 } },
} as const;

export type ZambiaEceTraceNumeral = keyof typeof ZAMBIA_ECE_NUMERAL_TRACES;

export function isZambiaEceObjectIconKey(value: string): value is ZambiaEceObjectIconKey {
  return Object.hasOwn(ZAMBIA_ECE_OBJECT_ICONS, value);
}

export function isZambiaEceTraceNumeral(value: number): value is ZambiaEceTraceNumeral {
  return Object.hasOwn(ZAMBIA_ECE_NUMERAL_TRACES, value);
}

/** True when any OpenMoji drawing appears in this content, so the page must carry the OpenMoji credit. */
export function usesOpenMoji(content: unknown): boolean {
  const text = JSON.stringify(content);
  return (Object.keys(ZAMBIA_ECE_OBJECT_ICONS) as ZambiaEceObjectIconKey[])
    .some((key) => 'source' in ZAMBIA_ECE_OBJECT_ICONS[key] && text.includes(`"${key}"`));
}
