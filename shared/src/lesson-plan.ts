import { z } from 'zod';
import { PrintBrandingSchema } from './print-branding.ts';
import { WorkbookSchema, type Workbook } from './workbook.ts';
import { sectionHeading } from './scoring.ts';
import { numbersInText } from './wording.ts';

export const LESSON_STAGES = [
  { stage: 'Starter', minutes: 5 }, { stage: 'Teach', minutes: 10 },
  { stage: 'Guided practice', minutes: 10 }, { stage: 'Independent practice', minutes: 10 },
  { stage: 'Plenary', minutes: 5 },
] as const;
export const LessonTextSchema = z.string().trim().min(10).max(400);
const stageSchema = <T extends string>(stage: T) => z.strictObject({ stage: z.literal(stage), text: LessonTextSchema });
export const LessonPlanSchema = z.strictObject({
  stages: z.tuple([
    stageSchema(LESSON_STAGES[0].stage), stageSchema(LESSON_STAGES[1].stage), stageSchema(LESSON_STAGES[2].stage),
    stageSchema(LESSON_STAGES[3].stage), stageSchema(LESSON_STAGES[4].stage),
  ]),
  materials: z.array(LessonTextSchema).min(1).max(5),
  differentiation: z.strictObject({ support: LessonTextSchema, earlyFinishers: LessonTextSchema }),
});
export type LessonPlan = z.infer<typeof LessonPlanSchema>;
export const LessonRequestSchema = z.strictObject({ workbook: WorkbookSchema });
export const LessonPdfRequestSchema = z.strictObject({ workbook: WorkbookSchema, plan: LessonPlanSchema, reviewed: z.boolean(), branding: PrintBrandingSchema.optional() });
export const LessonResponseSchema = z.strictObject({ plan: LessonPlanSchema, demo: z.boolean(), outcome: z.string(),
  kept: z.array(z.strictObject({ field: z.string(), reason: z.string() })) });
export type LessonResponse = z.infer<typeof LessonResponseSchema>;
export type LessonIssue = { field: string; reason: string };

/** References follow the same section letters and item numbering as the printed workbook. */
export function lessonReferences(workbook: Workbook) {
  return workbook.activities.flatMap((activity) => {
    const heading = sectionHeading(workbook.activities, activity.id);
    const section = heading.match(/^Section [A-Z]/)?.[0];
    if (activity.section === 'extended' || !section) return [{ label: heading, activity, questions: activity.questions }];
    return activity.questions.map((question, index) => ({ label: `${section}, question ${index + 1}`, activity, questions: [question] }));
  });
}
const bounded = (text: string) => {
  if (text.length <= 400) return text;
  const end = text.lastIndexOf('. ', 397);
  return end > 20 ? text.slice(0, end + 1) : text.slice(0, 397) + '...';
};
function teachingExcerpt(text: string, workbook: Workbook): string {
  const answers = [...workbook.activities.flatMap((a) => a.questions), ...(workbook.guide ? [workbook.guide.example] : [])]
    .flatMap((q) => 'expectedAnswer' in q ? [String(q.expectedAnswer)] : []);
  return text.split(/(?<=[.!?])\s+/).filter((sentence) => !numbersInText(sentence).length
    && !answers.some((answer) => answer && sentence.toLowerCase().includes(answer.toLowerCase()))).join(' ');
}
export function preparedLessonPlan(workbook: Workbook): LessonPlan {
  const refs = lessonReferences(workbook);
  const guided = refs.filter((ref) => ref.activity.section === 'guided').map((ref) => ref.label).join('; ');
  const alone = refs.filter((ref) => ref.activity.section === 'short' || ref.activity.section === 'extended').map((ref) => ref.label).join('; ');
  const excerpt = (text: string) => teachingExcerpt(text, workbook);
  const texts = [
    bounded(`Ask learners to discuss the starting point in the learning guide: ${excerpt(workbook.guide?.startingPoint ?? workbook.guide?.title ?? workbook.title)}`),
    bounded(`Use the workbook's worked example. Read its context, explain the idea and discuss each worked step. ${excerpt(workbook.guide?.explanation ?? workbook.title)}`),
    bounded(guided ? `Work together on ${guided}. Ask learners to explain their thinking before comparing the worked steps.` : `Work through the workbook's example together. Ask learners to explain each step.`),
    bounded(alone ? `Ask learners to attempt ${alone} independently. Review their working afterwards.` : `Ask learners to retry a workbook question independently and explain their working.`),
    bounded(`Ask learners to explain the main idea in their own words. Look for the ideas in the workbook summary: ${excerpt(workbook.guide?.summary?.join(' ') ?? workbook.guide?.title ?? workbook.title)}`),
  ];
  return LessonPlanSchema.parse({ stages: LESSON_STAGES.map(({ stage }, i) => ({ stage, text: texts[i] })),
    materials: [`Copies of ${workbook.title}`, 'Paper and writing materials'],
    differentiation: { support: 'Revisit the workbook worked example together, one step at a time.', earlyFinishers: 'Ask learners to explain and check their working on a completed workbook item.' } });
}

