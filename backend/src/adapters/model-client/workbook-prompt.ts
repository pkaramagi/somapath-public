import { z } from 'zod';
import { describeQuestion, businessCaseStory, WORKBOOK_LIMITS } from '@somapath/shared';
import type { WorkbookGenerationInput } from './model-client.ts';
import { ModelClientError } from './model-client.ts';

/** The model explains the story. Maths, solutions, units and IDs stay in the checked plan. */
export function buildPracticeSchema(input: WorkbookGenerationInput) {
  return z.strictObject({ activities: z.array(z.strictObject({
    id: z.string().min(1).max(40),
    questions: z.array(z.strictObject({ id: z.string().min(1).max(40), prompt: z.string().trim().min(1).max(WORKBOOK_LIMITS.maxPromptLength) })).min(1).max(WORKBOOK_LIMITS.maxQuestionsPerActivity),
  })).length(input.preparedDraft.activities.length) });
}

export function buildWorkbookMessages(input: WorkbookGenerationInput) {
  return [
    { role: 'system', content: `Write clear Ugandan learning scenarios in simple English for a learner with limited English. Return only the requested JSON. Never invent curriculum objectives, sources or approval. Keep the exact mathematical meaning, all quantities, units, fictional names, places and task instructions provided. Do not solve the questions or include answers. Use sentence case. Use familiar words and short complete sentences, with one idea in each sentence. Give enough context: who is involved, where they are, what they are doing, what each quantity describes, and exactly what the learner must find. Explain unfamiliar task words in simple language. Keep the story easy to follow; do not compress it into notes or remove useful context for speed. Usually use four to six sentences where needed, up to ${WORKBOOK_LIMITS.maxPromptLength} characters per prompt. Do not add filler or repeat the same idea. Keep price amounts in shillings and quantity units explicit, such as bags, litres and kilograms. Do not introduce new amounts, facts, people, locations, operations or units. Keep each numeric spelling exactly: never replace digits with words or words with digits. Do not copy additional numbers from the printed task into the story. The printed maths or diagram appears below the story, so explain how it relates to the situation without copying extra numbers. The syllabus outcome is read-only context. Preserve activity and question IDs exactly. Drawings and data tasks still require adult assessment. No personal learner information.` },
    { role: 'user', content: JSON.stringify({ outcome: input.objectiveText, class: input.gradeOrAgeBand,
      topic: input.topic, country: input.countryCode, difficulty: input.difficulty,
      ...(input.curriculumContext ? { curriculumContext: input.curriculumContext } : {}),
      activities: input.preparedDraft.activities.map((activity) => ({ id: activity.id, title: activity.title, format: activity.format ?? 'classroom',
        ...(activity.caseStudy ? { sharedSituation: businessCaseStory(activity.caseStudy), assessmentRule: 'The situation is read-only. Keep the linked part order. Restate each task briefly without hints, formulae, operations or extra story details. The learner must choose the method.' } : {}),
        questions: activity.questions.map((question) => ({ id: question.id, story: question.prompt, printedTask: describeQuestion(question) })) })),
    }) },
  ];
}

export function applyPracticeWording(input: WorkbookGenerationInput, raw: unknown) {
  const parsed = buildPracticeSchema(input).safeParse(raw);
  if (!parsed.success) throw new ModelClientError('malformed', 'Scenario wording failed its contract.');
  return { ...input.preparedDraft, activities: input.preparedDraft.activities.map((activity, index) => {
    const wording = parsed.data.activities[index];
    if (!wording || wording.id !== activity.id) throw new ModelClientError('malformed', 'Scenario activity IDs did not match the checked plan.');
    if (wording.questions.length !== activity.questions.length) throw new ModelClientError('malformed', 'The number of question parts changed.');
    return { ...activity, questions: activity.questions.map((question, questionIndex) => {
      const story = wording.questions[questionIndex];
      if (!story || story.id !== question.id) throw new ModelClientError('malformed', 'Scenario question IDs did not match the checked plan.');
      if (activity.format === 'assessment' && /\b(first|then|add|subtract|multiply|divide|formula)\b|[=×÷]/i.test(story.prompt)) throw new ModelClientError('malformed', 'Assessment wording introduced a method hint.');
      const quantities = (text: string) => (text.match(/[+-]?\d[\d,]*(?:\.\d+)?/g) ?? []).map((value) => value.replace(/,/g, '')).sort().join('|');
      const units = (text: string) => [...new Set((text.toLowerCase().match(/\b(?:shillings?|litres?|kilograms?|bags?|books?|bottles?|minutes?|degrees?|points?)\b/g) ?? []).map((word) => word.replace(/s$/, '')))].sort().join('|');
      if (quantities(story.prompt) !== quantities(question.prompt) || units(story.prompt) !== units(question.prompt)) throw new ModelClientError('malformed', 'Scenario wording changed a quantity or its unit.');
      if (input.requiredPhrases?.[question.id]?.some((phrase) => !story.prompt.toLowerCase().includes(phrase.toLowerCase()))) throw new ModelClientError('malformed', 'Scenario wording changed a required name or place.');
      return { ...question, prompt: story.prompt };
    }) };
  }) };
}
