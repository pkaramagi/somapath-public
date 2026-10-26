import { z } from 'zod';
import { CONTENT_LIMITS } from './content-limits.ts';
import { CountryCodeSchema } from './curriculum.ts';
import {
  BaseConversionQuestionSchema, BasePlaceValueQuestionSchema,
  BaseArithmeticQuestionSchema, BaseAbacusQuestionSchema, NumberBaseQuestionSchema,
} from './number-bases.ts';
import { IntegerQuestionSchema, SignedIntegerQuestionSchema, IntegerExpressionQuestionSchema } from './integers.ts';
import { MathTaskQuestionSchema, OpenVisualSchema } from './math-tasks.ts';
import { BusinessCaseStudySchema } from './business-case.ts';

/**
 * Workbook contracts.
 *
 * Questions are a discriminated union on `kind` so that every closed question
 * carries the structured data needed to recompute its answer in code.
 * The answer key is always derived from these questions, never stored twice.
 */

export const WORKBOOK_LIMITS = {
  minActivities: 1,
  maxActivities: 10,
  minQuestionsPerActivity: 1,
  maxQuestionsPerActivity: 10,
  maxTitleLength: 120,
  maxInstructionLength: 400,
  maxPromptLength: CONTENT_LIMITS.prompt,
  maxGuidanceLength: CONTENT_LIMITS.assessmentGuide,
  maxOperand: 1000,
  maxCountedItems: 20,
} as const;

export const AUDIENCES = ['teacher', 'parent', 'child'] as const;
export const AudienceSchema = z.enum(AUDIENCES);
export type Audience = z.infer<typeof AudienceSchema>;

export const DIFFICULTIES = ['easy', 'medium', 'challenging'] as const;
export const DifficultySchema = z.enum(DIFFICULTIES);
export type Difficulty = z.infer<typeof DifficultySchema>;

/** MVP ships English only; extend with verified-font, verified-translation languages later. */
export const LANGUAGES = ['en'] as const;
export const LanguageSchema = z.enum(LANGUAGES);
export type Language = z.infer<typeof LanguageSchema>;

export const MODEL_PROVIDERS = ['mock', 'meta'] as const;
export const ModelProviderSchema = z.enum(MODEL_PROVIDERS);
export type ModelProvider = z.infer<typeof ModelProviderSchema>;

export function workbookOriginLabel(provider: ModelProvider): string {
  return provider === 'mock' ? 'Demo content' : 'AI practice draft';
}

const IdSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/, 'IDs are lowercase letters, digits and dashes');
const PromptSchema = z.string().trim().min(1).max(WORKBOOK_LIMITS.maxPromptLength);
const OperandSchema = z.int().min(0).max(WORKBOOK_LIMITS.maxOperand);

export const ArithmeticQuestionSchema = z.strictObject({
  id: IdSchema,
  kind: z.literal('arithmetic'),
  prompt: PromptSchema,
  operandA: OperandSchema,
  operation: z.enum(['addition', 'subtraction']),
  operandB: OperandSchema,
  expectedAnswer: z.int(),
});

export const CountingQuestionSchema = z.strictObject({
  id: IdSchema,
  kind: z.literal('counting'),
  prompt: PromptSchema,
  /** What the child counts, e.g. "mangoes". Rendered as simple vector shapes, never as AI images. */
  itemLabel: z.string().trim().min(1).max(40),
  itemCount: z.int().min(0).max(WORKBOOK_LIMITS.maxCountedItems),
  expectedAnswer: z.int(),
});

/** Drawing, circling, matching-by-hand: no single exact answer, so a rubric instead. */
export const OpenQuestionSchema = z.strictObject({
  id: IdSchema,
  kind: z.literal('open'),
  prompt: PromptSchema,
  assessmentGuide: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxGuidanceLength),
  visual: OpenVisualSchema.optional(),
});

export const QuestionSchema = z.discriminatedUnion('kind', [
  ArithmeticQuestionSchema,
  CountingQuestionSchema,
  OpenQuestionSchema,
  BaseConversionQuestionSchema, BasePlaceValueQuestionSchema,
  BaseArithmeticQuestionSchema, BaseAbacusQuestionSchema,
  SignedIntegerQuestionSchema, IntegerExpressionQuestionSchema,
  MathTaskQuestionSchema,
]);
export type Question = z.infer<typeof QuestionSchema>;
export type QuestionKind = Question['kind'];

export const ActivitySchema = z.strictObject({
  id: IdSchema,
  title: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxTitleLength),
  instructions: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxInstructionLength),
  format: z.enum(['classroom', 'assessment']).optional(),
  caseStudy: BusinessCaseStudySchema.optional(),
  questions: z
    .array(QuestionSchema)
    .min(WORKBOOK_LIMITS.minQuestionsPerActivity)
    .max(WORKBOOK_LIMITS.maxQuestionsPerActivity),
});
export type Activity = z.infer<typeof ActivitySchema>;

/** The editable document. Provenance fields are set by the server, never by the model. */
export const WorkbookSchema = z.strictObject({
  id: z.uuid(),
  objectiveId: z.string().min(1).max(60),
  countryCode: CountryCodeSchema,
  title: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxTitleLength),
  audience: AudienceSchema,
  difficulty: DifficultySchema,
  language: LanguageSchema,
  provider: ModelProviderSchema,
  promptVersion: z.string().min(1).max(60),
  generatedAt: z.iso.datetime(),
  guide: z.strictObject({
    title: z.string().trim().min(1).max(120),
    explanation: z.string().trim().min(1).max(700),
    context: z.string().trim().min(1).max(CONTENT_LIMITS.prompt),
    example: z.union([NumberBaseQuestionSchema, IntegerQuestionSchema, MathTaskQuestionSchema, OpenQuestionSchema]),
  }).optional(),
  activities: z.array(ActivitySchema).min(WORKBOOK_LIMITS.minActivities).max(WORKBOOK_LIMITS.maxActivities),
});
export type Workbook = z.infer<typeof WorkbookSchema>;

/* ---------- API contracts ---------- */

export const GenerateWorkbookRequestSchema = z.strictObject({
  objectiveId: z.string().min(1).max(60),
  audience: AudienceSchema,
  activityCount: z.int().min(WORKBOOK_LIMITS.minActivities).max(WORKBOOK_LIMITS.maxActivities),
  difficulty: DifficultySchema,
  language: LanguageSchema,
  variation: z.int().min(0).max(100).optional(),
  activityFormat: z.enum(['classroom', 'assessment']).optional(),
});
export type GenerateWorkbookRequest = z.infer<typeof GenerateWorkbookRequestSchema>;

export const WorkbookDraftSchema = WorkbookSchema.pick({ title: true, activities: true, guide: true });
export type WorkbookDraft = z.infer<typeof WorkbookDraftSchema>;
export const ExportKindSchema = z.enum(['student', 'answer-key']);
export type ExportKind = z.infer<typeof ExportKindSchema>;
export const ExportWorkbookRequestSchema = z.strictObject({
  workbook: WorkbookSchema, kind: ExportKindSchema, reviewed: z.literal(true),
});
