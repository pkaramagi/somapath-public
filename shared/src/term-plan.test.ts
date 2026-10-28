import { describe, expect, it } from 'vitest';
import { CurriculumTopicSchema, ObjectiveSchema } from './curriculum.ts';
import { checkTermPlan, defaultTermLessons, keepPreparedWording, preparedTermPlan, termCatalogue, termSettingsIssues, TermPlanSchema, type TermPlanSettings } from './term-plan.ts';
import mathTopics from '../../backend/data/curriculum/topics-uganda-lower-secondary-math.json' with { type: 'json' };
import mathOutcomes from '../../backend/data/curriculum/objectives-uganda-lower-secondary-math.json' with { type: 'json' };
import englishTopics from '../../backend/data/curriculum/topics-uganda-lower-secondary-english.json' with { type: 'json' };
import englishOutcomes from '../../backend/data/curriculum/objectives-uganda-lower-secondary-english.json' with { type: 'json' };

const catalogue = { topics: [...mathTopics, ...englishTopics].map((topic) => CurriculumTopicSchema.parse(topic)),
  objectives: [...mathOutcomes, ...englishOutcomes].map((outcome) => ObjectiveSchema.parse(outcome)) };
const base = { subject: 'Mathematics', gradeOrAgeBand: 'Senior 1', term: 1, weeks: 12 };
const settings: TermPlanSettings = { ...base, lessonsPerWeek: defaultTermLessons(catalogue, base) };
const fixture = () => preparedTermPlan(catalogue, settings);
function firstLesson(plan: ReturnType<typeof fixture>) {
  const lesson = plan.weeks[0]?.lessons[0];
  if (!lesson) throw new Error('Expected a prepared first lesson.');
  return lesson;
}

