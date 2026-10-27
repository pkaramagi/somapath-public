import {
  ZambiaEcePackSchema,
  ZAMBIA_ECE_DEMO_LABEL,
  ZAMBIA_ECE_PROMPT_VERSION,
  checkZambiaEcePack,
  type ZambiaEceCatalogueRecord,
  type ZambiaEceObjectIconKey,
  type ZambiaEcePack,
} from '@somapath/shared';
import { ZAMBIA_ECE_STARTER_RECORD, findZambiaEceRecord } from './bank.ts';

const preparedText = (slotId: string, text: string) => ({
  slotId,
  text,
  origin: 'prepared' as const,
  statusLabel: ZAMBIA_ECE_DEMO_LABEL,
});

/** Prepared wording and checked task data for one count-and-trace pack. Exact syllabus fields come from the catalogue record. */
interface CountingPackContent {
  packId: string;
  place: 'Chipata' | 'Mongu' | 'Kasama' | 'Livingstone' | 'Solwezi';
  settingDescription: string;
  characters: [string, string];
  countIcon: ZambiaEceObjectIconKey;
  sceneObjects: ZambiaEceObjectIconKey[];
  countTaskId: string;
  groups: Array<{ id: string; count: number; choices: number[] }>;
  traceTaskId: string;
  traceNumerals: number[];
  facet: string;
  title: string;
  purpose: string;
  materials: Array<{ text: string; iconKey?: ZambiaEceObjectIconKey; quantity?: number }>;
  preparation: string[];
  steps: string[];
  prompts: { countAloud: string; touch: string; circle: string; trace: string };
  story: string;
  safetyNotes: string[];
  competenceLink: string;
  indicators: { countsAloud: string; countsAndIdentifies: string; traces: string };
  limitation: string;
  parent: { title: string; purpose: string; materials: string[]; steps: string[] };
  colouringCount: number;
}

const NURSERY_RECOGNISE_NUMBERS: CountingPackContent = {
  packId: 'zm-ece-pack-recognise-numbers-a-demo',
  place: 'Chipata',
  settingDescription: 'A small fruit stall used only as a fictional counting setting.',
  characters: ['Chileshe', 'Tandi'],
  countIcon: 'orange-outline',
  sceneObjects: ['orange-outline', 'bottle-top-outline', 'cup-outline'],
  countTaskId: 'count-fruit',
  groups: [
    { id: 'oranges-two', count: 2, choices: [1, 2, 3] },
    { id: 'oranges-four', count: 4, choices: [3, 4, 5] },
    { id: 'oranges-five', count: 5, choices: [4, 5, 1] },
  ],
  traceTaskId: 'trace-one-to-three',
  traceNumerals: [1, 2, 3],
  facet: 'Oral counting 1–10, picture counting and numeral recognition 1–5, and tracing numerals 1–3.',
  title: 'Counting fruit in Chipata',
  purpose: 'Help learners count aloud from 1 to 10, count pictured groups from 1 to 5, choose matching numerals and trace numerals 1 to 3.',
  materials: [
    { text: 'Five clean bottle tops to stand in for oranges', iconKey: 'bottle-top-outline', quantity: 5 },
    { text: 'Teacher-made numeral cards 1, 2, 3, 4 and 5' },
    { text: 'One learner picture sheet and one crayon or thick pencil per learner' },
  ],
  preparation: [
    'Put the numeral cards in order.',
    'Explain that each bottle top stands in for one orange, then make groups of one to five bottle tops.',
    'Check that every learner sheet is clear in black and white.',
  ],
  steps: [
    'I do: remind learners that each bottle top stands in for an orange. Show one group, touch each bottle top once while counting, and place the matching numeral card beside it.',
    'We do: count a new group together and invite learners to choose its card.',
    'You do with objects: give a learner a group of up to five safe objects and ask for the matching card.',
    'You do on paper: read each picture-sheet action aloud. Do not point to the correct choice.',
    'Observe the learner’s counting and tracing. Record one level per indicator on the separate checklist.',
  ],
  prompts: {
    countAloud: 'Let us count aloud together from 1 to 10.',
    touch: 'Touch each orange once. How many oranges can you see?',
    circle: 'Circle the numeral that matches the group.',
    trace: 'Trace each numeral slowly from the start dot.',
  },
  story: 'Chileshe and Tandi are at a fruit stall in Chipata. They are helping to put oranges into small baskets. Each basket has a numeral card. Chileshe touches each orange while counting. Tandi checks the card beside the basket. They work together so each group matches its numeral. Can we help them count?',
  safetyNotes: ['Use objects too large to swallow. Keep bottle tops under adult supervision.'],
  competenceLink: 'The oral routine uses the source range 1–10. The picture and numeral tasks use the source teaching limit 1–5. The sheet supports recognition while teacher observation records how the learner counts and traces.',
  indicators: {
    countsAloud: 'Counts aloud from 1 to 10',
    countsAndIdentifies: 'Counts 1–5 objects; chooses the matching numeral',
    traces: 'Traces numerals 1–3 from the template',
  },
  limitation: 'This observation samples oral counting 1–10, picture and numeral work 1–5, and tracing 1–3. Repeat observations are needed before making a broader judgement.',
  parent: {
    title: 'Count safe objects at home',
    purpose: 'Help your child recognise small groups and match them to numerals.',
    materials: ['Up to five safe, large objects such as spoons, cups or bottle tops', 'The printed numeral strip 1 2 3 4 5'],
    steps: [
      'Put between 1 and 5 objects on a cloth or table.',
      'Ask your child to touch and count each object.',
      'Ask your child to point to the numeral that shows how many objects there are. Change the group and try again twice.',
    ],
  },
  colouringCount: 3,
};

