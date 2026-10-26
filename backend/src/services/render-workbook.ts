import { checkWorkbook, isSupportedPracticeObjective, type Workbook, type ExportKind } from '@somapath/shared';
import type { CurriculumRepository } from '../adapters/curriculum/curriculum-repository.ts';
import type { PdfRenderer } from '../adapters/pdf/pdf-renderer.ts';
import { AppError } from '../errors.ts';
import { curriculumContextFor } from './curriculum-context.ts';

export async function renderWorkbook(
  workbook: Workbook, options: { kind: ExportKind; reviewed: boolean },
  deps: { curriculum: CurriculumRepository; pdf: PdfRenderer },
): Promise<Buffer> {
  const objective = await deps.curriculum.findObjective(workbook.objectiveId);
  if (!objective || objective.verification.status !== 'verified' || objective.countryCode !== workbook.countryCode) {
    throw new AppError('INVALID_INPUT', 'This draft needs a valid curriculum reference.');
  }
  if (!isSupportedPracticeObjective(objective.id)) throw new AppError('INVALID_INPUT', 'Choose a supported Senior 1 workbook for export.');
  const curriculumContext = await curriculumContextFor(objective, deps.curriculum);
  const issues = checkWorkbook(workbook, objective.id);
  if (issues.some((issue) => issue.severity === 'error')) throw new AppError('INVALID_INPUT', 'Fix the draft’s checks before previewing or exporting.');
  try {
    return await deps.pdf.render({ workbook, objective, curriculumContext, ...options });
  } catch {
    throw new AppError('EXPORT_FAILED', 'The PDF could not be prepared. Your edits are safe; try again.');
  }
}
