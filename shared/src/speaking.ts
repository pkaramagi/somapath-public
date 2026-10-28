import { z } from 'zod';
import { commonProblems, sentenceProblem, wordCount, wordsOf } from './english.ts';
/**
 * Courier at 11pt: 6.6pt per character gives 37 characters across a 250pt card, and 15 lines of 12.65pt
 * fit its 192pt of text height. Measured against Muse's first card sets, which need 12 to 14 lines.
 */
export const SPEAKING_PRINT = { fontSize: 11, columns: 2, rows: 3, cardHeight: 220, textColumns: 37, maxLines: 15, lineHeight: 1.15 } as const;
const text = (max: number) => z.string().trim().min(1).max(max);
export const SPEAKING_RUBRIC = [
  { category: 'Content', marks: 3 }, { category: 'Fluency', marks: 2 },
  { category: 'Language accuracy', marks: 3 }, { category: 'Interaction', marks: 2 },
] as const;
const criterion = <T extends string, N extends number>(category: T, marks: N) => z.strictObject({ category: z.literal(category), marks: z.literal(marks), evidence: text(160) });
export const SpeakingCardSchema = z.strictObject({ role: text(50), situation: text(140),
  prompts: z.array(text(80)).length(3), phrases: z.array(text(48)).min(2).max(5) });
export const SpeakingItemSchema = z.strictObject({ kind: z.literal('speaking'), cards: z.array(SpeakingCardSchema).min(4).max(6),
  listenFor: z.array(text(120)).length(3), rubric: z.tuple([
    criterion(SPEAKING_RUBRIC[0].category, SPEAKING_RUBRIC[0].marks), criterion(SPEAKING_RUBRIC[1].category, SPEAKING_RUBRIC[1].marks),
    criterion(SPEAKING_RUBRIC[2].category, SPEAKING_RUBRIC[2].marks), criterion(SPEAKING_RUBRIC[3].category, SPEAKING_RUBRIC[3].marks),
  ]) });
export type SpeakingItem = z.infer<typeof SpeakingItemSchema>;
export type SpeakingCard = z.infer<typeof SpeakingCardSchema>;

/** Courier at 12pt has a fixed character width; this shares the PDF's line budget. */
function printedLines(text: string): number {
  return text.split('\n').reduce((total, paragraph) => {
    let lines = 1; let width = 0;
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      if (width && width + 1 + word.length > SPEAKING_PRINT.textColumns) { lines++; width = 0; }
      const full = Math.floor((word.length - 1) / SPEAKING_PRINT.textColumns);
      lines += full;
      width = full ? word.length - full * SPEAKING_PRINT.textColumns : width + (width ? 1 : 0) + word.length;
    }
    return total + lines;
  }, 0);
}

/**
 * A prompt is a spoken cue: often a command ("Greet the seller politely.") whose verb no fixed list can
 * cover, so the verb test of `sentenceProblem` is not applied. Every other full-sentence rule is.
 */
function promptProblem(prompt: string): string | null {
  const problem = sentenceProblem(prompt);
  if (problem !== 'an answer has no verb, so it is not a full sentence') return problem;
  // A command opens with its verb; a fragment opens with a preposition, article or possessive ("At the market.").
  if (/^(?:at|in|on|the|a|an|your|my|his|her|their|our|its|with|for|from|to|by|of|about|this|that|some)\b/i.test(prompt.trim())) return problem;
  return wordCount(prompt) >= 3 ? null : 'a prompt is too short';
}

/**
 * Situations speak to the learner ("You sell fruit at a busy stall."). A word after a subject pronoun is
 * taken as the verb, because no fixed list covers every verb; every other full-sentence rule still applies.
 */
function situationProblem(sentence: string): string | null {
  const problem = sentenceProblem(sentence);
  if (problem !== 'an answer has no verb, so it is not a full sentence') return problem;
  return /\b(?:I|you|we|they)\s+(?!the\b|a\b|an\b)[a-z]{2,}\b/i.test(sentence) ? null : problem;
}

