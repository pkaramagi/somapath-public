import { calculateMathTask, isSupportedIntegerObjective, practiceDefinition, PRACTICE_TOPIC_KEYS, WorkbookDraftSchema,
  type MathTaskQuestion, type WorkbookDraft, type PracticeDefinition, type TopicId } from '@somapath/shared';
import type { PracticeContext } from './types.ts';
import { buildNumberBasesDraft } from './topics/number-bases.ts';
import { buildIntegersDraft } from './topics/integers.ts';
import { buildNumberTask } from './topics/numbers.ts';
import { buildGeometryTask } from './topics/geometry.ts';
import { buildAlgebraTask } from './topics/algebra.ts';
import { buildEverydayTask, buildOpenQuestion } from './topics/everyday-maths.ts';
import { buildLearningGuide } from './learning-guides.ts';
import { scenario, UGANDA_PLACES, FICTIONAL_NAMES } from './scenarios.ts';
import { BLENDED_BUSINESS_OBJECTIVE } from '@somapath/shared';
import { buildBusinessAssessment } from './business-assessment.ts';

const TASK_BUILDERS = {
  'number-bases': null, integers: buildNumberTask, fractions: buildNumberTask,
  coordinates: buildGeometryTask, constructions: null, sequences: buildAlgebraTask,
  bearings: buildGeometryTask, angles: buildGeometryTask, data: null,
  reflection: buildGeometryTask, lines: buildGeometryTask, algebra: buildAlgebraTask,
  business: buildEverydayTask, time: buildEverydayTask,
} satisfies Record<TopicId, typeof buildNumberTask | null>;

function preparedQuestion(context: PracticeContext, definition: PracticeDefinition, seed: number, index: number, id: string) {
  if (definition.kind === 'open') return buildOpenQuestion(definition, seed, index, id);
  const buildTask = TASK_BUILDERS[definition.topicId];
  if (!buildTask) throw new Error('No mathematics builder for this topic.');
  const { task, prompt } = buildTask(context, definition, seed, index);
  const calculation = calculateMathTask(task);
  if (!calculation.ok) throw new Error(calculation.error);
  const question: MathTaskQuestion = { id, kind: 'math-task', task, prompt, expectedAnswer: calculation.answer };
  return question;
}

function varyLegacyStories(draft: WorkbookDraft, seed: number): WorkbookDraft {
  const rewrite = (text: string, index: number) => {
    const location = scenario(seed, index);
    return text.replace(/Mama Mary|Mr Kato|Auntie Amina/g, location.person).replace(/Nakasero Market/g, `${location.place} market`);
  };
  return { ...draft,
    ...(draft.guide ? { guide: { ...draft.guide, title: rewrite(draft.guide.title, 0), context: rewrite(draft.guide.context, 0),
      example: { ...draft.guide.example, prompt: rewrite(draft.guide.example.prompt, 0) } } } : {}),
    activities: draft.activities.map((activity, index) => ({ ...activity, title: rewrite(activity.title, index + 1),
      questions: activity.questions.map((question) => {
        const place = scenario(seed, index + 1).place; const prompt = rewrite(question.prompt, index + 1);
        return { ...question, prompt: UGANDA_PLACES.some((knownPlace) => prompt.includes(knownPlace)) ? prompt : `In ${place}, ${prompt}` };
      }) })),
  };
}

export function wordingPhrases(draft: WorkbookDraft): Readonly<Record<string, readonly string[]>> {
  return Object.fromEntries(draft.activities.flatMap((activity) => activity.questions.map((question) => [question.id,
    [...UGANDA_PLACES, ...FICTIONAL_NAMES].filter((phrase) => question.prompt.includes(phrase)),
  ])));
}

/** Content is selected here; providers receive a ready, checked plan and know no topics. */
export function buildPreparedDraft(context: PracticeContext): WorkbookDraft {
  const definition = practiceDefinition(context.objectiveId);
  if (!definition) throw new Error('No prepared practice for the selected outcome.');
  const seed = (context.variation ?? 0) + (context.difficulty === 'easy' ? 3 : context.difficulty === 'medium' ? 13 : 23);
  if (definition.topicId === 'number-bases') return WorkbookDraftSchema.parse(varyLegacyStories(buildNumberBasesDraft(context), seed));
  if (isSupportedIntegerObjective(context.objectiveId)) return WorkbookDraftSchema.parse(varyLegacyStories(buildIntegersDraft(context), seed));
  const guideSeed = (PRACTICE_TOPIC_KEYS.indexOf(definition.topicId) + 1) * 3 + (context.variation ?? 0) % 20;
  const example = preparedQuestion(context, definition, guideSeed, 0, 'worked-example-q');
  return WorkbookDraftSchema.parse({ title: definition.label, guide: buildLearningGuide(definition, example, guideSeed),
    activities: Array.from({ length: context.activityCount }, (_, index) => context.objectiveId === BLENDED_BUSINESS_OBJECTIVE && (context.activityFormat === 'assessment' || (!context.activityFormat && index % 2 === 1))
      ? buildBusinessAssessment(seed + index * 3, index, `activity-${index + 1}`) : ({
      id: `activity-${index + 1}`, title: `${definition.label} in ${scenario(seed + index * 3, index).place}`,
      format: 'classroom',
      instructions: definition.kind === 'open' ? 'Read the story. Follow the drawing or data instructions. An adult will check your work using the guidance.' : 'Read the story. Keep the units. Show each step and explain your answer.',
      questions: [0, 1].map((offset) => preparedQuestion(context, definition, seed + index * 3, index * 2 + offset, `activity-${index + 1}-q${offset + 1}`)),
    })),
  });
}
