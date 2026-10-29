import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { checkWorkbook, preparedBlueprint, termTestCatalogue, termTestQuestionCriteria, TermTestResponseSchema,
  type TermTestBlueprint, type TermTestSettings } from '@somapath/shared';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { ModelClientError, type ModelClient } from './adapters/model-client/model-client.ts';
import { createMetaModelClient } from './adapters/model-client/meta-model-client.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';
import { buildTermTestItems } from './services/term-test.ts';

const settings: TermTestSettings = { subject: 'Mathematics', gradeOrAgeBand: 'Senior 1', term: 1, itemCount: 3, durationMinutes: 90 };
const apps: ReturnType<typeof buildApp>[] = [];
async function setup(override: Partial<ModelClient> = {}) {
  const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
  const filter = { countryCode: 'UG' as const, includeUnverified: false };
  const catalogue = { topics: [...await curriculum.listTopics(filter)], objectives: [...await curriculum.listObjectives(filter)] };
  const app = buildApp({ curriculum, modelClient: { ...createMockModelClient(), ...override },
    config: loadConfig({ NODE_ENV: 'test', GENERATE_RATE_LIMIT_PER_MINUTE: '600' }), pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer() });
  apps.push(app); return { app, catalogue };
}
afterEach(async () => { await Promise.all(apps.splice(0).map((app) => app.close())); });
const post = (app: ReturnType<typeof buildApp>, payload: object = settings) => app.inject({ method: 'POST', url: '/api/term-tests', payload });

