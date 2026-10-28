import { ZambiaEcePackSchema } from '@somapath/shared';
import { z } from 'zod';

const ZambiaEceDraftSchema = z.strictObject({
  pack: ZambiaEcePackSchema,
  original: ZambiaEcePackSchema,
  editedKeys: z.array(z.string().min(1).max(80)),
  reviewSigned: z.boolean(),
  /** Print the pictures in colour; black outlines by default, for photocopying and colouring in. */
  colour: z.boolean().default(false),
});

export type ZambiaEceDraft = z.infer<typeof ZambiaEceDraftSchema>;

/** Separate from Uganda's workbook session; the ECE pack contains no learner records. */
export const ZAMBIA_ECE_STORAGE_KEY = 'somapath-zambia-ece-pack-v1';

export function loadZambiaEceDraft(): ZambiaEceDraft | null {
  try {
    const parsed = ZambiaEceDraftSchema.safeParse(JSON.parse(localStorage.getItem(ZAMBIA_ECE_STORAGE_KEY) ?? 'null') as unknown);
    return parsed.success ? parsed.data : null;
  } catch { return null; }
}

export function saveZambiaEceDraft(draft: ZambiaEceDraft | null): boolean {
  try {
    if (draft) localStorage.setItem(ZAMBIA_ECE_STORAGE_KEY, JSON.stringify(draft));
    else localStorage.removeItem(ZAMBIA_ECE_STORAGE_KEY);
    return true;
  } catch { return false; }
}
