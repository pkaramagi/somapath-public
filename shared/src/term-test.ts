import { z } from 'zod';
import { PrintBrandingSchema } from './print-branding.ts';
import { termCatalogue, type TermCatalogue } from './term-plan.ts';
import { isPracticeObjective } from './english.ts';
import { WorkbookSchema, type Activity, type Question } from './workbook.ts';
import { questionCriteria, type ScoringCriterion } from './scoring.ts';

export const TermTestSettingsSchema = z.strictObject({
  subject: z.literal('Mathematics').default('Mathematics'),
  gradeOrAgeBand: z.enum(['Senior 1', 'Senior 2', 'Senior 3', 'Senior 4']),
  term: z.int().min(1).max(3), itemCount: z.int().min(2).max(6), durationMinutes: z.int().min(30).max(180),
});
export type TermTestSettings = z.infer<typeof TermTestSettingsSchema>;
export const BlueprintItemSchema = z.strictObject({
  outcomeId: z.string().min(1).max(100), kind: z.enum(['extended', 'short']),
  difficulty: z.enum(['easy', 'medium', 'challenging']), scores: z.int().min(5).max(40),
  reason: z.string().min(1).max(160),
});
export const TermTestBlueprintSchema = z.strictObject({ items: z.array(BlueprintItemSchema).min(2).max(6), total: z.int().min(10).max(240) });
export type TermTestBlueprint = z.infer<typeof TermTestBlueprintSchema>;
export const TermTestRequestSchema = TermTestSettingsSchema.extend({
  provider: z.enum(['mock', 'meta']).optional(),
  /** A teacher's edited blueprint is rebuilt without a model call. */
  blueprint: TermTestBlueprintSchema.optional(),
});
export type TermTestRequest = z.infer<typeof TermTestRequestSchema>;
export const TermTestPlanningLabelSchema = z.enum(['Muse planned this paper', 'Demo prepared blueprint', 'Prepared blueprint', 'Teacher-edited blueprint']);
export const TermTestResponseSchema = z.strictObject({
  model: z.string().min(1).max(80).optional(),
  settings: TermTestSettingsSchema, blueprint: TermTestBlueprintSchema,
  provider: z.enum(['mock', 'meta']), planningLabel: TermTestPlanningLabelSchema,
  reasons: z.array(z.string().max(300)).max(100),
  items: z.array(z.strictObject({ outcomeId: z.string().max(100), workbook: WorkbookSchema })).min(2).max(6),
});
export type TermTest = z.infer<typeof TermTestResponseSchema>;
export const ExportTermTestRequestSchema = z.strictObject({
  model: z.string().min(1).max(80).optional(),
  settings: TermTestSettingsSchema, blueprint: TermTestBlueprintSchema,
  provider: z.enum(['mock', 'meta']), planningLabel: TermTestPlanningLabelSchema,
  kind: z.enum(['student', 'scoring-guide']), reviewed: z.literal(true),
  branding: PrintBrandingSchema.optional(),
});
export type ExportTermTestRequest = z.infer<typeof ExportTermTestRequestSchema>;

export function termTestCatalogue(catalogue: TermCatalogue, settings: Pick<TermTestSettings, 'subject' | 'gradeOrAgeBand' | 'term'>): TermCatalogue {
  const selected = termCatalogue(catalogue, settings);
  const objectives = selected.objectives.filter((outcome) => isPracticeObjective(outcome.id));
  return { topics: selected.topics.filter((topic) => objectives.some((outcome) => outcome.topicId === topic.id)), objectives };
}

const UNSAFE_REASON = /(?:https?:|www\.|\b[a-z][a-z0-9-]*\.[a-z]{2,}\b|\S+@\S+|\b\d[\d -]{8,}\d\b|[\r\n\t])/i;
const PERSONAL_REASON = /\b(?:mr|mrs|ms|dr|professor|learner name|student name|my name|date of birth|phone number|home address)\b/i;
const NAME_PAIR = /\b\p{Lu}\p{Ll}+\s+\p{Lu}\p{Ll}+\b/u;
const AMERICAN_REASON = /\b(?:colors?|coloring|organize[ds]?|organizing|analyze[ds]?|analyzing|centers?|behaviors?|favorites?|math|meters?|liters?|neighbors?|traveled|catalog|labeled)\b/i;

