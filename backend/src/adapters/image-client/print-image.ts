import sharp from 'sharp';
import { SCENE_MAX_BYTES } from '@somapath/shared';
import { ModelClientError } from '../model-client/model-client.ts';
import type { SceneImage } from './image-client.ts';

/** Convert/resize before SAM runs, so it checks precisely the pixels later signed and printed. */
export async function preparePrintImage(image: SceneImage, limits: { maxSide?: number; maxBytes?: number; colours?: number } = {}) {
  const { maxSide = 1200, maxBytes = SCENE_MAX_BYTES, colours = 32 } = limits;
  if (image.bytes.length > 10 * 1024 * 1024) throw new ModelClientError('malformed', 'Image input too large.');
  try {
    const { data, info } = await sharp(image.bytes, { limitInputPixels: 8_000_000, animated: false })
      .rotate().resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).greyscale().png({ palette: true, colours }).toBuffer({ resolveWithObject: true });
    if (data.length > maxBytes) throw new Error('Image too large.');
    return { bytes: data, mime: 'image/png' as const, width: info.width, height: info.height };
  } catch { throw new ModelClientError('malformed', 'The picture could not fit the print size limit.'); }
}
