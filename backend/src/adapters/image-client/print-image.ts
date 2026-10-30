import sharp from 'sharp';
import { SCENE_MAX_BYTES } from '@somapath/shared';
import { ModelClientError } from '../model-client/model-client.ts';
import type { SceneImage } from './image-client.ts';

/** Convert/resize before SAM runs, so it checks precisely the pixels later signed and printed. */
export async function preparePrintImage(image: SceneImage, limits: { maxSide?: number; maxBytes?: number; colours?: number; trim?: boolean; colour?: boolean } = {}) {
  const { maxSide = 1200, maxBytes = SCENE_MAX_BYTES, colours = 32, trim = false, colour = false } = limits;
  if (image.bytes.length > 10 * 1024 * 1024) throw new ModelClientError('malformed', 'Image input too large.');
  try {
    // Counting rows trim the white border first (a separate pass, so trimming happens before resizing), so the
    // objects print large; SAM then checks exactly these pixels.
    const source = trim
      ? await sharp(image.bytes, { limitInputPixels: 8_000_000, animated: false }).rotate().flatten({ background: '#ffffff' }).trim({ background: '#ffffff', threshold: 20 }).extend({ top: 12, bottom: 12, left: 12, right: 12, background: '#ffffff' }).png().toBuffer()
      : image.bytes;
    const pipeline = sharp(source, { limitInputPixels: 8_000_000, animated: false })
      .rotate().resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' });
    if (!colour) pipeline.greyscale();
    const { data, info } = await pipeline.png({ palette: true, colours }).toBuffer({ resolveWithObject: true });
    if (data.length > maxBytes) throw new Error('Image too large.');
    return { bytes: data, mime: 'image/png' as const, width: info.width, height: info.height };
  } catch { throw new ModelClientError('malformed', 'The picture could not fit the print size limit.'); }
}
