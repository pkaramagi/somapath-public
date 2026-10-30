import { preparePrintBranding } from './print-branding.ts';
import type { PrintBranding } from '@somapath/shared';
import { renderLessonPlan } from '../adapters/pdf/lesson-plan-document.tsx';
import { LessonPlanSchema, checkLessonPlan, preparedLessonPlan, type Workbook, checkWorkbook, type LessonResponse } from '@somapath/shared';
import { ModelClientError, type ModelClient } from '../adapters/model-client/model-client.ts';
import type { CurriculumRepository } from '../adapters/curriculum/curriculum-repository.ts';
import { AppError } from '../errors.ts';

export async function lessonObjective(workbook: Workbook, curriculum: CurriculumRepository) {
  const objective = await curriculum.findObjective(workbook.objectiveId);
  if (!objective || objective.countryCode !== 'UG' || workbook.countryCode !== 'UG' || objective.verification.status !== 'verified') throw new AppError('INVALID_INPUT', 'Choose a verified Uganda outcome.');
  return objective;
}
export async function draftLessonPlan(workbook: Workbook, deps: { curriculum: CurriculumRepository; modelClient: ModelClient }): Promise<LessonResponse> {
  const objective = await lessonObjective(workbook, deps.curriculum);
  const prepared = preparedLessonPlan(workbook);
  if (deps.modelClient.provider === 'mock') return { plan: prepared, demo: true, kept: [], outcome: objective.objectiveText };
  let raw: unknown;
  try { raw = await deps.modelClient.draftLessonPlan(workbook); }
  catch (error) {
    // An unusable reply keeps the prepared plan, labelled; a service failure is an error the teacher can retry.
    if (error instanceof ModelClientError && ['malformed', 'refused', 'truncated'].includes(error.kind)) return { plan: prepared, demo: false,
      outcome: objective.objectiveText, kept: [{ field: 'all', reason: `Muse did not return a usable lesson plan (${error.kind}); prepared text kept.` }] };
    if (error instanceof ModelClientError && error.kind === 'timeout') throw new AppError('MODEL_TIMEOUT', 'The lesson plan took too long. Your workbook is safe; try again.');
    throw new AppError('MODEL_UNAVAILABLE', 'The lesson plan could not be drafted. Your workbook is safe; try again.', undefined,
      error instanceof ModelClientError ? error.kind : 'unexpected');
  }
  const parsed = LessonPlanSchema.safeParse(raw);
  if (!parsed.success) return { plan: prepared, demo: false, outcome: objective.objectiveText,
    kept: [{ field: 'all', reason: 'Muse returned an invalid lesson-plan structure; prepared text kept.' }] };
  const kept = checkLessonPlan(parsed.data, workbook);
  const failed = (field: string) => kept.some((issue) => issue.field === field);
  const plan: typeof prepared = { stages: prepared.stages.map((stage, i) => failed(`stages.${i}`) ? stage : parsed.data.stages[i]) as typeof prepared.stages,
    materials: parsed.data.materials.map((line, i) => failed(`materials.${i}`) ? prepared.materials[i] ?? prepared.materials[0] ?? 'Paper and writing materials' : line),
    differentiation: { support: failed('differentiation.support') ? prepared.differentiation.support : parsed.data.differentiation.support,
      earlyFinishers: failed('differentiation.earlyFinishers') ? prepared.differentiation.earlyFinishers : parsed.data.differentiation.earlyFinishers } };
  return { plan, kept, demo: false, outcome: objective.objectiveText };
}

export async function exportLessonPlan(workbook: Workbook, plan: LessonResponse['plan'], reviewed: boolean, curriculum: CurriculumRepository, printBranding?: PrintBranding) {
  const objective = await lessonObjective(workbook, curriculum);
  if (checkWorkbook(workbook, objective.id).some((issue) => issue.severity === 'error')) throw new AppError('INVALID_INPUT', 'Fix the workbook checks first.');
  const prepared = preparedLessonPlan(workbook);
  // Prepared passages are derived directly from the workbook; changed passages must pass all text checks.
  const issues = checkLessonPlan(plan, workbook).filter((issue) => {
    const [root, key] = issue.field.split('.');
    if (root === 'stages') return plan.stages[Number(key)]?.text !== prepared.stages[Number(key)]?.text;
    if (root === 'materials') return plan.materials[Number(key)] !== prepared.materials[Number(key)];
    return key === 'support' ? plan.differentiation.support !== prepared.differentiation.support : plan.differentiation.earlyFinishers !== prepared.differentiation.earlyFinishers;
  });
  if (issues.length) throw new AppError('INVALID_INPUT', issues[0]?.reason ?? 'Check the lesson plan.');
  const branding = await preparePrintBranding(printBranding);
  try { return await renderLessonPlan({ plan, demo: workbook.provider === 'mock', kept: [], outcome: objective.objectiveText }, objective, reviewed, branding); }
  catch { throw new AppError('EXPORT_FAILED', 'The lesson plan PDF could not be prepared. Your edits are safe; try again.'); }
}
