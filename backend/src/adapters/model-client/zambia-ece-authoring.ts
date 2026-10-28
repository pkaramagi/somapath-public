import { z } from 'zod';
import {
  ZAMBIA_ECE_COUNTABLE_ICON_KEYS,
  ZAMBIA_ECE_OBJECT_ICONS,
  ZAMBIA_ECE_PROMPT_VERSION,
  ZAMBIA_ECE_WORDING_PROMPT_VERSION,
  ZambiaEcePackSchema,
  checkZambiaEcePack,
  type ZambiaEceObjectIconKey,
  type ZambiaEcePack,
} from '@somapath/shared';
import type { ZambiaEceGenerationInput } from './model-client.ts';

export const ZAMBIA_ECE_APPROVED_PLACES = ['Chipata', 'Mongu', 'Kasama', 'Livingstone', 'Solwezi'] as const;

/** Fictional names approved by the user on 2026-10-27. */
export const ZAMBIA_ECE_FICTIONAL_NAMES = [
  'Bwalya', 'Bupe', 'Chanda', 'Chileshe', 'Chipo', 'Chisomo', 'Kondwani', 'Likando', 'Luyando', 'Mapalo',
  'Misozi', 'Monde', 'Mulenga', 'Musonda', 'Mutinta', 'Mwansa', 'Mweemba', 'Namukolo', 'Tandi', 'Thandiwe',
] as const;

const iconKeys = ZAMBIA_ECE_COUNTABLE_ICON_KEYS as [ZambiaEceObjectIconKey, ...ZambiaEceObjectIconKey[]];
const IconKeySchema = z.enum(iconKeys);
const PlaceSchema = z.enum(ZAMBIA_ECE_APPROVED_PLACES);
const NameSchema = z.enum(ZAMBIA_ECE_FICTIONAL_NAMES);

const CountGroupSchema = z.strictObject({
  shownCount: z.int(),
  choices: z.array(z.int()).length(3),
});

const MatchPairSchema = z.strictObject({
  numeral: z.int(),
  shownCount: z.int(),
});

export function buildZambiaEceMuseResponseSchema(input: ZambiaEceGenerationInput) {
  const countTask = input.preparedPack.learnerSheet.tasks.find((task) => task.kind === 'count-and-circle');
  const promptIds = input.preparedPack.teacherCard.spokenPrompts.map((prompt) => prompt.slotId);
  if (!countTask || !promptIds[0]) throw new Error('The prepared ECE pack does not expose the expected authoring slots.');
  const promptIdSchema = z.enum(promptIds as [string, ...string[]]);
  return z.strictObject({
    scene: z.strictObject({
      place: PlaceSchema,
      characters: z.array(NameSchema).min(1).max(2),
      objectIconKey: IconKeySchema,
      countGroups: z.array(CountGroupSchema).length(countTask.groups.length),
      matchPairs: z.array(MatchPairSchema).max(5).optional(),
    }),
    story: z.string().min(40).max(1_200),
    prompts: z.array(z.strictObject({ slotId: promptIdSchema, text: z.string().min(4).max(240) })).length(promptIds.length),
  });
}

/** What each spoken prompt must do. Muse writes the wording; code checks the job is still done. */
const PROMPT_SLOT_JOBS: Record<string, { job: string; check: (text: string, oral: { min: number; max: number }) => boolean }> = {
  'prompt-count-aloud': {
    job: 'Invite the class to count aloud together across the whole oral range.',
    check: (text, oral) => containsTerm(text, 'count') && mentionsNumber(text, oral.min) && mentionsNumber(text, oral.max),
  },
  'prompt-touch': {
    job: 'Ask learners to touch each pictured object once and ask how many they can see.',
    check: (text) => containsTerm(text, 'touch') && containsTerm(text, 'how many'),
  },
  'prompt-circle': {
    job: 'Ask learners to circle the numeral that matches the group. Do not ask them to circle a group or compare sizes.',
    check: (text) => containsTerm(text, 'circle') && (containsTerm(text, 'numeral') || containsTerm(text, 'number')) && !/\b(?:big|bigger|biggest|small|smaller|smallest|more|most|fewer|less)\b/i.test(text),
  },
  'prompt-trace': {
    job: 'Ask learners to trace each numeral on the sheet from its start dot. Do not name only one numeral.',
    check: (text) => containsTerm(text, 'trace') && /\beach (?:numeral|number)\b/i.test(text),
  },
};

