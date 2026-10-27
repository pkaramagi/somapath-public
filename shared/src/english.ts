import { isSupportedPracticeObjective, practiceDefinition } from './practice-objectives.ts';

/**
 * English practice: which verified outcomes have practice, and the checks code can make on an item.
 * English answers cannot be calculated, so "Muse writes, code checks" means structural checks:
 * punctuation items keep every word and change only punctuation; transformations use the required
 * structure and keep the ideas of the source sentences; writing tasks are complete and safe. Code
 * cannot prove a key is the only correct answer, so every key is labelled a proposal for the teacher.
 */

export type EnglishKind = 'punctuation' | 'transform' | 'functional' | 'creative';
export interface EnglishDefinition {
  kind: EnglishKind; label: string; className: 'Senior 1' | 'Senior 2' | 'Senior 3' | 'Senior 4';
  /** transform: the structures an item may require; punctuation: the marks the outcome names. */
  focus: readonly string[];
}

const define = (kind: EnglishKind, label: string, className: EnglishDefinition['className'], focus: readonly string[] = []): EnglishDefinition => ({ kind, label, className, focus });

export const ENGLISH_PRACTICE: Readonly<Record<string, EnglishDefinition>> = {
  'UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-I': define('punctuation', 'Punctuate sentences', 'Senior 1', ['full stop', 'comma', 'question mark', 'capital letter']),
  'UG-LS-ENG-2019-S1-T3-TRAVEL-P': define('transform', 'Join sentences with conjunctions', 'Senior 1', ['and', 'but', 'because', 'so', 'although', 'when']),
  'UG-LS-ENG-2019-S1-T3-TRAVEL-Q': define('functional', 'Write a formal letter', 'Senior 1', ['formal letter']),
  'UG-LS-ENG-2019-S2-T1-PARENTS-AND-CHILDREN-O': define('transform', 'Report what people said', 'Senior 2', ['said that', 'told', 'asked', 'whether', 'if']),
  'UG-LS-ENG-2019-S2-T23-TOURISM-MAPS-AND-GIVING-DIRECTIONS-L': define('transform', 'Join sentences with relative clauses', 'Senior 2', ['who', 'which', 'that', 'whose', 'where']),
  'UG-LS-ENG-2019-S3-T1-CHILDHOOD-MEMORIES-B': define('transform', 'Use the habitual past', 'Senior 3', ['used to', 'would']),
  'UG-LS-ENG-2019-S3-T2-IDENTITY-CRISIS-I': define('punctuation', 'Use quotation marks, apostrophes and hyphens', 'Senior 3', ['quotation marks', 'apostrophe', 'hyphen']),
  'UG-LS-ENG-2019-S3-T2-INTEGRITY-F': define('creative', 'Write a composition on integrity', 'Senior 3', ['composition']),
  'UG-LS-ENG-2019-S4-T2-APPLYING-FOR-A-JOB-C': define('functional', 'Write a letter of application', 'Senior 4', ['letter of application']),
};

export function englishPractice(objectiveId: string): EnglishDefinition | null { return ENGLISH_PRACTICE[objectiveId] ?? null; }
export function isEnglishObjective(objectiveId: string): boolean { return objectiveId.startsWith('UG-LS-ENG-'); }

/* ---------- checks ---------- */

