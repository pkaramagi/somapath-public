import {
  isSupportedPracticeObjective, practiceDefinition,
  type AnalysePaperRequest, type AnalysePaperResponse, type ReviewWordingRequest, type ReviewWordingResponse,
} from '@somapath/shared';
import type { CurriculumRepository } from '../adapters/curriculum/curriculum-repository.ts';
import { ModelClientError, type ModelClient } from '../adapters/model-client/model-client.ts';
import type { OutcomeCandidate } from '../adapters/model-client/muse-prompts.ts';
import { AppError } from '../errors.ts';

interface Dependencies { curriculum: CurriculumRepository; modelClient: ModelClient; logger?: { info(data: object, message: string): void } }

/** Plain messages for teachers; provider details stay in the server log. */
function museFailure(error: unknown, task: string): never {
  if (!(error instanceof ModelClientError)) throw error;
  if (error.kind === 'timeout') throw new AppError('MODEL_TIMEOUT', `${task} took too long. Try a smaller or clearer file.`);
  if (error.kind === 'rate_limited') throw new AppError('RATE_LIMITED', 'Muse is busy. Wait a little and try again.', error.retryAfterSeconds ?? 60);
  if (error.kind === 'auth' || error.kind === 'billing') throw new AppError('MODEL_UNAVAILABLE', 'Muse could not be used. Check the server key and credit.');
  if (error.kind === 'bad_request') throw new AppError('MODEL_UNAVAILABLE', `Muse did not accept the request. Check that the file is a clear photo or PDF.`);
  if (error.kind === 'refused' || error.kind === 'malformed' || error.kind === 'truncated') throw new AppError('MODEL_OUTPUT_INVALID', `${task} did not return a usable result, so nothing was used. Try again.`, undefined, error.message);
  throw new AppError('MODEL_UNAVAILABLE', `${task} could not reach Muse. Try again.`);
}

/** Every outcome with prepared practice, with its exact syllabus wording, as the only choices. */
export async function outcomeCandidates(curriculum: CurriculumRepository, grade: string | null): Promise<OutcomeCandidate[]> {
  const objectives = await curriculum.listObjectives({ countryCode: 'UG', includeUnverified: false });
  const topics = new Map((await curriculum.listTopics({ countryCode: 'UG', includeUnverified: false })).map((topic) => [topic.id, topic]));
  return objectives.filter((objective) => isSupportedPracticeObjective(objective.id) && (!grade || objective.gradeOrAgeBand === grade))
    .map((objective) => ({ id: objective.id, grade: objective.gradeOrAgeBand, topic: topics.get(objective.topicId ?? '')?.title ?? objective.topic,
      label: practiceDefinition(objective.id)?.label ?? '', text: objective.objectiveText }));
}

export async function analysePaper(request: AnalysePaperRequest, deps: Dependencies): Promise<AnalysePaperResponse> {
  const candidates = await outcomeCandidates(deps.curriculum, request.grade);
  try {
    const result = await deps.modelClient.analysePaper({ file: request.file, candidates });
    // Counts only: never the page or the model's text.
    deps.logger?.info({ items: result.items.length, mapped: result.items.filter((item) => item.outcomeId).length, durationMs: result.durationMs, mediaType: request.file.mediaType }, 'Paper analysed');
    return result;
  } catch (error) { return museFailure(error, 'Reading the paper'); }
}

export async function reviewWording(request: ReviewWordingRequest, deps: Dependencies): Promise<ReviewWordingResponse> {
  try {
    const result = await deps.modelClient.reviewWording(request);
    deps.logger?.info({ passages: request.passages.length, issues: result.issues.length, durationMs: result.durationMs }, 'Wording reviewed');
    return result;
  } catch (error) { return museFailure(error, 'The wording review'); }
}
