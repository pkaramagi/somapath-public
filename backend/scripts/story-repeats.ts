/**
 * Lists outcomes whose worked example and guided stories repeat a setting (same text once names,
 * places, pronouns and numbers are removed). Offline. Usage: node --import tsx scripts/story-repeats.ts
 */
import { PRACTICE_DEFINITIONS } from '@somapath/shared';
import { buildPreparedDraft } from '../src/content/registry.ts';
import { FICTIONAL_NAMES, UGANDA_PLACES } from '../src/content/characters.ts';

const template = (text: string) => [...FICTIONAL_NAMES, ...UGANDA_PLACES].reduce((result, word) => result.replaceAll(word, '_'), text)
  .replace(/\b(he|she|his|her|him)\b/gi, '_').replace(/[+\-−]?\d[\d,.]*/g, '#').replace(/\(base #\)/g, '');
for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) {
  let repeats = 0;
  for (const variation of [2, 31, 64]) {
    const draft = buildPreparedDraft({ objectiveId, objectiveText: 't', countryCode: 'UG', curriculumId: 'c', gradeOrAgeBand: 'S1', subject: 'M', topic: 't', audience: 'teacher',
      sections: { guided: 4, short: 0, extended: 0, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 'v', variation });
    const stories = [draft.guide?.context ?? '', ...(draft.activities[0]?.questions.map((question) => question.prompt) ?? [])];
    repeats += stories.length - new Set(stories.map(template)).size;
  }
  if (repeats) console.log(`${String(repeats).padStart(2)} repeats  ${objectiveId}`);
}
