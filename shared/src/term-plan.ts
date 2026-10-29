import { z } from 'zod';
import type { CurriculumCatalogue } from './curriculum.ts';

export const TermPlanSettingsSchema = z.strictObject({
  subject: z.string().min(1).max(60), gradeOrAgeBand: z.string().min(1).max(40),
  term: z.int().min(1).max(4), weeks: z.int().min(1).max(24).default(12),
  lessonsPerWeek: z.int().min(1).max(20),
});
export type TermPlanSettings = z.infer<typeof TermPlanSettingsSchema>;
export const PlanTermRequestSchema = TermPlanSettingsSchema.extend({ provider: z.enum(['mock', 'meta']).optional() });
export type PlanTermRequest = z.infer<typeof PlanTermRequestSchema>;
export const TermLessonSchema = z.strictObject({
  outcomeId: z.string().min(1).max(100), title: z.string().min(1).max(60).refine((title) => title.trim().length > 0, 'Add a lesson title.'), activity: z.string().max(160),
});
export const TermPlanSchema = z.strictObject({
  weeks: z.array(z.strictObject({ week: z.int().min(1).max(24), lessons: z.array(TermLessonSchema).max(20) })).min(1).max(24),
});
export type TermPlan = z.infer<typeof TermPlanSchema>;
export type TermCatalogue = Pick<CurriculumCatalogue, 'topics' | 'objectives'>;
export const TermPlanResponseSchema = z.strictObject({
  model: z.string().min(1).max(80).optional(),
  plan: TermPlanSchema, settings: TermPlanSettingsSchema, provider: z.enum(['mock', 'meta']),
  label: z.enum(['Muse draft', 'Demo prepared plan', 'Prepared plan']), reasons: z.array(z.string().max(300)).max(200),
  /** Lessons whose Muse wording broke a rule and kept the prepared wording instead. */
  kept: z.array(z.string().max(300)).max(200).optional(),
});
export type TermPlanResponse = z.infer<typeof TermPlanResponseSchema>;

/** Array order is the catalogue's outcome order; IDs and practice keys do not define hierarchy. */
export function termCatalogue(catalogue: TermCatalogue, settings: Pick<TermPlanSettings, 'subject' | 'gradeOrAgeBand' | 'term'>): TermCatalogue {
  const topics = catalogue.topics.filter((topic) => topic.countryCode === 'UG' && topic.educationStage === 'lower-secondary'
    && topic.verification.status === 'verified' && topic.subject === settings.subject
    && topic.gradeOrAgeBand === settings.gradeOrAgeBand && topic.term === settings.term).sort((a, b) => a.order - b.order);
  const objectives = catalogue.objectives.filter((objective) => objective.countryCode === 'UG' && objective.educationStage === 'lower-secondary'
    && objective.verification.status === 'verified' && objective.subject === settings.subject && objective.gradeOrAgeBand === settings.gradeOrAgeBand
    && topics.some((topic) => topic.id === objective.topicId && topic.curriculumId === objective.curriculumId));
  return { topics, objectives };
}

export function defaultTermLessons(catalogue: TermCatalogue, settings: Pick<TermPlanSettings, 'subject' | 'gradeOrAgeBand' | 'term'>): number {
  return Math.max(1, Math.ceil(termCatalogue(catalogue, settings).topics.reduce((sum, topic) => sum + (topic.plannedPeriods ?? 0), 0) / 12));
}

function hasAdjustedTimetable(catalogue: TermCatalogue, settings: TermPlanSettings): boolean {
  return settings.weeks !== 12 || settings.lessonsPerWeek !== defaultTermLessons(catalogue, settings);
}

/** Never reduce a topic below its tolerance or below one lesson for every available outcome. */
function minimumTopicPeriods(catalogue: TermCatalogue, settings: TermPlanSettings): number[] {
  const adjusted = hasAdjustedTimetable(catalogue, settings);
  return catalogue.topics.map((topic) => Math.max(catalogue.objectives.filter((outcome) => outcome.topicId === topic.id).length,
    Math.ceil((topic.plannedPeriods ?? 0) * (adjusted ? 0.9 : 1))));
}

