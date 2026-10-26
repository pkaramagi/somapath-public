// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import App from './App.tsx';
import * as api from './lib/api/index.ts';
import { fixtureObjective, fixtureIntegerObjective, allFixtureObjectives, fixtureCatalogue, makeWorkbook, makeIntegerWorkbook } from './features/workbook/workbook-fixture.test-data.ts';

vi.mock('./lib/api/index.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('./lib/api/index.ts')>(),
  getHealth: vi.fn(), listObjectives: vi.fn(), generateDraft: vi.fn(), exportPdf: vi.fn(), downloadBlob: vi.fn(),
}));
function first<T>(values: T[]): T {
  const value = values[0];
  if (value === undefined) throw new Error('Expected at least one matching element.');
  return value;
}
function chooseTopic(title: string) {
  const option = screen.getByRole('option', { name: title }) as HTMLOptionElement;
  fireEvent.change(screen.getByLabelText('Topic'), { target: { value: option.value } });
}
async function openDraft() {
  render(<App />);
  const generate = screen.getByRole('button', { name: 'Generate draft' });
  await waitFor(() => expect(generate).toHaveProperty('disabled', false));
  fireEvent.click(generate);
  await screen.findByRole('heading', { name: "Mama Mary's mango stall." });
}
beforeEach(() => {
  sessionStorage.clear(); vi.resetAllMocks();
  vi.spyOn(window, 'confirm').mockReturnValue(true);
  Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: vi.fn() });
  vi.mocked(api.listObjectives).mockResolvedValue(fixtureCatalogue([fixtureObjective]));
  vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'mock', promptVersion: 'test' });
  vi.mocked(api.generateDraft).mockResolvedValue({ workbook: makeWorkbook(), validation: { issues: [] },
    generation: { provider: 'mock', model: 'demo', durationMs: 0, promptVersion: 'test' } });
  vi.mocked(api.exportPdf).mockResolvedValue(new Blob(['%PDF-test'], { type: 'application/pdf' }));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('SomaPath studio', () => {
  it('groups topics by source-backed theme and shows the topic competency and source discrepancy', async () => {
    vi.mocked(api.listObjectives).mockResolvedValue(fixtureCatalogue());
    render(<App />);
    await screen.findByLabelText('Theme');
    expect(screen.getByText('The learner uses decimal place value to develop understanding of numbers written in other bases.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Term'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Theme'), { target: { value: 'UG-LS-MATH-2019-THEME-ALGEBRA' } });
    expect(screen.getByLabelText('Topic').querySelectorAll('option')).toHaveLength(2);
    chooseTopic('Algebra 1');
    expect(screen.getByText('The learner forms and uses simple algebraic expressions.')).toBeTruthy();
    const difference = screen.getByText('Source labels differ').closest('details');
    expect(difference?.textContent).toContain('Patterns and Algebra');
    expect(difference?.textContent).toContain('Geometry and Measures');
    expect(difference?.textContent).toContain('PDF p. 28');
    expect(screen.getByText('evaluate algebraic expressions by substituting numerical values. (u s)')).toBeTruthy();
  });

  it('preserves draft edits and the current view when a term change is cancelled', async () => {
    vi.mocked(api.listObjectives).mockResolvedValue(fixtureCatalogue());
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    fireEvent.click(first(screen.getAllByRole('button', { name: /^Edit$/ })));
    fireEvent.change(screen.getByLabelText('Activity title'), { target: { value: 'Keep my draft and its theme' } });
    vi.mocked(window.confirm).mockReturnValue(false);
    fireEvent.change(screen.getByLabelText('Term'), { target: { value: '3' } });
    expect(screen.getByLabelText('Term')).toHaveProperty('value', '1');
    expect(screen.getByLabelText('Theme')).toHaveProperty('value', 'UG-LS-MATH-2019-THEME-NUMBERS');
    expect(screen.getByLabelText('Activity title')).toHaveProperty('value', 'Keep my draft and its theme');
  });

  it('shows accessible loading skeletons until a checked draft is returned', async () => {
    let complete: ((value: Awaited<ReturnType<typeof api.generateDraft>>) => void) | undefined;
    vi.mocked(api.generateDraft).mockImplementationOnce(() => new Promise((resolve) => { complete = resolve; }));
    render(<App />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Generate draft' })).toHaveProperty('disabled', false));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    expect(screen.getByRole('region', { name: 'Loading workbook content' }).getAttribute('aria-busy')).toBe('true');
    expect(screen.getByText(/Your current draft is kept/)).toBeTruthy();
    await act(async () => { complete?.({ workbook: makeWorkbook(), validation: { issues: [] }, generation: { provider: 'mock', model: 'prepared', durationMs: 0, promptVersion: 'test' } }); });
    await screen.findByRole('heading', { name: "Mama Mary's mango stall." });
    expect(screen.queryByRole('region', { name: 'Loading workbook content' })).toBeNull();
  });

  it('shows a skeleton only for a regenerating activity and restores its edits after failure', async () => {
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    fireEvent.click(first(screen.getAllByRole('button', { name: /^Edit$/ })));
    fireEvent.change(screen.getByLabelText('Activity title'), { target: { value: 'My saved story in Kalangala' } });
    fireEvent.click(screen.getByRole('button', { name: 'Finish editing' }));
    let fail: ((error: Error) => void) | undefined;
    vi.mocked(api.generateDraft).mockImplementationOnce(() => new Promise((_resolve, reject) => { fail = reject; }));
    fireEvent.click(first(screen.getAllByRole('button', { name: 'Regenerate this activity' })));
    expect(screen.getByRole('region', { name: 'Loading replacement activity' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Regenerate this activity' })).toHaveLength(1);
    await act(async () => { fail?.(new Error('The service is busy. Your edits are safe.')); });
    await screen.findByRole('heading', { name: 'My saved story in Kalangala' });
    expect(screen.queryByRole('region', { name: 'Loading replacement activity' })).toBeNull();
  });

  it('lists all 14 syllabus topics, shows partial coverage and selects the correct term', async () => {
    vi.mocked(api.listObjectives).mockResolvedValue(fixtureCatalogue(allFixtureObjectives));
    render(<App />);
    await screen.findByText(/14 S1 topics/);
    expect(screen.getByLabelText('Topic').querySelectorAll('option')).toHaveLength(4);
    fireEvent.change(screen.getByLabelText('Term'), { target: { value: '3' } }); chooseTopic('Business arithmetic');
    expect(screen.getByLabelText('Term')).toHaveProperty('value', '3');
    expect(screen.getByText(/3 of 3 syllabus outcomes/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Term'), { target: { value: '1' } }); chooseTopic('Fractions, Percentages and Decimals');
    expect(screen.getByText(/4 of 10 syllabus outcomes/)).toBeTruthy();
    expect(screen.getByText('work out problems from real life situations. (u, s)')).toBeTruthy();
  });

  it('labels live practice and its prepared guide separately, then preserves the label after restoration', async () => {
    vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'meta', promptVersion: 'test' });
    const workbook = { ...makeWorkbook(), provider: 'meta' as const };
    vi.mocked(api.generateDraft).mockResolvedValue({ workbook, validation: { issues: [] },
      generation: { provider: 'meta', model: 'muse-spark-1.3', durationMs: 10, promptVersion: 'test' } });
    await openDraft();
    expect(screen.getByText('AI practice draft')).toBeTruthy();
    expect(screen.getByText('Prepared learning guide')).toBeTruthy();
    expect(screen.queryByText('Demo content')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    expect(screen.getAllByText('AI practice draft')).toHaveLength(3);
    cleanup();
    render(<App />);
    await screen.findByRole('heading', { name: "Mama Mary's mango stall." });
    expect(screen.getByText('AI practice draft')).toBeTruthy();
  });

  it('keeps a saved demo labelled as demo when the next generation uses live AI', async () => {
    await openDraft();
    cleanup();
    vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'meta', promptVersion: 'test' });
    render(<App />);
    await screen.findByText(/Meta writes clear everyday scenarios around checked questions/);
    expect(screen.getByText('Demo content')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    fireEvent.click(first(screen.getAllByRole('button', { name: 'Regenerate this activity' })));
    expect(await screen.findByText(/generation mode has changed/)).toBeTruthy();
    expect(api.generateDraft).toHaveBeenCalledTimes(1);
  });

  it('allows checking provider status again after a connection failure', async () => {
    vi.mocked(api.getHealth).mockRejectedValueOnce(new Error('Generation service unavailable.'));
    render(<App />);
    await screen.findByText('Generation service unavailable.');
    expect(screen.getByRole('button', { name: 'Generate draft' })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: 'Check generation service' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Generate draft' })).toHaveProperty('disabled', false));
  });

  it('shows a real-world story, exact source wording and a persistent demo label', async () => {
    await openDraft();
    expect(screen.getByText(fixtureObjective.objectiveText)).toBeTruthy();
    expect(screen.getAllByText(/Nakasero Market/).length).toBeGreaterThan(0);
    expect(screen.getByText('Demo content')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Download student workbook' })).toHaveProperty('disabled', true);
  });

  it('flags a wrong edited answer and requires review again before downloading', async () => {
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    fireEvent.click(first(screen.getAllByRole('button', { name: /^Edit$/ })));
    const title = screen.getByLabelText('Activity title');
    fireEvent.change(title, { target: { value: "Mama Mary's busy market day" } });
    const answer = screen.getByLabelText('Expected answer');
    fireEvent.change(answer, { target: { value: '999' } });
    expect(screen.getAllByRole('alert').some((alert) => alert.textContent?.includes('The answer should be 18'))).toBe(true);
    const review = screen.getByRole('checkbox', { name: /I have reviewed/ });
    expect(review).toHaveProperty('disabled', true);
    fireEvent.change(answer, { target: { value: '18' } });
    expect(review).toHaveProperty('disabled', false);
    fireEvent.click(screen.getByRole('button', { name: 'Finish editing' }));
    fireEvent.click(review);
    fireEvent.click(screen.getByRole('button', { name: 'Download student workbook' }));
    await waitFor(() => expect(api.exportPdf).toHaveBeenCalledWith(expect.objectContaining({
      activities: expect.arrayContaining([expect.objectContaining({ title: "Mama Mary's busy market day" })]),
    }), 'student', expect.anything()));
    expect(api.downloadBlob).toHaveBeenCalled();
    fireEvent.click(first(screen.getAllByRole('button', { name: /^Edit$/ })));
    fireEvent.change(screen.getByLabelText('Activity title'), { target: { value: 'Another edit' } });
    expect(review).toHaveProperty('checked', false);
    expect(screen.getByRole('button', { name: 'Download student workbook' })).toHaveProperty('disabled', true);
  });

  it('keeps edits after a failed generation and restores them after reopening', async () => {
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    fireEvent.click(first(screen.getAllByRole('button', { name: /^Edit$/ })));
    fireEvent.change(screen.getByLabelText('Activity title'), { target: { value: 'My saved market story' } });
    fireEvent.click(screen.getByRole('button', { name: 'Finish editing' }));
    vi.mocked(api.generateDraft).mockRejectedValueOnce(new Error('The connection was interrupted. Your work is safe.'));
    fireEvent.click(screen.getByRole('button', { name: 'Generate a new draft' }));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    expect(screen.getByRole('heading', { name: 'My saved market story' })).toBeTruthy();
    cleanup(); render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    expect(screen.getByRole('heading', { name: 'My saved market story' })).toBeTruthy();
  });

  it('recovers from a curriculum-loading error', async () => {
    vi.mocked(api.listObjectives).mockRejectedValueOnce(new Error('The curriculum could not be loaded.'));
    render(<App />);
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Generate draft' })).toHaveProperty('disabled', false));
  });

  it('switches to integer stories, checks signs, and restores the selected topic', async () => {
    vi.mocked(api.listObjectives).mockResolvedValue(fixtureCatalogue([fixtureObjective, fixtureIntegerObjective]));
    vi.mocked(api.generateDraft).mockResolvedValue({ workbook: makeIntegerWorkbook(), validation: { issues: [] },
      generation: { provider: 'mock', model: 'demo', durationMs: 0, promptVersion: 'test' } });
    render(<App />);
    await screen.findByRole('combobox', { name: 'Topic' });
    chooseTopic('Working with Integers');
    expect(screen.getByRole('combobox', { name: 'Learning outcome' })).toHaveProperty('value', fixtureIntegerObjective.id);
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    await screen.findByRole('heading', { name: "Mama Mary's basket bill." });
    expect(screen.getByRole('img', { name: /Number line from -2000 to 2000/ })).toBeTruthy();
    expect(screen.getByText(fixtureIntegerObjective.objectiveText)).toBeTruthy();
    expect(screen.queryByText('The small 5 tells us the base.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    fireEvent.click(first(screen.getAllByRole('button', { name: /^Edit$/ })));
    const answer = screen.getByLabelText('Expected answer');
    fireEvent.change(answer, { target: { value: '4000' } });
    expect(screen.getAllByRole('alert').some((alert) => alert.textContent?.includes('The answer should be -4000'))).toBe(true);
    expect(screen.getByRole('checkbox', { name: /I have reviewed/ })).toHaveProperty('disabled', true);
    fireEvent.change(answer, { target: { value: '-4000' } });
    fireEvent.click(screen.getByRole('button', { name: 'Finish editing' }));
    fireEvent.click(screen.getByRole('checkbox', { name: /I have reviewed/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Download student workbook' }));
    await waitFor(() => expect(api.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), expect.stringContaining('positive-and-negative-numbers')));
    cleanup(); render(<App />);
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Topic' })).toHaveProperty('value', 'UG-LS-MATH-2019-S1-TOPIC-INT'));
    expect(screen.getByRole('heading', { name: "Mama Mary's basket bill." })).toBeTruthy();
  });

  it('keeps edits and the current topic when a topic change is cancelled', async () => {
    vi.mocked(api.listObjectives).mockResolvedValue(fixtureCatalogue([fixtureObjective, fixtureIntegerObjective]));
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: /Practice & edit/ }));
    fireEvent.click(first(screen.getAllByRole('button', { name: /^Edit$/ })));
    fireEvent.change(screen.getByLabelText('Activity title'), { target: { value: 'Keep my market story' } });
    vi.mocked(window.confirm).mockReturnValue(false);
    chooseTopic('Working with Integers');
    expect(screen.getByRole('combobox', { name: 'Topic' })).toHaveProperty('value', 'UG-LS-MATH-2019-S1-TOPIC-NB');
    expect(screen.getByLabelText('Activity title')).toHaveProperty('value', 'Keep my market story');
  });
});
