import { describe, expect, it } from 'vitest';
import {
  ScenePictureSchema, SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, SCENE_PROMPT_VERSION,
  STORY_SCENE_PROMPT_VERSION, StoryPictureSchema, storyPictureAlt, storyTermInText,
} from './scene-picture.ts';
import { checkWorkbook } from './workbook-checks.ts';
import type { Workbook } from './workbook.ts';

const prepared = { origin: 'prepared', imageModel: SCENE_IMAGE_MODEL, segmentModel: SCENE_SEGMENT_MODEL, promptVersion: SCENE_PROMPT_VERSION,
  requiredCount: 5, samCount: null, confidences: [], attempts: 0, durationMs: 0, reason: 'Demo mode keeps the studio drawing.' };

const storyImage = {
  origin: 'muse' as const,
  promptVersion: STORY_SCENE_PROMPT_VERSION,
  imageModel: SCENE_IMAGE_MODEL,
  segmentModel: SCENE_SEGMENT_MODEL,
  attempts: 1,
  durationMs: 2500,
  description: {
    setting: 'a market stall',
    place: 'Lira',
    people: ['a young woman'],
    objects: ['table', 'basket'],
  },
  objectCounts: [1, 1],
  personCount: 1,
  countedObject: { noun: 'mango', allowedCount: null, samCount: 0 },
  confidences: [0.91, 0.88, 0.94],
  mime: 'image/png' as const,
  data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB',
  width: 1200,
  height: 800,
  signature: '0'.repeat(64),
};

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

describe('Uganda story and speaking-card picture contract', () => {
  it('accepts a signed Muse story picture and derives alt text from the checked description', () => {
    expect(StoryPictureSchema.safeParse(storyImage).success).toBe(true);
    expect(storyPictureAlt(storyImage.description)).toBe('Line drawing of a market stall in Lira with a young woman, showing table, basket.');
  });

  it('matches singular and plural nouns in story text', () => {
    expect(storyTermInText('mango', 'Sarah packs mangoes into baskets in Lira.')).toBe(true);
    expect(storyTermInText('basket', 'Sarah packs mangoes into baskets in Lira.')).toBe(true);
    expect(storyTermInText('loaf', 'The bakery baked loaves of bread.')).toBe(true);
    expect(storyTermInText('crate', 'Sarah packs mangoes into baskets in Lira.')).toBe(false);
  });

  it('allows pictures on guided stories only, and flags edited stories whose nouns no longer match', () => {
    const workbook: Workbook = {
      id: '11111111-1111-4111-8111-111111111111',
      objectiveId: 'UG-NCDC-LSC-MATH-2019-S1-NB-001',
      countryCode: 'UG',
      title: 'Number Bases',
      audience: 'teacher',
      difficulty: 'medium',
      language: 'en',
      provider: 'meta',
      promptVersion: 'v1',
      generatedAt: '2026-10-29T10:00:00.000Z',
      activities: [
        {
          id: 'guided',
          section: 'guided',
          title: 'Guided practice',
          instructions: 'Follow the steps.',
          picture: storyImage,
          questions: [{
            id: 'guided-1',
            kind: 'base-conversion',
            prompt: 'In Lira, Sarah sets a basket of mangoes on a table and counts 14 in base five. Convert 14 (base 5) to base 10.',
            digits: '14',
            fromBase: 5,
            toBase: 10,
            expectedAnswer: '9',
          }],
        },
        {
          id: 'short',
          section: 'short',
          title: 'Short-response items',
          instructions: 'Answer each question.',
          questions: [{
            id: 'short-1',
            kind: 'base-conversion',
            prompt: 'Convert 23 (base 5) to base 10.',
            digits: '23',
            fromBase: 5,
            toBase: 10,
            expectedAnswer: '13',
          }],
        },
      ],
    };
    expect(checkWorkbook(workbook, workbook.objectiveId)).toEqual([]);

    const editedStory: Workbook = {
      ...workbook,
      activities: [
        {
          ...workbook.activities[0]!,
          questions: [{
            ...workbook.activities[0]!.questions[0]!,
            prompt: 'In Gulu, Sarah counts 14 in base five. Convert 14 (base 5) to base 10.',
          }],
        },
        workbook.activities[1]!,
      ],
    };
    expect(checkWorkbook(editedStory, workbook.objectiveId).map((i) => i.code)).toContain('ITEM_TEXT_CHANGED');

    const pictureOnShort: Workbook = {
      ...workbook,
      activities: [
        workbook.activities[0]!,
        { ...workbook.activities[1]!, picture: storyImage },
      ],
    };
    expect(checkWorkbook(pictureOnShort, workbook.objectiveId).map((i) => i.code)).toContain('SECTION_STRUCTURE');
  });
});