const RECEPTION_RECOGNISE_NUMBERS: CountingPackContent = {
  packId: 'zm-ece-pack-recognise-numbers-b-demo',
  place: 'Mongu',
  settingDescription: 'A small mango stall used only as a fictional counting setting.',
  characters: ['Likando', 'Monde'],
  countIcon: 'mango-outline',
  sceneObjects: ['mango-outline', 'bottle-top-outline', 'basket-outline'],
  countTaskId: 'count-mangoes',
  groups: [
    { id: 'mangoes-six', count: 6, choices: [5, 6, 8] },
    { id: 'mangoes-nine', count: 9, choices: [9, 7, 10] },
    { id: 'mangoes-seven', count: 7, choices: [6, 10, 7] },
  ],
  traceTaskId: 'trace-six-to-eight',
  traceNumerals: [6, 7, 8],
  facet: 'Oral counting 1–20, picture counting and numeral recognition 1–10, and tracing numerals 6–8.',
  title: 'Counting mangoes in Mongu',
  purpose: 'Help learners count aloud from 1 to 20, count pictured groups of up to 10, choose matching numerals and trace numerals 6 to 8.',
  materials: [
    { text: 'Ten clean bottle tops to stand in for mangoes', iconKey: 'bottle-top-outline', quantity: 10 },
    { text: 'Teacher-made numeral cards 1 to 10' },
    { text: 'One learner picture sheet and one crayon or thick pencil per learner' },
  ],
  preparation: [
    'Put the numeral cards in order from 1 to 10.',
    'Explain that each bottle top stands in for one mango, then make groups of six to ten bottle tops.',
    'Check that every learner sheet is clear in black and white.',
  ],
  steps: [
    'I do: remind learners that each bottle top stands in for a mango. Show a group of five and one more, touch each bottle top once while counting, and place the matching numeral card beside it.',
    'We do: count a new group together and invite learners to choose its card.',
    'You do with objects: give a learner a group of up to ten safe objects and ask for the matching card.',
    'You do on paper: read each picture-sheet action aloud. Do not point to the correct choice.',
    'Observe the learner’s counting and tracing. Record one level per indicator on the separate checklist.',
  ],
  prompts: {
    countAloud: 'Let us count aloud together from 1 to 20.',
    touch: 'Touch each mango once. How many mangoes can you see?',
    circle: 'Circle the numeral that matches the group.',
    trace: 'Trace each numeral slowly from the start dot.',
  },
  story: 'Likando and Monde help at a mango stall in Mongu. They put mangoes in rows of five. Likando touches each mango and counts aloud. Monde finds the numeral card for each row. When a row is full, they start a new row. Can we help them count the mangoes?',
  safetyNotes: ['Use objects too large to swallow. Keep bottle tops under adult supervision.'],
  competenceLink: 'The oral routine uses the source range 1–20. The picture and numeral tasks use the source range for written numbers, 1–10. Groups above five are drawn in rows of five so each one can be counted on paper.',
  indicators: {
    countsAloud: 'Counts aloud from 1 to 20',
    countsAndIdentifies: 'Counts up to 10 objects; chooses the matching numeral',
    traces: 'Traces numerals 6–8 from the template',
  },
  limitation: 'This observation samples oral counting 1–20, picture and numeral work up to 10, and tracing 6–8. Repeat observations are needed before making a broader judgement.',
  parent: {
    title: 'Count safe objects at home',
    purpose: 'Help your child count groups of up to ten and match them to numerals.',
    materials: ['Up to ten safe, large objects such as spoons, cups or bottle tops', 'The printed numeral strip 1 to 10'],
    steps: [
      'Put between 1 and 10 objects on a cloth or table, in rows of five.',
      'Ask your child to touch and count each object.',
      'Ask your child to point to the numeral that shows how many objects there are. Change the group and try again twice.',
    ],
  },
  colouringCount: 5,
};

