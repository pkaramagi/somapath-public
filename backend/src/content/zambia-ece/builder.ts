import {
  ZambiaEcePackSchema,
  ZAMBIA_ECE_DEMO_LABEL,
  ZAMBIA_ECE_PROMPT_VERSION,
  checkZambiaEcePack,
  type ZambiaEceActivityPreview,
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

type Place = 'Chipata' | 'Mongu' | 'Kasama' | 'Livingstone' | 'Solwezi';

/** Prepared wording and checked task data for one pack. Exact syllabus fields come from the catalogue record. */
interface PackContent {
  packId: string;
  place: Place;
  settingDescription: string;
  characters: [string, string];
  sceneObjects: ZambiaEceObjectIconKey[];
  sceneGroups?: Array<{ id: string; iconKey: ZambiaEceObjectIconKey; count: number }>;
  /** Learner-sheet tasks; parsed and checked against the catalogue when the pack is built. */
  tasks: unknown[];
  facet: string;
  title: string;
  purpose: string;
  materials: Array<{ text: string; iconKey?: ZambiaEceObjectIconKey; quantity?: number }>;
  preparation: string[];
  steps: string[];
  prompts: Array<[slotId: string, text: string]>;
  story: string;
  safetyNotes: string[];
  competenceLink: string;
  indicators: Array<{ key: string; text: string; taskIds: string[] }>;
  limitation: string;
  parent: { title: string; purpose: string; materials: string[]; steps: string[] };
  colouring: { iconKey: ZambiaEceObjectIconKey; count: number };
}

/** The count-and-trace packs, whose prompt slots Muse also writes. */
interface CountingPackContent {
  packId: string;
  place: Place;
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

const OBJECT_SAFETY = 'Use objects too large to swallow. Keep bottle tops under adult supervision.';
const OBSERVE_STEP = 'Observe each learner. Record one level per indicator on the separate checklist.';

function countingPack(record: ZambiaEceCatalogueRecord, content: CountingPackContent): PackContent {
  return {
    packId: content.packId,
    place: content.place,
    settingDescription: content.settingDescription,
    characters: content.characters,
    sceneObjects: content.sceneObjects,
    sceneGroups: content.groups.map((group) => ({ id: group.id, iconKey: content.countIcon, count: group.count })),
    tasks: [
      {
        id: content.countTaskId, kind: 'count-and-circle', observationIndicatorKey: 'counts-and-identifies', actionWords: ['Count', 'Circle'],
        oralRange: record.limits.oral, writtenNumeralRange: record.limits.written,
        groups: content.groups.map((group) => ({ sceneGroupId: group.id, iconKey: content.countIcon, shownCount: group.count, choices: group.choices, correctNumeral: group.count })),
      },
      { id: content.traceTaskId, kind: 'trace-number', observationIndicatorKey: 'traces-numerals', actionWords: ['Trace'], numerals: content.traceNumerals, traceGlyphKey: 'somapath-numeral-dotted-v1', repetitions: 1, startDot: true },
    ],
    facet: content.facet,
    title: content.title,
    purpose: content.purpose,
    materials: content.materials,
    preparation: content.preparation,
    steps: content.steps,
    prompts: [
      ['prompt-count-aloud', content.prompts.countAloud],
      ['prompt-touch', content.prompts.touch],
      ['prompt-circle', content.prompts.circle],
      ['prompt-trace', content.prompts.trace],
    ],
    story: content.story,
    safetyNotes: content.safetyNotes,
    competenceLink: content.competenceLink,
    indicators: [
      { key: 'counts-aloud', text: content.indicators.countsAloud, taskIds: [content.countTaskId] },
      { key: 'counts-and-identifies', text: content.indicators.countsAndIdentifies, taskIds: [content.countTaskId] },
      { key: 'traces-numerals', text: content.indicators.traces, taskIds: [content.traceTaskId] },
    ],
    limitation: content.limitation,
    parent: content.parent,
    colouring: { iconKey: content.countIcon, count: content.colouringCount },
  };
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
  safetyNotes: [OBJECT_SAFETY],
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
  safetyNotes: [OBJECT_SAFETY],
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

const NURSERY_OPERATIONS: PackContent = {
  packId: 'zm-ece-pack-add-take-away-a-demo',
  place: 'Kasama',
  settingDescription: 'A small vegetable stand used only as a fictional setting for adding and taking away.',
  characters: ['Bupe', 'Mutinta'],
  sceneObjects: ['tomato-outline', 'bottle-top-outline'],
  tasks: [
    { id: 'add-tomatoes', kind: 'picture-operation', observationIndicatorKey: 'adds', actionWords: ['Count', 'Circle'], rows: [
      { id: 'two-and-one', operation: 'add', iconKey: 'tomato-outline', startCount: 2, changeCount: 1, choices: [3, 2, 4], correctNumeral: 3 },
      { id: 'three-and-two', operation: 'add', iconKey: 'tomato-outline', startCount: 3, changeCount: 2, choices: [4, 5, 3], correctNumeral: 5 },
    ] },
    { id: 'take-away-tomatoes', kind: 'picture-operation', observationIndicatorKey: 'takes-away', actionWords: ['Count', 'Circle'], rows: [
      { id: 'four-take-one', operation: 'take-away', iconKey: 'tomato-outline', startCount: 4, changeCount: 1, choices: [4, 3, 2], correctNumeral: 3 },
      { id: 'five-take-one', operation: 'take-away', iconKey: 'tomato-outline', startCount: 5, changeCount: 1, choices: [5, 3, 4], correctNumeral: 4 },
    ] },
  ],
  facet: 'Adding pictured groups up to the sum of 5 and taking away up to the difference of 4, after doing the same with real objects.',
  title: 'Adding and taking away tomatoes in Kasama',
  purpose: 'Help learners put two small groups together and count them all, and take some away and count what is left.',
  materials: [
    { text: 'Five clean bottle tops to stand in for tomatoes', iconKey: 'bottle-top-outline', quantity: 5 },
    { text: 'A cloth or tray to work on' },
    { text: 'One learner picture sheet and one crayon or thick pencil per learner' },
  ],
  preparation: [
    'Put five bottle tops on a tray.',
    'Explain that each bottle top stands in for one tomato.',
    'Check that every learner sheet is clear in black and white.',
  ],
  steps: [
    'I do: show two bottle tops, then put one more beside them. Count all of them aloud.',
    'We do: take one bottle top away together and count what is left.',
    'You do with objects: give a learner a small group. Ask them to add one or take one away and say how many there are.',
    'You do on paper: on each row, say "some and some more" or "some are sold". A crossed-out tomato is sold. Do not point to the correct choice.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-explore', 'Let us look at the tomatoes on the table.'],
    ['prompt-add', 'Here are some tomatoes, and here are some more. How many tomatoes are there now?'],
    ['prompt-take-away', 'The crossed-out tomatoes are sold. How many tomatoes are left?'],
    ['prompt-circle', 'Circle the numeral that shows how many.'],
  ],
  story: 'Bupe and Mutinta help at a vegetable stand in Kasama. Bupe puts some tomatoes on the table. Mutinta brings some more. They count all the tomatoes together. Then a customer buys some, and they count again to see how many are left. Can we help them count?',
  safetyNotes: [OBJECT_SAFETY],
  competenceLink: 'The sheet follows the source limits: adding up to the sum of 5 and taking away up to the difference of 4. Real objects come first; the pictures repeat the same idea on paper.',
  indicators: [
    { key: 'adds', text: 'Puts two groups together and counts them all, up to 5', taskIds: ['add-tomatoes'] },
    { key: 'takes-away', text: 'Takes some away and counts what is left, up to 4', taskIds: ['take-away-tomatoes'] },
    { key: 'uses-objects', text: 'Shows adding and taking away with real objects', taskIds: ['add-tomatoes', 'take-away-tomatoes'] },
  ],
  limitation: 'This observation samples adding up to 5 and taking away up to 4 with objects and pictures. Repeat observations are needed before making a broader judgement.',
  parent: {
    title: 'Add and take away at home',
    purpose: 'Help your child put small groups together and take some away.',
    materials: ['Up to five safe, large objects such as spoons or cups', 'The printed numeral strip 1 2 3 4 5'],
    steps: [
      'Put two objects down, then one more. Ask: how many are there now?',
      'Take one away. Ask: how many are left?',
      'Try again with other small groups. Never use more than five objects.',
    ],
  },
  colouring: { iconKey: 'tomato-outline', count: 3 },
};

const NURSERY_SHAPES: PackContent = {
  packId: 'zm-ece-pack-simple-shapes-a-demo',
  place: 'Solwezi',
  settingDescription: 'A sandy yard used only as a fictional setting for making shapes.',
  characters: ['Kondwani', 'Misozi'],
  sceneObjects: ['ball-outline', 'stick-outline', 'stone-outline'],
  tasks: [
    { id: 'trace-shapes', kind: 'trace-shape', observationIndicatorKey: 'traces-shapes', actionWords: ['Trace'], shapes: ['circle', 'square', 'triangle'] },
    { id: 'match-shapes', kind: 'match-left-to-right', observationIndicatorKey: 'matches-shapes', actionWords: ['Match'], direction: 'left-to-right',
      pairs: [
        { pairId: 'circle', left: { iconKey: 'circle-shape' }, right: { iconKey: 'circle-shape', shownCount: 1 } },
        { pairId: 'square', left: { iconKey: 'square-shape' }, right: { iconKey: 'square-shape', shownCount: 1 } },
        { pairId: 'triangle', left: { iconKey: 'triangle-shape' }, right: { iconKey: 'triangle-shape', shownCount: 1 } },
      ],
      rightOrder: ['triangle', 'circle', 'square'] },
  ],
  facet: 'Naming, tracing and matching circles, squares and triangles, and making them with sticks and stones.',
  title: 'Making shapes in Solwezi',
  purpose: 'Help learners make, name, trace and match a circle, a square and a triangle.',
  materials: [
    { text: 'Sticks, stones and string from the local environment' },
    { text: 'A large circle, square and triangle cut from card or drawn on the ground' },
    { text: 'One learner picture sheet and one crayon or thick pencil per learner' },
  ],
  preparation: [
    'Collect clean sticks and stones that are too large to swallow.',
    'Draw or cut out one large circle, square and triangle.',
    'Check that every learner sheet is clear in black and white.',
  ],
  steps: [
    'I do: make a square with four sticks and a triangle with three sticks. Make a circle with string. Name each shape.',
    'We do: walk round each shape with a finger and say its name together.',
    'You do with objects: ask a learner to make one shape with sticks or string and name it.',
    'You do on paper: show where to start, then let each learner trace and match. Do not point to the matching shape.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-name', 'This is a circle. This is a square. This is a triangle.'],
    ['prompt-trace', 'Start at the green dot. Trace each shape slowly.'],
    ['prompt-match', 'Draw a line from each shape to the same shape.'],
  ],
  story: 'Kondwani and Misozi make shapes in the sand in Solwezi. Kondwani draws a big round circle with a stick. Misozi lays sticks to make a square, with four sides the same. Then they use three sticks to make a triangle. Can we make shapes too?',
  safetyNotes: ['Use clean sticks without sharp ends and stones too large to swallow. Keep them under adult supervision.'],
  competenceLink: 'The source asks learners to construct, trace and draw simple shapes. The activity makes shapes with real materials; the sheet repeats them as tracing and matching.',
  indicators: [
    { key: 'makes-shapes', text: 'Makes a circle, square or triangle with sticks, stones or string', taskIds: ['trace-shapes'] },
    { key: 'traces-shapes', text: 'Traces a circle, a square and a triangle from the template', taskIds: ['trace-shapes'] },
    { key: 'matches-shapes', text: 'Matches each shape to the same shape', taskIds: ['match-shapes'] },
  ],
  limitation: 'This observation samples making, tracing and matching three flat shapes. 3D shapes and other listed activities are not observed here.',
  parent: {
    title: 'Find shapes at home',
    purpose: 'Help your child find and make circles, squares and triangles.',
    materials: ['Things at home with clear shapes, such as a plate, a box or a pot lid', 'Clean sticks or string'],
    steps: [
      'Look for a circle, a square and a triangle at home. Say each name together.',
      'Make one shape with sticks or string.',
      'Ask your child to walk round the shape with a finger.',
    ],
  },
  colouring: { iconKey: 'ball-outline', count: 3 },
};

const RECEPTION_MONEY: PackContent = {
  packId: 'zm-ece-pack-recognise-money-b-demo',
  place: 'Livingstone',
  settingDescription: 'A pretend shop used only as a fictional setting for recognising money.',
  characters: ['Mulenga', 'Thandiwe'],
  sceneObjects: ['tomato-outline', 'coin-k1'],
  sceneGroups: [
    { id: 'k1-four', iconKey: 'coin-k1', count: 4 },
    { id: 'k1-seven', iconKey: 'coin-k1', count: 7 },
  ],
  tasks: [
    { id: 'match-money', kind: 'match-left-to-right', observationIndicatorKey: 'matches-money', actionWords: ['Match'], direction: 'left-to-right',
      pairs: [
        { pairId: '50n', left: { iconKey: 'coin-50n' }, right: { iconKey: 'coin-50n', shownCount: 1 } },
        { pairId: 'k5', left: { iconKey: 'coin-k5' }, right: { iconKey: 'coin-k5', shownCount: 1 } },
        { pairId: 'k10', left: { iconKey: 'note-k10' }, right: { iconKey: 'note-k10', shownCount: 1 } },
      ],
      rightOrder: ['k10', '50n', 'k5'] },
    { id: 'count-k1', kind: 'count-and-circle', observationIndicatorKey: 'counts-money', actionWords: ['Count', 'Circle'],
      oralRange: { min: 1, max: 10 }, writtenNumeralRange: { min: 1, max: 10 },
      groups: [
        { sceneGroupId: 'k1-four', iconKey: 'coin-k1', shownCount: 4, choices: [5, 4, 3], correctNumeral: 4 },
        { sceneGroupId: 'k1-seven', iconKey: 'coin-k1', shownCount: 7, choices: [7, 9, 6], correctNumeral: 7 },
      ] },
  ],
  facet: 'Recognising the 50n and K5 coins and the K10 note by matching, and counting K1 coins up to K10.',
  title: 'Playing shop in Livingstone',
  purpose: 'Help learners recognise coins and notes up to K10 and count K1 coins.',
  materials: [
    { text: 'Real coins and notes up to K10, or authorised teaching copies, used under adult supervision' },
    { text: 'Ten bottle tops to stand in for K1 coins', iconKey: 'bottle-top-outline', quantity: 10 },
    { text: 'One learner picture sheet and one crayon or thick pencil per learner' },
  ],
  preparation: [
    'Set out a 50n coin, a K1 coin, a K2 coin, a K5 coin and a K10 note, or their large pictures.',
    'Set up a small pretend shop with a few items to buy.',
    'Check that every learner sheet is clear in black and white.',
  ],
  steps: [
    'I do: hold up each coin and the note. Say its name and point to the number on it.',
    'We do: play shop. Learners pay for items with K1 coins and count the coins aloud together.',
    'You do with objects: ask a learner to find the K5 coin, then to count out K1 coins for a small price.',
    'You do on paper: say the name of each coin and note in the matching task. Do not point to the matching picture.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-name', 'This is a K1 coin. This is a K10 note. What is this one called?'],
    ['prompt-match', 'Draw a line from each coin or note to the same one.'],
    ['prompt-count', 'Touch each K1 coin once. How many kwacha is that?'],
    ['prompt-circle', 'Circle the numeral that matches.'],
  ],
  story: 'Mulenga and Thandiwe play shop in Livingstone. Mulenga sells tomatoes. Thandiwe pays with coins. They look closely at each coin and at the note to see what each one shows. Then they count the K1 coins together, one by one.',
  safetyNotes: [
    'Small coins can be swallowed. Keep real coins under adult supervision, or use the large pictures instead.',
    'Collect and return all real money after the lesson.',
  ],
  competenceLink: 'The source asks learners to identify coins and small notes from 50n to K10 and to count money up to K10. The sheet uses simple labelled drawings, not copies of official designs.',
  indicators: [
    { key: 'names-money', text: 'Names the 50n, K1 and K5 coins and the K10 note', taskIds: ['match-money'] },
    { key: 'matches-money', text: 'Matches the 50n and K5 coins and the K10 note to the same ones', taskIds: ['match-money'] },
    { key: 'counts-money', text: 'Counts K1 coins up to K10 and chooses the matching numeral', taskIds: ['count-k1'] },
  ],
  limitation: 'This observation samples recognising coins and a note and counting K1 coins up to K10. Patterns, caring for money and budgeting are not observed here.',
  parent: {
    title: 'Look at money together',
    purpose: 'Help your child recognise coins and notes up to K10.',
    materials: ['Any coins and notes up to K10 that you have at home, used only with an adult', 'The printed numeral strip 1 to 10'],
    steps: [
      'Show your child one coin or note. Say its name together.',
      'Put a few K1 coins in a row. Ask your child to touch and count them.',
      'Put the money away safely when you finish.',
    ],
  },
  colouring: { iconKey: 'tomato-outline', count: 4 },
};

