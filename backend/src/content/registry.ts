import {
  calculateBaseAnswer, calculateIntegerAnswer, englishPractice, calculateMathTask, isTrivialQuestion, practiceDefinition, shortItemText,
  RUBRIC_MARKS, WorkbookDraftSchema,
  type Activity, type PracticeDefinition, type Question, type WorkbookDraft,
} from '@somapath/shared';
import type { Build, PracticeContext, QuestionBody, TopicBuilder } from './types.ts';
import { createRng, hashText } from './random.ts';
import { createCast, FICTIONAL_NAMES, UGANDA_PLACES } from './characters.ts';
import { numberBasesBuilder } from './topics/number-bases.ts';
import { integersBuilder } from './topics/integers.ts';
import { numbersBuilder } from './topics/numbers.ts';
import { fractionsBuilder } from './topics/fractions.ts';
import { geometryBuilder } from './topics/geometry.ts';
import { algebraBuilder } from './topics/algebra.ts';
import { everydayMathsBuilder } from './topics/everyday-maths.ts';
import { drawingBuilder } from './topics/drawing.ts';
import { s2AlgebraBuilder } from './topics/s2-algebra.ts';
import { s2NumberBuilder } from './topics/s2-number.ts';
import { s2MeasuresBuilder } from './topics/s2-measures.ts';
import { s2SetsBuilder } from './topics/s2-sets.ts';
import { s2xAlgebraBuilder } from './topics/s2x-algebra.ts';
import { s2xNumberBuilder } from './topics/s2x-number.ts';
import { s2xGeometryBuilder } from './topics/s2x-geometry.ts';
import { s2xSolidsSetsBuilder } from './topics/s2x-solids-sets.ts';
import { s3xAlgebraBuilder } from './topics/s3x-algebra.ts';
import { s34xMixedBuilder } from './topics/s34x-mixed.ts';
import { s3bBusinessBuilder } from './topics/s3b-business.ts';
import { s3cDataBuilder } from './topics/s3c-data.ts';
import { buildLearningGuide } from './learning-guides.ts';
import { buildIntegration } from './integration.ts';
import { buildEnglishDraft } from './english/builder.ts';

const LEVELS = { easy: 0, medium: 1, challenging: 2 } as const;
const MAX_ATTEMPTS = 25;
export const SECTION_INSTRUCTIONS = {
  guided: 'Read each story. It explains the idea and helps you choose a method. Show each step and write the units in your answer.',
  short: 'Answer all the questions in this section. Show your working.',
  extended: 'Read the situation carefully. Respond to all parts of this item. Show all necessary working and give reasons where you are asked to.',
  integration: 'Read the scenario, the support and the resources. Then carry out the task. Your teacher will assess your work using the criteria for this task.',
} as const;

