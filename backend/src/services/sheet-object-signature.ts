import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { neededSheetObjectKeys, SHEET_OBJECT_MAX_BYTES, ZambiaSheetObjectPictureSchema, type ZambiaEcePack, type ZambiaSheetObjectPicture } from '@somapath/shared';

type UnsignedPicture = Omit<ZambiaSheetObjectPicture, 'signature'>;
const PNG_MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
function payload(pack: ZambiaEcePack, picture: UnsignedPicture): string {
  return JSON.stringify([pack.competenceId, picture.iconKey, picture.colour === true, picture.promptVersion,
    picture.imageModel, picture.segmentModel, picture.samCount, picture.confidences, picture.attempts, picture.durationMs,
    picture.mime, picture.width, picture.height, createHash('sha256').update(Buffer.from(picture.data, 'base64')).digest('hex')]);
}
export function signSheetObject(pack: ZambiaEcePack, picture: UnsignedPicture, secret: string): ZambiaSheetObjectPicture {
  return ZambiaSheetObjectPictureSchema.parse({ ...picture, signature: createHmac('sha256', secret).update(payload(pack, picture)).digest('hex') });
}
export function sheetObjectValid(pack: ZambiaEcePack, picture: ZambiaSheetObjectPicture, secret?: string): boolean {
  if (!secret || pack.provider !== 'meta' || !ZambiaSheetObjectPictureSchema.safeParse(picture).success || !neededSheetObjectKeys(pack).includes(picture.iconKey)) return false;
  const bytes = Buffer.from(picture.data, 'base64');
  if (bytes.length > SHEET_OBJECT_MAX_BYTES || bytes.toString('base64') !== picture.data || !bytes.subarray(0, 8).equals(PNG_MAGIC)) return false;
  const expected = createHmac('sha256', secret).update(payload(pack, picture)).digest();
  const supplied = Buffer.from(picture.signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
export function sheetObjectsForExport(pack: ZambiaEcePack, secret?: string): ZambiaEcePack {
  const pictures = pack.learnerSheet.objectPictures;
  if (!pictures?.length) return pack;
  const valid = pictures.filter((picture) => sheetObjectValid(pack, picture, secret));
  return valid.length === pictures.length ? pack : { ...pack, learnerSheet: { ...pack.learnerSheet, objectPictures: valid } };
}
