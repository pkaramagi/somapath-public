import type { Curriculum, CurriculumTopic, Theme, Objective } from '@somapath/shared';
import { practiceDefinition } from '@somapath/shared';
import type { CurriculumRepository, ObjectiveFilter } from './curriculum-repository.ts';

/** Problems that make a catalogue unsafe to serve. Empty array means the catalogue is consistent. */
export function findCatalogueProblems(
  curricula: readonly Curriculum[],
  objectives: readonly Objective[],
  themes: readonly Theme[] = [],
  topics: readonly CurriculumTopic[] = [],
): string[] {
  const problems: string[] = [];
  const curriculumById = new Map<string, Curriculum>();

  for (const curriculum of curricula) {
    if (curriculumById.has(curriculum.id)) problems.push(`Duplicate curriculum id ${curriculum.id}`);
    curriculumById.set(curriculum.id, curriculum);
  }

  const seenObjectiveIds = new Set<string>();
  const themeById = new Map<string, Theme>();
  const topicById = new Map<string, CurriculumTopic>();
  for (const theme of themes) {
    if (themeById.has(theme.id)) problems.push(`Duplicate theme id ${theme.id}`);
    themeById.set(theme.id, theme);
    if (!theme.id.startsWith(`${theme.countryCode}-`)) problems.push(`Theme ${theme.id} id prefix does not match its country`);
    const parent = curriculumById.get(theme.curriculumId);
    if (!parent || parent.countryCode !== theme.countryCode) problems.push(`Theme ${theme.id} has an invalid curriculum or country`);
  }
  for (const topic of topics) {
    if (topicById.has(topic.id)) problems.push(`Duplicate topic id ${topic.id}`);
    topicById.set(topic.id, topic);
    if (!topic.id.startsWith(`${topic.countryCode}-`)) problems.push(`Topic ${topic.id} id prefix does not match its country`);
    const parent = curriculumById.get(topic.curriculumId);
    if (!parent || parent.countryCode !== topic.countryCode || parent.educationStage !== topic.educationStage) problems.push(`Topic ${topic.id} has an invalid curriculum, country or stage`);
    if (topic.themeId) {
      const theme = themeById.get(topic.themeId);
      if (!theme || theme.curriculumId !== topic.curriculumId || theme.countryCode !== topic.countryCode) problems.push(`Topic ${topic.id} has an invalid theme reference`);
      if (topic.verification.status === 'verified' && theme?.verification.status !== 'verified') problems.push(`Verified topic ${topic.id} needs a verified theme`);
    }
  }
  for (const objective of objectives) {
    if (seenObjectiveIds.has(objective.id)) problems.push(`Duplicate objective id ${objective.id}`);
    seenObjectiveIds.add(objective.id);

    const curriculum = curriculumById.get(objective.curriculumId);
    if (curriculum === undefined) {
      problems.push(`Objective ${objective.id} references unknown curriculum ${objective.curriculumId}`);
      continue;
    }
    // Never let an objective appear under another country's curriculum.
    if (curriculum.countryCode !== objective.countryCode) {
      problems.push(`Objective ${objective.id} is ${objective.countryCode} but curriculum ${curriculum.id} is ${curriculum.countryCode}`);
    }
    if (curriculum.educationStage !== objective.educationStage) {
      problems.push(`Objective ${objective.id} stage does not match curriculum ${curriculum.id}`);
    }
    if (!objective.id.startsWith(`${objective.countryCode}-`)) {
      problems.push(`Objective ${objective.id} id prefix does not match country ${objective.countryCode}`);
    }
    if (objective.topicId) {
      const topic = topicById.get(objective.topicId);
      if (!topic || topic.curriculumId !== objective.curriculumId || topic.countryCode !== objective.countryCode || topic.educationStage !== objective.educationStage || topic.gradeOrAgeBand !== objective.gradeOrAgeBand || topic.subject !== objective.subject || topic.title !== objective.topic) problems.push(`Objective ${objective.id} has an invalid topic reference or context`);
      const practice = practiceDefinition(objective.id);
      if (practice && topic?.contentKey !== practice.topicId) problems.push(`Objective ${objective.id} has an invalid content mapping`);
      if (objective.verification.status === 'verified' && topic?.verification.status !== 'verified') problems.push(`Verified objective ${objective.id} needs a verified topic`);
    } else if (topics.some((topic) => topic.curriculumId === objective.curriculumId && topic.gradeOrAgeBand === objective.gradeOrAgeBand && topic.subject === objective.subject)) {
      problems.push(`Objective ${objective.id} needs a topic reference`);
    }
  }

  for (const topic of topics) if (objectives.filter((objective) => objective.topicId === topic.id).length > topic.totalOutcomes) problems.push(`Topic ${topic.id} has more outcomes than its source count`);

  return problems;
}

function matchesFilter(objective: Objective, filter: ObjectiveFilter): boolean {
  if (objective.countryCode !== filter.countryCode) return false;
  if (filter.curriculumId !== undefined && objective.curriculumId !== filter.curriculumId) return false;
  if (filter.stage !== undefined && objective.educationStage !== filter.stage) return false;
  return filter.includeUnverified || objective.verification.status === 'verified';
}

/** Serves an already-validated catalogue from memory. Used by the JSON loader and by tests. */
export function createInMemoryCurriculumRepository(
  curricula: readonly Curriculum[],
  objectives: readonly Objective[],
  themes: readonly Theme[] = [],
  topics: readonly CurriculumTopic[] = [],
): CurriculumRepository {
  const problems = findCatalogueProblems(curricula, objectives, themes, topics);
  if (problems.length > 0) {
    throw new Error(`Curriculum catalogue is inconsistent:\n  - ${problems.join('\n  - ')}`);
  }
  const objectiveById = new Map(objectives.map((objective) => [objective.id, objective]));
  const topicById = new Map(topics.map((topic) => [topic.id, topic]));
  const themeById = new Map(themes.map((theme) => [theme.id, theme]));

  return {
    listCurricula: async (countryCode) => curricula.filter((curriculum) => curriculum.countryCode === countryCode),
    listObjectives: async (filter) => objectives.filter((objective) => matchesFilter(objective, filter)),
    findObjective: async (objectiveId) => objectiveById.get(objectiveId) ?? null,
    listTopics: async (filter) => topics.filter((topic) => topic.countryCode === filter.countryCode &&
      (filter.curriculumId === undefined || topic.curriculumId === filter.curriculumId) &&
      (filter.stage === undefined || topic.educationStage === filter.stage) &&
      (filter.includeUnverified || topic.verification.status === 'verified')).sort((a, b) => a.order - b.order),
    listThemes: async (countryCode, curriculumId) => themes.filter((theme) => theme.countryCode === countryCode &&
      (curriculumId === undefined || theme.curriculumId === curriculumId) && theme.verification.status === 'verified'),
    findTopic: async (id) => topicById.get(id) ?? null,
    findTheme: async (id) => themeById.get(id) ?? null,
  };
}
