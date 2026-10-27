import { describe, expect, it } from 'vitest';
import { WorkbookSchema, RUBRIC_MARKS, type Activity, type Question } from './workbook.ts';
import { checkWorkbook } from './workbook-checks.ts';
import { keyNumbers, shortItemText } from './item-text.ts';
import { linearEquationText, mathAnswerMatches } from './math-tasks.ts';
import { activityMarks, questionCriteria, sectionHeading, scoreText, scoringNotes, scoringText } from './scoring.ts';
import { hasMethodHint, missingFacts, numbersInText, quantityKey } from './wording.ts';

const HCF_OUTCOME = 'UG-LS-MATH-2019-S1-T1-INT-H';
const hcf = (id: string, a: number, b: number, prompt = 'pending'): Question => ({ id, kind: 'math-task', prompt, task: { skill: 'common-factor', values: [a, b], operation: 'hcf', unit: 'number' }, expectedAnswer: String(gcd(a, b)) });
function gcd(a: number, b: number): number { return b === 0 ? a : gcd(b, a % b); }
const rubric = (['C1', 'C2', 'C3', 'C4'] as const).map((code) => ({ code, title: code, marks: RUBRIC_MARKS[code], indicators: ['Indicator.'] }));
function workbook(activities: Activity[]) {
  return WorkbookSchema.parse({ id: '16fe3db6-80a4-43b9-9b45-ab7c607d7ca5', objectiveId: HCF_OUTCOME, countryCode: 'UG', title: 'HCF', audience: 'teacher',
    difficulty: 'medium', language: 'en', provider: 'mock', promptVersion: 'test', generatedAt: '2026-10-26T10:00:00Z', activities });
}
const codes = (activities: Activity[]) => checkWorkbook(workbook(activities), HCF_OUTCOME).map((issue) => `${issue.severity}:${issue.code}`);
const shortItem = (question: Question): Question => ({ ...question, prompt: shortItemText(question) });
const extended = (overrides: Partial<Activity> = {}): Activity => ({ id: 'extended-1', section: 'extended', title: 'Bells', instructions: 'Answer all parts.',
  situation: 'Two groups have 24 and 36 learners.', facts: [24, 36],
  questions: [hcf('extended-1-a', 24, 36, 'Find the largest equal group.'), { id: 'extended-1-b', kind: 'open', prompt: 'Explain your method.', assessmentGuide: 'HCF is 12.' }], ...overrides });

describe('NCDC section structure', () => {
  it('accepts a well-formed guided, short, extended and integration workbook', () => {
    const result = codes([
      { id: 'guided', section: 'guided', title: 'Guided', instructions: 'Read the story.', questions: [hcf('guided-q1', 12, 18, 'There are 12 pens and 18 pencils.')] },
      { id: 'short', section: 'short', title: 'Short', instructions: 'Answer all.', questions: [shortItem(hcf('short-q1', 20, 30))] },
      extended(),
      { id: 'integration', section: 'integration', title: 'Timetable', instructions: 'Read and do the task.', situation: 'A school timetable.',
        integration: { support: 'Lessons last 30 and 40 minutes.', resources: 'Multiples.', rubric }, questions: [{ id: 'integration-task', kind: 'open', prompt: 'Draw the timetable.', assessmentGuide: 'LCM 120.' }] },
    ]);
    expect(result.filter((code) => code.startsWith('error'))).toEqual([]);
  });

  it('rejects an extended item without a situation, an integration with a wrong rubric, and a situation that lost its numbers', () => {
    expect(codes([extended({ situation: undefined, facts: undefined })])).toContain('error:SECTION_STRUCTURE');
    expect(codes([{ id: 'integration', section: 'integration', title: 'T', instructions: 'I.', situation: 'S.', integration: { support: 'S.', resources: 'R.', rubric: rubric.map((criterion) => ({ ...criterion, marks: 2 })) },
      questions: [{ id: 'integration-task', kind: 'open', prompt: 'Task.', assessmentGuide: 'Guide.' }] }])).toContain('error:SECTION_STRUCTURE');
    expect(codes([extended({ situation: 'Two groups have some learners.' })])).toContain('error:SITUATION_CHANGED');
  });

  it('flags a short item whose wording no longer has its checked numbers, without changing it', () => {
    const edited = { ...shortItem(hcf('short-q1', 20, 30)), prompt: 'Find the HCF of these two numbers.' };
    const book = workbook([{ id: 'short', section: 'short', title: 'S', instructions: 'Answer.', questions: [edited] }]);
    expect(checkWorkbook(book, HCF_OUTCOME)).toContainEqual(expect.objectContaining({ code: 'ITEM_TEXT_CHANGED', questionId: 'short-q1' }));
    expect(book.activities[0]?.questions[0]?.prompt).toBe('Find the HCF of these two numbers.');
  });

  it('warns about method hints in assessment items but allows them in guided practice', () => {
    const hinted = { ...shortItem(hcf('short-q1', 20, 30)), prompt: 'First find the factors of 20 and 30, then find the HCF.' };
    expect(codes([{ id: 'short', section: 'short', title: 'S', instructions: 'Answer.', questions: [hinted] }])).toContain('warning:METHOD_HINT');
    expect(codes([{ id: 'guided', section: 'guided', title: 'G', instructions: 'Read.', questions: [{ ...hinted, id: 'guided-q1' }] }])).not.toContain('warning:METHOD_HINT');
  });

  it('treats repeated and trivial practice items as errors, but lets linked parts reuse practice data', () => {
    const practice = { id: 'short', section: 'short', title: 'S', instructions: 'Answer.', questions: [shortItem(hcf('short-q1', 20, 30)), shortItem(hcf('short-q2', 20, 30)), shortItem(hcf('short-q3', 18, 18))] } satisfies Activity;
    const result = codes([practice]);
    expect(result).toContain('error:DUPLICATE_QUESTION');
    expect(result).toContain('error:TRIVIAL_QUESTION');
    const shared = { ...practice, questions: [shortItem(hcf('short-q1', 24, 36))] };
    expect(codes([shared, extended()])).not.toContain('error:DUPLICATE_QUESTION');
  });
});