function containsAnswer(text: string, answer: string): boolean {
  if (!answer) return false;
  const lower = text.toLowerCase();
  const expected = answer.toLowerCase();
  for (let index = lower.indexOf(expected); index >= 0; index = lower.indexOf(expected, index + 1)) {
    const before = lower[index - 1] ?? '';
    const after = lower[index + expected.length] ?? '';
    if (!/[a-z0-9]/i.test(before) && !/[a-z0-9]/i.test(after)) return true;
  }
  return false;
}

/**
 * Fictional names and places from the workbook's stories: capitalised words that follow another word,
 * so sentence openings such as "Find" are not counted. A lesson plan must not repeat them.
 */
function storyNames(workbook: Workbook): Set<string> {
  const common = new Set(['Section', 'Item', 'Question', 'English', 'British', 'Situation', 'Integration', 'Uganda', 'Ugandan']);
  const text = JSON.stringify({ activities: workbook.activities, example: workbook.guide?.example });
  return new Set([...text.matchAll(/(?<=[A-Za-z0-9,;:)]\s+)([A-Z][a-z]+)\b/g)]
    .map((match) => match[1] ?? '').filter((word) => word && !common.has(word)));
}

/** Model and edited text are checked without rewriting it. Structural issues are also reported. */
export function checkLessonPlan(plan: unknown, workbook: Workbook): LessonIssue[] {
  const parsed = LessonPlanSchema.safeParse(plan);
  if (!parsed.success) return parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), reason: issue.message }));
  const refs = lessonReferences(workbook);
  const names = storyNames(workbook);
  const answers = [...workbook.activities.flatMap((a) => a.questions), ...(workbook.guide ? [workbook.guide.example] : [])]
    .flatMap((q) => 'expectedAnswer' in q ? [String(q.expectedAnswer)] : []);
  const fields = [...parsed.data.stages.map((s, i) => [`stages.${i}`, s.text]), ...parsed.data.materials.map((s, i) => [`materials.${i}`, s]),
    ['differentiation.support', parsed.data.differentiation.support], ['differentiation.earlyFinishers', parsed.data.differentiation.earlyFinishers]];
  return fields.flatMap(([field = '', text = '']) => {
    const issues: LessonIssue[] = [];
    const add = (reason: string) => issues.push({ field, reason });
    // Accept singular, plural and linked question lists; expand before matching the reference catalogue.
    const references = [...text.matchAll(/Section\s+([A-Z])\s*[:,]?\s*(questions?|Item)\s+(\d+(?:\s*(?:,|and|&)\s*\d+)*)/gi)];
    const mentioned = references.flatMap((m) => (m[3]?.match(/\d+/g) ?? []).map((n) => `Section ${m[1]?.toUpperCase()}${m[2]?.toLowerCase() === 'item' ? ': Item' : ', question'} ${n}`));
    if ((/\bSection\b/i.test(references.reduce((rest, match) => rest.replace(match[0], ''), text))) || mentioned.some((label) => !refs.some((ref) => ref.label === label))) add('An item reference does not exist in this workbook.');
    const referenced = refs.filter((ref) => mentioned.includes(ref.label));
    const numberSource = (/\bworked example\b/i.test(text) && workbook.guide ? JSON.stringify({ ...workbook.guide.example, expectedAnswer: undefined }) : '') + referenced.map((ref) => JSON.stringify({ situation: ref.activity.situation, questions: ref.questions.map((q) => ({ ...q, expectedAnswer: undefined })) })).join(' ');
    const allowed = new Set([...numbersInText(numberSource), ...mentioned.flatMap(numbersInText), 5, 10, 40]);
    if (numbersInText(text).some((n) => !allowed.has(n))) add('A number is not in the referenced item or assigned times.');
    const withoutRefs = references.reduce((s, m) => s.replace(m[0], ''), text);
    if (answers.some((answer) => containsAnswer(withoutRefs, answer))) add('Text contains a workbook expected answer.');
    if (/https?:|www\.|\b\w+\.com\b/i.test(text)) add('URLs are not allowed.');
    if (/\b(?:color|colors|analyze|organize|center)\b/i.test(text)) add('Use British English.');
    // Privacy: no titles or learner-data words, and none of the fictional names or places from this workbook's stories.
    if (/\b(?:Mr|Mrs|Ms|Dr|Professor)\.?\s|\b(?:named|called|name is|learner name|student name)\b/i.test(text)
      || /\b(?:email|phone|address|date of birth)\b/i.test(text)) add('Do not include names or personal data.');
    if ((withoutRefs.match(/\b[A-Z][a-z]+\b/g) ?? []).some((word) => names.has(word))) add('Avoid names from the stories; refer to the workbook item instead.');
    // Two capitalised words in a row that do not open a sentence ("Ask Barack Obama"), except fixed terms such as "British English".
    else if (/(?<!(?:^|[.!?:])\s*)\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/.test(withoutRefs.replace(/British English|Situation of Integration/g, ''))) add('Do not include names or personal data.');
    return issues;
  });
}
