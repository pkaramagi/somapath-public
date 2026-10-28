import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { generateWorkbook } from './services/generate-workbook.ts';

describe('teacher-only common mistakes', () => {
  it('prints Common mistake in the answer key and never in the student PDF', async () => {
    const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
    const objectiveId = 'UG-LS-MATH-2019-S1-T1-FPD-I';
    const objective = await curriculum.findObjective(objectiveId);
    if (!objective) throw new Error('Missing verified fixture objective.');
    const { workbook } = await generateWorkbook({ objectiveId, audience: 'teacher', sections: { guided: 0, short: 2, extended: 0, integration: false },
      difficulty: 'medium', language: 'en', variation: 4 }, { curriculum, modelClient: createMockModelClient(), promptVersion: 'test' });
    expect(workbook.activities[0]?.questions[0]).toHaveProperty('mistakes.0');
    for (const kind of ['student', 'answer-key'] as const) {
      const buffer = await createPdfRenderer().render({ workbook, objective, kind, reviewed: true });
      const pdf = await getDocument({ data: new Uint8Array(buffer), useSystemFonts: true }).promise;
      try {
        const pages = await Promise.all(Array.from({ length: pdf.numPages }, async (_, i) => {
          const page = await pdf.getPage(i + 1);
          return (await page.getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ');
        }));
        const text = pages.join(' ');
        expect(text.includes('Common mistake')).toBe(kind === 'answer-key');
        if (kind === 'student') expect(text).not.toContain('Prepared explanation');
      } finally { await pdf.destroy(); }
    }
  }, 30000);
});
