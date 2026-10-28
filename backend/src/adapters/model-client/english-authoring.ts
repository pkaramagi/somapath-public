import { z } from 'zod';
import {
  SpeakingItemSchema, speakingProblem, type SpeakingItem, commonProblems, englishPractice, listeningProblem, MINI_PASSAGE_WORDS, SCRIPT_WORDS, miniPassageProblem, PASSAGE_WORDS, punctuationProblem, readingProblem, summaryProblem,
  transformProblem, WORKBOOK_LIMITS, writingProblem,
  type Activity, type EnglishDefinition, type Question, type WorkbookDraft,
} from '@somapath/shared';
import { speakingActivity, englishCriteria, englishGuide, englishPrompt, listeningActivity, listeningQuestion, readingActivity, summaryActivity, writingActivity, type ShortItem } from '../../content/english/builder.ts';
import type { ListeningScript, MiniPassage, ReadingPassage, SummaryTask, WritingTask } from '../../content/english/bank-types.ts';
import type { KeptPassage, WorkbookGenerationInput } from './model-client.ts';

/**
 * Muse writes English short items and extended items (writing tasks, reading passages with questions,
 * or situational summaries); the studio checks them. A punctuation item must keep every word and change
 * only punctuation; a transformation must use the required structure and keep the source's ideas; every
 * reading answer and summary point must be supported by words quoted exactly from its passage; lengths
 * must suit the class. Keys are labelled proposals. Guided items stay prepared. A failed item keeps the
 * prepared one, labelled.
 */

const Text = (max: number) => z.string().trim().min(1).max(max);
const QuestionData = z.strictObject({ question: Text(300), type: z.enum(['literal', 'inference', 'vocabulary', 'opinion']), answer: Text(400), evidence: Text(400) });

function shortSchema(definition: EnglishDefinition) {
  if (definition.kind === 'speaking') return z.never();
  if (definition.kind === 'punctuation') return z.strictObject({ id: Text(40), source: Text(300), answers: z.array(Text(320)).min(1).max(3), note: Text(300) });
  if (definition.kind === 'transform') return z.strictObject({ id: Text(40), sources: z.array(Text(300)).min(1).max(2), instruction: Text(200),
    structure: z.enum(definition.focus as [string, ...string[]]), answers: z.array(Text(400)).min(1).max(4), note: Text(300) });
  if (definition.kind === 'comprehension' || definition.kind === 'summary' || definition.kind === 'listening') return z.strictObject({ id: Text(40), passage: Text(800), question: QuestionData });
  return z.strictObject({ id: Text(40), prompt: Text(400), guide: Text(600) });
}

function extendedSchema(definition: EnglishDefinition) {
  if (definition.kind === 'speaking') return SpeakingItemSchema.extend({ id: Text(40), title: Text(80) });
  if (definition.kind === 'comprehension') return z.strictObject({ id: Text(40), title: Text(80), passage: Text(4500), questions: z.array(QuestionData).min(4).max(6) });
  if (definition.kind === 'listening') return z.strictObject({ id: Text(40), title: Text(80), kind: z.enum(['announcement', 'dialogue', 'talk', 'instructions', 'news']), script: Text(3500), questions: z.array(QuestionData).min(4).max(6) });
  if (definition.kind === 'summary') return z.strictObject({ id: Text(40), title: Text(80), situation: Text(WORKBOOK_LIMITS.maxSituationLength), source: Text(4500), task: Text(300),
    words: z.int().min(60).max(160), points: z.array(z.strictObject({ point: Text(200), evidence: Text(400) })).min(5).max(8) });
  return z.strictObject({ id: Text(40), title: Text(80), situation: Text(WORKBOOK_LIMITS.maxSituationLength), task: Text(300),
    requiredContent: z.array(Text(160)).min(2).max(6), words: z.tuple([z.int().min(50).max(500), z.int().min(60).max(600)]) });
}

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
  return z.strictObject({ short: z.array(shortSchema(definition)).length(short.length), writing: z.array(extendedSchema(definition)).length(writing.length) });
}

const QUESTION_RULE = 'Each question has `type` (literal: the answer is stated in the passage; inference: the answer must be worked out from clues; vocabulary: the meaning of a word or phrase quoted from the passage in quotation marks; opinion: a view with a reason), a proposed `answer`, and `evidence`: words copied EXACTLY, letter for letter, from the passage that support the answer.';

