import { z } from 'zod';
import { REVIEW_ISSUE_TYPES, type AnalysePaperRequest, type PaperItem, type ReviewWordingRequest, type WordingIssue } from '@somapath/shared';

/** A verified outcome the model may choose from. The model never sees or invents anything else. */
export interface OutcomeCandidate { id: string; grade: string; topic: string; label: string; text: string }
export interface AnalysePaperInput { file: AnalysePaperRequest['file']; candidates: readonly OutcomeCandidate[] }

/* ---------- past paper → outcomes ---------- */

const PAPER_RULES = [
  'You help a Ugandan secondary school mathematics teacher plan practice. The teacher has photographed or scanned an exam or exercise page they are allowed to use.',
  'List each question or numbered part on the page, in order. For each, give its label as printed (such as "3", "4(b)" or "Item 2"), and a short summary of what it asks in your own words, under 30 words. Do not copy the question word for word.',
  'Never write any person\'s name, school name, candidate number or handwriting answers. If the page shows learners\' answers, ignore them.',
  'Choose the single best matching learning outcome ID from the candidate list, or "none" if no candidate fits. Use only IDs from the list. Do not solve the questions.',
  'Confidence: "high" when the question clearly practises that outcome, "medium" when it partly does, "low" when it is a guess.',
  'Give a short reason for each choice, under 25 words. Return only the requested JSON.',
];

export function paperSchema(candidates: readonly OutcomeCandidate[]) {
  const ids = candidates.map((candidate) => candidate.id);
  return z.strictObject({
    items: z.array(z.strictObject({
      label: z.string().min(1).max(16),
      summary: z.string().min(1).max(240),
      outcomeId: z.enum(['none', ...ids] as [string, ...string[]]),
      confidence: z.enum(['high', 'medium', 'low']),
      reason: z.string().min(1).max(240),
    })).max(40),
  });
}

export function paperMessages(input: AnalysePaperInput) {
  const filePart = input.file.mediaType === 'application/pdf'
    ? { type: 'file', file: { filename: input.file.name.replace(/[^\w.-]/g, '_') || 'paper.pdf', file_data: `data:application/pdf;base64,${input.file.data}` } }
    : { type: 'image_url', image_url: { url: `data:${input.file.mediaType};base64,${input.file.data}` } };
  const list = input.candidates.map((candidate) => `${candidate.id} | ${candidate.grade} | ${candidate.topic} | ${candidate.label} | ${candidate.text}`).join('\n');
  return [
    { role: 'system', content: PAPER_RULES.join('\n') },
    { role: 'user', content: [{ type: 'text', text: `Candidate outcomes (ID | class | topic | practice | syllabus wording):\n${list}\n\nRead the attached page and map each question.` }, filePart] },
  ];
}

/** Keeps only well-formed items; "none" becomes null. Names are not allowed through. */
export function acceptPaperItems(raw: unknown, candidates: readonly OutcomeCandidate[]): PaperItem[] {
  const parsed = paperSchema(candidates).parse(raw);
  return parsed.items.map((item) => ({ ...item, outcomeId: item.outcomeId === 'none' ? null : item.outcomeId }));
}

/* ---------- review wording ---------- */

const REVIEW_RULES = [
  'You review teaching passages in a printable mathematics workbook for Ugandan secondary school learners, many of whom have limited English. A teacher will read your notes and decide what to change.',
  'Ugandan schools use British English: suggest British spelling and usage (colour, metre, centre, organise, practise as a verb), and flag American spellings as grammar issues.',
  'Look for: sentences that are unclear, too long or hard to follow; difficult or unexplained vocabulary; settings that are unrealistic or culturally unsuitable for Uganda; ambiguous questions; grammar mistakes.',
  'For each problem, quote the exact words from the passage (copy them exactly, at most 20 words), give a short suggested rewrite of just that part, and explain why in under 25 words.',
  'Never change, add or remove any number, unit, name or place in a suggestion. Never solve the mathematics. If a passage is fine, report nothing for it.',
  `Issue types: ${REVIEW_ISSUE_TYPES.join(', ')}. Return at most 3 issues per passage, the most useful first. Return only the requested JSON.`,
];

export const reviewSchema = z.strictObject({
  issues: z.array(z.strictObject({
    passageId: z.string().min(1).max(60),
    type: z.enum(REVIEW_ISSUE_TYPES),
    quote: z.string().min(1).max(300),
    suggestion: z.string().min(1).max(300),
    explanation: z.string().min(1).max(300),
  })).max(60),
});

export function reviewMessages(input: ReviewWordingRequest) {
  return [
    { role: 'system', content: REVIEW_RULES.join('\n') },
    { role: 'user', content: JSON.stringify({ class: input.grade, passages: input.passages }) },
  ];
}

const numbers = (text: string) => (text.match(/\d[\d,.]*/g) ?? []).map((value) => value.replace(/,/g, '')).sort().join('|');
/**
 * Keeps an issue only when its quote really is in that passage and its suggestion keeps the
 * quote's numbers. Suggestions are never applied automatically.
 */
export function acceptReviewIssues(raw: unknown, input: ReviewWordingRequest): WordingIssue[] {
  const byId = new Map(input.passages.map((passage) => [passage.id, passage.text]));
  return reviewSchema.parse(raw).issues.filter((issue) => {
    const text = byId.get(issue.passageId);
    return text !== undefined && text.includes(issue.quote) && numbers(issue.quote) === numbers(issue.suggestion);
  });
}

/** Deterministic demo review: flags long sentences only, and says so. */
export function demoReview(input: ReviewWordingRequest): WordingIssue[] {
  return input.passages.flatMap((passage) => passage.text.split(/(?<=[.?!])\s+/).filter((sentence) => sentence.split(/\s+/).length > 28).slice(0, 1)
    .map((sentence) => ({ passageId: passage.id, type: 'too-long' as const, quote: sentence, suggestion: sentence, explanation: 'Demo check: this sentence has more than 28 words. Consider splitting it. (Muse review runs in AI mode.)' })));
}
