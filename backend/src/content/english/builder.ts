import { speakingGuide, speakingProblem, type SpeakingItem, englishPractice, WorkbookDraftSchema, type Activity, type EnglishDefinition, type PassageQuestion, type Question, type WorkbookDraft } from '@somapath/shared';
import type { PracticeContext } from '../types.ts';
import { createRng, hashText, type Rng } from '../random.ts';
import type { EnglishBank, FormatQuestion, ListeningScript, MiniPassage, PunctuationEntry, ReadingPassage, SummaryTask, TransformEntry, WritingTask } from './bank-types.ts';
import { ENGLISH_BANK, ENGLISH_SPEAKING_BANK } from './bank.ts';

/**
 * English drafts from prepared, checked content. Short items are open questions whose guide lists the
 * proposed accepted answers; writing tasks carry a rubric built here from a fixed template, never by a model.
 */

export const ENGLISH_INSTRUCTIONS = {
  guided: 'Read each example and the hint. Then do the task. Write each answer as a full sentence, with correct punctuation.',
  short: 'Answer all the questions in this section. Write each answer as a full, correctly punctuated sentence. A short or unfinished sentence scores nothing.',
  extended: 'Read the situation carefully. Plan your writing, then write your answer. Check your spelling and punctuation.',
  integration: 'Read the scenario, the support and the resources. Then carry out the task. Your teacher will assess your work using the criteria for this task.',
} as const;

const KEY_NOTE = 'These answers are proposals. Accept any other correct answer, and confirm the key before marking.';

export type ShortItem = PunctuationEntry | TransformEntry | FormatQuestion | MiniPassage;

/** The item text a learner sees: the instruction, then the sentence(s) or short passage to work on. */
export function englishPrompt(item: ShortItem): string {
  if ('passage' in item) return `Read the passage and answer the question. ${item.passage} ${item.question.question}`;
  if ('prompt' in item) return item.prompt;
  if ('source' in item) return `Rewrite the sentence with correct punctuation and capital letters: ${item.source}`;
  return `${item.instruction} ${item.sources.join(' ')}`;
}

/** The teacher's guide for a passage question: the proposed answer and the passage words that support it. */
export function passageGuide(question: PassageQuestion): string {
  const type = { literal: 'Found in the text', inference: 'Inference from the text', vocabulary: 'Meaning in context', opinion: 'Opinion with a reason' }[question.type];
  return [`${type}. Proposed answer: ${question.answer}`, `Evidence in the passage: “${question.evidence}”`,
    question.type === 'inference' || question.type === 'opinion' ? 'Accept any answer that is supported by the passage.' : '', KEY_NOTE].filter(Boolean).join('\n');
}

/** Scores for a passage question: one for a fact or a meaning; two for an inference or opinion with its support. */
export function passageCriteria(question: PassageQuestion) {
  // A short or unfinished sentence scores nothing, as in Ugandan marking.
  if (question.type === 'inference') return [{ marks: 1, evidence: 'A sensible inference, in a full, correctly punctuated sentence.' }, { marks: 1, evidence: 'Supported by details from the passage.' }];
  if (question.type === 'opinion') return [{ marks: 1, evidence: 'A clear opinion that answers the question, in a full, correctly punctuated sentence.' }, { marks: 1, evidence: 'A reason linked to the passage.' }];
  return [{ marks: 1, evidence: `${question.type === 'vocabulary' ? 'A meaning that fits the word in this passage' : 'The correct detail from the passage'}, in a full, correctly punctuated sentence. A short or unfinished sentence scores 0.` }];
}

export function englishGuide(item: ShortItem): string {
  if ('passage' in item) return passageGuide(item.question);
  if ('guide' in item) return `${item.guide}\n${KEY_NOTE}`;
  return [`Accepted answers:`, ...item.answers.map((answer) => `• ${answer}`), item.note, KEY_NOTE].join('\n');
}

