// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App.tsx';
import * as api from './lib/api/index.ts';
import { STORAGE_KEY } from './features/workbook/session.ts';
import { fixtureCatalogue, makeWorkbook } from './features/workbook/workbook-fixture.test-data.ts';

vi.mock('./lib/api/index.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('./lib/api/index.ts')>(),
  getHealth: vi.fn(), listObjectives: vi.fn(), generateDraft: vi.fn(), exportPdf: vi.fn(), previewPdf: vi.fn(), downloadBlob: vi.fn(),
  analysePaper: vi.fn(), reviewWording: vi.fn(),
}));
const generated = (workbook = makeWorkbook()) => ({ workbook, validation: { issues: [] }, generation: { provider: workbook.provider, model: 'demo', durationMs: 0, promptVersion: 'test' } });

async function openDraft() {
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Generate draft' }));
  await screen.findByRole('heading', { name: 'Review and edit' });
}
function card(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing ${id}.`);
  return element;
}

beforeEach(() => {
  localStorage.clear(); vi.resetAllMocks();
  // jsdom has no modal dialogs; open and close them as attributes.
  HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close() { this.removeAttribute('open'); };
  window.scrollTo = vi.fn();
  vi.mocked(api.listObjectives).mockResolvedValue(fixtureCatalogue());
  vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'mock', promptVersion: 'test' });
  vi.mocked(api.generateDraft).mockResolvedValue(generated());
  vi.mocked(api.exportPdf).mockResolvedValue(new Blob(['%PDF-test'], { type: 'application/pdf' }));
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('Choose step', () => {
  it('lists topics by term with honest readiness counts and shows each outcome in syllabus wording', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    expect(screen.getByRole('heading', { name: 'Term 1' })).toBeTruthy();
    const algebra = screen.getByRole('button', { name: /Algebra 1/ });
    expect(algebra.textContent).toMatch(/2 of \d+ outcomes ready/);
    fireEvent.click(algebra);
    expect(screen.getAllByText('evaluate algebraic expressions by substituting numerical values. (u s)').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByText('Syllabus details for this outcome'));
    expect(screen.getByText('The learner forms and uses simple algebraic expressions.')).toBeTruthy();
    expect(screen.getByText(/label this topic differently/)).toBeTruthy();
  });

  it('suggests a larger workbook for an outcome with more teaching time, and lets the teacher change it', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Data collection and presentation/ }));
    expect(screen.getByText(/about 6.0 periods/)).toBeTruthy();
    expect((screen.getByLabelText('Short-response items') as HTMLSelectElement).value).toBe('8');
    expect((screen.getByLabelText(/Situation of Integration/) as HTMLInputElement).checked).toBe(true);
    fireEvent.change(screen.getByLabelText('Short-response items'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use the suggested size' }));
    expect((screen.getByLabelText('Short-response items') as HTMLSelectElement).value).toBe('8');
  });

  it('filters topics by search and explains why Generate is unavailable', async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Search topics and outcomes'), { target: { value: 'bearing' } });
    expect(screen.getAllByRole('button', { name: /outcomes ready/ })).toHaveLength(1);
    for (const label of ['Guided practice', 'Short-response items', 'Extended-response items']) fireEvent.change(screen.getByLabelText(label), { target: { value: '0' } });
    expect(screen.getByRole('button', { name: 'Generate draft' })).toHaveProperty('disabled', true);
    expect(screen.getByText('Choose at least one section to include.')).toBeTruthy();
  });

  it('sends the section plan and difficulty, then opens the draft in Review', async () => {
    render(<App />);
    fireEvent.change(await screen.findByLabelText('Short-response items'), { target: { value: '6' } });
    fireEvent.click(screen.getByLabelText(/Situation of Integration/));
    fireEvent.click(screen.getByLabelText(/More challenging/));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    await screen.findByRole('heading', { name: 'Review and edit' });
    expect(vi.mocked(api.generateDraft).mock.calls[0]?.[0]).toMatchObject({ objectiveId: 'UG-LS-MATH-2019-S1-T1-NB-002', difficulty: 'challenging',
      sections: { guided: 2, short: 6, extended: 1, integration: true } });
    expect(screen.getByRole('heading', { name: 'Section A: Guided practice' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Section B: Short-response items' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Section C: Extended response' })).toBeTruthy();
    expect(screen.getAllByText('Demo draft').length).toBeGreaterThan(0);
  });

  it('keeps the current draft and shows a plain message when generation fails', async () => {
    await openDraft();
    vi.mocked(api.generateDraft).mockRejectedValueOnce(new api.RequestError('private provider text', 'MODEL_TIMEOUT'));
    fireEvent.click(screen.getByRole('button', { name: /Choose/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    expect(await screen.findByText(/Drafting took too long/)).toBeTruthy();
    expect(screen.queryByText(/private provider text/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Review/ }));
    expect(screen.getByRole('heading', { name: 'Section A: Guided practice' })).toBeTruthy();
  });
});

describe('Review step', () => {
  it('edits with Save and Cancel, marks the section as edited and can restore the original', async () => {
    await openDraft();
    const guided = card('guided');
    fireEvent.click(within(guided).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(guided).getByLabelText('Instructions'), { target: { value: 'Discarded wording.' } });
    fireEvent.click(within(guided).getByRole('button', { name: 'Cancel' }));
    expect(within(card('guided')).queryByText('Discarded wording.')).toBeNull();
    fireEvent.click(within(card('guided')).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(card('guided')).getByLabelText('Instructions'), { target: { value: 'Read carefully.' } });
    fireEvent.click(within(card('guided')).getByRole('button', { name: 'Save changes' }));
    expect(within(card('guided')).getByText('Edited')).toBeTruthy();
    expect(within(card('guided')).getByText('Read carefully.')).toBeTruthy();
    fireEvent.click(within(card('guided')).getByRole('button', { name: 'Restore original' }));
    expect(within(card('guided')).getByText('Read each story.')).toBeTruthy();
  });

  it('flags a wrong edited answer without fixing it and blocks export with a reason', async () => {
    await openDraft();
    fireEvent.click(within(card('short')).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(card('short')).getAllByLabelText(/Expected answer/)[0] as HTMLElement, { target: { value: '40' } });
    fireEvent.click(within(card('short')).getByRole('button', { name: 'Save changes' }));
    expect(await within(card('short')).findByText(/The answer should be 39/)).toBeTruthy();
    expect(screen.getByText(/1 item needs fixing/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to export' }));
    expect(screen.getAllByRole('button', { name: 'Download' }).every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
    expect(screen.getByText('Fix 1 item in Review first.')).toBeTruthy();
  });

  it('regenerates one section in place, using the draft plan and a focus, and can undo it', async () => {
    await openDraft();
    const replacement = makeWorkbook();
    const extended = replacement.activities.find((activity) => activity.id === 'extended-1');
    if (!extended) throw new Error('Missing extended item.');
    vi.mocked(api.generateDraft).mockResolvedValueOnce(generated({ ...replacement, activities: [{ ...extended, title: 'A new situation' }] }));
    fireEvent.click(within(card('extended-1')).getByRole('button', { name: 'New version' }));
    expect(await within(card('extended-1')).findByText('A new situation')).toBeTruthy();
    expect(vi.mocked(api.generateDraft).mock.calls[1]?.[0]).toMatchObject({ focus: 'extended-1', sections: { guided: 2, short: 2, extended: 1, integration: false } });
    fireEvent.click(within(card('extended-1')).getByRole('button', { name: 'Undo new version' }));
    expect(within(card('extended-1')).getByText("A coffee cooperative's record in Nebbi")).toBeTruthy();
  });

  it('shows answers with proposed marking only when asked', async () => {
    await openDraft();
    expect(screen.queryByText('Proposed marking (not an official scheme)')).toBeNull();
    fireEvent.click(screen.getByLabelText('Show answers and marking'));
    expect(screen.getAllByText('Proposed marking (not an official scheme)').length).toBeGreaterThan(0);
    expect(within(card('short')).getAllByText(/39/).length).toBeGreaterThan(0);
  });

  it('reopens a saved draft from this browser on the Review step', async () => {
    const workbook = makeWorkbook();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ workbook, original: workbook, editedIds: [], reviewed: false }));
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Review and edit' })).toBeTruthy();
  });

  it('asks in the page, not with a browser prompt, before replacing an edited draft', async () => {
    await openDraft();
    fireEvent.click(within(card('guided')).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(card('guided')).getByLabelText('Instructions'), { target: { value: 'My wording.' } });
    fireEvent.click(within(card('guided')).getByRole('button', { name: 'Save changes' }));
    fireEvent.click(screen.getByRole('button', { name: /Choose/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    expect(await screen.findByRole('heading', { name: 'Replace your edited draft?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep my draft' }));
    await waitFor(() => expect(vi.mocked(api.generateDraft)).toHaveBeenCalledTimes(1));
  });
});

describe('Export step', () => {
  it('requires the notes and the review sign-off, then downloads two separate PDFs', async () => {
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to export' }));
    const [student, key] = screen.getAllByRole('button', { name: 'Download' }) as HTMLButtonElement[];
    expect(student?.disabled).toBe(true);
    expect(screen.getByText('Confirm that you have read the notes above.')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('I have read these notes'));
    expect(screen.getByText('Confirm that you have reviewed the workbook.')).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/I have reviewed this workbook/));
    expect(student?.disabled).toBe(false);
    fireEvent.click(student as HTMLButtonElement);
    expect(await screen.findByText('Student workbook downloaded.')).toBeTruthy();
    fireEvent.click(key as HTMLButtonElement);
    expect(await screen.findByText('Answer key downloaded.')).toBeTruthy();
    expect(vi.mocked(api.exportPdf).mock.calls.map((call) => call[1])).toEqual(['student', 'answer-key']);
  });
});

describe('Muse features', () => {
  it('reads a past paper page and opens the matching outcome for practice', async () => {
    vi.mocked(api.analysePaper).mockResolvedValue({ provider: 'meta', demo: false, durationMs: 1200, items: [
      { label: '3(b)', summary: 'Change a base-five count to base ten.', outcomeId: 'UG-LS-MATH-2019-S1-T1-NB-002', confidence: 'high', reason: 'A base conversion.' },
      { label: '4', summary: 'Find the volume of a cone.', outcomeId: null, confidence: 'low', reason: 'No outcome with practice covers cones.' },
    ] });
    render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    fireEvent.click(screen.getByText('Start from a past paper'));
    const input = document.querySelector('.paper-upload input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['photo'], 'mock-exam.jpg', { type: 'image/jpeg' })] } });
    expect(await screen.findByText(/Change a base-five count to base ten/)).toBeTruthy();
    expect(screen.getByText(/No matching outcome with practice ready yet/)).toBeTruthy();
    expect(vi.mocked(api.analysePaper).mock.calls[0]?.[0]).toMatchObject({ file: { name: 'mock-exam.jpg', mediaType: 'image/jpeg' } });
    fireEvent.click(screen.getByRole('button', { name: 'Practise this outcome' }));
    expect((screen.getByRole('radio', { name: /Convert between bases/ }) as HTMLInputElement).checked).toBe(true);
  });

  it('shows wording suggestions and applies one only when the teacher chooses', async () => {
    vi.mocked(api.reviewWording).mockResolvedValue({ provider: 'meta', demo: false, durationMs: 900, issues: [
      { passageId: 'guided::guided-q1', type: 'unclear', quote: 'counts 33 (base 5) bags of coffee', suggestion: 'records 33 (base 5) bags of coffee at the store', explanation: 'Says where the count happens.' },
    ] });
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: 'Check wording with Muse' }));
    expect(await screen.findByText('Says where the count happens.')).toBeTruthy();
    expect(card('guided').textContent).toContain('counts 33 (base 5) bags of coffee');
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));
    await waitFor(() => expect(card('guided').textContent).toContain('records 33 (base 5) bags of coffee at the store'));
  });
});