/** Senior 2 outcomes whose builders live in their own files, by outcome code. */
const OUTCOME_BUILDERS: Readonly<Record<string, TopicBuilder>> = {
  'MAP-A': s2xAlgebraBuilder,
  'VEC-A': s2xAlgebraBuilder,
  'VEC-B': s2xAlgebraBuilder,
  'VEC-C': s2xAlgebraBuilder,
  'VEC-D': s2xAlgebraBuilder,
  'GRAPH-B': s2xAlgebraBuilder,
  'GRAPH-C': s2xAlgebraBuilder,
  'GRAPH-D': s2xAlgebraBuilder,
  'ALG2-A': s2xAlgebraBuilder,
  'ALG2-C': s2xAlgebraBuilder,
  'IND-A': s2xNumberBuilder,
  'IND-C': s2xNumberBuilder,
  'IND-E': s2xNumberBuilder,
  'IND-G': s2xNumberBuilder,
  'SURD-A': s2xNumberBuilder,
  'INEQ-A': s2xNumberBuilder,
  'INEQ-B': s2xNumberBuilder,
  'INEQ-D': s2xNumberBuilder,
  'INEQ-E': s2xNumberBuilder,
  'SIM-A': s2xGeometryBuilder,
  'SIM-C': s2xGeometryBuilder,
  'SIM-D': s2xGeometryBuilder,
  'CIRC-A': s2xGeometryBuilder,
  'ROT-A': s2xGeometryBuilder,
  'ROT-B': s2xGeometryBuilder,
  'ROT-C': s2xGeometryBuilder,
  'ROT-D': s2xGeometryBuilder,
  'LA-A': s2xGeometryBuilder,
  'LA-B': s2xGeometryBuilder,
  'LA-D': s2xGeometryBuilder,
  'NETS-A': s2xSolidsSetsBuilder,
  'NETS-B': s2xSolidsSetsBuilder,
  'NETS-C': s2xSolidsSetsBuilder,
  'SET-A': s2xSolidsSetsBuilder,
  'SET-B': s2xSolidsSetsBuilder,
  'SET-D': s2xSolidsSetsBuilder,
  'SLINE-D': s3xAlgebraBuilder,
  'SLINE-E': s3xAlgebraBuilder,
  'BUS3-B': s3xAlgebraBuilder,
  'BUS3-D': s3xAlgebraBuilder,
  'MAT-C': s3xAlgebraBuilder,
  'MAT-D': s3xAlgebraBuilder,
  'SIMEQ-A': s3xAlgebraBuilder,
  'SIMEQ-B': s3xAlgebraBuilder,
  'PROB-B': s34xMixedBuilder,
  'PROB-C': s34xMixedBuilder,
  'FUNC-A': s34xMixedBuilder,
  'FUNC-B': s34xMixedBuilder,
  'PLANE-A': s34xMixedBuilder,
  'BUS3-A': s3bBusinessBuilder,
  'BUS3-C': s3bBusinessBuilder,
  'BUS3-E': s3bBusinessBuilder,
  'BUS3-G': s3bBusinessBuilder,
  'RATIO-B': s3bBusinessBuilder,
  'DATA3-D': s3cDataBuilder,
  'DATA3-E': s3cDataBuilder,
  'TRIG2-C': s3cDataBuilder,
  'PROB-G': s3cDataBuilder,
  'LP-A': s3cDataBuilder,
  'LP-C': s3cDataBuilder,
};

function builderFor(definition: PracticeDefinition, objectiveId = ''): TopicBuilder {
  const code = /-S[2-4]-T\d-(.+)$/.exec(objectiveId)?.[1];
  if (code && OUTCOME_BUILDERS[code]) return OUTCOME_BUILDERS[code];
  if (definition.topicId === 'number-bases') return numberBasesBuilder;
  if (definition.kind === 'signed-integer' || definition.kind === 'integer-expression') return integersBuilder;
  switch (definition.topicId) {
    case 'integers': return numbersBuilder;
    case 'fractions': return fractionsBuilder;
    case 'coordinates': case 'reflection': case 'bearings': case 'angles': case 'lines': return geometryBuilder;
    case 'sequences': case 'algebra': return algebraBuilder;
    case 'business': case 'time': return everydayMathsBuilder;
    case 'constructions': case 'data': return drawingBuilder;
    case 'mappings': case 'graphs': case 'inequalities': case 'quadratics': case 'vectors': return s2AlgebraBuilder;
    case 'indices': case 'surds': return s2NumberBuilder;
    case 'similarity': case 'circles': case 'rotation': case 'length-area': case 'solids': return s2MeasuresBuilder;
    case 'sets': return s2SetsBuilder;
    default: throw new Error(`No builder for ${objectiveId}.`);
  }
}

/** The expected answer is always calculated from the question data, never written by hand. */
function complete(body: QuestionBody, id: string, prompt: string): Question {
  switch (body.kind) {
    case 'open': return { ...body, id, prompt };
    case 'math-task': {
      const result = calculateMathTask(body.task);
      if (!result.ok) throw new Error(result.error);
      return { ...body, id, prompt, expectedAnswer: result.answer };
    }
    case 'signed-integer': case 'integer-expression': {
      const question = { ...body, id, prompt, expectedAnswer: '0' };
      const result = calculateIntegerAnswer(question);
      if (!result.ok) throw new Error(result.error);
      return { ...question, expectedAnswer: result.answer };
    }
    default: {
      const question = { ...body, id, prompt, expectedAnswer: '0' };
      const result = calculateBaseAnswer(question);
      if (!result.ok) throw new Error(result.error);
      return { ...question, expectedAnswer: result.answer };
    }
  }
}

/** Tracks question data across the whole draft so no item repeats another. */
function createUniqueness() {
  const seen = new Set<string>();
  return {
    claim(body: QuestionBody): boolean {
      const key = JSON.stringify(body);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    },
  };
}

