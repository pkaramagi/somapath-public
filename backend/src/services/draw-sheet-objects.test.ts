import { expect, it, vi } from 'vitest';
import sharp from 'sharp';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { addZambiaEcePracticePage, checkZambiaEcePack, neededSheetObjectKeys, sheetObjectLabel, type ZambiaEcePack } from '@somapath/shared';
import { buildPreparedZambiaEcePack, ZAMBIA_ECE_IMPLEMENTED_IDS } from '../content/zambia-ece/builder.ts';
import { findZambiaEceRecord } from '../content/zambia-ece/bank.ts';
import type { SceneImageClient } from '../adapters/image-client/image-client.ts';
import { drawSheetObjects } from './draw-sheet-objects.ts';
import { sheetObjectValid, sheetObjectsForExport } from './sheet-object-signature.ts';
import { renderZambiaEcePack } from './render-zambia-ece-pack.ts';
import { createZambiaEcePdfRenderer } from '../adapters/pdf/zambia-ece-document.tsx';

const secret = 'offline-sheet-object-test-key';
function fixture(): ZambiaEcePack {
  const prepared = ZAMBIA_ECE_IMPLEMENTED_IDS.map((id) => buildPreparedZambiaEcePack(id)).find((pack) => pack.learnerSheet.tasks.some((task) => task.kind === 'circle-pictures'));
  if (!prepared) throw new Error('Missing Circle fixture');
  const { demoLabel: _demo, ...pack } = prepared;
  const record = findZambiaEceRecord(pack.competenceId); if (!record) throw new Error('Missing source record');
  const added = addZambiaEcePracticePage({ ...pack, provider: 'meta' }, record, 'home', 17);
  if ('error' in added) throw new Error(added.error);
  return added.pack;
}
async function client(refusedNoun?: string) {
  // Synthetic object and detections for offline tests; these are not live Muse/SAM results.
  const bytes = await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="white"/><circle cx="60" cy="60" r="38" fill="orange" stroke="black" stroke-width="4"/></svg>')).png().toBuffer();
  let active = 0; let peak = 0;
  const fake: SceneImageClient = {
    available: true,
    draw: vi.fn(async () => { active++; peak = Math.max(peak, active); await new Promise((resolve) => setTimeout(resolve, 5)); active--; return { bytes, mime: 'image/png' as const }; }),
    segment: vi.fn(async (image, noun) => {
      if (noun === 'person' || noun === 'text' || noun === refusedNoun) return [];
      const { width, height } = await sharp(image.bytes).metadata();
      if (!width || !height) throw new Error('Missing test dimensions');
      return [{ x1: 12, y1: 12, x2: width - 13, y2: height - 13, width, height, confidence: 0.9 }];
    }),
  };
  return { fake, peak: () => peak };
}

it('draws and signs distinct picture types for Circle and extra practice with bounded concurrency', async () => {
  const pack = fixture(); const { fake, peak } = await client();
  const result = await drawSheetObjects(pack, { client: fake, signingSecret: secret, colour: true }, new AbortController().signal);
  expect(result.objectPictures.map((picture) => picture.iconKey).sort()).toEqual(neededSheetObjectKeys(pack).sort());
  expect(peak()).toBeLessThanOrEqual(2);
  const next = { ...pack, scene: { ...pack.scene, statusLabel: 'Prepared scene and pictures; Muse wrote the story and prompts' }, learnerSheet: { ...pack.learnerSheet, objectPictures: result.objectPictures } };
  expect(checkZambiaEcePack(next, findZambiaEceRecord(pack.competenceId)!)).toEqual([]);
  expect(result.objectPictures.every((picture) => sheetObjectValid(next, picture, secret))).toBe(true);
  vi.mocked(fake.draw).mockClear();
  expect((await drawSheetObjects(next, { client: fake, signingSecret: secret, colour: true }, new AbortController().signal)).objects).toEqual([]);
  expect(fake.draw).not.toHaveBeenCalled();
});

