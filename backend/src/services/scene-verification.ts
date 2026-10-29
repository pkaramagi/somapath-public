import { SCENE_MAX_OVERLAP, SCENE_MIN_CONFIDENCE, type StorySceneDescription } from '@somapath/shared';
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

export interface StorySegmentationCheck {
  description: StorySceneDescription;
  objectBoxes: readonly (readonly SegmentationBox[])[];
  people: readonly SegmentationBox[];
  text: readonly SegmentationBox[];
  countedObject: {
    noun: string;
    allowedCount: number | null;
    boxes: readonly SegmentationBox[];
  } | null;
}

export function storySceneRefusal(check: StorySegmentationCheck): string | null {
  if (check.text.length) return 'SAM found text in the picture.';

  const expectedPeople = check.description.people.length;
  if (expectedPeople === 0) {
    if (check.people.length) return 'SAM found a person in the picture.';
  } else {
    const confidentPeople = check.people.filter((box) => box.confidence >= SCENE_MIN_CONFIDENCE);
    if (check.people.length !== expectedPeople || confidentPeople.length !== expectedPeople) {
      return `SAM counted ${confidentPeople.length} people; ${expectedPeople} were listed.`;
    }
  }

  if (check.countedObject) {
    const { noun, allowedCount, boxes } = check.countedObject;
    if (boxes.length > 0) {
      if (allowedCount === null) {
        return `SAM found ${boxes.length} ${noun} in the picture, and the question quantity cannot be verified.`;
      }
      if (boxes.length !== allowedCount) {
        return `SAM counted ${boxes.length} ${noun}; the question has ${allowedCount}.`;
      }
      if (boxes.some((box) => box.confidence < SCENE_MIN_CONFIDENCE)) {
        return `SAM was not confident enough about every counted ${noun}.`;
      }
      if (boxes.some((a, i) => boxes.slice(i + 1).some((b) => overlap(a, b) > SCENE_MAX_OVERLAP))) {
        return `The counted ${noun} objects overlap too much.`;
      }
    }
  }

  // At least one listed object must be found. Muse sometimes lists a word a drawing cannot show clearly
  // ("record", "flour"); the picture then keeps only the objects SAM found, so its description stays true.
  const found = check.description.objects.filter((_, index) => (check.objectBoxes[index] ?? []).some((box) => box.confidence >= SCENE_MIN_CONFIDENCE));
  if (!found.length) return `SAM could not find ${check.description.objects.join(', ')} in the picture.`;

  return null;
}
