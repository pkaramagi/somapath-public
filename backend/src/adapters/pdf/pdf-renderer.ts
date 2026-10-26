import type { CurriculumContext, ExportKind, Objective, Workbook } from '@somapath/shared';

export interface PdfInput {
  workbook: Workbook;
  objective: Objective;
  kind: ExportKind;
  reviewed: boolean;
  curriculumContext?: CurriculumContext | null;
}
export interface PdfRenderer {
  render(input: PdfInput): Promise<Buffer>;
}
