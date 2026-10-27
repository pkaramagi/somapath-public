import { z } from 'zod';
import {
  commonProblems, englishPractice, punctuationProblem, transformProblem, WORKBOOK_LIMITS, writingProblem,
  type Activity, type EnglishDefinition, type Question, type WorkbookDraft,
} from '@somapath/shared';
import { englishCriteria, englishGuide, englishPrompt, writingActivity } from '../../content/english/builder.ts';
import type { FormatQuestion, PunctuationEntry, TransformEntry } from '../../content/english/bank-types.ts';
import type { KeptPassage, WorkbookGenerationInput } from './model-client.ts';

/**
 * Muse writes English short items and writing tasks; the studio checks them. A punctuation item must
 * keep every word and change only punctuation; a transformation must use the required structure and
 * keep the source's ideas; a writing task must be complete, safe and of a realistic length. Keys are
 * labelled proposals. Guided items stay prepared. A failed item keeps the prepared one, labelled.
 */

const Text = (max: number) => z.string().trim().min(1).max(max);

function shortSchema(definition: EnglishDefinition) {
  if (definition.kind === 'punctuation') return z.strictObject({ id: Text(40), source: Text(300), answers: z.array(Text(320)).min(1).max(3), note: Text(300) });
  if (definition.kind === 'transform') return z.strictObject({ id: Text(40), sources: z.array(Text(300)).min(1).max(2), instruction: Text(200),
    structure: z.enum(definition.focus as [string, ...string[]]), answers: z.array(Text(400)).min(1).max(4), note: Text(300) });
  return z.strictObject({ id: Text(40), prompt: Text(400), guide: Text(600) });
}
const WritingSchema = z.strictObject({ id: Text(40), title: Text(80), situation: Text(WORKBOOK_LIMITS.maxSituationLength), task: Text(300),
  requiredContent: z.array(Text(160)).min(2).max(6), words: z.tuple([z.int().min(50).max(500), z.int().min(60).max(600)]) });

function targets(draft: WorkbookDraft) {
  return {
    short: draft.activities.find((activity) => activity.section === 'short')?.questions ?? [],
    writing: draft.activities.filter((activity) => activity.section === 'extended'),
  };
}

export function isEnglishInput(input: WorkbookGenerationInput): boolean { return englishPractice(input.objectiveId) !== null; }

export function buildEnglishSchema(input: WorkbookGenerationInput) {
  const definition = englishPractice(input.objectiveId);
  if (!definition) throw new Error('Not an English outcome.');
  const { short, writing } = targets(input.preparedDraft);
  return z.strictObject({ short: z.array(shortSchema(definition)).length(short.length), writing: z.array(WritingSchema).length(writing.length) });
}

const KIND_RULES: Record<EnglishDefinition['kind'], string> = {
  punctuation: 'short items: an original sentence written all in lower case with NO punctuation marks (no . , ? ! ; : quotation marks or brackets) in `source`, and in `answers` every correctly punctuated and capitalised version a teacher should accept, using exactly the same words in the same order. `note` explains the marks for the teacher.',
  transform: 'short items: one or two original source sentences, an instruction that names the structure, `structure` = one of the allowed structures (it must appear in every answer), and in `answers` every correct version a teacher should accept, keeping the ideas of the source. `note` explains the change for the teacher.',
  functional: 'short items: questions on the format, layout, register or language of the text type (for example the parts of a formal letter, a suitable salutation or closing), with a `guide` that gives the expected answer and what to accept.',
  creative: 'short items: questions on planning, structure, vocabulary or language for the composition, with a `guide` that gives the expected answer and what to accept.',
};

