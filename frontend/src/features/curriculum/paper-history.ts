import { z } from 'zod';
import { AnalysePaperResponseSchema } from '@somapath/shared';

const KEY = 'somapath.papers.v1';
/** Enough to come back to this term's papers without filling the browser's storage. */
export const PAPER_HISTORY_LIMIT = 10;

/** A checked past paper: the file name, when it was checked and Muse's matches. The page itself is never kept. */
const PaperRecordSchema = z.strictObject({
  id: z.string().min(1),
  fileName: z.string().max(120),
  checkedAt: z.iso.datetime(),
  result: AnalysePaperResponseSchema,
});
export type PaperRecord = z.infer<typeof PaperRecordSchema>;

/** Saved records on this device; anything unreadable or out of date is dropped rather than shown. */
export function loadPaperHistory(): PaperRecord[] {
  try {
    const parsed = z.array(z.unknown()).safeParse(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
    if (!parsed.success) return [];
    return parsed.data.flatMap((value) => { const record = PaperRecordSchema.safeParse(value); return record.success ? [record.data] : []; }).slice(0, PAPER_HISTORY_LIMIT);
  } catch { return []; }
}

/** False when the browser will not save (private mode, full storage); the records still show for this visit. */
export function savePaperHistory(records: readonly PaperRecord[]): boolean {
  try {
    if (records.length) localStorage.setItem(KEY, JSON.stringify(records.slice(0, PAPER_HISTORY_LIMIT)));
    else localStorage.removeItem(KEY);
    return true;
  } catch { return false; }
}
