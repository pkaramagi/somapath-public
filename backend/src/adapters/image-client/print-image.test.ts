import { expect, it } from 'vitest';
import sharp from 'sharp';
import { preparePrintImage } from './print-image.ts';

it('keeps colour for a colour picture and retains monochrome as the default preparation', async () => {
  const bytes = await sharp({ create: { width: 30, height: 20, channels: 3, background: '#f07010' } }).png().toBuffer();
  const colour = await preparePrintImage({ bytes, mime: 'image/png' }, { colour: true });
  const mono = await preparePrintImage({ bytes, mime: 'image/png' });
  const colouredPixel = await sharp(colour.bytes).removeAlpha().raw().toBuffer();
  const monoPixel = await sharp(mono.bytes).removeAlpha().toColourspace('srgb').raw().toBuffer();
  expect(colouredPixel[0]).toBeGreaterThan(colouredPixel[1] ?? 255);
  expect(colouredPixel[1]).toBeGreaterThan(colouredPixel[2] ?? 255);
  expect(monoPixel[0]).toBe(monoPixel[1]);
  expect(monoPixel[1]).toBe(monoPixel[2]);
  expect(colour.width).toBe(30); expect(colour.height).toBe(20);
});
