import { z } from 'zod';
import { ModelProviderSchema } from './workbook.ts';

/**
 * Contracts for the Muse features beyond story wording. The model only reads and suggests:
 * outcome IDs come from the verified catalogue (an enum), and every number and answer in a
 * workbook is still prepared and checked by code. Nothing uploaded is stored.
 */

export const PAPER_MEDIA_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'] as const;
/** About 6 MB of file once base64 is decoded; enough for a phone photo or a short PDF. */
export const MAX_PAPER_BASE64_LENGTH = 8_000_000;

export const AnalysePaperRequestSchema = z.strictObject({
  file: z.strictObject({
    name: z.string().trim().min(1).max(120),
    mediaType: z.enum(PAPER_MEDIA_TYPES),
    data: z.string().min(16).max(MAX_PAPER_BASE64_LENGTH).regex(/^[A-Za-z0-9+/=]+$/),
  }),
  grade: z.enum(['Senior 1', 'Senior 2', 'Senior 3', 'Senior 4']).nullable().default(null),
  provider: ModelProviderSchema.optional(),
});
export type AnalysePaperRequest = z.infer<typeof AnalysePaperRequestSchema>;

export const PaperItemSchema = z.strictObject({
  label: z.string().min(1).max(16),
  summary: z.string().min(1).max(240),
  outcomeId: z.string().min(1).max(60).nullable(),
  confidence: z.enum(['high', 'medium', 'low']),
  reason: z.string().min(1).max(240),
});
export type PaperItem = z.infer<typeof PaperItemSchema>;

export const AnalysePaperResponseSchema = z.strictObject({
  provider: ModelProviderSchema,
  items: z.array(PaperItemSchema).max(40),
  durationMs: z.int().min(0),
  /** True in demo mode: the page was not read and the items are a fixed example. */
  demo: z.boolean(),
});
export type AnalysePaperResponse = z.infer<typeof AnalysePaperResponseSchema>;

export const REVIEW_ISSUE_TYPES = ['unclear', 'too-long', 'vocabulary', 'cultural', 'ambiguous', 'grammar', 'realism'] as const;
export const ReviewWordingRequestSchema = z.strictObject({
  passages: z.array(z.strictObject({ id: z.string().min(1).max(60), text: z.string().trim().min(1).max(1500) })).min(1).max(40),
  grade: z.string().min(1).max(40),
  provider: ModelProviderSchema.optional(),
});
export type ReviewWordingRequest = z.infer<typeof ReviewWordingRequestSchema>;

export const WordingIssueSchema = z.strictObject({
  passageId: z.string().min(1).max(60),
  type: z.enum(REVIEW_ISSUE_TYPES),
  /** An exact quote from the passage; the server drops issues whose quote is not found. */
  quote: z.string().min(1).max(300),
  suggestion: z.string().min(1).max(300),
  explanation: z.string().min(1).max(300),
});
export type WordingIssue = z.infer<typeof WordingIssueSchema>;

export const ReviewWordingResponseSchema = z.strictObject({
  provider: ModelProviderSchema,
  issues: z.array(WordingIssueSchema).max(60),
  durationMs: z.int().min(0),
  demo: z.boolean(),
});
export type ReviewWordingResponse = z.infer<typeof ReviewWordingResponseSchema>;
