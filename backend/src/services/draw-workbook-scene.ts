import {
  checkWorkbook, isEnglishObjective, SCENE_IMAGE_MODEL, SCENE_MIN_CONFIDENCE,
  SCENE_SEGMENT_MODEL, STORY_SCENE_PROMPT_VERSION, StorySceneDescriptionSchema,
  storyPictureSourceText, type DrawWorkbookPictureResponse, type StoryPicture, type Workbook,
} from '@somapath/shared';
import type { SceneImage, SceneImageClient, SegmentationBox } from '../adapters/image-client/image-client.ts';
import { preparePrintImage } from '../adapters/image-client/print-image.ts';
import { ModelClientError, type ModelClient } from '../adapters/model-client/model-client.ts';
import {
  answerValuesForQuestion, buildStoryImagePrompt, checkStorySceneDescription,
  extractCountedObject, quantifiedNouns, singularCountedNoun, storyNounGroup,
} from '../adapters/model-client/story-scene.ts';
import { UGANDA_PLACES } from '../content/characters.ts';
import { AppError } from '../errors.ts';
import { signStoryPicture } from './scene-signature.ts';
import { storySceneRefusal } from './scene-verification.ts';

interface Dependencies {
  modelClient: ModelClient;
  client: SceneImageClient;
  signingSecret: string;
  timeoutMs: number;
  /** Logs only the failure category and step, never the story, prompt or reply. */
  logger?: { warn: (details: object, message: string) => void };
}

/** The category of a failure, safe to log: our own error kind, or the error's class name. */
function failureKind(error: unknown): string {
  return error instanceof ModelClientError ? error.kind : error instanceof Error ? error.name : 'unknown';
}

/** The noun itself first; if SAM finds none in line art, its group ("fruit" or "animal"). */
export async function countStoryNoun(
  client: SceneImageClient,
  image: SceneImage,
  noun: string,
  options: { signal?: AbortSignal },
): Promise<SegmentationBox[]> {
  const singular = singularCountedNoun(noun);
  const named = await client.segment(image, singular, options);
  const group = storyNounGroup(singular);
  return named.length || !group ? named : client.segment(image, group, options);
}

