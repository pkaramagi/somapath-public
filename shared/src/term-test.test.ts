import { describe, expect, it } from 'vitest';
import { CurriculumTopicSchema, ObjectiveSchema } from './curriculum.ts';
import { checkBlueprint, preparedBlueprint, termTestCatalogue, TermTestSettingsSchema, type TermTestSettings } from './term-test.ts';
import topics from '../../backend/data/curriculum/topics-uganda-lower-secondary-math.json' with { type: 'json' };
import outcomes from '../../backend/data/curriculum/objectives-uganda-lower-secondary-math.json' with { type: 'json' };

const catalogue = { topics: topics.map((topic) => CurriculumTopicSchema.parse(topic)), objectives: outcomes.map((outcome) => ObjectiveSchema.parse(outcome)) };
const settings: TermTestSettings = { subject: 'Mathematics', gradeOrAgeBand: 'Senior 1', term: 1, itemCount: 3, durationMinutes: 90 };
function firstItem(plan: ReturnType<typeof preparedBlueprint>) {
  const item = plan.items[0]; if (!item) throw new Error('Missing FAKE test item.'); return item;
}
describe('term test blueprints', () => {
  it('accepts prepared blueprints for every available class and term, for 2–6 items', () => {
    let count = 0;
    for (const gradeOrAgeBand of TermTestSettingsSchema.shape.gradeOrAgeBand.options) for (const term of [1, 2, 3]) for (const itemCount of [2, 3, 4, 5, 6]) {
      const config = { ...settings, gradeOrAgeBand, term, itemCount };
      if (!termTestCatalogue(catalogue, config).objectives.length) continue;
      expect(checkBlueprint(preparedBlueprint(catalogue, config), catalogue, config), `${gradeOrAgeBand}/${term}/${itemCount}`).toEqual([]); count++;
    }
    expect(count).toBeGreaterThan(30);
  });
  it('spreads the initial items across topics in catalogue order and starts gently', () => {
    const plan = preparedBlueprint(catalogue, settings);
    expect(plan.items[0]?.difficulty).toBe('easy');
    const selected = termTestCatalogue(catalogue, settings);
    expect(plan.items.map((item) => selected.objectives.find((outcome) => outcome.id === item.outcomeId)?.topicId)).toEqual(selected.topics.slice(0, 3).map((topic) => topic.id));
  });
  it('rejects invented, unverified, other-class, other-term and unavailable outcomes', () => {
    const otherClass = catalogue.objectives.find((outcome) => outcome.gradeOrAgeBand === 'Senior 2');
    const otherTerm = catalogue.objectives.find((outcome) => catalogue.topics.some((topic) => topic.id === outcome.topicId && topic.gradeOrAgeBand === 'Senior 1' && topic.term === 2));
    for (const id of ['UG-FAKE-INVENTED-001', otherClass?.id, otherTerm?.id]) {
      if (!id) throw new Error('Missing source fixture.');
      const plan = preparedBlueprint(catalogue, settings); firstItem(plan).outcomeId = id;
      expect(checkBlueprint(plan, catalogue, settings).join(' ')).toContain('verified outcome with practice');
    }
    const plan = preparedBlueprint(catalogue, settings);
    const unverified = { ...catalogue, objectives: catalogue.objectives.map((outcome) => outcome.id === firstItem(plan).outcomeId
      ? { ...outcome, verification: { status: 'unverified' as const, reason: 'FAKE unverified test record' } } : outcome) };
    expect(checkBlueprint(plan, unverified, settings).join(' ')).toContain('verified outcome with practice');
    expect(checkBlueprint(plan, { topics: catalogue.topics, objectives: [] }, settings).join(' ')).toContain('No verified mathematics practice');
  });
  it('rejects unnecessary outcome and topic repeats', () => {
    const plan = preparedBlueprint(catalogue, settings); const first = firstItem(plan);
    if (!plan.items[1]) throw new Error('Missing FAKE second item.');
    plan.items[1].outcomeId = first.outcomeId;
    expect(checkBlueprint(plan, catalogue, settings).join(' ')).toContain('Do not repeat an outcome');
    const alternative = termTestCatalogue(catalogue, settings).objectives.find((outcome) => outcome.id !== first.outcomeId
      && outcome.topicId === catalogue.objectives.find((record) => record.id === first.outcomeId)?.topicId);
    if (!alternative) throw new Error('Missing alternative source outcome.');
    plan.items[1].outcomeId = alternative.id;
    expect(checkBlueprint(plan, catalogue, settings).join(' ')).toContain('Spread items across available topics');
  });
  it('allows repetition only after all available outcomes have been used', () => {
    const only = catalogue.objectives[0]; if (!only) throw new Error('Missing source fixture.');
    const small = { topics: catalogue.topics, objectives: [only] };
    expect(checkBlueprint(preparedBlueprint(small, settings), small, settings)).toEqual([]);
  });
  it.each([0, 4, 41, 5.5])('rejects an out-of-range or fractional item score: %s', (scores) => {
    const plan = preparedBlueprint(catalogue, settings); firstItem(plan).scores = scores;
    expect(checkBlueprint(plan, catalogue, settings).length).toBeGreaterThan(0);
  });
  it('rejects a wrong total, wrong item count, missing gentle start and unknown fields', () => {
    const plan = preparedBlueprint(catalogue, settings);
    expect(checkBlueprint({ ...plan, total: 99 }, catalogue, settings).join(' ')).toContain('total scores');
    expect(checkBlueprint({ ...plan, items: plan.items.slice(1) }, catalogue, settings).join(' ')).toContain('needs 3 items');
    firstItem(plan).difficulty = 'challenging';
    expect(checkBlueprint(plan, catalogue, settings).join(' ')).toContain('gentler item first');
    expect(checkBlueprint({ ...plan, fakeUnknownField: true }, catalogue, settings).length).toBeGreaterThan(0);
  });
  it.each(['', 'x'.repeat(161), 'FAKE color choice', 'FAKE organize choice', 'FAKE Jane Doe', 'https://fake.example', 'FAKE student name', 'FAKE phone number', 'FAKE\nreason'])('rejects unsafe or invalid FAKE reason %j', (reason) => {
    const plan = preparedBlueprint(catalogue, settings); firstItem(plan).reason = reason;
    expect(checkBlueprint(plan, catalogue, settings).length).toBeGreaterThan(0);
  });
});

it('accepts a reason that names a topic in title case', () => {
  const plan = preparedBlueprint(catalogue, settings);
  firstItem(plan).reason = 'Opens gently with Number Bases, a topic taught early in the term.';
  expect(checkBlueprint(plan, catalogue, settings)).toEqual([]);
});
