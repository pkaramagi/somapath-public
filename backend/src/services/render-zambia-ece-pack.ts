import { preparePrintBranding } from './print-branding.ts';
import type { PrintBranding } from '@somapath/shared';
import { checkZambiaEcePack, hasPictureSheet, type ZambiaEceCheckIssue, type ZambiaEceExportPart, type ZambiaEcePack } from '@somapath/shared';
import type { ZambiaEcePdfRenderer } from '../adapters/pdf/zambia-ece-document.tsx';
import { findZambiaEceRecord } from '../content/zambia-ece/bank.ts';
import { checkZambiaEceTeacherText } from '../content/zambia-ece/teacher-text-checks.ts';
import { AppError } from '../errors.ts';
import { rowPicturesForExport, scenePictureForExport } from './scene-signature.ts';
import { sheetObjectsForExport } from './sheet-object-signature.ts';

export function checkZambiaEcePackForUi(pack: ZambiaEcePack): ZambiaEceCheckIssue[] {
  const record = findZambiaEceRecord(pack.competenceId);
  if (!record) return [{ code: 'CATALOGUE_MISMATCH', path: 'pack.competenceId', message: 'This activity pack is not for a competence in the Zambia ECE catalogue.' }];
  return [...checkZambiaEcePack(pack, record), ...checkZambiaEceTeacherText(pack)];
}

export async function renderZambiaEcePack(
  pack: ZambiaEcePack,
  options: { part: ZambiaEceExportPart; reviewed: boolean; colour?: boolean; branding?: PrintBranding | undefined },
  pdf: ZambiaEcePdfRenderer,
  signingSecret?: string,
): Promise<Buffer> {
  pack = sheetObjectsForExport(rowPicturesForExport(scenePictureForExport(pack, signingSecret), signingSecret), signingSecret);
  const issues = checkZambiaEcePackForUi(pack);
  if (issues.length > 0) {
    throw new AppError('INVALID_INPUT', issues[0]?.message ?? 'Fix the activity pack checks before previewing or exporting.', undefined, issues.map((item) => item.code).join(','));
  }
  if (options.part === 'learner-sheet' && !hasPictureSheet(pack)) {
    throw new AppError('INVALID_INPUT', 'This activity is done by speaking and doing, so it has no picture sheet.', undefined, 'ZAMBIA_ECE_NO_PICTURE_SHEET');
  }
  if (options.part.startsWith('practice-') && !(pack.learnerSheet.practicePages ?? [])[Number(options.part.slice(-1)) - 1]) {
    throw new AppError('INVALID_INPUT', 'That practice page is not in this pack.');
  }
  const { branding: providedBranding, ...printOptions } = options;
  const branding = await preparePrintBranding(providedBranding);
  try {
    return await pdf.render({ pack, ...printOptions, ...(branding ? { branding } : {}) });
  } catch {
    throw new AppError('EXPORT_FAILED', 'The activity-pack PDF could not be prepared. Try again.', undefined, 'ZAMBIA_ECE_PDF_RENDER_FAILED');
  }
}