const NURSERY_LEFT_TO_RIGHT: PackContent = {
  packId: 'zm-ece-pack-left-to-right-a-demo',
  place: 'Chipata',
  settingDescription: 'A classroom game used only as a fictional setting for matching from left to right.',
  characters: ['Chanda', 'Bwalya'],
  sceneObjects: ['mango-outline', 'cup-outline', 'fish-outline'],
  tasks: [
    { id: 'match-pictures', kind: 'match-left-to-right', observationIndicatorKey: 'matches-left-right', actionWords: ['Match'], direction: 'left-to-right',
      pairs: [
        { pairId: 'mango', left: { iconKey: 'mango-outline' }, right: { iconKey: 'mango-outline', shownCount: 1 } },
        { pairId: 'cup', left: { iconKey: 'cup-outline' }, right: { iconKey: 'cup-outline', shownCount: 1 } },
        { pairId: 'fish', left: { iconKey: 'fish-outline' }, right: { iconKey: 'fish-outline', shownCount: 1 } },
      ],
      rightOrder: ['fish', 'mango', 'cup'] },
    { id: 'follow-lines', kind: 'trace-pattern', observationIndicatorKey: 'tracks-left-right', actionWords: ['Trace'], rows: [
      { pattern: 'sideways-line', fromIcon: 'chick-outline', toIcon: 'nest-outline' },
      { pattern: 'sideways-line', fromIcon: 'bird-outline', toIcon: 'tree-outline' },
      { pattern: 'sideways-line', fromIcon: 'fish-outline', toIcon: 'pot-outline' },
    ] },
  ],
  facet: 'Matching pictures from left to right and following lines from left to right.',
  title: 'Left to right in Chipata',
  purpose: 'Help learners look and move from left to right, as they will when they read.',
  materials: [
    { text: 'Picture cards in pairs (two of each picture)' },
    { text: 'Bottle tops or stones for ordering from left to right' },
    { text: 'One learner picture sheet and one crayon or thick pencil per learner' },
  ],
  preparation: [
    'Lay three picture cards in a row on the left and their partners, mixed up, on the right.',
    'Mark the left side of the table with a small sign or object.',
    'Check that every learner sheet is clear in black and white.',
  ],
  steps: [
    'I do: point to the first picture on the left, then slide your finger across to find its partner on the right.',
    'We do: order bottle tops from left to right together, touching each one in turn.',
    'You do with objects: ask a learner to match a pair of cards, starting on the left.',
    'You do on paper: show the green start dots on the left. Do not point to the matching picture.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-start-left', 'Put your finger on the green dot on the left.'],
    ['prompt-match', 'Find the same picture on the right. Draw a line to it.'],
    ['prompt-trace', 'Follow the dotted line from left to right.'],
  ],
  story: 'Chanda and Bwalya play a matching game in Chipata. They put a row of pictures on the left. They find the same pictures on the right. They always start on the left and move to the right, just like reading a book.',
  safetyNotes: ['Use bottle tops or stones too large to swallow. Keep them under adult supervision.'],
  competenceLink: 'The source asks learners to match things from left to right. The sheet repeats this with picture matching and dotted lines that always start on the left.',
  indicators: [
    { key: 'starts-left', text: 'Starts on the left side each time', taskIds: ['match-pictures', 'follow-lines'] },
    { key: 'matches-left-right', text: 'Matches each picture on the left to the same picture on the right', taskIds: ['match-pictures'] },
    { key: 'tracks-left-right', text: 'Follows each line from left to right', taskIds: ['follow-lines'] },
  ],
  limitation: 'This observation samples matching and line-following from left to right. Matching by colour and size is observed in the teacher-led activity only.',
  parent: {
    title: 'Left to right at home',
    purpose: 'Help your child look and move from left to right.',
    materials: ['A few pairs of matching things, such as two spoons and two cups'],
    steps: [
      'Put one of each thing in a row on the left and the partners on the right.',
      'Ask your child to start on the left and find each partner.',
      'When you look at a book together, run your finger under the words from left to right.',
    ],
  },
  colouring: { iconKey: 'mango-outline', count: 3 },
};

