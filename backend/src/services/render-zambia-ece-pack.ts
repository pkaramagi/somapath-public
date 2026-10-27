import { checkZambiaEcePack, type ZambiaEcePack, type ZambiaEcePart } from '@somapath/shared';
import type { ZambiaEcePdfRenderer } from '../adapters/pdf/zambia-ece-document.tsx';
import { ZAMBIA_ECE_STARTER_RECORD } from '../content/zambia-ece/bank.ts';
import { AppError } from '../errors.ts';

export async function renderZambiaEcePack(
  pack: ZambiaEcePack,
  options: { part: ZambiaEcePart; reviewed: boolean },
  pdf: ZambiaEcePdfRenderer,
): Promise<Buffer> {
  const issues = checkZambiaEcePack(pack, ZAMBIA_ECE_STARTER_RECORD);
  if (issues.length > 0) {
    throw new AppError('INVALID_INPUT', 'Fix the activity pack’s checks before previewing or exporting.', undefined, issues.map((item) => item.code).join(','));
  }
  try {
    return await pdf.render({ pack, ...options });
  } catch {
    throw new AppError('EXPORT_FAILED', 'The activity-pack PDF could not be prepared. Try again.', undefined, 'ZAMBIA_ECE_PDF_RENDER_FAILED');
  }
}
