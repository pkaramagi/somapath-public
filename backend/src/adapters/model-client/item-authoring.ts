import { z } from 'zod';
import {
  calculateMathTask, displayQuestionAnswer, hasMethodHint, isDecisionPart, isTrivialQuestion, keyNumbers, MathTaskSchema, missingFacts,
  numbersInText, practiceDefinition, questionTable, tableText, taskFitsOutcome, WORKBOOK_LIMITS,
  type Activity, type MathTask, type Question, type WorkbookDraft,
} from '@somapath/shared';
import type { WorkbookGenerationInput } from './model-client.ts';

/**
 * Muse writes extended items; the studio checks them. Muse proposes the story, the numbers and the
 * linked parts, but every checkable part must be data in the outcome's own skill schema, so the
 * answers and worked solutions are calculated here, never written by the model. The closing decision
 * names the part it depends on and a threshold; the studio works out the right decision and writes
 * its assessment guide. An item that fails any check is reported and the prepared item stays.
 */

type TaskSchema = (typeof MathTaskSchema.options)[number];

/** The skill schema Muse must use for this outcome, or null when the outcome is not a calculated skill. */
export function authoringSchemaFor(objectiveId: string): TaskSchema | null {
  const definition = practiceDefinition(objectiveId);
  if (definition?.kind !== 'math-task' || !definition.skill || definition.skill === 'business-case') return null;
  return MathTaskSchema.options.find((option) => option.shape.skill.value === definition.skill) ?? null;
}

/** Extended items Muse may write in this plan. */
export function authoredActivities(input: WorkbookGenerationInput): Activity[] {
  return authoringSchemaFor(input.objectiveId) ? input.preparedDraft.activities.filter((activity) => activity.section === 'extended') : [];
}

function itemSchema(task: TaskSchema) {
  return z.strictObject({
    id: z.string().min(1).max(40),
    title: z.string().trim().min(5).max(80),
    situation: z.string().trim().min(80).max(WORKBOOK_LIMITS.maxSituationLength),
    parts: z.array(z.strictObject({ prompt: z.string().trim().min(10).max(300), task })).min(1).max(3),
    decision: z.strictObject({
      prompt: z.string().trim().min(20).max(300),
      /** 1-based part whose answer the decision compares with the threshold. */
      part: z.int().min(1).max(3),
      comparison: z.enum(['at-least', 'at-most']),
      threshold: z.number(),
      unit: z.string().trim().max(30),
      ifMet: z.string().trim().min(5).max(200),
      ifNotMet: z.string().trim().min(5).max(200),
    }),
  });
}

export function buildAuthoringSchema(input: WorkbookGenerationInput) {
  const task = authoringSchemaFor(input.objectiveId);
  if (!task) throw new Error('This outcome has no calculated skill for Muse to write.');
  return z.strictObject({ items: z.array(itemSchema(task)).length(authoredActivities(input).length) });
}

const RULES = [
  'You are a Ugandan mathematics teacher writing assessment items for the new lower-secondary curriculum (NCDC/UNEB style), for the class and outcome given. Return only the requested JSON.',
  'Each item is one realistic Ugandan situation with named fictional people, followed by linked parts. The situation gives every number the parts need and ends with a sentence saying what the person does not know or must decide. It may serve two related needs in one setting, as UNEB items do.',
  'parts: one to three calculation parts. Each part has a question (one clear command such as Find, Calculate, Work out, Determine, ending with a full stop, not a question mark; no hints about the method) and `task`, the exact data for that calculation in the given schema. Every number in `task` must be stated in the situation or the part. Do not solve anything and never write answers.',
  'decision: the last part asks the learner to advise or decide ("Advise … whether …. Support your advice with calculations." or "Should … ? Justify your answer."). It compares the answer to one calculation part (`part`, counting from 1) with a threshold stated in the situation (a budget, target, limit or capacity) using `comparison`. Choose numbers so the answer is clearly on one side of the threshold, at least 10% away. `ifMet` and `ifNotMet` say what the person should do in each case.',
  'Write simple, clear British English, as used in Ugandan schools (colour, metre, centre, organise), for learners with limited English: short complete sentences, one idea at a time. Write money as "Shs 12,000". Use realistic Ugandan prices, quantities and settings (markets, farms, schools, health centres, SACCOs, boda boda stages, fishing landing sites), whole numbers of people and objects, and gender-neutral job titles.',
  'Real towns are settings only: never give a distance, bearing or direction between real places. Never present invented figures as real national facts. Never mention real organisations, armed groups or violence. No personal learner information.',
  'Write a new item: do not reuse the example\'s story, names or numbers; the example only shows valid task data. Vary names, places and settings across items.',
  'teacherContext, when given, describes where the learners live; set the situation in that world where it fits.',
  'Tax bands and grouped frequency data are printed by the studio as a table under the situation, built from your task data. Refer to "the table" and do not list those bands or frequencies in the sentences.',
  'Write every other number in `task` as digits, exactly as in `task`, in the situation or the part: write "2 tickets", not "two tickets" or "twice as many"; write "Shs 1,200,000", not "1.2 million". The studio checks each number is there.',
  'Choose data that make a valid problem with exactly one answer, like the example\'s data: for example a triangle whose sides and angles can exist, and the sine rule for an angle only when that angle is acute and the side opposite it is the shorter of the two given sides.',
];

