import { describe, expect, it, vi } from 'vitest';
import { checkWorkbook, WorkbookSchema } from '@somapath/shared';
import { loadConfig } from '../../config.ts';
import { buildPreparedDraft } from '../../content/registry.ts';
import type { PracticeContext } from '../../content/types.ts';
import { acceptEnglishItems, buildEnglishMessages } from './english-authoring.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import type { WorkbookGenerationInput } from './model-client.ts';

const context: PracticeContext = {
  objectiveId: 'UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-I', objectiveText: 'use punctuation marks appropriately(k)', countryCode: 'UG',
  curriculumId: 'ug-lower-secondary-english-2019', gradeOrAgeBand: 'Senior 1', subject: 'English', topic: 'At the market',
  audience: 'teacher', sections: { guided: 1, short: 2, extended: 1, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 'test', variation: 3,
};
const input: WorkbookGenerationInput = { ...context, preparedDraft: buildPreparedDraft(context) };

const good = {
  short: [
    { id: 'short-q1', source: 'kato sells maize beans and rice at the market in lira', answers: ['Kato sells maize, beans and rice at the market in Lira.'], note: 'Capital letters for the name and town; commas in the list.' },
    { id: 'short-q2', source: 'what time does the bus to arua leave', answers: ['What time does the bus to Arua leave?'], note: 'A question ends with a question mark.' },
  ],
  writing: [{ id: 'extended-1', title: 'A visit to Owino Market', situation: 'Your class is making a booklet about markets in Uganda for learners in Senior One. Each learner will describe one visit to a busy market, so that new learners know what to expect there.', task: 'Write a short description of a visit to a market.',
    requiredContent: ['the name of the market and the town', 'three things you saw, as a list', 'one question you asked a trader'], words: [80, 120] as [number, number] }],
};

describe('Muse-written English items', () => {
  it('asks for original items with the punctuation rules, and never for answers inside the prompt', () => {
    const prompt = JSON.stringify(buildEnglishMessages(input));
    for (const rule of ['ORIGINAL', 'NO punctuation marks', 'exactly the same words in the same order', 'gender-neutral job titles']) expect(prompt).toContain(rule);
  });

  it('accepts checked items, marks them as written by Muse, and keeps the workbook valid', () => {
    const { draft, kept, authored } = acceptEnglishItems(input, good);
    expect(kept).toEqual([]);
    expect(authored).toEqual(['short', 'extended-1']);
    const short = draft.activities.find((activity) => activity.section === 'short');
    expect(short?.questions[0]?.prompt).toContain('kato sells maize beans and rice');
    expect(short?.questions[0]?.kind === 'open' && short.questions[0].assessmentGuide).toContain('Kato sells maize, beans and rice at the market in Lira.');
    const workbook = WorkbookSchema.parse({ ...draft, id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId: context.objectiveId, countryCode: 'UG', audience: 'teacher',
      difficulty: 'medium', language: 'en', provider: 'meta', promptVersion: 'test', generatedAt: '2026-10-27T10:00:00Z' });
    expect(checkWorkbook(workbook, context.objectiveId).filter((issue) => issue.severity === 'error')).toEqual([]);
  });

  it.each([
    ['changes a word', (raw: typeof good) => { raw.short[0]!.answers = ['Kato sells maize, beans and rice at the market in Gulu.']; }, 'short-q1', 'an answer changes, adds or removes words'],
    ['punctuates the source', (raw: typeof good) => { raw.short[1]!.source = 'What time does the bus to Arua leave?'; }, 'short-q2', 'the sentence to punctuate already has punctuation'],
    ['uses a gendered title', (raw: typeof good) => { raw.short[0]!.source = 'the chairman sells maize beans and rice at the market'; raw.short[0]!.answers = ['The chairman sells maize, beans and rice at the market.']; }, 'short-q1', 'used a gendered job title'],
    ['asks for too many words', (raw: typeof good) => { raw.writing[0]!.words = [80, 400]; }, 'extended-1', 'the word range must lie within 80–250 words'],
  ])('keeps the prepared item when Muse %s', (_name, change, id, rule) => {
    const raw = structuredClone(good); change(raw);
    expect(acceptEnglishItems(input, raw).kept).toEqual([expect.objectContaining({ id, rule })]);
  });

  it('makes one Muse request for English and rewords nothing', async () => {
    const config = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live' }).model;
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(good) } }] })));
    const result = await createMetaModelClient(config, { fetch }).generateWorkbookDraft(input);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body)).response_format.json_schema.name).toBe('english_items');
    expect(result.meta.authored).toEqual(['short', 'extended-1']);
  });

  it('keeps every prepared item, labelled, when the English reply is unusable, so the draft still arrives', async () => {
    const config = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live' }).model;
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: '{}' } }] })));
    const result = await createMetaModelClient(config, { fetch }).generateWorkbookDraft(input);
    expect(result.raw).toEqual(input.preparedDraft);
    expect(result.meta.kept?.map((item) => item.id)).toEqual(['short-q1', 'short-q2', 'extended-1']);
    expect(result.meta.kept?.[0]?.rule).toBe("Muse's item reply was unusable (malformed)");
  });
});
