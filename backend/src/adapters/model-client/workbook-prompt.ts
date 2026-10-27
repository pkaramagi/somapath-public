import { z } from 'zod';
import { describeQuestion, hasMethodHint, numbersInText, WORKBOOK_LIMITS, type WorkbookDraft } from '@somapath/shared';
import type { KeptPassage, WorkbookGenerationInput } from './model-client.ts';
import { ModelClientError } from './model-client.ts';

/**
 * The model rewords teaching passages only: guided stories, extended situations and
 * integration scenarios. Exam wording, maths, answers, units, structure and IDs stay in the checked plan.
 */
type PassageKind = 'guided-story' | 'extended-situation' | 'integration-scenario';
interface Passage { id: string; kind: PassageKind; text: string; context: Record<string, unknown> }

export function passagesFor(draft: WorkbookDraft): Passage[] {
  return draft.activities.flatMap((activity): Passage[] => {
    if (activity.section === 'guided') return activity.questions.map((question) => ({ id: question.id, kind: 'guided-story', text: question.prompt,
      context: { printedTaskBelowStory: describeQuestion(question) } }));
    if (activity.section === 'extended' && activity.situation) return [{ id: activity.id, kind: 'extended-situation', text: activity.situation,
      context: { linkedPartsReadOnly: activity.questions.map((question) => question.prompt) } }];
    if (activity.section === 'integration' && activity.situation) return [{ id: activity.id, kind: 'integration-scenario', text: activity.situation,
      context: { supportReadOnly: activity.integration?.support, taskReadOnly: activity.questions[0]?.prompt } }];
    return [];
  });
}

export function buildPracticeSchema(input: WorkbookGenerationInput) {
  const count = passagesFor(input.preparedDraft).length;
  return z.strictObject({ passages: z.array(z.strictObject({
    id: z.string().min(1).max(40),
    text: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxSituationLength),
  })).length(count) });
}

const RULES = [
  'Write clear Ugandan teaching passages in simple English for learners in the given class (Senior 1 to Senior 4) who may have limited English. Return only the requested JSON.',
  'Use British English spelling and usage, as in Ugandan schools (colour, metre, litre, centre, organise, practise as a verb). Use short complete sentences and familiar words. Make the meaning clearer, but keep the setting, events, reason and order of the original story. Do not turn every story into the same pattern: never start every passage the same way, and do not give everyone the same job such as trader.',
  'Keep every number exactly as written, including commas, signs and the base in brackets. Never change digits into words or words into digits. Do not add new numbers, people, places, units or facts.',
  'Keep every fictional name and place. Keep units explicit, such as shillings, kilograms, litres and bags. Keep money in shillings, written the way the original writes it ("Shs 12,000" in assessment passages, "12,000 shillings" in guided stories).',
  'Real towns are settings only. Never state a distance, bearing or direction between real places, never present invented figures as real national facts, and never mention real armed groups or violence.',
  'Never invent curriculum objectives, sources, marks or approval. Do not solve anything and do not include answers.',
  'guided-story: a friendly teaching story. It may explain a new maths word that the original explains and hint at the method. Keep the question at the end of the story. Never say whether the result is a profit or a loss, bigger or smaller, or give any answer.',
  'extended-situation and integration-scenario: these set the scene for assessment questions. Describe the situation only. Do not tell the learner which method, rule or operation to use, and do not use the words first, then, formula or add/subtract/multiply/divide.',
  `Keep each passage under ${WORKBOOK_LIMITS.maxSituationLength} characters, usually four to six sentences. Do not repeat ideas or add filler.`,
  'teacherContext, when given, describes where the learners live and what they know. Where it fits naturally, set the stories and situations in that world (local work, crops, places, activities) so learners recognise it; you may replace a town with a place from teacherContext. Keep every number, unit and name of a person; do not add numbers, people or facts the maths depends on.',
  'Preserve every passage ID exactly and return the passages in the same order. The outcome and read-only context are for understanding only. No personal learner information.',
];

export function buildWorkbookMessages(input: WorkbookGenerationInput) {
  return [
    { role: 'system', content: RULES.join('\n') },
    { role: 'user', content: JSON.stringify({ outcome: input.objectiveText, class: input.gradeOrAgeBand,
      topic: input.topic, country: input.countryCode, difficulty: input.difficulty,
      ...(input.curriculumContext ? { curriculumContext: input.curriculumContext } : {}),
      ...(input.localContext ? { teacherContext: input.localContext } : {}),
      passages: passagesFor(input.preparedDraft) }) },
  ];
}

