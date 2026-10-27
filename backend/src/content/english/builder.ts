import { englishPractice, RUBRIC_MARKS, WorkbookDraftSchema, type Activity, type EnglishDefinition, type Question, type WorkbookDraft } from '@somapath/shared';
import type { PracticeContext } from '../types.ts';
import { createRng, hashText, type Rng } from '../random.ts';
import type { EnglishBank, FormatQuestion, PunctuationEntry, TransformEntry, WritingTask } from './bank-types.ts';
import { ENGLISH_BANK } from './bank.ts';

/**
 * English drafts from prepared, checked content. Short items are open questions whose guide lists the
 * proposed accepted answers; writing tasks carry a rubric built here from a fixed template, never by a model.
 */

export const ENGLISH_INSTRUCTIONS = {
  guided: 'Read each example and the hint. Then do the task. Check your answer against the hint.',
  short: 'Answer all the questions in this section.',
  extended: 'Read the situation carefully. Plan your writing, then write your answer. Check your spelling and punctuation.',
  integration: 'Read the scenario, the support and the resources. Then carry out the task. Your teacher will assess your work using the criteria for this task.',
} as const;

const KEY_NOTE = 'These answers are proposals. Accept any other correct answer, and confirm the key before marking.';

/** The item text a learner sees: the instruction, then the sentence(s) to work on. */
export function englishPrompt(item: PunctuationEntry | TransformEntry | FormatQuestion): string {
  if ('prompt' in item) return item.prompt;
  if ('source' in item) return `Rewrite the sentence with correct punctuation and capital letters: ${item.source}`;
  return `${item.instruction} ${item.sources.join(' ')}`;
}

export function englishGuide(item: PunctuationEntry | TransformEntry | FormatQuestion): string {
  if ('guide' in item) return `${item.guide}\n${KEY_NOTE}`;
  return [`Accepted answers:`, ...item.answers.map((answer) => `• ${answer}`), item.note, KEY_NOTE].join('\n');
}

export function englishCriteria(kind: EnglishDefinition['kind'], item: PunctuationEntry | TransformEntry | FormatQuestion) {
  // One score for a tightly controlled response, as in the NCDC S1–S2 sample items.
  if (kind === 'punctuation') return [{ marks: 1, evidence: 'Every capital letter and punctuation mark is correct, as in the accepted answers.' }];
  if ('structure' in item) return [{ marks: 1, evidence: `Uses “${item.structure}” correctly and keeps the meaning of the source, with correct grammar.` }];
  return [{ marks: 2, evidence: 'Gives the answer described in the guide. Accept other correct answers.' }];
}

/**
 * The writing rubric: a proposal for teacher review, not an official marking scheme. It uses the
 * categories of the UNEB 2024 English sample scoring guide: format 3, content 3, then one score each
 * for spelling, tense, punctuation, sentence construction and vocabulary or register.
 */
export function writingCriteria(kind: EnglishDefinition['kind']) {
  return [
    { marks: 3, evidence: kind === 'functional' ? 'Format: the layout and parts the text type needs (for a letter: addresses, date, salutation, subject, closing).' : 'Form: a title and a clear beginning, middle and end, in paragraphs.' },
    { marks: 3, evidence: 'Content: answers the task, includes the points listed and develops them with relevant detail.' },
    { marks: 1, evidence: 'Spelling is mostly correct.' },
    { marks: 1, evidence: 'Tenses are correct and consistent.' },
    { marks: 1, evidence: 'Punctuation is mostly correct.' },
    { marks: 1, evidence: 'Sentences are complete and well built.' },
    { marks: 1, evidence: 'Vocabulary and register suit the audience and purpose.' },
  ];
}

export function writingPrompt(task: WritingTask): string {
  return `${task.task} Include: ${task.requiredContent.map((point, index) => `(${String.fromCharCode(97 + index)}) ${point}`).join('; ')}. Write ${task.words[0]}–${task.words[1]} words. You may invent names and details.`;
}

function writingGuide(kind: EnglishDefinition['kind'], task: WritingTask): string {
  return [`Points to look for: ${task.requiredContent.join('; ')}.`, `Length: about ${task.words[0]}–${task.words[1]} words.`,
    ...writingCriteria(kind).map((criterion) => `${criterion.marks}: ${criterion.evidence}`),
    'The categories follow the UNEB 2024 English sample scoring guide; this allocation is a SomaPath proposal, not an official marking scheme. The word range is a SomaPath suggestion. Credit any relevant, well-written response, including one with invented details.'].join('\n');
}

