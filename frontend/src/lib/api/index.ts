import { DrawSheetPicturesResponseSchema, DrawWorkbookPictureResponseSchema, DrawZambiaSceneResponseSchema } from '@somapath/shared';
import { LessonResponseSchema, type LessonPlan } from '@somapath/shared';
import type { PrintBranding } from '@somapath/shared';
import { FeedbackReceiptSchema, type FeedbackSubmission } from '@somapath/shared';
import {
  ApiErrorBodySchema, GenerateWorkbookResponseSchema, ListObjectivesResponseSchema, HealthResponseSchema,
  AnalysePaperResponseSchema, ReviewWordingResponseSchema,
  GenerateZambiaEcePackResponseSchema, ListZambiaEceCatalogueResponseSchema, CheckZambiaEcePackResponseSchema,
  TermPlanResponseSchema, type PlanTermRequest,
  TermTestResponseSchema, type TermTestRequest, type ExportTermTestRequest,
  type AnalysePaperRequest, type ReviewWordingRequest, type ErrorCode, type GenerateWorkbookRequest, type Workbook, type ExportKind,
  type GenerateZambiaEcePackRequest, type ZambiaEcePack, type ZambiaEcePreviewPart, type ZambiaEceExportPart,
} from '@somapath/shared';

export async function buildTermTest(input: TermTestRequest, signal: AbortSignal) {
  const response = await request('/term-tests', postOptions(input, signal));
  const parsed = TermTestResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The test could not be read. Your previous work is safe.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}
export async function exportTermTest(input: ExportTermTestRequest, signal: AbortSignal) {
  return pdf(await request('/term-tests/export', postOptions(input, signal)));
}

export async function planTerm(input: PlanTermRequest, signal: AbortSignal) {
  const response = await request('/plans/term', postOptions(input, signal));
  const parsed = TermPlanResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The term plan could not be read. Your edits are safe.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}

/** A failed request. `code` is null when the server could not be reached at all. */
export class RequestError extends Error {
  readonly code: ErrorCode | null;
  readonly retryAfterSeconds: number;
  constructor(message: string, code: ErrorCode | null, retryAfterSeconds = 0) {
    super(message); this.code = code; this.retryAfterSeconds = retryAfterSeconds;
  }
}

async function request(path: string, options: RequestInit): Promise<Response> {
  let response: Response;
  try { response = await fetch(`/api${path}`, options); }
  catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new RequestError('The studio could not reach the server.', null);
  }
  if (!response.ok) {
    const raw: unknown = await response.json().catch(() => null);
    const parsed = ApiErrorBodySchema.safeParse(raw);
    const retryAfter = Number(response.headers.get('retry-after') ?? 0);
    throw new RequestError(parsed.success ? parsed.data.error.message : 'The request could not be completed.',
      parsed.success ? parsed.data.error.code : 'INTERNAL',
      response.status === 429 && Number.isFinite(retryAfter) ? Math.max(1, Math.min(retryAfter, 300)) : 0);
  }
  return response;
}

function postOptions(body: unknown, signal?: AbortSignal): RequestInit {
  return { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), ...(signal ? { signal } : {}) };
}

/** Saves one feedback response privately for the project owner. */
export async function sendFeedback(feedback: FeedbackSubmission, signal?: AbortSignal) {
  const response = await request('/feedback', postOptions(feedback, signal));
  const parsed = FeedbackReceiptSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The reply could not be read. Your feedback is still on this page.', 'INTERNAL');
  return parsed.data;
}

export async function listObjectives(signal: AbortSignal) {
  const response = await request('/objectives?country=UG&stage=lower-secondary', { signal });
  const parsed = ListObjectivesResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The curriculum list could not be read.', 'INTERNAL');
  return parsed.data;
}

export async function getHealth(signal: AbortSignal) {
  const response = await request('/health', { signal });
  const parsed = HealthResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The drafting service status could not be read.', 'INTERNAL');
  return parsed.data;
}

export async function generateDraft(input: GenerateWorkbookRequest, signal: AbortSignal) {
  const response = await request('/workbooks/generate', postOptions(input, signal));
  const parsed = GenerateWorkbookResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The draft came back incomplete.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}

async function pdf(response: Response): Promise<Blob> {
  if (!response.headers.get('content-type')?.includes('application/pdf')) throw new RequestError('The PDF could not be read.', 'EXPORT_FAILED');
  return response.blob();
}