const KIND_RULES: Record<EnglishDefinition['kind'], string> = {
  speaking: 'No short items. Write original speaking cards for fictional roles. No real people or personal questions about learners. Each role must differ; each situation has one or two full sentences; each of the three prompts is a full sentence. Two to five useful phrases per card, each two to eight words. Keep each card under 420 characters in total. Write exactly three listenFor criteria and rubric evidence. The rubric categories and scores are fixed by code, totalling ten. Speaking is assessed by the teacher listening, never by automatic marking.',
  punctuation: 'short items: an original sentence written all in lower case with NO punctuation marks (no . , ? ! ; : quotation marks or brackets) in `source`, and in `answers` every correctly punctuated and capitalised version a teacher should accept, using exactly the same words in the same order. `note` explains the marks for the teacher.',
  transform: 'short items: one or two original source sentences, an instruction that names the structure, `structure` = one of the allowed structures (it must appear in every answer), and in `answers` every correct version a teacher should accept, keeping the ideas of the source. `note` explains the change for the teacher.',
  functional: 'short items: questions on the format, layout, register or language of the text type (for example the parts of a formal letter, a suitable salutation or closing), with a `guide` that gives the expected answer and what to accept.',
  creative: 'short items: questions on planning, structure, vocabulary or language for the composition, with a `guide` that gives the expected answer and what to accept.',
  comprehension: `short items: an original short passage of ${MINI_PASSAGE_WORDS.min}–${MINI_PASSAGE_WORDS.max} words and one question on it. ${QUESTION_RULE}`,
  listening: `short items: an original short text of ${MINI_PASSAGE_WORDS.min}–${MINI_PASSAGE_WORDS.max} words (in \`passage\`) that the teacher will READ ALOUD, written to be heard (short sentences, clear signposts), and one question on it. ${QUESTION_RULE}`,
  summary: `short items: an original short passage of ${MINI_PASSAGE_WORDS.min}–${MINI_PASSAGE_WORDS.max} words and one question asking for its main idea or key point (type literal or inference). ${QUESTION_RULE}`,
};

function extendedRule(definition: EnglishDefinition, count: number): string {
  if (definition.kind === 'speaking') return `extended items (writing): ${count} speaking-card sets, each with four to six cards, three listenFor criteria and the proposed rubric. Do not write learner answers.`;
  const range = PASSAGE_WORDS[definition.className];
  if (definition.kind === 'comprehension') return `extended items (\`writing\`): ${count} original reading passage(s) of ${range.min}–${range.max} words with a title, each followed by four to six questions, including at least one literal and one inference question. ${QUESTION_RULE}`;
  if (definition.kind === 'listening') { const words = SCRIPT_WORDS[definition.className]; return `extended items (\`writing\`): ${count} original script(s) of ${words.min}–${words.max} words that the teacher will READ ALOUD twice (\`kind\`: announcement, dialogue with named speakers, talk, instructions or news), written to be heard, each with four to six questions including at least one literal and one inference question. ${QUESTION_RULE}`; }
  if (definition.kind === 'summary') return `extended items (\`writing\`): ${count} UNEB-style situational summary task(s): a situation saying who writes for whom and why; an original informational or opinion source text of ${range.min}–${range.max} words; the task; a word target \`words\` (about 80–120, well under half the source); and five to eight key \`points\`, each with \`evidence\` copied EXACTLY from the source.`;
  return `extended items (\`writing\`): ${count} writing task(s) for the outcome: a Ugandan situation (who, why, for whom), the task, two to six points to include, and a word range of [min, max] words suitable for the class. Do not write the answer.`;
}

