import type { CurriculumContext, Objective } from '@somapath/shared';
import type { CurriculumRepository } from '../adapters/curriculum/curriculum-repository.ts';
import { AppError } from '../errors.ts';

/** Resolve canonical context at the server boundary; never accept it from a workbook or model. */
export async function curriculumContextFor(objective: Objective, repository: CurriculumRepository): Promise<CurriculumContext | null> {
  if (!objective.topicId) return null;
  const topic = await repository.findTopic(objective.topicId);
  if (!topic || topic.verification.status !== 'verified') throw new AppError('INVALID_INPUT', 'This outcome needs a verified topic reference.');
  const theme = topic.themeId ? await repository.findTheme(topic.themeId) : null;
  if (topic.themeId && theme?.verification.status !== 'verified') throw new AppError('INVALID_INPUT', 'This topic needs a verified theme reference.');
  return { topic, theme };
}