export function englishCriteria(kind: EnglishDefinition['kind'], item: ShortItem) {
  if ('passage' in item) return passageCriteria(item.question);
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

function itemQuestion(bank: EnglishBank, item: ShortItem, id: string, guided: boolean): Question {
  if (bank.kind === 'listening' && 'passage' in item) return listeningQuestion(item, id, guided);
  const hint = !guided ? '' : 'passage' in item ? ` Hint: look for the words “${item.question.evidence.split(/\s+/).slice(0, 4).join(' ')}…”.` : 'note' in item ? ` Hint: ${item.note}` : '';
  return { id, kind: 'open', prompt: `${englishPrompt(item)}${hint}`.slice(0, 800), assessmentGuide: englishGuide(item), ...(guided ? {} : { criteria: englishCriteria(bank.kind, item) }) };
}

export function writingActivity(kind: EnglishDefinition['kind'], task: WritingTask, id: string): Activity {
  return { id, section: 'extended', title: task.title, instructions: ENGLISH_INSTRUCTIONS.extended, situation: task.situation,
    questions: [{ id: `${id}-a`, kind: 'open', prompt: writingPrompt(task), assessmentGuide: writingGuide(kind, task), criteria: writingCriteria(kind) }] };
}

/** A comprehension item: the passage, then four to six questions (a), (b), … */
/**
 * A short listening item. The learner sees only the question; the text the teacher reads aloud is a
 * teacher-only `script`, never printed in the student workbook.
 */
export function listeningQuestion(item: MiniPassage, id: string, guided: boolean): Question {
  const hint = guided ? ' Hint: listen for the words that answer the question word (who, what, when, where, why or how).' : '';
  return { id, kind: 'open', prompt: `Listen to your teacher. Then answer in a full sentence: ${item.question.question}${hint}`, script: item.passage,
    assessmentGuide: passageGuide(item.question), ...(guided ? {} : { criteria: passageCriteria(item.question) }) };
}

const SCRIPT_KINDS = { announcement: 'an announcement', dialogue: 'a conversation', talk: 'a short talk', instructions: 'some instructions', news: 'a news bulletin' } as const;

/** A listening item: the teacher reads the script aloud twice; learners see only the questions. */
export function listeningActivity(script: ListeningScript, id: string): Activity {
  return { id, section: 'extended', title: script.title,
    instructions: 'Listen carefully. Your teacher will read the text twice. Then answer the questions. Write each answer as a full, correctly punctuated sentence. A short or unfinished sentence scores nothing.',
    situation: `Your teacher will read ${SCRIPT_KINDS[script.kind]} aloud twice. You may make short notes during the second reading.`,
    script: { title: script.title, kind: script.kind, text: script.script },
    questions: script.questions.map((question, index) => ({ id: `${id}-${String.fromCharCode(97 + index)}`, kind: 'open', prompt: question.question,
      assessmentGuide: passageGuide(question), criteria: passageCriteria(question) })) };
}

export function readingActivity(reading: ReadingPassage, id: string): Activity {
  // A passage that repeats its title as the first line shows the title once.
  const text = reading.passage.trim().startsWith(reading.title.trim()) ? reading.passage.trim().slice(reading.title.trim().length).trim() : reading.passage;
  return { id, section: 'extended', title: reading.title, instructions: 'Read the passage carefully, then answer the questions that follow. Write each answer as a full, correctly punctuated sentence. A short or unfinished sentence scores nothing.',
    situation: 'Read the passage below and answer the questions that follow.', passage: { title: reading.title, text },
    questions: reading.questions.map((question, index) => ({ id: `${id}-${String.fromCharCode(97 + index)}`, kind: 'open', prompt: question.question,
      assessmentGuide: passageGuide(question), criteria: passageCriteria(question) })) };
}

/**
 * A UNEB-style situational summary. Scores follow the UNEB 2024 sample's summary item (3): mainly the
 * relevant points, then paragraph form, own words and length. The allocation is a SomaPath proposal.
 */
export function summaryActivity(task: SummaryTask, id: string): Activity {
  return { id, section: 'extended', title: task.title, instructions: 'Read the situation and the text. Then write your summary in one paragraph.',
    situation: task.situation, passage: { title: task.title, text: task.source },
    questions: [{ id: `${id}-a`, kind: 'open', prompt: `${task.task} Write one paragraph of about ${task.words} words, in your own words.`,
      assessmentGuide: [`Key points (credit any ${Math.min(6, task.points.length)} or more, in the learner's own words):`,
        ...task.points.map((point) => `• ${point.point} (“${point.evidence}”)`),
        `Length: about ${task.words} words; do not reward copying whole sentences from the text.`,
        'The scores follow the UNEB 2024 sample summary item; the allocation is a SomaPath proposal, not an official marking scheme.', KEY_NOTE].join('\n').slice(0, 1200),
      criteria: [{ marks: 2, evidence: 'Relevant points from the text: about one score for every three correct points.' },
        { marks: 1, evidence: `One clear paragraph in the learner's own words, of about ${task.words} words, that keeps to the task.` }] }] };
}

export function speakingActivity(item: SpeakingItem, id: string, title = 'Speaking cards'): Activity {
  const problem = speakingProblem(item, title);
  if (problem) throw new Error(problem);
  return { id, section: 'extended', title, instructions: 'Use the role cards in pairs or small groups. Take turns speaking and listening.',
    situation: 'Use the situation and prompts on each role card.', speaking: item,
    questions: [{ id: `${id}-a`, kind: 'open', prompt: 'Use the speaking cards with your group.', assessmentGuide: speakingGuide(item),
      criteria: item.rubric.map((c) => ({ marks: c.marks, evidence: `${c.category}: ${c.evidence}` })) }] };
}

export function buildEnglishDraft(context: PracticeContext): WorkbookDraft {
  const definition = englishPractice(context.objectiveId);
  if (definition?.kind === 'speaking') {
    const sets = ENGLISH_SPEAKING_BANK[context.objectiveId];
    if (!sets?.length) throw new Error('Speaking cards are not yet available: reviewed Muse content is needed.');
    if (context.sections.guided || context.sections.short || context.sections.integration || !context.sections.extended) throw new Error('Speaking cards use extended items only.');
    return WorkbookDraftSchema.parse({ title: definition.label, activities: Array.from({ length: context.sections.extended }, (_, index) => {
      const item = sets[index % sets.length];
      if (!item) throw new Error('Speaking cards are not yet available.');
      return speakingActivity(item, `extended-${index + 1}`);
    }) });
  }
  const bank = ENGLISH_BANK[context.objectiveId];
  if (!definition || !bank) throw new Error('No prepared English practice for the selected outcome.');
  const rng = createRng(hashText(`${context.objectiveId}:${context.difficulty}`) ^ Math.imul(context.variation ?? 0, 2654435761));
  const items = shuffled<ShortItem>(bank.items, rng);
  const { sections } = context;
  const [example, ...rest] = items;
  if (!example) throw new Error('The English bank is empty.');
  const take = (count: number) => rest.splice(0, Math.min(count, rest.length));
  const activities: Activity[] = [];
  if (sections.guided) activities.push({ id: 'guided', section: 'guided', title: `${definition.label}: guided practice`, instructions: ENGLISH_INSTRUCTIONS.guided,
    questions: take(sections.guided).map((item, index) => itemQuestion(bank, item, `guided-q${index + 1}`, true)) });
  if (sections.short) activities.push({ id: 'short', section: 'short', title: 'Short-response items', instructions: ENGLISH_INSTRUCTIONS.short,
    questions: take(sections.short).map((item, index) => itemQuestion(bank, item, `short-q${index + 1}`, false)) });
  // Extended items: a reading passage, a situational summary or a writing task, by outcome kind.
  // English has no Situation of Integration yet (the service refuses one).
  const extended = bank.kind === 'comprehension' ? shuffled(bank.passages, rng).map((reading) => (id: string) => readingActivity(reading, id))
    : bank.kind === 'listening' ? shuffled(bank.scripts, rng).map((script) => (id: string) => listeningActivity(script, id))
    : bank.kind === 'summary' ? shuffled(bank.tasks, rng).map((task) => (id: string) => summaryActivity(task, id))
      : shuffled(bank.writing, rng).map((task) => (id: string) => writingActivity(bank.kind, task, id));
  for (let index = 0; index < sections.extended; index++) {
    const make = extended[index % extended.length];
    if (make) activities.push(make(`extended-${index + 1}`));
  }
  const exampleQuestion = itemQuestion(bank, example, 'worked-example-q', true);
  return WorkbookDraftSchema.parse({ title: definition.label, activities,
    guide: { title: definition.label, explanation: bank.notes.explanation, context: exampleQuestion.prompt, example: exampleQuestion,
      keyWords: bank.notes.keyWords, steps: bank.notes.steps, mistakes: bank.notes.mistakes, summary: bank.notes.summary } });
}