export function buildEnglishMessages(input: WorkbookGenerationInput) {
  const definition = englishPractice(input.objectiveId);
  if (!definition) throw new Error('Not an English outcome.');
  const { short, writing } = targets(input.preparedDraft);
  const rules = [
    'You are an experienced Ugandan secondary-school English teacher writing ORIGINAL practice for the class and outcome given. Return only the requested JSON.',
    definition.kind === 'speaking' ? 'Use correct British English in short, clear sentences. Use fictional role labels rather than named people. Useful phrases may be fragments; situations and prompts must be full sentences. Keep printed text within the shared line budget. Do not request learner data.' : 'Use correct British English as used in Uganda (colour, centre, organise, practise as a verb), in short, clear sentences that suit learners with limited English. Set items in ordinary Ugandan school and community life (markets, schools, farms, health centres, boda boda stages, sports days, SACCOs), with varied names and places.',
    KIND_RULES[definition.kind],
    extendedRule(definition, writing.length),
    'Nothing unsafe or unsuitable for a school: no violence, crime, alcohol, romance or real people, brands or organisations. Use gender-neutral job titles (head teacher, chairperson). Never copy text from books, papers or the internet; invent any facts and figures and do not present them as real statistics.',
    'Every proposed answer must be a full sentence: a capital letter at the start, a full stop or question mark at the end, a subject and a verb, correct grammar and punctuation. Never a word, a phrase or an unfinished sentence (write "Every rider must have a helmet and water.", not "A helmet and water."). The studio refuses fragments.',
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

function shortProblem(item: ShortItem): string | null {
  if ('passage' in item) return miniPassageProblem(item);
  if ('source' in item) return punctuationProblem(item.source, item.answers) ?? commonProblems(item.source, ...item.answers);
  if ('structure' in item) return transformProblem(item.sources, item.structure, item.answers) ?? commonProblems(...item.sources, ...item.answers)
    ?? (item.answers.some((answer) => item.instruction.includes(answer)) ? 'the instruction gives the answer away' : null);
  return commonProblems(item.prompt, item.guide);
}

/** The checked activity for one extended item, or the rule it broke. */
function extendedActivity(definition: EnglishDefinition, raw: unknown, id: string): Activity | string {
  if (definition.kind === 'speaking') {
    const { id: _id, title, ...item } = raw as SpeakingItem & { id: string; title: string };
    return speakingProblem(item, title) ?? speakingActivity(item, id, title);
  }
  if (definition.kind === 'comprehension') {
    const reading = raw as ReadingPassage;
    return readingProblem(definition.className, reading) ?? readingActivity(reading, id);
  }
  if (definition.kind === 'listening') {
    const script = raw as ListeningScript;
    return listeningProblem(definition.className, script) ?? listeningActivity(script, id);
  }
  if (definition.kind === 'summary') {
    const task = raw as SummaryTask;
    return summaryProblem(definition.className, task) ?? summaryActivity(task, id);
  }
  const task = raw as WritingTask;
  return writingProblem(definition.className, task) ?? writingActivity(definition.kind, task, id);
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
    if (!entry || entry.id !== prepared.id) throw new Error(`English item IDs did not match the plan at ${prepared.id}.`);
    const item = entry as unknown as ShortItem;
    const problem = shortProblem(item);
    if (problem) { kept.push({ id: prepared.id, kind: 'english-item', rule: problem }); return; }
    // A guide Muse wrote for an open question is its own suggestion: nothing independent checks it.
    const guide = 'guide' in item ? `Suggested answer written by Muse (not checked; confirm before marking): ${englishGuide(item)}` : englishGuide(item);
    if (definition.kind === 'listening' && 'passage' in item) { replaced.set(prepared.id, listeningQuestion(item as MiniPassage, prepared.id, false)); return; }
    replaced.set(prepared.id, { id: prepared.id, kind: 'open', prompt: englishPrompt(item).slice(0, WORKBOOK_LIMITS.maxPromptLength), assessmentGuide: guide.slice(0, WORKBOOK_LIMITS.maxGuidanceLength), criteria: englishCriteria(definition.kind, item) });
  });
  const tasks = new Map<string, Activity>();
  writing.forEach((prepared, index) => {
    const entry = parsed.writing[index];
    if (!entry || entry.id !== prepared.id) throw new Error(`Extended item IDs did not match the plan at ${prepared.id}.`);
    const result = extendedActivity(definition, entry, prepared.id);
    if (typeof result === 'string') kept.push({ id: prepared.id, kind: 'english-extended', rule: result });
    else tasks.set(prepared.id, result);
  });
  const authored = [...(replaced.size ? ['short'] : []), ...tasks.keys()];
  const draft = { ...input.preparedDraft, activities: input.preparedDraft.activities.map((activity) => tasks.get(activity.id)
    ?? (activity.section === 'short' ? { ...activity, questions: activity.questions.map((question) => replaced.get(question.id) ?? question) } : activity)) };
  return { draft, kept, authored };
}
