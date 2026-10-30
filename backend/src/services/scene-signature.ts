import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import {
  isEnglishObjective, ScenePictureSchema, SCENE_MIN_CONFIDENCE, SCENE_MAX_BYTES, ZambiaRowPictureSchema, ROW_PICTURE_MAX_BYTES,
  StoryPictureSchema, storyPictureSourceText,
  type AcceptedScenePicture, type AcceptedStoryPicture, type Activity, type Workbook,
  type ZambiaEcePack, type ZambiaEceCheckIssue, type ZambiaRowPicture,
} from '@somapath/shared';
import { answerValuesForQuestion, checkStorySceneDescription, extractCountedObject } from '../adapters/model-client/story-scene.ts';

const PNG_MAGIC = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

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
    || !bytes.subarray(0, 8).equals(PNG_MAGIC)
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

type UnsignedStory = Omit<AcceptedStoryPicture, 'signature'>;
function storyPayload(workbook: Pick<Workbook, 'objectiveId'>, activity: Activity, picture: UnsignedStory): string {
  return JSON.stringify([
    workbook.objectiveId, activity.id, storyPictureSourceText(activity),
    createHash('sha256').update(Buffer.from(picture.data, 'base64')).digest('hex'),
    picture.mime, picture.width, picture.height, picture.promptVersion, picture.imageModel, picture.segmentModel,
    picture.description, picture.objectCounts, picture.personCount, picture.countedObject,
    picture.confidences, picture.attempts, picture.durationMs,
  ]);
}

export function signStoryPicture(workbook: Pick<Workbook, 'objectiveId'>, activity: Activity, picture: UnsignedStory, secret: string): AcceptedStoryPicture {
  const signature = createHmac('sha256', secret).update(storyPayload(workbook, activity, picture)).digest('hex');
  const parsed = StoryPictureSchema.parse({ ...picture, signature });
  if (parsed.origin !== 'muse') throw new Error('Only checked story images can be signed.');
  return parsed;
}

export function storyPictureIssue(workbook: Workbook, activity: Activity, secret?: string): string | null {
  const picture = activity.picture;
  if (!picture || picture.origin !== 'muse') return null;
  const fail = 'The saved picture could not be verified and was left out.';
  const parsed = StoryPictureSchema.safeParse(picture);
  const sourceText = storyPictureSourceText(activity);
  if (!secret || !parsed.success || workbook.provider !== 'meta' || !sourceText) return fail;
  const bytes = Buffer.from(picture.data, 'base64');
  if (bytes.length > SCENE_MAX_BYTES || bytes.toString('base64') !== picture.data || !bytes.subarray(0, 8).equals(PNG_MAGIC)) return fail;
  if (picture.objectCounts.length !== picture.description.objects.length || picture.objectCounts.some((c) => c < 1)) return fail;
  if (picture.personCount !== picture.description.people.length) return fail;
  if (picture.confidences.some((n) => n < SCENE_MIN_CONFIDENCE) || picture.attempts < 1) return fail;

  const firstQuestion = activity.section === 'guided' ? activity.questions[0] : undefined;
  const counted = firstQuestion && !isEnglishObjective(workbook.objectiveId) ? extractCountedObject(firstQuestion) : null;
  if (checkStorySceneDescription(picture.description, {
    sourceText,
    answerValues: answerValuesForQuestion(firstQuestion),
    countedObject: counted,
  })) return fail;
  if (counted) {
    if (!picture.countedObject || picture.countedObject.noun !== counted.noun || picture.countedObject.allowedCount !== counted.allowedCount) return fail;
    const validCount = picture.countedObject.samCount === 0 || (counted.allowedCount !== null && picture.countedObject.samCount === counted.allowedCount);
    if (!validCount) return fail;
  }

  const expected = createHmac('sha256', secret).update(storyPayload(workbook, activity, picture)).digest();
  const supplied = Buffer.from(picture.signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected) ? null : fail;
}

export function workbookPictureIssue(workbook: Workbook, secret?: string): string | null {
  for (const activity of workbook.activities) {
    const issue = storyPictureIssue(workbook, activity, secret);
    if (issue) return issue;
  }
  return null;
}

/** Strips any unsigned, swapped or stale picture before rendering a workbook PDF. */
export function workbookPictureForExport(workbook: Workbook, secret?: string): Workbook {
  let changed = false;
  const activities = workbook.activities.map((activity) => {
    const issue = storyPictureIssue(workbook, activity, secret);
    if (!issue || !activity.picture) return activity;
    changed = true;
    const old = activity.picture;
    return {
      ...activity,
      picture: {
        origin: 'prepared' as const,
        promptVersion: old.promptVersion,
        imageModel: old.imageModel,
        segmentModel: old.segmentModel,
        attempts: 0,
        durationMs: 0,
        reason: issue,
      },
    };
  });
  return changed ? { ...workbook, activities } : workbook;
}

type UnsignedRow = Omit<ZambiaRowPicture, 'signature'>;
/** Binds the row picture to this pack's competence, the row and its checked object and number. */
function rowPayload(pack: ZambiaEcePack, row: UnsignedRow): string {
  const task = pack.learnerSheet.tasks.find((candidate) => candidate.id === row.taskId);
  const group = task?.kind === 'count-and-circle' ? task.groups.find((candidate) => candidate.sceneGroupId === row.groupId) : undefined;
  const payload = [pack.competenceId, row.taskId, row.groupId, group?.iconKey ?? null, group?.shownCount ?? null,
    createHash('sha256').update(Buffer.from(row.data, 'base64')).digest('hex'), row.mime, row.width, row.height, row.promptVersion,
    row.imageModel, row.segmentModel, row.requiredCount, row.samCount, row.confidences, row.attempts, row.durationMs];
  // Preserve signatures on saved monochrome rows, while binding every colour row to its version.
  return JSON.stringify(row.colour ? [...payload, 'colour'] : payload);
}
export function signRowPicture(pack: ZambiaEcePack, row: UnsignedRow, secret: string): ZambiaRowPicture {
  return ZambiaRowPictureSchema.parse({ ...row, signature: createHmac('sha256', secret).update(rowPayload(pack, row)).digest('hex') });
}
/** True only for a row picture this server signed for this row, with its exact count and confident matches. */
export function rowPictureValid(pack: ZambiaEcePack, row: ZambiaRowPicture, secret?: string): boolean {
  if (!secret || !ZambiaRowPictureSchema.safeParse(row).success || pack.provider !== 'meta') return false;
  const bytes = Buffer.from(row.data, 'base64');
  if (bytes.length > ROW_PICTURE_MAX_BYTES || bytes.toString('base64') !== row.data || !bytes.subarray(0, 8).equals(PNG_MAGIC)) return false;
  if (row.samCount !== row.requiredCount || row.confidences.length !== row.requiredCount || row.confidences.some((value) => value < SCENE_MIN_CONFIDENCE)) return false;
  const expected = createHmac('sha256', secret).update(rowPayload(pack, row)).digest();
  const supplied = Buffer.from(row.signature, 'hex');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}
/** Export does not trust browser images: a row that fails its proof prints the reviewed drawings instead. */
export function rowPicturesForExport(pack: ZambiaEcePack, secret?: string): ZambiaEcePack {
  const rows = pack.learnerSheet.rowPictures;
  if (!rows?.length) return pack;
  const valid = rows.filter((row) => rowPictureValid(pack, row, secret));
  return valid.length === rows.length ? pack : { ...pack, learnerSheet: { ...pack.learnerSheet, rowPictures: valid } };
}
