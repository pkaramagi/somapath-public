import { z } from 'zod';

export const MAX_SCHOOL_LOGO_BYTES = 120_000;
/** Inline raster images only: no remote URLs, SVG, file paths or executable markup. */
export const SchoolLogoSchema = z.string().max(160_050)
  .regex(/^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/);

export const PrintBrandingSchema = z.strictObject({
  schoolName: z.string().trim().max(90).regex(/^[^\r\n]*$/).default(''),
  logo: SchoolLogoSchema.optional(),
  documentTitle: z.string().trim().max(90).regex(/^[^\r\n]*$/).default(''),
  term: z.string().trim().max(32).regex(/^[^\r\n]*$/).default(''),
  date: z.union([z.literal(''), z.iso.date()]).default(''),
  instructions: z.string().trim().max(240).default(''),
});
export type PrintBranding = z.infer<typeof PrintBrandingSchema>;
export const EMPTY_PRINT_BRANDING: PrintBranding = { schoolName: '', documentTitle: '', term: '', date: '', instructions: '' };

export function hasPrintBranding(branding: PrintBranding): boolean {
  return Boolean(branding.schoolName.trim() || branding.logo || branding.documentTitle.trim() || branding.term.trim() || branding.date || branding.instructions.trim());
}