export async function previewPdf(workbook: Workbook, kind: ExportKind, signal: AbortSignal, branding?: PrintBranding): Promise<Blob> {
  return pdf(await request('/workbooks/preview', postOptions({ workbook, kind, ...(branding ? { branding } : {}) }, signal)));
}

export async function exportPdf(workbook: Workbook, kind: ExportKind, signal: AbortSignal, branding?: PrintBranding): Promise<Blob> {
  return pdf(await request('/workbooks/export', postOptions({ workbook, kind, reviewed: true, ...(branding ? { branding } : {}) }, signal)));
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function analysePaper(input: AnalysePaperRequest, signal: AbortSignal) {
  const response = await request('/papers/analyse', postOptions(input, signal));
  const parsed = AnalysePaperResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The paper reading came back incomplete.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}

export async function reviewWording(input: ReviewWordingRequest, signal: AbortSignal) {
  const response = await request('/workbooks/review', postOptions(input, signal));
  const parsed = ReviewWordingResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The wording review came back incomplete.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}

export async function listZambiaEceCatalogue(signal: AbortSignal) {
  const response = await request('/zambia-ece/catalogue', { signal });
  const parsed = ListZambiaEceCatalogueResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The Zambia ECE catalogue could not be read.', 'INTERNAL');
  return parsed.data;
}

export async function generateZambiaEcePack(input: GenerateZambiaEcePackRequest, signal: AbortSignal) {
  const response = await request('/zambia-ece/packs/generate', postOptions(input, signal));
  const parsed = GenerateZambiaEcePackResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The activity pack came back incomplete.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}

export async function checkZambiaEcePack(pack: ZambiaEcePack, signal: AbortSignal) {
  const response = await request('/zambia-ece/packs/check', postOptions({ pack }, signal));
  const parsed = CheckZambiaEcePackResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The activity-pack checks could not be read.', 'INTERNAL');
  return parsed.data;
}

export async function previewZambiaEcePdf(pack: ZambiaEcePack, part: ZambiaEcePreviewPart, signal: AbortSignal, colour = false, branding?: PrintBranding) {
  return pdf(await request('/zambia-ece/packs/preview', postOptions({ pack, part, colour, ...(branding ? { branding } : {}) }, signal)));
}

export async function exportZambiaEcePdf(pack: ZambiaEcePack, part: ZambiaEceExportPart, signal: AbortSignal, colour = false, branding?: PrintBranding) {
  return pdf(await request('/zambia-ece/packs/export', postOptions({ pack, part, reviewed: true, colour, ...(branding ? { branding } : {}) }, signal)));
}

export async function draftLessonPlan(workbook: Workbook) {
  const response = await request('/lesson-plans', postOptions({ workbook }));
  const parsed = LessonResponseSchema.safeParse(await response.json());
  if (!parsed.success) throw new RequestError('The lesson plan could not be read.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}
export async function lessonPlanPdf(workbook: Workbook, plan: LessonPlan, reviewed: boolean, branding?: PrintBranding) {
  return pdf(await request(`/lesson-plans/${reviewed ? 'export' : 'preview'}`, postOptions({ workbook, plan, reviewed, ...(branding ? { branding } : {}) })));
}

/** Draw/check missing rows and reusable objects for the main sheet and extra practice. */
export async function drawSheetPictures(pack: ZambiaEcePack, signal: AbortSignal, colour = false, redraw = false) {
  const response = await request('/zambia-ece/packs/sheet-pictures', postOptions({ pack, colour, redraw }, signal));
  const parsed = DrawSheetPicturesResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The picture checks could not be read. Your sheet is safe.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}

export async function drawZambiaScene(pack: ZambiaEcePack, signal: AbortSignal) {
  const response = await request('/zambia-ece/packs/scene', postOptions({ pack, target: 'take-home' }, signal));
  const parsed = DrawZambiaSceneResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The picture check could not be read. Your current picture is safe.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}

export async function drawWorkbookPicture(workbook: Workbook, activityId: string, signal: AbortSignal) {
  const response = await request('/workbooks/picture', postOptions({ workbook, activityId }, signal));
  const parsed = DrawWorkbookPictureResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new RequestError('The picture check could not be read. Your current picture is safe.', 'MODEL_OUTPUT_INVALID');
  return parsed.data;
}
