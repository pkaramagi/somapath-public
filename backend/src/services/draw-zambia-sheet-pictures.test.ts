import { describe, expect, it, vi } from 'vitest';
import { checkZambiaEcePack, type ZambiaEcePack } from '@somapath/shared';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { SceneImage, SceneImageClient, SegmentationBox } from '../adapters/image-client/image-client.ts';
import { aiScenePack } from '../adapters/image-client/scene-fixture.test-data.ts';
import { createZambiaEcePdfRenderer } from '../adapters/pdf/zambia-ece-document.tsx';
import { findZambiaEceRecord } from '../content/zambia-ece/bank.ts';
import { drawZambiaSheetPictures, rowPrompt } from './draw-zambia-sheet-pictures.ts';
import { renderZambiaEcePack } from './render-zambia-ece-pack.ts';
import { rowPictureValid, rowPicturesForExport } from './scene-signature.ts';

const secret = 'test-scene-signing-key-never-production';
import sharp from 'sharp';
/** Each fake drawing is a white picture whose width encodes the count asked for, so rows drawn at the same time stay apart. */
// A thin black frame keeps the drawing's size when the service trims the white border (it then adds 12 px each side).
const drawingFor = async (count: number) => sharp(await sharp({ create: { width: 300 + count * 10, height: 200, channels: 3, background: '#ffffff' } }).png().toBuffer())
  .extend({ top: 2, bottom: 2, left: 2, right: 2, background: '#000000' }).png().toBuffer();
const boxes = (count: number, width: number, height: number): SegmentationBox[] => Array.from({ length: count }, (_, i) => ({
  x1: 5 + i * 20, y1: 40, x2: 15 + i * 20, y2: 80, width, height, confidence: 0.8 }));
/** The counting pack has rows of 2, 4 and 5 oranges; the fake SAM counts what each drawing asked for, or one too many for one row. */
function client(wrongFor?: number): SceneImageClient & { draw: ReturnType<typeof vi.fn> } {
  return {
    available: true,
    draw: vi.fn(async (prompt: string) => ({ bytes: await drawingFor(Number(/exactly (\d+)/.exec(prompt)?.[1] ?? 0)), mime: 'image/png' as const })),
    segment: vi.fn(async (image: SceneImage, noun: string) => {
      if (noun === 'person' || noun === 'text') return [];
      // The service passes the converted picture, which carries its size.
      const { width = 300, height = 0 } = image as SceneImage & { width?: number; height?: number };
      const asked = (width - 300 - 4 - 24) / 10;
      return boxes(asked === wrongFor ? asked + 1 : asked, width, height);
    }),
  };
}
const deps = (fake: SceneImageClient) => ({ client: fake, signingSecret: secret, timeoutMs: 10_000 });

describe('counting rows drawn by Muse Image and counted by SAM 3.1', () => {
  it('writes the prompt from the checked row only', () => {
    expect(rowPrompt('orange-outline', 4)).toMatch(/exactly 4 oranges in one row/);
    expect(rowPrompt('orange-outline', 1)).toMatch(/exactly 1 orange in one row/);
  });

  it('accepts every row SAM counts exactly, signs them, and the pack checks still pass', async () => {
    const pack = aiScenePack();
    const result = await drawZambiaSheetPictures(pack, deps(client()));
    expect(result.rows.map((row) => row.accepted)).toEqual([true, true, true]);
    const next: ZambiaEcePack = { ...pack, learnerSheet: { ...pack.learnerSheet, rowPictures: result.rowPictures } };
    expect(checkZambiaEcePack(next, findZambiaEceRecord(pack.competenceId)!)).toEqual([]);
    expect(result.rowPictures.every((row) => rowPictureValid(next, row, secret))).toBe(true);
  });

  it('keeps the reviewed drawings for a row SAM miscounts, after a second try, and accepts the others', async () => {
    const fake = client(4);
    const result = await drawZambiaSheetPictures(aiScenePack(), deps(fake));
    expect(result.rows.map((row) => row.accepted)).toEqual([true, false, true]);
    expect(result.rows[1]!.message).toMatch(/SAM counted 5 objects; 4 were required.*reviewed drawings were kept/);
    expect(fake.draw).toHaveBeenCalledTimes(4);
  });

  it('makes no image call in demo mode', async () => {
    const fake = client();
    const result = await drawZambiaSheetPictures({ ...aiScenePack(), provider: 'mock', demoLabel: 'Demo content — not from live Muse' }, deps(fake));
    expect(result.rowPictures).toEqual([]);
    expect(fake.draw).not.toHaveBeenCalled();
  });

  it('prints drawn rows on one A4 page, and prints the reviewed drawings for a tampered or wrongly signed row', async () => {
    const pack = aiScenePack();
    const { rowPictures } = await drawZambiaSheetPictures(pack, deps(client()));
    const next: ZambiaEcePack = { ...pack, learnerSheet: { ...pack.learnerSheet, rowPictures } };
    const pdf = await renderZambiaEcePack(next, { part: 'learner-sheet', reviewed: true }, createZambiaEcePdfRenderer(), secret);
    const document = await getDocument({ data: new Uint8Array(pdf) }).promise;
    expect(document.numPages).toBe(1);
    const text = (await (await document.getPage(1)).getTextContent()).items.flatMap((item) => 'str' in item ? [item.str] : []).join(' ');
    expect(text).toContain('Counting pictures drawn by Muse Image (Meta) and counted by SAM 3.1');
    const tampered: ZambiaEcePack = { ...next, learnerSheet: { ...next.learnerSheet, rowPictures: rowPictures.map((row, index) => index === 0 ? { ...row, samCount: row.samCount } : { ...row, signature: 'a'.repeat(64) }) } };
    expect(rowPicturesForExport(tampered, secret).learnerSheet.rowPictures).toHaveLength(1);
    expect(rowPicturesForExport(next, secret + 'rotated').learnerSheet.rowPictures).toHaveLength(0);
  }, 30_000);
});