/** A prepared plan must be possible before requesting any paid generation. */
export function termSettingsIssues(catalogue: TermCatalogue, settings: TermPlanSettings): string[] {
  if (!TermPlanSettingsSchema.safeParse(settings).success) return ['Check the term, teaching weeks (1–24) and lessons per week (1–20).'];
  const { topics, objectives } = termCatalogue(catalogue, settings);
  if (!topics.length) return ['No verified topics are available for this term.'];
  const issues = topics.flatMap((topic) => {
    const count = objectives.filter((objective) => objective.topicId === topic.id).length;
    return !topic.plannedPeriods || !count || topic.plannedPeriods < count ? [`${topic.title}: a period total and enough verified outcomes are needed to prepare a plan.`] : [];
  });
  const periods = minimumTopicPeriods({ topics, objectives }, settings).reduce((sum, count) => sum + count, 0);
  if (periods > settings.weeks * settings.lessonsPerWeek) issues.push(`This term needs at least ${periods} periods. Increase teaching weeks or lessons per week to fit the allowed syllabus totals.`);
  return issues;
}

/** No teaching content is authored here: topic labels only, with activity lines left for review. */
export function preparedTermPlan(catalogue: TermCatalogue, settings: TermPlanSettings): TermPlan {
  const issues = termSettingsIssues(catalogue, settings);
  if (issues.length) throw new Error(issues.join(' '));
  const selected = termCatalogue(catalogue, settings);
  const { topics, objectives } = selected;
  const targets = topics.map((topic) => topic.plannedPeriods ?? 0);
  const minimums = minimumTopicPeriods(selected, settings);
  let remaining = targets.reduce((sum, count) => sum + count, 0) - settings.weeks * settings.lessonsPerWeek;
  // Share any necessary reductions across topics, bounded by their individual 10% allowances.
  while (remaining > 0) {
    for (let index = 0; index < targets.length && remaining > 0; index++) {
      const count = targets[index] ?? 0;
      if (count > (minimums[index] ?? 0)) { targets[index] = count - 1; remaining--; }
    }
  }
  const lessons = topics.flatMap((topic, topicIndex) => {
    const outcomes = objectives.filter((objective) => objective.topicId === topic.id);
    const periods = targets[topicIndex] ?? 0;
    return Array.from({ length: periods }, (_, index) => ({
      outcomeId: outcomes[Math.floor(index * outcomes.length / periods)]?.id ?? '',
      title: topic.title.slice(0, 60), activity: '',
    }));
  });
  // Balanced week sizes, preserving topic and outcome order, including any empty teaching weeks.
  return { weeks: Array.from({ length: settings.weeks }, (_, index) => ({ week: index + 1,
    lessons: lessons.slice(Math.floor(index * lessons.length / settings.weeks), Math.floor((index + 1) * lessons.length / settings.weeks)),
  })) };
}

const URL_OR_CONTACT = /(?:https?:|www\.|\b[a-z][a-z0-9-]*\.[a-z]{2,}\b|\b\S+@\S+|\b(?:\+?\d[\d -]{8,}\d)\b)/i;
const AMERICAN_WORDS = /\b(?:colors?|coloring|organize[ds]?|organizing|analyze[ds]?|analyzing|centers?|behaviors?|favorites?|math|meters?|liters?|neighbors?|traveled|catalog|labeled)\b/i;
// Impersonal wording: no titles, learner-data words or full names. Activity lines allow no two capitalised words
// in a row; lesson titles are often in title case, so there only a pair after a lowercase word counts.
const PERSONAL = /\b(?:Mr|Mrs|Ms|Dr|Professor)\.?\s+\p{L}+|\b(?:my name|learner name|student name|date of birth|phone number|home address)\b/u;
const FULL_NAME = /\b\p{Lu}\p{Ll}+\s+\p{Lu}\p{Ll}+\b/u;
const FULL_NAME_MID_TITLE = /(?<=(?:^|\s)\p{Ll}+,?\s)\p{Lu}\p{Ll}+\s+\p{Lu}\p{Ll}+\b/u;

/** The first wording rule a lesson breaks, or undefined. Text is checked as written and never repaired. */
function lessonWordingIssue(lesson: TermPlan['weeks'][number]['lessons'][number], topicTitle: string | undefined): string | undefined {
  const text = `${lesson.title} ${lesson.activity}`;
  if (URL_OR_CONTACT.test(text)) return 'remove URLs and contact details.';
  if (AMERICAN_WORDS.test(text)) return 'use British English spelling.';
  // The catalogue topic title is official wording, so it is exempt from the name pattern.
  if (PERSONAL.test(text) || FULL_NAME.test(lesson.activity) || (lesson.title !== topicTitle && FULL_NAME_MID_TITLE.test(lesson.title))) return 'use impersonal wording without names or learner data.';
  if (/[\r\n\t]/.test(text)) return 'keep each title and activity on one line.';
  return undefined;
}

