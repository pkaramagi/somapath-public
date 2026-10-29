import {
  SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, SCENE_PROMPT_VERSION, ZAMBIA_ECE_OBJECT_ICONS,
  type DrawZambiaSceneResponse, type ZambiaEcePack, type ScenePicture, type ZambiaEceObjectIconKey,
} from '@somapath/shared';
import type { SceneImage, SceneImageClient, SegmentationBox } from '../adapters/image-client/image-client.ts';
import { ModelClientError } from '../adapters/model-client/model-client.ts';
import { preparePrintImage } from '../adapters/image-client/print-image.ts';
import { checkZambiaEcePackForUi } from './render-zambia-ece-pack.ts';
import { signScenePicture } from './scene-signature.ts';
import { sceneRefusal } from './scene-verification.ts';
import { AppError } from '../errors.ts';

export function scenePrompt(pack: ZambiaEcePack): string {
  const scene = pack.parentTakeHome.colouring;
  if (!scene) throw new AppError('INVALID_INPUT', 'This pack has no counting scene to draw.');
  const icon = ZAMBIA_ECE_OBJECT_ICONS[scene.iconKey];
  return 'Black and white line art colouring page for children aged 4 to 5: a simple market stall table in '
    + pack.scene.setting.place + ', Zambia, with exactly ' + scene.count + ' ' + icon.plural
    + ' on the table, spaced apart, not overlapping. Thick clean outlines, white background, no shading, no text, no people.';
}
interface Dependencies { client: SceneImageClient; signingSecret: string; timeoutMs: number }

/** SAM's word for each group: in live tests SAM found 0 "mango" in clean line art but every mango as "fruit". */
const GROUP_NOUNS: Partial<Record<string, string>> = { food: 'fruit', animal: 'animal' };

/** The picture's own name first; if SAM finds none, its group. The exact count is still required either way. */
export async function countObjects(client: SceneImageClient, image: SceneImage, iconKey: ZambiaEceObjectIconKey, options: { signal?: AbortSignal }): Promise<SegmentationBox[]> {
  const icon = ZAMBIA_ECE_OBJECT_ICONS[iconKey];
  const named = await client.segment(image, icon.label, options);
  const group = GROUP_NOUNS[icon.category];
  return named.length || !group ? named : client.segment(image, group, options);
}
export async function drawZambiaEceScene(pack: ZambiaEcePack, deps: Dependencies, signal?: AbortSignal): Promise<DrawZambiaSceneResponse> {
  const issues = checkZambiaEcePackForUi(pack);
  if (issues.length) throw new AppError('INVALID_INPUT', 'Fix the pack checks before drawing a picture.');
  const scene = pack.parentTakeHome.colouring;
  if (!scene || !pack.learnerSheet.tasks.some((task) => task.kind === 'count-and-circle')) {
    throw new AppError('INVALID_INPUT', 'Picture drawing is available for counting take-home assignments only.');
  }
  const started = Date.now(); let attempts = 0; let samCount: number | null = null; let confidences: number[] = [];
  const metadata = () => ({ promptVersion: SCENE_PROMPT_VERSION, imageModel: SCENE_IMAGE_MODEL, segmentModel: SCENE_SEGMENT_MODEL,
    requiredCount: scene.count, samCount, confidences, attempts, durationMs: Math.min(300_000, Date.now() - started) } as const);
  const fallback = (reason: string): DrawZambiaSceneResponse => ({
    accepted: false, message: reason, picture: { origin: 'prepared', ...metadata(), reason },
  });
  if (pack.provider === 'mock') return fallback('Demo mode makes no image calls. The studio-drawn scene was kept.');
  if (!deps.client.available) return fallback('Muse Image needs the Meta host. Picture drawing is unavailable; the studio-drawn scene was kept.');
  const timeout = AbortSignal.timeout(deps.timeoutMs);
  const deadline = signal ? AbortSignal.any([timeout, signal]) : timeout;
  const options = { signal: deadline };
  let reason = 'The picture did not pass the counting checks.';
  for (attempts = 1; attempts <= 2; attempts++) {
    try {
      deadline.throwIfAborted();
      const image = await preparePrintImage(await deps.client.draw(scenePrompt(pack), options));
      deadline.throwIfAborted();
      const [objects, people, text] = await Promise.all([
        countObjects(deps.client, image, scene.iconKey, options), deps.client.segment(image, 'person', options), deps.client.segment(image, 'text', options),
      ]);
      deadline.throwIfAborted();
      if (objects.some((box) => box.width !== image.width || box.height !== image.height)) {
        throw new ModelClientError('malformed', 'SAM returned a different coordinate space.');
      }
      samCount = objects.length; confidences = objects.map((box) => Math.floor(box.confidence * 1000) / 1000);
      reason = sceneRefusal(scene.count, objects, people, text) ?? '';
      if (!reason) {
        const unsigned = { origin: 'muse' as const, ...metadata(), data: image.bytes.toString('base64'),
          mime: image.mime, width: image.width, height: image.height };
        const picture: ScenePicture = signScenePicture(pack, unsigned, deps.signingSecret);
        return { accepted: true, picture, message: 'Drawn by Muse Image - SAM 3.1 counted ' + scene.count + ' ' + ZAMBIA_ECE_OBJECT_ICONS[scene.iconKey].plural + '.' };
      }
    } catch {
      // Any transport/format/conversion failure is safe and bounded; never log the response or image.
      reason = deadline.aborted ? 'Picture drawing or checking took too long.' : 'The picture service could not complete a reliable check.';
      break;
    }
  }
  attempts = Math.min(2, attempts);
  return fallback(reason + ' The studio-drawn scene was kept.');
}