/** Distinct items without replacement, in a reproducible order. */
function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) { const j = rng.int(0, i); [copy[i], copy[j]] = [copy[j] as T, copy[i] as T]; }
  return copy;
}

function itemQuestion(bank: EnglishBank, item: PunctuationEntry | TransformEntry | FormatQuestion, id: string, guided: boolean): Question {
  const hint = guided && !('prompt' in item) ? ` Hint: ${item.note}` : '';
  return { id, kind: 'open', prompt: `${englishPrompt(item)}${hint}`.slice(0, 600), assessmentGuide: englishGuide(item), ...(guided ? {} : { criteria: englishCriteria(bank.kind, item) }) };
}

export function writingActivity(kind: EnglishDefinition['kind'], task: WritingTask, id: string): Activity {
  return { id, section: 'extended', title: task.title, instructions: ENGLISH_INSTRUCTIONS.extended, situation: task.situation,
    questions: [{ id: `${id}-a`, kind: 'open', prompt: writingPrompt(task), assessmentGuide: writingGuide(kind, task), criteria: writingCriteria(kind) }] };
}

export function buildEnglishDraft(context: PracticeContext): WorkbookDraft {
  const definition = englishPractice(context.objectiveId);
  const bank = ENGLISH_BANK[context.objectiveId];
  if (!definition || !bank) throw new Error('No prepared English practice for the selected outcome.');
  const rng = createRng(hashText(`${context.objectiveId}:${context.difficulty}`) ^ Math.imul(context.variation ?? 0, 2654435761));
  const items = shuffled<PunctuationEntry | TransformEntry | FormatQuestion>(bank.items, rng);
  const writing = shuffled(bank.writing, rng);
  const { sections } = context;
  const [example, ...rest] = items;
  if (!example) throw new Error('The English bank is empty.');
  const take = (count: number) => rest.splice(0, Math.min(count, rest.length));
  const activities: Activity[] = [];
  if (sections.guided) activities.push({ id: 'guided', section: 'guided', title: `${definition.label}: guided practice`, instructions: ENGLISH_INSTRUCTIONS.guided,
    questions: take(sections.guided).map((item, index) => itemQuestion(bank, item, `guided-q${index + 1}`, true)) });
  if (sections.short) activities.push({ id: 'short', section: 'short', title: 'Short-response items', instructions: ENGLISH_INSTRUCTIONS.short,
    questions: take(sections.short).map((item, index) => itemQuestion(bank, item, `short-q${index + 1}`, false)) });
  for (let index = 0; index < sections.extended; index++) {
    const task = writing[index % writing.length];
    if (task) activities.push(writingActivity(bank.kind, task, `extended-${index + 1}`));
  }
  if (sections.integration) {
    const task = writing[sections.extended % writing.length] ?? writing[0];
    if (task) activities.push({ id: 'integration', section: 'integration', title: task.title, instructions: ENGLISH_INSTRUCTIONS.integration, situation: task.situation,
      integration: { support: `Points to include: ${task.requiredContent.join('; ')}. Length: ${task.words[0]}–${task.words[1]} words.`, resources: 'Your notes from this topic, and a dictionary if one is available.',
        rubric: [
          { code: 'C1', title: 'Correct interpretation of the problem', marks: RUBRIC_MARKS.C1, indicators: ['Understands the situation, the audience and the purpose.', 'Chooses a suitable form for the writing.'] },
          { code: 'C2', title: 'Correct use of subject resources', marks: RUBRIC_MARKS.C2, indicators: ['Uses the language studied in this topic correctly.', 'Uses suitable vocabulary and register.'] },
          { code: 'C3', title: 'Coherent flow of ideas', marks: RUBRIC_MARKS.C3, indicators: ['Ideas are in a sensible order, in paragraphs.', 'Linking words connect the ideas.'] },
          { code: 'C4', title: 'Excellence', marks: RUBRIC_MARKS.C4, indicators: ['The writing is clear, accurate and engaging.'] },
        ] },
      questions: [{ id: 'integration-task', kind: 'open', prompt: `As a learner of English, ${task.task.charAt(0).toLowerCase()}${task.task.slice(1)}`, assessmentGuide: writingGuide(bank.kind, task) }] });
  }
  const exampleQuestion = itemQuestion(bank, example, 'worked-example-q', true);
  return WorkbookDraftSchema.parse({ title: definition.label, activities,
    guide: { title: definition.label, explanation: bank.notes.explanation, context: exampleQuestion.prompt, example: exampleQuestion,
      keyWords: bank.notes.keyWords, steps: bank.notes.steps, mistakes: bank.notes.mistakes, summary: bank.notes.summary } });
}
