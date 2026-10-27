import { calculateMathTask, type MathTask } from '@somapath/shared';
import type { Character } from './characters.ts';
import type { QuestionBody } from './types.ts';

/** Shared helpers for the Senior 2 builders. */
export const task = (value: MathTask): QuestionBody => ({ kind: 'math-task', task: value });
export const open = (assessmentGuide: string): QuestionBody => ({ kind: 'open', assessmentGuide });
export const fmt = (value: number) => value.toLocaleString('en-UG');
export const he = (person: Character) => person.he.charAt(0).toUpperCase() + person.he.slice(1);
export type Setting = (person: Character, place: string) => string;

/** Draws random task data until the calculation accepts it, so every item has an exact answer. */
export function checked<T extends MathTask>(make: () => T): T {
  for (let attempt = 0; attempt < 80; attempt++) {
    const value = make();
    if (calculateMathTask(value).ok) return value;
  }
  throw new Error('Could not prepare a checked Senior 2 task.');
}
/** The answer the shared calculation gives, for teacher guides in extended items. */
export function answerOf(value: MathTask): string {
  const result = calculateMathTask(value);
  if (!result.ok) throw new Error(result.error);
  return result.answer;
}
