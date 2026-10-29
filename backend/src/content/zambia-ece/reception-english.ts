/**
 * Reception English packs (added 2026-10-29). Each plan holds the checked learner-sheet tasks and the
 * coverage statements; the teaching wording (title, steps, story, prompts, take-home text) was written by
 * Muse with scripts/zambia-pack-authoring.ts and reviewed before it was saved in reception-english-muse.ts.
 */
import { ZAMBIA_ECE_CIRCLE_RULES, ZAMBIA_ECE_OBJECT_ICONS, type ZambiaEceObjectIconKey } from '@somapath/shared';
import { OBSERVE_STEP, type PackContent, type Place } from './pack-content.ts';
import { RECEPTION_ENGLISH_MUSE_TEXT } from './reception-english-muse.ts';

/** The fields Muse writes for a pack. Everything else comes from the plan. */
export interface MuseTeachingText {
  title: string;
  purpose: string;
  place: Place;
  settingDescription: string;
  characters: [string, string];
  materials: string[];
  preparation: string[];
  steps: string[];
  prompts: [string, string, string];
  story: string;
  safetyNotes: string[];
  indicators: Record<string, string>;
  parent: { title: string; purpose: string; materials: string[]; steps: string[] };
}

export interface ReceptionEnglishPlan {
  competenceId: string;
  packId: string;
  facet: string;
  sceneObjects: ZambiaEceObjectIconKey[];
  tasks: unknown[];
  /** Indicator keys with what each one observes; Muse writes the teacher-facing wording. */
  indicators: Array<{ key: string; observes: string; taskIds: string[] }>;
  /** The step that tells the teacher what to say for the sheet, written from the task data. */
  sheetStep: string;
  competenceLink: string;
  limitation: string;
}

const names = (keys: readonly ZambiaEceObjectIconKey[]) => keys.map((key) => ZAMBIA_ECE_OBJECT_ICONS[key].label).join(', ');
const SHEET_MATERIAL = 'One learner picture sheet and one crayon or thick pencil per learner';

