import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import {
  SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, SPEAKING_PRINT, STORY_SCENE_PROMPT_VERSION,
  checkWorkbook, PrintBrandingSchema, type PrintBranding, type AcceptedStoryPicture, type Workbook,
} from '@somapath/shared';
import { fixturePng } from '../image-client/scene-fixture.test-data.ts';
import { speakingWorkbookFixture } from '../../content/english/speaking-fixture.test-data.ts';
import { createPdfRenderer } from './react-pdf-renderer.tsx';
import { loadJsonCurriculumRepository } from '../curriculum/json-curriculum-repository.ts';

async function sampleStoryPicture(): Promise<AcceptedStoryPicture> {
  const png = await fixturePng();
  return {
    origin: 'muse',
    promptVersion: STORY_SCENE_PROMPT_VERSION,
    imageModel: SCENE_IMAGE_MODEL,
    segmentModel: SCENE_SEGMENT_MODEL,
    attempts: 1,
    durationMs: 1200,
    description: {
      setting: 'a market stall',
      place: 'Lira',
      people: ['a young woman'],
      objects: ['table', 'basket'],
    },
    objectCounts: [1, 1],
    personCount: 1,
    countedObject: null,
    confidences: [0.91, 0.88, 0.94],
    mime: 'image/png',
    data: png.bytes.toString('base64'),
    width: png.width,
    height: png.height,
    signature: '0'.repeat(64),
  };
}

const repositoryPromise = loadJsonCurriculumRepository(fileURLToPath(new URL('../../../data/curriculum/', import.meta.url)));

async function documentFor(kind: 'student' | 'answer-key', workbook = speakingWorkbookFixture(), branding?: PrintBranding) {
  const repository = await repositoryPromise;
  const objective = await repository.findObjective(workbook.objectiveId);
  if (!objective) throw new Error('Missing verified test objective.');
  const bytes = await createPdfRenderer().render({ workbook, objective, kind, reviewed: true, ...(branding ? { branding } : {}) });
  return getDocument({ data: new Uint8Array(bytes), useSystemFonts: true }).promise;
}

it('prints six cut-out cards in two columns and three rows on one A4 page at the shared print size', async () => {
  const doc = await documentFor('student'); expect(doc.numPages).toBe(1);
  const page = await doc.getPage(1);
  expect(page.view[2]).toBeCloseTo(595.28, 1); expect(page.view[3]).toBeCloseTo(841.89, 1);
  const content = await page.getTextContent();
  const items = content.items.filter((item) => 'str' in item);
  // pdf.js can split one heading into separate word/space runs; reconstruct each column's line.
  const lines = new Map<string, typeof items>();
  for (const item of items) {
    const key = `${Math.round(item.transform[5])}:${item.transform[4] < 297 ? 'left' : 'right'}`;
    lines.set(key, [...(lines.get(key) ?? []), item]);
  }
  const roles = [...lines.values()].filter((line) => /^Test role [A-F]$/.test(line.sort((a, b) => a.transform[4] - b.transform[4]).map((item) => item.str).join(''))).map((line) => line.find((item) => item.str.trim())!).filter(Boolean);
  expect(roles).toHaveLength(6);
  expect(new Set(roles.map((item) => Math.round(item.transform[4]))).size).toBe(2);
  expect(new Set(roles.map((item) => Math.round(item.transform[5]))).size).toBe(3);
  expect(roles.every((item) => item.height >= SPEAKING_PRINT.fontSize)).toBe(true);
  const text = items.map((item) => item.str).join(' ').replace(/\s+/g, ' ');
  for (const secret of ['Test listening criterion', 'Test rubric evidence', 'Proposed rubric', 'Fluency', 'Language accuracy', 'Interaction']) expect(text).not.toContain(secret);
  expect(text).toContain('Useful phrases'); await doc.destroy();
}, 15000);

it('keeps all six branded cards readable across two sheets without adding teacher criteria', async () => {
  const doc = await documentFor('student', speakingWorkbookFixture(), PrintBrandingSchema.parse({ schoolName: 'Example school', documentTitle: 'Speaking practice', instructions: 'Work in pairs and take turns.' }));
  try {
    expect(doc.numPages).toBe(2);
    const roles: string[] = [];
    for (let number = 1; number <= doc.numPages; number++) {
      const page = await doc.getPage(number);
      const items = (await page.getTextContent()).items.filter((item) => 'str' in item);
      const text = items.map((item) => item.str).join(' ').replace(/\s+/g, ' ');
      expect(text).toContain('Example school');
      expect(text).not.toContain('Test rubric evidence');
      roles.push(...text.match(/Test role [A-F]/g) ?? []);
      const roleParts = items.filter((item) => item.str.includes('Test role'));
      expect(roleParts.every((item) => item.height >= SPEAKING_PRINT.fontSize)).toBe(true);
    }
    expect(roles).toEqual(['Test role A', 'Test role B', 'Test role C', 'Test role D', 'Test role E', 'Test role F']);
  } finally { await doc.destroy(); }
});

