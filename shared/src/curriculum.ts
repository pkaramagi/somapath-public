import { z } from 'zod';

/**
 * Curriculum contracts.
 *
 * The curriculum dataset (not the model) is the source of truth for objectives.
 * Country-specific labels (grade names, stage names) are data, not code, so the
 * same engine serves Uganda and Zambia without assuming they are equivalent.
 */

export const COUNTRY_CODES = ['UG', 'ZM'] as const;
export const CountryCodeSchema = z.enum(COUNTRY_CODES);
export type CountryCode = z.infer<typeof CountryCodeSchema>;

export const COUNTRY_NAMES = {
  UG: 'Uganda',
  ZM: 'Zambia',
} as const satisfies Record<CountryCode, string>;

export const EDUCATION_STAGES = ['early-childhood', 'primary', 'lower-secondary'] as const;
export const EducationStageSchema = z.enum(EDUCATION_STAGES);
export type EducationStage = z.infer<typeof EducationStageSchema>;

export const CURRICULUM_EFFECTIVE_STATUSES = ['current', 'proposed', 'superseded', 'unknown'] as const;
export const CurriculumEffectiveStatusSchema = z.enum(CURRICULUM_EFFECTIVE_STATUSES);

const ObjectiveIdSchema = z
  .string()
  .regex(/^(UG|ZM)-[A-Z0-9]+(-[A-Z0-9]+)*$/, 'Objective IDs look like UG-ECD-MATH-001');

const CurriculumIdSchema = z
  .string()
  .regex(/^(ug|zm)-[a-z0-9]+(-[a-z0-9]+)*$/, 'Curriculum IDs look like ug-ecd-learning-framework');

/** A curriculum or framework document issued by a national body. */
export const CurriculumSchema = z.strictObject({
  id: CurriculumIdSchema,
  countryCode: CountryCodeSchema,
  educationStage: EducationStageSchema,
  title: z.string().min(1).max(200),
  version: z.string().min(1).max(60),
  issuingBody: z.string().min(1).max(120),
  effectiveStatus: CurriculumEffectiveStatusSchema,
  sourceUrl: z.url().nullable(),
  notes: z.string().max(1000).nullable(),
});
export type Curriculum = z.infer<typeof CurriculumSchema>;

/**
 * Verification is a discriminated union so a "verified" objective cannot exist
 * without the date it was checked against its source document.
 */
export const ObjectiveVerificationSchema = z.discriminatedUnion('status', [
  z.strictObject({
    status: z.literal('verified'),
    verifiedOn: z.iso.date(),
  }),
  z.strictObject({
    status: z.literal('unverified'),
    reason: z.string().min(1).max(300),
  }),
]);
export type ObjectiveVerification = z.infer<typeof ObjectiveVerificationSchema>;

export const ObjectiveSourceSchema = z.strictObject({
  title: z.string().min(1).max(200),
  url: z.url().nullable(),
  pageOrSection: z.string().min(1).max(80).nullable(),
});

