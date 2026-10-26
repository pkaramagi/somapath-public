import { z } from 'zod';

/**
 * Validation contracts.
 *
 * Schema validation (Zod) and semantic checks (maths, duplicates, provenance)
 * are separate. Semantic checks never change content; they report issues for
 * a human to resolve. Errors block export; warnings need acknowledgement.
 */

export const ISSUE_SEVERITIES = ['error', 'warning'] as const;
export const IssueSeveritySchema = z.enum(ISSUE_SEVERITIES);
export type IssueSeverity = z.infer<typeof IssueSeveritySchema>;

export const ISSUE_CODES = [
  'DUPLICATE_ID',
  'DUPLICATE_QUESTION',
  'TRIVIAL_QUESTION',
  'SECTION_STRUCTURE',
  'SITUATION_CHANGED',
  'ITEM_TEXT_CHANGED',
  'METHOD_HINT',
  'ACTIVITY_COUNT_MISMATCH',
  'OBJECTIVE_MISMATCH',
  'INVALID_BASE_QUESTION',
  'BASE_ANSWER_MISMATCH',
  'QUESTION_TYPE_MISMATCH',
  'INVALID_INTEGER_QUESTION',
  'INTEGER_ANSWER_MISMATCH',
  'INVALID_MATH_TASK',
  'MATH_ANSWER_MISMATCH',
  'MANUAL_ASSESSMENT_REQUIRED',
] as const;
export const IssueCodeSchema = z.enum(ISSUE_CODES);
export type IssueCode = z.infer<typeof IssueCodeSchema>;

export const ValidationIssueSchema = z.strictObject({
  severity: IssueSeveritySchema,
  code: IssueCodeSchema,
  message: z.string().min(1).max(300),
  activityId: z.string().nullable(),
  questionId: z.string().nullable(),
});
export type ValidationIssue = z.infer<typeof ValidationIssueSchema>;

export const ValidationResultSchema = z.strictObject({
  issues: z.array(ValidationIssueSchema),
});
export type ValidationResult = z.infer<typeof ValidationResultSchema>;
