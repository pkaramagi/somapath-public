import { checkTermPlan, keepPreparedWording, preparedTermPlan, termCatalogue, termSettingsIssues, TermPlanSchema,
  type PlanTermRequest, type TermPlanResponse } from '@somapath/shared';
import type { CurriculumRepository } from '../adapters/curriculum/curriculum-repository.ts';
import { ModelClientError, type ModelClient } from '../adapters/model-client/model-client.ts';
import { AppError } from '../errors.ts';

interface Dependencies { curriculum: CurriculumRepository; modelClient: ModelClient }

export async function planTerm(request: PlanTermRequest, deps: Dependencies): Promise<TermPlanResponse> {
  const { provider: _provider, ...settings } = request;
  const filter = { countryCode: 'UG' as const, stage: 'lower-secondary' as const, includeUnverified: false };
  const [topics, objectives] = await Promise.all([deps.curriculum.listTopics(filter), deps.curriculum.listObjectives(filter)]);
  const catalogue = termCatalogue({ topics: [...topics], objectives: [...objectives] }, settings);
  const issues = termSettingsIssues(catalogue, settings);
  if (issues.length) throw new AppError('INVALID_INPUT', issues.join(' '));
  try {
    let model: string | undefined;
    const raw = await deps.modelClient.planTerm({ catalogue, settings }, { onModel: (value) => { model = value; } });
    const parsed = TermPlanSchema.safeParse(raw);
    // A lesson line that breaks a wording rule keeps the prepared wording; structure problems still reject the plan.
    const { plan: candidate, kept } = parsed.success ? keepPreparedWording(parsed.data, catalogue, settings) : { plan: raw, kept: [] };
    const reasons = checkTermPlan(candidate, catalogue, settings);
    if (reasons.length) return { settings, provider: deps.modelClient.provider, label: 'Prepared plan', reasons,
      plan: preparedTermPlan(catalogue, settings) };
    return { settings, provider: deps.modelClient.provider, label: deps.modelClient.provider === 'mock' ? 'Demo prepared plan' : 'Muse draft',
      ...(model && deps.modelClient.provider === 'meta' ? { model } : {}), reasons: [], ...(kept.length ? { kept } : {}), plan: TermPlanSchema.parse(candidate) };
  } catch (error) {
    if (!(error instanceof ModelClientError)) throw error;
    if (['malformed', 'refused', 'truncated'].includes(error.kind)) return { settings, provider: deps.modelClient.provider,
      label: 'Prepared plan', reasons: [`Muse did not return a usable plan (${error.kind}). No model text was used.`], plan: preparedTermPlan(catalogue, settings) };
    if (error.kind === 'rate_limited') throw new AppError('RATE_LIMITED', 'Muse is busy. Wait a little and try again.', error.retryAfterSeconds ?? 60);
    if (error.kind === 'timeout') throw new AppError('MODEL_TIMEOUT', 'Planning took too long. Your edits are safe. Try again.');
    throw new AppError('MODEL_UNAVAILABLE', 'Muse could not draft the plan. Your edits are safe. Try demo mode or check the service.');
  }
}
