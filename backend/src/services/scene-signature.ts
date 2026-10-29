import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { ScenePictureSchema, SCENE_MIN_CONFIDENCE, SCENE_MAX_BYTES, type AcceptedScenePicture, type ZambiaEcePack, type ZambiaEceCheckIssue } from '@somapath/shared';

type Unsigned = Omit<AcceptedScenePicture, 'signature'>;
function payload(pack: ZambiaEcePack, picture: Unsigned): string {
  return JSON.stringify([
    pack.competenceId, pack.scene.setting.place, pack.parentTakeHome.colouring,
    createHash('sha256').update(Buffer.from(picture.data, 'base64')).digest('hex'),
    picture.mime, picture.width, picture.height, picture.promptVersion, picture.imageModel, picture.segmentModel,
    picture.requiredCount, picture.samCount, picture.confidences, picture.attempts, picture.durationMs,
  ]);
}
export function signScenePicture(pack: ZambiaEcePack, picture: Unsigned, secret: string): AcceptedScenePicture {
  const signature = createHmac('sha256', secret).update(payload(pack, picture)).digest('hex');
  const parsed = ScenePictureSchema.parse({ ...picture, signature });
  if (parsed.origin !== 'muse') throw new Error('Only checked images can be signed.');
  return parsed;
}
export function scenePictureIssue(pack: ZambiaEcePack, secret?: string): ZambiaEceCheckIssue | null {
  const picture = pack.parentTakeHome.picture;
  if (!picture || picture.origin !== 'muse') return null;
  const fail = (): ZambiaEceCheckIssue => ({ code: 'PROVENANCE_INVALID', path: 'pack.parentTakeHome.picture',
    message: 'The saved picture could not be verified. Use the studio-drawn scene or draw another picture.' });
  const parsed = ScenePictureSchema.safeParse(picture);
  if (!secret || !parsed.success || pack.provider !== 'meta' || !pack.parentTakeHome.colouring) return fail();
  const bytes = Buffer.from(picture.data, 'base64');
  if (bytes.length > SCENE_MAX_BYTES || bytes.toString('base64') !== picture.data
    || !bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    || picture.requiredCount !== pack.parentTakeHome.colouring.count || picture.samCount !== picture.requiredCount
    || picture.confidences.length !== picture.requiredCount || picture.confidences.some((n) => n < SCENE_MIN_CONFIDENCE)
    || picture.attempts < 1) return fail();
  const expected = createHmac('sha256', secret).update(payload(pack, picture)).digest();
  const supplied = Buffer.from(picture.signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected) ? null : fail();
}
/** Export does not trust browser images. A failed proof becomes a labelled vector fallback, not a render error. */
export function scenePictureForExport(pack: ZambiaEcePack, secret?: string): ZambiaEcePack {
  if (!scenePictureIssue(pack, secret)) return pack;
  const old = pack.parentTakeHome.picture;
  if (!old) return pack;
  return { ...pack, parentTakeHome: { ...pack.parentTakeHome, picture: {
    origin: 'prepared', imageModel: old.imageModel, segmentModel: old.segmentModel, promptVersion: old.promptVersion,
    requiredCount: pack.parentTakeHome.colouring?.count ?? old.requiredCount,
    samCount: null, confidences: [], attempts: 0, durationMs: 0,
    reason: 'The saved picture could not be verified. The studio-drawn scene was kept.',
  } } };
}
