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
}

/** The starter sounds named in the source (s, a, t, i, l, p, n) and reviewed distractor sounds. */
export type ZambiaEceInitialSound = 's' | 'a' | 't' | 'i' | 'l' | 'p' | 'n' | 'b' | 'c' | 'd' | 'f' | 'g' | 'm';
export const ZAMBIA_ECE_TARGET_SOUNDS = ['s', 'a', 't', 'i', 'l', 'p', 'n'] as const;

const path = (d: string): ZambiaEceIconShape => ({ kind: 'path', d });
const dot = (cx: number, cy: number, r = 2.2): ZambiaEceIconShape => ({ kind: 'circle', cx, cy, r, fill: 'ink' });

function bottleTopCrimp(): string {
  return Array.from({ length: 8 }, (_, index) => {
    const angle = index * Math.PI / 4;
    const point = (radius: number) => `${(32 + Math.cos(angle) * radius).toFixed(1)} ${(32 + Math.sin(angle) * radius).toFixed(1)}`;
    return `M ${point(23)} L ${point(27)}`;
  }).join(' ');
}

export const ZAMBIA_ECE_OBJECT_ICONS = {
  // Food
  'orange-outline': { label: 'orange', article: 'an', plural: 'oranges', category: 'food', countable: true, shapes: [
    { kind: 'circle', cx: 32, cy: 36, r: 22 },
    path('M 31 16 C 31 9 35 6 40 4'),
    path('M 39 8 C 48 5 53 10 50 16 C 44 17 40 14 39 8 Z'),
  ] },
  'mango-outline': { label: 'mango', article: 'a', plural: 'mangoes', category: 'food', countable: true, initialSound: 'm', shapes: [
    path('M 27 14 C 41 9 54 20 52 36 C 50 51 37 60 25 57 C 14 54 10 42 13 32 C 15 26 19 23 20 19 C 21 16 23 15 27 14 Z'),
    path('M 27 14 C 26 10 27 7 29 5'),
    path('M 29 8 C 34 2 44 2 49 6 C 43 11 35 12 29 8 Z'),
  ] },
  'banana-outline': { label: 'banana', article: 'a', plural: 'bananas', category: 'food', countable: true, initialSound: 'b', shapes: [
    path('M 14 16 C 12 36 28 52 52 50 C 56 50 56 45 52 44 C 34 44 22 32 20 16 Z'),
    path('M 14 16 L 13 10 L 20 10 L 20 16'),
    path('M 21 22 C 24 33 33 41 45 45'),
  ] },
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
  'tomato-outline': { label: 'tomato', article: 'a', plural: 'tomatoes', category: 'food', countable: true, initialSound: 't', shapes: [
    { kind: 'ellipse', cx: 32, cy: 38, rx: 23, ry: 19 },
    path('M 32 20 L 32 11 M 32 21 L 24 15 M 32 21 L 40 15 M 32 21 L 22 23 M 32 21 L 42 23'),
  ] },
  'cassava-outline': { label: 'cassava root', article: 'a', plural: 'cassava roots', category: 'food', countable: true, shapes: [
    path('M 10 20 C 18 12 36 20 52 42 C 56 48 53 52 47 49 C 32 42 16 33 10 27 C 7 24 7 22 10 20 Z'),
    path('M 22 20 C 20 25 21 29 24 32 M 36 30 C 34 35 35 39 38 41'),
    path('M 10 20 L 6 14'),
  ] },
  // Animals
  'chicken-outline': { label: 'chicken', article: 'a', plural: 'chickens', category: 'animal', countable: true, shapes: [
    path('M 14 34 C 14 23 25 19 35 24 L 39 18 C 40 11 50 10 52 17 L 58 21 L 52 24 C 54 36 48 46 34 46 C 22 46 14 42 14 34 Z'),
    path('M 14 34 C 8 28 8 20 12 15 C 14 22 17 26 19 28'),
    path('M 42 13 C 42 8 46 8 46 11 C 47 7 51 8 50 13'),
    path('M 22 31 C 30 27 40 29 42 35 C 35 40 26 38 22 31 Z'),
    path('M 30 46 L 30 56 M 38 46 L 38 56 M 26 56 L 33 56 M 35 56 L 42 56'),
    dot(47, 17),
  ] },
  'chick-outline': { label: 'chick', article: 'a', plural: 'chicks', category: 'animal', countable: true, shapes: [
    { kind: 'circle', cx: 30, cy: 39, r: 15 },
    { kind: 'circle', cx: 42, cy: 23, r: 9 },
    path('M 50 21 L 58 23 L 50 26'),
    path('M 19 37 C 25 33 33 35 35 40 C 29 45 21 43 19 37 Z'),
    path('M 27 54 L 27 60 M 35 54 L 35 60'),
    dot(44, 21, 1.8),
  ] },
  'goat-outline': { label: 'goat', article: 'a', plural: 'goats', category: 'animal', countable: true, initialSound: 'g', shapes: [
    path('M 10 32 C 10 25 15 23 22 23 L 38 23 C 43 23 45 27 44 32 C 43 39 39 42 33 42 L 19 42 C 13 42 10 38 10 32 Z'),
    path('M 16 41 L 15 58 M 21 42 L 21 58 M 32 42 L 32 58 M 38 40 L 39 58'),
    path('M 41 25 C 43 19 46 15 50 14 C 54 13 56 16 57 19 L 61 28 C 62 31 59 33 56 31 L 51 27 C 48 27 45 28 43 30'),
    path('M 49 14 C 47 8 43 5 38 6 C 42 7 45 10 46 15'),
    path('M 51 18 L 44 20 L 50 21'),
    path('M 58 31 L 58 38 L 55 32'),
    path('M 11 28 L 8 21 L 12 23'),
    dot(53, 19, 1.8),
  ] },
  'cow-outline': { label: 'cow', article: 'a', plural: 'cows', category: 'animal', countable: true, initialSound: 'c', shapes: [
    path('M 6 28 C 6 21 11 18 18 18 L 40 18 C 46 18 48 22 47 29 C 46 38 43 44 36 44 L 15 44 C 9 44 6 38 6 28 Z'),
    path('M 12 43 L 12 59 M 18 44 L 18 59 M 35 44 L 35 59 M 41 42 L 41 59'),
    path('M 26 44 C 26 49 32 49 32 44'),
    path('M 45 22 C 47 16 51 14 55 15 C 59 16 60 19 60 22 L 61 30 C 61 34 58 36 54 35 L 50 33 C 48 31 47 28 46 26'),
    { kind: 'ellipse', cx: 57, cy: 31, rx: 4.5, ry: 3.5 },
    path('M 50 16 C 48 10 44 8 41 9 M 56 15 C 57 9 61 8 63 10'),
    path('M 48 19 L 42 17 L 47 22'),
    { kind: 'ellipse', cx: 20, cy: 28, rx: 6, ry: 4.5 },
    { kind: 'ellipse', cx: 34, cy: 35, rx: 5, ry: 4 },
    path('M 6 26 C 2 31 2 38 4 42 M 2 42 L 6 42'),
    dot(53, 21, 1.8),
  ] },
  'dog-outline': { label: 'dog', article: 'a', plural: 'dogs', category: 'animal', countable: true, initialSound: 'd', shapes: [
    path('M 9 33 C 9 27 14 25 20 25 L 36 25 C 41 25 43 28 42 33 C 41 39 38 42 33 42 L 17 42 C 12 42 9 38 9 33 Z'),
    path('M 15 42 L 14 57 M 20 42 L 20 57 M 31 42 L 31 57 M 37 41 L 38 57'),
    path('M 39 27 C 40 19 45 14 51 14 C 55 14 57 17 57 20 L 62 23 C 63 26 61 28 58 28 L 52 29 C 48 30 45 31 42 32'),
    path('M 47 15 C 42 17 41 25 44 28 C 47 25 49 19 47 15 Z'),
    path('M 9 30 C 4 27 3 20 6 15'),
    dot(53, 19, 1.8),
    dot(61, 23, 1.7),
  ] },
  'cat-outline': { label: 'cat', article: 'a', plural: 'cats', category: 'animal', countable: true, initialSound: 'c', shapes: [
    { kind: 'ellipse', cx: 30, cy: 44, rx: 15, ry: 14 },
    { kind: 'circle', cx: 30, cy: 21, r: 11 },
    path('M 21 15 L 20 5 L 27 11 M 33 11 L 40 5 L 39 15'),
    path('M 45 50 C 55 50 58 40 53 34'),
    path('M 27 25 L 30 27 L 33 25 M 22 24 L 14 22 M 22 26 L 14 28 M 38 24 L 46 22 M 38 26 L 46 28'),
    dot(26, 19, 1.8),
    dot(34, 19, 1.8),
  ] },
  'fish-outline': { label: 'fish', article: 'a', plural: 'fish', category: 'animal', countable: true, initialSound: 'f', shapes: [
    path('M 7 32 C 17 17 37 17 47 32 C 37 47 17 47 7 32 Z'),
    path('M 47 32 L 59 21 L 59 43 Z'),
    path('M 18 24 C 22 28 22 36 18 40'),
    path('M 26 21 C 30 17 36 17 40 21'),
    dot(13, 30, 1.8),
  ] },
  'bird-outline': { label: 'bird', article: 'a', plural: 'birds', category: 'animal', countable: true, initialSound: 'b', shapes: [
    path('M 12 34 C 14 24 24 20 34 24 C 38 16 48 16 50 24 L 58 27 L 50 30 C 48 40 38 46 26 44 C 18 43 13 40 12 34 Z'),
    path('M 12 34 L 4 30 L 8 38 Z'),
    path('M 22 32 C 28 26 36 28 38 34 C 32 36 26 36 22 32 Z'),
    path('M 28 44 L 26 54 M 34 44 L 34 54'),
    dot(45, 23, 1.8),
  ] },
  'ant-outline': { label: 'ant', article: 'an', plural: 'ants', category: 'animal', countable: true, initialSound: 'a', shapes: [
    { kind: 'circle', cx: 14, cy: 36, r: 7 },
    { kind: 'ellipse', cx: 29, cy: 36, rx: 7, ry: 6 },
    { kind: 'ellipse', cx: 47, cy: 38, rx: 11, ry: 9 },
    path('M 25 41 L 19 52 M 29 42 L 29 54 M 33 41 L 39 52 M 25 31 L 21 22 M 33 31 L 37 22'),
    path('M 11 30 C 8 22 4 20 3 22 M 16 29 C 17 21 21 18 23 20'),
  ] },
  'insect-outline': { label: 'insect', article: 'an', plural: 'insects', category: 'animal', countable: true, initialSound: 'i', shapes: [
    { kind: 'ellipse', cx: 32, cy: 38, rx: 13, ry: 17 },
    { kind: 'circle', cx: 32, cy: 16, r: 7 },
    path('M 32 21 L 32 55'),
    path('M 19 30 L 9 24 M 19 38 L 7 38 M 19 46 L 9 52 M 45 30 L 55 24 M 45 38 L 57 38 M 45 46 L 55 52'),
    path('M 29 10 C 27 5 23 4 21 6 M 35 10 C 37 5 41 4 43 6'),
    dot(26, 34, 2.4), dot(38, 34, 2.4), dot(27, 46, 2.4), dot(37, 46, 2.4),
  ] },
  // Everyday objects
  'bottle-top-outline': { label: 'bottle top', article: 'a', plural: 'bottle tops', category: 'object', countable: true, shapes: [
    { kind: 'circle', cx: 32, cy: 32, r: 23 },
    { kind: 'circle', cx: 32, cy: 32, r: 16 },
    path(bottleTopCrimp()),
  ] },
  'cup-outline': { label: 'cup', article: 'a', plural: 'cups', category: 'object', countable: true, initialSound: 'c', shapes: [
    path('M 15 16 L 18 53 L 44 53 L 47 16 Z'),
    path('M 47 23 C 61 21 61 43 46 42'),
    path('M 12 57 L 51 57'),
  ] },
  'spoon-outline': { label: 'spoon', article: 'a', plural: 'spoons', category: 'object', countable: true, shapes: [
    { kind: 'ellipse', cx: 32, cy: 18, rx: 10, ry: 13 },
    path('M 29 31 L 29 56 C 29 60 35 60 35 56 L 35 31'),
  ] },
  'plate-outline': { label: 'plate', article: 'a', plural: 'plates', category: 'object', countable: true, initialSound: 'p', shapes: [
    { kind: 'ellipse', cx: 32, cy: 34, rx: 27, ry: 15 },
    { kind: 'ellipse', cx: 32, cy: 34, rx: 16, ry: 8 },
  ] },
  'basket-outline': { label: 'basket', article: 'a', plural: 'baskets', category: 'object', countable: true, initialSound: 'b', shapes: [
    path('M 9 30 L 55 30 L 49 56 L 15 56 Z'),
    path('M 16 30 C 16 9 48 9 48 30'),
    path('M 12 39 L 52 39 M 13 47 L 51 47 M 24 30 L 25 56 M 32 30 L 32 56 M 40 30 L 39 56'),
  ] },
  'ball-outline': { label: 'ball', article: 'a', plural: 'balls', category: 'object', countable: true, initialSound: 'b', shapes: [
    { kind: 'circle', cx: 32, cy: 32, r: 23 },
    path('M 9 32 C 20 26 44 26 55 32'),
    path('M 32 9 C 24 20 24 44 32 55'),
  ] },
  'pencil-outline': { label: 'pencil', article: 'a', plural: 'pencils', category: 'object', countable: true, initialSound: 'p', shapes: [
    path('M 5 25 L 45 25 L 59 32 L 45 39 L 5 39 Z'),
    path('M 45 25 L 45 39 M 12 25 L 12 39'),
    path('M 54 29.5 L 59 32 L 54 34.5 Z'),
  ] },
  'book-outline': { label: 'book', article: 'a', plural: 'books', category: 'object', countable: true, initialSound: 'b', shapes: [
    path('M 32 17 C 24 11 12 11 6 15 L 6 51 C 12 47 24 47 32 53 C 40 47 52 47 58 51 L 58 15 C 52 11 40 11 32 17 Z'),
    path('M 32 17 L 32 53'),
    path('M 12 23 L 26 23 M 12 30 L 26 30 M 38 23 L 52 23 M 38 30 L 52 30'),
  ] },
  'stone-outline': { label: 'stone', article: 'a', plural: 'stones', category: 'nature', countable: true, shapes: [
    path('M 12 42 C 8 31 17 20 30 20 C 45 18 56 27 53 39 C 51 49 39 51 28 50 C 20 49 14 47 12 42 Z'),
    path('M 19 35 C 21 31 24 29 28 29 M 41 43 C 44 42 46 40 47 37'),
  ] },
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
  'tree-outline': { label: 'tree', article: 'a', plural: 'trees', category: 'nature', countable: true, initialSound: 't', shapes: [
    path('M 32 6 C 44 6 50 14 48 22 C 56 24 58 36 50 40 C 46 46 36 46 32 43 C 28 46 18 46 14 40 C 6 36 8 24 16 22 C 14 14 20 6 32 6 Z'),
    path('M 28 43 L 27 58 L 37 58 L 36 43'),
    path('M 18 58 L 46 58'),
  ] },
  'nest-outline': { label: 'nest', article: 'a', plural: 'nests', category: 'nature', countable: true, initialSound: 'n', shapes: [
    path('M 7 34 C 9 52 55 52 57 34 Z'),
    path('M 11 41 L 53 41 M 15 47 L 49 47'),
    { kind: 'ellipse', cx: 24, cy: 29, rx: 6, ry: 7 },
    { kind: 'ellipse', cx: 38, cy: 29, rx: 6, ry: 7 },
  ] },
  'sun-outline': { label: 'sun', article: 'a', plural: 'suns', category: 'nature', countable: false, initialSound: 's', shapes: [
    { kind: 'circle', cx: 32, cy: 32, r: 13 },
    path('M 32 5 L 32 13 M 32 51 L 32 59 M 5 32 L 13 32 M 51 32 L 59 32 M 13 13 L 19 19 M 45 45 L 51 51 M 51 13 L 45 19 M 13 51 L 19 45'),
  ] },
  'moon-outline': { label: 'moon', article: 'a', plural: 'moons', category: 'nature', countable: false, shapes: [
    path('M 42 6 C 24 8 12 20 12 34 C 12 50 26 60 44 56 C 32 52 24 44 24 31 C 24 19 31 11 42 6 Z'),
  ] },
  'star-outline': { label: 'star', article: 'a', plural: 'stars', category: 'nature', countable: false, shapes: [
    path('M 32 6 L 39 24 L 58 24 L 43 36 L 49 55 L 32 44 L 15 55 L 21 36 L 6 24 L 25 24 Z'),
  ] },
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
  'soap-outline': { label: 'soap', article: 'a', plural: 'bars of soap', category: 'object', countable: false, shapes: [
    path('M 8 40 C 8 32 12 30 20 30 L 44 30 C 52 30 56 34 56 40 C 56 48 52 52 44 52 L 20 52 C 12 52 8 48 8 40 Z'),
    { kind: 'circle', cx: 20, cy: 19, r: 5 }, { kind: 'circle', cx: 32, cy: 12, r: 4 }, { kind: 'circle', cx: 43, cy: 20, r: 6 },
  ] },
  'toothbrush-outline': { label: 'toothbrush', article: 'a', plural: 'toothbrushes', category: 'object', countable: false, shapes: [
    path('M 5 47 L 43 31 L 45 36 L 7 52 Z'),
    path('M 43 29 L 57 23 L 59 29 L 45 35 Z'),
    path('M 46 28 L 44 21 M 50 26 L 48 19 M 54 24 L 52 17 M 58 23 L 56 16'),
  ] },
  // Parts of the body, for the senses (not counting objects)
  'eye-outline': { label: 'eye', article: 'an', plural: 'eyes', category: 'body', countable: false, shapes: [
    path('M 4 32 C 16 14 48 14 60 32 C 48 50 16 50 4 32 Z'),
    { kind: 'circle', cx: 32, cy: 32, r: 10 },
    { kind: 'circle', cx: 32, cy: 32, r: 4, fill: 'ink' },
  ] },
  'ear-outline': { label: 'ear', article: 'an', plural: 'ears', category: 'body', countable: false, shapes: [
    path('M 22 18 C 24 8 36 4 45 9 C 55 15 55 29 48 37 C 43 42 41 46 40 51 C 38 59 28 61 23 55'),
    path('M 30 22 C 32 15 42 15 44 23 C 45 29 39 32 37 36 C 35 40 34 44 30 44'),
  ] },
  'hand-outline': { label: 'hand', article: 'a', plural: 'hands', category: 'body', countable: false, shapes: [
    path('M 20 60 L 17 40 L 9 29 C 6 25 10 21 14 24 L 21 32 L 21 13 C 21 8 27 8 27 13 L 27 29 L 28 8 C 28 3 34 3 34 8 L 34 29 L 36 11 C 36 6 42 6 42 11 L 40 31 L 44 18 C 45 13 51 14 50 19 L 46 42 C 44 51 41 57 38 60 Z'),
  ] },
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