const CatalogueReferenceSchema = z.string().regex(/^(UG|ZM)-[A-Z0-9]+(-[A-Z0-9]+)*$/).max(100);
export const ThemeSchema = z.strictObject({
  id: CatalogueReferenceSchema, curriculumId: CurriculumIdSchema, countryCode: CountryCodeSchema,
  title: z.string().min(1).max(100), source: ObjectiveSourceSchema, verification: ObjectiveVerificationSchema,
});
export type Theme = z.infer<typeof ThemeSchema>;
export const TopicDiscrepancySchema = z.strictObject({
  field: z.enum(['theme', 'title', 'periods']),
  plannerValue: z.string().min(1).max(150), detailedValue: z.string().min(1).max(150),
  plannerSource: ObjectiveSourceSchema, detailedSource: ObjectiveSourceSchema,
});
export const CurriculumTopicSchema = z.strictObject({
  id: CatalogueReferenceSchema, contentKey: z.string().min(1).max(50),
  curriculumId: CurriculumIdSchema, countryCode: CountryCodeSchema, educationStage: EducationStageSchema,
  gradeOrAgeBand: z.string().min(1).max(40), subject: z.string().min(1).max(60),
  term: z.int().min(1).max(4).nullable(), themeId: CatalogueReferenceSchema.nullable(),
  title: z.string().min(1).max(100), detailedTitle: z.string().min(1).max(150).nullable(), order: z.int().min(1).max(1000),
  totalOutcomes: z.int().min(1).max(1000), plannedPeriods: z.int().min(1).max(1000).nullable(),
  competency: z.strictObject({ text: z.string().min(1).max(700), source: ObjectiveSourceSchema }).nullable(),
  source: ObjectiveSourceSchema, detailedSource: ObjectiveSourceSchema,
  discrepancies: z.array(TopicDiscrepancySchema).max(10), verification: ObjectiveVerificationSchema,
});
export type CurriculumTopic = z.infer<typeof CurriculumTopicSchema>;
export interface CurriculumContext { topic: CurriculumTopic; theme: Theme | null }

export const ObjectiveSchema = z.strictObject({
  id: ObjectiveIdSchema,
  curriculumId: CurriculumIdSchema,
  countryCode: CountryCodeSchema,
  educationStage: EducationStageSchema,
  /** Country-specific label, e.g. "Ages 4–5", "Primary 1", "Grade 1". */
  gradeOrAgeBand: z.string().min(1).max(40),
  subject: z.string().min(1).max(60),
  topic: z.string().min(1).max(80),
  /** Optional for legacy/other catalogues; current S1 records link a source-backed topic. */
  topicId: CatalogueReferenceSchema.optional(),
  /** Exact official wording. Never generated, never rewritten. */
  objectiveText: z.string().min(1).max(500),
  source: ObjectiveSourceSchema,
  verification: ObjectiveVerificationSchema,
  notes: z.string().max(500).nullable(),
});
export type Objective = z.infer<typeof ObjectiveSchema>;

/* ---------- API contracts ---------- */

export const ListCurriculaQuerySchema = z.strictObject({
  country: CountryCodeSchema,
});
export type ListCurriculaQuery = z.infer<typeof ListCurriculaQuerySchema>;

export const ListCurriculaResponseSchema = z.strictObject({
  curricula: z.array(CurriculumSchema),
});
export type ListCurriculaResponse = z.infer<typeof ListCurriculaResponseSchema>;

export const ListObjectivesQuerySchema = z.strictObject({
  country: CountryCodeSchema,
  curriculumId: CurriculumIdSchema.optional(),
  stage: EducationStageSchema.optional(),
});
export type ListObjectivesQuery = z.infer<typeof ListObjectivesQuerySchema>;

export const ListObjectivesResponseSchema = z.strictObject({
  objectives: z.array(ObjectiveSchema),
  topics: z.array(CurriculumTopicSchema).default([]),
  themes: z.array(ThemeSchema).default([]),
  /** True when the server is configured to include unverified records (development only). */
  includesUnverified: z.boolean(),
});
export type CurriculumCatalogue = z.infer<typeof ListObjectivesResponseSchema>;
export type ListObjectivesResponse = z.infer<typeof ListObjectivesResponseSchema>;

/**
 * Length of one teaching period. Confirmed by the project owner on 2026-10-27; the supplied
 * mainstream syllabus gives planned periods per topic but does not state their length.
 */
export const PERIOD_MINUTES = 40;
/** "15 periods (10 hours)", from the syllabus planner's period count. */
export function periodTimeText(periods: number): string {
  const minutes = periods * PERIOD_MINUTES;
  const hours = Math.floor(minutes / 60); const rest = minutes % 60;
  const time = `${hours} ${hours === 1 ? 'hour' : 'hours'}${rest ? ` ${rest} minutes` : ''}`;
  return `${periods} ${periods === 1 ? 'period' : 'periods'} (${time})`;
}