const NURSERY_PATTERNS: PackContent = {
  packId: 'zm-ece-pack-patterns-a-demo',
  place: 'Mongu',
  settingDescription: 'A sandy riverbank used only as a fictional setting for drawing patterns.',
  characters: ['Namukolo', 'Likando'],
  sceneObjects: ['fish-outline', 'stick-outline'],
  tasks: [
    { id: 'trace-patterns', kind: 'trace-pattern', observationIndicatorKey: 'traces-patterns', actionWords: ['Trace'], rows: [
      { pattern: 'sideways-line' },
      { pattern: 'tall-short-lines' },
      { pattern: 'zigzag' },
      { pattern: 'circles' },
    ] },
  ],
  facet: 'Tracing sideways lines, tall and short lines, a zigzag and circles from templates.',
  title: 'Patterns in the sand in Mongu',
  purpose: 'Help learners trace lines and patterns from left to right using templates.',
  materials: [
    { text: 'A sand tray, or chalk and a smooth floor' },
    { text: 'Thick crayons' },
    { text: 'One learner picture sheet per learner' },
  ],
  preparation: [
    'Smooth the sand or clean a space on the floor.',
    'Practise each pattern yourself so you can show it slowly.',
    'Check that every learner sheet is clear in black and white.',
  ],
  steps: [
    'I do: draw each pattern slowly in the sand, from left to right, and name it.',
    'We do: draw the patterns in the air together with one finger.',
    'You do with objects: let each learner draw one pattern in the sand with a finger or stick.',
    'You do on paper: show where each pattern starts. Check that learners sit comfortably and hold the crayon gently.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-air', 'Let us draw the pattern in the air first.'],
    ['prompt-start', 'Start at the green dot on the left.'],
    ['prompt-trace', 'Trace slowly to the end of the line.'],
  ],
  story: 'Namukolo and Likando draw patterns in the sand near the river in Mongu. They draw long lines from left to right. They draw tall and short lines like a fence. They draw a zigzag like the hills, and round circles like the sun.',
  safetyNotes: ['Use clean sand and sticks without sharp ends.'],
  competenceLink: 'The source lists these templates: sideways left to right, tall and short lines, zigzag and circles. The sheet gives one dotted row for each, all starting on the left.',
  indicators: [
    { key: 'traces-lines', text: 'Traces sideways lines and tall and short lines from left to right', taskIds: ['trace-patterns'] },
    { key: 'traces-patterns', text: 'Traces a zigzag and circles from the template', taskIds: ['trace-patterns'] },
    { key: 'grip-posture', text: 'Holds the crayon gently and sits comfortably while tracing', taskIds: ['trace-patterns'] },
  ],
  limitation: 'This observation samples tracing four patterns from templates. Drawing different objects is not observed here.',
  parent: {
    title: 'Draw patterns at home',
    purpose: 'Help your child practise lines and patterns before writing.',
    materials: ['A stick and some sand or soil, or a crayon and paper'],
    steps: [
      'Draw a line from left to right. Ask your child to draw one under it.',
      'Try a zigzag and some circles.',
      'Praise careful, slow lines.',
    ],
  },
  colouring: { iconKey: 'fish-outline', count: 3 },
};

