import {
  displayQuestionAnswer, readBaseNumber, StorySceneDescriptionSchema, storyTermInText,
  type Question, type StorySceneDescription, sceneObjectAllowed, SETTING_OBJECTS } from '@somapath/shared';
import { FICTIONAL_NAMES, UGANDA_PLACES } from '../../content/characters.ts';

export interface StorySceneInput {
  kind: 'guided' | 'speaking';
  sourceText: string;
  placeNames?: readonly string[];
  avoidObjects?: readonly string[];
}

export interface StorySceneCheckContext {
  sourceText: string;
  placeNames?: readonly string[];
  characterNames?: readonly string[];
  answerValues?: readonly string[];
  countedObject?: { noun: string; allowedCount: number | null } | null;
}

// Generic: "a" or "an" and one to four lowercase words ("a head cook", "a woman carpenter"). Names, titles and
// barred words are refused by the checks below; capitals here would mean a name.
const GENERIC_PERSON = /^an?\s+[a-z]+(?:[\s-][a-z]+){0,3}$/;

const NUMBER_WORD = /\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|hundreds|thousand|thousands|million|millions|dozen|dozens|first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|tenth|once|twice|thrice|single|double|triple|pair|pairs|both|couple|half|halves|quarter|quarters)\b/i;

const PRICE_OR_MONEY = /\b(?:shs|ugx|shilling|shillings|money|cash|coin|coins|note|notes|price|prices|cost|costs|worth|fare|fares|fee|fees|paid|pay|pays|payment|profit|loss|discount|commission|interest|tax|salary|wage|wages|budget|budgets|cheque|loan|loans|debt|debts|balance)\b/i;

const QUANTITY_OR_UNIT = /\b(?:quantity|quantities|amount|amounts|number|numbers|count|counts|total|totals|sum|difference|product|quotient|remainder|ratio|fraction|decimal|percent|percentage|base|bases|digit|digits|kilogram|kilograms|kg|gram|grams|tonne|tonnes|litre|litres|ml|metre|metres|cm|mm|km|kilometre|kilometres|centimetre|centimetres|millimetre|millimetres|hour|hours|minute|minutes|second|seconds|degree|degrees|celsius|acre|acres|hectare|hectares|many|much|few|several|some|more|less|fewer|most|least|every|each)\b/i;

const HONORIFIC_OR_BARRED = /\b(?:mr|mrs|ms|miss|dr|prof|mama|mzee|taata|maama|ssenga|kojja|jaja|jjajja|reverend|pastor|imam|sheikh|chief|matron|headmistress|headmaster|chairman|chairwoman|policeman|policewoman|businessman|businesswoman|salesman|saleswoman|waitress|landlady|landlord|fisherman)\b/i;

const SCENE_RULES = [
  'Read the Ugandan teaching story or speaking-card situation and return a short scene description for a black-and-white line drawing. Return only the requested JSON.',
  '`setting`: a short setting phrase of two to six words (such as "a market stall", "a school library", "a village clinic"), with no numbers, prices, quantities or personal names.',
  '`place`: the exact town or district name from the text when one appears in the text (such as "Lira" or "Fort Portal"), or null when the text names no town.',
  '`people`: zero to two generic descriptions of people in the scene, each starting with "a" or "an" and using only generic words such as "a young woman", "an older man", "a shopkeeper", "a learner", "a teacher", "a farmer", "a nurse" or "a vendor". Never use a personal name, title or likeness.',
  'Keep the gender of a person when the text shows it (she or he, her or his): write "a woman carpenter" or "a young man", never a name.',
  '`objects`: two or three concrete, singular nouns for everyday physical things a child would recognise in a drawing: furniture, containers, tools, plants, animals or food (such as "table", "basket", "chair", "book", "pot", "bicycle"). Never list a place or part of a place ("stage", "field", "market", "kitchen", "room", "record", "system"). Use things named in the text first; if fewer than two are drawable, add from `settingObjects`. Never list anything in `avoidObjects`.',
  'Every noun in `objects` and `place` must appear in the given text. Never write any digit or number word anywhere in `setting`, `place`, `people` or `objects`. Never mention the answer, a price, money, a measurement unit or a quantity.',
];

export function buildStorySceneMessages(input: StorySceneInput) {
  return [
    { role: 'system', content: SCENE_RULES.join('\n') },
    { role: 'user', content: JSON.stringify({
      kind: input.kind,
      text: input.sourceText,
      ...(input.placeNames?.length ? { knownPlaces: input.placeNames } : {}),
      ...(input.avoidObjects?.length ? { avoidObjects: input.avoidObjects } : {}),
      settingObjects: SETTING_OBJECTS,
    }) },
  ];
}