describe('term planning', () => {
  it('prepares balanced, ordered plans with exact topic periods and no authored activity content', () => {
    const plan = fixture();
    expect(checkTermPlan(plan, catalogue, settings)).toEqual([]);
    expect(plan.weeks).toHaveLength(12);
    expect(new Set(plan.weeks.flatMap((week) => week.lessons.map((lesson) => lesson.activity)))).toEqual(new Set(['']));
    const sizes = plan.weeks.map((week) => week.lessons.length);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
  });
  it('prepares every feasible catalogue term without inventing missing outcomes', () => {
    for (const topic of catalogue.topics) {
      if (topic.term === null) continue;
      const selection = { subject: topic.subject, gradeOrAgeBand: topic.gradeOrAgeBand, term: topic.term, weeks: 12 };
      const config = { ...selection, lessonsPerWeek: defaultTermLessons(catalogue, selection) };
      if (termSettingsIssues(catalogue, config).length) continue;
      expect(checkTermPlan(preparedTermPlan(catalogue, config), catalogue, config), topic.id).toEqual([]);
    }
  });
  it('rejects invented, other-term, other-class and other-subject outcomes', () => {
    const wrongSubject = catalogue.objectives.find((outcome) => outcome.subject === 'English');
    const wrongClass = catalogue.objectives.find((outcome) => outcome.subject === settings.subject && outcome.gradeOrAgeBand === 'Senior 2');
    const otherTermTopics = catalogue.topics.filter((topic) => topic.subject === settings.subject && topic.gradeOrAgeBand === settings.gradeOrAgeBand && topic.term === 2);
    const wrongTerm = catalogue.objectives.find((outcome) => otherTermTopics.some((topic) => topic.id === outcome.topicId));
    for (const id of ['UG-INVENTED-001', wrongSubject?.id, wrongClass?.id, wrongTerm?.id]) {
      if (!id) throw new Error('Expected out-of-scope source fixture.');
      const plan = fixture(); firstLesson(plan).outcomeId = id;
      expect(checkTermPlan(plan, catalogue, settings).join(' ')).toContain('not in the selected class, subject and term');
    }
  });
  it('reports missing outcomes and incorrect topic totals', () => {
    const plan = fixture(); const id = firstLesson(plan).outcomeId;
    for (const week of plan.weeks) week.lessons = week.lessons.filter((lesson) => lesson.outcomeId !== id);
    const issues = checkTermPlan(plan, catalogue, settings).join(' ');
    expect(issues).toContain(`Missing term outcome: ${id}`);
    expect(issues).toContain('expected 15');
  });
  it('rejects an outcome moved ahead of an earlier outcome in the same topic', () => {
    const plan = fixture(); const outcomes = termCatalogue(catalogue, settings).objectives;
    const later = outcomes.find((outcome) => outcome.topicId === outcomes[0]?.topicId && outcome.id !== outcomes[0]?.id);
    if (!later) throw new Error('Expected later outcome.');
    firstLesson(plan).outcomeId = later.id;
    expect(checkTermPlan(plan, catalogue, settings).join(' ')).toContain('keep catalogue outcome order');
  });
  it('requires consecutive weeks and checks weekly capacity', () => {
    const plan = fixture();
    if (!plan.weeks[0]) throw new Error('Expected week.');
    plan.weeks[0].week = 2;
    expect(checkTermPlan(plan, catalogue, settings).join(' ')).toContain('no gaps or duplicates');
    plan.weeks[0].week = 1;
    const lesson = firstLesson(plan);
    plan.weeks[0].lessons = Array.from({ length: settings.lessonsPerWeek + 1 }, () => ({ ...lesson }));
    expect(checkTermPlan(plan, catalogue, settings).join(' ')).toContain('has more than');
  });
  it('allows at most ten percent variation only after timetable settings change', () => {
    const plan = fixture(); plan.weeks[0]?.lessons.shift(); // 14 of 15 periods, with every outcome still covered.
    expect(checkTermPlan(plan, catalogue, settings).join(' ')).toContain('expected 15');
    expect(checkTermPlan(plan, catalogue, { ...settings, lessonsPerWeek: settings.lessonsPerWeek + 1 })).toEqual([]);
    plan.weeks[0]?.lessons.shift();
    expect(checkTermPlan(plan, catalogue, { ...settings, lessonsPerWeek: settings.lessonsPerWeek + 1 }).join(' ')).toContain('within 10%');
    const reduced = { ...settings, weeks: 14, lessonsPerWeek: 4 };
    const prepared = preparedTermPlan(catalogue, reduced);
    expect(prepared.weeks.flatMap((week) => week.lessons)).toHaveLength(56);
    expect(checkTermPlan(prepared, catalogue, reduced)).toEqual([]);
  });
  it.each([['title', 61], ['activity', 161]] as const)('rejects oversized %s', (field, length) => {
    const plan = fixture(); firstLesson(plan)[field] = 'x'.repeat(length);
    expect(checkTermPlan(plan, catalogue, settings).length).toBeGreaterThan(0);
  });
  it.each(['https://example.com', 'www.example.ug', 'teacher@example.org', '+256 700 123456', 'Mr John', 'Nelson Mandela', 'student name: A', 'color and organize', 'line one\nline two'])('rejects unsafe or non-British wording: %s', (text) => {
    const plan = fixture(); firstLesson(plan).activity = text;
    expect(checkTermPlan(plan, catalogue, settings).length).toBeGreaterThan(0);
  });
  it('accepts title-case lesson titles', () => {
    const plan = fixture(); firstLesson(plan).title = 'Place Value Games'; firstLesson(plan).activity = 'Pairs sort number cards by place value.';
    expect(checkTermPlan(plan, catalogue, settings)).toEqual([]);
  });
  it('keeps the prepared wording for one bad lesson line and reports it', () => {
    const plan = fixture(); const prepared = fixture();
    firstLesson(plan).activity = 'Invite Nelson Mandela to explain.'; firstLesson(plan).title = 'Counting Games';
    const lessons = plan.weeks.flatMap((week) => week.lessons); const second = lessons[1];
    if (second) second.activity = 'Pairs compare groups of ten.';
    const { plan: kept, kept: notes } = keepPreparedWording(plan, catalogue, settings);
    expect(notes).toHaveLength(1);
    expect(firstLesson(kept)).toEqual(firstLesson(prepared));
    expect(kept.weeks.flatMap((week) => week.lessons)[1]?.activity).toBe('Pairs compare groups of ten.');
    expect(checkTermPlan(kept, catalogue, settings)).toEqual([]);
  });
  it('rejects unknown fields and infeasible or incomplete catalogue settings', () => {
    expect(TermPlanSchema.safeParse({ ...fixture(), extra: 'hidden' }).success).toBe(false);
    expect(checkTermPlan({ ...fixture(), ['x'.repeat(500)]: true }, catalogue, settings).every((issue) => issue.length <= 300)).toBe(true);
    expect(termSettingsIssues(catalogue, { ...settings, weeks: 1, lessonsPerWeek: 1 }).join(' ')).toContain('Increase teaching weeks');
    expect(() => preparedTermPlan(catalogue, { ...settings, weeks: 1, lessonsPerWeek: 1 })).toThrow();
    expect(termSettingsIssues({ ...catalogue, topics: catalogue.topics.map((topic) => ({ ...topic, plannedPeriods: null })) }, settings).length).toBeGreaterThan(0);
  });
});
