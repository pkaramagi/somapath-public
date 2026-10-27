import { z } from 'zod';
import { ModelProviderSchema, WorkbookSchema } from './workbook.ts';
import { ValidationResultSchema } from './validation.ts';

/** Stable error codes. The server maps each to one HTTP status; the client maps each to user copy. */
export const ERROR_CODES = [
  'INVALID_INPUT',
  'NOT_FOUND',
  'RATE_LIMITED',
  'MODEL_UNAVAILABLE',
  'MODEL_TIMEOUT',
  'MODEL_OUTPUT_INVALID',
  'EXPORT_FAILED',
  'INTERNAL',
] as const;
export const ErrorCodeSchema = z.enum(ERROR_CODES);
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

/** Every non-2xx response body has exactly this shape. */
export const ApiErrorBodySchema = z.strictObject({
  error: z.strictObject({
    code: ErrorCodeSchema,
    message: z.string(),
    details: z.unknown().optional(),
  }),
});
export type ApiErrorBody = z.infer<typeof ApiErrorBodySchema>;

export const HealthResponseSchema = z.strictObject({
  status: z.literal('ok'),
  /** "mock" means demo data: the UI must show a persistent banner. */
  modelProvider: ModelProviderSchema,
  /** Modes this server can use: demo always; AI only when the server has a key. The teacher picks one. */
  availableProviders: z.array(ModelProviderSchema).min(1).max(2),
  promptVersion: z.string(),
});
export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const GenerationMetaSchema = z.strictObject({
  provider: ModelProviderSchema,
  model: z.string(),
  durationMs: z.number().nonnegative(),
  promptVersion: z.string(),
});
export type GenerationMeta = z.infer<typeof GenerationMetaSchema>;

export const GenerateWorkbookResponseSchema = z.strictObject({
  workbook: WorkbookSchema,
  validation: ValidationResultSchema,
  generation: GenerationMetaSchema,
});
export type GenerateWorkbookResponse = z.infer<typeof GenerateWorkbookResponseSchema>;