export function buildEnglishMessages(input: WorkbookGenerationInput) {
  const definition = englishPractice(input.objectiveId);
  if (!definition) throw new Error('Not an English outcome.');
  const { short, writing } = targets(input.preparedDraft);
  const rules = [
    'You are an experienced Ugandan secondary-school English teacher writing ORIGINAL practice for the class and outcome given. Return only the requested JSON.',
    'Use correct British English as used in Uganda, in short, clear sentences that suit learners with limited English. Set items in ordinary Ugandan school and community life (markets, schools, farms, health centres, boda boda stages, sports days, SACCOs), with varied names and places.',
    KIND_RULES[definition.kind],
    `writing: ${writing.length} task(s) for the outcome: a Ugandan situation (who, why, for whom), the task, two to six points to include, and a word range of [min, max] words suitable for the class. Do not write the answer.`,
    'Nothing unsafe or unsuitable for a school: no violence, crime, alcohol, romance or real people, brands or organisations. Use gender-neutral job titles (head teacher, chairperson). Never copy text from books, papers or the internet.',
    'Keep the item IDs exactly as given, in the same order.',
    'teacherContext, when given, describes where the learners live; set items in that world where it fits.',
  ];
  return [
    { role: 'system', content: rules.join('\n') },
    { role: 'user', content: JSON.stringify({ outcome: input.objectiveText, class: input.gradeOrAgeBand, topic: input.topic, difficulty: input.difficulty,
      allowedStructures: definition.focus, ...(input.localContext ? { teacherContext: input.localContext } : {}),
      shortItemIds: short.map((question) => question.id), writingIds: writing.map((activity) => activity.id),
      examples: { short: short.slice(0, 2).map((question) => question.prompt), writing: writing.slice(0, 1).map((activity) => activity.situation) } }) },
  ];
}

type Short = PunctuationEntry | TransformEntry | FormatQuestion;
function shortProblem(definition: EnglishDefinition, item: Short): string | null {
  if ('source' in item) return punctuationProblem(item.source, item.answers) ?? commonProblems(item.source, ...item.answers);
  if ('structure' in item) return transformProblem(item.sources, item.structure, item.answers) ?? commonProblems(...item.sources, ...item.answers)
    ?? (item.answers.some((answer) => item.instruction.includes(answer)) ? 'the instruction gives the answer away' : null);
  return commonProblems(item.prompt, item.guide) ?? (definition.kind === 'punctuation' ? 'wrong item type' : null);
}

/**
 * Applies Muse's English items to the prepared draft. Items that fail keep the prepared ones and are
 * reported; a reply that breaks the contract (shape, counts or IDs) is rejected whole.
 */
export function acceptEnglishItems(input: WorkbookGenerationInput, raw: unknown): { draft: WorkbookDraft; kept: KeptPassage[]; authored: string[] } {
  const definition = englishPractice(input.objectiveId);
  if (!definition) throw new Error('Not an English outcome.');
  const parsed = buildEnglishSchema(input).parse(raw);
  const { short, writing } = targets(input.preparedDraft);
  const kept: KeptPassage[] = [];
  const replaced = new Map<string, Question>();
  short.forEach((prepared, index) => {
    const entry = parsed.short[index];
    const item = entry as Short | undefined;
    if (!entry || entry.id !== prepared.id || !item) throw new Error(`English item IDs did not match the plan at ${prepared.id}.`);
    const problem = shortProblem(definition, item);
    if (problem) { kept.push({ id: prepared.id, kind: 'english-item', rule: problem }); return; }
    // A guide Muse wrote for an open question is its own suggestion: nothing independent checks it.
    const guide = 'guide' in item ? `Suggested answer written by Muse (not checked; confirm before marking): ${englishGuide(item)}` : englishGuide(item);
    replaced.set(prepared.id, { id: prepared.id, kind: 'open', prompt: englishPrompt(item).slice(0, WORKBOOK_LIMITS.maxPromptLength), assessmentGuide: guide.slice(0, WORKBOOK_LIMITS.maxGuidanceLength), criteria: englishCriteria(definition.kind, item) });
  });
  const tasks = new Map<string, Activity>();
  writing.forEach((prepared, index) => {
    const task = parsed.writing[index];
    if (!task || task.id !== prepared.id) throw new Error(`Writing task IDs did not match the plan at ${prepared.id}.`);
    const problem = writingProblem(definition.className, task);
    if (problem) { kept.push({ id: prepared.id, kind: 'writing-task', rule: problem }); return; }
    tasks.set(prepared.id, writingActivity(definition.kind, task, prepared.id));
  });
  const authored = [...(replaced.size ? ['short'] : []), ...tasks.keys()];
  const draft = { ...input.preparedDraft, activities: input.preparedDraft.activities.map((activity) => tasks.get(activity.id)
    ?? (activity.section === 'short' ? { ...activity, questions: activity.questions.map((question) => replaced.get(question.id) ?? question) } : activity)) };
  return { draft, kept, authored };
}