describe('term test builder', () => {
  it('uses and labels a good fake Meta blueprint, with prepared checked items only', async () => {
    const generateWorkbookDraft = vi.fn();
    const { app } = await setup({ provider: 'meta', generateWorkbookDraft, planTermTest: async (input, options) => { options?.onModel?.('meta-models/muse-spark-open-1026'); return preparedBlueprint(input.catalogue, input.settings); } });
    const response = await post(app); expect(response.statusCode).toBe(200);
    const test = TermTestResponseSchema.parse(response.json());
    expect(test.model).toBe('meta-models/muse-spark-open-1026'); expect(test.planningLabel).toBe('Muse planned this paper'); expect(test.reasons).toEqual([]);
    expect(generateWorkbookDraft).not.toHaveBeenCalled();
    for (const [index, item] of test.items.entries()) {
      expect(item.workbook.guide).toBeUndefined();
      expect(checkWorkbook(item.workbook, item.outcomeId).filter((issue) => issue.severity === 'error')).toEqual([]);
      const activity = item.workbook.activities[0]; if (!activity) throw new Error('Missing prepared activity.');
      for (const scores of [5, 20, 40]) expect(activity.questions.flatMap((question) => termTestQuestionCriteria(activity, scores, question)).reduce((sum, criterion) => sum + criterion.marks, 0)).toBe(scores);
      expect(test.blueprint.items[index]?.scores).toBe(20);
    }
  });
  it.each(['invented outcome', 'repeated topic', 'wrong total', 'American spelling', 'name', 'malformed'] as const)('rejects FAKE %s and labels the prepared fallback with reasons', async (failure) => {
    const { app, catalogue } = await setup({ provider: 'meta', planTermTest: async (input) => {
      const plan = preparedBlueprint(input.catalogue, input.settings); const first = plan.items[0]; const second = plan.items[1];
      if (!first || !second) throw new Error('Missing FAKE blueprint slots.');
      if (failure === 'invented outcome') first.outcomeId = 'UG-FAKE-INVENTED-001';
      if (failure === 'repeated topic') {
        const topicId = input.catalogue.objectives.find((outcome) => outcome.id === first.outcomeId)?.topicId;
        second.outcomeId = input.catalogue.objectives.find((outcome) => outcome.topicId === topicId && outcome.id !== first.outcomeId)?.id ?? first.outcomeId;
      }
      if (failure === 'wrong total') plan.total++;
      if (failure === 'American spelling') first.reason = 'FAKE color choice.';
      if (failure === 'name') first.reason = 'FAKE Jane Doe choice.';
      return failure === 'malformed' ? { fakeMalformedReply: true } : plan;
    } });
    const response = await post(app); expect(response.statusCode).toBe(200);
    const test = TermTestResponseSchema.parse(response.json());
    expect(test.planningLabel).toBe('Prepared blueprint'); expect(test.reasons.length).toBeGreaterThan(0);
    expect(test.blueprint).toEqual(preparedBlueprint(catalogue, settings));
  });
  it.each(['malformed', 'refused', 'truncated'] as const)('falls back after a %s completion error', async (kind) => {
    const { app } = await setup({ provider: 'meta', planTermTest: async () => { throw new ModelClientError(kind, 'FAKE private failure'); } });
    const response = await post(app); expect(response.json().planningLabel).toBe('Prepared blueprint'); expect(response.body).not.toContain('private failure');
  });
  it('returns a retryable timeout and rebuilds teacher edits without a model call', async () => {
    const planTermTest = vi.fn().mockRejectedValue(new ModelClientError('timeout', 'FAKE private timeout'));
    const { app, catalogue } = await setup({ planTermTest });
    expect((await post(app)).statusCode).toBe(504);
    planTermTest.mockClear();
    const response = await post(app, { ...settings, blueprint: preparedBlueprint(catalogue, settings) });
    expect(response.json().planningLabel).toBe('Teacher-edited blueprint'); expect(planTermTest).not.toHaveBeenCalled();
  });
  it('builds valid papers for all available class/term pairs using the existing builders', async () => {
    const { catalogue } = await setup();
    const pairs = new Set(catalogue.topics.filter((topic) => topic.subject === 'Mathematics' && topic.term).map((topic) => `${topic.gradeOrAgeBand}|${topic.term}`));
    for (const pair of pairs) {
      const [grade, term] = pair.split('|');
      const config = { ...settings, gradeOrAgeBand: grade as TermTestSettings['gradeOrAgeBand'], term: Number(term) };
      if (!termTestCatalogue(catalogue, config).objectives.length) continue;
      const items = buildTermTestItems(preparedBlueprint(catalogue, config), catalogue, config);
      for (const item of items) expect(checkWorkbook(item.workbook, item.outcomeId).filter((issue) => issue.severity === 'error'), pair).toEqual([]);
    }
  });
  it('exports separate checked PDFs and refuses export without human review', async () => {
    const { app } = await setup(); const test = TermTestResponseSchema.parse((await post(app, { ...settings, itemCount: 2 })).json());
    const { items: _items, reasons: _reasons, ...input } = test;
    const texts: Record<string, string> = {};
    for (const kind of ['student', 'scoring-guide'] as const) {
      const response = await app.inject({ method: 'POST', url: '/api/term-tests/export', payload: { ...input, kind, reviewed: true } });
      expect(response.statusCode, response.body.slice(0, 100)).toBe(200); expect(response.rawPayload.subarray(0, 4).toString()).toBe('%PDF');
      const document = await getDocument({ data: new Uint8Array(response.rawPayload), useSystemFonts: true }).promise;
      const text: string[] = [];
      for (let page = 1; page <= document.numPages; page++) {
        const content = (await (await document.getPage(page)).getTextContent()).items.map((item) => 'str' in item ? item.str : '').join(' ');
        expect(content).toContain('Demo mode'); expect(content).toContain('Not an official or approved paper.'); text.push(content);
      }
      texts[kind] = text.join('\n'); await document.destroy();
    }
    expect(texts.student).toContain('Answer all items'); expect(texts.student).toContain('School:');
    expect(texts.student).not.toMatch(/Answer:|Assessment guidance|Award for|worked example/i);
    expect(texts['scoring-guide']).toMatch(/Answer:|Assessment guidance/); expect(texts['scoring-guide']).toContain('Proposed scores, not an official marking scheme');
    expect((await app.inject({ method: 'POST', url: '/api/term-tests/export', payload: { ...input, kind: 'student', reviewed: false } })).statusCode).toBe(400);
  }, 20_000);
  it('uses exactly one bounded structured call with a fake transport', async () => {
    const { catalogue } = await setup(); const selected = termTestCatalogue(catalogue, settings);
    const blueprint: TermTestBlueprint = preparedBlueprint(selected, settings);
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(blueprint) } }] })));
    const model = createMetaModelClient(loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'FAKE-OFFLINE-KEY' }).model, { fetch });
    expect(await model.planTermTest({ catalogue: selected, settings })).toEqual(blueprint); expect(fetch).toHaveBeenCalledTimes(1);
    expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toMatchObject({ reasoning_effort: 'minimal', max_completion_tokens: 1150,
      response_format: { type: 'json_schema', json_schema: { name: 'term_test_blueprint_v1' } } });
    expect(String(fetch.mock.calls[0]?.[1]?.body)).not.toContain('FAKE-OFFLINE-KEY');
  });
});
