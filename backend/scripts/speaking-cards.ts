/**
 * Asks Muse (live, paid) for one speaking-card set per outcome, so the lead can review them for the
 * speaking bank. Each raw Muse reply is saved beside the output, so a refused set can be re-checked
 * offline after a check is corrected, with no new call. Never prints the key.
 * Live:    node --use-system-ca --import tsx scripts/speaking-cards.ts <out-dir> <objective-id>...
 * Offline: node --import tsx scripts/speaking-cards.ts --recheck <out-dir>
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { englishPractice, speakingProblem, WorkbookDraftSchema, type SpeakingItem } from '@somapath/shared';
import { loadServerConfig } from '../src/config.ts';
import { loadJsonCurriculumRepository } from '../src/adapters/curriculum/json-curriculum-repository.ts';
import { createMetaModelClient } from '../src/adapters/model-client/meta-model-client.ts';
import { speakingActivity } from '../src/content/english/builder.ts';
import { speakingFixture } from '../../shared/src/speaking-fixture.test-data.ts';

const args = process.argv.slice(2);
const recheck = args[0] === '--recheck';
const [dir, ...ids] = recheck ? args.slice(1) : args;
if (!dir || (!recheck && !ids.length)) throw new Error('Usage: speaking-cards.ts <out-dir> <objective-id>... | --recheck <out-dir>');
mkdirSync(dir, { recursive: true });

/** The extended item as Muse wrote it, from a saved chat-completion reply. */
function museItem(file: string): (SpeakingItem & { id: string; title: string }) | undefined {
  const reply = JSON.parse(readFileSync(file, 'utf8')) as { choices?: { message?: { content?: string } }[] };
  const content = JSON.parse(reply.choices?.[0]?.message?.content ?? '{}') as { writing?: unknown[]; extended?: unknown[] };
  return (content.writing ?? content.extended)?.[0] as (SpeakingItem & { id: string; title: string }) | undefined;
}

if (recheck) {
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.raw.json'))) {
    const item = museItem(join(dir, file));
    if (!item) { console.log(`${file}: no item found`); continue; }
    const { id: _id, title, ...cards } = item;
    console.log(`${file}: ${speakingProblem(cards, title) ?? 'passes'}`);
  }
} else {
  const config = loadServerConfig();
  if (config.model.provider !== 'meta') throw new Error('Set MODEL_PROVIDER=meta for a live run.');
  const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
  let current = '';
  const client = createMetaModelClient(config.model, { fetch: async (input, init) => {
    const response = await globalThis.fetch(input, init);
    writeFileSync(join(dir, `${current}.raw.json`), await response.clone().text());
    return response;
  } });
  for (const objectiveId of ids) {
    current = objectiveId;
    const objective = await curriculum.findObjective(objectiveId);
    if (!objective || englishPractice(objectiveId)?.kind !== 'speaking') { console.log(`${objectiveId}: not a mapped speaking outcome`); continue; }
    const preparedDraft = WorkbookDraftSchema.parse({ title: 'Speaking cards', activities: [speakingActivity(speakingFixture(), 'extended-1', 'Test speaking cards only')] });
    const started = Date.now();
    try {
      const draft = await client.generateWorkbookDraft({
        objectiveId, objectiveText: objective.objectiveText, countryCode: 'UG', curriculumId: objective.curriculumId, gradeOrAgeBand: objective.gradeOrAgeBand,
        subject: objective.subject, topic: objective.topic, audience: 'teacher', sections: { guided: 0, short: 0, extended: 1, integration: false },
        difficulty: 'medium', language: 'en', promptVersion: 'speaking-bank-review', preparedDraft,
      });
      const kept = draft.meta.kept ?? [];
      console.log(`${objectiveId}: ${Date.now() - started} ms; ${kept.length ? `refused (${kept.map((k) => k.rule).join('; ')})` : 'accepted'}`);
    } catch (error) {
      console.log(`${objectiveId}: failed after ${Date.now() - started} ms (${error instanceof Error && 'kind' in error ? String(error.kind) : 'error'})`);
    }
  }
}
