import sharp from 'sharp';
import { hasPrintBranding, MAX_SCHOOL_LOGO_BYTES, type PrintBranding } from '@somapath/shared';
import { AppError } from '../errors.ts';

/** Decode untrusted raster input with a pixel cap; PDF renderers receive a small, metadata-free PNG. */
export async function preparePrintBranding(branding: PrintBranding | undefined): Promise<PrintBranding | undefined> {
  if (!branding || !hasPrintBranding(branding)) return undefined;
  if (!branding.logo) return branding;
  try {
    const bytes = Buffer.from(branding.logo.slice(branding.logo.indexOf(',') + 1), 'base64');
    if (bytes.length > MAX_SCHOOL_LOGO_BYTES) throw new Error('Logo too large');
    const image = sharp(bytes, { limitInputPixels: 4_000_000, animated: false });
    const metadata = await image.metadata();
    if (!['png', 'jpeg'].includes(metadata.format ?? '') || (metadata.pages ?? 1) !== 1) throw new Error('Unsupported logo');
    const logo = await image.resize(240, 120, { fit: 'inside', withoutEnlargement: true }).png().toBuffer();
    return { ...branding, logo: `data:image/png;base64,${logo.toString('base64')}` };
  } catch {
    throw new AppError('INVALID_INPUT', 'The school logo could not be read. Choose a small PNG or JPEG image, or remove it.');
  }
}
