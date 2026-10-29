import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { loadJsonCurriculumRepository } from './adapters/curriculum/json-curriculum-repository.ts';
import { createMockModelClient } from './adapters/model-client/mock-model-client.ts';
import { createPdfRenderer } from './adapters/pdf/react-pdf-renderer.tsx';
import { generateWorkbook } from './services/generate-workbook.ts';

describe('learner PDF boundary and checked formula notation', () => {
  it('keeps practice solutions and marking notes out across S1-S4 maths and English', async () => {
    const curriculum = await loadJsonCurriculumRepository(fileURLToPath(new URL('../data/curriculum/', import.meta.url)));
    for (const objectiveId of ['UG-LS-MATH-2019-S1-T1-NB-002', 'UG-LS-MATH-2019-S2-T2-ALG2-B',
      'UG-LS-MATH-2019-S3-T2-BUS3-E', 'UG-LS-MATH-2019-S4-T1-FUNC-A', 'UG-LS-ENG-2019-S1-T2-AT-THE-MARKET-I']) {
      const objective = await curriculum.findObjective(objectiveId);
      if (!objective) throw new Error('Missing fixture: ' + objectiveId);
      const { workbook } = await generateWorkbook({ objectiveId, audience: 'teacher', sections: { guided: 2, short: 4, extended: 1, integration: false }, difficulty: 'medium', language: 'en', variation: 4 },
        { curriculum, modelClient: createMockModelClient(), promptVersion: 'test' });
      // Unique canaries distinguish a leaked answer field from a number that also occurs in the question.
      for (const activity of workbook.activities) for (const question of activity.questions) {
        if (question.kind === 'open') question.assessmentGuide = 'PRACTICE-SOLUTION-CANARY';
        else question.expectedAnswer = 'PRACTICE-SOLUTION-CANARY';
      }
      if (objectiveId.includes('BUS3-E')) {
        const teacher = await getDocument({ data: new Uint8Array(await createPdfRenderer().render({ workbook, objective, kind: 'answer-key', reviewed: true })), useSystemFonts: true }).promise;
        try {
          for (let page = 1; page <= teacher.numPages; page++) expect((await (await teacher.getPage(page)).getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ')).not.toContain('^');
        } finally { await teacher.destroy(); }
      }
      const buffer = await createPdfRenderer().render({ workbook, objective, kind: 'student', reviewed: true });
      const pdf = await getDocument({ data: new Uint8Array(buffer), useSystemFonts: true }).promise;
      try {
        let guide = false;
        for (let page = 1; page <= pdf.numPages; page++) {
          const text = (await (await pdf.getPage(page)).getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ');
          expect(text).toContain('Page ' + page + ' of ' + pdf.numPages);
          if (text.includes('Learn the idea')) guide = true;
          if (text.includes('Section A') || text.includes('Section B') || text.includes('Section C')) guide = false;
          expect(text, objectiveId).not.toMatch(/PRACTICE-SOLUTION-CANARY|Common mistake|Prepared explanation|Award for|Assessment guidance|Accept any other correct method|Accept either decision|What the studio checked|passages checked for/);
          if (!guide) expect(text, objectiveId).not.toContain('Answer:');
          expect(text, objectiveId).not.toContain('^');
        }
      } finally { await pdf.destroy(); }
    }
  }, 120_000);
});
