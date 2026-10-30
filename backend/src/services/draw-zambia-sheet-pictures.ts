import {
  ROW_PICTURE_MAX_BYTES, ROW_PICTURE_PROMPT_VERSION, SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, ZAMBIA_ECE_OBJECT_ICONS,
  neededSheetObjectKeys, MAX_SHEET_OBJECT_TYPES,
  type DrawSheetPicturesResponse, type ZambiaEceObjectIconKey, type ZambiaEcePack, type ZambiaRowPicture,
} from '@somapath/shared';
import type { SceneImageClient } from '../adapters/image-client/image-client.ts';
import { preparePrintImage } from '../adapters/image-client/print-image.ts';
import { ModelClientError } from '../adapters/model-client/model-client.ts';
import { AppError } from '../errors.ts';
import { countObjects } from './draw-zambia-ece-scene.ts';
import { checkZambiaEcePackForUi } from './render-zambia-ece-pack.ts';
import { signRowPicture, rowPictureValid } from './scene-signature.ts';
import { drawSheetObjects } from './draw-sheet-objects.ts';
import { sceneRefusal } from './scene-verification.ts';

interface Dependencies {
  client: SceneImageClient; signingSecret: string; timeoutMs: number;
  colour?: boolean;
  redraw?: boolean;
  /** Logs only the row, the step and the reason, never an image or a reply. */
  logger?: { warn: (details: object, message: string) => void };
}

/** The drawing prompt comes only from the checked row: the object and its exact number. */
export function rowPrompt(iconKey: ZambiaEceObjectIconKey, count: number, colour = false): string {
  const icon = ZAMBIA_ECE_OBJECT_ICONS[iconKey];
  return (colour ? 'Colour illustration with natural flat colours and thick black outlines' : 'Black and white line art') + ' for a children\'s counting worksheet: exactly ' + count + ' ' + (count === 1 ? icon.label : icon.plural)
    + ' in one row, evenly spaced, all the same size, not touching or overlapping. Plain white background, thick clean outlines, no shading,'
    + ' no table, no other objects, no text, no numbers, no people.';
}

/**
 * Draw missing counting rows plus reusable objects for the sheet and added practice. Existing valid pictures
 * stay in place unless redraw is explicit. Counts, choices, order and size rules remain checked task data.
 * Each row/object has at most two attempts; all work shares one deadline and object drawing uses two workers.
 */
export async function drawZambiaSheetPictures(pack: ZambiaEcePack, deps: Dependencies, signal?: AbortSignal): Promise<DrawSheetPicturesResponse> {
  if (checkZambiaEcePackForUi(pack).length) throw new AppError('INVALID_INPUT', 'Fix the pack checks before drawing pictures.');
  const groups = pack.learnerSheet.tasks.flatMap((task) => task.kind === 'count-and-circle'
    ? task.groups.map((group) => ({ taskId: task.id, groupId: group.sceneGroupId, iconKey: group.iconKey, count: group.shownCount })) : []);
  const objectKeys = neededSheetObjectKeys(pack);
  if (!groups.length && !objectKeys.length) throw new AppError('INVALID_INPUT', 'This pack has no supported picture tasks to draw.');
  if (objectKeys.length > MAX_SHEET_OBJECT_TYPES) throw new AppError('INVALID_INPUT', 'Remove an extra practice page to reduce the number of different pictures.');
  const rows = groups.filter((group) => deps.redraw || !(pack.learnerSheet.rowPictures ?? []).some((row) => row.taskId === group.taskId && row.groupId === group.groupId && (row.colour === true) === (deps.colour === true) && rowPictureValid(pack, row, deps.signingSecret)));
  if (pack.provider === 'mock' || !deps.client.available) {
    const message = pack.provider === 'mock' ? 'Demo mode makes no image calls; the reviewed drawings are kept.' : 'Muse Image needs the Meta host; the reviewed drawings are kept.';
    return { rowPictures: [], rows: rows.map((row) => ({ taskId: row.taskId, groupId: row.groupId, accepted: false, message })), objectPictures: [], objects: objectKeys.map((iconKey) => ({ iconKey, accepted: false, message })) };
  }
  const timeout = AbortSignal.timeout(deps.timeoutMs);
  const deadline = signal ? AbortSignal.any([timeout, signal]) : timeout;
  const options = { signal: deadline };

  const drawRow = async (row: typeof rows[number]): Promise<{ picture?: ZambiaRowPicture; message: string }> => {
    const started = Date.now();
    const plural = ZAMBIA_ECE_OBJECT_ICONS[row.iconKey].plural;
    let reason = 'The drawing did not pass the counting checks.';
    for (let attempts = 1; attempts <= 2; attempts++) {
      try {
        deadline.throwIfAborted();
        const image = await preparePrintImage(await deps.client.draw(rowPrompt(row.iconKey, row.count, deps.colour), options), { maxSide: 640, maxBytes: ROW_PICTURE_MAX_BYTES, colours: deps.colour ? 64 : 16, trim: true, colour: deps.colour ?? false });
        const [objects, people, text] = await Promise.all([
          countObjects(deps.client, image, row.iconKey, options), deps.client.segment(image, 'person', options), deps.client.segment(image, 'text', options),
        ]);
        if (objects.some((box) => box.width !== image.width || box.height !== image.height)) throw new ModelClientError('malformed', 'SAM returned a different coordinate space.');
        reason = sceneRefusal(row.count, objects, people, text) ?? '';
        if (!reason) {
          const picture = signRowPicture(pack, {
            taskId: row.taskId, groupId: row.groupId, promptVersion: ROW_PICTURE_PROMPT_VERSION, imageModel: SCENE_IMAGE_MODEL, segmentModel: SCENE_SEGMENT_MODEL,
            ...(deps.colour ? { colour: true } : {}),
            requiredCount: row.count, samCount: objects.length, confidences: objects.map((box) => Math.floor(box.confidence * 1000) / 1000),
            attempts, durationMs: Math.min(300_000, Date.now() - started), mime: 'image/png', data: image.bytes.toString('base64'), width: image.width, height: image.height,
          }, deps.signingSecret);
          return { picture, message: `SAM 3.1 counted ${row.count} ${plural}.` };
        }
      } catch (error) {
        deps.logger?.warn({ step: 'sheet-row', row: row.groupId, kind: error instanceof ModelClientError ? error.kind : 'error', aborted: deadline.aborted }, 'Sheet picture: drawing or checking failed');
        reason = deadline.aborted ? 'Drawing or checking took too long.' : 'The picture service could not complete a reliable check.';
        break;
      }
    }
    deps.logger?.warn({ step: 'sheet-row', row: row.groupId, reason }, 'Sheet picture: kept the reviewed drawings');
    return { message: `${reason} The reviewed drawings were kept.` };
  };

  const [results, objects] = await Promise.all([Promise.all(rows.map(drawRow)), drawSheetObjects(pack, deps, deadline)]);
  return {
    rowPictures: results.flatMap((result) => result.picture ? [result.picture] : []),
    rows: rows.map((row, index) => ({ taskId: row.taskId, groupId: row.groupId, accepted: !!results[index]!.picture, message: results[index]!.message.slice(0, 240) })),
    ...objects,
  };
}
