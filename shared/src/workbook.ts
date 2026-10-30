import { PreparedReasonSchema } from './check-receipt.ts';
import { SpeakingItemSchema } from './speaking.ts';
import { StoryPictureSchema } from './scene-picture.ts';
import { z } from 'zod';
import { PrintBrandingSchema } from './print-branding.ts';
import { MistakeSchema } from './common-mistakes.ts';
import { CONTENT_LIMITS } from './content-limits.ts';
import { CountryCodeSchema } from './curriculum.ts';
import {
  BaseConversionQuestionSchema, BasePlaceValueQuestionSchema,
  BaseArithmeticQuestionSchema, BaseAbacusQuestionSchema, NumberBaseQuestionSchema,
} from './number-bases.ts';
import { IntegerQuestionSchema, SignedIntegerQuestionSchema, IntegerExpressionQuestionSchema } from './integers.ts';
import { MathTaskQuestionSchema, OpenVisualSchema } from './math-tasks.ts';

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
  maxSituationLength: CONTENT_LIMITS.situation,
  minExtendedParts: 2,
  maxExtendedParts: 4,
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

/** True when the open Muse model on Baseten wrote the draft (Meta's own models have no "meta-models/" prefix). */
export function isOpenMuseModel(model: string | undefined): boolean {
  return model?.startsWith('meta-models/') ?? false;
}

export function workbookModelLabel(workbook: Workbook): string {
  const models = [...new Set(workbook.activities.flatMap((activity) => [activity.model ?? workbook.model, activity.notesModel]).filter((model): model is string => !!model && model !== 'prepared'))];
  if (models.some(isOpenMuseModel) && models.some((model) => !isOpenMuseModel(model))) return 'AI draft (Meta and open Muse model on Baseten)';
  return workbookOriginLabel(workbook.provider, models[0]);
}

export function workbookOriginLabel(provider: ModelProvider, model?: string): string {
  return provider === 'mock' ? 'Demo draft' : isOpenMuseModel(model) ? 'AI draft (open Muse model on Baseten)' : 'AI draft';
}

/**
 * Sections follow the NCDC S1/S2 sample items and prototype teacher guide: guided practice,
 * short-response items, extended items (one situation with linked parts) and a
 * Situation of Integration assessed against criteria C1–C4.
 */
export const SECTIONS = ['guided', 'short', 'extended', 'integration'] as const;
export const SectionSchema = z.enum(SECTIONS);
export type Section = z.infer<typeof SectionSchema>;
export const SECTION_LABELS: Readonly<Record<Section, string>> = {
  guided: 'Guided practice',
  short: 'Short-response items',
  extended: 'Extended-response item',
  integration: 'Situation of Integration',
};

const IdSchema = z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/, 'IDs are lowercase letters, digits and dashes');
const PromptSchema = z.string().trim().min(1).max(WORKBOOK_LIMITS.maxPromptLength);

/** Drawing, explaining or advising: no single exact answer, so assessment guidance instead. */
export const OpenQuestionSchema = z.strictObject({
  id: IdSchema,
  kind: z.literal('open'),
  prompt: PromptSchema,
  assessmentGuide: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxGuidanceLength),
  visual: OpenVisualSchema.optional(),
  /** English listening: what the teacher reads aloud for this question. Teacher-only: never printed in the student workbook. */
  script: z.string().trim().min(1).max(900).optional(),
  /** Server-set scoring for this question (English items and writing rubrics); proposals, never official. */
  criteria: z.array(z.strictObject({ marks: z.int().min(1).max(10), evidence: z.string().trim().min(1).max(300) })).min(1).max(8).optional(),
});

export const QuestionSchema = z.discriminatedUnion('kind', [
  OpenQuestionSchema,
  BaseConversionQuestionSchema, BasePlaceValueQuestionSchema,
  BaseArithmeticQuestionSchema, BaseAbacusQuestionSchema,
  SignedIntegerQuestionSchema, IntegerExpressionQuestionSchema,
  MathTaskQuestionSchema.extend({ mistakes: z.array(MistakeSchema).max(3).optional() }),
]);
export type Question = z.infer<typeof QuestionSchema>;
export type QuestionKind = Question['kind'];

export const RUBRIC_CRITERIA = ['C1', 'C2', 'C3', 'C4'] as const;
/** Criterion shape and marks follow the NCDC prototype teacher guide; indicators are authored proposals. */
export const RUBRIC_MARKS = { C1: 3, C2: 3, C3: 3, C4: 1 } as const;
export const RubricCriterionSchema = z.strictObject({
  code: z.enum(RUBRIC_CRITERIA),
  title: z.string().trim().min(1).max(80),
  marks: z.int().min(1).max(3),
  indicators: z.array(z.string().trim().min(1).max(200)).min(1).max(4),
});
export type RubricCriterion = z.infer<typeof RubricCriterionSchema>;

