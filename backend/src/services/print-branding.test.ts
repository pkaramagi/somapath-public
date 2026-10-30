import { expect, it } from 'vitest';
import sharp from 'sharp';
import { PrintBrandingSchema } from '@somapath/shared';
import { preparePrintBranding } from './print-branding.ts';

it('normalizes an uploaded logo to a small PNG without discarding the school heading', async () => {
  const input = await sharp({ create: { width: 800, height: 400, channels: 3, background: '#116666' } }).jpeg().toBuffer();
  const profile = PrintBrandingSchema.parse({ schoolName: 'Example school', logo: `data:image/jpeg;base64,${input.toString('base64')}` });
  const result = await preparePrintBranding(profile);
  expect(result?.schoolName).toBe('Example school');
  const metadata = await sharp(Buffer.from(result?.logo?.split(',')[1] ?? '', 'base64')).metadata();
  expect(metadata).toMatchObject({ width: 240, height: 120, format: 'png' });
  expect(metadata.exif).toBeUndefined();
});

it('rejects corrupt raster content and disguised SVG rather than silently dropping the logo', async () => {
  for (const input of ['not a picture', '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"></svg>']) {
    await expect(preparePrintBranding(PrintBrandingSchema.parse({ logo: `data:image/png;base64,${Buffer.from(input).toString('base64')}` }))).rejects.toMatchObject({ code: 'INVALID_INPUT' });
  }
});
