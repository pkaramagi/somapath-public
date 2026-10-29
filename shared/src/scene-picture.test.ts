import { describe, expect, it } from 'vitest';
import { ScenePictureSchema, SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, SCENE_PROMPT_VERSION } from './scene-picture.ts';
const prepared = { origin: 'prepared', imageModel: SCENE_IMAGE_MODEL, segmentModel: SCENE_SEGMENT_MODEL, promptVersion: SCENE_PROMPT_VERSION,
  requiredCount: 5, samCount: null, confidences: [], attempts: 0, durationMs: 0, reason: 'Demo mode keeps the studio drawing.' };
describe('bounded signed scene contract', () => {
  it('accepts explicit prepared provenance without image data', () => { expect(ScenePictureSchema.safeParse(prepared).success).toBe(true); });
  it.each([
    { ...prepared, url: 'https://example.com/picture.png' },
    { ...prepared, origin: 'muse' },
    { ...prepared, attempts: 3 },
    { ...prepared, confidences: [1.01] },
  ])('rejects unknown fields, unsigned pictures and invalid metadata', (value) => { expect(ScenePictureSchema.safeParse(value).success).toBe(false); });
  it('rejects oversized stored bytes and non-PNG output', () => {
    const { reason: _reason, ...base } = prepared;
    const image = { ...base, origin: 'muse', mime: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB', width: 1200, height: 800, signature: '0'.repeat(64) };
    expect(ScenePictureSchema.safeParse(image).success).toBe(true);
    expect(ScenePictureSchema.safeParse({ ...image, data: 'A'.repeat(333340) }).success).toBe(false);
    expect(ScenePictureSchema.safeParse({ ...image, mime: 'image/webp' }).success).toBe(false);
  });
});
