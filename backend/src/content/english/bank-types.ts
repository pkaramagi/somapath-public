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

export type EnglishBank =
  | { kind: 'punctuation'; notes: EnglishNotes; items: PunctuationEntry[]; writing: WritingTask[] }
  | { kind: 'transform'; notes: EnglishNotes; items: TransformEntry[]; writing: WritingTask[] }
  | { kind: 'functional' | 'creative'; notes: EnglishNotes; items: FormatQuestion[]; writing: WritingTask[] };