/**
 * Collects distinct items. Some outcomes have a small task space (eight compass directions),
 * so the section stops at the distinct items available rather than repeating one.
 */
function distinctQuestions(count: number, make: (index: number) => { question: Question; key: QuestionBody } | null, unique: ReturnType<typeof createUniqueness>): Question[] {
  const questions: Question[] = [];
  for (let index = 0; index < count; index++) {
    let found: Question | null = null;
    for (let attempt = 0; attempt < MAX_ATTEMPTS && !found; attempt++) {
      const item = make(index);
      if (item && !isTrivialQuestion(item.question) && unique.claim(item.key)) found = item.question;
    }
    if (!found) break;
    questions.push(found);
  }
  if (!questions.length) throw new Error('Could not prepare distinct practice items.');
  return questions;
}

/** A sentence that asks the learner to do something; these always stay, even when repeated. */
const ASK = /\?$|^(?:find|write|solve|work out|calculate|simplify|express|list|how|what|which|change|convert|copy|draw|use|state|expand|factorise|rotate|plot|is|are|give|decide|round|estimate|name|show)\b/i;
/**
 * Explanations are given once per draft. A sentence already said in the worked example or an
 * earlier story (word for word) is dropped from later stories, so definitions do not repeat.
 * Sentences with a number are always kept: they may carry data the question needs (π = 3.142).
 */
export function trimRepeatedSentences(stories: readonly string[]): string[] {
  const seen = new Set<string>();
  const keep = (sentence: string) => /\d/.test(sentence) || (ASK.test(sentence) && !sentence.endsWith('to help you.')) || !seen.has(sentence);
  return stories.map((story) => {
    const sentences = story.split(/(?<=[.?!])\s+(?=[A-Z(])/);
    const kept = sentences.filter((sentence) => keep(sentence.trim()));
    for (const sentence of sentences) seen.add(sentence.trim());
    return kept.join(' ');
  });
}

function guidedQuestions(builder: TopicBuilder, build: Build, count: number, unique: ReturnType<typeof createUniqueness>, example: string): Question[] {
  const questions = distinctQuestions(count, (index) => {
    const item = builder.guided(build, index);
    return { question: complete(item.body, `guided-q${index + 1}`, item.story), key: item.body };
  }, unique);
  const trimmed = trimRepeatedSentences([example, ...questions.map((question) => question.prompt)]).slice(1);
  return questions.map((question, index) => ({ ...question, prompt: trimmed[index] ?? question.prompt }));
}

function shortQuestions(builder: TopicBuilder, build: Build, count: number, unique: ReturnType<typeof createUniqueness>): Question[] {
  return distinctQuestions(count, (index) => {
    const guided = builder.guided(build, index).body;
    const body = builder.shortBody?.(guided) ?? guided;
    const draft = complete(body, `short-q${index + 1}`, 'pending');
    return { question: { ...draft, prompt: builder.shortPrompt?.(body, build) ?? shortItemText(draft) }, key: body };
  }, unique);
}

function extendedActivity(builder: TopicBuilder, build: Build, index: number): Activity {
  const id = `extended-${index + 1}`;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const item = index % 2 === 1 && builder.extendedAlt ? builder.extendedAlt(build) : builder.extended(build);
    const questions = item.parts.map((part, partIndex) => complete(part.body, `${id}-${String.fromCharCode(97 + partIndex)}`, part.prompt));
    const unique = createUniqueness();
    if (questions.some(isTrivialQuestion) || !item.parts.every((part) => part.body.kind === 'open' || unique.claim(part.body))) continue;
    return { id, section: 'extended', title: item.title, instructions: SECTION_INSTRUCTIONS.extended,
      situation: item.situation, ...(item.facts.length ? { facts: item.facts } : {}), questions };
  }
  throw new Error('Could not prepare a distinct extended item.');
}

