import { describe, expect, it } from 'vitest';
import {
  buildStoryImagePrompt, checkStorySceneDescription, extractCountedObject, storyNounGroup,
} from './story-scene.ts';
import type { Question } from '@somapath/shared';

const storyText = 'In Lira, Sarah sets a basket on a wooden table at her stall and counts 14 (base 5) mangoes. Convert 14 (base 5) to base 10.';

const validDescription = {
  setting: 'a market stall',
  place: 'Lira',
  people: ['a young woman'],
  objects: ['table', 'basket'],
};

describe('story scene description checks', () => {
  it('accepts a clean scene description whose place and nouns are in the story', () => {
    expect(checkStorySceneDescription(validDescription, {
      sourceText: storyText,
      answerValues: ['9', '9 (base 10)'],
      countedObject: { noun: 'mango', allowedCount: 9 },
    })).toBeNull();
  });

  it('accepts a speaking-card scene description without a named town when no town is in the cards', () => {
    const speakingText = 'Chairperson: You are leading a club meeting in the school hall beside a wooden table and chairs.';
    expect(checkStorySceneDescription({
      setting: 'a school hall',
      place: null,
      people: ['a learner', 'a teacher'],
      objects: ['table', 'chair'],
    }, { sourceText: speakingText })).toBeNull();
  });

  it.each([
    ['object noun not in story', { ...validDescription, objects: ['table', 'wheelbarrow'] }, 'object "wheelbarrow" is not in the story'],
    ['place not in story', { ...validDescription, place: 'Gulu' }, 'the place is not in the story'],
    ['missing place when story names a town', { ...validDescription, place: null }, 'the story names a town that is missing from place'],
    ['digit in setting', { ...validDescription, setting: 'stall 2 at the market' }, 'contains a number'],
    ['number word in objects', { ...validDescription, objects: ['two baskets'] }, 'contains a number word'],
    ['number word in people', { ...validDescription, people: ['two women'] }, 'contains a number word'],
    ['price or money word', { ...validDescription, setting: 'a stall with cheap prices' }, 'mentions a price or money'],
    ['quantity or measurement unit', { ...validDescription, setting: 'a stall with manykilograms'.replace('manykilograms', 'kilograms of food') }, 'mentions a quantity or measurement'],
    ['character name from story', { ...validDescription, people: ['Sarah at the stall'] }, 'names a character from the story'],
    ['honorific or barred title', { ...validDescription, people: ['Mama at the stall'] }, 'names a person or uses a barred title'],
    ['gendered job title', { ...validDescription, people: ['a headmistress'] }, 'names a person or uses a barred title'],
    ['non-generic person phrase', { ...validDescription, people: ['tall person in blue'] }, 'person description is not generic'],
    ['mentions the answer', { ...validDescription, setting: 'a stall for 9' }, 'contains a number'],
    ['mentions a word answer', { ...validDescription, setting: 'a stall with composite goods' }, 'mentions the answer'],
    ['counted object with uncheckable count', { ...validDescription, objects: ['table', 'mango'] }, 'lists a counted object whose quantity cannot be verified'],
  ])('refuses %s without repairing', (_case, candidate, expected) => {
    expect(checkStorySceneDescription(candidate, {
      sourceText: `${storyText} composite`,
      answerValues: ['9', 'composite'],
      countedObject: { noun: 'mango', allowedCount: null },
    })).toBe(expected);
  });
});

describe('counted-object extraction and image prompt', () => {
  it('extracts a single base-converted count for a physical object', () => {
    const question: Question = {
      id: 'guided-1',
      kind: 'base-conversion',
      prompt: storyText,
      digits: '14',
      fromBase: 5,
      toBase: 10,
      expectedAnswer: '9',
    };
    expect(extractCountedObject(question)).toEqual({ noun: 'mango', allowedCount: 9 });
    expect(storyNounGroup('mango')).toBe('fruit');
    expect(storyNounGroup('chickens')).toBe('animal');
    expect(storyNounGroup('table')).toBeNull();
  });

  it('sets allowedCount to null when a question has multiple counts of the object', () => {
    const question: Question = {
      id: 'guided-1',
      kind: 'math-task',
      prompt: 'Sarah has 120 exercise books to pack at a bookshop in Lira. Each box must hold exactly 6 books.',
      task: { skill: 'divisibility', value: 120, divisor: 6 },
      expectedAnswer: 'yes',
    };
    expect(extractCountedObject(question)).toEqual({ noun: 'book', allowedCount: null });
  });

  it('builds a clean line-art prompt that forbids drawing an unlisted counted object', () => {
    const prompt = buildStoryImagePrompt(validDescription, { noun: 'mango', allowedCount: 9 });
    expect(prompt).toContain('a market stall in Lira, Uganda');
    expect(prompt).toContain('with a young woman');
    expect(prompt).toContain('showing table, basket');
    expect(prompt).toContain('Do not draw any mango.');
  });
});


describe('people in the scene keep the story gender, never a name', () => {
  it('accepts "a woman carpenter" and refuses the character name', () => {
    const context = { sourceText: 'A carpenter in Isingiro, Lydia, is making a table. She measures it.' };
    const scene = (person: string) => ({ setting: 'a carpentry workshop', place: 'Isingiro', people: [person], objects: ['table'] });
    expect(checkStorySceneDescription(scene('a woman carpenter'), context)).toBeNull();
    expect(checkStorySceneDescription(scene('Lydia'), context)).not.toBeNull();
  });
});

describe('generic people', () => {
  it('accepts short lowercase roles such as speaking-card roles, and refuses names', () => {
    const context = { sourceText: 'You are the head cook in the school kitchen. You lead the team.' };
    const scene = (person: string) => ({ setting: 'a school kitchen', place: null, people: [person], objects: ['kitchen'] });
    for (const person of ['a head cook', 'a food store helper', 'an older woman']) expect(checkStorySceneDescription(scene(person), context)).toBeNull();
    for (const person of ['a Head Cook', 'Okello', 'cook']) expect(checkStorySceneDescription(scene(person), context)).not.toBeNull();
  });
});

describe('scene objects', () => {
  it('allows everyday setting objects the story does not name, but not other unnamed things', () => {
    const context = { sourceText: 'You speak to the school from the stage at assembly.' };
    const scene = (objects: string[]) => ({ setting: 'a school assembly', place: null, people: ['a learner'], objects });
    expect(checkStorySceneDescription(scene(['chair', 'bench']), context)).toBeNull();
    expect(checkStorySceneDescription(scene(['microphone']), context)).not.toBeNull();
  });
});