export const ZAMBIA_ECE_MUSE_SYSTEM_PROMPT = [
  'You write one read-aloud scene for a Zambia early-childhood teacher activity pack.',
  'Write in British English for children aged 3–4. Use short sentences, familiar words and one idea at a time.',
  'Return only the requested JSON. Use only supplied places, fictional names, object icon keys, prompt slot IDs and integer quantities.',
  'The story must use the selected place, every selected name and the selected object, and show the characters counting. The spoken prompts must fit the same scene.',
  'Each spoken prompt has a job, given in promptJobs. Keep that job; you may only make the wording warmer and fit the scene.',
  'Make no claims about real people or businesses. Do not ask for personal information.',
  'Do not include URLs, HTML, unsafe handling, method hints, answers, marks or scores.',
  'Never write a competence, standard, curriculum code, checklist indicator or pack ID.',
  'The read-aloud story must contain no digits and no number words. Spoken prompts may use only the supplied oral-range endpoint tokens.',
].join('\n');

export function buildZambiaEceMuseMessages(input: ZambiaEceGenerationInput) {
  const countTask = input.preparedPack.learnerSheet.tasks.find((task) => task.kind === 'count-and-circle');
  if (!countTask) throw new Error('The prepared ECE pack has no count-and-circle task.');
  return [
    { role: 'system', content: ZAMBIA_ECE_MUSE_SYSTEM_PROMPT },
    { role: 'user', content: JSON.stringify({
      audience: { age: input.catalogue.ageBand, delivery: 'read aloud by a teacher' },
      competence: input.catalogue.exactCompetence,
      limits: input.catalogue.limits,
      allowed: {
        places: ZAMBIA_ECE_APPROVED_PLACES,
        fictionalNames: ZAMBIA_ECE_FICTIONAL_NAMES,
        objectIconKeys: iconKeys,
      },
      taskPlan: {
        taskKinds: input.preparedPack.learnerSheet.tasks.map((task) => task.kind),
        countGroupCount: countTask.groups.length,
        traceNumerals: input.preparedPack.learnerSheet.tasks.flatMap((task) => task.kind === 'trace-number' ? task.numerals : []),
        promptSlotIds: input.preparedPack.teacherCard.spokenPrompts.map((prompt) => prompt.slotId),
        promptJobs: Object.fromEntries(input.preparedPack.teacherCard.spokenPrompts.map((prompt) => [prompt.slotId, PROMPT_SLOT_JOBS[prompt.slotId]?.job ?? 'Keep the prepared purpose of this prompt.'])),
        choicesPerGroup: 3,
      },
      tokenRules: {
        storyNumberTokens: [],
        spokenPromptNumberTokens: [input.catalogue.limits.oral.min, input.catalogue.limits.oral.max],
        note: 'The oral-range endpoints may be digits or number words in spoken prompts. "Once" and "each" are not number tokens.',
        exactCountChoicesRequired: true,
        correctChoiceRule: 'shownCount appears exactly once among distinct choices',
      },
    }) },
  ];
}

type MuseResponse = z.infer<ReturnType<typeof buildZambiaEceMuseResponseSchema>>;
type SceneResponse = MuseResponse['scene'];

