import type { CurriculumContext, ExportKind, Objective, Workbook, PrintBranding } from '@somapath/shared';

export interface PdfInput {
  workbook: Workbook;
  objective: Objective;
  kind: ExportKind;
  reviewed: boolean;
  curriculumContext?: CurriculumContext | null;
  branding?: PrintBranding | undefined;
}
export interface PdfRenderer {
  render(input: PdfInput): Promise<Buffer>;
}
