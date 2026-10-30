import { expect, it } from 'vitest';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { buildPreparedZambiaEcePack } from '../../content/zambia-ece/builder.ts';
import { createZambiaEcePdfRenderer } from './zambia-ece-document.tsx';

it.each([
  { level: 'Nursery', id: 'zm-ece-2024-pms-a-0.1.1.3.1', counts: [2, 4] },
  { level: 'Reception', id: 'zm-ece-2024-pms-b-0.2.1.3.1', counts: [4, 7] },
])('centres $level coin groups beside their choices on one A4 page', async ({ id, counts }) => {
  const pack = buildPreparedZambiaEcePack(id);
  const bytes = await createZambiaEcePdfRenderer().render({ pack, part: 'learner-sheet', reviewed: true });
  const document = await getDocument({ data: new Uint8Array(bytes) }).promise;
  try {
    expect(document.numPages).toBe(1);
    const page = await document.getPage(1);
    expect(page.view[2]).toBeCloseTo(595.28, 1);
    expect(page.view[3]).toBeCloseTo(841.89, 1);
    const content = await page.getTextContent();
    const items = content.items.filter((item) => 'str' in item);
    // Smaller K1 labels belong to Match; the counting labels are at least 20pt in Nursery.
    const coins = items.filter((item) => item.str === 'K1' && (id.includes('-b-') || item.height > 20));
    const choices = items.filter((item) => /^\d$/.test(item.str) && item.height === 30 && item.transform[4]! > 480);
    expect(coins).toHaveLength(counts.reduce((sum, count) => sum + count, 0));
    expect(choices).toHaveLength(6);
    let offset = 0;
    for (const [row, count] of counts.entries()) {
      const labels = coins.slice(offset, offset + count).map((item) => item.transform[5]!);
      const groupCentre = (Math.min(...labels) + Math.max(...labels)) / 2;
      const middleChoice = choices[row * 3 + 1]!;
      // The picture labels and choices have different font sizes; allow their small baseline offset.
      // A collapsed group puts the picture beside the last choice (about 40pt too low).
      expect(Math.abs(groupCentre - middleChoice.transform[5]!)).toBeLessThan(8);
      offset += count;
    }
  } finally { await document.destroy(); }
});