export async function drawWorkbookScene(
  workbook: Workbook,
  activityId: string,
  deps: Dependencies,
  signal?: AbortSignal,
): Promise<DrawWorkbookPictureResponse> {
  const activity = workbook.activities.find((item) => item.id === activityId);
  if (!activity) throw new AppError('INVALID_INPUT', 'Choose a section in this workbook.');
  const sourceText = storyPictureSourceText(activity);
  if (!sourceText) {
    throw new AppError('INVALID_INPUT', 'Picture drawing is available for the first guided story or a speaking-card set only.');
  }
  const issues = checkWorkbook(workbook, workbook.objectiveId).filter((issue) => issue.severity === 'error');
  if (issues.length) throw new AppError('INVALID_INPUT', 'Fix the draft’s checks before drawing a picture.');

  const started = Date.now();
  let attempts = 0;
  const metadata = () => ({
    promptVersion: STORY_SCENE_PROMPT_VERSION,
    imageModel: SCENE_IMAGE_MODEL,
    segmentModel: SCENE_SEGMENT_MODEL,
    attempts,
    durationMs: Math.min(300_000, Date.now() - started),
  } as const);
  // Every refusal is logged with its reason (the studio's own wording) and the attempts, never the story itself.
  const fallback = (reason: string): DrawWorkbookPictureResponse => {
    deps.logger?.warn({ step: 'refused', reason, attempts }, 'Story picture: kept the story without a picture');
    return { accepted: false, message: reason, picture: { origin: 'prepared', ...metadata(), reason } };
  };

  if (workbook.provider === 'mock') return fallback('Demo mode makes no image calls. The story was kept without a picture.');
  if (!deps.client.available || !deps.modelClient.describeStoryScene) {
    return fallback('Muse Image needs the Meta host. Picture drawing is unavailable; the story was kept without a picture.');
  }

  const timeout = AbortSignal.timeout(deps.timeoutMs);
  const deadline = signal ? AbortSignal.any([timeout, signal]) : timeout;
  const options = { signal: deadline };

  const firstQuestion = activity.section === 'guided' ? activity.questions[0] : undefined;
  const counted = firstQuestion && !isEnglishObjective(workbook.objectiveId) ? extractCountedObject(firstQuestion) : null;
  const otherCounted = firstQuestion && !isEnglishObjective(workbook.objectiveId) ? quantifiedNouns(firstQuestion).filter((noun) => noun !== counted?.noun) : [];

  let rawDescription: unknown;
  try {
    deadline.throwIfAborted();
    rawDescription = await deps.modelClient.describeStoryScene({
      kind: activity.speaking ? 'speaking' : 'guided',
      sourceText,
      placeNames: UGANDA_PLACES,
      ...(counted || otherCounted.length ? { avoidObjects: [...(counted ? [counted.noun] : []), ...otherCounted] } : {}),
    }, options);
  } catch (error) {
    deps.logger?.warn({ step: 'describe-scene', kind: failureKind(error), aborted: deadline.aborted }, 'Story picture: scene description failed');
    const reason = deadline.aborted ? 'Scene description took too long.' : 'Muse could not describe the scene.';
    return fallback(`${reason} The story was kept without a picture.`);
  }

  const descIssue = checkStorySceneDescription(rawDescription, {
    sourceText,
    answerValues: answerValuesForQuestion(firstQuestion),
    countedObject: counted,
  });
  if (descIssue) {
    return fallback(`The scene description did not pass the checks (${descIssue}). The story was kept without a picture.`);
  }
  const description = StorySceneDescriptionSchema.parse(rawDescription);
  const listedCounted = description.objects.find((noun) => otherCounted.includes(singularCountedNoun(noun)));
  if (listedCounted) {
    return fallback(`The scene lists ${listedCounted}, which the question gives a number for. The story was kept without a picture.`);
  }
  const prompt = buildStoryImagePrompt(description, counted);

  let reason = 'The picture did not pass the scene checks.';
  for (attempts = 1; attempts <= 2; attempts++) {
    try {
      deadline.throwIfAborted();
      const image = await preparePrintImage(await deps.client.draw(prompt, options));
      deadline.throwIfAborted();
      const [objectBoxes, people, text, countedBoxes, otherBoxes] = await Promise.all([
        Promise.all(description.objects.map((noun) => countStoryNoun(deps.client, image, noun, options))),
        deps.client.segment(image, 'person', options),
        deps.client.segment(image, 'text', options),
        counted ? countStoryNoun(deps.client, image, counted.noun, options) : Promise.resolve([]),
        Promise.all(otherCounted.map((noun) => countStoryNoun(deps.client, image, noun, options))),
      ]);
      deadline.throwIfAborted();
      const allBoxes = [...objectBoxes.flat(), ...people, ...text, ...countedBoxes];
      if (allBoxes.some((box) => box.width !== image.width || box.height !== image.height)) {
        throw new ModelClientError('malformed', 'SAM returned a different coordinate space.');
      }
      // Any other noun the question counts must not be drawn: its number in the picture could not match.
      const drawnOther = otherCounted.findIndex((_, index) => (otherBoxes[index] ?? []).length > 0);
      if (drawnOther >= 0) { reason = `SAM found ${otherCounted[drawnOther]} in the picture, which the question gives a number for.`; continue; }
      reason = storySceneRefusal({
        description,
        objectBoxes,
        people,
        text,
        countedObject: counted ? { ...counted, boxes: countedBoxes } : null,
      }) ?? '';
      if (!reason) {
        // Keep only the objects SAM found: the signed description and the alt text describe what is drawn.
        const confidentObjects = objectBoxes.map((boxes) => boxes.filter((box) => box.confidence >= SCENE_MIN_CONFIDENCE));
        const kept = description.objects.map((_, index) => index).filter((index) => (confidentObjects[index]?.length ?? 0) > 0);
        const foundDescription = { ...description, objects: kept.map((index) => description.objects[index]!) };
        const confidentPeople = people.filter((box) => box.confidence >= SCENE_MIN_CONFIDENCE);
        const confidences = [...kept.flatMap((index) => confidentObjects[index]!), ...confidentPeople, ...countedBoxes.filter((box) => box.confidence >= SCENE_MIN_CONFIDENCE)]
          .slice(0, 100)
          .map((box) => Math.floor(box.confidence * 1000) / 1000);
        const unsigned = {
          origin: 'muse' as const,
          ...metadata(),
          description: foundDescription,
          objectCounts: kept.map((index) => confidentObjects[index]!.length),
          personCount: confidentPeople.length,
          countedObject: counted ? { noun: counted.noun, allowedCount: counted.allowedCount, samCount: countedBoxes.length } : null,
          confidences,
          data: image.bytes.toString('base64'),
          mime: image.mime,
          width: image.width,
          height: image.height,
        };
        const picture: StoryPicture = signStoryPicture(workbook, activity, unsigned, deps.signingSecret);
        return { accepted: true, picture, message: 'Drawn by Muse Image - checked by SAM 3.1.' };
      }
    } catch (error) {
      deps.logger?.warn({ step: 'draw-or-check', kind: failureKind(error), attempt: attempts }, 'Story picture: drawing or checking failed');
      reason = deadline.aborted ? 'Picture drawing or checking took too long.' : 'The picture service could not complete a reliable check.';
      break;
    }
  }
  attempts = Math.min(2, attempts);
  return fallback(`${reason} The story was kept without a picture.`);
}

