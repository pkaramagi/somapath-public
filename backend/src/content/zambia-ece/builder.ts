import {
  ZambiaEcePackSchema,
  ZAMBIA_ECE_DEMO_LABEL,
  checkZambiaEcePack,
  type ZambiaEcePack,
} from '@somapath/shared';
import { ZAMBIA_ECE_STARTER_RECORD } from './bank.ts';

const preparedText = (slotId: string, text: string) => ({ slotId, text, origin: 'prepared' as const });

export function buildPreparedZambiaEcePack(): ZambiaEcePack {
  const pack = ZambiaEcePackSchema.parse({
    id: 'zm-ece-pack-recognise-numbers-a-demo',
    competenceId: ZAMBIA_ECE_STARTER_RECORD.id,
    catalogueVersion: 'zm-ece-2024-stage3a-v1',
    countryCode: 'ZM',
    language: 'en',
    provider: 'mock',
    promptVersion: 'prepared-stage3a-v1',
    generatedAt: '2026-10-27T00:00:00.000Z',
    reviewed: false,
    demoLabel: ZAMBIA_ECE_DEMO_LABEL,
    scene: {
      origin: 'prepared',
      statusLabel: ZAMBIA_ECE_DEMO_LABEL,
      setting: { place: 'Chipata', description: 'A small fruit stall used only as a fictional counting setting.' },
      characters: [
        { name: 'Chileshe', fictional: true },
        { name: 'Tandi', fictional: true },
      ],
      objects: ['orange-outline', 'bottle-top-outline', 'cup-outline'],
      groups: [
        { id: 'oranges-two', iconKey: 'orange-outline', shownCount: 2 },
        { id: 'oranges-four', iconKey: 'orange-outline', shownCount: 4 },
        { id: 'oranges-five', iconKey: 'orange-outline', shownCount: 5 },
      ],
      matchPairs: [],
    },
    context: {
      section: 'A',
      level: 'Nursery',
      ageBand: '3–4 years',
      learningArea: 'Pre-Mathematics and Science',
      topicCode: '0.1.1',
      topicName: 'EXPLORING MY WORLD',
      subTopicCode: '0.1.1.2',
      subTopicName: 'Numbering things',
      printedCode: '0.1.1.2.1',
      exactCompetence: 'Recognise numbers.',
      exactExpectedStandard: 'Numbers 1-10 recognised correctly',
      sourceTitle: 'Early Childhood Education Syllabi',
      sourceYear: 2024,
      sourcePrintedPages: [31, 32],
    },
    focus: {
      facet: 'Oral counting 1–10, picture counting and numeral recognition 1–5, and tracing numerals 1–3.',
      limitations: ['This one activity samples part of the competence and does not establish full mastery of the expected standard.'],
    },
    teacherCard: {
      title: 'Counting fruit in Chipata',
      purpose: 'Help learners count aloud from 1 to 10, count pictured groups from 1 to 5, choose matching numerals and trace numerals 1 to 3.',
      materials: [
        { text: 'Five clean bottle tops', iconKey: 'bottle-top-outline', quantity: 5 },
        { text: 'Teacher-made numeral cards 1, 2, 3, 4 and 5' },
        { text: 'One learner picture sheet and one crayon or thick pencil per learner' },
      ],
      preparation: [
        'Put the numeral cards in order.',
        'Make groups of one to five bottle tops.',
        'Check that every learner sheet is clear in black and white.',
      ],
      steps: [
        'I do: show one group of bottle tops. Touch each object once while counting. Place the matching numeral card beside it.',
        'We do: count a new group together and invite learners to choose its card.',
        'You do with objects: give a learner a group of up to five safe objects and ask for the matching card.',
        'You do on paper: read each picture-sheet action aloud. Do not point to the correct choice.',
        'Observe the learner’s counting and tracing. Record one level per indicator on the separate checklist.',
      ],
      spokenPrompts: [
        preparedText('prompt-count-aloud', 'Let us count aloud together from 1 to 10.'),
        preparedText('prompt-touch', 'Touch each orange once. How many oranges can you see?'),
        preparedText('prompt-circle', 'Circle the numeral that matches the group.'),
        preparedText('prompt-trace', 'Trace each numeral slowly from the start dot.'),
      ],
      readAloud: preparedText('story', 'Chileshe and Tandi are at a fruit stall in Chipata. They are helping to put oranges into small baskets. Each basket has a numeral card. Chileshe touches each orange while counting. Tandi checks the card beside the basket. They work together so each group matches its numeral. Can we help them count?'),
      safetyNotes: ['Use objects too large to swallow. Keep bottle tops under adult supervision.'],
      accessibilityAlternatives: ['Replace loose objects with large picture cards where a learner may mouth objects.', 'Let a learner point, touch or speak instead of holding a pencil.'],
      competenceLink: 'The oral routine uses the source range 1–10. The picture and numeral tasks use the source teaching limit 1–5. The sheet supports recognition while teacher observation records how the learner counts and traces.',
    },
    learnerSheet: {
      lowInk: true,
      tasks: [
        {
          id: 'count-fruit',
          kind: 'count-and-circle',
          observationIndicatorKey: 'counts-and-identifies',
          actionWords: ['Count', 'Circle'],
          oralRange: { min: 1, max: 10 },
          writtenNumeralRange: { min: 1, max: 5 },
          groups: [
            { sceneGroupId: 'oranges-two', iconKey: 'orange-outline', shownCount: 2, choices: [1, 2, 3], correctNumeral: 2 },
            { sceneGroupId: 'oranges-four', iconKey: 'orange-outline', shownCount: 4, choices: [3, 4, 5], correctNumeral: 4 },
            { sceneGroupId: 'oranges-five', iconKey: 'orange-outline', shownCount: 5, choices: [4, 5, 1], correctNumeral: 5 },
          ],
        },
        {
          id: 'trace-one-to-three',
          kind: 'trace-number',
          observationIndicatorKey: 'traces-numerals',
          actionWords: ['Trace'],
          numerals: [1, 2, 3],
          traceGlyphKey: 'somapath-numeral-dotted-v1',
          repetitions: 1,
          startDot: true,
        },
      ],
    },
    observationChecklist: {
      exactExpectedStandard: 'Numbers 1-10 recognised correctly',
      levels: ['not-yet', 'with-help', 'independently'],
      indicators: [
        { key: 'counts-aloud', text: 'Counts aloud from 1 to 10', derivedFromTaskIds: ['count-fruit'] },
        { key: 'counts-and-identifies', text: 'Counts 1–5 objects; chooses the matching numeral', derivedFromTaskIds: ['count-fruit'] },
        { key: 'traces-numerals', text: 'Traces numerals 1–3 from the template', derivedFromTaskIds: ['trace-one-to-three'] },
      ],
      learnerRows: 12,
      limitation: 'This observation samples oral counting 1–10, picture and numeral work 1–5, and tracing 1–3. Repeat observations are needed before making a broader judgement.',
    },
    parentTakeHome: {
      title: 'Count safe objects at home',
      purpose: 'Help your child recognise small groups and match them to numerals.',
      materials: ['Up to five safe, large objects such as spoons, cups or bottle tops', 'The printed numeral strip 1 2 3 4 5'],
      steps: [
        'Put between 1 and 5 objects on a cloth or table.',
        'Ask your child to touch and count each object.',
        'Ask your child to point to the numeral that shows how many objects there are. Change the group and try again twice.',
      ],
      safetyNote: 'Stay with the child. Do not use small objects if the child may put them in their mouth.',
      feedbackPrompt: 'I noticed that my child…',
      paperFields: ['Parent/caregiver initial', 'Date'],
    },
  });

  const issues = checkZambiaEcePack(pack, ZAMBIA_ECE_STARTER_RECORD);
  if (issues.length > 0) throw new Error(`Prepared Zambia ECE pack failed checks: ${issues.map((item) => `${item.path}: ${item.message}`).join('; ')}`);
  return pack;
}
