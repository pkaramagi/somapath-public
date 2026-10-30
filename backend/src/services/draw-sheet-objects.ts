import { neededSheetObjectKeys, MAX_SHEET_OBJECT_TYPES, SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, SHEET_OBJECT_MAX_BYTES, SHEET_OBJECT_PROMPT_VERSION, sheetObjectLabel, type ZambiaEcePack, type ZambiaEceObjectIconKey, type ZambiaSheetObjectPicture } from '@somapath/shared';
import type { SceneImageClient } from '../adapters/image-client/image-client.ts';
import { preparePrintImage } from '../adapters/image-client/print-image.ts';
import { sceneRefusal } from './scene-verification.ts';
import { sheetObjectValid, signSheetObject } from './sheet-object-signature.ts';
import { AppError } from '../errors.ts';

interface Dependencies { client: SceneImageClient; signingSecret: string; colour?: boolean; redraw?: boolean; logger?: { warn: (details: object, message: string) => void } }
const DRAW_CONCURRENCY = 2;
export function sheetObjectPrompt(iconKey: ZambiaEceObjectIconKey, colour: boolean): string {
  return `${colour ? 'Colour illustration with natural flat colours' : 'Black and white line art'} for a young learner's picture task: exactly one ${sheetObjectLabel(iconKey)}. One recognisable whole object, centred and fully visible, thick clean black outlines, plain white background. No other objects, people, text, numbers, labels, circles around the object, ticks or answer hints. Do not add a scene or decorations.`;
}

/** One checked picture per object type, reused by code without letting the model choose task counts or answers. */
export async function drawSheetObjects(pack: ZambiaEcePack, deps: Dependencies, signal: AbortSignal) {
  const keys = neededSheetObjectKeys(pack);
  if (keys.length > MAX_SHEET_OBJECT_TYPES) throw new AppError('INVALID_INPUT', 'This pack needs too many different pictures. Remove an extra practice page and try again.');
  const colour = deps.colour === true;
  const pending = keys.filter((key) => deps.redraw || !(pack.learnerSheet.objectPictures ?? []).some((picture) => picture.iconKey === key && (picture.colour === true) === colour && sheetObjectValid(pack, picture, deps.signingSecret)));
  const results: Array<{ iconKey: ZambiaEceObjectIconKey; picture?: ZambiaSheetObjectPicture; message: string }> = [];
  async function drawOne(iconKey: ZambiaEceObjectIconKey) {
    const started = Date.now(); let reason = 'The object check did not pass.';
    for (let attempts = 1; attempts <= 2; attempts++) {
      try {
        signal.throwIfAborted();
        const image = await preparePrintImage(await deps.client.draw(sheetObjectPrompt(iconKey, colour), { signal }), { maxSide: 400, maxBytes: SHEET_OBJECT_MAX_BYTES, colours: colour ? 64 : 16, trim: true, colour });
        // Exact names only: a broad category such as "animal" cannot distinguish the choices in Circle.
        const [objects, people, text] = await Promise.all([deps.client.segment(image, sheetObjectLabel(iconKey), { signal }), deps.client.segment(image, 'person', { signal }), deps.client.segment(image, 'text', { signal })]);
        if (objects.some((box) => box.width !== image.width || box.height !== image.height)) { reason = 'The object check used a different image size.'; continue; }
        reason = sceneRefusal(1, objects, people, text) ?? '';
        const confidence = objects[0]?.confidence;
        if (!reason && confidence !== undefined) {
          return { iconKey, picture: signSheetObject(pack, { iconKey, ...(colour ? { colour: true } : {}), promptVersion: SHEET_OBJECT_PROMPT_VERSION, imageModel: SCENE_IMAGE_MODEL, segmentModel: SCENE_SEGMENT_MODEL,
            samCount: 1, confidences: [Math.floor(confidence * 1000) / 1000], attempts, durationMs: Math.min(300_000, Date.now() - started),
            mime: 'image/png', data: image.bytes.toString('base64'), width: image.width, height: image.height }, deps.signingSecret), message: `SAM found one ${sheetObjectLabel(iconKey)}. Check its appearance before printing.` };
        }
      } catch {
        reason = signal.aborted ? 'Drawing or checking took too long.' : 'The picture service could not check this object.';
        break;
      }
    }
    deps.logger?.warn({ step: 'sheet-object', iconKey, reason }, 'Muse object: kept current picture or app backup');
    return { iconKey, message: `${reason} The current picture or app backup is kept.` };
  }
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(DRAW_CONCURRENCY, pending.length) }, async () => {
    while (next < pending.length && !signal.aborted) { const key = pending[next++]; if (key) results.push(await drawOne(key)); }
  }));
  for (const key of pending) if (!results.some((result) => result.iconKey === key)) results.push({ iconKey: key, message: 'Drawing stopped before this picture was ready. The current picture or app backup is kept.' });
  return {
    objectPictures: results.flatMap((result) => result.picture ? [result.picture] : []),
    objects: results.map((result) => ({ iconKey: result.iconKey, accepted: !!result.picture, message: result.message })),
  };
}