const RECEPTION_INITIAL_SOUNDS: PackContent = {
  packId: 'zm-ece-pack-initial-sounds-b-demo',
  place: 'Kasama',
  settingDescription: 'A classroom game used only as a fictional setting for listening to sounds.',
  characters: ['Musonda', 'Mapalo'],
  sceneObjects: ['banana-outline', 'sun-outline'],
  tasks: [
    { id: 'first-sounds', kind: 'initial-sound', observationIndicatorKey: 'finds-picture', actionWords: ['Circle'], rows: [
      { id: 's', letter: 's', pictures: ['cup-outline', 'sun-outline', 'fish-outline'] },
      { id: 'a', letter: 'a', pictures: ['ball-outline', 'dog-outline', 'ant-outline'] },
      { id: 't', letter: 't', pictures: ['tree-outline', 'mango-outline', 'book-outline'] },
      { id: 'p', letter: 'p', pictures: ['leaf-outline', 'pot-outline', 'goat-outline'] },
    ] },
  ],
  facet: 'Saying the starting sounds s, a, t and p and finding pictures whose names start with them.',
  title: 'A sound game in Kasama',
  purpose: 'Help learners hear and say the first sound in a word.',
  materials: [
    { text: 'Real objects or pictures for each sound, such as a cup, a pot and a leaf' },
    { text: 'Letter cards for s, a, t and p' },
    { text: 'One learner picture sheet and one crayon or thick pencil per learner' },
  ],
  preparation: [
    'Practise saying each sound short and clear: s, a (as in ant), t, p.',
    'Put the objects or pictures in a bag.',
    'Check that every learner sheet is clear in black and white.',
  ],
  steps: [
    'I do: take an object from the bag, say its name and then its first sound.',
    'We do: say each sound together while looking at its letter card.',
    'You do with objects: ask a learner to find an object that starts with a given sound.',
    'You do on paper: say the picture names for each row clearly: cup, sun, fish; ball, dog, ant; tree, mango, book; leaf, pot, goat. Say the sound, but do not point to the answer.',
    OBSERVE_STEP,
  ],
  prompts: [
    ['prompt-sound', 'Listen: s, s, s. Say it with me.'],
    ['prompt-names', 'I will say the name of each picture. Listen for the first sound.'],
    ['prompt-circle', 'Circle the picture that starts with the sound.'],
  ],
  story: 'Musonda and Mapalo play a sound game in Kasama. Musonda says a sound: s, s, s. Mapalo looks around and points to the sun. Sun starts with s! Then they swap, and Mapalo says the next sound.',
  safetyNotes: ['Use objects too large to swallow.'],
  competenceLink: 'The source names the starting sounds s, a, t, i, l, p and n. This pack practises s, a, t and p with pictures whose names the teacher says aloud.',
  indicators: [
    { key: 'says-sound', text: 'Says the sounds s, a, t and p', taskIds: ['first-sounds'] },
    { key: 'finds-picture', text: 'Circles the picture whose name starts with the sound', taskIds: ['first-sounds'] },
    { key: 'gives-word', text: 'Says another word that starts with the same sound', taskIds: ['first-sounds'] },
  ],
  limitation: 'This observation samples four starting sounds. Other sounds in the source list need their own observations.',
  parent: {
    title: 'A sound game at home',
    purpose: 'Help your child listen for the first sound in words.',
    materials: ['A few things at home, such as a pot, a cup and a spoon'],
    steps: [
      'Say a sound, for example p. Ask your child to find something that starts with it, such as a pot.',
      'Take turns: let your child say a sound for you.',
      'Say the words slowly and clearly in English.',
    ],
  },
  colouring: { iconKey: 'banana-outline', count: 3 },
};

