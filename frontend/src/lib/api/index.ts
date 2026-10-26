import {
  ApiErrorBodySchema, GenerateWorkbookResponseSchema, ListObjectivesResponseSchema, HealthResponseSchema,
  type GenerateWorkbookRequest, type Workbook, type ExportKind,
} from '@somapath/shared';

export class RequestError extends Error {
  readonly retryAfterSeconds: number;
  constructor(message: string, retryAfterSeconds = 0) { super(message); this.retryAfterSeconds = retryAfterSeconds; }
}

async function request(path: string, options: RequestInit): Promise<Response> {
  let response: Response;
  try { response = await fetch(`/api${path}`, options); }
  catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('The connection was interrupted. Your work is safe; check the API is running and try again.');
  }
  if (!response.ok) {
    const raw: unknown = await response.json().catch(() => null);
    const parsed = ApiErrorBodySchema.safeParse(raw);
    const retryAfter = Number(response.headers.get('retry-after') ?? 0);
    throw new RequestError(parsed.success ? parsed.data.error.message : 'The request could not be completed. Your work is safe; try again.',
      response.status === 429 && Number.isFinite(retryAfter) ? Math.max(1, Math.min(retryAfter, 300)) : 0);
  }
  return response;
}

function postOptions(body: unknown, signal?: AbortSignal): RequestInit {
  return { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), ...(signal ? { signal } : {}) };
}

export async function listObjectives(signal: AbortSignal) {
  const response = await request('/objectives?country=UG&stage=lower-secondary', { signal });
  const raw: unknown = await response.json();
  const parsed = ListObjectivesResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('The curriculum response could not be read. Try loading it again.');
  return parsed.data;
}

export async function getHealth(signal: AbortSignal) {
  const response = await request('/health', { signal });
  const parsed = HealthResponseSchema.safeParse(await response.json() as unknown);
  if (!parsed.success) throw new Error('The generation service status could not be read. Try again.');
  return parsed.data;
}

export async function generateDraft(input: GenerateWorkbookRequest, signal: AbortSignal) {
  const response = await request('/workbooks/generate', postOptions(input, signal));
  const raw: unknown = await response.json();
  const parsed = GenerateWorkbookResponseSchema.safeParse(raw);
  if (!parsed.success) throw new Error('The draft came back incomplete. Your previous work is safe; try again.');
  return parsed.data;
}

export async function previewPdf(workbook: Workbook, signal: AbortSignal): Promise<Blob> {
  const response = await request('/workbooks/preview', postOptions({ workbook }, signal));
  if (!response.headers.get('content-type')?.includes('application/pdf')) throw new Error('The preview could not be read. Try again.');
  return response.blob();
}

export async function exportPdf(workbook: Workbook, kind: ExportKind, signal: AbortSignal): Promise<Blob> {
  const response = await request('/workbooks/export', postOptions({ workbook, kind, reviewed: true }, signal));
  if (!response.headers.get('content-type')?.includes('application/pdf')) throw new Error('The PDF could not be read. Try again.');
  return response.blob();
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
