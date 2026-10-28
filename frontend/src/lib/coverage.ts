import { isSupportedPracticeObjective, type CurriculumCatalogue } from '@somapath/shared';

/** Mathematics practice coverage by class, counted from the catalogue so the About text cannot drift. */
export function mathsCoverage(catalogue: CurriculumCatalogue) {
  const topics = catalogue.topics.filter((topic) => topic.subject === 'Mathematics');
  const ready = catalogue.objectives.filter((objective) => objective.verification.status === 'verified' && isSupportedPracticeObjective(objective.id));
  return [...new Set(topics.map((topic) => topic.gradeOrAgeBand))].sort().map((grade) => {
    const classTopics = topics.filter((topic) => topic.gradeOrAgeBand === grade);
    const outcomes = ready.filter((objective) => classTopics.some((topic) => topic.id === objective.topicId)).length;
    const total = classTopics.reduce((sum, topic) => sum + topic.totalOutcomes, 0);
    const covered = classTopics.filter((topic) => ready.some((objective) => objective.topicId === topic.id)).length;
    return { grade, outcomes, total, covered, topics: classTopics.length };
  }).filter((row) => row.outcomes > 0);
}