const UNIT_WORDS = /\b(?:shs|shillings?|litres?|kilograms?|kilometres?|metres?|cm|acres?|bags?|books?|bottles?|boxes?|packets?|trays?|eggs?|chairs?|seedlings?|minutes?|hours?|years?|degrees?|floors?|points?)\b/g;
function unitKey(text: string): string {
  return [...new Set((text.toLowerCase().match(UNIT_WORDS) ?? []).map((word) => word === 'shs' ? 'shilling' : word.replace(/e?s$/, '')))].sort().join('|');
}

/**
 * The numbers a passage mentions, by value: "08:00" and "8:00" agree, and "−3" may be
 * written as "3 below zero". No number may be added or lost; repeating one is allowed.
 */
function numberSet(text: string): string {
  return [...new Set(numbersInText(text).map((value) => Math.abs(value)))].sort((a, b) => a - b).join('|');
}

/** Learners must work out which of these applies, so a passage naming both must keep both. */
const OUTCOME_PAIRS = [['profit', 'loss']] as const;
const ASKS = /\?|\b(?:find|work out|calculate|write|solve|draw|plot|make|give|state|what|how)\b/i;

/** The first rule a reworded passage breaks, or null when it keeps every fact. */
function brokenRule(passage: Passage, text: string, required: readonly string[]): string | null {
  if (numberSet(text) !== numberSet(passage.text)) return 'added or lost a number';
  if (unitKey(text) !== unitKey(passage.text)) return 'changed a unit';
  if (required.some((phrase) => !text.toLowerCase().includes(phrase.toLowerCase()))) return 'dropped a required name or place';
  const has = (source: string, word: string) => new RegExp(`\\b${word}\\b`, 'i').test(source);
  if (OUTCOME_PAIRS.some((pair) => pair.every((word) => has(passage.text, word)) && !pair.every((word) => has(text, word)))) return 'gave away whether it is a profit or a loss';
  if (passage.kind === 'guided-story' && ASKS.test(passage.text) && !ASKS.test(text)) return 'dropped the question';
  if (passage.kind !== 'guided-story' && hasMethodHint(text) && !hasMethodHint(passage.text)) return 'introduced a method hint';
  if (passage.kind === 'guided-story' && text.length > WORKBOOK_LIMITS.maxPromptLength) return 'was too long';
  return null;
}


/**
 * The first five words of a passage with names, places and numbers masked. Two reworded stories that
 * share it ("_ is a trader in _. …") have been flattened into one template.
 */
function openingPattern(text: string, phrases: readonly string[]): string {
  const masked = phrases.reduce((result, phrase) => result.replaceAll(phrase, '_'), text).replace(/\d[\d,.:]*/g, '#');
  return masked.toLowerCase().split(/\s+/).slice(0, 5).join(' ');
}

/**
 * Applies the reworded passages. A passage that breaks a rule keeps its checked, prepared wording
 * and is reported, so the teacher sees which passages the AI did not reword. Answers are never touched.
 * A reply that breaks the contract itself (shape or IDs) is rejected whole.
 */
export function applyPracticeWording(input: WorkbookGenerationInput, raw: unknown): { draft: WorkbookDraft; kept: KeptPassage[] } {
  const parsed = buildPracticeSchema(input).safeParse(raw);
  if (!parsed.success) throw new ModelClientError('malformed', `Passage wording failed its contract at ${parsed.error.issues.slice(0, 3).map((issue) => issue.path.join('.') || issue.code).join(', ')}.`);
  const passages = passagesFor(input.preparedDraft);
  const reworded = new Map<string, string>();
  const kept: KeptPassage[] = [];
  const openings = new Map<string, string>();
  passages.forEach((passage, index) => {
    const result = parsed.data.passages[index];
    if (!result || result.id !== passage.id) throw new ModelClientError('malformed', `Passage IDs did not match the checked plan at ${passage.id}.`);
    const required = input.requiredPhrases?.[passage.id] ?? [];
    // Only an opening the model made the same counts; prepared stories may share one on purpose.
    const opening = openingPattern(result.text, required); const original = openingPattern(passage.text, required);
    const flattened = openings.has(opening) && openings.get(opening) !== original;
    const rule = brokenRule(passage, result.text, required) ?? (flattened ? 'opened the same way as another story' : null);
    if (rule) kept.push({ id: passage.id, kind: passage.kind, rule });
    else { reworded.set(passage.id, result.text); openings.set(opening, original); }
  });
  const draft = { ...input.preparedDraft, activities: input.preparedDraft.activities.map((activity) => ({
    ...activity,
    ...(activity.situation && reworded.has(activity.id) ? { situation: reworded.get(activity.id) } : {}),
    questions: activity.questions.map((question) => {
      const text = reworded.get(question.id);
      return text === undefined ? question : { ...question, prompt: text };
    }),
  })) };
  return { draft, kept };
}
