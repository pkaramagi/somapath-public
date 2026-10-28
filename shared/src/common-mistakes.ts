import { z } from 'zod';
import { calculateMathTask, greatestCommonFactor, type MathTask } from './math-tasks.ts';

/** A diagnostic possibility, not evidence of a particular learner's thinking. */
export const MISTAKE_NOTES = {
  'percent-no-hundred': 'The learner multiplied without dividing by one hundred. Ask them what percent means.',
  'percent-divided': 'The learner divided by the percentage. Ask them to find the fraction of the whole instead.',
  'sequence-extra-step': 'The learner counted an extra increase. Ask them how many increases reach the requested term.',
  'sequence-no-first': 'The learner omitted the first term. Ask them to start there before counting increases.',
  'angle-full-turn': 'The learner used a full turn instead of the angle sum of a triangle. Ask them to recall that sum.',
  'angle-added': 'The learner added the known angles but did not find the remaining angle. Ask what is still missing.',
  'algebra-added': 'The learner added the coefficient to the value. Remind them that a coefficient multiplies the letter.',
  'algebra-constant': 'The learner omitted the constant. Ask them to check every term in the expression.',
  'algebra-no-subtract': 'The learner divided before removing the constant. Ask them to undo addition on both sides first.',
  'algebra-wrong-sign': 'The learner moved the constant with the wrong sign. Ask them to use the same operation on both sides.',
  'factor-swapped': 'The learner confused a common factor with a common multiple. Ask which kind the question needs.',
  'factor-product': 'The learner multiplied the two numbers without checking common factors. Ask them to list factors first.',
} as const;
export const MistakeCodeSchema = z.enum(Object.keys(MISTAKE_NOTES) as [keyof typeof MISTAKE_NOTES, ...(keyof typeof MISTAKE_NOTES)[]]);
export const MistakeSchema = z.strictObject({
  code: MistakeCodeSchema, wrongAnswer: z.string().min(1).max(100),
  note: z.string().min(1).max(200), origin: z.enum(['muse', 'prepared']),
});
export type CommonMistake = z.infer<typeof MistakeSchema>;
export type MistakePattern = Pick<CommonMistake, 'code' | 'wrongAnswer'>;
type Candidate = [CommonMistake['code'], number];

function percentageMistakes(task: Extract<MathTask, { skill: 'percentage-amount' }>): Candidate[] {
  return [['percent-no-hundred', task.amount * task.percent], ['percent-divided', task.amount / task.percent]];
}
function sequenceMistakes(task: Extract<MathTask, { skill: 'sequence-term' }>): Candidate[] {
  return [['sequence-extra-step', task.first + task.position * task.step], ['sequence-no-first', (task.position - 1) * task.step]];
}
function angleMistakes(task: Extract<MathTask, { skill: 'missing-angle' }>): Candidate[] {
  return [['angle-full-turn', 360 - task.first - task.second], ['angle-added', task.first + task.second]];
}
function algebraMistakes(task: Extract<MathTask, { skill: 'algebra' }>): Candidate[] {
  const total = task.coefficient * task.value + task.constant;
  return task.operation === 'evaluate'
    ? [['algebra-added', task.coefficient + task.value + task.constant], ['algebra-constant', task.coefficient * task.value]]
    : [['algebra-no-subtract', total / task.coefficient], ['algebra-wrong-sign', (total + task.constant) / task.coefficient]];
}
function factorMistakes(task: Extract<MathTask, { skill: 'common-factor' }>): Candidate[] {
  const hcf = greatestCommonFactor(...task.values);
  return [['factor-swapped', task.operation === 'hcf' ? task.values[0] * task.values[1] / hcf : hcf],
    ['factor-product', task.values[0] * task.values[1]]];
}

/** Only exact, finite diagnostic values that differ numerically from the calculated answer. */
export function commonMistakes(task: MathTask): MistakePattern[] {
  const result = calculateMathTask(task);
  if (!result.ok) return [];
  const candidates = task.skill === 'percentage-amount' ? percentageMistakes(task)
    : task.skill === 'sequence-term' ? sequenceMistakes(task)
      : task.skill === 'missing-angle' ? angleMistakes(task)
        : task.skill === 'algebra' ? algebraMistakes(task)
          : task.skill === 'common-factor' ? factorMistakes(task) : [];
  const seen = new Set<string>();
  return candidates.flatMap(([code, value]) => {
    // Avoid approximate recurring decimals as diagnostic answers.
    if (!Number.isFinite(value) || Math.abs(value * 1e6 - Math.round(value * 1e6)) > 1e-7 || value === Number(result.answer)) return [];
    const wrongAnswer = String(value);
    if (seen.has(wrongAnswer)) return [];
    seen.add(wrongAnswer);
    return [{ code, wrongAnswer }];
  });
}

function answerTokens(text: string): string[] {
  return Array.from(text.matchAll(/[+-]?\d[\d,]*(?:\.\d+)?/g), (match) => match[0]);
}

/** The model only explains an already computed slip; rejected notes visibly retain prepared provenance. */
export function checkedMistakeNote(pattern: MistakePattern, correct: string, proposed: unknown): CommonMistake {
  const valid = typeof proposed === 'string' && proposed.length <= 200 && proposed.trim().length > 0
    && answerTokens(proposed).some((value) => value === pattern.wrongAnswer)
    && !answerTokens(proposed).some((value) => Number(value.replaceAll(',', '')) === Number(correct))
    && !/(?:\b[a-z][a-z0-9+.-]*:\/\/|www\.|\b(?:[a-z0-9-]+\.)+[a-z]{2,}\b|<[^>]+>)/i.test(proposed)
    && !/\b(?:color|center|meter|organize|analyze|neighbor|recognize|behavior)\b/i.test(proposed);
  return { ...pattern, note: valid ? proposed : MISTAKE_NOTES[pattern.code], origin: valid ? 'muse' : 'prepared' };
}
