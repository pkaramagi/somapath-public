import { fileURLToPath } from 'node:url';
import { afterEach, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { preparedLessonPlan, LessonResponseSchema } from '@somapath/shared';
import { makeWorkbook } from '../../shared/src/lesson-plan-fixture.test-data.ts';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';
const apps: ReturnType<typeof buildApp>[] = [];
async function appFor(meta = false, invalid = false, rate = '600') {
  const mock = createMockModelClient();
  const app = buildApp({ config: loadConfig({ NODE_ENV: 'test', GENERATE_RATE_LIMIT_PER_MINUTE: rate }),
    curriculum: await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url))),
    modelClient: meta ? { ...mock, provider: 'meta', async draftLessonPlan(workbook) {
      const plan = preparedLessonPlan(workbook);
      plan.stages.forEach((s) => { s.text = 'Ask learners to explain their working.'; });
      plan.materials = ['Paper and pencils'];
      if (invalid) plan.stages[2].text = 'Work together on Section Z, question 99.';
      return plan;
    } } : mock, pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer() });
  apps.push(app); return app;
}
afterEach(async () => { await Promise.all(apps.splice(0).map((a) => a.close())); });
it('accepts fake meta and uses catalogue wording', async () => {
  const app = await appFor(true);
  const response = await app.inject({ method: 'POST', url: '/api/lesson-plans', payload: { workbook: makeWorkbook('meta') } });
  expect(response.statusCode).toBe(200);
  const result = LessonResponseSchema.parse(response.json());
  expect(result.demo).toBe(false); expect(result.kept.filter((i) => i.field.startsWith('stages'))).toEqual([]);
  expect(result.outcome.length).toBeGreaterThan(10);
});
it('keeps prepared text and the rejection reason for an invented reference', async () => {
  const app = await appFor(true, true); const workbook = makeWorkbook('meta');
  const response = await app.inject({ method: 'POST', url: '/api/lesson-plans', payload: { workbook } });
  const result = LessonResponseSchema.parse(response.json());
  expect(result.plan.stages[2]).toEqual(preparedLessonPlan(workbook).stages[2]);
  expect(result.kept).toContainEqual({ field: 'stages.2', reason: 'An item reference does not exist in this workbook.' });
});
it('exports exactly one A4 page, allows preview and gates download on review', async () => {
  const app = await appFor(); const workbook = makeWorkbook(); const plan = preparedLessonPlan(workbook);
  const request = { workbook, plan, reviewed: true };
  expect((await app.inject({ method: 'POST', url: '/api/lesson-plans/export', payload: { ...request, reviewed: false } })).statusCode).toBe(400);
  expect((await app.inject({ method: 'POST', url: '/api/lesson-plans/preview', payload: { ...request, reviewed: false } })).statusCode).toBe(200);
  const response = await app.inject({ method: 'POST', url: '/api/lesson-plans/export', payload: request });
  expect(response.statusCode, response.body).toBe(200);
  const pdf = await getDocument({ data: new Uint8Array(response.rawPayload), useSystemFonts: true }).promise;
  expect(pdf.numPages).toBe(1); const page = await pdf.getPage(1);
  expect(page.view[2]).toBeCloseTo(595.28, 1); expect(page.view[3]).toBeCloseTo(841.89, 1);
  const text = (await page.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ');
  expect(text).toContain('Demo'); expect(text).toContain('Differentiation');
  await pdf.destroy();
});
it('rejects unsafe edits and rate limits generation', async () => {
  const app = await appFor(false, false, '1'); const workbook = makeWorkbook(); const plan = preparedLessonPlan(workbook);
  plan.stages[2].text = 'Work together on Section Z, question 99.';
  expect((await app.inject({ method: 'POST', url: '/api/lesson-plans/export', payload: { workbook, plan, reviewed: true } })).statusCode).toBe(400);
  await app.inject({ method: 'POST', url: '/api/lesson-plans', payload: { workbook } });
  expect((await app.inject({ method: 'POST', url: '/api/lesson-plans', payload: { workbook } })).statusCode).toBe(429);
});