/** Extra guidance for skills whose data Muse most often gets wrong (from live runs, docs/meta-api.md). */
const SKILL_HINTS: Partial<Record<string, string>> = {
  'simultaneous': 'Each equation\'s coefficients and totals must be numbers stated in the situation (for example "a learner ticket costs Shs 2,000 and an adult ticket costs Shs 5,000; 40 tickets were sold for Shs 140,000"). The solution must be whole numbers.',
  'income-tax': 'State the gross income and the tax-free allowance in the situation as digits; the bands and rates go only in `task` (the table shows them).',
  'triangle-rule': 'Give the two sides and the angle (or three sides) the rule needs, in the situation, with units (km, m). Use realistic sizes and check the triangle can exist.',
};

export function buildAuthoringMessages(input: WorkbookGenerationInput) {
  const examples = authoredActivities(input).map((activity) => ({
    id: activity.id,
    exampleOnly: { situation: activity.situation, parts: activity.questions.flatMap((question) => question.kind === 'math-task' ? [{ prompt: question.prompt, task: question.task }] : []) },
  }));
  const adjustment = input.adjust === 'easier'
    ? 'Write an easier version: smaller, friendlier numbers and at most two parts including the decision.'
    : input.adjust === 'harder' ? 'Write a harder version: larger numbers or one more linked part, within the schema limits.' : null;
  const hint = SKILL_HINTS[authoringSchemaFor(input.objectiveId)?.shape.skill.value ?? ''];
  return [
    { role: 'system', content: [...RULES, ...(hint ? [hint] : []), ...(adjustment ? [adjustment] : [])].join('\n') },
    { role: 'user', content: JSON.stringify({ outcome: input.objectiveText, class: input.gradeOrAgeBand, topic: input.topic, difficulty: input.difficulty,
      ...(input.curriculumContext ? { curriculumContext: input.curriculumContext } : {}),
      ...(input.localContext ? { teacherContext: input.localContext } : {}),
      itemsToWrite: examples }) },
  ];
}

/** Job titles that fix a gender; story names are not linked to a gender, so these are refused. */
const GENDERED_ROLE = /\b(matron|headmistress|headmaster|chairman|chairwoman|policeman|policewoman|businessman|businesswoman|salesman|saleswoman|waitress|landlady|landlord|fisherman)\b/i;
const COMMAND_AS_QUESTION = /^(?:find|calculate|work out|determine|show|state|advise|explain|write|express|estimate|give)\b.*\?$/i;
const DIRECTION = /\b(bearing|due (?:north|south|east|west)|(?:north|south|east|west)(?:-?(?:east|west))? of)\b/i;

export interface AuthoredResult { activities: Map<string, Activity>; rejected: { id: string; rule: string }[] }

type Item = z.infer<ReturnType<typeof itemSchema>>;

