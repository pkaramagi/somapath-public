import { describe, expect, it, vi } from 'vitest';
import { checkWorkbook, WorkbookDraftSchema, WorkbookSchema } from '@somapath/shared';
import { loadConfig } from '../../config.ts';
import { buildPreparedDraft } from '../../content/registry.ts';
import { UGANDA_PLACES } from '../../content/characters.ts';
import type { PracticeContext } from '../../content/types.ts';
import { acceptAuthoredItems, authoringSchemaFor, buildAuthoringMessages } from './item-authoring.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import { passagesFor } from './workbook-prompt.ts';
import type { WorkbookGenerationInput } from './model-client.ts';

const context: PracticeContext = {
  objectiveId: 'UG-LS-MATH-2019-S3-T2-BUS3-E', objectiveText: 'understand and calculate hire purchase. (u)', countryCode: 'UG',
  curriculumId: 'ug-lower-secondary-mathematics-2019', gradeOrAgeBand: 'Senior 3', subject: 'Mathematics', topic: 'Business mathematics',
  audience: 'teacher', sections: { guided: 1, short: 0, extended: 1, integration: false }, difficulty: 'medium', language: 'en', promptVersion: 'test', variation: 4,
};
const input: WorkbookGenerationInput = { ...context, preparedDraft: buildPreparedDraft(context), placeNames: UGANDA_PLACES };

/** A Muse-style item: a motorcycle bought on hire purchase, with a budget the total exceeds. */
function item(overrides: Record<string, unknown> = {}, decision: Record<string, unknown> = {}) {
  return {
    id: 'extended-1', title: 'A motorcycle for the boda boda stage',
    situation: 'Okello rides a boda boda in Lira. A shop sells a motorcycle for a cash price of Shs 6,000,000. On hire purchase, Okello pays a deposit of 20% and then 12 monthly instalments of Shs 450,000. Okello has planned to spend at most Shs 6,600,000 on the motorcycle and must decide whether hire purchase fits this plan.',
    parts: [{ prompt: 'Calculate the hire purchase price of the motorcycle.', task: { skill: 'hire-purchase', cashPrice: 6_000_000, depositPercent: 20, count: 12, plan: 'instalments', instalment: 450_000, interestRate: 0, ask: 'total' } }],
    decision: { prompt: 'Advise Okello whether to buy the motorcycle on hire purchase. Support your advice with calculations.', part: 1, comparison: 'at-most', threshold: 6_600_000, unit: 'shillings',
      ifMet: 'hire purchase fits the plan.', ifNotMet: 'Okello should not buy on hire purchase, or should save for the cash price.', ...decision },
    ...overrides,
  };
}

