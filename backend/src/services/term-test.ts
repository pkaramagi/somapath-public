import { preparePrintBranding } from './print-branding.ts';
import { randomUUID } from 'node:crypto';
import { checkBlueprint, checkWorkbook, preparedBlueprint, termTestCatalogue, TermTestBlueprintSchema, WorkbookSchema,
  type TermCatalogue, type TermTest, type TermTestBlueprint, type TermTestRequest, type TermTestSettings } from '@somapath/shared';
import type { ExportTermTestRequest } from '@somapath/shared';
import { renderTermTestDocument } from '../adapters/pdf/term-test-document.tsx';
import type { CurriculumRepository } from '../adapters/curriculum/curriculum-repository.ts';
import { ModelClientError, type ModelClient } from '../adapters/model-client/model-client.ts';
import { buildPreparedDraft } from '../content/registry.ts';
import { AppError } from '../errors.ts';

interface Dependencies { curriculum: CurriculumRepository; modelClient: ModelClient }

export async function loadTermTestCatalogue(curriculum: CurriculumRepository, settings: TermTestSettings): Promise<TermCatalogue> {
  const filter = { countryCode: 'UG' as const, stage: 'lower-secondary' as const, includeUnverified: false };
  const [topics, objectives] = await Promise.all([curriculum.listTopics(filter), curriculum.listObjectives(filter)]);
  return termTestCatalogue({ topics: [...topics], objectives: [...objectives] }, settings);
}

/** Every item is prepared and checked; this path never calls the workbook model or common-mistake model. */
export function buildTermTestItems(blueprint: TermTestBlueprint, catalogue: TermCatalogue, settings: TermTestSettings): TermTest['items'] {
  const issues = checkBlueprint(blueprint, catalogue, settings);
  if (issues.length) throw new AppError('INVALID_INPUT', issues.join(' '));
  return blueprint.items.map((item, index) => {
    const outcome = catalogue.objectives.find((candidate) => candidate.id === item.outcomeId);
    if (!outcome) throw new AppError('INVALID_INPUT', 'An outcome is unavailable. Choose another outcome.');
    const context = { objectiveId: outcome.id, objectiveText: outcome.objectiveText, countryCode: outcome.countryCode,
      curriculumId: outcome.curriculumId, gradeOrAgeBand: outcome.gradeOrAgeBand, subject: outcome.subject, topic: outcome.topic,
      audience: 'teacher' as const, difficulty: item.difficulty, language: 'en' as const, promptVersion: 'term_test_prepared_v1', variation: index,
      sections: { guided: 0, short: item.kind === 'short' ? 2 : 0, extended: item.kind === 'extended' ? 1 : 0, integration: false } };
    const draft = buildPreparedDraft(context);
    const activity = draft.activities.find((candidate) => candidate.section === item.kind)
      ?? buildPreparedDraft({ ...context, sections: { guided: 0, short: 2, extended: 0, integration: false } }).activities.find((candidate) => candidate.section === 'short');
    if (!activity) throw new AppError('MODEL_OUTPUT_INVALID', `Item ${index + 1} could not be prepared. Choose another outcome.`);
    // The teaching guide contains a worked example and must not be attached to a test paper.
    const workbook = WorkbookSchema.parse({ title: draft.title, activities: [activity], id: randomUUID(), objectiveId: outcome.id,
      countryCode: outcome.countryCode, audience: 'teacher', difficulty: item.difficulty, language: 'en', provider: 'mock',
      promptVersion: context.promptVersion, generatedAt: new Date().toISOString() });
    const errors = checkWorkbook(workbook, outcome.id).filter((issue) => issue.severity === 'error');
    if (errors.length) throw new AppError('MODEL_OUTPUT_INVALID', `Prepared item ${index + 1} failed studio checks. Choose another outcome.`);
    return { outcomeId: outcome.id, workbook };
  });
}

async function chooseBlueprint(catalogue: TermCatalogue, settings: TermTestSettings, client: ModelClient): Promise<Pick<TermTest, 'blueprint' | 'planningLabel' | 'reasons' | 'model'>> {
  try {
    let model: string | undefined;
    const raw = await client.planTermTest({ catalogue, settings }, { onModel: (value) => { model = value; } });
    const reasons = checkBlueprint(raw, catalogue, settings);
    if (reasons.length) return { blueprint: preparedBlueprint(catalogue, settings), planningLabel: 'Prepared blueprint', reasons };
    return { ...(model && client.provider === 'meta' ? { model } : {}), blueprint: TermTestBlueprintSchema.parse(raw), planningLabel: client.provider === 'meta' ? 'Muse planned this paper' : 'Demo prepared blueprint', reasons: [] };
  } catch (error) {
    if (!(error instanceof ModelClientError)) throw error;
    if (['malformed', 'refused', 'truncated'].includes(error.kind)) return { blueprint: preparedBlueprint(catalogue, settings), planningLabel: 'Prepared blueprint',
      reasons: [`Muse returned an unusable blueprint (${error.kind}). The prepared blueprint was used; no rejected text was kept.`] };
    if (error.kind === 'timeout') throw new AppError('MODEL_TIMEOUT', 'Planning took too long. Your edits are safe; try again.');
    if (error.kind === 'rate_limited') throw new AppError('RATE_LIMITED', 'Muse is busy. Wait a little and try again.', error.retryAfterSeconds ?? 60);
    throw new AppError('MODEL_UNAVAILABLE', 'Muse could not plan the test. Your edits are safe. Check the service or use demo mode.');
  }
}

export async function buildTermTest(request: TermTestRequest, deps: Dependencies): Promise<TermTest> {
  const { provider: _provider, blueprint: edited, ...settings } = request;
  const catalogue = await loadTermTestCatalogue(deps.curriculum, settings);
  if (!catalogue.objectives.length) throw new AppError('INVALID_INPUT', 'No verified practice outcomes are available for this class and term.');
  const result = edited ? { blueprint: edited, planningLabel: 'Teacher-edited blueprint' as const, reasons: [] } : await chooseBlueprint(catalogue, settings, deps.modelClient);
  return { settings, ...result, provider: deps.modelClient.provider, items: buildTermTestItems(result.blueprint, catalogue, settings) };
}

/** Export receives only a blueprint: content and solutions are rebuilt from the server catalogue, never from browser prose. */
export async function exportTermTest(request: ExportTermTestRequest, curriculum: CurriculumRepository): Promise<Buffer> {
  const catalogue = await loadTermTestCatalogue(curriculum, request.settings);
  const items = buildTermTestItems(request.blueprint, catalogue, request.settings);
  const branding = await preparePrintBranding(request.branding);
  return renderTermTestDocument({ ...request, items, reasons: [] }, request.kind, catalogue, branding);
}
