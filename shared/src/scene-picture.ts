import { z } from 'zod';

export const SCENE_PROMPT_VERSION = 'zambia_ece_picture_v1';
export const SCENE_IMAGE_MODEL = 'muse-image-1.0';
export const SCENE_SEGMENT_MODEL = 'sam-3.1';
export const SCENE_MAX_BYTES = 250_000;
export const SCENE_MIN_CONFIDENCE = 0.5;
export const SCENE_MAX_OVERLAP = 0.2;
const metadata = {
  promptVersion: z.literal(SCENE_PROMPT_VERSION),
  imageModel: z.literal(SCENE_IMAGE_MODEL), segmentModel: z.literal(SCENE_SEGMENT_MODEL),
  requiredCount: z.int().min(1).max(40), samCount: z.int().min(0).max(100).nullable(),
  confidences: z.array(z.number().min(0).max(1)).max(100),
  attempts: z.int().min(0).max(2), durationMs: z.int().min(0).max(300_000),
};
export const ScenePictureSchema = z.discriminatedUnion('origin', [
  z.strictObject({ ...metadata, origin: z.literal('muse'),
    mime: z.literal('image/png'),
    data: z.string().min(24).max(Math.ceil(SCENE_MAX_BYTES / 3) * 4)
      .regex(/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/),
    width: z.int().min(1).max(1200), height: z.int().min(1).max(1200),
    signature: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  z.strictObject({ ...metadata, origin: z.literal('prepared'), reason: z.string().min(1).max(240) }),
]);
export type ScenePicture = z.infer<typeof ScenePictureSchema>;
export type AcceptedScenePicture = Extract<ScenePicture, { origin: 'muse' }>;
