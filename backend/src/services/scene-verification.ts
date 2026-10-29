import { SCENE_MAX_OVERLAP, SCENE_MIN_CONFIDENCE } from '@somapath/shared';
import type { SegmentationBox } from '../adapters/image-client/image-client.ts';

/** Inclusive pixel intersections, divided by the smaller object's area. */
function overlap(a: SegmentationBox, b: SegmentationBox): number {
  const intersection = Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1) + 1)
    * Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1) + 1);
  const area = (box: SegmentationBox) => (box.x2 - box.x1 + 1) * (box.y2 - box.y1 + 1);
  return intersection / Math.min(area(a), area(b));
}
export function sceneRefusal(required: number, objects: readonly SegmentationBox[], people: readonly SegmentationBox[], text: readonly SegmentationBox[]): string | null {
  if (objects.length !== required) return 'SAM counted ' + objects.length + ' objects; ' + required + ' were required.';
  if (objects.some((box) => box.confidence < SCENE_MIN_CONFIDENCE)) return 'SAM was not confident enough about every object.';
  if (objects.some((a, i) => objects.slice(i + 1).some((b) => overlap(a, b) > SCENE_MAX_OVERLAP))) return 'The counted objects overlap too much.';
  // Even a low-confidence person/text detection refuses the scene.
  if (people.length) return 'SAM found a person in the picture.';
  if (text.length) return 'SAM found text in the picture.';
  return null;
}