/** Deterministic checks on Muse Spark's scene description. Returns the first broken rule, or null when valid. */
export function checkStorySceneDescription(raw: unknown, context: StorySceneCheckContext): string | null {
  const parsed = StorySceneDescriptionSchema.safeParse(raw);
  if (!parsed.success) return 'scene description did not match the schema';
  const description = parsed.data;
  const allText = [description.setting, description.place ?? '', ...description.people, ...description.objects].join(' ');

  if (/\d/.test(allText)) return 'contains a number';
  if (NUMBER_WORD.test(allText)) return 'contains a number word';
  if (PRICE_OR_MONEY.test(allText)) return 'mentions a price or money';
  if (QUANTITY_OR_UNIT.test(allText)) return 'mentions a quantity or measurement';
  if (HONORIFIC_OR_BARRED.test(allText)) return 'names a person or uses a barred title';

  const names = context.characterNames ?? FICTIONAL_NAMES;
  if (names.some((name) => storyTermInText(name, allText))) return 'names a character from the story';

  const places = context.placeNames ?? UGANDA_PLACES;
  const placesInStory = places.filter((place) => storyTermInText(place, context.sourceText));
  if (description.place !== null) {
    if (!storyTermInText(description.place, context.sourceText)) return 'the place is not in the story';
  } else if (placesInStory.length > 0) {
    return 'the story names a town that is missing from place';
  }

  for (const person of description.people) {
    if (!GENERIC_PERSON.test(person.trim())) return 'person description is not generic';
  }

  const lowerObjects = description.objects.map((noun) => noun.trim().toLowerCase());
  if (new Set(lowerObjects).size !== lowerObjects.length) return 'listed the same object twice';
  for (const noun of description.objects) {
    if (/\b(?:and|or|with|of)\b/i.test(noun) || noun.trim().split(/\s+/).length > 2) return 'object must be a simple noun';
    if (!sceneObjectAllowed(noun, context.sourceText)) return `object "${noun}" is not in the story`;
  }

  if (context.countedObject && context.countedObject.allowedCount === null) {
    if (description.objects.some((noun) => storyTermInText(noun, context.countedObject!.noun))) {
      return 'lists a counted object whose quantity cannot be verified';
    }
  }

  for (const rawAnswer of context.answerValues ?? []) {
    const cleaned = rawAnswer.trim();
    if (cleaned.length >= 2 && storyTermInText(cleaned, allText)) return 'mentions the answer';
  }

  return null;
}

const FRUIT_NOUNS = new Set([
  'mango', 'orange', 'banana', 'pineapple', 'tomato', 'avocado', 'lemon', 'pawpaw', 'watermelon', 'apple', 'passion fruit', 'fruit',
]);
const ANIMAL_NOUNS = new Set([
  'chicken', 'goat', 'cow', 'fish', 'sheep', 'duck', 'rabbit', 'pig', 'calf', 'hen', 'bird', 'cattle', 'animal',
]);

const COUNTABLE_MATH_NOUNS = new Set([
  ...FRUIT_NOUNS,
  ...ANIMAL_NOUNS,
  'bag', 'sack', 'crate', 'tray', 'basket', 'box', 'carton', 'packet', 'bundle', 'bucket', 'tin', 'can', 'bottle',
  'jerrycan', 'pot', 'cup', 'plate', 'dish', 'glass', 'jar', 'drum', 'barrel', 'egg', 'loaf', 'chapati', 'mandazi',
  'sweet', 'biscuit', 'toffee', 'lollipop', 'cake', 'bun', 'samosa', 'cob', 'book', 'pen', 'pencil', 'ruler', 'eraser',
  'paper', 'poster', 'ticket', 'letter', 'chair', 'bench', 'table', 'desk', 'stool', 'bed', 'mattress', 'brick', 'tile',
  'pole', 'plank', 'pipe', 'tap', 'seedling', 'tree', 'flower', 'bar', 'towel', 'sock', 'wristband', 'jersey', 'shirt',
  'uniform', 'shoe', 'hat', 'bicycle', 'motorcycle', 'car', 'bus', 'lorry', 'boat', 'wheelbarrow', 'radio', 'phone',
  'lamp', 'bulb', 'battery', 'abacus', 'bead', 'stick', 'stone', 'coin',
]);

const PLURAL_TO_SINGULAR: Readonly<Record<string, string>> = {
  mangoes: 'mango', tomatoes: 'tomato', potatoes: 'potato', loaves: 'loaf', calves: 'calf',
  boxes: 'box', benches: 'bench', dishes: 'dish', glasses: 'glass', buses: 'bus', lorries: 'lorry',
  batteries: 'battery', abacuses: 'abacus', fish: 'fish', sheep: 'sheep', cattle: 'cattle',
};

export function singularCountedNoun(word: string): string {
  const lower = word.trim().toLowerCase();
  if (PLURAL_TO_SINGULAR[lower]) return PLURAL_TO_SINGULAR[lower]!;
  if (COUNTABLE_MATH_NOUNS.has(lower)) return lower;
  if (lower.endsWith('ies') && COUNTABLE_MATH_NOUNS.has(`${lower.slice(0, -3)}y`)) return `${lower.slice(0, -3)}y`;
  if (lower.endsWith('es') && COUNTABLE_MATH_NOUNS.has(lower.slice(0, -2))) return lower.slice(0, -2);
  if (lower.endsWith('s') && COUNTABLE_MATH_NOUNS.has(lower.slice(0, -1))) return lower.slice(0, -1);
  return lower;
}

