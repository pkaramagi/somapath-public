import {
  ROW_PICTURE_MAX_BYTES, ROW_PICTURE_PROMPT_VERSION, SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, ZAMBIA_ECE_OBJECT_ICONS,
  type DrawSheetPicturesResponse, type ZambiaEceObjectIconKey, type ZambiaEcePack, type ZambiaRowPicture,
} from '@somapath/shared';
import type { SceneImageClient } from '../adapters/image-client/image-client.ts';
import { preparePrintImage } from '../adapters/image-client/print-image.ts';
import { ModelClientError } from '../adapters/model-client/model-client.ts';
import { AppError } from '../errors.ts';
import { countObjects } from './draw-zambia-ece-scene.ts';
import { checkZambiaEcePackForUi } from './render-zambia-ece-pack.ts';
import { signRowPicture } from './scene-signature.ts';
import { sceneRefusal } from './scene-verification.ts';

interface Dependencies {
  client: SceneImageClient; signingSecret: string; timeoutMs: number;
  colour?: boolean;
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
 * Muse Image draws each counting row of the children's sheet; SAM 3.1 counts it. A row is accepted only on the
 * exact checked number, confident and separate, with no person or text; otherwise it keeps the reviewed drawings.
 * Rows are drawn at the same time, each with up to two attempts, within one deadline.
 */
export async function drawZambiaSheetPictures(pack: ZambiaEcePack, deps: Dependencies, signal?: AbortSignal): Promise<DrawSheetPicturesResponse> {
  if (checkZambiaEcePackForUi(pack).length) throw new AppError('INVALID_INPUT', 'Fix the pack checks before drawing pictures.');
  const rows = pack.learnerSheet.tasks.flatMap((task) => task.kind === 'count-and-circle'
    ? task.groups.map((group) => ({ taskId: task.id, groupId: group.sceneGroupId, iconKey: group.iconKey, count: group.shownCount })) : []);
  if (!rows.length) throw new AppError('INVALID_INPUT', 'This picture sheet has no counting rows to draw.');
  if (pack.provider === 'mock' || !deps.client.available) {
    const message = pack.provider === 'mock' ? 'Demo mode makes no image calls; the reviewed drawings are kept.' : 'Muse Image needs the Meta host; the reviewed drawings are kept.';
    return { rowPictures: [], rows: rows.map((row) => ({ taskId: row.taskId, groupId: row.groupId, accepted: false, message })) };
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

  const results = await Promise.all(rows.map(drawRow));
  return {
    rowPictures: results.flatMap((result) => result.picture ? [result.picture] : []),
    rows: rows.map((row, index) => ({ taskId: row.taskId, groupId: row.groupId, accepted: !!results[index]!.picture, message: results[index]!.message.slice(0, 240) })),
  };
}