function integrationActivity(build: Build): Activity {
  const item = buildIntegration(build);
  const titles = { C1: 'Correct interpretation of the problem', C2: 'Correct use of subject resources', C3: 'Coherent flow of ideas', C4: 'Excellence' } as const;
  const indicators = { C1: item.indicators.interpretation, C2: item.indicators.resources, C3: item.indicators.coherence, C4: item.indicators.excellence };
  return { id: 'integration', section: 'integration', title: item.title, instructions: SECTION_INSTRUCTIONS.integration, situation: item.scenario,
    integration: { support: item.support, resources: item.resources,
      rubric: (['C1', 'C2', 'C3', 'C4'] as const).map((code) => ({ code, title: titles[code], marks: RUBRIC_MARKS[code], indicators: indicators[code] })) },
    // Ugandan competency items address the learner directly: "As a mathematics learner, help ...".
    questions: [{ id: 'integration-task', kind: 'open', prompt: `As a mathematics learner, ${item.task.charAt(0).toLowerCase()}${item.task.slice(1)}`, assessmentGuide: item.guide }] };
}

/**
 * Ugandan papers write money as "Shs 12,000" in assessment text. Guided stories keep "12,000 shillings",
 * which is easier to read aloud. Only "<number> shillings" changes; "thousand shillings" stays.
 */
export function examMoney(text: string): string {
  return text.replace(/(?<![\d,.])(\d{1,3}(?:,\d{3})+|\d+) shillings\b/g, 'Shs $1');
}

function withExamMoney(activity: Activity): Activity {
  if (activity.section === 'guided') return activity;
  return { ...activity,
    ...(activity.situation ? { situation: examMoney(activity.situation) } : {}),
    ...(activity.integration ? { integration: { ...activity.integration, support: examMoney(activity.integration.support), resources: examMoney(activity.integration.resources) } } : {}),
    questions: activity.questions.map((question) => ({ ...question, prompt: examMoney(question.prompt) })) };
}

/** Content is selected here; providers receive a ready, checked plan and know no topics. */
export function buildPreparedDraft(context: PracticeContext): WorkbookDraft {
  if (englishPractice(context.objectiveId)) return buildEnglishDraft(context);
  const definition = practiceDefinition(context.objectiveId);
  if (!definition) throw new Error('No prepared practice for the selected outcome.');
  const builder = builderFor(definition, context.objectiveId);
  const rng = createRng(hashText(`${context.objectiveId}:${context.difficulty}`) ^ Math.imul(context.variation ?? 0, 2654435761));
  const build: Build = { objectiveId: context.objectiveId, definition, level: LEVELS[context.difficulty], rng, cast: createCast(rng), usedFrames: new Map() };
  const unique = createUniqueness();
  const { sections } = context;

  const exampleItem = builder.guided(build, 0);
  unique.claim(exampleItem.body);
  const example = complete(exampleItem.body, 'worked-example-q', exampleItem.story);
  const activities: Activity[] = [];
  if (sections.guided) activities.push({ id: 'guided', section: 'guided', title: `${definition.label}: guided practice`, instructions: SECTION_INSTRUCTIONS.guided, questions: guidedQuestions(builder, build, sections.guided, unique, exampleItem.story) });
  if (sections.short) activities.push({ id: 'short', section: 'short', title: 'Short-response items', instructions: SECTION_INSTRUCTIONS.short, questions: shortQuestions(builder, build, sections.short, unique) });
  for (let index = 0; index < sections.extended; index++) activities.push(extendedActivity(builder, build, index));
  if (sections.integration) activities.push(integrationActivity(build));
  return WorkbookDraftSchema.parse({ title: definition.label, guide: buildLearningGuide(context.objectiveId, definition, example, exampleItem.story), activities: activities.map(withExamMoney) });
}

/**
 * Names and places in each passage the model may reword. Every one must survive the rewording.
 * With a teacher's local context, towns are only settings, so Muse may move a story to the
 * teacher's area; names, numbers and units stay locked.
 */
export function wordingPhrases(draft: WorkbookDraft, options: { keepPlaces?: boolean } = {}): Readonly<Record<string, readonly string[]>> {
  const locked = options.keepPlaces === false ? FICTIONAL_NAMES : [...UGANDA_PLACES, ...FICTIONAL_NAMES];
  const phrases = (text: string) => locked.filter((phrase) => new RegExp(`\\b${phrase}\\b`).test(text));
  return Object.fromEntries(draft.activities.flatMap((activity) => [
    ...(activity.situation ? [[activity.id, phrases(activity.situation)] as const] : []),
    ...activity.questions.map((question) => [question.id, phrases(question.prompt)] as const),
  ]));
}