/**
 * A lesson whose wording breaks a rule keeps the prepared wording (its topic title, no activity line),
 * so one bad line does not discard the whole Muse plan. Each replacement is reported; nothing is repaired.
 */
export function keepPreparedWording(plan: TermPlan, catalogue: TermCatalogue, settings: TermPlanSettings): { plan: TermPlan; kept: string[] } {
  const { topics, objectives } = termCatalogue(catalogue, settings);
  const kept: string[] = [];
  const weeks = plan.weeks.map((week) => ({ ...week, lessons: week.lessons.map((lesson) => {
    const topicId = objectives.find((objective) => objective.id === lesson.outcomeId)?.topicId;
    const title = topics.find((topic) => topic.id === topicId)?.title.slice(0, 60);
    const issue = lessonWordingIssue(lesson, title);
    if (!issue || !title) return lesson;
    kept.push(`Week ${week.week}: prepared wording kept. Muse's line must ${issue}`.slice(0, 300));
    return { ...lesson, title, activity: '' };
  }) }));
  return { plan: { weeks }, kept };
}

/** Pure checks run on provider replies and every teacher edit. Invalid text is never repaired. */
export function checkTermPlan(plan: unknown, catalogue: TermCatalogue, settings: TermPlanSettings): string[] {
  const settingsIssues = termSettingsIssues(catalogue, settings);
  if (settingsIssues.length) return settingsIssues;
  const parsed = TermPlanSchema.safeParse(plan);
  if (!parsed.success) return parsed.error.issues.slice(0, 100).map((issue) => `Plan ${issue.path.join('.')}: ${issue.message}`.slice(0, 300));
  const { topics, objectives } = termCatalogue(catalogue, settings);
  const issues: string[] = [];
  const weeks = parsed.data.weeks;
  if (weeks.length !== settings.weeks || weeks.some((week, index) => week.week !== index + 1)) issues.push(`Weeks must be numbered 1 to ${settings.weeks}, with no gaps or duplicates.`);
  const seen = new Set<string>();
  const counts = new Map<string, number>();
  const lastOutcome = new Map<string, number>();
  for (const week of weeks) {
    if (week.lessons.length > settings.lessonsPerWeek) issues.push(`Week ${week.week} has more than ${settings.lessonsPerWeek} lessons.`);
    for (const lesson of week.lessons) {
      const objective = objectives.find((candidate) => candidate.id === lesson.outcomeId);
      if (!objective?.topicId) { issues.push(`Week ${week.week}: outcome ${lesson.outcomeId} is not in the selected class, subject and term.`); continue; }
      seen.add(objective.id);
      counts.set(objective.topicId, (counts.get(objective.topicId) ?? 0) + 1);
      const order = objectives.filter((candidate) => candidate.topicId === objective.topicId).findIndex((candidate) => candidate.id === objective.id);
      if (order < (lastOutcome.get(objective.topicId) ?? -1)) issues.push(`Week ${week.week}: keep catalogue outcome order within ${objective.topic}.`);
      lastOutcome.set(objective.topicId, order);
      const wording = lessonWordingIssue(lesson, topics.find((topic) => topic.id === objective.topicId)?.title.slice(0, 60));
      if (wording) issues.push(`Week ${week.week}: ${wording}`);
    }
  }
  for (const objective of objectives) if (!seen.has(objective.id)) issues.push(`Missing term outcome: ${objective.id}.`);
  const adjusted = hasAdjustedTimetable(catalogue, settings);
  for (const topic of topics) {
    const expected = topic.plannedPeriods ?? 0;
    const actual = counts.get(topic.id) ?? 0;
    if (Math.abs(actual - expected) > (adjusted ? expected * 0.1 : 0)) issues.push(`${topic.title}: ${actual} lessons; expected ${expected}${adjusted ? ' (within 10%)' : ''}.`);
  }
  return [...new Set(issues)].slice(0, 200);
}
