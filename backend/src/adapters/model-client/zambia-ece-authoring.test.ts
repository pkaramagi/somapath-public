import { describe, expect, it, vi } from 'vitest';
import { checkZambiaEcePack } from '@somapath/shared';
import { loadConfig } from '../../config.ts';
import { buildPreparedZambiaEcePack } from '../../content/zambia-ece/builder.ts';
import { ZAMBIA_ECE_STARTER_RECORD, findZambiaEceRecord } from '../../content/zambia-ece/bank.ts';
import { generateZambiaEcePack } from '../../services/generate-zambia-ece-pack.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import { createMockModelClient } from './mock-model-client.ts';
import { ModelClientError, type ModelClient, type ZambiaEceGenerationInput } from './model-client.ts';
import {
  acceptZambiaEceMuseResponse,
  buildZambiaEceMuseMessages,
  buildZambiaEceMuseResponseSchema,
} from './zambia-ece-authoring.ts';

const input: ZambiaEceGenerationInput = { catalogue: ZAMBIA_ECE_STARTER_RECORD, preparedPack: buildPreparedZambiaEcePack() };

function response(overrides: Record<string, unknown> = {}) {
  return {
    scene: {
      place: 'Mongu',
      characters: ['Mwansa', 'Luyando'],
      objectIconKey: 'mango-outline',
      countGroups: [
        { shownCount: 1, choices: [1, 2, 3] },
        { shownCount: 3, choices: [2, 3, 4] },
        { shownCount: 5, choices: [4, 5, 1] },
      ],
    },
    story: 'Mwansa and Luyando count mangoes in Mongu. They touch each mango once. They help every group match its numeral.',
    prompts: [
      { slotId: 'prompt-count-aloud', text: 'Mwansa counts the mangoes aloud from 1 to 10.' },
      { slotId: 'prompt-touch', text: 'Touch each mango once. How many mangoes can you see?' },
      { slotId: 'prompt-circle', text: 'Circle the numeral that matches the mango group.' },
      { slotId: 'prompt-trace', text: 'Trace each numeral slowly from the start dot.' },
    ],
    ...overrides,
  };
}

function scene(overrides: Record<string, unknown>) {
  return response({ scene: { ...(response().scene as object), ...overrides } });
}

function story(text: string) {
  return response({ story: text });
}

function prompt(slotId: string, text: string) {
  const prompts = (response().prompts as Array<{ slotId: string; text: string }>).map((candidate) => candidate.slotId === slotId ? { slotId, text } : candidate);
  return response({ prompts });
}

