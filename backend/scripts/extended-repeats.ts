/** Lists outcomes whose two extended items share a setting (masked first sentence). Offline. */
import { PRACTICE_DEFINITIONS } from '@somapath/shared';
import { buildPreparedDraft } from '../src/content/registry.ts';
import { FICTIONAL_NAMES, UGANDA_PLACES } from '../src/content/characters.ts';

const mask = (text: string) => [...FICTIONAL_NAMES, ...UGANDA_PLACES].reduce((result, word) => result.replaceAll(word, '_'), text).replace(/\b(he|she|his|her|him)\b/gi, '_').replace(/[+\-−]?\d[\d,.]*/g, '#');
const repeated: string[] = [];
for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS)) for (const variation of [2, 31, 64]) {
  const draft = buildPreparedDraft({ objectiveId, objectiveText: 't', countryCode: 'UG', curriculumId: 'c', gradeOrAgeBand: 'S', subject: 'M', topic: 't', audience: 'teacher',
    sections: { guided: 0, short: 0, extended: 2, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 'v', variation });
  const first = draft.activities.map((activity) => mask((activity.situation ?? '').split(/(?<=\.)\s/)[0] ?? ''));
  if (first[0] === first[1]) { repeated.push(objectiveId); break; }
}
console.log(`${repeated.length} outcomes repeat their extended setting:\n${repeated.join('\n')}`);
