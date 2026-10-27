export const ZAMBIA_ECE_OBJECT_ICONS = {
  'orange-outline': { label: 'orange', article: 'an', plural: 'oranges', drawing: 'orange' },
  'mango-outline': { label: 'mango', article: 'a', plural: 'mangoes', drawing: 'mango' },
  'bottle-top-outline': { label: 'bottle top', article: 'a', plural: 'bottle tops', drawing: 'bottle-top' },
  'cup-outline': { label: 'cup', article: 'a', plural: 'cups', drawing: 'cup' },
} as const;

export type ZambiaEceObjectIconKey = keyof typeof ZAMBIA_ECE_OBJECT_ICONS;

export const ZAMBIA_ECE_NUMERAL_TRACES = {
  1: { path: 'M 18 23 L 31 10 L 31 63', start: { x: 18, y: 23 } },
  2: { path: 'M 15 22 C 17 8 43 7 47 21 C 50 32 38 41 17 59 L 49 59', start: { x: 15, y: 22 } },
  3: { path: 'M 15 16 C 26 7 44 10 47 22 C 49 30 41 35 31 36 C 41 36 49 42 48 51 C 46 64 28 68 15 58', start: { x: 15, y: 16 } },
  4: { path: 'M 43 9 L 13 45 L 52 45 L 43 45 L 43 64', start: { x: 43, y: 9 } },
  5: { path: 'M 49 11 L 20 11 L 17 34 C 29 28 47 31 49 46 C 51 62 30 69 14 58', start: { x: 49, y: 11 } },
} as const;

export type ZambiaEceTraceNumeral = keyof typeof ZAMBIA_ECE_NUMERAL_TRACES;

export function isZambiaEceObjectIconKey(value: string): value is ZambiaEceObjectIconKey {
  return Object.hasOwn(ZAMBIA_ECE_OBJECT_ICONS, value);
}

export function isZambiaEceTraceNumeral(value: number): value is ZambiaEceTraceNumeral {
  return Object.hasOwn(ZAMBIA_ECE_NUMERAL_TRACES, value);
}
