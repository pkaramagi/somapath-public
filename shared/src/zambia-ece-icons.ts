export const ZAMBIA_ECE_OBJECT_ICONS = {
  'orange-outline': { label: 'orange', drawing: 'orange' },
  'mango-outline': { label: 'mango', drawing: 'mango' },
  'bottle-top-outline': { label: 'bottle top', drawing: 'bottle-top' },
  'cup-outline': { label: 'cup', drawing: 'cup' },
} as const;

export type ZambiaEceObjectIconKey = keyof typeof ZAMBIA_ECE_OBJECT_ICONS;

export const ZAMBIA_ECE_NUMERAL_TRACES = {
  1: { path: 'M 18 22 L 30 10 L 30 62', start: { x: 18, y: 22 } },
  2: { path: 'M 15 21 C 18 8 44 7 46 22 C 47 33 34 40 17 59 L 48 59', start: { x: 15, y: 21 } },
  3: { path: 'M 15 15 C 31 5 49 12 45 27 C 42 34 34 35 27 35 C 37 34 48 39 47 50 C 46 65 27 69 14 58', start: { x: 15, y: 15 } },
  4: { path: 'M 43 64 L 43 9 L 13 45 L 52 45', start: { x: 43, y: 64 } },
  5: { path: 'M 48 11 L 20 11 L 17 34 C 30 27 48 32 48 47 C 48 64 28 69 14 58', start: { x: 48, y: 11 } },
} as const;

export type ZambiaEceTraceNumeral = keyof typeof ZAMBIA_ECE_NUMERAL_TRACES;

export function isZambiaEceObjectIconKey(value: string): value is ZambiaEceObjectIconKey {
  return Object.hasOwn(ZAMBIA_ECE_OBJECT_ICONS, value);
}

export function isZambiaEceTraceNumeral(value: number): value is ZambiaEceTraceNumeral {
  return Object.hasOwn(ZAMBIA_ECE_NUMERAL_TRACES, value);
}
