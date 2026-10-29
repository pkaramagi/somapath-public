import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkTermPlan, defaultTermLessons, preparedTermPlan, TermPlanResponseSchema } from '@somapath/shared';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { ModelClientError, type ModelClient } from './adapters/model-client/model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';
import { createMetaModelClient } from './adapters/model-client/meta-model-client.ts';

const apps: ReturnType<typeof buildApp>[] = [];
async function setup(override: Partial<ModelClient> = {}) {
  const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
  const filter = { countryCode: 'UG' as const, includeUnverified: false };
  const catalogue = { topics: [...await curriculum.listTopics(filter)], objectives: [...await curriculum.listObjectives(filter)] };
  const base = { subject: 'Mathematics', gradeOrAgeBand: 'Senior 1', term: 1, weeks: 12 };
  const settings = { ...base, lessonsPerWeek: defaultTermLessons(catalogue, base) };
  const client = { ...createMockModelClient(), ...override };
  const app = buildApp({ curriculum, modelClient: client, config: loadConfig({ NODE_ENV: 'test', MODEL_PROVIDER: 'mock' }), pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer() });
  apps.push(app);
  return { app, catalogue, settings };
}
afterEach(async () => { await Promise.all(apps.splice(0).map((app) => app.close())); });

describe('term plan API', () => {
  it('accepts a checked plan from a fake meta client and labels it', async () => {
    const { app, catalogue, settings } = await setup({ provider: 'meta', planTerm: async (input, options) => { options?.onModel?.('meta-models/muse-spark-open-1026'); return preparedTermPlan(input.catalogue, input.settings); } });
    const response = await app.inject({ method: 'POST', url: '/api/plans/term', payload: settings });
    expect(response.statusCode).toBe(200);
    const body = TermPlanResponseSchema.parse(response.json());
    expect(body.model).toBe('meta-models/muse-spark-open-1026'); expect(body.label).toBe('Muse draft'); expect(body.reasons).toEqual([]);
    expect(checkTermPlan(body.plan, catalogue, settings)).toEqual([]);
  });
  it('keeps the Muse plan when one lesson line breaks a wording rule', async () => {
    const { app, catalogue, settings } = await setup({ provider: 'meta', planTerm: async (input) => {
      const plan = preparedTermPlan(input.catalogue, input.settings);
      for (const lesson of plan.weeks.flatMap((week) => week.lessons)) lesson.activity = 'Pairs explain their working.';
      const first = plan.weeks[0]?.lessons[0]; if (first) first.activity = 'Pairs pick their favorite method.'; return plan;
    } });
    const body = TermPlanResponseSchema.parse((await app.inject({ method: 'POST', url: '/api/plans/term', payload: settings })).json());
    expect(body.label).toBe('Muse draft'); expect(body.reasons).toEqual([]); expect(body.kept).toHaveLength(1);
    expect(body.plan.weeks[0]?.lessons[0]?.activity).toBe('');
    expect(body.plan.weeks[0]?.lessons[1]?.activity).toBe('Pairs explain their working.');
    expect(checkTermPlan(body.plan, catalogue, settings)).toEqual([]);
  });
  it('rejects invented IDs and returns only the prepared plan with reasons', async () => {
    const { app, catalogue, settings } = await setup({ provider: 'meta', planTerm: async (input) => {
      const plan = preparedTermPlan(input.catalogue, input.settings);
      const lesson = plan.weeks[0]?.lessons[0]; if (lesson) lesson.outcomeId = 'UG-INVENTED-001'; return plan;
    } });
    const response = await app.inject({ method: 'POST', url: '/api/plans/term', payload: settings });
    const body = TermPlanResponseSchema.parse(response.json());
    expect(body.label).toBe('Prepared plan'); expect(body.provider).toBe('meta');
    expect(body.reasons.join(' ')).toContain('UG-INVENTED-001');
    expect(body.plan).toEqual(preparedTermPlan(catalogue, settings));
    expect(JSON.stringify(body.plan)).not.toContain('UG-INVENTED');
  });
  it('handles malformed output and refuses infeasible settings before calling the provider', async () => {
    const planTerm = vi.fn().mockResolvedValue({ wrong: 'not logged or leaked' });
    const { app, settings } = await setup({ provider: 'meta', planTerm });
    const malformed = await app.inject({ method: 'POST', url: '/api/plans/term', payload: settings });
    expect(malformed.json().label).toBe('Prepared plan');
    expect(malformed.body).not.toContain('not logged or leaked');
    planTerm.mockClear();
    const invalid = await app.inject({ method: 'POST', url: '/api/plans/term', payload: { ...settings, weeks: 1, lessonsPerWeek: 1 } });
    expect(invalid.statusCode).toBe(400); expect(planTerm).not.toHaveBeenCalled();
  });
  it('labels demo allocations and keeps transport failures distinct from rejected output', async () => {
    const { app, settings } = await setup();
    expect((await app.inject({ method: 'POST', url: '/api/plans/term', payload: settings })).json().label).toBe('Demo prepared plan');
    const failure = await setup({ provider: 'meta', planTerm: async () => { throw new ModelClientError('timeout', 'private detail'); } });
    const response = await failure.app.inject({ method: 'POST', url: '/api/plans/term', payload: settings });
    expect(response.statusCode).toBe(504); expect(response.body).not.toContain('private detail');
    expect((await app.inject({ method: 'POST', url: '/api/plans/term', payload: { ...settings, provider: 'meta' } })).statusCode).toBe(502);
  });
  it('uses the existing bounded structured transport with a fake HTTP completion, without paid calls', async () => {
    const { catalogue, settings } = await setup(); const plan = preparedTermPlan(catalogue, settings);
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(plan) } }] })));
    const client = createMetaModelClient(loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'fake-offline-key' }).model, { fetch });
    expect(await client.planTerm({ catalogue, settings })).toEqual(plan);
    const request = String(fetch.mock.calls[0]?.[1]?.body);
    expect(request).toContain('term_plan_v1'); expect(request).toContain('British English'); expect(request).not.toContain('fake-offline-key');
  });
});