const MARKS = /[.,;:!?'"“”‘’()\-–—]/g;
/** The words of a sentence, ignoring case and punctuation: what a punctuation-only edit must keep. */
export function wordsOf(text: string): string[] {
  return text.replace(/[‘’]/g, "'").toLowerCase().replace(/(?<=\w)'(?=\w)/g, '').replace(MARKS, ' ').split(/\s+/).filter(Boolean);
}
const STOP = new Set(['the', 'and', 'that', 'this', 'with', 'from', 'they', 'their', 'there', 'were', 'have', 'has', 'had', 'said', 'told', 'asked', 'will', 'would', 'used', 'into', 'about', 'which', 'when', 'where', 'whose', 'because', 'although', 'been', 'what', 'your', 'them', 'then', 'than', 'very', 'also', 'shall', 'could', 'should']);
const contentWords = (text: string) => [...new Set(wordsOf(text).filter((word) => word.length >= 4 && !STOP.has(word)))];

/** Job titles that fix a gender; story names are not linked to a gender, so these are refused. */
const GENDERED_ROLE = /\b(matron|headmistress|headmaster|chairman|chairwoman|policeman|policewoman|businessman|businesswoman|salesman|saleswoman|waitress|landlady|landlord|fisherman)\b/i;
/** Topics unsuitable for a school workbook prompt. A teacher still reviews every item. */
const UNSAFE = /\b(kill(?:ed|ing)?|murder|rape|robbery|robbed|gun|suicide|drunk|alcohol|beer|sex|naked|witchcraft|terror\w*|bomb)\b/i;

export function commonProblems(...texts: string[]): string | null {
  const text = texts.join(' ');
  if (GENDERED_ROLE.test(text)) return 'used a gendered job title';
  if (UNSAFE.test(text)) return 'touched a topic unsuitable for a school workbook';
  return null;
}

/** A punctuation item: the source shows no punctuation; each answer keeps every word, in order, and adds punctuation. */
export function punctuationProblem(source: string, answers: readonly string[]): string | null {
  if (wordsOf(source).length < 4) return 'the sentence is too short';
  if (/[.,;:!?"“”()]/.test(source)) return 'the sentence to punctuate already has punctuation';
  if (!answers.length) return 'there is no proposed answer';
  const words = wordsOf(source).join(' ');
  for (const answer of answers) {
    if (wordsOf(answer).join(' ') !== words) return 'an answer changes, adds or removes words';
    if (!/[.?!]["”']?$/.test(answer.trim())) return 'an answer does not end with a full stop, question mark or exclamation mark';
    if (!/^["“]?[A-Z]/.test(answer.trim())) return 'an answer does not start with a capital letter';
  }
  if (new Set(answers.map((answer) => answer.trim())).size !== answers.length) return 'two answers are the same';
  return null;
}

/** Every part of a required structure ("not only … but also" has two parts) appears in the answer. */
export function usesStructure(answer: string, structure: string): boolean {
  const words = ` ${wordsOf(answer).join(' ')} `;
  return structure.split(/\s*(?:…|\.\.\.)\s*/).every((part) => words.includes(` ${wordsOf(part).join(' ')} `));
}

/** A transformation: each answer uses the structure, is one sentence, and keeps most of the source's ideas. */
export function transformProblem(sources: readonly string[], structure: string, answers: readonly string[]): string | null {
  if (!answers.length) return 'there is no proposed answer';
  const ideas = contentWords(sources.join(' '));
  for (const answer of answers) {
    if (!usesStructure(answer, structure)) return `an answer does not use “${structure}”`;
    if ((answer.match(/[.?!](?=\s|$)/g) ?? []).length > 1 && !/["“]/.test(answer)) return 'an answer is more than one sentence';
    const kept = contentWords(answer);
    if (ideas.length && ideas.filter((word) => kept.includes(word)).length / ideas.length < 0.6) return 'an answer drops the ideas of the source sentences';
    if (sources.some((source) => wordsOf(source).join(' ') === wordsOf(answer).join(' '))) return 'an answer only repeats a source sentence';
  }
  if (new Set(answers.map((answer) => answer.trim())).size !== answers.length) return 'two answers are the same';
  return null;
}

/** Word ranges by class for writing tasks, so a task asks for a realistic length. */
export const WRITING_WORDS: Readonly<Record<EnglishDefinition['className'], { min: number; max: number }>> = {
  'Senior 1': { min: 80, max: 250 }, 'Senior 2': { min: 100, max: 300 }, 'Senior 3': { min: 150, max: 400 }, 'Senior 4': { min: 150, max: 450 },
};

export function writingProblem(className: EnglishDefinition['className'], task: { situation: string; task: string; requiredContent: readonly string[]; words: readonly [number, number] }): string | null {
  const range = WRITING_WORDS[className];
  const [min, max] = task.words;
  if (min >= max || min < range.min || max > range.max) return `the word range must lie within ${range.min}–${range.max} words`;
  if (task.requiredContent.length < 2 || task.requiredContent.length > 6) return 'a writing task needs two to six points to include';
  if (wordsOf(task.situation).length < 20) return 'the situation is too short to write from';
  return commonProblems(task.situation, task.task, ...task.requiredContent);
}

/* ---------- both subjects ---------- */

/** True when the outcome has practice in either subject. */
export function isPracticeObjective(objectiveId: string): boolean {
  return isSupportedPracticeObjective(objectiveId) || englishPractice(objectiveId) !== null;
}
/** The short practice label shown for an outcome in either subject. */
export function practiceLabel(objectiveId: string): string | null {
  return practiceDefinition(objectiveId)?.label ?? englishPractice(objectiveId)?.label ?? null;
}
