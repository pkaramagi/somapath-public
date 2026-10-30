/** A supported source-backed outcome, not a saved or pre-generated AI result. */
export const SAMPLE_LESSON = {
  objectiveId: 'UG-LS-MATH-2019-S1-T3-BUS-B',
  path: '/uganda/choose?example=profit-loss#outcome',
} as const;

export function isSampleLesson(search: string): boolean {
  return new URLSearchParams(search).get('example') === 'profit-loss';
}