export const IntegrationSchema = z.strictObject({
  support: z.string().trim().min(1).max(CONTENT_LIMITS.support),
  resources: z.string().trim().min(1).max(CONTENT_LIMITS.support),
  rubric: z.array(RubricCriterionSchema).length(RUBRIC_CRITERIA.length),
});
export type Integration = z.infer<typeof IntegrationSchema>;

export const ActivitySchema = z.strictObject({
  model: z.string().min(1).max(80).optional(),
  notesModel: z.string().min(1).max(80).optional(),
  wordingChecks: z.int().min(0).max(20).optional(),
  preparedReasons: z.array(PreparedReasonSchema).max(40).optional(),
  speaking: SpeakingItemSchema.optional(),
  picture: StoryPictureSchema.optional(),
  id: IdSchema,
  section: SectionSchema,
  title: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxTitleLength),
  instructions: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxInstructionLength),
  /** Extended items and Situations of Integration: the one situation every part depends on. */
  situation: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxSituationLength).optional(),
  /** English listening items: the text the teacher reads aloud. Teacher-only: never printed in the student workbook. */
  script: z.strictObject({ title: z.string().trim().min(1).max(120), kind: z.enum(['announcement', 'dialogue', 'talk', 'instructions', 'news']), text: z.string().trim().min(1).max(3500) }).optional(),
  /** English reading items: an original passage the parts refer to (longer than a situation). */
  passage: z.strictObject({ title: z.string().trim().min(1).max(120), text: z.string().trim().min(1).max(4500) }).optional(),
  /** Server-set numbers that the checked parts depend on. Each must stay in the situation. */
  facts: z.array(z.number()).max(20).optional(),
  integration: IntegrationSchema.optional(),
  questions: z
    .array(QuestionSchema)
    .min(WORKBOOK_LIMITS.minQuestionsPerActivity)
    .max(WORKBOOK_LIMITS.maxQuestionsPerActivity),
});
export type Activity = z.infer<typeof ActivitySchema>;

/** The story or speaking-card text a workbook picture illustrates, or null when the section cannot have a picture. */
export function storyPictureSourceText(activity: Pick<Activity, 'section' | 'title' | 'questions' | 'speaking'>): string | null {
  if (activity.section === 'guided') return activity.questions[0]?.prompt.trim() ?? null;
  if (activity.speaking) return [activity.title, ...activity.speaking.cards.map((card) => `${card.role}: ${card.situation}`)].join(' ').trim();
  return null;
}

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
  /** Server-set: passages that kept the prepared wording because the AI rewording broke a rule. */
  preparedPassages: z.array(IdSchema).max(40).optional(),
  /** Server-set: extended items Muse wrote, whose answers the studio calculated and checked. */
  museItems: z.array(IdSchema).max(10).optional(),
  /** Server-set: the Muse model that wrote an AI draft, e.g. the open model on Baseten when Meta's service was busy. */
  model: z.string().min(1).max(80).optional(),
  guide: z.strictObject({
    title: z.string().trim().min(1).max(120),
    explanation: z.string().trim().min(1).max(700),
    context: z.string().trim().min(1).max(CONTENT_LIMITS.prompt),
    example: z.union([NumberBaseQuestionSchema, IntegerQuestionSchema, MathTaskQuestionSchema, OpenQuestionSchema]),
    /** Topic explanation parts, in the order the NCDC textbook specification gives for a chapter. */
    keyWords: z.array(z.strictObject({ term: z.string().trim().min(1).max(60), meaning: z.string().trim().min(1).max(200) })).max(10).optional(),
    startingPoint: z.string().trim().min(1).max(CONTENT_LIMITS.prompt).optional(),
    steps: z.array(z.string().trim().min(1).max(240)).max(8).optional(),
    mistakes: z.array(z.string().trim().min(1).max(240)).max(5).optional(),
    summary: z.array(z.string().trim().min(1).max(240)).max(6).optional(),
    /** For the teacher only: how to open the topic, with its source. Never printed in the student workbook. */
    teacherNote: z.strictObject({ opening: z.string().trim().min(1).max(600), source: z.string().trim().min(1).max(200) }).optional(),
  }).optional(),
  activities: z.array(ActivitySchema).min(WORKBOOK_LIMITS.minActivities).max(WORKBOOK_LIMITS.maxActivities),
});
export type Workbook = z.infer<typeof WorkbookSchema>;

