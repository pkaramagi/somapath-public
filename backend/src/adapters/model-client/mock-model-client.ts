import { preparedLessonPlan } from '@somapath/shared';
import type { ModelClient } from './model-client.ts';
import { demoReview } from './muse-prompts.ts';
import { preparedTermPlan } from '@somapath/shared';
import { preparedBlueprint } from '@somapath/shared';

/** Deterministic, explicitly labelled practice; no provider key or network. */
export function createMockModelClient(): ModelClient {
  return {
    provider: 'mock',
    async draftLessonPlan(workbook) { return preparedLessonPlan(workbook); },
    async planTerm(input) { return preparedTermPlan(input.catalogue, input.settings); },
    async planTermTest(input) { return preparedBlueprint(input.catalogue, input.settings); },
    async generateWorkbookDraft(input) {
      return {
        provider: 'mock', raw: input.preparedDraft,
        meta: { model: 'prepared-sections-v5', durationMs: 0 },
      };
    },
    async generateZambiaEcePack() {
      return {
        provider: 'mock',
        raw: null,
        meta: { model: 'prepared-zambia-ece-v1', durationMs: 0, demo: true },
      };
    },
    // Demo mode cannot read the page: it returns a clearly labelled example mapping.
    async analysePaper(input) {
      const pick = (fragment: string) => input.candidates.find((candidate) => candidate.id.includes(fragment))?.id ?? null;
      return { provider: 'mock', demo: true, durationMs: 0, items: [
        { label: '1', summary: 'Example only: write a number shown on an abacus in base eight.', outcomeId: pick('NB-001'), confidence: 'high', reason: 'Demo mapping; the uploaded page was not read.' },
        { label: '2', summary: 'Example only: draw an arrow diagram for mountains and countries, then give the domain and range.', outcomeId: pick('MAP-B'), confidence: 'high', reason: 'Demo mapping; the uploaded page was not read.' },
        { label: '3', summary: 'Example only: find the width of a rectangular garden from its area and length.', outcomeId: pick('LA-D'), confidence: 'medium', reason: 'Demo mapping; the uploaded page was not read.' },
      ] };
    },
    async reviewWording(input) {
      return { provider: 'mock', demo: true, durationMs: 0, issues: demoReview(input) };
    },
  };
}
