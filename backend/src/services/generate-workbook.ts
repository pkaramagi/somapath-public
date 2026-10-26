import { randomInt, randomUUID } from 'node:crypto';
import {
  checkWorkbook, isSupportedPracticeObjective, WorkbookDraftSchema, WorkbookSchema,
  type GenerateWorkbookRequest, type GenerateWorkbookResponse,
} from '@somapath/shared';
import type { CurriculumRepository } from '../adapters/curriculum/curriculum-repository.ts';
import { ModelClientError, type ModelClient, type WorkbookGenerationInput } from '../adapters/model-client/model-client.ts';
import { AppError } from '../errors.ts';
import { buildPreparedDraft, wordingPhrases } from '../content/registry.ts';
import type { PracticeContext } from '../content/types.ts';
import { curriculumContextFor } from './curriculum-context.ts';

export interface GenerationDependencies {
  curriculum: CurriculumRepository;
  modelClient: ModelClient;
  promptVersion: string;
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
    if (error.kind === 'truncated') throw new AppError('MODEL_OUTPUT_INVALID', 'The draft reached its length limit. Choose fewer activities and try again. Your previous work is safe.');
    if (['malformed', 'refused'].includes(error.kind)) throw new AppError('MODEL_OUTPUT_INVALID', 'The draft came back incomplete. Your previous work is safe; try again.');
    throw new AppError('MODEL_UNAVAILABLE', 'The drafting service could not respond. Your previous work is safe; try again.');
  }
}

export async function generateWorkbook(request: GenerateWorkbookRequest, deps: GenerationDependencies): Promise<GenerateWorkbookResponse> {
  const objective = await deps.curriculum.findObjective(request.objectiveId);
  if (!objective || objective.verification.status !== 'verified') throw new AppError('NOT_FOUND', 'Choose an available, verified learning outcome.');
  if (!isSupportedPracticeObjective(objective.id)) throw new AppError('INVALID_INPUT', 'This outcome is not ready for practice yet. Choose an available outcome.');
  if (request.activityFormat === 'assessment' && objective.id !== 'UG-LS-MATH-2019-S1-T3-BUS-B') throw new AppError('INVALID_INPUT', 'The first assessment case is available for the profit-percentage outcome only.');
  const hierarchy = await curriculumContextFor(objective, deps.curriculum);
  const context: PracticeContext = {
    objectiveId: objective.id, objectiveText: objective.objectiveText, countryCode: objective.countryCode,
    curriculumId: objective.curriculumId, gradeOrAgeBand: objective.gradeOrAgeBand,
    subject: objective.subject, topic: objective.topic, audience: request.audience,
    activityCount: request.activityCount, difficulty: request.difficulty, language: request.language,
    promptVersion: deps.promptVersion, variation: request.variation ?? randomInt(0, 101),
    ...(request.activityFormat ? { activityFormat: request.activityFormat } : {}),
    ...(hierarchy ? { curriculumContext: { term: hierarchy.topic.term, theme: hierarchy.theme?.title ?? null, competency: hierarchy.topic.competency?.text ?? null } } : {}),
  };
  const preparedDraft = buildPreparedDraft(context);
  const metadata = { id: randomUUID(), objectiveId: objective.id, countryCode: objective.countryCode,
    audience: request.audience, difficulty: request.difficulty, language: request.language,
    provider: deps.modelClient.provider, promptVersion: deps.promptVersion, generatedAt: new Date().toISOString() };
  const prepared = WorkbookSchema.parse({ ...preparedDraft, ...metadata });
  if (checkWorkbook(prepared, objective.id).some((issue) => issue.severity === 'error')) throw new AppError('MODEL_OUTPUT_INVALID', 'This practice could not be prepared. Your edits are safe; choose another outcome.');
  const draft = await requestDraft(deps.modelClient, { ...context, preparedDraft, requiredPhrases: wordingPhrases(preparedDraft) });
  const parsed = WorkbookDraftSchema.safeParse(draft.raw);
  if (!parsed.success || draft.provider !== deps.modelClient.provider) throw new AppError('MODEL_OUTPUT_INVALID', 'The draft was incomplete. Your previous work is safe; try again.');
  const workbook = WorkbookSchema.parse({
    ...parsed.data, ...metadata,
  });
  const issues = checkWorkbook(workbook, objective.id);
  if (workbook.activities.length !== request.activityCount) throw new AppError('MODEL_OUTPUT_INVALID', 'The draft did not contain the requested number of activities.');
  if (issues.some((issue) => issue.severity === 'error')) throw new AppError('MODEL_OUTPUT_INVALID', 'The draft failed its maths checks. Try again.');
  return { workbook, validation: { issues }, generation: {
    provider: draft.provider, model: draft.meta.model, durationMs: draft.meta.durationMs, promptVersion: deps.promptVersion,
  } };
}
