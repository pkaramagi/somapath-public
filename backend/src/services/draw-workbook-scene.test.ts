import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { Workbook } from '@somapath/shared';
import type { SceneImageClient } from '../adapters/image-client/image-client.ts';
import { createMockSceneImageClient } from '../adapters/image-client/mock-image-client.ts';
import { parseSamBoxes, samTextFromSse } from '../adapters/image-client/sam-parser.ts';
import { fixtureBoxes, fixturePng, fixtureWebp } from '../adapters/image-client/scene-fixture.test-data.ts';
import { createMockModelClient } from '../adapters/model-client/mock-model-client.ts';
import type { ModelClient } from '../adapters/model-client/model-client.ts';
import { speakingWorkbookFixture } from '../content/english/speaking-fixture.test-data.ts';
import { countStoryNoun, drawWorkbookScene } from './draw-workbook-scene.ts';
import { storyPictureIssue, workbookPictureForExport, workbookPictureIssue } from './scene-signature.ts';

const secret = 'test-scene-signing-key-never-production';
const liveSamSse = readFileSync(new URL('../adapters/image-client/sam-live-reply.test-data.txt', import.meta.url), 'utf8');
const liveMangoBoxes = parseSamBoxes(samTextFromSse(liveSamSse));

function guidedWorkbook(digits = '14', expectedAnswer = '9'): Workbook {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    objectiveId: 'UG-LS-MATH-2019-S1-NB-001',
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
        questions: [{
          id: 'guided-1',
          kind: 'base-conversion',
          prompt: `In Lira, Sarah sets a basket on a wooden table at her stall and counts ${digits} (base 5) mangoes. Convert ${digits} (base 5) to base 10.`,
          digits,
          fromBase: 5,
          toBase: 10,
          expectedAnswer,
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
}

function speakingWorkbook(): Workbook {
  return { ...speakingWorkbookFixture(), provider: 'meta' };
}

function modelWithScene(description: unknown): ModelClient {
  return {
    ...createMockModelClient(),
    provider: 'meta',
    describeStoryScene: vi.fn(async () => description),
  };
}

describe('draw and verify Uganda guided-story and speaking-card pictures', () => {
  it('accepts and signs a guided-story picture when the counted object is not drawn at all', async () => {
    const workbook = guidedWorkbook('14', '9');
    const modelClient = modelWithScene({
      setting: 'a market stall',
      place: 'Lira',
      people: ['a young woman'],
      objects: ['table', 'basket'],
    });
    const client: SceneImageClient = {
      available: true,
      draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })),
      segment: vi.fn(async (_image, noun) => {
        if (noun === 'table' || noun === 'basket' || noun === 'person') return fixtureBoxes(1);
        return [];
      }),
    };
    const result = await drawWorkbookScene(workbook, 'guided', {
      modelClient, client, signingSecret: secret, timeoutMs: 10_000,
    });
    expect(result.accepted).toBe(true);
    expect(result.picture.origin).toBe('muse');
    if (result.picture.origin !== 'muse') throw new Error('Expected accepted Muse picture');
    expect(result.picture.countedObject).toEqual({ noun: 'mango', allowedCount: 9, samCount: 0 });
    expect(Buffer.from(result.picture.data, 'base64')).toEqual((await fixturePng()).bytes);

    const signedWorkbook: Workbook = {
      ...workbook,
      activities: [{ ...workbook.activities[0]!, picture: result.picture }, workbook.activities[1]!],
    };
    expect(workbookPictureIssue(signedWorkbook, secret)).toBeNull();
  });

  it('refuses a guided-story picture when SAM counts a different number of the counted object from the question', async () => {
    // Question has 14 (base 5) = 9 mangoes, but the drawing has 3 mangoes (from the real SAM live reply fixture).
    const workbook = guidedWorkbook('14', '9');
    expect(liveMangoBoxes).toHaveLength(3);

    const modelClient = modelWithScene({
      setting: 'a market stall',
      place: 'Lira',
      people: ['a young woman'],
      objects: ['table', 'basket'],
    });
    const client: SceneImageClient = {
      available: true,
      draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })),
      segment: vi.fn(async (_image, noun) => {
        if (noun === 'table' || noun === 'basket' || noun === 'person') return fixtureBoxes(1);
        if (noun === 'fruit') return liveMangoBoxes;
        return [];
      }),
    };
    const result = await drawWorkbookScene(workbook, 'guided', {
      modelClient, client, signingSecret: secret, timeoutMs: 10_000,
    });
    expect(result.accepted).toBe(false);
    expect(result.picture.origin).toBe('prepared');
    expect(result.message).toContain('SAM counted 3 mango; the question has 9.');
    expect(client.draw).toHaveBeenCalledTimes(2);
  });

  it('accepts a guided-story picture when the counted object is drawn with the exact count from the question', async () => {
    // Question has 3 (base 5) = 3 mangoes, matching the 3 mangoes in the real SAM live reply fixture.
    const workbook = guidedWorkbook('3', '3');
    const modelClient = modelWithScene({
      setting: 'a market stall',
      place: 'Lira',
      people: [],
      objects: ['table'],
    });
    const client: SceneImageClient = {
      available: true,
      draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })),
      segment: vi.fn(async (_image, noun) => {
        if (noun === 'table') return fixtureBoxes(1);
        if (noun === 'fruit') return liveMangoBoxes;
        return [];
      }),
    };
    const result = await drawWorkbookScene(workbook, 'guided', {
      modelClient, client, signingSecret: secret, timeoutMs: 10_000,
    });
    expect(result.accepted).toBe(true);
    if (result.picture.origin !== 'muse') throw new Error('Expected accepted Muse picture');
    expect(result.picture.countedObject).toEqual({ noun: 'mango', allowedCount: 3, samCount: 3 });
  });

  it('accepts a picture where only some listed objects are found, and keeps only those in its description', async () => {
    const workbook = guidedWorkbook('14', '9');
    const modelClient = modelWithScene({ setting: 'a market stall', place: 'Lira', people: ['a young woman'], objects: ['table', 'basket'] });
    const client: SceneImageClient = {
      available: true,
      draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })),
      segment: vi.fn(async (_image, noun) => noun === 'table' || noun === 'person' ? fixtureBoxes(1) : []),
    };
    const result = await drawWorkbookScene(workbook, 'guided', { modelClient, client, signingSecret: secret, timeoutMs: 10_000 });
    expect(result.accepted).toBe(true);
    if (result.picture.origin !== 'muse') throw new Error('Expected accepted Muse picture');
    expect(result.picture.description.objects).toEqual(['table']);
    expect(result.picture.objectCounts).toEqual([1]);
  });

  it.each([
    ['no listed object found', (noun: string) => noun === 'person' ? fixtureBoxes(1) : [], 'SAM could not find table, basket'],
    ['wrong person count (extra person)', (noun: string) => noun === 'person' ? fixtureBoxes(2) : noun === 'table' || noun === 'basket' ? fixtureBoxes(1) : [], 'SAM counted 2 people; 1 were listed'],
    ['wrong person count (missing person)', (noun: string) => noun === 'table' || noun === 'basket' ? fixtureBoxes(1) : [], 'SAM counted 0 people; 1 were listed'],
    ['text found in drawing', (noun: string) => noun === 'text' ? fixtureBoxes(1) : noun === 'table' || noun === 'basket' || noun === 'person' ? fixtureBoxes(1) : [], 'SAM found text in the picture'],
  ])('refuses drawing on %s', async (_label, segmentImpl, expectedReason) => {
    const workbook = guidedWorkbook('14', '9');
    const modelClient = modelWithScene({
      setting: 'a market stall',
      place: 'Lira',
      people: ['a young woman'],
      objects: ['table', 'basket'],
    });
    const client: SceneImageClient = {
      available: true,
      draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })),
      segment: vi.fn(async (_image, noun) => segmentImpl(noun)),
    };
    const result = await drawWorkbookScene(workbook, 'guided', {
      modelClient, client, signingSecret: secret, timeoutMs: 10_000,
    });
    expect(result.accepted).toBe(false);
    expect(result.message).toContain(expectedReason);
  });

  it('refuses an invalid scene description before calling Muse Image', async () => {
    const workbook = guidedWorkbook('14', '9');
    const modelClient = modelWithScene({
      setting: 'a market stall with 9 mangoes',
      place: 'Lira',
      people: ['a young woman'],
      objects: ['table'],
    });
    const client: SceneImageClient = {
      available: true,
      draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })),
      segment: vi.fn(async () => []),
    };
    const result = await drawWorkbookScene(workbook, 'guided', {
      modelClient, client, signingSecret: secret, timeoutMs: 10_000,
    });
    expect(result.accepted).toBe(false);
    expect(result.message).toContain('contains a number');
    expect(client.draw).not.toHaveBeenCalled();
  });

  it('accepts a speaking-card picture and drops tampered or stale pictures before export', async () => {
    const workbook = speakingWorkbook();
    workbook.activities[0]!.speaking!.cards[0]!.situation = 'You are speaking in the hall beside a wooden table.';
    const modelClient = modelWithScene({
      setting: 'a school hall',
      place: null,
      people: ['a learner', 'a teacher'],
      objects: ['table'],
    });
    const client: SceneImageClient = {
      available: true,
      draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })),
      segment: vi.fn(async (_image, noun) => {
        if (noun === 'table') return fixtureBoxes(1);
        if (noun === 'person') return fixtureBoxes(2);
        return [];
      }),
    };
    const activityId = workbook.activities[0]!.id;
    const result = await drawWorkbookScene(workbook, activityId, {
      modelClient, client, signingSecret: secret, timeoutMs: 10_000,
    });
    expect(result.accepted).toBe(true);
    if (result.picture.origin !== 'muse') throw new Error('Expected accepted speaking picture');

    const withPicture: Workbook = {
      ...workbook,
      activities: [{ ...workbook.activities[0]!, picture: result.picture }],
    };
    expect(storyPictureIssue(withPicture, withPicture.activities[0]!, secret)).toBeNull();

    // Editing the speaking card text invalidates the signature and strips the picture at export
    const editedCards: Workbook = {
      ...withPicture,
      activities: [{
        ...withPicture.activities[0]!,
        speaking: {
          ...withPicture.activities[0]!.speaking!,
          cards: withPicture.activities[0]!.speaking!.cards.map((card, i) =>
            i === 0 ? { ...card, situation: 'You are meeting outside under a tree.' } : card,
          ),
        },
      }],
    };
    expect(workbookPictureIssue(editedCards, secret)).not.toBeNull();
    expect(workbookPictureForExport(editedCards, secret).activities[0]!.picture?.origin).toBe('prepared');

    // Swapping image data or forging signature strips the picture at export
    const swappedData: Workbook = {
      ...withPicture,
      activities: [{
        ...withPicture.activities[0]!,
        picture: { ...result.picture, data: result.picture.data.slice(0, -4) + 'AAAA' },
      }],
    };
    expect(workbookPictureIssue(swappedData, secret)).not.toBeNull();
    expect(workbookPictureForExport(swappedData, secret).activities[0]!.picture?.origin).toBe('prepared');
  });

  it('rejects picture requests on short, non-speaking extended and integration sections, and makes no calls in demo mode', async () => {
    const workbook = guidedWorkbook();
    await expect(drawWorkbookScene(workbook, 'short', {
      modelClient: createMockModelClient(),
      client: createMockSceneImageClient(),
      signingSecret: secret,
      timeoutMs: 1000,
    })).rejects.toThrow('Picture drawing is available for the first guided story or a speaking-card set only.');

    const demoResult = await drawWorkbookScene({ ...workbook, provider: 'mock' }, 'guided', {
      modelClient: createMockModelClient(),
      client: createMockSceneImageClient(),
      signingSecret: secret,
      timeoutMs: 1000,
    });
    expect(demoResult.accepted).toBe(false);
    expect(demoResult.message).toContain('Demo mode');
  });

  it('uses the noun first and then its group ("fruit", "animal") in countStoryNoun', async () => {
    const asked: string[] = [];
    const client: SceneImageClient = {
      available: true,
      draw: vi.fn(),
      segment: vi.fn(async (_image, noun) => {
        asked.push(noun);
        return noun === 'fruit' ? fixtureBoxes(2) : [];
      }),
    };
    const image = { bytes: Buffer.alloc(1), mime: 'image/png' as const };
    expect(await countStoryNoun(client, image, 'mangoes', {})).toHaveLength(2);
    expect(asked).toEqual(['mango', 'fruit']);
  });
});

