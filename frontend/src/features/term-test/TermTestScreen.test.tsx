// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { preparedBlueprint, type TermTest, type TermTestRequest, type TermTestSettings } from '@somapath/shared';
import * as api from '../../lib/api/index.ts';
import { fixtureCatalogue, makeWorkbook } from '../workbook/workbook-fixture.test-data.ts';
import { TermTestScreen } from './TermTestScreen.tsx';

vi.mock('../../lib/api/index.ts', async (original) => ({ ...await original<typeof import('../../lib/api/index.ts')>(), buildTermTest: vi.fn(), exportTermTest: vi.fn(), downloadBlob: vi.fn() }));
const catalogue = fixtureCatalogue();
const settings: TermTestSettings = { subject: 'Mathematics', gradeOrAgeBand: 'Senior 1', term: 1, itemCount: 3, durationMinutes: 90 };
/** Obviously fake UI shell only. Mathematical build/answer correctness is exercised in the backend tests. */
function fakeTest(input?: TermTestRequest): TermTest {
  const blueprint = input?.blueprint ?? preparedBlueprint(catalogue, settings);
  return { settings: { ...settings, itemCount: blueprint.items.length }, blueprint: { ...blueprint, items: blueprint.items.map((item) => ({ ...item, reason: 'FAKE test reason.' })) },
    provider: 'mock', planningLabel: input?.blueprint ? 'Teacher-edited blueprint' : 'Demo prepared blueprint', reasons: [],
    items: blueprint.items.map((item) => ({ outcomeId: item.outcomeId,
      workbook: { ...makeWorkbook(), title: 'FAKE UI fixture', objectiveId: item.outcomeId, guide: undefined,
        activities: makeWorkbook().activities.filter((activity) => activity.section === 'extended') } })) };
}
beforeEach(() => {
  sessionStorage.clear(); vi.resetAllMocks(); window.scrollTo = vi.fn();
  vi.mocked(api.buildTermTest).mockImplementation(async (input) => fakeTest(input));
  vi.mocked(api.exportTermTest).mockResolvedValue(new Blob(['%PDF-FAKE'], { type: 'application/pdf' }));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('checks score, swap and remove edits, retains them after a failed request and an additional edit, then gates separate downloads', async () => {
  render(<TermTestScreen catalogue={catalogue} provider="mock" onBack={vi.fn()} confirm={vi.fn().mockResolvedValue(true)} />);
  fireEvent.click(screen.getByRole('button', { name: 'Plan term test' }));
  await screen.findByText('Blueprint checks passed.');
  const scores = screen.getByLabelText('Scores for item 1 (5–40)');
  fireEvent.change(scores, { target: { value: '0' } }); expect(screen.getByText('Blueprint checks failed.')).toBeTruthy();
  fireEvent.change(scores, { target: { value: '25' } }); expect(screen.getByText('Blueprint checks passed.')).toBeTruthy();
  const plan = preparedBlueprint(catalogue, settings);
  fireEvent.change(screen.getByLabelText('Outcome for item 2'), { target: { value: plan.items[0]?.outcomeId } });
  expect(screen.getByText('Blueprint checks failed.')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Outcome for item 2'), { target: { value: plan.items[1]?.outcomeId } });
  expect(screen.getByText('Blueprint checks passed.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Remove item 3' }));
  expect(screen.queryByLabelText('Scores for item 3 (5–40)')).toBeNull(); expect(screen.getByText('Blueprint checks passed.')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: '1. Settings' }));
  vi.mocked(api.buildTermTest).mockRejectedValueOnce(new Error('FAKE failed request'));
  fireEvent.click(screen.getByRole('button', { name: 'Plan term test' }));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button', { name: '2. Blueprint' }));
  expect((screen.getByLabelText('Scores for item 1 (5–40)') as HTMLInputElement).value).toBe('25');
  fireEvent.change(screen.getByLabelText('Scores for item 1 (5–40)'), { target: { value: '30' } });
  expect((screen.getByLabelText('Scores for item 1 (5–40)') as HTMLInputElement).value).toBe('30');
  fireEvent.click(screen.getByRole('button', { name: 'Build and review test' }));
  await screen.findByRole('heading', { name: 'Review the test' });
  expect(api.buildTermTest).toHaveBeenLastCalledWith(expect.objectContaining({ itemCount: 2, blueprint: expect.objectContaining({ total: 50 }) }), expect.any(AbortSignal));
  expect(screen.queryByText('Answer:', { exact: true })).toBeNull();
  fireEvent.click(screen.getByLabelText('Show answers and worked solutions'));
  expect(screen.getAllByText('Answer:', { exact: true }).length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('button', { name: 'Continue to export' }));
  const student = screen.getByRole('button', { name: 'Download student paper' });
  expect(student.hasAttribute('disabled')).toBe(true);
  fireEvent.click(screen.getByLabelText('I have reviewed the items, worked solutions, scores and curriculum coverage.'));
  fireEvent.click(student); await screen.findByText('Student paper downloaded.');
  expect(api.exportTermTest).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'student', reviewed: true }), expect.any(AbortSignal));
  fireEvent.click(screen.getByRole('button', { name: 'Download scoring guide' })); await screen.findByText('Scoring guide downloaded.');
  expect(api.exportTermTest).toHaveBeenLastCalledWith(expect.objectContaining({ kind: 'scoring-guide', reviewed: true }), expect.any(AbortSignal));
  fireEvent.click(screen.getByRole('button', { name: '2. Blueprint' }));
  fireEvent.change(screen.getByLabelText('Scores for item 1 (5–40)'), { target: { value: '31' } });
  expect(screen.getByRole('button', { name: '4. Export' }).hasAttribute('disabled')).toBe(true);
}, 15_000);

it('offers a rejected-output fallback without replacing earlier edits until acceptance', async () => {
  render(<TermTestScreen catalogue={catalogue} provider="mock" onBack={vi.fn()} confirm={vi.fn().mockResolvedValue(true)} />);
  fireEvent.click(screen.getByRole('button', { name: 'Plan term test' }));
  await screen.findByText('Blueprint checks passed.');
  fireEvent.change(screen.getByLabelText('Scores for item 1 (5–40)'), { target: { value: '27' } });
  fireEvent.click(screen.getByRole('button', { name: '1. Settings' }));
  vi.mocked(api.buildTermTest).mockResolvedValueOnce({ ...fakeTest(), planningLabel: 'Prepared blueprint', reasons: ['FAKE rejection reason.'] });
  fireEvent.click(screen.getByRole('button', { name: 'Plan term test' }));
  const accept = await screen.findByRole('button', { name: 'Use prepared blueprint' });
  fireEvent.click(screen.getByRole('button', { name: '2. Blueprint' }));
  expect((screen.getByLabelText('Scores for item 1 (5–40)') as HTMLInputElement).value).toBe('27');
  fireEvent.click(accept);
  expect((screen.getByLabelText('Scores for item 1 (5–40)') as HTMLInputElement).value).toBe('20');
});