it('prints a speaking-card picture at the top of the learners page while keeping all six cards on one A4 page', async () => {
  const picture = await sampleStoryPicture();
  const base = speakingWorkbookFixture();
  const withPicture: Workbook = {
    ...base,
    provider: 'meta',
    activities: [{ ...base.activities[0]!, picture }],
  };
  const doc = await documentFor('student', withPicture);
  expect(doc.numPages).toBe(1);
  const page = await doc.getPage(1);
  const text = (await page.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ').replace(/\s+/g, ' ');
  expect(text).toContain('Picture drawn by Muse Image (Meta) and checked by SAM 3.1');
  expect(text).toContain('Test role A');
  expect(text).toContain('Test role F');
  await doc.destroy();
}, 15000);

it('prints a guided-story picture in the student workbook only and keeps page count within +1 page', async () => {
  const picture = await sampleStoryPicture();
  const repository = await repositoryPromise;
  const objective = await repository.findObjective('UG-LS-MATH-2019-S1-T1-NB-002');
  if (!objective) throw new Error('Missing verified maths objective.');
  const baseWorkbook: Workbook = {
    id: '11111111-1111-4111-8111-111111111111',
    objectiveId: objective.id,
    countryCode: 'UG',
    title: 'Number Bases',
    audience: 'teacher',
    difficulty: 'medium',
    language: 'en',
    provider: 'meta',
    promptVersion: 'v1',
    generatedAt: '2026-10-29T10:00:00.000Z',
    activities: [{
      id: 'guided',
      section: 'guided',
      title: 'Guided practice',
      instructions: 'Follow the steps.',
      questions: [{
        id: 'guided-1',
        kind: 'base-conversion',
        prompt: 'In Lira, Sarah sets a basket on a table and counts 14 (base 5) mangoes. Convert 14 (base 5) to base 10.',
        digits: '14',
        fromBase: 5,
        toBase: 10,
        expectedAnswer: '9',
      }],
    }],
  };
  const withPicture: Workbook = {
    ...baseWorkbook,
    activities: [{ ...baseWorkbook.activities[0]!, picture }],
  };
  const renderer = createPdfRenderer();
  const [plainBytes, picturedBytes, keyBytes] = await Promise.all([
    renderer.render({ workbook: baseWorkbook, objective, kind: 'student', reviewed: true }),
    renderer.render({ workbook: withPicture, objective, kind: 'student', reviewed: true }),
    renderer.render({ workbook: withPicture, objective, kind: 'answer-key', reviewed: true }),
  ]);
  const [plainDoc, picturedDoc, keyDoc] = await Promise.all([
    getDocument({ data: new Uint8Array(plainBytes), useSystemFonts: true }).promise,
    getDocument({ data: new Uint8Array(picturedBytes), useSystemFonts: true }).promise,
    getDocument({ data: new Uint8Array(keyBytes), useSystemFonts: true }).promise,
  ]);
  expect(picturedDoc.numPages).toBeLessThanOrEqual(plainDoc.numPages + 1);
  const studentPage = await picturedDoc.getPage(1);
  const studentText = (await studentPage.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ').replace(/\s+/g, ' ');
  expect(studentText).toContain('Picture drawn by Muse Image (Meta) and checked by SAM 3.1');

  const keyPage = await keyDoc.getPage(1);
  const keyText = (await keyPage.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ').replace(/\s+/g, ' ');
  expect(keyText).not.toContain('Picture drawn by Muse Image (Meta) and checked by SAM 3.1');
  await Promise.all([plainDoc.destroy(), picturedDoc.destroy(), keyDoc.destroy()]);
}, 15000);

it('prints listening criteria and the proposed ten-score rubric in the answer key', async () => {
  const doc = await documentFor('answer-key'); const page = await doc.getPage(1);
  const text = (await page.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ').replace(/\s+/g, ' ');
  for (const expected of ['Test listening criterion one.', 'Test rubric evidence only.', 'Content (3)', 'Fluency (2)', 'Language accuracy (3)', 'Interaction (2)', 'not an official marking scheme']) expect(text).toContain(expected);
  await doc.destroy();
}, 15000);

it('rechecks edited cards and refuses to attach cards to an unrelated outcome', () => {
  const workbook = speakingWorkbookFixture(); workbook.objectiveId = 'UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-I';
  expect(checkWorkbook(workbook, workbook.objectiveId).some((issue) => issue.code === 'QUESTION_TYPE_MISMATCH')).toBe(true);
  const edited = speakingWorkbookFixture(); edited.activities[0]!.speaking!.cards[0]!.prompts[0] = 'Where do you live?';
  expect(checkWorkbook(edited, edited.objectiveId).some((issue) => issue.severity === 'error')).toBe(true);
});