describe('every noun the question gives a number for', () => {
  /** A story that counts two things: 14 (base 5) mangoes and 3 baskets. */
  function twoCountWorkbook(): Workbook {
    const workbook = guidedWorkbook('14', '9');
    const question = workbook.activities[0]!.questions[0]!;
    return { ...workbook, activities: [{ ...workbook.activities[0]!, questions: [{ ...question, prompt: question.prompt.replace('Convert', 'She has 3 baskets. Convert') }] }] };
  }
  const drawing = (segment: (noun: string) => ReturnType<typeof fixtureBoxes>): SceneImageClient => ({
    available: true, draw: vi.fn(async () => ({ bytes: fixtureWebp, mime: 'image/webp' as const })), segment: vi.fn(async (_image, noun) => segment(noun)),
  });
  it('refuses a scene that lists a counted noun', async () => {
    const modelClient = modelWithScene({ setting: 'a market stall', place: 'Lira', people: ['a young woman'], objects: ['table', 'basket'] });
    const result = await drawWorkbookScene(twoCountWorkbook(), 'guided', { modelClient, client: drawing(() => []), signingSecret: secret, timeoutMs: 10_000 });
    expect(result.accepted).toBe(false);
    expect(result.message).toContain('which the question gives a number for');
  });
  it('refuses a drawing where SAM finds a counted noun the scene did not list', async () => {
    const modelClient = modelWithScene({ setting: 'a market stall', place: 'Lira', people: ['a young woman'], objects: ['table'] });
    const client = drawing((noun) => noun === 'table' || noun === 'person' || noun === 'basket' ? fixtureBoxes(1) : []);
    const result = await drawWorkbookScene(twoCountWorkbook(), 'guided', { modelClient, client, signingSecret: secret, timeoutMs: 10_000 });
    expect(result.accepted).toBe(false);
    expect(result.message).toContain('SAM found basket');
  });
});
