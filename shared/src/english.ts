import { ENGLISH_SPEAKING_OUTCOMES, REVIEWED_SPEAKING_OUTCOME_IDS } from './english-speaking-outcomes.ts';
import { isSupportedPracticeObjective, practiceDefinition } from './practice-objectives.ts';

/**
 * English practice: which verified outcomes have practice, and the checks code can make on an item.
 * English answers cannot be calculated, so "Muse writes, code checks" means structural checks:
 * punctuation items keep every word and change only punctuation; transformations use the required
 * structure and keep the ideas of the source sentences; writing tasks are complete and safe. Code
 * cannot prove a key is the only correct answer, so every key is labelled a proposal for the teacher.
 */

export type EnglishKind = 'punctuation' | 'transform' | 'functional' | 'creative' | 'comprehension' | 'summary' | 'listening' | 'speaking';
export interface EnglishDefinition {
  kind: EnglishKind; label: string; className: 'Senior 1' | 'Senior 2' | 'Senior 3' | 'Senior 4';
  /** transform: the structures an item may require; punctuation: the marks the outcome names. */
  focus: readonly string[];
}

const define = (kind: EnglishKind, label: string, className: EnglishDefinition['className'], focus: readonly string[] = []): EnglishDefinition => ({ kind, label, className, focus });

