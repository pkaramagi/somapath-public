import { expect, it, vi } from 'vitest';
import { preparedLessonPlan } from '@somapath/shared';
import { makeWorkbook } from '../../../../shared/src/lesson-plan-fixture.test-data.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import { loadConfig } from '../../config.ts';
const config = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live', MODEL_MAX_RETRIES: '2' }).model;
it('requests bounded structured lesson text with minimal reasoning', async () => {
  const workbook = makeWorkbook('meta'); const plan = preparedLessonPlan(workbook);
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(plan) } }] })));
  expect(await createMetaModelClient(config, { fetch }).draftLessonPlan(workbook)).toEqual(plan);
  const body = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body));
  expect(body).toMatchObject({ reasoning_effort: 'minimal', max_completion_tokens: 1800, response_format: { type: 'json_schema', json_schema: { name: 'lesson_plan' } } });
});
it('does not retry lesson drafting even when workbook retries are configured', async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('{}', { status: 503 }));
  await expect(createMetaModelClient(config, { fetch }).draftLessonPlan(makeWorkbook('meta'))).rejects.toMatchObject({ kind: 'unavailable' });
  expect(fetch).toHaveBeenCalledTimes(1);
});