export const RECEPTION_ENGLISH_PLANS: readonly ReceptionEnglishPlan[] = [
  {
    competenceId: 'zm-ece-2024-eng-b-0.2.7.1.1',
    packId: 'zm-ece-pack-left-to-right-b-demo',
    facet: 'Following lines from left to right, from one picture to the picture it goes with.',
    sceneObjects: ['dog-outline', 'bone-outline', 'chicken-outline', 'egg-outline'],
    tasks: [{ id: 'follow-lines', kind: 'trace-pattern', observationIndicatorKey: 'tracks-left-right', actionWords: ['Trace'], rows: [
      { pattern: 'sideways-line', fromIcon: 'dog-outline', toIcon: 'bone-outline' },
      { pattern: 'sideways-line', fromIcon: 'chicken-outline', toIcon: 'egg-outline' },
      { pattern: 'sideways-line', fromIcon: 'bird-outline', toIcon: 'nest-outline' },
      { pattern: 'sideways-line', fromIcon: 'sheep-outline', toIcon: 'tree-outline' },
    ] }],
    indicators: [
      { key: 'tracks-left-right', observes: 'traces each line from the picture on the left to the picture on the right', taskIds: ['follow-lines'] },
      { key: 'starts-left', observes: 'puts the crayon on the left start dot before moving', taskIds: ['follow-lines'] },
      { key: 'eyes-left-right', observes: 'looks along a row from left to right when the teacher points', taskIds: ['follow-lines'] },
    ],
    sheetStep: 'You do on paper: say the pictures in each row from left to right: dog and bone; chicken and egg; bird and nest; sheep and tree. Learners start at the dot on the left.',
    competenceLink: 'The source asks Reception learners to practise left to right eye movement by tracking with fingers, using pointer sticks and moving to songs. This pack practises following lines from left to right on paper.',
    limitation: 'This observation samples tracing from left to right. Finger tracking, pointer sticks and movement songs need their own observations.',
  },
  {
    competenceId: 'zm-ece-2024-eng-b-0.2.7.2.1',
    packId: 'zm-ece-pack-attributes-b-demo',
    facet: 'Sorting pictures by kind (fruit, animals, things we wear) and finding the big one.',
    sceneObjects: ['apple-outline', 'mango-outline', 'cow-outline', 'hat-outline'],
    tasks: [{ id: 'sort-pictures', kind: 'circle-pictures', observationIndicatorKey: 'sorts-by-kind', actionWords: ['Circle'], rows: [
      { id: 'fruit', rule: 'fruit', pictures: [{ iconKey: 'apple-outline' }, { iconKey: 'ball-outline' }, { iconKey: 'mango-outline' }, { iconKey: 'cup-outline' }] },
      { id: 'animals', rule: 'animals', pictures: [{ iconKey: 'chair-outline' }, { iconKey: 'cow-outline' }, { iconKey: 'bucket-outline' }, { iconKey: 'pig-outline' }] },
      { id: 'we-wear', rule: 'we-wear', pictures: [{ iconKey: 'hat-outline' }, { iconKey: 'cup-outline' }, { iconKey: 'shoe-outline' }, { iconKey: 'ball-outline' }] },
      { id: 'big', rule: 'big', pictures: [{ iconKey: 'apple-outline', size: 'small' }, { iconKey: 'apple-outline', size: 'big' }, { iconKey: 'apple-outline', size: 'small' }] },
    ] }],
    indicators: [
      { key: 'sorts-by-kind', observes: 'circles the pictures that belong to the named group', taskIds: ['sort-pictures'] },
      { key: 'finds-size', observes: 'finds the big one among small ones', taskIds: ['sort-pictures'] },
      { key: 'says-why', observes: 'says why a picture belongs, for example "it is a fruit"', taskIds: ['sort-pictures'] },
    ],
    sheetStep: `You do on paper: read each row's rule aloud and name the pictures: ${ZAMBIA_ECE_CIRCLE_RULES.fruit.say} (apple, ball, mango, cup). ${ZAMBIA_ECE_CIRCLE_RULES.animals.say} (chair, cow, bucket, pig). ${ZAMBIA_ECE_CIRCLE_RULES['we-wear'].say} (hat, cup, shoe, ball). ${ZAMBIA_ECE_CIRCLE_RULES.big.say} Do not point to the answers.`,
    competenceLink: 'The source asks Reception learners to match items by their relationship, to sort objects of similar properties and to find the odd one out. This pack practises sorting pictures by kind and by size.',
    limitation: 'This observation samples sorting by kind and size. Matching items by relationship and sorting by colour or length need their own observations with real objects.',
  },
  {
    competenceId: 'zm-ece-2024-eng-b-0.2.8.1.1',
    packId: 'zm-ece-pack-animal-sounds-b-demo',
    facet: 'Linking four farm animals to the sounds they make: moo, baa, meow and woof.',
    sceneObjects: ['cow-outline', 'sheep-outline', 'cat-outline', 'dog-outline'],
    tasks: [{ id: 'animal-sounds', kind: 'circle-pictures', observationIndicatorKey: 'links-sound', actionWords: ['Circle'], rows: [
      { id: 'moo', rule: 'moo', pictures: [{ iconKey: 'cow-outline' }, { iconKey: 'cat-outline' }, { iconKey: 'sheep-outline' }] },
      { id: 'baa', rule: 'baa', pictures: [{ iconKey: 'dog-outline' }, { iconKey: 'pig-outline' }, { iconKey: 'sheep-outline' }] },
      { id: 'meow', rule: 'meow', pictures: [{ iconKey: 'chicken-outline' }, { iconKey: 'cat-outline' }, { iconKey: 'cow-outline' }] },
      { id: 'woof', rule: 'woof', pictures: [{ iconKey: 'sheep-outline' }, { iconKey: 'cat-outline' }, { iconKey: 'dog-outline' }] },
    ] }],
    indicators: [
      { key: 'links-sound', observes: 'circles the animal that makes the sound the teacher says', taskIds: ['animal-sounds'] },
      { key: 'makes-sound', observes: 'makes the sound when the teacher names the animal', taskIds: ['animal-sounds'] },
      { key: 'names-animal', observes: 'names the animal in English', taskIds: ['animal-sounds'] },
    ],
    sheetStep: `You do on paper: read each row's rule aloud and name the animals: ${['moo', 'baa', 'meow', 'woof'].map((rule) => ZAMBIA_ECE_CIRCLE_RULES[rule as 'moo'].say).join(' ')} Do not point to the answers.`,
    competenceLink: 'The source asks Reception learners to name domestic animals and the sounds they make, to listen to recorded animal sounds and to name musical instruments by their sounds. This pack practises four animal sounds.',
    limitation: 'This observation samples four animal sounds. Recorded sounds and musical instruments need their own observations.',
  },
  {
    competenceId: 'zm-ece-2024-eng-b-0.2.8.6.1',
    packId: 'zm-ece-pack-sound-position-b-demo',
    facet: 'Hearing the sound at the beginning of a word, for i, l, n and p.',
    sceneObjects: ['insect-outline', 'log-outline', 'nose-outline', 'pen-outline'],
    tasks: [{ id: 'first-sounds', kind: 'initial-sound', observationIndicatorKey: 'finds-picture', actionWords: ['Circle'], rows: [
      { id: 'i', letter: 'i', pictures: ['bat-outline', 'insect-outline', 'sun-outline'] },
      { id: 'l', letter: 'l', pictures: ['hat-outline', 'cup-outline', 'log-outline'] },
      { id: 'n', letter: 'n', pictures: ['nose-outline', 'pig-outline', 'bed-outline'] },
      { id: 'p', letter: 'p', pictures: ['egg-outline', 'house-outline', 'pen-outline'] },
    ] }],
    indicators: [
      { key: 'says-sound', observes: 'says the sounds i, l, n and p', taskIds: ['first-sounds'] },
      { key: 'finds-picture', observes: 'circles the picture whose name begins with the sound', taskIds: ['first-sounds'] },
      { key: 'says-position', observes: 'says that the sound is at the beginning of the word', taskIds: ['first-sounds'] },
    ],
    sheetStep: `You do on paper: say the sound and the picture names for each row clearly: i (${names(['bat-outline', 'insect-outline', 'sun-outline'])}); l (${names(['hat-outline', 'cup-outline', 'log-outline'])}); n (${names(['nose-outline', 'pig-outline', 'bed-outline'])}); p (${names(['egg-outline', 'house-outline', 'pen-outline'])}). Do not point to the answers.`,
    competenceLink: 'The source asks Reception learners to identify the positions of target sounds in words, for example the sound p at the beginning of pot. This pack practises sounds at the beginning of words.',
    limitation: 'This observation samples four beginning sounds. Sounds in the middle and at the end of words need their own observations.',
  },
  {
    competenceId: 'zm-ece-2024-eng-b-0.2.8.7.1',
    packId: 'zm-ece-pack-rhymes-b-demo',
    facet: 'Hearing words that rhyme with cat and with log.',
    sceneObjects: ['cat-outline', 'hat-outline', 'frog-outline', 'log-outline'],
    tasks: [{ id: 'rhymes', kind: 'circle-pictures', observationIndicatorKey: 'hears-rhyme', actionWords: ['Circle'], rows: [
      { id: 'cat-1', rule: 'rhymes-with-cat', pictures: [{ iconKey: 'hat-outline' }, { iconKey: 'dog-outline' }, { iconKey: 'sun-outline' }] },
      { id: 'log-1', rule: 'rhymes-with-log', pictures: [{ iconKey: 'cup-outline' }, { iconKey: 'frog-outline' }, { iconKey: 'hat-outline' }] },
      { id: 'cat-2', rule: 'rhymes-with-cat', pictures: [{ iconKey: 'pen-outline' }, { iconKey: 'egg-outline' }, { iconKey: 'bat-outline' }] },
      { id: 'log-2', rule: 'rhymes-with-log', pictures: [{ iconKey: 'dog-outline' }, { iconKey: 'bed-outline' }, { iconKey: 'cat-outline' }] },
    ] }],
    indicators: [
      { key: 'hears-rhyme', observes: 'circles the picture whose name rhymes with the word', taskIds: ['rhymes'] },
      { key: 'joins-rhyme', observes: 'joins in with the rhyming words in a song or rhyme', taskIds: ['rhymes'] },
      { key: 'says-rhyme', observes: 'says another word that rhymes', taskIds: ['rhymes'] },
    ],
    sheetStep: 'You do on paper: say the rule and the picture names for each row clearly: rhymes with cat (hat, dog, sun); rhymes with log (cup, frog, hat); rhymes with cat (pen, egg, bat); rhymes with log (dog, bed, cat). Do not point to the answers.',
    competenceLink: 'The source asks Reception learners to play games or sing to identify rhyming words. This pack practises hearing words that rhyme with cat and with log.',
    limitation: 'This observation samples two rhyming families. Rhymes and songs need their own observation while learners sing.',
  },
  {
    competenceId: 'zm-ece-2024-eng-b-0.2.9.8.1',
    packId: 'zm-ece-pack-strokes-b-demo',
    facet: 'Tracing standing lines, right-slanting and left-slanting lines and humps from left to right.',
    sceneObjects: ['stick-outline', 'leaf-outline'],
    tasks: [{ id: 'trace-strokes', kind: 'trace-pattern', observationIndicatorKey: 'traces-strokes', actionWords: ['Trace'], rows: [
      { pattern: 'standing-lines' },
      { pattern: 'right-slanting-lines' },
      { pattern: 'left-slanting-lines' },
      { pattern: 'humps' },
    ] }],
    indicators: [
      { key: 'traces-strokes', observes: 'traces each stroke along the dotted line', taskIds: ['trace-strokes'] },
      { key: 'starts-dot', observes: 'starts at the dot and moves from left to right', taskIds: ['trace-strokes'] },
      { key: 'draws-own', observes: 'draws the stroke without dots, in sand or on a slate', taskIds: ['trace-strokes'] },
    ],
    sheetStep: 'You do on paper: show each row in the air first: standing lines from top to bottom, lines slanting to the right, lines slanting to the left, then humps. Learners start at the dot.',
    competenceLink: 'The source asks Reception learners to draw strokes: horizontal, vertical, right-slanting and left-slanting lines and semicircles in all directions. This pack practises tracing four of these strokes.',
    limitation: 'This observation samples four strokes on paper. Horizontal lines and semicircles in other directions need their own observations.',
  },
];

