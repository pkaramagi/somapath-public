import { SpeakingItemSchema, SPEAKING_RUBRIC } from './speaking.ts';
export const SPEAKING_TEST_OUTCOME = 'UG-LS-ENG-2019-S1-T1-PERSONAL-LIFE-AND-FAMILY-C';
export function speakingFixture(count = 6) {
  return SpeakingItemSchema.parse({ kind: 'speaking', cards: Array.from({ length: count }, (_, i) => ({ role: `Test role ${String.fromCharCode(65 + i)}`,
    situation: 'This is a test situation.', prompts: ['What is the test question?', 'This is another test prompt.', 'What is the final test question?'],
    phrases: ['Test phrase one', 'Test phrase two'] })),
    listenFor: ['Test listening criterion one.', 'Test listening criterion two.', 'Test listening criterion three.'],
    rubric: SPEAKING_RUBRIC.map((c) => ({ ...c, evidence: 'Test rubric evidence only.' })) });
}
