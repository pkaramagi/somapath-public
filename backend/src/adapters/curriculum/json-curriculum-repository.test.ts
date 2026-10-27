import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { loadJsonCurriculumRepository } from './json-curriculum-repository.ts';
import { findCatalogueProblems } from './in-memory-curriculum-repository.ts';

const catalogueDirectory = fileURLToPath(new URL('../../../data/curriculum/', import.meta.url));
const curriculumId = 'ug-lower-secondary-mathematics-2019';

describe('Senior 1 and Senior 2 curriculum catalogue', () => {
  it('links every outcome through verified topics and themes to the correct class and subject', async () => {
    const repository = await loadJsonCurriculumRepository(catalogueDirectory);
    const allObjectives = await repository.listObjectives({ countryCode: 'UG', includeUnverified: false });
    const topics = (await repository.listTopics({ countryCode: 'UG', includeUnverified: false })).filter((topic) => topic.subject === 'Mathematics');
    const themes = (await repository.listThemes('UG')).filter((theme) => theme.curriculumId === 'ug-lower-secondary-mathematics-2019');
    expect(themes).toHaveLength(4);
    const outcomeCount = (grade: string) => topics.filter((topic) => topic.gradeOrAgeBand === grade).reduce((total, topic) => total + topic.totalOutcomes, 0);
    expect(topics.filter((topic) => topic.gradeOrAgeBand === 'Senior 1')).toHaveLength(14);
    expect(topics.filter((topic) => topic.gradeOrAgeBand === 'Senior 2')).toHaveLength(13);
    expect(outcomeCount('Senior 1')).toBe(69); expect(outcomeCount('Senior 2')).toBe(57);
    expect(topics.filter((topic) => topic.gradeOrAgeBand === 'Senior 3')).toHaveLength(13);
    expect(topics.filter((topic) => topic.gradeOrAgeBand === 'Senior 4')).toHaveLength(5);
    expect(outcomeCount('Senior 3')).toBe(71); expect(outcomeCount('Senior 4')).toBe(16);
    // Every outcome in both subjects links to a verified topic and theme of its own class and curriculum.
    for (const objective of allObjectives) {
      const topic = await repository.findTopic(objective.topicId ?? '');
      expect(topic).toMatchObject({ title: objective.topic, gradeOrAgeBand: objective.gradeOrAgeBand, subject: objective.subject, countryCode: objective.countryCode });
      if (objective.subject === 'Mathematics') expect(topic?.competency?.text).toMatch(/^The learner/);
      expect(await repository.findTheme(topic?.themeId ?? '')).toMatchObject({ curriculumId: objective.curriculumId, verification: { status: 'verified' } });
    }
    expect(await repository.listTopics({ countryCode: 'ZM', includeUnverified: false })).toEqual([]);
    expect(await repository.listThemes('ZM')).toEqual([]);
  });

  it('catalogues the English syllabus separately: 354 verified outcomes in 31 topics', async () => {
    const repository = await loadJsonCurriculumRepository(catalogueDirectory);
    const english = (await repository.listObjectives({ countryCode: 'UG', includeUnverified: false })).filter((objective) => objective.subject === 'English');
    const count = (grade: string) => english.filter((objective) => objective.gradeOrAgeBand === grade).length;
    expect([count('Senior 1'), count('Senior 2'), count('Senior 3'), count('Senior 4')]).toEqual([94, 110, 83, 67]);
    expect(new Set(english.map((objective) => objective.topicId)).size).toBe(31);
    expect(english.every((objective) => objective.curriculumId === 'ug-lower-secondary-english-2019' && objective.id.startsWith('UG-LS-ENG-2019-'))).toBe(true);
  });

  it('preserves conflicting source claims with their page references', async () => {
    const repository = await loadJsonCurriculumRepository(catalogueDirectory);
    const algebra = await repository.findTopic('UG-LS-MATH-2019-S1-TOPIC-ALG');
    expect(algebra?.discrepancies).toContainEqual(expect.objectContaining({ field: 'theme', plannerValue: 'Patterns and Algebra', detailedValue: 'Geometry and Measures', plannerSource: expect.objectContaining({ pageOrSection: expect.stringContaining('PDF p. 15') }), detailedSource: expect.objectContaining({ pageOrSection: expect.stringContaining('PDF p. 28') }) }));
    const reflection = await repository.findTopic('UG-LS-MATH-2019-S1-TOPIC-REFLECT');
    expect(reflection?.discrepancies).toContainEqual(expect.objectContaining({ field: 'periods', plannerValue: '12', detailedValue: '10' }));
    const indices = await repository.findTopic('UG-LS-MATH-2019-S2-TOPIC-IND');
    expect(indices?.discrepancies).toContainEqual(expect.objectContaining({ field: 'title', plannerValue: 'Numerical concept 1: (indices and logarithms)', detailedValue: 'NUMERICAL CONCEPT 1 (INDICES)', plannerSource: expect.objectContaining({ pageOrSection: expect.stringContaining('PDF p. 16') }) }));
    // The source repeats the Indices competency under Algebra 2; it is kept exactly as printed.
    expect((await repository.findTopic('UG-LS-MATH-2019-S2-TOPIC-ALG2'))?.competency?.text).toBe('The learner understands and uses indices and standard form.');
    const data = await repository.findTopic('UG-LS-MATH-2019-S1-TOPIC-DATA');
    expect(data?.competency?.text).toBe('The learners collects and presents different sorts of data.');
  });

  it('rejects broken links, mismatched class/subject, unverified parents and excessive coverage counts', async () => {
    const repository = await loadJsonCurriculumRepository(catalogueDirectory);
    const curricula = await repository.listCurricula('UG');
    const objectives = await repository.listObjectives({ countryCode: 'UG', includeUnverified: false });
    const topics = await repository.listTopics({ countryCode: 'UG', includeUnverified: false });
    const themes = await repository.listThemes('UG');
    const first = objectives.find((objective) => objective.subject === 'Mathematics'); const parent = topics.find((topic) => topic.subject === 'Mathematics');
    if (!first || !parent) throw new Error('Expected catalogue records.');
    for (const altered of [{ ...first, topicId: 'UG-MISSING' }, { ...first, subject: 'English' }, { ...first, gradeOrAgeBand: 'Senior 2' }, { ...first, topic: 'Invented topic' }]) {
      expect(findCatalogueProblems(curricula, [altered], themes, topics).some((problem) => problem.includes('invalid topic'))).toBe(true);
    }
    expect(findCatalogueProblems(curricula, objectives, themes, topics.map((topic) => topic.id === parent.id ? { ...topic, verification: { status: 'unverified', reason: 'Fixture' } } : topic))).not.toEqual([]);
    expect(findCatalogueProblems(curricula, objectives, [], topics)).not.toEqual([]);
    expect(findCatalogueProblems(curricula, objectives, themes, topics.map((topic) => topic.id === parent.id ? { ...topic, totalOutcomes: 1 } : topic))).not.toEqual([]);
    const wrongMapping = topics.map((topic) => topic.id === parent.id ? { ...topic, contentKey: 'business' } : topic);
    expect(findCatalogueProblems(curricula, objectives, themes, wrongMapping).some((problem) => problem.includes('invalid content mapping'))).toBe(true);
  });

  it('loads the source-checked lower-secondary objectives through the production loader', async () => {
    const repository = await loadJsonCurriculumRepository(catalogueDirectory);
    const objectives = await repository.listObjectives({
      countryCode: 'UG',
      curriculumId,
      stage: 'lower-secondary',
      includeUnverified: false,
    });

    expect(objectives.filter((objective) => objective.gradeOrAgeBand === 'Senior 1')).toHaveLength(31);
    expect(objectives.filter((objective) => objective.gradeOrAgeBand === 'Senior 2')).toHaveLength(57);
    expect(objectives.filter((objective) => objective.gradeOrAgeBand === 'Senior 3')).toHaveLength(19);
    expect(objectives.filter((objective) => objective.gradeOrAgeBand === 'Senior 4')).toHaveLength(5);
    expect(objectives.every((objective) => objective.verification.status === 'verified')).toBe(true);
    expect(objectives.every((objective) => objective.source.pageOrSection?.includes('PDF p.'))).toBe(true);
    expect(new Set(objectives.map((objective) => objective.topicId)).size).toBe(14 + 13 + 8 + 3);
  });

  it('keeps the Uganda secondary catalogue out of Zambia and primary selections', async () => {
    const repository = await loadJsonCurriculumRepository(catalogueDirectory);

    expect(await repository.listObjectives({ countryCode: 'ZM', includeUnverified: false })).toEqual([]);
    expect(await repository.listObjectives({
      countryCode: 'UG', stage: 'primary', includeUnverified: false,
    })).toEqual([]);
  });

  it('resolves an outcome by its stable ID without declaring the edition current', async () => {
    const repository = await loadJsonCurriculumRepository(catalogueDirectory);
    const objective = await repository.findObjective('UG-LS-MATH-2019-S1-T1-INT-D');

    expect(objective?.objectiveText).toBe(
      'use directed numbers (limited to integers) in real life situations. (u s)',
    );
    expect(await repository.findObjective('UG-LS-MATH-2019-S1-MISSING')).toBeNull();
    expect(await repository.listCurricula('UG')).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: curriculumId, effectiveStatus: 'unknown' }),
      expect.objectContaining({ id: 'ug-lower-secondary-english-2019', effectiveStatus: 'unknown' }),
    ]));
  });
});