it('refuses an unrecognised object instead of accepting a broad-category match', async () => {
  const pack = fixture(); const key = neededSheetObjectKeys(pack)[0]; if (!key) throw new Error('Missing object');
  const { fake } = await client(sheetObjectLabel(key));
  const result = await drawSheetObjects(pack, { client: fake, signingSecret: secret }, new AbortController().signal);
  expect(result.objects.find((object) => object.iconKey === key)?.accepted).toBe(false);
  expect(result.objectPictures.some((picture) => picture.iconKey === key)).toBe(false);
  expect(vi.mocked(fake.segment).mock.calls.some((call) => call[1] === 'animal' || call[1] === 'fruit')).toBe(false);
});

it('rejects changed artwork, object identity, print version, confidence and foreign pack proofs', async () => {
  const pack = fixture(); const { fake } = await client();
  const { objectPictures } = await drawSheetObjects(pack, { client: fake, signingSecret: secret, colour: true }, new AbortController().signal);
  const picture = objectPictures[0]; if (!picture) throw new Error('Missing picture');
  const next = { ...pack, learnerSheet: { ...pack.learnerSheet, objectPictures } };
  expect(sheetObjectValid(next, { ...picture, colour: false }, secret)).toBe(false);
  expect(sheetObjectValid(next, { ...picture, data: picture.data.slice(0, -4) + 'AAAA' }, secret)).toBe(false);
  expect(sheetObjectValid(next, { ...picture, confidences: [0.1] }, secret)).toBe(false);
  const different = neededSheetObjectKeys(pack).find((key) => key !== picture.iconKey); if (!different) throw new Error('Missing other object');
  expect(sheetObjectValid(next, { ...picture, iconKey: different }, secret)).toBe(false);
  expect(sheetObjectValid({ ...next, competenceId: 'zm-ece-2024-pms-a-0.1.1.2.1' }, picture, secret)).toBe(false);
  expect(sheetObjectsForExport(next, 'rotated-key').learnerSheet.objectPictures).toEqual([]);
  expect(checkZambiaEcePack({ ...next, learnerSheet: { ...next.learnerSheet, objectPictures: [picture, picture] } }, findZambiaEceRecord(pack.competenceId)!).map((issue) => issue.code)).toContain('PROVENANCE_INVALID');
});

it('credits Muse once per page for Circle and extra practice pictures and uses app fallbacks for the other version', async () => {
  const pack = fixture(); const { fake } = await client();
  const result = await drawSheetObjects(pack, { client: fake, signingSecret: secret, colour: true }, new AbortController().signal);
  const next = { ...pack, scene: { ...pack.scene, statusLabel: 'Prepared scene and pictures; Muse wrote the story and prompts' }, learnerSheet: { ...pack.learnerSheet, objectPictures: result.objectPictures } };
  for (const part of ['learner-sheet', 'practice-1'] as const) for (const colour of [true, false]) {
    const bytes = await renderZambiaEcePack(next, { part, colour, reviewed: false, branding: { schoolName: 'Test School', documentTitle: '', term: '', date: '', instructions: '' } }, createZambiaEcePdfRenderer(), secret);
    const document = await getDocument({ data: new Uint8Array(bytes) }).promise;
    expect(document.numPages).toBe(1);
    const content = await (await document.getPage(1)).getTextContent();
    const text = content.items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ');
    if (colour) { expect(text.match(/Created by Muse/g)).toHaveLength(1); expect(text).toContain('checked with SAM 3.1'); expect(text).toContain('Prepared scene; Muse Image drew pictures'); }
    else { expect(text).not.toContain('Created by Muse'); expect(text).toContain('App backup pictures'); expect(text).toContain('Prepared scene and pictures'); }
    expect(text).toContain('Test School');
    await document.destroy();
  }
}, 30_000);

it('makes no drawing request after cancellation and reports every pending object as kept', async () => {
  const pack = fixture(); const { fake } = await client(); const controller = new AbortController(); controller.abort();
  const result = await drawSheetObjects(pack, { client: fake, signingSecret: secret }, controller.signal);
  expect(fake.draw).not.toHaveBeenCalled();
  expect(result.objects).toHaveLength(neededSheetObjectKeys(pack).length);
  expect(result.objects.every((object) => !object.accepted)).toBe(true);
});