describe('exam wording, notation and marks', () => {
  it('writes short items in NCDC style and keeps every checked number in the wording', () => {
    const item = shortItem(hcf('short-q1', 24, 36));
    expect(item.prompt).toBe('Find the highest common factor (HCF) of 24 and 36.');
    expect(missingFacts(item.prompt, keyNumbers(item))).toEqual([]);
    expect(hasMethodHint(item.prompt)).toBe(false);
  });

  it('writes line equations without 1x or +0 and still accepts the older spelling', () => {
    expect(linearEquationText(1, -1)).toBe('y = x - 1');
    expect(linearEquationText(-1, 0)).toBe('y = -x');
    expect(linearEquationText(2, 3)).toBe('y = 2x + 3');
    const task = { skill: 'line-equation' as const, first: [0, -1] as [number, number], second: [2, 1] as [number, number] };
    expect(mathAnswerMatches(task, 'y = 1x - 1', 'y = x - 1')).toBe(true);
  });

  it('reads numbers with commas and signs, and keys quantities as a multiset', () => {
    expect(numbersInText('Pay 12,000 shillings at −3°C for 2.5 kg.')).toEqual([12000, -3, 2.5]);
    expect(quantityKey('3 bags and 12,000 shillings')).toBe(quantityKey('12000 shillings for 3 bags'));
  });

  it('gives proposed marks by section and names sections in order', () => {
    const item = shortItem(hcf('short-q1', 24, 36));
    expect(questionCriteria(item, 'guided')).toEqual([]);
    expect(questionCriteria(item, 'short').reduce((sum, criterion) => sum + criterion.marks, 0)).toBe(4);
    const activities: Activity[] = [{ id: 'short', section: 'short', title: 'S', instructions: 'A.', questions: [item] }, extended()];
    expect(sectionHeading(activities, 'short')).toBe('Section A: Short-response items');
    expect(sectionHeading(activities, 'extended-1')).toBe('Section B: Item 1');
    expect(activityMarks(extended())).toBe(10);
  });

  it('scores the unit separately and prints the regional-guide notes, with the decision note only on decision parts', () => {
    const item = shortItem(hcf('short-q1', 24, 36));
    const decision = { ...item, prompt: 'Advise Okello whether the offer is enough. Support your advice with calculations.' };
    expect(scoringNotes(item, 'short')).toEqual(['Accept any other correct method.']);
    expect(scoringNotes(decision, 'extended')).toContain('Accept either decision when the reason follows from correct figures.');
    expect(scoringNotes(item, 'guided')).toEqual([]);
    expect(scoringText(item, 'short')).toMatch(/^Proposed scoring \(4 scores\):/);
    expect(scoreText(1)).toBe('1 score');
  });
});