/** Structural and wording checks only. A teacher assesses speaking by listening. */
export function speakingProblem(raw: unknown, title?: string): string | null {
  const parsed = SpeakingItemSchema.safeParse(raw);
  if (!parsed.success) return 'The speaking cards do not meet the required shape, counts or text limits.';
  const item = parsed.data;
  if (new Set(item.cards.map((card) => wordsOf(card.role).join(' '))).size !== item.cards.length) return 'Every card must have a different role.';
  for (const card of item.cards) {
    const sentences = card.situation.match(/[^.!?]+[.!?]+/g) ?? [];
    if (sentences.length < 1 || sentences.length > 2 || sentences.join('').trim() !== card.situation.trim()) return 'A situation needs one or two complete sentences.';
    for (const sentence of sentences) {
      const problem = situationProblem(sentence);
      if (problem) return `A speaking situation is incomplete: ${problem}.`;
    }
    for (const prompt of card.prompts) {
      const problem = promptProblem(prompt);
      if (problem) return `A speaking prompt is incomplete: ${problem}.`;
    }
    if (card.phrases.some((phrase) => wordCount(phrase) < 2 || wordCount(phrase) > 8)) return 'A useful phrase needs two to eight words.';
    const lines = [card.role, card.situation, ...card.prompts.map((prompt, i) => `${i + 1}. ${prompt}`), `Useful phrases: ${card.phrases.join(' / ')}`].reduce((sum, line) => sum + printedLines(line), 0);
    if (lines > SPEAKING_PRINT.maxLines || [card.role, card.situation, ...card.prompts, ...card.phrases].join(' ').length > 420) return 'A card has too much text for the A4 cut-out grid.';
  }
  const texts = item.cards.flatMap((card) => [card.role, card.situation, ...card.prompts, ...card.phrases])
    .concat(item.listenFor, item.rubric.map((c) => c.evidence));
  if (title) texts.push(title);
  const roles = new Set(item.cards.map((card) => card.role));
  for (const value of texts) {
    const common = commonProblems(value); if (common) return common;
    if (/\boclock\b/i.test(value)) return 'Write o\'clock with its apostrophe.';
    if (/(?:https?:|www\.|[\w.-]+\.(?:com|org|net|ug)\b|\w+@\w+)/i.test(value)) return 'URLs and contact details are not allowed.';
    if (/\b(?:color(?:s|ed|ful)?|center(?:s|ed)?|analyz\w*|organiz\w*|favor(?:ite)?|neighbor\w*|traveling|traveled|license|defense)\b/i.test(value)) return 'Use British spelling.';
    if (/\b(?:where (?:do|did) you live|what is your (?:name|address|phone|telephone|email)|how old are you|your (?:home address|phone number|family income|medical history|date of birth)|tell .*your (?:family|parents|home))\b/i.test(value)) return 'Do not ask for personal information about a learner.';
    // A full name: two capitalised words that do not open a sentence. Role labels are often in title case
    // ("Football Club Captain"), so a role passes when one of its words names a role; "Barack Obama" does not.
    const roleWord = /\b(?:\w+(?:er|or|ist|ant|ent|person|ian|ee)|Head|Captain|Candidate|Chief|Cook|Chef|Guide|Nurse|Judge|Host|Guest|Prefect|Monitor|Member|Student|Learner|Pupil|Parent|Friend|Buyer|Seller|Secretary|Representative)\b/i;
    // The set title is a heading in title case; only the honorific check applies to it.
    const fullName = value === title ? null : roles.has(value) ? (roleWord.test(value) ? null : /\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/) : /(?<!(?:^|[.!?:])\s*)\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/;
    if (fullName?.test(value.replace(/British English/g, '')) || /\b(?:Mr|Mrs|Ms|Dr|President|Professor)\.?\s/i.test(value)) return 'Use fictional role labels, without people\'s names.';
  }
  return null;
}
export function speakingGuide(item: SpeakingItem): string {
  return ['Teacher assesses by listening. Automatic checks do not assess speech.', 'Listen for:', ...item.listenFor,
    'Proposed rubric (10 scores), not an official marking scheme:', ...item.rubric.map((c) => `${c.category} (${c.marks}): ${c.evidence}`)].join('\n');
}