/** SAM's group fallback when a specific food or animal noun is not recognised by name in line art. */
export function storyNounGroup(noun: string): 'fruit' | 'animal' | null {
  const singular = singularCountedNoun(noun);
  if (FRUIT_NOUNS.has(singular)) return 'fruit';
  if (ANIMAL_NOUNS.has(singular)) return 'animal';
  return null;
}

const QUANTIFIED_NOUN = /\b(\d[\d,]*)(?:\s*\(base\s+(\d+)\))?\s+(?:full\s+|identical\s+|equal\s+|small\s+|large\s+|fresh\s+|new\s+|exercise\s+|story\s+|coffee\s+|tree\s+|maize\s+|bean\s+|irish\s+|sweet\s+|drinking\s+|cooking\s+|school\s+)*([a-z]+)\b/gi;

/**
 * Extracts the counted physical object and its single verified count (1..40) from a guided maths question.
 * Returns `allowedCount: null` when the question has multiple numbers or a count outside 1..40, so SAM only accepts 0.
 */
export function extractCountedObject(question: Question): { noun: string; allowedCount: number | null } | null {
  if (question.kind === 'open') {
    if (question.visual?.kind === 'data-chart') {
      const singular = singularCountedNoun(question.visual.unit);
      return COUNTABLE_MATH_NOUNS.has(singular) ? { noun: singular, allowedCount: null } : null;
    }
    return null;
  }
  if (question.kind === 'base-abacus') {
    const beads = question.columns.reduce((sum, col) => sum + col, 0);
    return { noun: 'bead', allowedCount: beads >= 1 && beads <= 40 ? beads : null };
  }

  const matches: { noun: string; count: number | null }[] = [];
  for (const match of question.prompt.matchAll(QUANTIFIED_NOUN)) {
    const rawDigits = (match[1] ?? '').replaceAll(',', '');
    const rawBase = match[2];
    const rawWord = match[3] ?? '';
    const noun = singularCountedNoun(rawWord);
    if (!COUNTABLE_MATH_NOUNS.has(noun)) continue;
    const count = rawBase ? readBaseNumber(rawDigits, Number(rawBase)) : Number(rawDigits);
    matches.push({ noun, count: count !== null && Number.isInteger(count) ? count : null });
  }

  if (question.kind === 'math-task' && 'unit' in question.task && typeof question.task.unit === 'string') {
    const unitNoun = singularCountedNoun(question.task.unit);
    if (COUNTABLE_MATH_NOUNS.has(unitNoun) && !matches.some((m) => m.noun === unitNoun)) {
      matches.push({ noun: unitNoun, count: null });
    }
  }

  if (!matches.length) return null;
  const primaryNoun = matches[0]!.noun;
  const multiOperandKind = question.kind === 'base-arithmetic' || question.kind === 'integer-expression';
  const distinctCounts = new Set(matches.filter((m) => m.noun === primaryNoun).map((m) => m.count));
  const singleCount = !multiOperandKind && matches.length === 1 && distinctCounts.size === 1 ? matches[0]!.count : null;
  const allowedCount = singleCount !== null && singleCount >= 1 && singleCount <= 40 ? singleCount : null;
  return { noun: primaryNoun, allowedCount };
}

/**
 * Every countable noun the question gives a number for ("44 pens and 40 pencils": pen, pencil). A picture may
 * not show any of them in a different number, so none may be listed as a scene object, and SAM checks for them.
 */
export function quantifiedNouns(question: Question): string[] {
  if (question.kind === 'open' || question.kind === 'base-abacus') return [];
  const nouns = [...question.prompt.matchAll(QUANTIFIED_NOUN)].map((match) => singularCountedNoun(match[3] ?? ''));
  return [...new Set(nouns.filter((noun) => COUNTABLE_MATH_NOUNS.has(noun)))];
}

export function answerValuesForQuestion(question: Question | undefined): string[] {
  if (!question || question.kind === 'open') return [];
  return [question.expectedAnswer, displayQuestionAnswer(question)].filter(Boolean);
}

export function buildStoryImagePrompt(
  description: StorySceneDescription,
  countedObject: { noun: string; allowedCount: number | null } | null,
): string {
  const where = description.place ? `${description.setting} in ${description.place}, Uganda` : `${description.setting} in Uganda`;
  const who = description.people.length ? `with ${description.people.join(' and ')}` : 'with no people';
  const drawsCounted = countedObject && description.objects.some((noun) => storyTermInText(noun, countedObject.noun));
  const objects = description.objects.map((noun) =>
    drawsCounted && countedObject?.allowedCount && storyTermInText(noun, countedObject.noun)
      ? `exactly ${countedObject.allowedCount} ${noun}`
      : noun,
  ).join(', ');
  const avoid = countedObject && !drawsCounted ? ` Do not draw any ${countedObject.noun}.` : '';
  return `Simple, friendly black and white line art illustration for a Ugandan secondary-school workbook: ${where}, ${who}, showing ${objects}.${avoid} Clean black outlines, white background, no shading, no text, no numbers, no labels, no signs, no money.`;
}