/** The first rule an authored item breaks, or the checked activity built from it. */
function acceptItem(item: Item, prepared: Activity, input: WorkbookGenerationInput): Activity | string {
  const text = [item.situation, ...item.parts.map((part) => part.prompt), item.decision.prompt].join(' ');
  if (GENDERED_ROLE.test(text)) return 'used a gendered job title';
  if ([item.situation, ...item.parts.map((part) => part.prompt)].some(hasMethodHint)) return 'told the learner the method';
  if (!isDecisionPart({ prompt: item.decision.prompt })) return 'the last part is not a decision';
  // "Calculate how much ...?" is a command written as a question; exam papers end a command with a full stop.
  if ([...item.parts.map((part) => part.prompt), item.decision.prompt].some((prompt) => COMMAND_AS_QUESTION.test(prompt.trim()))) return 'a command ends with a question mark';
  const places = (input.placeNames ?? []).filter((place) => new RegExp(`\\b${place}\\b`).test(text));
  if (places.length >= 2 && DIRECTION.test(text)) return 'gave directions between real places';

  const questions: Question[] = [];
  for (const [index, part] of item.parts.entries()) {
    const task = part.task as MathTask;
    if (!taskFitsOutcome(input.objectiveId, task)) return 'a part does not practise this outcome';
    const result = calculateMathTask(task);
    // The calculator's reason names no learner or model text, so it is safe to log.
    if (!result.ok) return `a part has data the studio cannot calculate (${result.error})`;
    const question: Question = { id: `${prepared.id}-${String.fromCharCode(97 + index)}`, kind: 'math-task', prompt: part.prompt, task, expectedAnswer: result.answer };
    if (isTrivialQuestion(question)) return 'a part only restates its data';
    const data = questionTable(question);
    if (missingFacts(`${item.situation} ${part.prompt} ${data ? tableText(data) : ''}`, keyNumbers(question)).length) return 'a part uses a number the situation does not give';
    questions.push(question);
  }
  if (new Set(item.parts.map((part) => JSON.stringify(part.task))).size !== item.parts.length) return 'two parts ask the same calculation';
  // A story that states a part's answer gives it away, and a later part may then be built on that number with
  // the wrong meaning (live 2026-10-28: a monthly amount restated as "in 4 months ... in total"). Numbers under
  // 100 are skipped because small values often coincide; the decision threshold is judged by its own rule.
  const stated = questions.flatMap((question) => question.kind === 'math-task' ? numbersInText(question.expectedAnswer) : [])
    .filter((answer) => Math.abs(answer) >= 100 && answer !== item.decision.threshold && !missingFacts(item.situation, [answer]).length);
  if (stated.length) return 'the situation states the answer to a part';

  const decision = item.decision;
  const basis = questions[decision.part - 1];
  if (!basis || basis.kind !== 'math-task') return 'the decision names a part that does not exist';
  const values = numbersInText(basis.expectedAnswer);
  const value = values[0];
  if (values.length !== 1 || value === undefined) return 'the decision depends on an answer that is not a single number';
  if (missingFacts(item.situation, [decision.threshold]).length) return 'the threshold is not in the situation';
  const margin = Math.abs(value - decision.threshold);
  if (margin < Math.max(Math.abs(decision.threshold) * 0.1, 1)) return 'the decision is too close to call';
  const met = decision.comparison === 'at-least' ? value >= decision.threshold : value <= decision.threshold;
  const letter = String.fromCharCode(97 + decision.part - 1);
  const limit = /^(?:shs|shillings?|ugx)$/i.test(decision.unit) ? `Shs ${decision.threshold.toLocaleString('en-UG')}`
    : `${decision.threshold.toLocaleString('en-UG')}${decision.unit ? ` ${decision.unit}` : ''}`;
  const advice = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`.replace(/[.\s]*$/, '.');
  const guide = [
    `Part (${letter}) gives ${displayQuestionAnswer(basis)}. The limit in the situation is ${limit}.`,
    `${value.toLocaleString('en-UG')} is ${met ? '' : 'not '}${decision.comparison === 'at-least' ? 'at least' : 'at most'} ${decision.threshold.toLocaleString('en-UG')}. Advice: ${advice(met ? decision.ifMet : decision.ifNotMet)}`,
    `Award scores for using the answer to part (${letter}), a correct comparison with ${decision.threshold.toLocaleString('en-UG')} and a conclusion that follows from it.`,
  ].join('\n');
  questions.push({ id: `${prepared.id}-${String.fromCharCode(97 + questions.length)}`, kind: 'open', prompt: decision.prompt, assessmentGuide: guide });

  const facts = [...new Set([...questions.flatMap((question) => question.kind === 'math-task' ? keyNumbers(question) : []), decision.threshold])]
    .filter((fact) => !missingFacts(item.situation, [fact]).length);
  return { id: prepared.id, section: 'extended', title: item.title, instructions: prepared.instructions, situation: item.situation, facts, questions };
}

/** Checks every authored item. A reply that breaks the contract itself (shape or IDs) is rejected whole. */
export function acceptAuthoredItems(input: WorkbookGenerationInput, raw: unknown): AuthoredResult {
  const targets = authoredActivities(input);
  const parsed = buildAuthoringSchema(input).parse(raw);
  const activities = new Map<string, Activity>();
  const rejected: AuthoredResult['rejected'] = [];
  targets.forEach((prepared, index) => {
    const item = parsed.items[index];
    if (!item || item.id !== prepared.id) throw new Error(`Authored item IDs did not match the plan at ${prepared.id}.`);
    const accepted = acceptItem(item, prepared, input);
    if (typeof accepted === 'string') rejected.push({ id: prepared.id, rule: accepted });
    else activities.set(prepared.id, accepted);
  });
  return { activities, rejected };
}

/** The draft without the items Muse writes, for the passage rewording request. */
export function withoutAuthored(draft: WorkbookDraft, ids: ReadonlySet<string>): WorkbookDraft {
  return { ...draft, activities: draft.activities.filter((activity) => !ids.has(activity.id)) };
}
