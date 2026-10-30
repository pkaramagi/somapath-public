import { z } from 'zod';

export const SCENE_PROMPT_VERSION = 'zambia_ece_picture_v1' as const;
export const STORY_SCENE_PROMPT_VERSION = 'uganda_story_picture_v1' as const;
export const SCENE_IMAGE_MODEL = 'muse-image-1.0' as const;
export const SCENE_SEGMENT_MODEL = 'sam-3.1' as const;
export const SCENE_MAX_BYTES = 250_000;
export const SCENE_MIN_CONFIDENCE = 0.5;
export const SCENE_MAX_OVERLAP = 0.2;

const base64Png = z.string().min(24).max(Math.ceil(SCENE_MAX_BYTES / 3) * 4)
  .regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/);

const metadata = {
  promptVersion: z.literal(SCENE_PROMPT_VERSION),
  imageModel: z.literal(SCENE_IMAGE_MODEL), segmentModel: z.literal(SCENE_SEGMENT_MODEL),
  requiredCount: z.int().min(1).max(40), samCount: z.int().min(0).max(100).nullable(),
  confidences: z.array(z.number().min(0).max(1)).max(100),
  attempts: z.int().min(0).max(2), durationMs: z.int().min(0).max(300_000),
};
export const ScenePictureSchema = z.discriminatedUnion('origin', [
  z.strictObject({ ...metadata, origin: z.literal('muse'),
    mime: z.literal('image/png'), data: base64Png,
    width: z.int().min(1).max(1200), height: z.int().min(1).max(1200),
    signature: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  z.strictObject({ ...metadata, origin: z.literal('prepared'), reason: z.string().min(1).max(240) }),
]);
export type ScenePicture = z.infer<typeof ScenePictureSchema>;
export type AcceptedScenePicture = Extract<ScenePicture, { origin: 'muse' }>;

/** Structured scene description returned by Muse Spark before Muse Image draws a Uganda story or speaking card. */
export const StorySceneDescriptionSchema = z.strictObject({
  setting: z.string().trim().min(2).max(80),
  place: z.string().trim().min(2).max(40).nullable(),
  people: z.array(z.string().trim().min(3).max(40)).max(2),
  objects: z.array(z.string().trim().min(2).max(30)).min(1).max(3),
});
export type StorySceneDescription = z.infer<typeof StorySceneDescriptionSchema>;

export const StoryCountedObjectCheckSchema = z.strictObject({
  noun: z.string().trim().min(2).max(30),
  /** Null when the task has multiple numbers or a count SAM cannot verify, so 0 may be drawn. */
  allowedCount: z.int().min(1).max(40).nullable(),
  samCount: z.int().min(0).max(100),
});
export type StoryCountedObjectCheck = z.infer<typeof StoryCountedObjectCheckSchema>;

const storyMetadata = {
  promptVersion: z.literal(STORY_SCENE_PROMPT_VERSION),
  imageModel: z.literal(SCENE_IMAGE_MODEL), segmentModel: z.literal(SCENE_SEGMENT_MODEL),
  attempts: z.int().min(0).max(2), durationMs: z.int().min(0).max(300_000),
};

export const StoryPictureSchema = z.discriminatedUnion('origin', [
  z.strictObject({ ...storyMetadata, origin: z.literal('muse'),
    description: StorySceneDescriptionSchema,
    objectCounts: z.array(z.int().min(1).max(100)).min(1).max(3),
    personCount: z.int().min(0).max(2),
    countedObject: StoryCountedObjectCheckSchema.nullable(),
    confidences: z.array(z.number().min(0).max(1)).max(100),
    mime: z.literal('image/png'), data: base64Png,
    width: z.int().min(1).max(1200), height: z.int().min(1).max(1200),
    signature: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  z.strictObject({ ...storyMetadata, origin: z.literal('prepared'), reason: z.string().min(1).max(240) }),
]);
export type StoryPicture = z.infer<typeof StoryPictureSchema>;
export type AcceptedStoryPicture = Extract<StoryPicture, { origin: 'muse' }>;

export function storyPictureAlt(description: StorySceneDescription): string {
  const where = description.place ? `${description.setting} in ${description.place}` : description.setting;
  const who = description.people.length ? ` with ${description.people.join(' and ')}` : '';
  return `Line drawing of ${where}${who}, showing ${description.objects.join(', ')}.`;
}

const IRREGULAR_FORMS: Readonly<Record<string, readonly string[]>> = {
  woman: ['women'], women: ['woman'], man: ['men'], men: ['man'],
  child: ['children'], children: ['child'], person: ['people'], people: ['person'],
  foot: ['feet'], feet: ['foot'], tooth: ['teeth'], teeth: ['tooth'],
  loaf: ['loaves'], loaves: ['loaf'], leaf: ['leaves'], leaves: ['leaf'],
  shelf: ['shelves'], shelves: ['shelf'], knife: ['knives'], knives: ['knife'],
  calf: ['calves'], calves: ['calf'], half: ['halves'], halves: ['half'],
};

function wordForms(word: string): string[] {
  const w = word.toLowerCase();
  const forms = new Set<string>([w, `${w}s`, `${w}es`, ...(IRREGULAR_FORMS[w] ?? [])]);
  if (w.endsWith('y') && w.length > 2) forms.add(`${w.slice(0, -1)}ies`);
  if (w.endsWith('ies') && w.length > 3) forms.add(`${w.slice(0, -3)}y`);
  if (w.endsWith('f') && w.length > 2) forms.add(`${w.slice(0, -1)}ves`);
  if (w.endsWith('fe') && w.length > 3) forms.add(`${w.slice(0, -2)}ves`);
  if (w.endsWith('ves') && w.length > 4) { forms.add(`${w.slice(0, -3)}f`); forms.add(`${w.slice(0, -3)}fe`); }
  if (w.endsWith('es') && w.length > 3) { forms.add(w.slice(0, -2)); forms.add(w.slice(0, -1)); }
  if (w.endsWith('s') && w.length > 2) forms.add(w.slice(0, -1));
  return [...forms].map((f) => f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
}

/**
 * Everyday things a drawing of almost any Ugandan scene can show, which SAM finds reliably. A scene may list
 * them even when the story does not name them (a story may name only "a stage"); any of them the question gives
 * a number for is still refused by the counted-noun checks.
 */
export const SETTING_OBJECTS: readonly string[] = ['table', 'chair', 'bench', 'tree', 'basket', 'bag', 'book', 'pot', 'cup', 'bucket', 'bicycle', 'house', 'door', 'window', 'plant', 'mat'];

/** A scene object is allowed when the story names it or it is an everyday setting object. */
export function sceneObjectAllowed(noun: string, text: string): boolean {
  return storyTermInText(noun, text) || SETTING_OBJECTS.includes(noun.trim().toLowerCase());
}

/** True when `term` (or its singular/plural inflection) appears as a whole word or phrase in `text`. */
export function storyTermInText(term: string, text: string): boolean {
  const words = term.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return false;
  const last = words.at(-1)!;
  const prefix = words.slice(0, -1).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
  const pattern = prefix ? `\\b${prefix}\\s+(?:${wordForms(last).join('|')})\\b` : `\\b(?:${wordForms(last).join('|')})\\b`;
  return new RegExp(pattern, 'i').test(text);
}

/**
 * A counting row on the children's picture sheet drawn by Muse Image and counted by SAM 3.1: exactly the row's
 * checked number of objects, signed by the server. Rows without one print the reviewed drawings.
 */
export const ROW_PICTURE_PROMPT_VERSION = 'zambia_ece_row_picture_v1';
export const ROW_PICTURE_MAX_BYTES = 120_000;
export const ZambiaRowPictureSchema = z.strictObject({
  taskId: z.string().min(1).max(60), groupId: z.string().min(1).max(60),
  /** Absent on existing black-and-white drawings. Each print version is checked and signed separately. */
  colour: z.boolean().optional(),
  promptVersion: z.literal(ROW_PICTURE_PROMPT_VERSION),
  imageModel: z.literal(SCENE_IMAGE_MODEL), segmentModel: z.literal(SCENE_SEGMENT_MODEL),
  requiredCount: z.int().min(1).max(20), samCount: z.int().min(1).max(20),
  confidences: z.array(z.number().min(0).max(1)).max(20),
  attempts: z.int().min(1).max(2), durationMs: z.int().min(0).max(300_000),
  mime: z.literal('image/png'),
  data: z.string().min(24).max(Math.ceil(ROW_PICTURE_MAX_BYTES / 3) * 4).regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/),
  width: z.int().min(1).max(800), height: z.int().min(1).max(800),
  signature: z.string().regex(/^[a-f0-9]{64}$/),
});
export type ZambiaRowPicture = z.infer<typeof ZambiaRowPictureSchema>;
