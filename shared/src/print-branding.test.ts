import { expect, it } from 'vitest';
import { PrintBrandingSchema, SchoolLogoSchema } from './print-branding.ts';

it('bounds school headings and rejects learner identity fields and invalid calendar dates', () => {
  expect(PrintBrandingSchema.parse({ schoolName: ' Example school ', date: '2026-10-30' }).schoolName).toBe('Example school');
  expect(PrintBrandingSchema.safeParse({ learnerName: 'A learner' }).success).toBe(false);
  expect(PrintBrandingSchema.safeParse({ admissionNumber: '123' }).success).toBe(false);
  expect(PrintBrandingSchema.safeParse({ date: '2026-02-30' }).success).toBe(false);
  expect(PrintBrandingSchema.safeParse({ schoolName: 'First line\nSecond line' }).success).toBe(false);
  expect(PrintBrandingSchema.safeParse({ instructions: 'x'.repeat(241) }).success).toBe(false);
});

it.each([
  ['remote URL', 'https://example.com/logo.png'], ['local file', 'file:///private/logo.png'],
  ['SVG', 'data:image/svg+xml;base64,PHN2Zz4='], ['oversized raster', 'data:image/png;base64,' + 'A'.repeat(160_050)],
])('refuses non-raster or unbounded logo input: %s', (_label, logo) => {
  expect(SchoolLogoSchema.safeParse(logo).success).toBe(false);
});