/** A plan with Muse's reviewed wording, as the builder's prepared content. */
export function receptionEnglishContent(plan: ReceptionEnglishPlan, text: MuseTeachingText): PackContent {
  return {
    packId: plan.packId,
    place: text.place,
    settingDescription: text.settingDescription,
    characters: text.characters,
    sceneObjects: plan.sceneObjects,
    tasks: plan.tasks,
    facet: plan.facet,
    title: text.title,
    purpose: text.purpose,
    materials: [...text.materials.map((item) => ({ text: item })), { text: SHEET_MATERIAL }],
    preparation: text.preparation,
    steps: [...text.steps, plan.sheetStep, OBSERVE_STEP],
    prompts: text.prompts.map((prompt, index): [string, string] => [`prompt-${index + 1}`, prompt]),
    story: text.story,
    safetyNotes: text.safetyNotes,
    competenceLink: plan.competenceLink,
    indicators: plan.indicators.map((indicator) => ({ key: indicator.key, text: text.indicators[indicator.key] ?? indicator.observes, taskIds: indicator.taskIds })),
    limitation: plan.limitation,
    parent: text.parent,
    textLabel: 'Written by Muse ahead of time; checked and reviewed',
  };
}

/** The reviewed packs: only plans whose Muse wording has been saved. */
export const RECEPTION_ENGLISH_CONTENT: Record<string, PackContent> = Object.fromEntries(RECEPTION_ENGLISH_PLANS
  .filter((plan) => RECEPTION_ENGLISH_MUSE_TEXT[plan.competenceId])
  .map((plan) => [plan.competenceId, receptionEnglishContent(plan, RECEPTION_ENGLISH_MUSE_TEXT[plan.competenceId]!)]));
