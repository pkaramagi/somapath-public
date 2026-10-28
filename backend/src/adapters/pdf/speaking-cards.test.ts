import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { SPEAKING_PRINT, checkWorkbook } from '@somapath/shared';
import { speakingWorkbookFixture } from '../../content/english/speaking-fixture.test-data.ts';
import { createPdfRenderer } from './react-pdf-renderer.tsx';
import { loadJsonCurriculumRepository } from '../curriculum/json-curriculum-repository.ts';
async function documentFor(kind: 'student' | 'answer-key') {
  const workbook = speakingWorkbookFixture();
  const repository = await loadJsonCurriculumRepository(fileURLToPath(new URL('../../../data/curriculum/', import.meta.url)));
  const objective = await repository.findObjective(workbook.objectiveId);
  if (!objective) throw new Error('Missing verified test objective.');
  const bytes = await createPdfRenderer().render({ workbook, objective, kind, reviewed: true });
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
});
it('prints listening criteria and the proposed ten-score rubric in the answer key', async () => {
  const doc = await documentFor('answer-key'); const page = await doc.getPage(1);
  const text = (await page.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ').replace(/\s+/g, ' ');
  for (const expected of ['Test listening criterion one.', 'Test rubric evidence only.', 'Content (3)', 'Fluency (2)', 'Language accuracy (3)', 'Interaction (2)', 'not an official marking scheme']) expect(text).toContain(expected);
  await doc.destroy();
});
it('rechecks edited cards and refuses to attach cards to an unrelated outcome', () => {
  const workbook = speakingWorkbookFixture(); workbook.objectiveId = 'UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-I';
  expect(checkWorkbook(workbook, workbook.objectiveId).some((issue) => issue.code === 'QUESTION_TYPE_MISMATCH')).toBe(true);
  const edited = speakingWorkbookFixture(); edited.activities[0]!.speaking!.cards[0]!.prompts[0] = 'Where do you live?';
  expect(checkWorkbook(edited, edited.objectiveId).some((issue) => issue.severity === 'error')).toBe(true);
});