export const ENGLISH_PRACTICE: Readonly<Record<string, EnglishDefinition>> = {
  ...ENGLISH_SPEAKING_OUTCOMES,
  'UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-I': define('punctuation', 'Punctuate sentences', 'Senior 1', ['full stop', 'comma', 'question mark', 'capital letter']),
  'UG-LS-ENG-2019-S1-T3-TRAVEL-P': define('transform', 'Join sentences with conjunctions', 'Senior 1', ['and', 'but', 'because', 'so', 'although', 'when']),
  'UG-LS-ENG-2019-S1-T3-TRAVEL-Q': define('functional', 'Write a formal letter', 'Senior 1', ['formal letter']),
  'UG-LS-ENG-2019-S2-T1-PARENTS-AND-CHILDREN-O': define('transform', 'Report what people said', 'Senior 2', ['said that', 'told', 'asked', 'whether', 'if']),
  'UG-LS-ENG-2019-S2-T23-TOURISM-MAPS-AND-GIVING-DIRECTIONS-L': define('transform', 'Join sentences with relative clauses', 'Senior 2', ['who', 'which', 'that', 'whose', 'where']),
  'UG-LS-ENG-2019-S3-T1-CHILDHOOD-MEMORIES-B': define('transform', 'Use the habitual past', 'Senior 3', ['used to', 'would']),
  'UG-LS-ENG-2019-S3-T2-IDENTITY-CRISIS-I': define('punctuation', 'Use quotation marks, apostrophes and hyphens', 'Senior 3', ['quotation marks', 'apostrophe', 'hyphen']),
  'UG-LS-ENG-2019-S3-T2-INTEGRITY-F': define('creative', 'Write a composition on integrity', 'Senior 3', ['composition']),
  'UG-LS-ENG-2019-S4-T2-APPLYING-FOR-A-JOB-C': define('functional', 'Write a letter of application', 'Senior 4', ['letter of application']),
  'UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-D': define('comprehension', 'Understand stories about the market', 'Senior 1', ['story']),
  'UG-LS-ENG-2019-S2-T3-LEISURE-E': define('comprehension', 'Understand articles about leisure', 'Senior 2', ['article']),
  'UG-LS-ENG-2019-S3-T3-BANKING-MONEY-G': define('comprehension', 'Understand texts about banking and money', 'Senior 3', ['article']),
  'UG-LS-ENG-2019-S4-T12-CULTURE-B': define('comprehension', 'Compare texts about culture', 'Senior 4', ['article']),
  'UG-LS-ENG-2019-S1-T1-FINDING-INFORMATION-E': define('summary', 'Summarise printed materials', 'Senior 1', ['summary']),
  'UG-LS-ENG-2019-S2-T3-LEISURE-G': define('summary', 'Write a summary', 'Senior 2', ['summary']),
  'UG-LS-ENG-2019-S3-T2-INTEGRITY-C': define('summary', 'Summarise opinions', 'Senior 3', ['summary']),
  'UG-LS-ENG-2019-S1-T3-TRAVEL-F': define('listening', 'Listen for details in travel announcements', 'Senior 1', ['announcement']),
  'UG-LS-ENG-2019-S1-T3-EXPERIENCE-OF-SECONDARY-SCHOOL-A': define('listening', 'Listen to rules and instructions at a new school', 'Senior 1', ['instructions']),
  'UG-LS-ENG-2019-S2-T2-HUMAN-RIGHTS-GENDER-AND-RESPONSIBILITIES-A': define('listening', 'Understand a talk or speech', 'Senior 2', ['talk']),
  'UG-LS-ENG-2019-S4-T1-THE-MEDIA-B': define('listening', 'Understand news bulletins', 'Senior 4', ['news']),
  'UG-LS-ENG-2019-S1-T1-FINDING-INFORMATION-H': define('transform', 'Form clear information questions', 'Senior 1', ['when', 'where', 'who', 'why', 'how']),
  'UG-LS-ENG-2019-S1-T2-ENVIRONMENT-AND-POLLUTION-H': define('transform', 'Use modals for environmental advice', 'Senior 1', ['should', 'must', 'can']),
  'UG-LS-ENG-2019-S2-T1-CELEBRATIONS-F': define('transform', 'Change celebration sentences to the passive voice', 'Senior 2', ['was ... by', 'were ... by', 'is ... by']),
  'UG-LS-ENG-2019-S3-T2-RELATIONSHIPS-AND-EMOTIONS-G': define('transform', 'Join descriptions with whose', 'Senior 3', ['whose']),
  'UG-LS-ENG-2019-S3-T2-RELATIONSHIPS-AND-EMOTIONS-I': define('transform', 'Use the real conditional for relationships', 'Senior 3', ['if ... will']),
  'UG-LS-ENG-2019-S4-T2-CHOOSING-A-CAREER-D': define('transform', 'Use the future simple for career plans', 'Senior 4', ['will']),
  'UG-LS-ENG-2019-S2-T1-CELEBRATIONS-E': define('functional', 'Write invitations in the right register', 'Senior 2', ['formal invitation', 'informal invitation']),
  'UG-LS-ENG-2019-S3-T1-SCHOOL-CLUBS-E': define('functional', 'Write a formal request for a club', 'Senior 3', ['formal request']),
  'UG-LS-ENG-2019-S4-T2-APPLYING-FOR-A-JOB-D': define('functional', 'Use the elements of a business letter', 'Senior 4', ['business letter']),
  'UG-LS-ENG-2019-S1-T1-FOOD-B': define('comprehension', 'Interpret food and nutrition texts', 'Senior 1', ['recipe', 'food article']),
  'UG-LS-ENG-2019-S4-T2-APPLYING-FOR-A-JOB-A': define('comprehension', 'Read job adverts for requirements', 'Senior 4', ['job advert', 'requirements']),
  'UG-LS-ENG-2019-S3-T2-RELATIONSHIPS-AND-EMOTIONS-M': define('summary', 'Summarise a discussion as notes', 'Senior 3', ['discussion notes', 'summary']),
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
    const sentence = sentenceProblem(answer);
    if (sentence) return sentence;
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
    const sentence = sentenceProblem(answer);
    if (sentence) return sentence;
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

/* ---------- full sentences ---------- */

// A sentence may end with a preposition ("nothing to be proud of."), but not with a conjunction or an article.
const ENDS_UNFINISHED = /\b(and|but|or|because|the|a|an|whose|than)\s*[.?!]["”’']?$/i;
/** A small set of verbs and verb endings; a sentence with none of them is almost always a fragment ("At Lira market."). */
const VERB = /\b(am|is|are|was|were|be|been|being|has|have|had|do|does|did|will|would|can|could|shall|should|may|might|must|let|let's|ask|tell|give|say|describe|explain|discuss|listen|compare|respond|said|told|asked|went|came|got|made|took|gave|saw|knew|thought|felt|left|kept|met|paid|sold|bought|brought|taught|caught|found|put|set|ran|sat|stood|wrote|read|spoke|ate|drank|grew|began|became|won|lost|built|sent|spent|meant|heard|held)\b|\b\w{2,}(ed|es|s|ing)\b/i;

/**
 * A full English sentence: a capital letter at the start, a full stop, question mark or exclamation
 * mark at the end, at least four words, a verb, no unfinished ending and closed quotation marks.
 * Ugandan marking treats a short or unfinished sentence as wrong, so every proposed answer must pass.
 */
export function sentenceProblem(text: string): string | null {
  const sentence = text.trim();
  if (!/^["“‘']?[A-Z0-9]/.test(sentence)) return 'an answer does not start with a capital letter';
  if (!/[.?!]["”’']?$/.test(sentence)) return 'an answer does not end with a full stop, question mark or exclamation mark';
  if (wordCount(sentence) < 4) return 'an answer is too short to be a full sentence';
  if (ENDS_UNFINISHED.test(sentence)) return 'an answer is an unfinished sentence';
  if (!VERB.test(sentence)) return 'an answer has no verb, so it is not a full sentence';
  const straight = (sentence.match(/"/g) ?? []).length;
  if (straight % 2 !== 0 || (sentence.match(/“/g) ?? []).length !== (sentence.match(/”/g) ?? []).length) return 'an answer has unclosed quotation marks';
  return null;
}

/* ---------- reading and summary ---------- */

export type QuestionType = 'literal' | 'inference' | 'vocabulary' | 'opinion';
/** A question on a passage: the proposed answer and the exact words of the passage that support it. */
export interface PassageQuestion { question: string; type: QuestionType; answer: string; evidence: string }

/** Passage lengths by class, from the texts in the supplied papers: a range to review against, not an official rule. */
export const PASSAGE_WORDS: Readonly<Record<EnglishDefinition['className'], { min: number; max: number }>> = {
  'Senior 1': { min: 150, max: 320 }, 'Senior 2': { min: 180, max: 380 }, 'Senior 3': { min: 220, max: 450 }, 'Senior 4': { min: 250, max: 500 },
};
export const MINI_PASSAGE_WORDS = { min: 25, max: 110 } as const;

/** Text compared without case, spacing or curly-quote differences. */
export function normaliseText(text: string): string {
  return text.replace(/[‘’`]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim().toLowerCase();
}
export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;
/** True when the quote appears word for word in the passage. */
export function quotedFrom(passage: string, quote: string): boolean {
  const q = normaliseText(quote).replace(/^["']+|["'.,;:!?]+$/g, '');
  return q.length > 0 && normaliseText(passage).includes(q);
}

/** One question: its evidence is in the passage; a vocabulary question names a word that is in the passage. */
export function passageQuestionProblem(passage: string, item: PassageQuestion): string | null {
  if (wordCount(item.evidence) < 3) return 'the evidence is too short to support an answer';
  if (!quotedFrom(passage, item.evidence)) return 'the evidence is not quoted word for word from the passage';
  if (item.type === 'vocabulary') {
    const word = /["“‘']([^"”’']{2,40})["”’']/.exec(item.question)?.[1];
    if (!word || !quotedFrom(passage, word)) return 'a vocabulary question must quote a word or phrase that is in the passage';
  }
  if (item.type === 'literal') {
    const answerWords = wordsOf(item.answer).filter((word) => word.length >= 4 && !STOP.has(word));
    const passageWords = new Set(wordsOf(passage));
    if (answerWords.length && answerWords.filter((word) => passageWords.has(word)).length / answerWords.length < 0.5) return 'a literal answer is not found in the passage';
  }
  if (normaliseText(item.question).includes(normaliseText(item.answer))) return 'the question gives the answer away';
  return sentenceProblem(item.answer) ?? commonProblems(item.question, item.answer);
}

/** A full comprehension passage: realistic length, four to six distinct questions, literal and inference both asked. */
export function readingProblem(className: EnglishDefinition['className'], reading: { title: string; passage: string; questions: readonly PassageQuestion[] }): string | null {
  const range = PASSAGE_WORDS[className]; const words = wordCount(reading.passage);
  if (words < range.min || words > range.max) return `the passage must be ${range.min}–${range.max} words (it has ${words})`;
  if (reading.questions.length < 4 || reading.questions.length > 6) return 'a passage needs four to six questions';
  if (!reading.questions.some((q) => q.type === 'literal') || !reading.questions.some((q) => q.type === 'inference')) return 'a passage needs at least one literal and one inference question';
  if (new Set(reading.questions.map((q) => normaliseText(q.question))).size !== reading.questions.length) return 'two questions are the same';
  for (const question of reading.questions) { const problem = passageQuestionProblem(reading.passage, question); if (problem) return problem; }
  return commonProblems(reading.title, reading.passage);
}

/** A short passage with one question, for guided and short items. */
export function miniPassageProblem(item: { passage: string; question: PassageQuestion }): string | null {
  const words = wordCount(item.passage);
  if (words < MINI_PASSAGE_WORDS.min || words > MINI_PASSAGE_WORDS.max) return `a short passage must be ${MINI_PASSAGE_WORDS.min}–${MINI_PASSAGE_WORDS.max} words (it has ${words})`;
  return passageQuestionProblem(item.passage, item.question) ?? commonProblems(item.passage);
}

/** A summary task: a source of the right length, five to eight key points each quoted from it, and a sensible word target. */
export function summaryProblem(className: EnglishDefinition['className'], task: { situation: string; source: string; task: string; words: number; points: readonly { point: string; evidence: string }[] }): string | null {
  const range = PASSAGE_WORDS[className]; const words = wordCount(task.source);
  if (words < range.min || words > range.max) return `the source text must be ${range.min}–${range.max} words (it has ${words})`;
  if (task.words < 60 || task.words > 160) return 'the summary target must be 60–160 words';
  if (task.words >= words / 2) return 'the summary target must be well under half the source length';
  if (task.points.length < 5 || task.points.length > 8) return 'a summary needs five to eight key points';
  if (new Set(task.points.map((p) => normaliseText(p.point))).size !== task.points.length) return 'two key points are the same';
  for (const point of task.points) {
    if (wordCount(point.evidence) < 3 || !quotedFrom(task.source, point.evidence)) return 'a key point is not supported by words quoted from the source';
  }
  return commonProblems(task.situation, task.source, task.task);
}

/* ---------- listening ---------- */

/** Read-aloud lengths by class: short enough to hold in mind after two readings. A range to review against, not an official rule. */
export const SCRIPT_WORDS: Readonly<Record<EnglishDefinition['className'], { min: number; max: number }>> = {
  'Senior 1': { min: 90, max: 200 }, 'Senior 2': { min: 110, max: 240 }, 'Senior 3': { min: 140, max: 280 }, 'Senior 4': { min: 160, max: 320 },
};

/**
 * A listening item: a script the teacher reads aloud and four to six questions, each answered from the
 * script with words quoted exactly from it, at least one literal and one inference question.
 */
export function listeningProblem(className: EnglishDefinition['className'], script: { title: string; script: string; questions: readonly PassageQuestion[] }): string | null {
  const range = SCRIPT_WORDS[className]; const words = wordCount(script.script);
  if (words < range.min || words > range.max) return `the script must be ${range.min}–${range.max} words (it has ${words})`;
  if (script.questions.length < 4 || script.questions.length > 6) return 'a listening item needs four to six questions';
  if (!script.questions.some((q) => q.type === 'literal') || !script.questions.some((q) => q.type === 'inference')) return 'a listening item needs at least one literal and one inference question';
  if (new Set(script.questions.map((q) => normaliseText(q.question))).size !== script.questions.length) return 'two questions are the same';
  for (const question of script.questions) { const problem = passageQuestionProblem(script.script, question); if (problem) return problem; }
  return commonProblems(script.title, script.script);
}

/* ---------- both subjects ---------- */

/** True when the outcome has practice in either subject. */
export function isPracticeObjective(objectiveId: string): boolean {
  const english = englishPractice(objectiveId);
  return isSupportedPracticeObjective(objectiveId) || (english !== null && (english.kind !== 'speaking' || REVIEWED_SPEAKING_OUTCOME_IDS.includes(objectiveId)));
}
/** The short practice label shown for an outcome in either subject. */
export function practiceLabel(objectiveId: string): string | null {
  return practiceDefinition(objectiveId)?.label ?? englishPractice(objectiveId)?.label ?? null;
}
