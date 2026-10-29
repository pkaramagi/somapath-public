import { randomInt, randomUUID } from 'node:crypto';
import {
  keptRuleCode, DIFFICULTIES, checkWorkbook, isPracticeObjective, plannedActivityCount, WorkbookDraftSchema, WorkbookSchema,
  type GenerateWorkbookRequest, type GenerateWorkbookResponse,
} from '@somapath/shared';
import type { CurriculumRepository } from '../adapters/curriculum/curriculum-repository.ts';
import { ModelClientError, type ModelClient, type WorkbookGenerationInput } from '../adapters/model-client/model-client.ts';
import { AppError } from '../errors.ts';
import { buildPreparedDraft, wordingPhrases } from '../content/registry.ts';
import { UGANDA_PLACES } from '../content/characters.ts';
import type { PracticeContext } from '../content/types.ts';
import { curriculumContextFor } from './curriculum-context.ts';
import { attachCommonMistakes } from './common-mistakes.ts';

export interface GenerationDependencies {
  curriculum: CurriculumRepository;
  modelClient: ModelClient;
  promptVersion: string;
  /** Receives rule names and passage IDs only, never prompts or generated text. */
  logger?: { warn(data: object, message: string): void };
}

async function requestDraft(modelClient: ModelClient, input: WorkbookGenerationInput) {
  try { return await modelClient.generateWorkbookDraft(input); }
  catch (error) {
    if (!(error instanceof ModelClientError)) throw error;
    if (error.kind === 'timeout') throw new AppError('MODEL_TIMEOUT', 'Drafting took too long. Your previous work is safe; try again.');
    if (error.kind === 'rate_limited') throw new AppError('RATE_LIMITED', 'Meta is busy. Wait a little before generating again. Your edits are safe.', error.retryAfterSeconds ?? 60);
    if (error.kind === 'auth') throw new AppError('MODEL_UNAVAILABLE', 'Meta could not authenticate. Check the API key and model access in the server settings. Your edits are safe.');
    if (error.kind === 'billing') throw new AppError('MODEL_UNAVAILABLE', 'Meta reported a billing issue. Check the credit and billing status in the Meta dashboard. Your edits are safe.');
    if (error.kind === 'bad_request') throw new AppError('MODEL_UNAVAILABLE', 'Meta did not accept the request. Check the server model settings. Your edits are safe.');
    if (error.kind === 'truncated') throw new AppError('MODEL_OUTPUT_INVALID', 'The draft reached its length limit. Choose fewer items and try again. Your previous work is safe.');
    if (error.kind === 'refused') throw new AppError('MODEL_OUTPUT_INVALID', 'The AI service declined to reword this draft. Your previous work is safe; try again.', undefined, error.message);
    if (error.kind === 'malformed') throw new AppError('MODEL_OUTPUT_INVALID', 'The AI wording did not pass the studio checks (for example, it changed a number or a name), so it was not used. Your previous work is safe; try again.', undefined, error.message);
    throw new AppError('MODEL_UNAVAILABLE', 'The drafting service could not respond. Your previous work is safe; try again.');
  }
}

