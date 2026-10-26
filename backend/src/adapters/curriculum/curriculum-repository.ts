import type { CountryCode, Curriculum, CurriculumTopic, Theme, EducationStage, Objective } from '@somapath/shared';

export interface ObjectiveFilter {
  countryCode: CountryCode;
  curriculumId?: string | undefined;
  stage?: EducationStage | undefined;
  includeUnverified: boolean;
}

/**
 * Read access to the curriculum catalogue.
 *
 * Async on purpose: the MVP reads JSON files into memory, but a PostgreSQL
 * implementation (see backend/db/schema.sql) must fit behind the same interface
 * without touching services or routes.
 */
export interface CurriculumRepository {
  listCurricula(countryCode: CountryCode): Promise<readonly Curriculum[]>;
  listObjectives(filter: ObjectiveFilter): Promise<readonly Objective[]>;
  findObjective(objectiveId: string): Promise<Objective | null>;
  listTopics(filter: ObjectiveFilter): Promise<readonly CurriculumTopic[]>;
  listThemes(countryCode: CountryCode, curriculumId?: string): Promise<readonly Theme[]>;
  findTopic(topicId: string): Promise<CurriculumTopic | null>;
  findTheme(themeId: string): Promise<Theme | null>;
}