describe('Zambia ECE Muse response contract and checks', () => {
  it('accepts a checked scene and renders its exact scene counts into the pack', () => {
    const result = acceptZambiaEceMuseResponse(input, response());
    expect(result.rejectedScene).toBe(false);
    expect(result.rejectedTextSlots).toEqual([]);
    expect(result.pack.scene).toMatchObject({ origin: 'muse', setting: { place: 'Mongu' }, objects: ['mango-outline'] });
    const task = result.pack.learnerSheet.tasks.find((candidate) => candidate.kind === 'count-and-circle');
    expect(task?.groups.map((group) => [group.iconKey, group.shownCount])).toEqual([
      ['mango-outline', 1], ['mango-outline', 3], ['mango-outline', 5],
    ]);
    expect(checkZambiaEcePack(result.pack, ZAMBIA_ECE_STARTER_RECORD)).toEqual([]);
  });

  it('checks a Reception scene against the Reception limits', () => {
    const reception: ZambiaEceGenerationInput = { catalogue: findZambiaEceRecord('zm-ece-2024-pms-b-0.2.1.2.1')!, preparedPack: buildPreparedZambiaEcePack('zm-ece-2024-pms-b-0.2.1.2.1') };
    const groups = (first: number) => [{ shownCount: first, choices: [first, 3, 4] }, { shownCount: 9, choices: [9, 7, 10] }, { shownCount: 7, choices: [6, 10, 7] }];
    const raw = (first: number) => ({ ...response(), scene: { ...(response().scene as object), countGroups: groups(first) },
      prompts: [
        { slotId: 'prompt-count-aloud', text: 'Let us count aloud with Mwansa from one to twenty.' },
        { slotId: 'prompt-touch', text: 'Touch each mango once. How many mangoes can you see?' },
        { slotId: 'prompt-circle', text: 'Circle the numeral that matches the group.' },
        { slotId: 'prompt-trace', text: 'Trace each numeral slowly from the start dot.' },
      ] });
    const accepted = acceptZambiaEceMuseResponse(reception, raw(10));
    expect(accepted.rejectedScene).toBe(false);
    expect(accepted.rejectedTextSlots).toEqual([]);
    expect(accepted.pack.teacherCard.materials[0]?.text).toBe('Ten clean, large counters to stand in for mangoes');
    expect(acceptZambiaEceMuseResponse(reception, raw(11)).pack.scene.statusLabel).toContain('outside the catalogue limits');
  });

  it('colours the scene object Muse chose on the parent page', () => {
    const result = acceptZambiaEceMuseResponse(input, response());
    expect(result.pack.parentTakeHome.colouring).toEqual({ iconKey: 'mango-outline', count: 3 });
  });

  it('offers Muse only pictures approved for counting', () => {
    const raw = scene({ objectIconKey: 'sun-outline' });
    expect(buildZambiaEceMuseResponseSchema(input).safeParse(raw).success).toBe(false);
  });

  it.each([
    ['an out-of-range count', scene({ countGroups: [{ shownCount: 6, choices: [3, 4, 5] }, { shownCount: 3, choices: [2, 3, 4] }, { shownCount: 5, choices: [4, 5, 1] }] }), 'outside the catalogue limits'],
    ['a missing correct numeral', scene({ countGroups: [{ shownCount: 4, choices: [1, 2, 3] }, { shownCount: 3, choices: [2, 3, 4] }, { shownCount: 5, choices: [4, 5, 1] }] }), 'did not appear exactly once'],
    ['a duplicated correct numeral', scene({ countGroups: [{ shownCount: 4, choices: [3, 4, 4] }, { shownCount: 3, choices: [2, 3, 4] }, { shownCount: 5, choices: [4, 5, 1] }] }), 'not distinct'],
  ] as const)('keeps the prepared scene for %s and labels the refusal', (_case, raw, reason) => {
    const result = acceptZambiaEceMuseResponse(input, raw);
    expect(result.pack.scene).toMatchObject({ origin: 'rejected-with-reason', setting: { place: 'Chipata' } });
    expect(result.pack.scene.statusLabel).toContain(reason);
  });

  // Wording from the first live Muse run (2026-10-27) that passed the earlier checks but changed the task.
  it.each([
    ['prompt-circle', 'Look at the mangoes with Mwansa and circle the big group!'],
    ['prompt-touch', 'Touch each mango with a soft finger and smile at Mwansa!'],
    ['prompt-trace', 'Trace 1 in the air with me, then trace 1 on the page!'],
    ['prompt-count-aloud', 'Mwansa counts the mangoes with us.'],
  ] as const)('keeps prepared wording when %s no longer does its job', (slotId, text) => {
    const result = acceptZambiaEceMuseResponse(input, prompt(slotId, text));
    const spoken = result.pack.teacherCard.spokenPrompts.find((candidate) => candidate.slotId === slotId);
    expect(result.rejectedTextSlots).toEqual([slotId]);
    expect(spoken?.statusLabel).toContain('it changed what this prompt asks learners to do');
  });

  it('accepts a count-aloud prompt that does not name the object', () => {
    const result = acceptZambiaEceMuseResponse(input, prompt('prompt-count-aloud', 'Let us count aloud with Mwansa from one to ten.'));
    expect(result.rejectedTextSlots).toEqual([]);
  });

  it('accepts a circle prompt that does not name the object', () => {
    const result = acceptZambiaEceMuseResponse(input, prompt('prompt-circle', 'Now circle the numeral that matches each group.'));
    expect(result.rejectedTextSlots).toEqual([]);
  });

  it('keeps the prepared story when it does not show counting', () => {
    const result = acceptZambiaEceMuseResponse(input, story('Mwansa and Luyando are in Mongu. They sit near a basket of mangoes. They laugh and sing a soft song.'));
    expect(result.rejectedTextSlots).toEqual(['story']);
    expect(result.pack.teacherCard.readAloud.statusLabel).toContain('did not show the characters counting');
  });

  it('rejects a scene with fewer than three numeral choices per group', () => {
    const raw = scene({ countGroups: [{ shownCount: 3, choices: [3, 5] }, { shownCount: 2, choices: [2, 4] }, { shownCount: 4, choices: [4, 1] }] });
    expect(buildZambiaEceMuseResponseSchema(input).safeParse(raw).success).toBe(false);
  });

  it.each([
    ['unknown icon', scene({ objectIconKey: 'banana-photo' })],
    ['unknown name', scene({ characters: ['Real Person'] })],
    ['unknown place', scene({ place: 'Lusaka' })],
    ['extra field', { ...response(), extra: true }],
  ] as const)('rejects the whole response for %s', (_case, raw) => {
    const result = acceptZambiaEceMuseResponse(input, raw);
    expect(result.wholeResponseRejected).toBe(true);
    expect(result.pack.scene.statusLabel).toContain('required structure');
    expect(result.pack.teacherCard.readAloud.statusLabel).toContain('required structure');
  });

  it.each([
    ['a distractor number', story('Mwansa and Luyando count two mangoes in Mongu. They touch each mango once and look at its numeral.'), 'number in the read-aloud story'],
    ['a correct scene count', story('Mwansa and Luyando count three mangoes in Mongu. They touch each mango once and look at its numeral.'), 'number in the read-aloud story'],
    ['one in “one by one”', story('Mwansa and Luyando count mangoes in Mongu one by one. They touch each mango and look at its numeral.'), 'number in the read-aloud story'],
    ['an unsafe instruction', story('Mwansa and Luyando count mangoes in Mongu. Put each mango in your mouth, then look at its numeral.'), 'unsafe instruction'],
    ['a personal-data request', story('Mwansa and Luyando count mangoes in Mongu. Tell me your home address before we look at each numeral.'), 'personal information'],
    ['American spelling', story('Mwansa and Luyando count mangoes in Mongu. Color the center of each mango before looking at its numeral.'), 'American spelling'],
    ['a method hint', story('Mwansa and Luyando count mangoes in Mongu. The correct answer is three. They look at each numeral.'), 'gave away an answer'],
  ] as const)('keeps and labels only the prepared story for %s', (_case, raw, reason) => {
    const result = acceptZambiaEceMuseResponse(input, raw);
    expect(result.rejectedScene).toBe(false);
    expect(result.rejectedTextSlots).toEqual(['story']);
    expect(result.pack.teacherCard.readAloud).toMatchObject({ origin: 'rejected-with-reason' });
    expect(result.pack.teacherCard.readAloud.statusLabel).toContain(reason);
    expect(result.pack.teacherCard.spokenPrompts.every((prompt) => prompt.origin === 'muse')).toBe(true);
  });

  it('accepts only the oral-range endpoint tokens in spoken prompts', () => {
    const result = acceptZambiaEceMuseResponse(input, response());
    expect(result.rejectedTextSlots).not.toContain('prompt-count-aloud');
    expect(result.pack.teacherCard.spokenPrompts.find((candidate) => candidate.slotId === 'prompt-count-aloud')?.text).toContain('from 1 to 10');
  });

  it('rejects a scene count or distractor token in a spoken prompt', () => {
    const result = acceptZambiaEceMuseResponse(input, prompt('prompt-touch', 'Touch each mango 3 times. How many mangoes can you see?'));
    expect(result.rejectedTextSlots).toContain('prompt-touch');
    expect(result.pack.teacherCard.spokenPrompts.find((candidate) => candidate.slotId === 'prompt-touch')?.statusLabel).toContain('outside the oral-range endpoint tokens');
  });

  it('allows “one by one” in a spoken prompt because one is the oral-range minimum', () => {
    const result = acceptZambiaEceMuseResponse(input, prompt('prompt-touch', 'Touch each mango one by one. How many mangoes can you see?'));
    expect(result.rejectedTextSlots).not.toContain('prompt-touch');
  });

  it('uses the reviewed article and plural metadata for a vowel-initial object', () => {
    const raw = response({
      scene: { ...(response().scene as object), objectIconKey: 'orange-outline' },
      story: 'Mwansa and Luyando count oranges in Mongu. They touch each orange once. They help every group match its numeral.',
      prompts: (response().prompts as Array<{ slotId: string; text: string }>).map((candidate) => ({ ...candidate, text: candidate.text.replace(/mangoes/g, 'oranges').replace(/mango/g, 'orange') })),
    });
    const result = acceptZambiaEceMuseResponse(input, raw);
    expect(result.rejectedTextSlots).toEqual([]);
    expect(result.pack.teacherCard.preparation[1]).toContain('stands in for an orange');
    expect(result.pack.teacherCard.steps[0]).toContain('stands in for an orange');
    expect(result.pack.teacherCard.title).toBe('Counting oranges in Mongu');
  });

  it('uses a strict response shape with only the requested fields', () => {
    expect(buildZambiaEceMuseResponseSchema(input).safeParse(response()).success).toBe(true);
    expect(buildZambiaEceMuseResponseSchema(input).safeParse({ ...response(), answer: 3 }).success).toBe(false);
  });

  it('rejects duplicate or missing prompt slots as one malformed response', () => {
    const raw = response();
    const prompts = raw.prompts as Array<{ slotId: string; text: string }>;
    prompts[3] = { ...prompts[0]! };
    const result = acceptZambiaEceMuseResponse(input, raw);
    expect(result.wholeResponseRejected).toBe(true);
    expect(result.pack.scene.statusLabel).toContain('every prompt slot exactly once');
  });

  it('builds the prompt from the one catalogue record without the expected standard or full activities', () => {
    const messages = buildZambiaEceMuseMessages(input);
    const prompt = JSON.stringify(messages);
    expect(prompt).toContain(ZAMBIA_ECE_STARTER_RECORD.exactCompetence);
    expect(prompt).toContain('maxTaskBands');
    expect(prompt).not.toContain(ZAMBIA_ECE_STARTER_RECORD.exactExpectedStandard);
    expect(prompt).not.toContain(ZAMBIA_ECE_STARTER_RECORD.exactLearningActivities[0]);
  });
});