describe('Muse-written extended items', () => {

  it.each(['easier', 'harder'] as const)('adds %s guidance while retaining every safety rule', (adjust) => {
    const base = buildAuthoringMessages(input)[0]?.content ?? '';
    const adjusted = buildAuthoringMessages({ ...input, adjust })[0]?.content ?? '';
    expect(adjusted).toContain(base);
    expect(adjusted).toContain(adjust === 'easier' ? 'at most two parts' : 'one more linked part');
  });

  it('uses the outcome skill schema and sends the prepared item only as an example', () => {
    expect(authoringSchemaFor(context.objectiveId)?.shape.skill.value).toBe('hire-purchase');
    expect(authoringSchemaFor('UG-LS-MATH-2019-S1-T2-CONST-A')).toBeNull();
    const prompt = JSON.stringify(buildAuthoringMessages(input));
    for (const rule of ['ends with a sentence saying what the person does not know or must decide', 'at least 10% away', 'never give a distance, bearing or direction between real places', 'never write answers']) expect(prompt).toContain(rule);
    expect(prompt).toContain('exampleOnly');
  });

  it('accepts a checked item: the studio calculates the answer and writes the decision guide', () => {
    const plan = item({ situation: item().situation.replace('6,600,000', '7,500,000') }, { threshold: 7_500_000 });
    const result = acceptAuthoredItems(input, { items: [plan] });
    expect(result.rejected).toEqual([]);
    const activity = result.activities.get('extended-1');
    // Deposit 1,200,000 + 12 × 450,000 = 6,600,000, calculated here; Muse never supplies the answer.
    const answer = activity?.questions[0]?.kind === 'math-task' ? activity.questions[0].expectedAnswer : '';
    expect(answer.replace(/\D/g, '')).toBe('6600000');
    const decision = activity?.questions.at(-1);
    expect(decision?.kind === 'open' && decision.assessmentGuide).toContain('6,600,000 is at most 7,500,000. Advice: Hire purchase fits the plan.');
  });

  it('refuses an item whose decision is too close to call, then accepts one with a clear margin', () => {
    expect(acceptAuthoredItems(input, { items: [item()] }).rejected).toEqual([{ id: 'extended-1', rule: 'the decision is too close to call' }]);
    const clear = item({ situation: item().situation.replace('6,600,000', '6,000,000') }, { threshold: 6_000_000 });
    const result = acceptAuthoredItems(input, { items: [clear] });
    expect(result.rejected).toEqual([]);
    const activity = result.activities.get('extended-1');
    const decision = activity?.questions.at(-1);
    expect(decision?.kind === 'open' && decision.assessmentGuide).toContain('is not at most 6,000,000. Advice: Okello should not buy on hire purchase');
    expect(activity?.facts).toEqual(expect.arrayContaining([6_000_000, 450_000]));
    const workbook = WorkbookSchema.parse({ ...input.preparedDraft, activities: input.preparedDraft.activities.map((candidate) => activity && candidate.id === activity.id ? activity : candidate),
      id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId: context.objectiveId, countryCode: 'UG', audience: 'teacher', difficulty: 'medium', language: 'en', provider: 'meta', promptVersion: 'test', generatedAt: '2026-10-27T10:00:00Z' });
    expect(checkWorkbook(workbook, context.objectiveId).filter((issue) => issue.severity === 'error')).toEqual([]);
  });

  it.each([
    ['a missing number', { situation: item().situation.replace('12 monthly', 'monthly') }, {}, 'a part uses a number the situation does not give'],
    ['a method hint', { situation: `${item().situation} First find the deposit.` }, {}, 'told the learner the method'],
    ['no decision', {}, { prompt: 'Write the hire purchase price in words, as a cheque.' }, 'the last part is not a decision'],
    ['a missing threshold', { situation: item().situation.replace('6,600,000', '6,000,000') }, { threshold: 5_000_000 }, 'the threshold is not in the situation'],
    ['a gendered title', { situation: item().situation.replace('rides a boda boda', 'is a businessman') }, {}, 'used a gendered job title'],
    ['an answer stated in the situation', { situation: `${item().situation.replace('6,600,000', '6,000,000')} The shop says Okello will pay Shs 6,600,000 in total.` }, { threshold: 6_000_000 }, 'the situation states the answer to a part'],
    ['a command written as a question', { parts: [{ ...item().parts[0], prompt: 'Calculate the hire purchase price of the motorcycle?' }] }, { threshold: 6_000_000 }, 'a command ends with a question mark'],
    ['directions between real towns', { situation: `${item().situation} Gulu is 100 km north of Lira.` }, { threshold: 6_000_000 }, 'gave directions between real places'],
  ])('refuses an item with %s and keeps the prepared item', (_name, overrides, decision, rule) => {
    expect(acceptAuthoredItems(input, { items: [item(overrides, decision)] }).rejected).toEqual([{ id: 'extended-1', rule }]);
  });

  it('rejects the whole reply when it breaks the contract (wrong skill or ID)', () => {
    expect(() => acceptAuthoredItems(input, { items: [item({ parts: [{ prompt: 'Find the value after two years.', task: { skill: 'depreciation', value: 900_000, rate: 10, years: 2, direction: 'depreciation', ask: 'value' } }] })] })).toThrow();
    expect(() => acceptAuthoredItems(input, { items: [item({ id: 'extended-9' })] })).toThrow();
  });

  it('asks Muse for the item and the rewording in parallel, and marks the item as written by Muse', async () => {
    const clear = item({ situation: item().situation.replace('6,600,000', '6,000,000') }, { threshold: 6_000_000 });
    const config = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live' }).model;
    const reply = (content: unknown) => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(content) } }] }));
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async (_url, options) => {
      const body = JSON.parse(String(options?.body)) as { response_format: { json_schema: { name: string } } };
      if (body.response_format.json_schema.name === 'extended_items') return reply({ items: [clear] });
      const rewordable = { ...input.preparedDraft, activities: input.preparedDraft.activities.filter((activity) => activity.section !== 'extended') };
      return reply({ passages: passagesFor(rewordable).map((passage) => ({ id: passage.id, text: passage.text })) });
    });
    const result = await createMetaModelClient(config, { fetch }).generateWorkbookDraft(input);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(result.meta.authored).toEqual(['extended-1']);
    expect(WorkbookDraftSchema.parse(result.raw).activities.find((activity) => activity.id === 'extended-1')?.title).toBe('A motorcycle for the boda boda stage');
  });

  it('keeps the prepared extended item, labelled, when the item reply is unusable', async () => {
    const config = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live' }).model;
    const reply = (content: unknown) => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(content) } }] }));
    const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async (_url, options) => {
      const body = JSON.parse(String(options?.body)) as { response_format: { json_schema: { name: string } } };
      if (body.response_format.json_schema.name === 'extended_items') return reply({ items: [] });
      const rewordable = { ...input.preparedDraft, activities: input.preparedDraft.activities.filter((activity) => activity.section !== 'extended') };
      return reply({ passages: passagesFor(rewordable).map((passage) => ({ id: passage.id, text: passage.text })) });
    });
    const result = await createMetaModelClient(config, { fetch }).generateWorkbookDraft(input);
    expect(result.meta.authored).toEqual([]);
    expect(result.meta.kept).toContainEqual(expect.objectContaining({ id: 'extended-1', rule: "Muse's item reply was unusable (malformed)" }));
  });
});
