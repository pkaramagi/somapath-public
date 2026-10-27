/**
 * Lists sentences that recur across the stories of one draft (worked example, guided stories and
 * extended situations), once names, places, pronouns and numbers are masked. Offline.
 * Usage: node --import tsx scripts/sentence-repeats.ts [objective-id-fragment]
 */
import { PRACTICE_DEFINITIONS } from '@somapath/shared';
import { buildPreparedDraft } from '../src/content/registry.ts';
import { FICTIONAL_NAMES, UGANDA_PLACES } from '../src/content/characters.ts';

const filter = process.argv[2] ?? '';
const mask = (text: string) => [...FICTIONAL_NAMES, ...UGANDA_PLACES].reduce((result, word) => result.replaceAll(word, '_'), text)
  .replace(/\b(he|she|his|her|him)\b/gi, '_').replace(/[+\-−]?\d[\d,.]*/g, '#').trim();
let total = 0;
for (const objectiveId of Object.keys(PRACTICE_DEFINITIONS).filter((id) => id.includes(filter))) {
  const counts = new Map<string, number>();
  for (const variation of [2, 31]) {
    const draft = buildPreparedDraft({ objectiveId, objectiveText: 't', countryCode: 'UG', curriculumId: 'c', gradeOrAgeBand: 'S', subject: 'M', topic: 't', audience: 'teacher',
      sections: { guided: 4, short: 0, extended: 2, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 'v', variation });
    const stories = [draft.guide?.context ?? '', ...draft.activities.flatMap((activity) => activity.section === 'guided' ? activity.questions.map((question) => question.prompt) : [activity.situation ?? ''])];
    const seen = new Map<string, number>();
    for (const story of stories) for (const sentence of new Set(story.split(/(?<=[.?!])\s+/).map(mask))) if (sentence.length > 30) seen.set(sentence, (seen.get(sentence) ?? 0) + 1);
    for (const [sentence, count] of seen) if (count > 1) counts.set(sentence, Math.max(counts.get(sentence) ?? 0, count));
  }
  if (counts.size) { total += counts.size; console.log(`${objectiveId}\n${[...counts].map(([sentence, count]) => `   ×${count} ${sentence.slice(0, 140)}`).join('\n')}`); }
}
console.log(`${total} repeated sentences`);
