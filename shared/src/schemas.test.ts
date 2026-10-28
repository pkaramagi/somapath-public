import { describe, expect, it } from 'vitest';
import { EducationStageSchema, ListObjectivesResponseSchema, ObjectiveSchema } from './curriculum.ts';
import { GenerateWorkbookRequestSchema, QuestionSchema } from './workbook.ts';

const baseObjective = {
  id: 'UG-ECD-MATH-001',
  curriculumId: 'ug-ecd-learning-framework',
  countryCode: 'UG',
  educationStage: 'early-childhood',
  gradeOrAgeBand: 'Ages 4–5',
  subject: 'Mathematics',
  topic: 'Counting',
  objectiveText: 'Exact wording goes here.',
  source: { title: 'Learning Framework for ECD', url: null, pageOrSection: 'p. 12' },
  notes: null,
} as const;

describe('ObjectiveSchema', () => {
  it('keeps older catalogues readable without inventing hierarchy records', () => {
    const parsed = ListObjectivesResponseSchema.parse({ objectives: [], includesUnverified: false });
    expect(parsed.topics).toEqual([]); expect(parsed.themes).toEqual([]);
  });
  it('accepts a lower-secondary objective without changing its country-specific class label', () => {
    const objective = ObjectiveSchema.parse({
      ...baseObjective,
      id: 'UG-LS-MATH-2019-S1-T1-NB-001',
      curriculumId: 'ug-lower-secondary-mathematics-2019',
      educationStage: 'lower-secondary',
      gradeOrAgeBand: 'Senior 1',
      verification: { status: 'unverified', reason: 'Schema fixture, not a curriculum record' },
    });

    expect(objective.educationStage).toBe('lower-secondary');
    expect(objective.gradeOrAgeBand).toBe('Senior 1');
  });

  it('accepts a verified objective that records its verification date', () => {
    const result = ObjectiveSchema.safeParse({
      ...baseObjective,
      verification: { status: 'verified', verifiedOn: '2026-10-26' },
    });
    expect(result.success).toBe(true);
  });

  it('rejects a verified objective without a verification date', () => {
    const result = ObjectiveSchema.safeParse({ ...baseObjective, verification: { status: 'verified' } });
    expect(result.success).toBe(false);
  });

  it('rejects unknown properties so model or file typos cannot slip through', () => {
    const result = ObjectiveSchema.safeParse({
      ...baseObjective,
      verification: { status: 'unverified', reason: 'Not checked yet' },
      approvedByMinistry: true,
    });
    expect(result.success).toBe(false);
  });
});

describe('EducationStageSchema', () => {
  it('rejects a generic secondary label that loses the curriculum stage', () => {
    expect(EducationStageSchema.safeParse('secondary').success).toBe(false);
  });
});

describe('QuestionSchema', () => {
  it('rejects an arithmetic question with a fractional operand', () => {
    const result = QuestionSchema.safeParse({
      id: 'q1',
      kind: 'arithmetic',
      prompt: '2.5 + 1 = ?',
      operandA: 2.5,
      operation: 'addition',
      operandB: 1,
      expectedAnswer: 3.5,
    });
    expect(result.success).toBe(false);
  });
});

describe('focused difficulty adjustment', () => {
  const request = { objectiveId: 'UG-LS-MATH-2019-S1-T1-NB-002', audience: 'teacher',
    sections: { guided: 2, short: 4, extended: 1, integration: false }, difficulty: 'medium', language: 'en' };
  it('requires focus for either adjustment and rejects unknown adjustments', () => {
    for (const adjust of ['easier', 'harder']) {
      expect(GenerateWorkbookRequestSchema.safeParse({ ...request, adjust }).success).toBe(false);
      expect(GenerateWorkbookRequestSchema.safeParse({ ...request, adjust, focus: 'extended-1' }).success).toBe(true);
    }
    expect(GenerateWorkbookRequestSchema.safeParse({ ...request, adjust: 'other', focus: 'extended-1' }).success).toBe(false);
  });
});
