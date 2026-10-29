import { describe, expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { addZambiaEcePracticePage, checkZambiaEcePack, hasPictureSheet, ZAMBIA_ECE_MAX_PRACTICE_PAGES, type ZambiaEcePack } from '@somapath/shared';
import { createZambiaEcePdfRenderer } from '../../adapters/pdf/zambia-ece-document.tsx';
import { findZambiaEceRecord } from './bank.ts';
import { ZAMBIA_ECE_IMPLEMENTED_IDS, buildPreparedZambiaEcePack } from './builder.ts';

const added = (pack: ZambiaEcePack, use: 'class' | 'home', seed: number) => {
  const result = addZambiaEcePracticePage(pack, findZambiaEceRecord(pack.competenceId)!, use, seed);
  if ('error' in result) throw new Error(result.error);
  return result.pack;
};
async function pageTexts(buffer: Buffer): Promise<string[]> {
  const document = await getDocument({ data: new Uint8Array(buffer) }).promise;
  return Promise.all(Array.from({ length: document.numPages }, async (_, index) => {
    const content = await (await document.getPage(index + 1)).getTextContent();
    return content.items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ');
  }));
}

describe('Zambia ECE practice pages', () => {
  const sheetPacks = ZAMBIA_ECE_IMPLEMENTED_IDS.map((id) => buildPreparedZambiaEcePack(id)).filter(hasPictureSheet);

  it('makes new, checked pages for every pack with a picture sheet', () => {
    for (const pack of sheetPacks) for (let seed = 1; seed <= 12; seed += 1) {
      const next = added(pack, seed % 2 ? 'class' : 'home', seed);
      expect(checkZambiaEcePack(next, findZambiaEceRecord(pack.competenceId)!)).toEqual([]);
      expect(next.learnerSheet.practicePages?.[0]?.tasks.map((task) => task.kind)).toEqual(pack.learnerSheet.tasks.map((task) => task.kind));
    }
  });

  it('is repeatable for a seed and differs between seeds', () => {
    const pack = buildPreparedZambiaEcePack('zm-ece-2024-eng-b-0.2.8.6.1');
    expect(added(pack, 'class', 7).learnerSheet.practicePages).toEqual(added(pack, 'class', 7).learnerSheet.practicePages);
    const seeds = new Set(Array.from({ length: 6 }, (_, seed) => JSON.stringify(added(pack, 'class', seed + 1).learnerSheet.practicePages?.[0]?.tasks)));
    expect(seeds.size).toBeGreaterThan(1);
  });

  it('refuses a pack with no picture sheet, a fourth page, and a tampered page', () => {
    const speaking = buildPreparedZambiaEcePack('zm-ece-2024-eng-a-0.1.1.1.1');
    expect(addZambiaEcePracticePage(speaking, findZambiaEceRecord(speaking.competenceId)!, 'class', 1)).toHaveProperty('error');
    let pack = buildPreparedZambiaEcePack('zm-ece-2024-pms-a-0.1.1.2.1');
    for (let seed = 1; seed <= ZAMBIA_ECE_MAX_PRACTICE_PAGES; seed += 1) pack = added(pack, 'class', seed);
    expect(addZambiaEcePracticePage(pack, findZambiaEceRecord(pack.competenceId)!, 'class', 9)).toHaveProperty('error');
    const tampered = structuredClone(pack);
    const task = tampered.learnerSheet.practicePages![0]!.tasks.find((item) => item.kind === 'count-and-circle');
    if (task?.kind !== 'count-and-circle') throw new Error('Expected a counting task.');
    task.groups[0]!.correctNumeral += 1;
    expect(checkZambiaEcePack(tampered, findZambiaEceRecord(pack.competenceId)!).map((item) => item.code)).toContain('COUNT_MISMATCH');
  });

  it('prints class pages after the picture sheet and home pages after the take-home assignment, one page each', async () => {
    const renderer = createZambiaEcePdfRenderer();
    const pack = added(added(added(buildPreparedZambiaEcePack('zm-ece-2024-eng-b-0.2.8.7.1'), 'class', 1), 'home', 2), 'class', 3);
    const sheet = await pageTexts(await renderer.render({ pack, part: 'learner-sheet', reviewed: true }));
    expect(sheet).toHaveLength(1);
    const practice1 = await pageTexts(await renderer.render({ pack, part: 'practice-1', reviewed: true }));
    const practice3 = await pageTexts(await renderer.render({ pack, part: 'practice-3', reviewed: true }));
    expect(practice1[0]).toContain('Practice page 1');
    expect(practice3[0]).toContain('Practice page 2');
    expect(practice1[0]).toContain('For the adult');
    const home = await pageTexts(await renderer.render({ pack, part: 'parent-take-home', reviewed: true }));
    expect(home).toHaveLength(1);
    const practice2 = await pageTexts(await renderer.render({ pack, part: 'practice-2', reviewed: true }));
    expect(practice2[0]).toContain('Take-home practice 1');
    const whole = await pageTexts(await renderer.render({ pack, part: 'whole-pack', reviewed: true }));
    expect(whole).toHaveLength(7);
    for (const [index, text] of whole.entries()) {
      expect(text).toContain('Demo pack: prepared content');
      expect(text).toContain('Page ' + (index + 1) + ' of ' + whole.length);
    }
    const live = { ...pack, provider: 'meta' as const };
    for (const text of await pageTexts(await renderer.render({ pack: live, part: 'whole-pack', reviewed: true }))) {
      expect(text).toContain(pack.scene.statusLabel);
      expect(text).not.toContain('Demo pack: prepared content');
    }
  }, 30_000);
});