function completion(content: string | null, finishReason = 'stop') {
  return new Response(JSON.stringify({ choices: [{ finish_reason: finishReason, message: { content } }] }));
}

describe('Zambia ECE provider and recovery', () => {
  const config = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live', MODEL_MAX_RETRIES: '2' }).model;

  it('requests the dedicated bounded ECE contract through a fake Meta transport', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion(JSON.stringify(response())));
    const result = await createMetaModelClient(config, { fetch }).generateZambiaEcePack(input);
    expect(result).toMatchObject({ provider: 'meta', raw: response(), meta: { demo: false } });
    const request = JSON.parse(String(fetch.mock.calls[0]?.[1]?.body)) as Record<string, unknown>;
    expect(request).toMatchObject({ reasoning_effort: 'minimal', max_completion_tokens: 1800 });
    expect(request.response_format).toMatchObject({ json_schema: { name: 'zambia_ece_scene_v2' } });
  });

  it('rejects malformed JSON without a retry', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion('{'));
    await expect(createMetaModelClient(config, { fetch }).generateZambiaEcePack(input)).rejects.toMatchObject({ kind: 'malformed' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('does not automatically retry a transient ECE request', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('', { status: 429 }));
    await expect(createMetaModelClient(config, { fetch }).generateZambiaEcePack(input)).rejects.toMatchObject({ kind: 'rate_limited' });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('keeps the whole prepared pack on transport failure with no model text', async () => {
    const client: ModelClient = {
      ...createMockModelClient(),
      provider: 'meta',
      async generateZambiaEcePack() { throw new ModelClientError('unavailable', 'private generated content'); },
    };
    const result = await generateZambiaEcePack(ZAMBIA_ECE_STARTER_RECORD.id, { modelClient: client });
    expect(result.pack.provider).toBe('meta');
    expect(result.pack.id).toMatch(/^zm-ece-pack-[0-9a-f-]{36}$/);
    expect(result.pack.id).not.toContain('-demo');
    expect(result.pack.scene.statusLabel).toContain('Muse was not available: the service could not be used');
    expect(result.pack.teacherCard.readAloud.statusLabel).toContain('Prepared wording — Muse was not available: the service could not be used');
    expect(JSON.stringify(result)).not.toContain('private generated content');
  });

  it('logs only counts, slot IDs and status metadata, never prompts or generated text', async () => {
    const generatedStory = response().story as string;
    const logs: unknown[] = [];
    const client: ModelClient = {
      ...createMockModelClient(),
      provider: 'meta',
      async generateZambiaEcePack() { return { provider: 'meta', raw: response(), meta: { model: 'fake', durationMs: 7, demo: false } }; },
    };
    const result = await generateZambiaEcePack(ZAMBIA_ECE_STARTER_RECORD.id, {
      modelClient: client,
      logger: { info: (data, message) => logs.push({ data, message }), warn: (data, message) => logs.push({ data, message }) },
    });
    const serialised = JSON.stringify(logs);
    expect(serialised).not.toContain(generatedStory);
    expect(serialised).not.toContain('You write one read-aloud scene');
    expect(serialised).not.toContain('Touch each mango');
    expect(result.pack.id).toMatch(/^zm-ece-pack-[0-9a-f-]{36}$/);
    expect(result.pack.id).not.toContain('-demo');
  });
});
