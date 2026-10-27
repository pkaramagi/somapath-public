import type { PassageQuestion } from '@somapath/shared';
/**
 * Prepared English content: used in demo mode and kept whenever a Muse-written English item fails
 * its checks. Every entry is original (never copied from a paper or textbook) and passes the same
 * checks as Muse-written items (see bank.test.ts).
 */

/** A sentence shown without punctuation, and every correctly punctuated form the teacher may accept. */
export interface PunctuationEntry { source: string; answers: string[]; note: string }
/** One or two sentences to rewrite or join using `structure` ("because", "used to", "who"). */
export interface TransformEntry { sources: string[]; instruction: string; structure: string; answers: string[]; note: string }
/** A short question about format or planning, with guidance for the teacher (functional and creative outcomes). */
export interface FormatQuestion { prompt: string; guide: string }
/** A writing task: a Ugandan situation, the task, the points to include and a word range. */
export interface WritingTask { title: string; situation: string; task: string; requiredContent: string[]; words: [number, number] }

/** Teaching notes for the learning guide, written in simple English. */
export interface EnglishNotes {
  explanation: string;
  keyWords: { term: string; meaning: string }[];
  steps: string[];
  mistakes: string[];
  summary: string[];
}

/** A short original passage (25–110 words) with one question, for guided and short items. */
export interface MiniPassage { passage: string; question: PassageQuestion }
/** An original reading passage with four to six questions, at least one literal and one inference. */
export interface ReadingPassage { title: string; passage: string; questions: PassageQuestion[] }
/** A UNEB-style situational summary: who writes for whom, an original source text, the task, a word target and the key points. */
export interface SummaryTask { title: string; situation: string; source: string; task: string; words: number; points: { point: string; evidence: string }[] }

/** A script the teacher reads aloud twice, with four to six questions (at least one literal, one inference). */
export interface ListeningScript { title: string; kind: 'announcement' | 'dialogue' | 'talk' | 'instructions' | 'news'; script: string; questions: PassageQuestion[] }

export type EnglishBank =
  | { kind: 'punctuation'; notes: EnglishNotes; items: PunctuationEntry[]; writing: WritingTask[] }
  | { kind: 'transform'; notes: EnglishNotes; items: TransformEntry[]; writing: WritingTask[] }
  | { kind: 'functional' | 'creative'; notes: EnglishNotes; items: FormatQuestion[]; writing: WritingTask[] }
  | { kind: 'comprehension'; notes: EnglishNotes; items: MiniPassage[]; passages: ReadingPassage[] }
  | { kind: 'summary'; notes: EnglishNotes; items: MiniPassage[]; tasks: SummaryTask[] }
  /** Listening: `items` are short scripts (in `passage`) with one question each; `scripts` are the longer read-aloud texts. */
  | { kind: 'listening'; notes: EnglishNotes; items: MiniPassage[]; scripts: ListeningScript[] };