function buildCountingPack(record: ZambiaEceCatalogueRecord, content: CountingPackContent): ZambiaEcePack {
  const pack = ZambiaEcePackSchema.parse({
    id: content.packId,
    competenceId: record.id,
    catalogueVersion: 'zm-ece-2024-v2',
    countryCode: 'ZM',
    language: 'en',
    provider: 'mock',
    promptVersion: ZAMBIA_ECE_PROMPT_VERSION,
    generatedAt: '2026-10-27T00:00:00.000Z',
    reviewed: false,
    demoLabel: ZAMBIA_ECE_DEMO_LABEL,
    scene: {
      origin: 'prepared',
      statusLabel: ZAMBIA_ECE_DEMO_LABEL,
      setting: { place: content.place, description: content.settingDescription },
      characters: content.characters.map((name) => ({ name, fictional: true })),
      objects: content.sceneObjects,
      groups: content.groups.map((group) => ({ id: group.id, iconKey: content.countIcon, shownCount: group.count })),
      matchPairs: [],
    },
    context: {
      section: record.section,
      level: record.level,
      ageBand: record.ageBand,
      learningArea: record.learningArea,
      topicCode: record.topic.code,
      topicName: record.topic.exactName,
      subTopicCode: record.subTopic.code,
      subTopicName: record.subTopic.exactName,
      printedCode: record.printedCode,
      exactCompetence: record.exactCompetence,
      exactExpectedStandard: record.exactExpectedStandard,
      sourceTitle: record.source.title,
      sourceYear: record.source.year,
      sourcePrintedPages: record.source.printedPages,
    },
    focus: {
      facet: content.facet,
      limitations: ['This one activity samples part of the competence and does not establish full mastery of the expected standard.'],
    },
    teacherCard: {
      title: content.title,
      purpose: content.purpose,
      materials: content.materials,
      preparation: content.preparation,
      steps: content.steps,
      spokenPrompts: [
        preparedText('prompt-count-aloud', content.prompts.countAloud),
        preparedText('prompt-touch', content.prompts.touch),
        preparedText('prompt-circle', content.prompts.circle),
        preparedText('prompt-trace', content.prompts.trace),
      ],
      readAloud: preparedText('story', content.story),
      safetyNotes: content.safetyNotes,
      accessibilityAlternatives: ['Replace loose objects with large picture cards where a learner may mouth objects.', 'Let a learner point, touch or speak instead of holding a pencil.'],
      competenceLink: content.competenceLink,
    },
    learnerSheet: {
      lowInk: true,
      tasks: [
        {
          id: content.countTaskId,
          kind: 'count-and-circle',
          observationIndicatorKey: 'counts-and-identifies',
          actionWords: ['Count', 'Circle'],
          oralRange: record.limits.oral,
          writtenNumeralRange: record.limits.written,
          groups: content.groups.map((group) => ({ sceneGroupId: group.id, iconKey: content.countIcon, shownCount: group.count, choices: group.choices, correctNumeral: group.count })),
        },
        {
          id: content.traceTaskId,
          kind: 'trace-number',
          observationIndicatorKey: 'traces-numerals',
          actionWords: ['Trace'],
          numerals: content.traceNumerals,
          traceGlyphKey: 'somapath-numeral-dotted-v1',
          repetitions: 1,
          startDot: true,
        },
      ],
    },
    observationChecklist: {
      exactExpectedStandard: record.exactExpectedStandard,
      levels: ['not-yet', 'with-help', 'independently'],
      indicators: [
        { key: 'counts-aloud', text: content.indicators.countsAloud, derivedFromTaskIds: [content.countTaskId] },
        { key: 'counts-and-identifies', text: content.indicators.countsAndIdentifies, derivedFromTaskIds: [content.countTaskId] },
        { key: 'traces-numerals', text: content.indicators.traces, derivedFromTaskIds: [content.traceTaskId] },
      ],
      learnerRows: 12,
      limitation: content.limitation,
    },
    parentTakeHome: {
      ...content.parent,
      safetyNote: 'Stay with the child. Do not use small objects if the child may put them in their mouth.',
      feedbackPrompt: 'I noticed that my child…',
      paperFields: ['Parent/caregiver initial', 'Date'],
      colouring: { iconKey: content.countIcon, count: content.colouringCount },
    },
  });

  const issues = checkZambiaEcePack(pack, record);
  if (issues.length > 0) throw new Error(`Prepared Zambia ECE pack failed checks: ${issues.map((item) => `${item.path}: ${item.message}`).join('; ')}`);
  return pack;
}

const PREPARED_CONTENT: Record<string, CountingPackContent> = {
  'zm-ece-2024-pms-a-0.1.1.2.1': NURSERY_RECOGNISE_NUMBERS,
  'zm-ece-2024-pms-b-0.2.1.2.1': RECEPTION_RECOGNISE_NUMBERS,
};

/** Competence IDs that have a prepared, checked pack. */
export const ZAMBIA_ECE_IMPLEMENTED_IDS: readonly string[] = Object.keys(PREPARED_CONTENT);

export function buildPreparedZambiaEcePack(competenceId: string = ZAMBIA_ECE_STARTER_RECORD.id): ZambiaEcePack {
  const record = findZambiaEceRecord(competenceId);
  const content = PREPARED_CONTENT[competenceId];
  if (!record || !content) throw new Error(`No prepared Zambia ECE pack for ${competenceId}.`);
  return buildCountingPack(record, content);
}