function buildPack(record: ZambiaEceCatalogueRecord, content: PackContent): ZambiaEcePack {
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
      groups: (content.sceneGroups ?? []).map((group) => ({ id: group.id, iconKey: group.iconKey, shownCount: group.count })),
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
      spokenPrompts: content.prompts.map(([slotId, text]) => preparedText(slotId, text)),
      readAloud: preparedText('story', content.story),
      safetyNotes: content.safetyNotes,
      accessibilityAlternatives: ['Replace loose objects with large picture cards where a learner may mouth objects.', 'Let a learner point, touch or speak instead of holding a pencil.'],
      competenceLink: content.competenceLink,
    },
    learnerSheet: { lowInk: true, tasks: content.tasks },
    observationChecklist: {
      exactExpectedStandard: record.exactExpectedStandard,
      levels: ['not-yet', 'with-help', 'independently'],
      indicators: content.indicators.map((indicator) => ({ key: indicator.key, text: indicator.text, derivedFromTaskIds: indicator.taskIds })),
      learnerRows: 12,
      limitation: content.limitation,
    },
    parentTakeHome: {
      ...content.parent,
      safetyNote: 'Stay with the child. Do not use small objects if the child may put them in their mouth.',
      feedbackPrompt: 'I noticed that my child…',
      paperFields: ['Parent/caregiver initial', 'Date'],
      colouring: content.colouring,
    },
  });

  const issues = checkZambiaEcePack(pack, record);
  if (issues.length > 0) throw new Error(`Prepared Zambia ECE pack ${record.id} failed checks: ${issues.map((item) => `${item.path}: ${item.message}`).join('; ')}`);
  return pack;
}

