import { afterAll, beforeAll, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { buildApp } from './app.ts';
import { loadConfig } from './config.ts';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { createZambiaEcePdfRenderer } from './adapters/pdf/zambia-ece-document.tsx';
import { PrintBrandingSchema, ZAMBIA_ECE_STARTER_COMPETENCE_ID, type Workbook } from '@somapath/shared';

let app: ReturnType<typeof buildApp>;
let workbook: Workbook;
beforeAll(async () => {
  app = buildApp({ config: loadConfig({ NODE_ENV: 'test', GENERATE_RATE_LIMIT_PER_MINUTE: '600' }),
    curriculum: await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url))),
    modelClient: createMockModelClient(), pdf: createPdfRenderer(), zambiaEcePdf: createZambiaEcePdfRenderer() });
  const response = await app.inject({ method: 'POST', url: '/api/workbooks/generate', payload: {
    objectiveId: 'UG-LS-MATH-2019-S1-T3-BUS-B', audience: 'teacher', language: 'en', difficulty: 'medium',
    sections: { guided: 1, short: 2, extended: 1, integration: false },
  } });
  expect(response.statusCode).toBe(200);
  workbook = response.json().workbook;
});
afterAll(async () => app.close());

it('renders the same school heading/logo in previews and separate PDFs while retaining review and answer boundaries', async () => {
  const logo = await sharp({ create: { width: 80, height: 40, channels: 3, background: '#116666' } }).png().toBuffer();
  const branding = PrintBrandingSchema.parse({ schoolName: 'Example school for testing', documentTitle: 'Revision practice', date: '2026-10-30', instructions: 'Show your working.', logo: `data:image/png;base64,${logo.toString('base64')}` });
  const blocked = await app.inject({ method: 'POST', url: '/api/workbooks/export', payload: { workbook, kind: 'student', branding, reviewed: false } });
  expect(blocked.statusCode).toBe(400);
  for (const [action, kind] of [['preview', 'student'], ['export', 'student'], ['export', 'answer-key']] as const) {
    const response = await app.inject({ method: 'POST', url: `/api/workbooks/${action}`, payload: { workbook, kind, branding, ...(action === 'export' ? { reviewed: true } : {}) } });
    expect(response.statusCode).toBe(200);
    const document = await getDocument({ data: new Uint8Array(response.rawPayload) }).promise;
    try {
      const page = await document.getPage(1);
      const text = (await page.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ');
      expect(text).toContain(branding.schoolName);
      expect(text).toContain(branding.instructions);
      const operators = await page.getOperatorList();
      expect(operators.fnArray).toContain(OPS.paintImageXObject);
      if (kind === 'student') { expect(text).toContain('Admission number'); expect(text).not.toContain(': answer key'); }
      else expect(text).toContain(': answer key');
    } finally { await document.destroy(); }
  }
}, 20_000);

it('refuses remote, corrupt and extra identity data before returning a PDF', async () => {
  for (const branding of [{ logo: 'https://example.com/logo.png' }, { logo: 'data:image/png;base64,Y29ycnVwdA==' }, { learnerName: 'Do not collect names' }]) {
    const response = await app.inject({ method: 'POST', url: '/api/workbooks/preview', payload: { workbook, kind: 'student', branding } });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe('INVALID_INPUT');
  }
});

it('keeps a branded counting-and-tracing sheet together on one A4 page', async () => {
  const generated = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/generate', payload: { competenceId: ZAMBIA_ECE_STARTER_COMPETENCE_ID, provider: 'mock' } });
  expect(generated.statusCode).toBe(200);
  const logo = await sharp({ create: { width: 180, height: 90, channels: 3, background: '#116666' } }).png().toBuffer();
  const branding = PrintBrandingSchema.parse({ schoolName: 'Example school for testing', documentTitle: 'Classroom practice', term: 'Term 3', date: '2026-10-30', instructions: 'Read each question carefully. Show your working where needed.', logo: `data:image/png;base64,${logo.toString('base64')}` });
  const response = await app.inject({ method: 'POST', url: '/api/zambia-ece/packs/export', payload: { pack: generated.json().pack, part: 'learner-sheet', reviewed: true, branding } });
  expect(response.statusCode).toBe(200);
  const document = await getDocument({ data: new Uint8Array(response.rawPayload) }).promise;
  try {
    expect(document.numPages).toBe(1);
    const page = await document.getPage(1);
    expect(page.view[2]).toBeCloseTo(595.28, 1);
    const text = (await page.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ');
    expect(text).toContain('Trace');
    expect(text).toContain('Admission number');
  } finally { await document.destroy(); }
});

it('paginates long term-test working above the footer instead of forcing an oversized first question onto a page', async () => {
  const planned = await app.inject({ method: 'POST', url: '/api/term-tests', payload: { subject: 'Mathematics', gradeOrAgeBand: 'Senior 1', term: 3, itemCount: 2, durationMinutes: 90, provider: 'mock' } });
  expect(planned.statusCode).toBe(200);
  const test = planned.json();
  const response = await app.inject({ method: 'POST', url: '/api/term-tests/export', payload: { settings: test.settings, blueprint: test.blueprint, provider: test.provider, planningLabel: test.planningLabel,
    kind: 'scoring-guide', reviewed: true, branding: { schoolName: 'Example school for testing' } } });
  expect(response.statusCode).toBe(200);
  const document = await getDocument({ data: new Uint8Array(response.rawPayload) }).promise;
  try {
    for (let number = 1; number <= document.numPages; number++) {
      const page = await document.getPage(number);
      const items = (await page.getTextContent()).items;
      for (const item of items) {
        // Footer text is 8pt; working, prompts and score evidence are at least 9pt.
        if ('str' in item && item.str.trim() && item.height >= 8.9) expect(item.transform[5], `body text above footer on page ${number}: ${item.str}`).toBeGreaterThanOrEqual(80);
      }
    }
  } finally { await document.destroy(); }
}, 20_000);