export async function generateWorkbook(request: GenerateWorkbookRequest, deps: GenerationDependencies): Promise<GenerateWorkbookResponse> {
  const objective = await deps.curriculum.findObjective(request.objectiveId);
  if (!objective || objective.verification.status !== 'verified') throw new AppError('NOT_FOUND', 'Choose an available, verified learning outcome.');
  if (objective.subject === 'English' && request.sections.integration) throw new AppError('INVALID_INPUT', 'A Situation of Integration is not available for English yet. Turn it off and generate again.');
  if (!isPracticeObjective(objective.id)) throw new AppError('INVALID_INPUT', 'This outcome is not ready for practice yet. Choose an available outcome.');
  const hierarchy = await curriculumContextFor(objective, deps.curriculum);
  const index = DIFFICULTIES.indexOf(request.difficulty);
  const difficulty = request.adjust
    ? DIFFICULTIES[Math.max(0, Math.min(DIFFICULTIES.length - 1, index + (request.adjust === 'easier' ? -1 : 1)))] ?? request.difficulty
    : request.difficulty;
  const context: PracticeContext = {
    objectiveId: objective.id, objectiveText: objective.objectiveText, countryCode: objective.countryCode,
    curriculumId: objective.curriculumId, gradeOrAgeBand: objective.gradeOrAgeBand,
    subject: objective.subject, topic: objective.topic, audience: request.audience,
    sections: request.sections, difficulty, language: request.language,
    promptVersion: deps.promptVersion, variation: request.variation ?? randomInt(0, 101),
    ...(request.localContext ? { localContext: request.localContext } : {}),
    ...(hierarchy ? { curriculumContext: { term: hierarchy.topic.term, theme: hierarchy.theme?.title ?? null, competency: hierarchy.topic.competency?.text ?? null } } : {}),
  };
  const fullDraft = buildPreparedDraft(context);
  const activities = request.focus ? fullDraft.activities.filter((activity) => activity.id === request.focus) : fullDraft.activities;
  if (!activities.length) throw new AppError('INVALID_INPUT', 'That part of the workbook is not in the chosen plan. Generate the whole workbook again.');
  const preparedDraft = { ...fullDraft, activities };
  const metadata = { id: randomUUID(), objectiveId: objective.id, countryCode: objective.countryCode,
    audience: request.audience, difficulty, language: request.language,
    provider: deps.modelClient.provider, promptVersion: deps.promptVersion, generatedAt: new Date().toISOString() };
  const prepared = WorkbookSchema.parse({ ...preparedDraft, ...metadata });
  const preparedErrors = checkWorkbook(prepared, objective.id).filter((issue) => issue.severity === 'error');
  if (preparedErrors.length) throw new AppError('MODEL_OUTPUT_INVALID', 'This practice could not be prepared. Your edits are safe; choose another outcome.', undefined, `Prepared plan failed: ${preparedErrors.slice(0, 5).map((issue) => `${issue.code} ${issue.questionId ?? issue.activityId ?? ''}`).join(', ')}.`);
  if (request.stage === 'prepared' && deps.modelClient.provider !== 'mock') {
    // The teacher reads this at once while Muse writes. Every passage is prepared wording until Muse's
    // version passes the checks, so all of them are labelled; the full stage replaces the list.
    const workbook = WorkbookSchema.parse({ ...prepared, preparedPassages: Object.keys(wordingPhrases(preparedDraft)) });
    return { workbook, validation: { issues: checkWorkbook(workbook, objective.id) }, generation: {
      provider: deps.modelClient.provider, model: 'prepared', durationMs: 0, promptVersion: deps.promptVersion,
    } };
  }
  const draft = await requestDraft(deps.modelClient, { ...context, ...(request.adjust ? { adjust: request.adjust } : {}), preparedDraft, requiredPhrases: wordingPhrases(preparedDraft, { keepPlaces: !context.localContext }), placeNames: UGANDA_PLACES });
  const parsed = WorkbookDraftSchema.safeParse(draft.raw);
  if (!parsed.success || draft.provider !== deps.modelClient.provider) throw new AppError('MODEL_OUTPUT_INVALID', 'The draft was incomplete. Your previous work is safe; try again.');
  const kept = draft.meta.kept ?? [];
  const authored = draft.meta.authored ?? [];
  if (kept.length) deps.logger?.warn({ kept }, 'Some passages kept their prepared wording');
  const workbook = WorkbookSchema.parse({
    ...parsed.data, ...metadata, activities: parsed.data.activities.map((activity) => {
      const ids = new Set([activity.id, ...activity.questions.map((question) => question.id)]);
      const preparedReasons = kept.filter((passage) => ids.has(passage.id)).map((passage) => ({ id: passage.id, code: keptRuleCode(passage.rule) }));
      const { wordingChecks: _checks, preparedReasons: _reasons, model: _model, notesModel: _notesModel, ...content } = activity;
      const checks = (draft.meta.checkedPassages ?? []).filter((id) => ids.has(id)).length;
      const wrote = checks > 0 || authored.some((id) => ids.has(id));
      return { ...content, ...(draft.provider === 'meta' ? { model: wrote ? draft.meta.model : 'prepared',
        wordingChecks: checks,
        ...(preparedReasons.length ? { preparedReasons } : {}) } : {}) };
    }), ...(kept.length ? { preparedPassages: kept.map((passage) => passage.id) } : {}),
    ...(authored.length ? { museItems: authored } : {}),
    ...(draft.provider === 'meta' ? { model: draft.meta.model } : {}),
  });
  const issues = checkWorkbook(workbook, objective.id);
  if (workbook.activities.length !== (request.focus ? 1 : plannedActivityCount(request.sections))) throw new AppError('MODEL_OUTPUT_INVALID', 'The draft did not contain the requested sections.');
  const errors = issues.filter((issue) => issue.severity === 'error');
  if (errors.length) throw new AppError('MODEL_OUTPUT_INVALID', 'The draft failed its maths checks. Your previous work is safe; try again.', undefined, `Checks failed: ${errors.slice(0, 5).map((issue) => `${issue.code} ${issue.questionId ?? issue.activityId ?? ''}`).join(', ')}.`);
  return { workbook: await attachCommonMistakes(workbook, deps.modelClient), validation: { issues }, generation: {
    provider: draft.provider, model: draft.meta.model, durationMs: draft.meta.durationMs, promptVersion: deps.promptVersion,
  } };
}