const PREPARED_CONTENT: Record<string, (record: ZambiaEceCatalogueRecord) => PackContent> = {
  'zm-ece-2024-pms-a-0.1.1.2.1': (record) => countingPack(record, NURSERY_RECOGNISE_NUMBERS),
  'zm-ece-2024-pms-a-0.1.5.1.1': () => NURSERY_OPERATIONS,
  'zm-ece-2024-pms-a-0.1.4.1.1': () => NURSERY_SHAPES,
  'zm-ece-2024-eng-a-0.1.9.3.1': () => NURSERY_LEFT_TO_RIGHT,
  'zm-ece-2024-eng-a-0.1.11.6.1': () => NURSERY_PATTERNS,
  'zm-ece-2024-pms-b-0.2.1.2.1': (record) => countingPack(record, RECEPTION_RECOGNISE_NUMBERS),
  'zm-ece-2024-pms-b-0.2.1.3.1': () => RECEPTION_MONEY,
  'zm-ece-2024-eng-b-0.2.8.2.1': () => RECEPTION_INITIAL_SOUNDS,
};

/** Competence IDs that have a prepared, checked pack. */
export const ZAMBIA_ECE_IMPLEMENTED_IDS: readonly string[] = Object.keys(PREPARED_CONTENT);

/** Competences whose scene, story and spoken prompts Muse writes (the count-and-trace packs). */
export const ZAMBIA_ECE_MUSE_AUTHORED_IDS: readonly string[] = ['zm-ece-2024-pms-a-0.1.1.2.1', 'zm-ece-2024-pms-b-0.2.1.2.1'];

export function buildPreparedZambiaEcePack(competenceId: string = ZAMBIA_ECE_STARTER_RECORD.id): ZambiaEcePack {
  const record = findZambiaEceRecord(competenceId);
  const content = PREPARED_CONTENT[competenceId];
  if (!record || !content) throw new Error(`No prepared Zambia ECE pack for ${competenceId}.`);
  return buildPack(record, content(record));
}

/** The plain name, purpose and materials of each prepared pack, shown before the teacher creates one. */
export const ZAMBIA_ECE_PREVIEWS: readonly ZambiaEceActivityPreview[] = ZAMBIA_ECE_IMPLEMENTED_IDS.map((competenceId) => {
  const { teacherCard, scene } = buildPreparedZambiaEcePack(competenceId);
  return {
    competenceId,
    title: teacherCard.title,
    purpose: teacherCard.purpose,
    materials: teacherCard.materials.map((item) => item.text),
    iconKeys: scene.objects.slice(0, 2),
  };
});