const NUMBER_WORDS = new Map([
  ['zero', 0], ['one', 1], ['two', 2], ['three', 3], ['four', 4], ['five', 5], ['six', 6], ['seven', 7],
  ['eight', 8], ['nine', 9], ['ten', 10], ['eleven', 11], ['twelve', 12], ['thirteen', 13], ['fourteen', 14],
  ['fifteen', 15], ['sixteen', 16], ['seventeen', 17], ['eighteen', 18], ['nineteen', 19], ['twenty', 20],
]);
const AMERICAN_SPELLING = /\b(color|favorite|center|organize|organized|recognize|recognized|meter|liter)\b/i;
const URL_OR_HTML = /https?:\/\/|www\.|<\/?[a-z][^>]*>/i;
const PERSONAL_DATA = /\b(?:tell|give|write|share|say)\b[^.!?]{0,45}\b(?:your|child(?:'s)?)\s+(?:name|(?:home )?address|phone|telephone|birthday|date of birth|school|family detail)/i;
const UNSAFE = /\b(?:swallow|put .{0,20}in (?:your|the) mouth|sharp (?:knife|blade|object)|cross the road|play (?:in|near) (?:the )?(?:road|river|pond|water)|light (?:a )?fire|touch (?:the )?(?:fire|flame|hot stove))\b/i;
const COUNT_WORD = String.raw`(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)`;
const METHOD_HINT = new RegExp(String.raw`\b(?:the (?:right|correct) answer is|the answer is|circle (?:number|numeral)?\s*${COUNT_WORD}|choose ${COUNT_WORD}|there are ${COUNT_WORD})\b`, 'i');

function numberWord(value: number): string {
  return [...NUMBER_WORDS].find(([, number]) => number === value)?.[0] ?? String(value);
}

function capitalise(text: string): string {
  return text.charAt(0).toLocaleUpperCase('en') + text.slice(1);
}

function containsTerm(text: string, term: string): boolean {
  return text.toLocaleLowerCase('en').includes(term.toLocaleLowerCase('en'));
}

function mentionsNumber(text: string, value: number): boolean {
  const words = text.toLocaleLowerCase('en').match(/\b[a-z]+\b|\b\d+\b/g) ?? [];
  return words.some((word) => word === String(value) || NUMBER_WORDS.get(word) === value);
}

function textRule(text: string, allowedNumbers: ReadonlySet<number>, numberFailure: string): string | null {
  if (URL_OR_HTML.test(text)) return 'it contained a URL or HTML';
  if (PERSONAL_DATA.test(text)) return 'it asked for personal information';
  if (UNSAFE.test(text)) return 'it included an unsafe instruction';
  if (AMERICAN_SPELLING.test(text)) return 'it used American spelling';
  if (METHOD_HINT.test(text)) return 'it gave away an answer';
  const digits = text.match(/\b\d+\b/g)?.map(Number) ?? [];
  if (digits.some((value) => !allowedNumbers.has(value))) return numberFailure;
  const words = text.toLocaleLowerCase('en').match(/\b[a-z]+\b/g) ?? [];
  if (words.some((word) => NUMBER_WORDS.has(word) && !allowedNumbers.has(NUMBER_WORDS.get(word)!))) return numberFailure;
  return null;
}

function sceneRule(scene: SceneResponse, input: ZambiaEceGenerationInput): string | null {
  const limits = input.catalogue.limits;
  const countTask = input.preparedPack.learnerSheet.tasks.find((task) => task.kind === 'count-and-circle');
  const traceResponses = input.preparedPack.learnerSheet.tasks.reduce((total, task) => total + (task.kind === 'trace-number' ? task.numerals.length * task.repetitions : 0), 0);
  if (!countTask) return 'the prepared count task was unavailable';
  if (scene.matchPairs?.length) return 'match pairs were returned for a pack without a match task';
  if (new Set(scene.characters).size !== scene.characters.length) return 'the fictional names were duplicated';
  for (const group of scene.countGroups) {
    if (group.shownCount < limits.picture.min || group.shownCount > limits.picture.max) return 'a picture count was outside the catalogue limits';
    if (group.choices.some((choice) => choice < limits.written.min || choice > limits.written.max)) return 'a numeral choice was outside the catalogue limits';
    if (new Set(group.choices).size !== group.choices.length) return 'the numeral choices were not distinct';
    if (group.choices.filter((choice) => choice === group.shownCount).length !== 1) return 'the correct numeral did not appear exactly once';
  }
  const taskBands = input.preparedPack.learnerSheet.tasks.length;
  if (taskBands > limits.maxTaskBands || scene.countGroups.length + traceResponses > limits.maxResponses) return 'the scene exceeded the catalogue task load';
  return null;
}

function preparedWording(scene: SceneResponse) {
  const icon = ZAMBIA_ECE_OBJECT_ICONS[scene.objectIconKey];
  const object = icon.label;
  const objects = icon.plural;
  const names = scene.characters.join(' and ');
  return {
    story: `${names} are counting ${objects} in ${scene.place}. They touch each ${object} once. They look at the numeral choices. They work together so each group matches its numeral.`,
    prompts: new Map([
      ['prompt-count-aloud', `${scene.characters[0]} counts the ${objects} aloud with us.`],
      ['prompt-touch', `Touch each ${object} once. How many ${objects} can you see?`],
      ['prompt-circle', `Circle the numeral that matches the ${object} group.`],
      ['prompt-trace', 'Trace each numeral slowly from the start dot.'],
    ]),
  };
}

function teacherPreparation(iconKey: ZambiaEceObjectIconKey): string[] {
  const { article, label } = ZAMBIA_ECE_OBJECT_ICONS[iconKey];
  return [
    'Put the numeral cards in order.',
    `Explain that each counter stands in for ${article} ${label}, then make groups within the checked picture range.`,
    'Check that every learner sheet is clear in black and white.',
  ];
}

function teacherSteps(iconKey: ZambiaEceObjectIconKey, maxPicture: number): string[] {
  const { article, label } = ZAMBIA_ECE_OBJECT_ICONS[iconKey];
  return [
    `I do: remind learners that each counter stands in for ${article} ${label}. Show one group, touch each counter once while counting, and place the matching numeral card beside it.`,
    'We do: count a new group together and invite learners to choose its card.',
    `You do with objects: give a learner a group of up to ${numberWord(maxPicture)} safe objects and ask for the matching card.`,
    'You do on paper: read each picture-sheet action aloud. Do not point to the correct choice.',
    "Observe the learner's counting and tracing. Record one level per indicator on the separate checklist.",
  ];
}

function asMetaPack(prepared: ZambiaEcePack, promptVersion: string = ZAMBIA_ECE_PROMPT_VERSION): Omit<ZambiaEcePack, 'demoLabel'> {
  const { demoLabel: _demoLabel, ...withoutDemo } = prepared;
  return { ...withoutDemo, provider: 'meta', promptVersion };
}

type PreparedFallbackCause = 'response-rejected' | 'muse-unavailable';

/** The visible label for prepared content kept in AI mode. */
function fallbackLabel(part: 'scene' | 'wording', reason: string, cause: PreparedFallbackCause): string {
  return cause === 'muse-unavailable' ? `Prepared ${part} — Muse was not available: ${reason}` : `Prepared ${part} — Muse version rejected: ${reason}`;
}

function rejectedText(slotId: string, text: string, reason: string, cause: PreparedFallbackCause = 'response-rejected') {
  const statusLabel = fallbackLabel('wording', reason, cause);
  return {
    slotId,
    text,
    origin: 'rejected-with-reason' as const,
    rejectedMuseReason: reason,
    statusLabel,
  };
}

export function keepWholePreparedZambiaEcePack(
  input: ZambiaEceGenerationInput,
  reason: string,
  cause: PreparedFallbackCause = 'response-rejected',
): ZambiaEcePack {
  const prepared = input.preparedPack;
  const sceneStatusLabel = fallbackLabel('scene', reason, cause);
  const pack = ZambiaEcePackSchema.parse({
    ...asMetaPack(prepared),
    scene: {
      ...prepared.scene,
      origin: 'rejected-with-reason',
      rejectedMuseReason: reason,
      statusLabel: sceneStatusLabel,
    },
    teacherCard: {
      ...prepared.teacherCard,
      readAloud: rejectedText(prepared.teacherCard.readAloud.slotId, prepared.teacherCard.readAloud.text, reason, cause),
      spokenPrompts: prepared.teacherCard.spokenPrompts.map((prompt) => rejectedText(prompt.slotId, prompt.text, reason, cause)),
    },
  });
  const issues = checkZambiaEcePack(pack, input.catalogue);
  if (issues.length) throw new Error(`Prepared Zambia ECE fallback failed checks: ${issues.map((item) => item.code).join(',')}.`);
  return pack;
}

export interface ZambiaEceAcceptance {
  pack: ZambiaEcePack;
  rejectedScene: boolean;
  rejectedTextSlots: string[];
  wholeResponseRejected: boolean;
}

export function acceptZambiaEceMuseResponse(input: ZambiaEceGenerationInput, raw: unknown): ZambiaEceAcceptance {
  const parsed = buildZambiaEceMuseResponseSchema(input).safeParse(raw);
  if (!parsed.success) {
    return { pack: keepWholePreparedZambiaEcePack(input, 'the response did not match the required structure'), rejectedScene: true,
      rejectedTextSlots: ['story', ...input.preparedPack.teacherCard.spokenPrompts.map((prompt) => prompt.slotId)], wholeResponseRejected: true };
  }
  const response = parsed.data;
  const expectedPromptIds = input.preparedPack.teacherCard.spokenPrompts.map((prompt) => prompt.slotId);
  const returnedPromptIds = response.prompts.map((prompt) => prompt.slotId);
  if (new Set(returnedPromptIds).size !== returnedPromptIds.length || expectedPromptIds.some((slotId) => !returnedPromptIds.includes(slotId))) {
    return { pack: keepWholePreparedZambiaEcePack(input, 'the response did not include every prompt slot exactly once'), rejectedScene: true,
      rejectedTextSlots: ['story', ...expectedPromptIds], wholeResponseRejected: true };
  }
  const rejectedSceneReason = sceneRule(response.scene, input);
  const acceptedScene = rejectedSceneReason === null;
  const base = asMetaPack(input.preparedPack);
  const icon = ZAMBIA_ECE_OBJECT_ICONS[response.scene.objectIconKey];
  const objects = icon.plural;
  const scene = acceptedScene ? {
    origin: 'muse' as const,
    statusLabel: 'Written by Muse',
    setting: { place: response.scene.place, description: `A fictional counting activity set in ${response.scene.place}.` },
    characters: response.scene.characters.map((name) => ({ name, fictional: true as const })),
    objects: [response.scene.objectIconKey],
    groups: response.scene.countGroups.map((group, index) => ({ id: `muse-group-${index + 1}`, iconKey: response.scene.objectIconKey, shownCount: group.shownCount })),
    matchPairs: [],
  } : {
    ...input.preparedPack.scene,
    origin: 'rejected-with-reason' as const,
    rejectedMuseReason: rejectedSceneReason,
    statusLabel: `Prepared scene — Muse version rejected: ${rejectedSceneReason}`,
  };
  const effectiveResponse: SceneResponse = acceptedScene ? response.scene : {
    place: input.preparedPack.scene.setting.place,
    characters: input.preparedPack.scene.characters.map((character) => character.name as typeof ZAMBIA_ECE_FICTIONAL_NAMES[number]),
    objectIconKey: input.preparedPack.scene.groups[0]?.iconKey ?? 'orange-outline',
    countGroups: input.preparedPack.learnerSheet.tasks.flatMap((task) => task.kind === 'count-and-circle'
      ? task.groups.map((group) => ({ shownCount: group.shownCount, choices: group.choices })) : []),
  };
  const fallback = preparedWording(effectiveResponse);
  const promptNumberTokens = new Set([input.catalogue.limits.oral.min, input.catalogue.limits.oral.max]);
  const effectiveIcon = ZAMBIA_ECE_OBJECT_ICONS[effectiveResponse.objectIconKey];
  const effectiveObject = effectiveIcon.label;
  const effectiveObjects = effectiveIcon.plural;
  const storyBindingRule = !containsTerm(response.story, effectiveResponse.place)
    || effectiveResponse.characters.some((name) => !containsTerm(response.story, name))
    || !containsTerm(response.story, effectiveObject) ? 'it did not use the checked place, names and object'
    : !containsTerm(response.story, 'count') ? 'it did not show the characters counting' : null;
  const storyReason = textRule(response.story, new Set<number>(), 'it used a number in the read-aloud story') ?? storyBindingRule;
  const rejectedTextSlots: string[] = [];
  const readAloud = storyReason ? (rejectedTextSlots.push('story'), rejectedText('story', fallback.story, storyReason)) : {
    slotId: 'story', text: response.story, origin: 'muse' as const, statusLabel: 'Written by Muse',
  };
  const responsePrompts = new Map(response.prompts.map((prompt) => [prompt.slotId, prompt.text]));
  const spokenPrompts = input.preparedPack.teacherCard.spokenPrompts.map((preparedPrompt) => {
    const text = responsePrompts.get(preparedPrompt.slotId)!;
    const needsObject = preparedPrompt.slotId === 'prompt-touch';
    const job = PROMPT_SLOT_JOBS[preparedPrompt.slotId];
    const reason = textRule(text, promptNumberTokens, 'it used a number outside the oral-range endpoint tokens')
      ?? (job && !job.check(text, input.catalogue.limits.oral) ? 'it changed what this prompt asks learners to do' : null)
      ?? (needsObject && !containsTerm(text, effectiveObject) && !containsTerm(text, effectiveObjects)
      ? 'it did not use the checked object' : null);
    if (reason) {
      rejectedTextSlots.push(preparedPrompt.slotId);
      return rejectedText(preparedPrompt.slotId, fallback.prompts.get(preparedPrompt.slotId) ?? preparedPrompt.text, reason);
    }
    return { slotId: preparedPrompt.slotId, text, origin: 'muse' as const, statusLabel: 'Written by Muse' };
  });
  const countTask = input.preparedPack.learnerSheet.tasks.find((task) => task.kind === 'count-and-circle');
  const learnerTasks = acceptedScene && countTask ? input.preparedPack.learnerSheet.tasks.map((task) => task.kind === 'count-and-circle' ? {
    ...task,
    groups: response.scene.countGroups.map((group, index) => ({
      sceneGroupId: `muse-group-${index + 1}`,
      iconKey: response.scene.objectIconKey,
      shownCount: group.shownCount,
      choices: group.choices,
      correctNumeral: group.shownCount,
    })),
  } : task) : input.preparedPack.learnerSheet.tasks;
  const teacherCard = {
    ...input.preparedPack.teacherCard,
    ...(acceptedScene ? {
      title: `Counting ${objects} in ${response.scene.place}`,
      materials: [
        { text: `${capitalise(numberWord(input.catalogue.limits.picture.max))} clean, large counters to stand in for ${objects}`, quantity: input.catalogue.limits.picture.max },
        ...input.preparedPack.teacherCard.materials.slice(1),
      ],
      preparation: teacherPreparation(response.scene.objectIconKey),
      steps: teacherSteps(response.scene.objectIconKey, input.catalogue.limits.picture.max),
      safetyNotes: ['Use counters too large to swallow. Keep all loose counters under adult supervision.'],
    } : {}),
    readAloud,
    spokenPrompts,
  };
  const preparedColouring = input.preparedPack.parentTakeHome.colouring;
  const parentTakeHome = acceptedScene && preparedColouring
    ? { ...base.parentTakeHome, colouring: { ...preparedColouring, iconKey: response.scene.objectIconKey } }
    : base.parentTakeHome;
  const candidate = ZambiaEcePackSchema.parse({ ...base, scene, teacherCard, parentTakeHome, learnerSheet: { ...base.learnerSheet, tasks: learnerTasks } });
  const issues = checkZambiaEcePack(candidate, input.catalogue);
  if (issues.length) {
    return { pack: keepWholePreparedZambiaEcePack(input, 'the assembled pack failed its deterministic checks'), rejectedScene: true,
      rejectedTextSlots: ['story', ...input.preparedPack.teacherCard.spokenPrompts.map((prompt) => prompt.slotId)], wholeResponseRejected: true };
  }
  return { pack: candidate, rejectedScene: !acceptedScene, rejectedTextSlots, wholeResponseRejected: false };
}

/* ---------- Wording mode: every other pack. The scene and the sheet stay prepared; Muse rewrites the words. ---------- */

/** Words that say what a learner does. A rewritten prompt keeps every one its prepared prompt used. */
const ACTION_WORDS = ['circle', 'count', 'trace', 'match', 'touch', 'point', 'say', 'draw', 'wash', 'cover', 'drink', 'turn', 'hold', 'clap', 'raise', 'jump', 'sit', 'stand', 'find', 'put', 'roll', 'name'];

/** Phrases a prepared prompt quotes ("My name is ...") are language targets: they must survive word for word. */
function quotedPhrases(text: string): string[] {
  return [...text.matchAll(/["“]([^"”]{2,80})["”]/g)].map((match) => match[1]!.trim());
}

function normalisePhrase(text: string): string {
  return text.toLocaleLowerCase('en').replace(/[.!?,…]+$/u, '').replace(/\s+/g, ' ').trim();
}

/** Every number (digit or word up to twenty) in a text, so a rewrite may keep but never add one. */
function numbersIn(text: string): Set<number> {
  const words = text.toLocaleLowerCase('en').match(/\b[a-z]+\b|\b\d+\b/g) ?? [];
  return new Set(words.flatMap((word) => /^\d+$/.test(word) ? [Number(word)] : NUMBER_WORDS.has(word) ? [NUMBER_WORDS.get(word)!] : []));
}

function keepWords(text: string): string[] {
  return ACTION_WORDS.filter((word) => new RegExp(`\\b${word}`, 'i').test(text));
}

export function buildZambiaEceWordingSchema(input: ZambiaEceGenerationInput) {
  const promptIds = input.preparedPack.teacherCard.spokenPrompts.map((prompt) => prompt.slotId);
  if (!promptIds[0]) throw new Error('The prepared ECE pack has no spoken prompts.');
  return z.strictObject({
    story: z.string().min(40).max(1_200),
    prompts: z.array(z.strictObject({ slotId: z.enum(promptIds as [string, ...string[]]), text: z.string().min(4).max(240) })).length(promptIds.length),
  });
}

export const ZAMBIA_ECE_WORDING_SYSTEM_PROMPT = [
  'You rewrite the read-aloud story and the spoken prompts of a Zambia early-childhood teacher activity pack.',
  'Write in British English for young children. Use short sentences, familiar words, one idea at a time, and a warm, lively voice.',
  'Return only the requested JSON.',
  'Keep the place, every fictional name and the activity exactly as given. Do not add people, places, objects or numbers.',
  'Each spoken prompt has a job. Keep every phrase listed in keepPhrases word for word, and keep every word listed in keepWords.',
  'Make no claims about real people or businesses. Do not ask for personal information.',
  'Do not include URLs, HTML, unsafe handling, answers, marks or scores.',
].join('\n');

export function buildZambiaEceWordingMessages(input: ZambiaEceGenerationInput) {
  const pack = input.preparedPack;
  const names = pack.scene.characters.map((character) => character.name);
  return [
    { role: 'system', content: ZAMBIA_ECE_WORDING_SYSTEM_PROMPT },
    { role: 'user', content: JSON.stringify({
      audience: { age: input.catalogue.ageBand, delivery: 'read aloud by a teacher' },
      competence: input.catalogue.exactCompetence,
      activity: pack.teacherCard.title,
      place: pack.scene.setting.place,
      fictionalNames: names,
      story: { text: pack.teacherCard.readAloud.text, mustMention: [pack.scene.setting.place, ...names] },
      prompts: pack.teacherCard.spokenPrompts.map((prompt) => ({ slotId: prompt.slotId, text: prompt.text, keepPhrases: quotedPhrases(prompt.text), keepWords: keepWords(prompt.text) })),
    }) },
  ];
}

/** Checks Muse's wording for a pack whose scene and sheet stay prepared. Each text that fails keeps its prepared wording. */
export function acceptZambiaEceWording(input: ZambiaEceGenerationInput, raw: unknown): ZambiaEceAcceptance {
  const prepared = input.preparedPack;
  const promptIds = prepared.teacherCard.spokenPrompts.map((prompt) => prompt.slotId);
  const parsed = buildZambiaEceWordingSchema(input).safeParse(raw);
  const returnedIds = parsed.success ? parsed.data.prompts.map((prompt) => prompt.slotId) : [];
  if (!parsed.success || new Set(returnedIds).size !== returnedIds.length || promptIds.some((id) => !returnedIds.includes(id))) {
    return { pack: keepWholePreparedZambiaEcePack(input, 'the response did not match the required structure'), rejectedScene: true,
      rejectedTextSlots: ['story', ...promptIds], wholeResponseRejected: true };
  }
  const response = parsed.data;
  const place = prepared.scene.setting.place;
  const names = prepared.scene.characters.map((character) => character.name);
  const rejectedTextSlots: string[] = [];

  const storyReason = textRule(response.story, numbersIn(prepared.teacherCard.readAloud.text), 'it added a number the story did not have')
    ?? (!containsTerm(response.story, place) || names.some((name) => !containsTerm(response.story, name)) ? 'it did not use the checked place and names' : null);
  const readAloud = storyReason
    ? (rejectedTextSlots.push('story'), rejectedText('story', prepared.teacherCard.readAloud.text, storyReason))
    : { slotId: 'story', text: response.story, origin: 'muse' as const, statusLabel: 'Written by Muse' };

  const returned = new Map(response.prompts.map((prompt) => [prompt.slotId, prompt.text]));
  const spokenPrompts = prepared.teacherCard.spokenPrompts.map((preparedPrompt) => {
    const text = returned.get(preparedPrompt.slotId)!;
    const lostPhrase = quotedPhrases(preparedPrompt.text).find((phrase) => !normalisePhrase(text).includes(normalisePhrase(phrase)));
    const lostWord = keepWords(preparedPrompt.text).find((word) => !new RegExp(`\\b${word}`, 'i').test(text));
    const reason = textRule(text, numbersIn(preparedPrompt.text), 'it added a number the prompt did not have')
      ?? (lostPhrase ? `it changed the phrase learners practise ("${lostPhrase}")` : null)
      ?? (lostWord ? 'it changed what this prompt asks learners to do' : null);
    if (reason) {
      rejectedTextSlots.push(preparedPrompt.slotId);
      return rejectedText(preparedPrompt.slotId, preparedPrompt.text, reason);
    }
    return { slotId: preparedPrompt.slotId, text, origin: 'muse' as const, statusLabel: 'Written by Muse' };
  });

  const candidate = ZambiaEcePackSchema.parse({
    ...asMetaPack(prepared, ZAMBIA_ECE_WORDING_PROMPT_VERSION),
    scene: { ...prepared.scene, origin: 'prepared', statusLabel: 'Prepared scene and pictures; Muse wrote the story and prompts' },
    teacherCard: { ...prepared.teacherCard, readAloud, spokenPrompts },
  });
  const issues = checkZambiaEcePack(candidate, input.catalogue);
  if (issues.length) {
    return { pack: keepWholePreparedZambiaEcePack(input, 'the assembled pack failed its deterministic checks'), rejectedScene: true,
      rejectedTextSlots: ['story', ...promptIds], wholeResponseRejected: true };
  }
  return { pack: candidate, rejectedScene: false, rejectedTextSlots, wholeResponseRejected: false };
}
