import { expect, it, vi } from 'vitest';
import { checkWorkbook } from '@somapath/shared';
import { speakingFixture, SPEAKING_TEST_OUTCOME } from '../../../../shared/src/speaking-fixture.test-data.ts';
import { speakingWorkbookFixture } from '../../content/english/speaking-fixture.test-data.ts';
import { acceptEnglishItems, buildEnglishSchema, buildEnglishMessages } from './english-authoring.ts';
import { buildEnglishDraft } from '../../content/english/builder.ts';
import { ENGLISH_SPEAKING_BANK } from '../../content/english/bank.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import { loadConfig } from '../../config.ts';
import type { WorkbookGenerationInput } from './model-client.ts';
const workbook = speakingWorkbookFixture();
const input: WorkbookGenerationInput = { objectiveId: SPEAKING_TEST_OUTCOME, objectiveText: 'Test outcome only', countryCode: 'UG',
  curriculumId: 'ug-lower-secondary-english-2019', gradeOrAgeBand: 'Senior 1', subject: 'English', topic: 'Test topic', audience: 'teacher',
  sections: { guided: 0, short: 0, extended: 1, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 'test',
  preparedDraft: { title: workbook.title, activities: workbook.activities } };
const response = () => ({ short: [], writing: [{ id: 'extended-1', title: 'Test speaking cards only', ...speakingFixture() }] });
it('reports a speaking outcome without a reviewed set as unavailable, without a model request', () => {
  expect(ENGLISH_SPEAKING_BANK[input.objectiveId]).toBeUndefined();
  expect(() => buildEnglishDraft(input)).toThrow('not yet available');
});
it('accepts checked Muse speaking data, marks it authored and keeps teacher assessment explicit', () => {
  expect(buildEnglishSchema(input).safeParse(response()).success).toBe(true);
  expect(JSON.stringify(buildEnglishMessages(input))).toContain('No real people or personal questions');
  const result = acceptEnglishItems(input, response());
  expect(result.kept).toEqual([]); expect(result.authored).toEqual(['extended-1']);
  expect(checkWorkbook({ ...workbook, ...result.draft }, SPEAKING_TEST_OUTCOME).filter((issue) => issue.severity === 'error')).toEqual([]);
});
it('keeps the prepared fixture and reason when a Muse card fails', () => {
  const raw = response(); raw.writing[0]!.cards[0]!.prompts[0] = 'Where do you live?';
  const result = acceptEnglishItems(input, raw);
  expect(result.draft.activities).toEqual(input.preparedDraft.activities);
  expect(result.kept).toContainEqual(expect.objectContaining({ id: 'extended-1', rule: 'Do not ask for personal information about a learner.' }));
});
it('rejects wrong IDs and extra model fields', () => {
  const raw = response(); raw.writing[0]!.id = 'invented'; expect(() => acceptEnglishItems(input, raw)).toThrow('IDs');
  expect(() => acceptEnglishItems(input, { ...response(), outcome: 'invented' })).toThrow();
});
it('uses the existing Meta structured transport with a fake fetch only', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(response()) } }] })));
  const client = createMetaModelClient(loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live' }).model, { fetch });
  const result = await client.generateWorkbookDraft(input);
  expect(result.meta.authored).toEqual(['extended-1']);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toMatchObject({ response_format: { type: 'json_schema' } });
});
