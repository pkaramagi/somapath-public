import { CurriculumTopicSchema, ThemeSchema, ObjectiveSchema, WorkbookSchema, type Objective } from '@somapath/shared';
import objectives from '../../../../backend/data/curriculum/objectives-uganda-lower-secondary-math.json';
import topics from '../../../../backend/data/curriculum/topics-uganda-lower-secondary-math.json';
import themes from '../../../../backend/data/curriculum/themes-uganda-lower-secondary-math.json';

export const fixtureObjective = ObjectiveSchema.parse(objectives.find((objective) => objective.id === 'UG-LS-MATH-2019-S1-T1-NB-002'));
export const fixtureIntegerObjective = ObjectiveSchema.parse(objectives.find((objective) => objective.id === 'UG-LS-MATH-2019-S1-T1-INT-D'));
export const allFixtureObjectives = objectives.map((objective) => ObjectiveSchema.parse(objective));
export const fixtureTopics = topics.map((topic) => CurriculumTopicSchema.parse(topic));
export const fixtureThemes = themes.map((theme) => ThemeSchema.parse(theme));
export function fixtureCatalogue(selected: Objective[] = allFixtureObjectives) {
  return { objectives: selected, topics: fixtureTopics, themes: fixtureThemes, includesUnverified: false };
}
export function makeWorkbook() {
  return WorkbookSchema.parse({
    id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId: fixtureObjective.id,
    countryCode: 'UG', title: 'Number bases, in everyday life', audience: 'teacher',
    difficulty: 'medium', language: 'en', provider: 'mock', promptVersion: 'test', generatedAt: '2026-10-26T10:00:00Z',
    guide: {
      title: "Mama Mary's mango stall.", explanation: 'Five ones make one group of five.',
      context: 'Mama Mary sells mangoes at Nakasero Market. She has two bundles of five and three loose mangoes.',
      example: { id: 'worked-example-q', kind: 'base-conversion', digits: '23', fromBase: 5, toBase: 10, expectedAnswer: '13', prompt: 'How many mangoes does Mama Mary have?' },
    },
    activities: [0, 1].map((index) => ({
      id: `activity-${index + 1}`, title: index === 0 ? "Help Mama Mary count her stock" : "Mr Kato's school-book delivery",
      instructions: 'Read the story and show your working.',
      questions: [{ id: `activity-${index + 1}-q1`, kind: 'base-conversion', digits: index === 0 ? '33' : '40',
        fromBase: 5, toBase: 10, expectedAnswer: index === 0 ? '18' : '20', prompt: index === 0 ? 'Mama Mary checks the count at her mango stall.' : 'Mr Kato is preparing books for delivery.' }],
    })),
  });
}

export function makeIntegerWorkbook() {
  return WorkbookSchema.parse({
    ...makeWorkbook(), objectiveId: fixtureIntegerObjective.id, title: 'Positive and negative numbers, in everyday life',
    guide: {
      title: "Mama Mary's basket bill.", explanation: 'Use a minus sign for money owed. Use a plus sign for money held.',
      context: 'Mama Mary owes a basket seller 2,000 shillings at Nakasero Market. She has not paid yet.',
      example: { id: 'worked-example-q', kind: 'signed-integer', magnitude: 2000, situation: 'money-owed', expectedAnswer: '-2000', prompt: 'Write the money owed as a signed number.' },
    },
    activities: [0, 1].map((index) => ({
      id: `activity-${index + 1}`, title: index === 0 ? "Mama Mary's money record" : "Mr Kato's money record",
      instructions: 'Read the story and choose the sign.',
      questions: [{ id: `activity-${index + 1}-q1`, kind: 'signed-integer', magnitude: index === 0 ? 4000 : 5000,
        situation: index === 0 ? 'money-owed' : 'money-held', expectedAnswer: index === 0 ? '-4000' : '+5000',
        prompt: index === 0 ? 'Mama Mary owes 4,000 shillings. Write the money owed as a signed number.' : 'Mr Kato has 5,000 shillings left after paying all his costs.' }],
    })),
  });
}