/** How many items of each section to prepare. Small counts keep drafts quick and reviewable. */
export const SECTION_PLAN_LIMITS = { guided: 4, short: 8, extended: 2 } as const;
export const SectionPlanSchema = z.strictObject({
  guided: z.int().min(0).max(SECTION_PLAN_LIMITS.guided),
  short: z.int().min(0).max(SECTION_PLAN_LIMITS.short),
  extended: z.int().min(0).max(SECTION_PLAN_LIMITS.extended),
  integration: z.boolean(),
}).refine((plan) => plan.guided + plan.short + plan.extended + (plan.integration ? 1 : 0) > 0, 'Choose at least one section.');
export type SectionPlan = z.infer<typeof SectionPlanSchema>;
export const DEFAULT_SECTION_PLAN: SectionPlan = { guided: 2, short: 4, extended: 1, integration: false };

/**
 * Teaching time for one outcome: the topic's planned periods shared across its syllabus outcomes.
 * Null when the planner gives no period count.
 */
export function periodsPerOutcome(topic: { plannedPeriods: number | null; totalOutcomes: number }): number | null {
  return topic.plannedPeriods && topic.totalOutcomes > 0 ? topic.plannedPeriods / topic.totalOutcomes : null;
}

/** A starting size for the workbook from the outcome's teaching time. Teachers can change every count. */
export function suggestedSectionPlan(periods: number | null): SectionPlan {
  if (periods === null || periods < 2.5) return { guided: 2, short: 4, extended: 1, integration: false };
  if (periods < 5) return { guided: 3, short: 6, extended: 1, integration: true };
  return { guided: 4, short: 8, extended: 2, integration: true };
}

/** One activity each for guided and short items, one per extended item, one for integration. */
export function plannedActivityCount(plan: SectionPlan): number {
  return (plan.guided > 0 ? 1 : 0) + (plan.short > 0 ? 1 : 0) + plan.extended + (plan.integration ? 1 : 0);
}

/* ---------- API contracts ---------- */

export const GenerateWorkbookRequestSchema = z.strictObject({
  objectiveId: z.string().min(1).max(60),
  audience: AudienceSchema,
  sections: SectionPlanSchema,
  difficulty: DifficultySchema,
  language: LanguageSchema,
  variation: z.int().min(0).max(100).optional(),
  /** With `focus`: an easier or harder version of that one activity (one difficulty step down or up). */
  adjust: z.enum(['easier', 'harder']).optional(),
  /** Regenerate one activity: the server prepares the same plan and returns only this activity. */
  focus: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/).optional(),
  /** One line about the learners' surroundings, used by Muse to set the stories locally. No learner names. */
  localContext: z.string().trim().min(3).max(160).optional(),
  /** The mode the teacher chose: demo (prepared content) or AI (Muse). Absent means the server default. */
  provider: ModelProviderSchema.optional(),
  /**
   * 'prepared' returns the checked prepared draft at once, so the teacher can read it while Muse writes;
   * the same request without a stage then returns the full draft. Ignored in demo mode.
   */
  stage: z.enum(['prepared', 'full']).optional(),
}).refine((r) => !r.adjust || !!r.focus, { message: 'Adjust requires focus.', path: ['adjust'] });
export type GenerateWorkbookRequest = z.infer<typeof GenerateWorkbookRequestSchema>;

export const WorkbookDraftSchema = WorkbookSchema.pick({ title: true, activities: true, guide: true });
export type WorkbookDraft = z.infer<typeof WorkbookDraftSchema>;
export const ExportKindSchema = z.enum(['student', 'answer-key']);
export type ExportKind = z.infer<typeof ExportKindSchema>;
export const ExportWorkbookRequestSchema = z.strictObject({
  workbook: WorkbookSchema, kind: ExportKindSchema, reviewed: z.literal(true),
  branding: PrintBrandingSchema.optional(),
});

export const DrawWorkbookPictureRequestSchema = z.strictObject({
  workbook: WorkbookSchema,
  activityId: IdSchema,
});
export type DrawWorkbookPictureRequest = z.infer<typeof DrawWorkbookPictureRequestSchema>;

export const DrawWorkbookPictureResponseSchema = z.strictObject({
  picture: StoryPictureSchema,
  accepted: z.boolean(),
  message: z.string().min(1).max(240),
}).refine((result) => result.accepted === (result.picture.origin === 'muse'));
export type DrawWorkbookPictureResponse = z.infer<typeof DrawWorkbookPictureResponseSchema>;