/** No model text is repaired; diagnostics are bounded and contain no full rejected passage. */
export function checkBlueprint(blueprint: unknown, catalogue: TermCatalogue, settings: TermTestSettings): string[] {
  if (!TermTestSettingsSchema.safeParse(settings).success) return ['Check the class, term, item count (2–6) and duration (30–180 minutes).'];
  const parsed = TermTestBlueprintSchema.safeParse(blueprint);
  if (!parsed.success) return parsed.error.issues.slice(0, 50).map((issue) => `Blueprint ${issue.path.join('.')}: ${issue.message}`.slice(0, 300));
  const { items, total } = parsed.data;
  const selected = termTestCatalogue(catalogue, settings);
  const issues: string[] = [];
  if (!selected.objectives.length) return ['No verified mathematics practice outcomes are available for this class and term.'];
  if (items.length !== settings.itemCount) issues.push(`The blueprint needs ${settings.itemCount} items.`);
  if (items[0]?.difficulty !== 'easy') issues.push('Put a gentler item first (easy difficulty).');
  if (items.reduce((sum, item) => sum + item.scores, 0) !== total) issues.push('The total scores must equal the sum of the item scores.');
  const ids = new Set<string>(); const topicIds = new Set<string>();
  for (const [index, item] of items.entries()) {
    const outcome = selected.objectives.find((candidate) => candidate.id === item.outcomeId);
    if (!outcome?.topicId) issues.push(`Item ${index + 1}: choose a verified outcome with practice in the selected class and term (${item.outcomeId}).`);
    else { ids.add(outcome.id); topicIds.add(outcome.topicId); }
    // Topic titles are in title case ("Number Bases"), so they are removed before the full-name test.
    const withoutTopics = selected.topics.reduce((text, topic) => text.replaceAll(topic.title, ''), item.reason);
    if (!item.reason.trim() || UNSAFE_REASON.test(item.reason) || PERSONAL_REASON.test(item.reason) || NAME_PAIR.test(withoutTopics)) issues.push(`Item ${index + 1}: use one short, impersonal reason without names, URLs or learner data.`);
    if (AMERICAN_REASON.test(item.reason)) issues.push(`Item ${index + 1}: use British English in the reason.`);
  }
  if (ids.size < Math.min(items.length, selected.objectives.length)) issues.push('Do not repeat an outcome while another available outcome has not been used.');
  if (topicIds.size < Math.min(items.length, selected.topics.length)) issues.push('Spread items across available topics before repeating a topic.');
  return issues;
}

/** Selection explanations are mechanical metadata; all teaching content comes from existing builders. */
export function preparedBlueprint(catalogue: TermCatalogue, settings: TermTestSettings): TermTestBlueprint {
  const selected = termTestCatalogue(catalogue, settings);
  if (!selected.objectives.length) throw new Error('No practice outcomes are available for this term.');
  const ordered = selected.topics.flatMap((topic) => selected.objectives.filter((outcome) => outcome.topicId === topic.id).map((outcome, index) => ({ outcome, topic, index })))
    .sort((a, b) => a.index - b.index || a.topic.order - b.topic.order);
  const items = Array.from({ length: settings.itemCount }, (_, index) => {
    const entry = ordered[index % ordered.length];
    if (!entry) throw new Error('No practice outcomes are available.');
    return { outcomeId: entry.outcome.id, kind: 'extended' as const,
      difficulty: index === 0 ? 'easy' as const : index === settings.itemCount - 1 && settings.itemCount >= 4 ? 'challenging' as const : 'medium' as const,
      scores: 20, reason: `Prepared selection: catalogue topic ${entry.topic.order}, available outcome ${entry.index + 1}.` };
  });
  return { items, total: items.reduce((sum, item) => sum + item.scores, 0) };
}

/** Rescale existing score-step weights by largest remainder; evidence and worked solutions stay unchanged. */
export function termTestQuestionCriteria(activity: Activity, scores: number, question: Question): ScoringCriterion[] {
  const steps = activity.questions.flatMap((part) => questionCriteria(part, activity.section).map((criterion) => ({ ...criterion, questionId: part.id })));
  const original = steps.reduce((sum, step) => sum + step.marks, 0);
  if (!original) return [];
  const allocated = steps.map((step) => Math.floor(step.marks * scores / original));
  const ranked = steps.map((step, index) => ({ index, remainder: step.marks * scores / original - (allocated[index] ?? 0) })).sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  const remainder = scores - allocated.reduce((sum, value) => sum + value, 0);
  for (const entry of ranked.slice(0, remainder)) allocated[entry.index] = (allocated[entry.index] ?? 0) + 1;
  return steps.flatMap((step, index) => step.questionId === question.id && (allocated[index] ?? 0) > 0 ? [{ marks: allocated[index] ?? 0, evidence: step.evidence }] : []);
}
