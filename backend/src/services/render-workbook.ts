import { checkWorkbook, isPracticeObjective, type Workbook, type ExportKind, type PrintBranding } from '@somapath/shared';
import { preparePrintBranding } from './print-branding.ts';
import type { CurriculumRepository } from '../adapters/curriculum/curriculum-repository.ts';
import type { PdfRenderer } from '../adapters/pdf/pdf-renderer.ts';
import { AppError } from '../errors.ts';
import { curriculumContextFor } from './curriculum-context.ts';
import { workbookPictureForExport } from './scene-signature.ts';

export async function renderWorkbook(
  workbook: Workbook, options: { kind: ExportKind; reviewed: boolean; branding?: PrintBranding | undefined },
  deps: { curriculum: CurriculumRepository; pdf: PdfRenderer; signingSecret?: string },
): Promise<Buffer> {
  workbook = workbookPictureForExport(workbook, deps.signingSecret);
  const objective = await deps.curriculum.findObjective(workbook.objectiveId);
  if (!objective || objective.verification.status !== 'verified' || objective.countryCode !== workbook.countryCode) {
    throw new AppError('INVALID_INPUT', 'This draft needs a valid curriculum reference.');
  }
  if (!isPracticeObjective(objective.id)) throw new AppError('INVALID_INPUT', 'Choose a supported Senior 1 workbook for export.');
  const curriculumContext = await curriculumContextFor(objective, deps.curriculum);
  const issues = checkWorkbook(workbook, objective.id);
  if (issues.some((issue) => issue.severity === 'error')) throw new AppError('INVALID_INPUT', 'Fix the draft’s checks before previewing or exporting.');
  const { branding: providedBranding, ...printOptions } = options;
  const branding = await preparePrintBranding(providedBranding);
  try {
    return await deps.pdf.render({ workbook, objective, curriculumContext, ...printOptions, ...(branding ? { branding } : {}) });
  } catch {
    throw new AppError('EXPORT_FAILED', 'The PDF could not be prepared. Your edits are safe; try again.');
  }
}
