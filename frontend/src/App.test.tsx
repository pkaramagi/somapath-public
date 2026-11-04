// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App.tsx';
import { syllabusKinds } from './lib/syllabus-kinds.ts';
import * as api from './lib/api/index.ts';
import { STORAGE_KEY } from './features/workbook/session.ts';
import { fixtureCatalogue, makeWorkbook } from './features/workbook/workbook-fixture.test-data.ts';
import { zambiaCatalogueFixture, zambiaPackFixture, zambiaPreviewFixture } from './features/zambia-ece/zambia-ece-fixture.test-data.ts';
import { CurriculumTopicSchema, ObjectiveSchema, defaultTermLessons, isPracticeObjective, preparedTermPlan } from '@somapath/shared';
import englishOutcomes from '../../backend/data/curriculum/objectives-uganda-lower-secondary-english.json';
import englishTopics from '../../backend/data/curriculum/topics-uganda-lower-secondary-english.json';
import { speakingWorkbookFixture } from '../../backend/src/content/english/speaking-fixture.test-data.ts';
import { FakeSpeech, FakeUtterance } from './features/english-audio/speech-fixture.test-data.ts';

vi.mock('./lib/api/index.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('./lib/api/index.ts')>(),
  getHealth: vi.fn(), listObjectives: vi.fn(), generateDraft: vi.fn(), exportPdf: vi.fn(), previewPdf: vi.fn(), downloadBlob: vi.fn(),
  analysePaper: vi.fn(), reviewWording: vi.fn(),
  planTerm: vi.fn(),
  listZambiaEceCatalogue: vi.fn(), generateZambiaEcePack: vi.fn(), checkZambiaEcePack: vi.fn(),
  previewZambiaEcePdf: vi.fn(), exportZambiaEcePdf: vi.fn(),
}));
const generated = (workbook = makeWorkbook()) => ({ workbook, validation: { issues: [] }, generation: { provider: workbook.provider, model: 'demo', durationMs: 0, promptVersion: 'test' } });

// Lazy screen imports can exceed RTL's one-second default on a busy Windows runner.
configure({ asyncUtilTimeout: 5_000 });

async function clickGenerateDraft() {
  const generate = await screen.findByRole('button', { name: 'Generate draft' });
  await waitFor(() => expect(generate).toHaveProperty('disabled', false));
  fireEvent.click(generate);
}
async function openDraft() {
  render(<App />);
  await clickGenerateDraft();
  await screen.findByRole('heading', { name: 'Check and edit' });
}
function card(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing ${id}.`);
  return element;
}

beforeEach(() => {
  localStorage.clear(); vi.resetAllMocks();
  // Most tests start in the Uganda studio; website tests set their own address.
  window.history.replaceState(null, '', '/uganda/choose');
  sessionStorage.clear();
  // Remember Uganda for the Open the studio action on website pages.
  localStorage.setItem('somapath.country', 'UG');
  // jsdom has no modal dialogs; open and close them as attributes.
  HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function close() { this.removeAttribute('open'); };
  window.scrollTo = vi.fn();
  vi.mocked(api.listObjectives).mockResolvedValue(fixtureCatalogue());
  vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'mock', availableProviders: ['mock'], promptVersion: 'test' });
  vi.mocked(api.generateDraft).mockResolvedValue(generated());
  vi.mocked(api.exportPdf).mockResolvedValue(new Blob(['%PDF-test'], { type: 'application/pdf' }));
  vi.mocked(api.previewPdf).mockResolvedValue(new Blob(['%PDF-preview'], { type: 'application/pdf' }));
  vi.mocked(api.listZambiaEceCatalogue).mockResolvedValue({ competences: [zambiaCatalogueFixture()], previews: [zambiaPreviewFixture()] });
  vi.mocked(api.generateZambiaEcePack).mockResolvedValue({ pack: zambiaPackFixture(), demoLabel: 'Demo content — not from live Muse' });
  vi.mocked(api.checkZambiaEcePack).mockResolvedValue({ valid: true, issues: [] });
  vi.mocked(api.previewZambiaEcePdf).mockResolvedValue(new Blob(['%PDF-zambia-preview'], { type: 'application/pdf' }));
  vi.mocked(api.exportZambiaEcePdf).mockResolvedValue(new Blob(['%PDF-zambia-export'], { type: 'application/pdf' }));
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: vi.fn(() => 'blob:test') });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe('Website and studio navigation', () => {
  it('offers device playback for English speaking drafts and stops it when leaving Check', async () => {
    const engine = new FakeSpeech();
    vi.stubGlobal('speechSynthesis', engine); vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    vi.mocked(api.generateDraft).mockResolvedValueOnce(generated(speakingWorkbookFixture()));
    await openDraft();
    expect(screen.getByRole('region', { name: 'English classroom audio' })).toBeTruthy();
    const card = screen.getByRole('article', { name: 'Test role A' });
    const listen = within(card).getByRole('button', { name: /^Listen to/ });
    await waitFor(() => expect(listen).toHaveProperty('disabled', false));
    fireEvent.click(listen);
    expect(engine.spoken.at(-1)?.text).toBe('Test phrase one');
    fireEvent.click(screen.getByRole('button', { name: 'Back to Choose' }));
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    expect(engine.cancel).toHaveBeenCalledTimes(1);
    expect(api.generateDraft).toHaveBeenCalledTimes(1);
  });

  it('uses saved school details for both previews and downloads without sending them to generation', async () => {
    const view = render(<App />);
    await clickGenerateDraft();
    await screen.findByRole('heading', { name: 'Check and edit' });
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    await screen.findByRole('heading', { name: 'Print' });
    fireEvent.click(screen.getByText('School details and print heading'));
    fireEvent.change(screen.getByLabelText('School name'), { target: { value: 'Example community school' } });
    fireEvent.change(screen.getByLabelText('Document title'), { target: { value: 'Revision worksheet' } });
    const branding = expect.objectContaining({ schoolName: 'Example community school', documentTitle: 'Revision worksheet' });
    fireEvent.click(screen.getByRole('button', { name: 'Preview the student workbook' }));
    await waitFor(() => expect(api.previewPdf).toHaveBeenLastCalledWith(expect.any(Object), 'student', expect.any(AbortSignal), branding));
    fireEvent.click(screen.getByLabelText(/I have reviewed this workbook/));
    fireEvent.click(screen.getByRole('button', { name: 'Download the student workbook' }));
    await screen.findByText('Student workbook downloaded.');
    expect(api.exportPdf).toHaveBeenLastCalledWith(expect.any(Object), 'student', expect.any(AbortSignal), branding);
    expect(vi.mocked(api.generateDraft).mock.calls[0]?.[0]).not.toHaveProperty('branding');
    view.unmount(); render(<App />);
    await screen.findByRole('heading', { name: 'Print' });
    fireEvent.click(screen.getByText('School details and print heading'));
    expect(screen.getByLabelText('School name')).toHaveProperty('value', 'Example community school');
    fireEvent.click(screen.getByRole('button', { name: 'Clear school details' }));
    expect(screen.getByLabelText('School name')).toHaveProperty('value', '');
  });

  it('opens the sample on a verified profit-and-loss outcome without generating automatically', async () => {
    window.history.replaceState(null, '', '/');
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Try a sample lesson' }));
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    expect(api.generateDraft).not.toHaveBeenCalled();
    expect(window.location.search).toBe('?example=profit-loss');
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    await waitFor(() => expect(api.generateDraft).toHaveBeenCalledWith(expect.objectContaining({ objectiveId: 'UG-LS-MATH-2019-S1-T3-BUS-B', difficulty: 'medium', sections: { guided: 2, short: 4, extended: 1, integration: false } }), expect.any(AbortSignal)));
  });

  it('does not leave the term planner when an earlier workbook request finishes', async () => {
    let finish: (value: ReturnType<typeof generated>) => void = () => { throw new Error('Request not started'); };
    vi.mocked(api.generateDraft).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    render(<App />);
    await clickGenerateDraft();
    const generating = screen.getByRole('button', { name: 'Generating draft…' });
    expect(generating.getAttribute('aria-busy')).toBe('true');
    expect(generating.querySelector('.spinner[aria-hidden="true"]')).toBeTruthy();
    fireEvent.click(generating);
    expect(api.generateDraft).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Term plan' }));
    await screen.findByRole('heading', { name: 'Plan a term' });
    await act(async () => finish(generated()));
    expect(screen.getByRole('heading', { name: 'Plan a term' })).toBeTruthy();
    expect(window.location.pathname).toBe('/uganda/term-plan');
    expect(screen.queryByRole('heading', { name: 'Check and edit' })).toBeNull();
  });

  it('aborts pack creation on leaving and ignores a reply that arrives afterwards', async () => {
    let finish: (value: { pack: ReturnType<typeof zambiaPackFixture> }) => void = () => { throw new Error('Request not started'); };
    vi.mocked(api.generateZambiaEcePack).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    window.history.replaceState(null, '', '/zambia/choose');
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Create activity pack' }));
    const creating = screen.getByRole('button', { name: 'Creating activity pack…' });
    expect(creating.getAttribute('aria-busy')).toBe('true');
    expect(creating.querySelector('.spinner[aria-hidden="true"]')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    await screen.findByRole('heading', { name: /Find the path/ });
    expect(vi.mocked(api.generateZambiaEcePack).mock.calls[0]?.[1].aborted).toBe(true);
    await act(async () => finish({ pack: zambiaPackFixture() }));
    expect(window.location.pathname).toBe('/');
    expect(screen.queryByRole('heading', { name: 'Check and edit' })).toBeNull();
  });

  it.each(['/uganda/term-plan', '/uganda/term-test'])('offers recovery when the catalogue fails on %s', async (path) => {
    window.history.replaceState(null, '', path);
    vi.mocked(api.listObjectives).mockRejectedValueOnce(new Error('FAKE offline request'));
    render(<App />);
    await screen.findByRole('alert');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back to workbooks' }));
    expect(window.location.pathname).toBe('/uganda/choose');
  });

  it('keeps Home on reload with a remembered country and uses the studio button to resume', async () => {
    window.history.replaceState(null, '', '/');
    const view = render(<App />);
    expect(await screen.findByRole('heading', { name: /Find the path/ })).toBeTruthy();
    expect(window.location.pathname).toBe('/');
    view.unmount(); render(<App />);
    expect(screen.getByRole('heading', { name: /Find the path/ })).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Open the studio' })[0] as HTMLElement);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    expect(window.location.pathname).toBe('/uganda/choose');
    fireEvent.click(screen.getByRole('button', { name: 'Home' }));
    await screen.findByRole('heading', { name: /Find the path/ });
    expect(window.location.pathname).toBe('/');
  });

  it('opens and focuses How it works from About and from Home', async () => {
    window.history.replaceState(null, '', '/about');
    const scroll = vi.fn();
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', { configurable: true, value: scroll });
    render(<App />);
    const links = await screen.findByRole('navigation', { name: 'Website' });
    fireEvent.click(within(links).getByRole('link', { name: 'How it works' }));
    await waitFor(() => expect(document.activeElement?.id).toBe('how-it-works'));
    expect(window.location.hash).toBe('#how-it-works');
    expect(scroll).toHaveBeenCalled();
    fireEvent.click(screen.getByRole('link', { name: 'SomaPath home' }));
    await waitFor(() => expect(document.activeElement?.id).toBe('step-title'));
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Website' })).getByRole('link', { name: 'How it works' }));
    await waitFor(() => expect(document.activeElement?.id).toBe('how-it-works'));
  });

  it('takes a first-time visitor from About to the country choice', async () => {
    localStorage.removeItem('somapath.country');
    window.history.replaceState(null, '', '/about');
    render(<App />);
    fireEvent.click(screen.getAllByRole('button', { name: 'Open the studio' })[0] as HTMLElement);
    await screen.findByRole('heading', { name: 'Where do you teach?' });
    await waitFor(() => expect(document.activeElement?.id).toBe('countries'));
    expect(window.location.hash).toBe('#countries');
  });

  it('shows Phillip as the sole creator without unfinished team or school placeholders', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Creator' }));
    expect(await screen.findByRole('heading', { name: 'Phillip Karamagi' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Phillip Karamagi' })).toBeTruthy();
    expect(document.getElementById('main')?.textContent).not.toMatch(/\[|Photo \(to add\)|Teacher reviewers|Schools/);
    expect(screen.queryByText('Support')).toBeNull();
  });

  it('takes browser Back and Forward through choices without leaving the studio', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Back to Topics' }));
    await screen.findByRole('heading', { name: 'Which topic?' });
    fireEvent.click(screen.getByRole('button', { name: 'Back to Term' }));
    await screen.findByRole('heading', { name: 'Which term?' });
    act(() => window.history.back());
    await screen.findByRole('heading', { name: 'Which topic?' });
    act(() => window.history.forward());
    await screen.findByRole('heading', { name: 'Which term?' });
    expect(window.location.pathname).toBe('/uganda/choose');
  });

  it('restores the selected outcome with browser Back and generates that outcome', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    const original = screen.getAllByRole('radio').find((radio) => radio instanceof HTMLInputElement && radio.checked);
    const other = screen.getAllByRole('radio').find((radio) => radio !== original);
    if (!original || !other) throw new Error('Expected two available outcomes.');
    fireEvent.click(other);
    expect(other).toHaveProperty('checked', true);
    act(() => window.history.back());
    await waitFor(() => expect(original).toHaveProperty('checked', true));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect(api.generateDraft).toHaveBeenCalledWith(expect.objectContaining({ objectiveId: makeWorkbook().objectiveId }), expect.any(AbortSignal));
  });

  it('restores Zambia class choices on Back, Forward and reload', async () => {
    const reception = { ...zambiaCatalogueFixture(), id: 'zm-ece-2024-pms-b-0.2.1.2.1', section: 'B' as const, level: 'Reception' as const, ageBand: '4–5 years' as const };
    vi.mocked(api.listZambiaEceCatalogue).mockResolvedValue({ competences: [zambiaCatalogueFixture(), reception], previews: [zambiaPreviewFixture()] });
    window.history.replaceState(null, '', '/zambia/choose');
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Change class: Nursery' }));
    fireEvent.click(within(screen.getByRole('group', { name: 'Class' })).getByRole('button', { name: /Reception/ }));
    await screen.findByRole('heading', { name: 'Which activity?' });
    expect(screen.getByRole('button', { name: 'Change class: Reception' })).toBeTruthy();
    act(() => window.history.back());
    await screen.findByRole('heading', { name: 'Which class?' });
    expect(within(screen.getByRole('group', { name: 'Class' })).getByRole('button', { name: /Nursery/ }).getAttribute('aria-pressed')).toBe('true');
    act(() => window.history.forward());
    await screen.findByRole('heading', { name: 'Which activity?' });
    cleanup(); render(<App />);
    await screen.findByRole('heading', { name: 'Which activity?' });
    expect(screen.getByRole('button', { name: 'Change class: Reception' })).toBeTruthy();
  });

  it('returns from Print to Check, retains part checks and restores the draft after reload', async () => {
    await openDraft();
    fireEvent.click(within(card('guided')).getByRole('button', { name: /This part is right/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Back to Check' }));
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect(within(card('guided')).getByRole('button', { name: /^Checked/ }).getAttribute('aria-pressed')).toBe('true');
    act(() => window.history.back());
    await screen.findByRole('heading', { name: 'Print' });
    act(() => window.history.forward());
    await screen.findByRole('heading', { name: 'Check and edit' });
    cleanup(); render(<App />);
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect(within(card('guided')).getByRole('button', { name: /^Checked/ }).getAttribute('aria-pressed')).toBe('true');
  });

  it('records Zambia pack pages in browser history and keeps edits when returning', async () => {
    await openZambiaPack();
    fireEvent.click(screen.getByRole('button', { name: 'Next: Picture sheet' }));
    expect(window.location.hash).toBe('#learner-sheet');
    fireEvent.click(screen.getByRole('button', { name: 'Next: Checklist' }));
    expect(window.location.hash).toBe('#observation-checklist');
    act(() => window.history.back());
    await screen.findByRole('region', { name: 'Picture sheet' });
    act(() => window.history.forward());
    await screen.findByRole('region', { name: 'Checklist' });
    fireEvent.click(screen.getByRole('button', { name: 'Back to Choose' }));
    await screen.findByRole('heading', { name: 'Choose an activity pack' });
    fireEvent.click(screen.getByRole('button', { name: 'Current pack' }));
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect(api.generateZambiaEcePack).toHaveBeenCalledTimes(1);
  });

  it('keeps keyboard focus inside the open studio menu and returns it on Escape', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    const opener = screen.getByRole('button', { name: 'Open menu' });
    fireEvent.click(opener);
    const menu = screen.getByRole('dialog', { name: 'Studio' });
    expect(document.activeElement).toBe(within(menu).getByRole('button', { name: 'Close menu' }));
    expect(document.getElementById('main')?.parentElement?.hasAttribute('inert')).toBe(true);
    // The logo link is the first stop in the menu, so the loop wraps around it.
    const first = within(menu).getByRole('link', { name: 'SomaPath home' });
    first.focus();
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true });
    expect(menu.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(first);
    fireEvent.keyDown(window, { key: 'Tab' });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(document.activeElement).toBe(opener));
    expect(document.body.style.overflow).toBe('');
  });

  it('goes to the website home from the studio logo', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    fireEvent.click(screen.getAllByRole('link', { name: 'SomaPath home' })[0]!);
    await waitFor(() => expect(window.location.pathname).toBe('/'));
    expect(await screen.findByRole('navigation', { name: 'Website' })).toBeTruthy();
  });
});

describe('Term planning', () => {
  function preparePlanner() {
    const all = fixtureCatalogue();
    const catalogue = { ...all, topics: all.topics.filter((topic) => topic.contentKey === 'number-bases'),
      objectives: all.objectives.filter((outcome) => outcome.topic === 'Number Bases') };
    const base = { subject: 'Mathematics', gradeOrAgeBand: 'Senior 1', term: 1, weeks: 12 };
    const settings = { ...base, lessonsPerWeek: defaultTermLessons(catalogue, base) };
    const plan = preparedTermPlan(catalogue, settings);
    const response = { plan, settings, provider: 'mock' as const, label: 'Demo prepared plan' as const, reasons: [] };
    vi.mocked(api.listObjectives).mockResolvedValue(catalogue);
    vi.mocked(api.planTerm).mockResolvedValue(response);
    return { catalogue, plan, response };
  }
  async function openPlanner() {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Plan a whole term' }));
    fireEvent.click(screen.getByRole('button', { name: 'Draft term plan' }));
    return screen.findByLabelText('Lesson title, week 1, lesson 1');
  }
  it('shows drafting progress, prevents duplicate requests and clears it on cancellation', async () => {
    const { response } = preparePlanner();
    let finish: (value: typeof response) => void = () => { throw new Error('Request not started'); };
    vi.mocked(api.planTerm).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Plan a whole term' }));
    fireEvent.click(screen.getByRole('button', { name: 'Draft term plan' }));
    const drafting = screen.getByRole('button', { name: 'Drafting the term…' });
    expect(drafting.getAttribute('aria-busy')).toBe('true');
    expect(drafting.querySelector('.spinner[aria-hidden="true"]')).toBeTruthy();
    fireEvent.click(drafting);
    expect(api.planTerm).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel drafting' }));
    expect(screen.getByRole('button', { name: 'Draft term plan' })).toHaveProperty('disabled', false);
    expect(vi.mocked(api.planTerm).mock.calls[0]?.[1].aborted).toBe(true);
    await act(async () => finish(response));
    expect(screen.getByRole('heading', { name: 'Plan a term' })).toBeTruthy();
    expect(screen.queryByLabelText('Lesson title, week 1, lesson 1')).toBeNull();
  });
  function openPlanPrint() {
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Term plan steps' })).getByRole('button', { name: 'Print' }));
  }
  function openPlanChoose() {
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Term plan steps' })).getByRole('button', { name: 'Choose' }));
  }
  it('moves between Check and Print with browser history and copies a readable reviewed plan', async () => {
    preparePlanner();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    await openPlanner();
    expect(window.location.hash).toBe('#check');
    openPlanPrint();
    expect(window.location.hash).toBe('#print');
    act(() => window.history.back());
    await waitFor(() => expect(window.location.hash).toBe('#check'));
    act(() => window.history.forward());
    await waitFor(() => expect(window.location.hash).toBe('#print'));
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Copy term plan' }));
    await screen.findByText('Term plan copied.');
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Demo prepared plan | Demo content | Reviewed by teacher'));
    expect(writeText.mock.calls[0]?.[0]).not.toContain('isOpenMuseModel');
  });
  it('generates, checks title edits, preserves them on a failed call and opens Choose on the row outcome', async () => {
    const { catalogue, plan } = preparePlanner();
    const title = await openPlanner();
    expect(screen.getByText(/Plan checks passed/)).toBeTruthy();
    fireEvent.change(title, { target: { value: 'x'.repeat(61) } });
    expect(screen.getByText(/Plan checks failed/)).toBeTruthy();
    openPlanPrint();
    expect(screen.getByRole('button', { name: 'Print term plan' }).hasAttribute('disabled')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Back to Check' }));
    fireEvent.change(screen.getByLabelText('Lesson title, week 1, lesson 1'), { target: { value: 'Review' } });
    expect(screen.getByText(/Plan checks passed/)).toBeTruthy();
    expect(screen.getByText('Edited by you', { exact: true })).toBeTruthy();
    vi.mocked(api.planTerm).mockRejectedValue(new Error('offline'));
    openPlanChoose();
    fireEvent.click(screen.getByRole('button', { name: 'Draft term plan' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Draft a new plan' }));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Continue checking this plan' }));
    expect((screen.getByLabelText('Lesson title, week 1, lesson 1') as HTMLInputElement).value).toBe('Review');
    fireEvent.click(screen.getAllByRole('button', { name: 'Make a workbook' })[0] as HTMLElement);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    const firstId = plan.weeks[0]?.lessons[0]?.outcomeId;
    const selected = document.querySelector<HTMLInputElement>('input[name="outcome"]:checked');
    expect(selected?.closest('label')?.textContent).toContain(syllabusKinds(catalogue.objectives.find((outcome) => outcome.id === firstId)?.objectiveText ?? '').text);
    fireEvent.click(screen.getByRole('button', { name: 'Plan a whole term' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Continue checking this plan' }));
    expect((await screen.findByLabelText('Lesson title, week 1, lesson 1') as HTMLInputElement).value).toBe('Review');
  }, 30_000); // Multi-step interaction over a full 60-lesson plan on shared developer machines.
  it('offers rejected-output fallback explicitly and keeps edits until the teacher accepts it', async () => {
    const { response } = preparePlanner();
    const title = await openPlanner();
    fireEvent.change(title, { target: { value: 'Review' } });
    vi.mocked(api.planTerm).mockResolvedValue({ ...response, provider: 'meta', label: 'Prepared plan', reasons: ['An invented outcome was rejected.'] });
    openPlanChoose();
    fireEvent.click(screen.getByRole('button', { name: 'Draft term plan' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Draft a new plan' }));
    const accept = await screen.findByRole('button', { name: 'Use prepared plan' });
    fireEvent.click(screen.getByRole('button', { name: 'Continue checking this plan' }));
    expect((screen.getByLabelText('Lesson title, week 1, lesson 1') as HTMLInputElement).value).toBe('Review');
    expect(screen.getByText('An invented outcome was rejected.')).toBeTruthy();
    fireEvent.click(accept);
    expect((screen.getByLabelText('Lesson title, week 1, lesson 1') as HTMLInputElement).value).toBe('Number Bases');
  });
  it('checks moved rows and requires a fresh review after editing; reports clipboard failure', async () => {
    const { plan } = preparePlanner();
    await openPlanner();
    const rows = plan.weeks.flatMap((week) => week.lessons.map((lesson, index) => ({ ...lesson, label: `week ${week.week}, lesson ${index + 1}` })));
    const later = rows.findIndex((row) => row.outcomeId !== rows[0]?.outcomeId);
    const row = rows[later]; const previous = rows[later - 1];
    if (!row || !previous) throw new Error('Expected an outcome boundary.');
    const rowWeek = plan.weeks.findIndex((week) => week.lessons.some((_, index) => `week ${week.week}, lesson ${index + 1}` === row.label));
    fireEvent.change(screen.getByLabelText('Week to check'), { target: { value: String(rowWeek) } });
    fireEvent.click(screen.getByRole('button', { name: `Move ${row.label} earlier` }));
    expect(screen.getByText(/Plan checks failed/)).toBeTruthy();
    const previousWeek = plan.weeks.findIndex((week) => week.lessons.some((_, index) => `week ${week.week}, lesson ${index + 1}` === previous.label));
    fireEvent.change(screen.getByLabelText('Week to check'), { target: { value: String(previousWeek) } });
    fireEvent.click(screen.getByRole('button', { name: `Move ${previous.label} later` }));
    expect(screen.getByText(/Plan checks passed/)).toBeTruthy();
    openPlanPrint();
    const review = screen.getByRole('checkbox');
    fireEvent.click(review);
    expect(screen.getByRole('button', { name: 'Print term plan' }).hasAttribute('disabled')).toBe(false);
    // One week prints on its own: the print table holds only that week while the dialog is open.
    let printedCaption = '';
    const print = vi.spyOn(window, 'print').mockImplementation(() => { printedCaption = document.querySelector('.term-table caption')?.textContent ?? ''; });
    fireEvent.change(screen.getByLabelText('What would you like to print?'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Print week 2' }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(printedCaption).toMatch(/^Week 2 plan/);
    expect(document.querySelector('.term-table caption')?.textContent).toMatch(/^Term scheme of work/);
    print.mockRestore();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    fireEvent.click(screen.getByRole('button', { name: 'Copy term plan' }));
    await screen.findByText('Copy failed. Check clipboard permission and try again.');
    fireEvent.click(screen.getByRole('button', { name: 'Back to Check' }));
    fireEvent.change(screen.getByLabelText('Week to check'), { target: { value: '0' } });
    fireEvent.change(screen.getByLabelText('Lesson title, week 1, lesson 1'), { target: { value: 'Review' } });
    openPlanPrint();
    expect(screen.getByRole('checkbox')).toHaveProperty('checked', false);
    expect(screen.getByRole('button', { name: 'Print week 2' }).hasAttribute('disabled')).toBe(true);
  });
  it('keeps each stage focused, shows one week and retains edits when moving between weeks', async () => {
    const { plan } = preparePlanner();
    await openPlanner();
    expect(screen.queryByLabelText('Teaching weeks')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Print term plan' })).toBeNull();
    const editor = screen.getByRole('region', { name: 'Week 1' });
    expect(within(editor).getAllByRole('textbox')).toHaveLength((plan.weeks[0]?.lessons.length ?? 0) * 2);
    fireEvent.change(screen.getByLabelText('Activity, week 1, lesson 1'), { target: { value: 'Discuss the examples.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Next week' }));
    await screen.findByRole('region', { name: 'Week 2' });
    expect(screen.queryByLabelText('Activity, week 1, lesson 1')).toBeNull();
    await waitFor(() => expect(document.activeElement?.id).toBe('term-week-heading'));
    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }));
    expect(screen.getByLabelText('Activity, week 1, lesson 1')).toHaveProperty('value', 'Discuss the examples.');
    fireEvent.click(screen.getByRole('button', { name: 'Go to print options' }));
    expect(screen.queryByLabelText('Activity, week 1, lesson 1')).toBeNull();
    expect(screen.getByRole('button', { name: 'Print term plan' })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: 'Back to Check' }));
    expect(screen.getByLabelText('Activity, week 1, lesson 1')).toHaveProperty('value', 'Discuss the examples.');
  });
  it('prints all lessons or the selected week and always copies the whole term', async () => {
    const { plan } = preparePlanner();
    await openPlanner(); openPlanPrint();
    fireEvent.click(screen.getByRole('checkbox'));
    const printRows: number[] = [];
    vi.spyOn(window, 'print').mockImplementation(() => { printRows.push(document.querySelectorAll('.term-table tbody tr').length); });
    fireEvent.click(screen.getByRole('button', { name: 'Print term plan' }));
    fireEvent.change(screen.getByLabelText('What would you like to print?'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Print week 2' }));
    const total = plan.weeks.reduce((sum, week) => sum + (week.lessons.length || 1), 0);
    expect(printRows).toEqual([total, plan.weeks[1]?.lessons.length]);
    expect(document.querySelectorAll('.term-table tbody tr')).toHaveLength(total);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    fireEvent.click(screen.getByRole('button', { name: 'Copy term plan' }));
    await screen.findByText('Term plan copied.');
    const copied = String(writeText.mock.calls[0]?.[0]);
    expect(copied).toContain('12\t');
    expect(copied.split('\n').filter((line) => /^\d+\t/.test(line))).toHaveLength(total);
  });
  it('explains an invalid timetable and restores the suggested one', async () => {
    const { response } = preparePlanner();
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Plan a whole term' }));
    fireEvent.change(screen.getByLabelText('Teaching weeks'), { target: { value: '1' } });
    expect(screen.getByText('Adjust the timetable')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Draft term plan' })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: 'Use suggested timetable' }));
    expect(screen.getByLabelText('Teaching weeks')).toHaveProperty('value', '12');
    expect(screen.getByLabelText('Lessons per week')).toHaveProperty('value', String(response.settings.lessonsPerWeek));
    expect(screen.getByRole('button', { name: 'Draft term plan' })).toHaveProperty('disabled', false);
  });
  it('opens the exact verified outcome even when workbook practice has not been implemented', async () => {
    const outcome = ObjectiveSchema.parse(englishOutcomes[0]);
    const topic = CurriculumTopicSchema.parse(englishTopics.find((candidate) => candidate.id === outcome.topicId));
    expect(isPracticeObjective(outcome.id)).toBe(false);
    const all = fixtureCatalogue();
    const catalogue = { ...all, topics: [...all.topics, topic], objectives: [...all.objectives, outcome] };
    const base = { subject: outcome.subject, gradeOrAgeBand: outcome.gradeOrAgeBand, term: topic.term ?? 1, weeks: 12 };
    const settings = { ...base, lessonsPerWeek: defaultTermLessons(catalogue, base) };
    vi.mocked(api.listObjectives).mockResolvedValue(catalogue);
    vi.mocked(api.planTerm).mockResolvedValue({ plan: preparedTermPlan(catalogue, settings), settings, provider: 'mock', label: 'Demo prepared plan', reasons: [] });
    await openPlanner();
    fireEvent.click(screen.getAllByRole('button', { name: 'Make a workbook' })[0] as HTMLElement);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    expect(document.querySelector<HTMLInputElement>('input[name="outcome"]:checked')?.closest('label')?.textContent).toContain(syllabusKinds(outcome.objectiveText).text);
    expect(screen.getByText(/Workbook practice is not available for this outcome yet/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Generate draft' }).hasAttribute('disabled')).toBe(true);
  });
});

/** The sidebar switches straight to the other studio. */
/** Text as written, with each typeset expression read back from its plain source. */
function plainText(element: Element): string {
  const copy = element.cloneNode(true) as Element;
  for (const math of copy.querySelectorAll('[data-math-plain]')) math.replaceWith(math.getAttribute('data-math-plain') ?? '');
  return copy.textContent ?? '';
}

async function switchCountry(name: 'Uganda' | 'Zambia') {
  fireEvent.click(await screen.findByRole('button', { name: `Switch to ${name}` }));
}

async function openZambiaPack() {
  render(<App />);
  await switchCountry('Zambia');
  await screen.findByRole('heading', { name: 'Choose an activity pack' });
  fireEvent.click(screen.getByRole('button', { name: 'Create activity pack' }));
  await screen.findByRole('heading', { name: 'Check and edit' });
}

describe('Welcome screen', () => {
  it('shows three example pages in the hero carousel, one at a time', () => {
    localStorage.removeItem('somapath.country');
    window.history.replaceState(null, '', '/');
    render(<App />);
    const slides = screen.getAllByRole('group', { hidden: true }).filter((slide) => slide.getAttribute('aria-roledescription') === 'slide');
    expect(slides).toHaveLength(3);
    expect(slides.map((slide) => slide.getAttribute('aria-hidden'))).toEqual(['false', 'true', 'true']);
    fireEvent.click(screen.getByRole('button', { name: 'Show example 3: Zambia Nursery' }));
    expect(slides[2]?.getAttribute('aria-hidden')).toBe('false');
    expect(screen.getAllByText(/Drawn by Muse Image/)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Next example' }));
    expect(slides[0]?.getAttribute('aria-hidden')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Pause the examples' }));
    expect(screen.getByRole('button', { name: 'Play the examples' })).toBeTruthy();
  });

  it('moves the carousel on by itself', () => {
    vi.useFakeTimers();
    try {
      localStorage.removeItem('somapath.country');
    window.history.replaceState(null, '', '/');
      render(<App />);
      const slides = screen.getAllByRole('group', { hidden: true }).filter((slide) => slide.getAttribute('aria-roledescription') === 'slide');
      act(() => { vi.advanceTimersByTime(6100); });
      expect(slides[1]?.getAttribute('aria-hidden')).toBe('false');
      fireEvent.click(screen.getByRole('button', { name: 'Pause the examples' }));
      act(() => { vi.advanceTimersByTime(20_000); });
      expect(slides[1]?.getAttribute('aria-hidden')).toBe('false');
    } finally { vi.useRealTimers(); }
  });

  it('opens on the welcome screen when no country is remembered, and starting Zambia goes to its studio', async () => {
    localStorage.removeItem('somapath.country');
    window.history.replaceState(null, '', '/');
    render(<App />);
    expect(screen.getByRole('heading', { name: /Find the path/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'What Muse does here' })).toBeTruthy();
    expect(await screen.findByText('Demo mode is available here. Try prepared content without a live AI call.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Zambia' }));
    expect(await screen.findByRole('heading', { name: 'Choose an activity pack' })).toBeTruthy();
    expect(localStorage.getItem('somapath.country')).toBe('ZM');
  });

  it('switches straight to the other studio and back, keeping the Uganda draft', async () => {
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: 'Switch to Zambia' }));
    expect(await screen.findByRole('heading', { name: 'Choose an activity pack' })).toBeTruthy();
    expect(localStorage.getItem('somapath.country')).toBe('ZM');
    fireEvent.click(screen.getByRole('button', { name: 'Switch to Uganda' }));
    expect(await screen.findByRole('heading', { name: 'Choose what to practise' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Current workbook' }));
    expect(await screen.findByRole('heading', { name: 'Check and edit' })).toBeTruthy();
  });

  it('explains a demo draft once, in the banner, without a second Muse panel', async () => {
    await openDraft();
    expect(screen.queryByRole('heading', { name: 'Muse in this draft' })).toBeNull();
    expect(screen.getByText(/Switch to AI \(Muse\) to have Muse write it/)).toBeTruthy();
  });
});

describe('Zambia ECE studio', () => {
  it('switches country without changing the Uganda flow and keeps the mock banner visible', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Choose what to practise' })).toBeTruthy();
    await switchCountry('Zambia');
    expect(await screen.findByRole('heading', { name: 'Choose an activity pack' })).toBeTruthy();
    const modeSwitch = screen.getByRole('group', { name: 'Drafting mode for new drafts' });
    expect(within(modeSwitch).getByRole('button', { name: 'Demo' })).toBeTruthy();
    expect(within(modeSwitch).getByRole('button', { name: 'AI (Muse)' })).toBeTruthy();
    expect(screen.getByText(/Demo mode: prepared content/)).toBeTruthy();
    expect(screen.getByText(/Recognise numbers\./)).toBeTruthy();
    await switchCountry('Uganda');
    expect(await screen.findByRole('heading', { name: 'Choose what to practise' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Generate draft' })).toBeTruthy();
  });

  it('sends the mode chosen in the Zambia header when creating a pack', async () => {
    vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'mock', availableProviders: ['mock', 'meta'], promptVersion: 'test' });
    const { demoLabel: _demoLabel, ...preparedPack } = zambiaPackFixture();
    const musePack = { ...preparedPack, provider: 'meta' as const };
    vi.mocked(api.generateZambiaEcePack).mockResolvedValueOnce({ pack: musePack });
    render(<App />);
    await switchCountry('Zambia');
    await screen.findByRole('heading', { name: 'Choose an activity pack' });
    fireEvent.click(screen.getByRole('button', { name: 'AI (Muse)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Create activity pack' }));
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect(vi.mocked(api.generateZambiaEcePack).mock.calls[0]?.[0]).toEqual({ competenceId: zambiaCatalogueFixture().id, provider: 'meta' });
  });

  it('offers the Reception pack under Reception and creates it', async () => {
    const reception = { ...zambiaCatalogueFixture(), id: 'zm-ece-2024-pms-b-0.2.1.2.1', section: 'B' as const, level: 'Reception' as const, ageBand: '4–5 years' as const,
      canonicalCode: '0.2.1.2.1', printedCode: '0.2.1.2.1', exactExpectedStandard: 'Numbers 1-20 recognised correctly' };
    vi.mocked(api.listZambiaEceCatalogue).mockResolvedValue({ competences: [zambiaCatalogueFixture(), reception], previews: [zambiaPreviewFixture()] });
    vi.mocked(api.generateZambiaEcePack).mockResolvedValueOnce({ pack: zambiaPackFixture() });
    render(<App />);
    await switchCountry('Zambia');
    await screen.findByRole('heading', { name: 'Choose an activity pack' });
    fireEvent.click(screen.getByRole('button', { name: 'Change class: Nursery' }));
    fireEvent.click(within(screen.getByRole('group', { name: 'Class' })).getByRole('button', { name: /Reception/ }));
    fireEvent.click(within(screen.getByRole('group', { name: 'Activity' })).getAllByRole('button')[0] as HTMLElement);
    fireEvent.click(screen.getByText('Syllabus details'));
    expect(screen.getByText('Numbers 1-20 recognised correctly')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Create activity pack' }));
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect(vi.mocked(api.generateZambiaEcePack).mock.calls[0]?.[0]).toMatchObject({ competenceId: 'zm-ece-2024-pms-b-0.2.1.2.1' });
  });

  it('keeps an existing Zambia pack labelled with its original provider when the next-draft mode changes', async () => {
    vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'mock', availableProviders: ['mock', 'meta'], promptVersion: 'test' });
    await openZambiaPack();
    expect(screen.getByText(/Demo pack: prepared content/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'AI (Muse)' }));
    expect(screen.getByRole('button', { name: 'AI (Muse)' }).getAttribute('aria-pressed')).toBe('true');
    // The pack on screen was made in demo mode, so its label stays until a new pack is created.
    expect(screen.getByText(/Demo pack: prepared content/)).toBeTruthy();
  });

  it('shows what a pack contains before creating it', async () => {
    render(<App />);
    await switchCountry('Zambia');
    await screen.findByRole('heading', { name: 'Choose an activity pack' });
    expect(screen.getByRole('heading', { name: zambiaPreviewFixture().title })).toBeTruthy();
    expect(screen.getByText(/You will get 4 pages to print/)).toBeTruthy();
    expect(screen.getByText(zambiaPreviewFixture().materials[0]!)).toBeTruthy();
  });

  it('runs Zambia choose, create, review and whole-pack export', async () => {
    await openZambiaPack();
    // One page at a time: Next walks through the pack in print order.
    expect(screen.getByRole('heading', { name: /Teacher card/ })).toBeTruthy();
    for (const name of ['Picture sheet', 'Checklist', 'Take-home assignment']) {
      fireEvent.click(screen.getByRole('button', { name: `Next: ${name}` }));
      expect(screen.getByRole('heading', { name: new RegExp(name) })).toBeTruthy();
    }
    expect(screen.queryByRole('heading', { name: /Teacher card/ })).toBeNull();
    expect(screen.getByText(/This is the last page/)).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/I have read the pack and checked the pictures/));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    expect(await screen.findByRole('heading', { name: 'Print' })).toBeTruthy();
    for (const label of [/private information/, /practises only part of the competence/]) fireEvent.click(screen.getByLabelText(label));
    const downloads = screen.getAllByRole('button', { name: /Download the whole pack|^Teacher card|^Picture sheet|^Checklist|^Take-home assignment/ }) as HTMLButtonElement[];
    expect(downloads).toHaveLength(5);
    expect(downloads.every((button) => !button.disabled)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Download the whole pack/ }));
    await waitFor(() => expect(vi.mocked(api.exportZambiaEcePdf).mock.calls[0]?.[1]).toBe('whole-pack'));
  });

  it('labels an edit, clears sign-off and restores the prepared wording', async () => {
    await openZambiaPack();
    const signOff = screen.getByLabelText(/I have read the pack and checked the pictures/) as HTMLInputElement;
    fireEvent.click(signOff);
    expect(screen.queryByRole('button', { name: /Undo my changes/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Edit teacher card' }));
    const story = screen.getByLabelText('Story to read aloud') as HTMLTextAreaElement;
    fireEvent.change(story, { target: { value: 'Tandi counts safe fruit in Chipata.' } });
    expect(signOff.checked).toBe(false);
    expect(screen.getAllByText('Edited by you').length).toBeGreaterThan(0);
    expect(screen.getByText(/Review the updated pages/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Undo my changes to the teacher card/ }));
    expect(screen.getByText(/fruit stall in Chipata/)).toBeTruthy();
  });

  it('keeps a Zambia edit and its provenance after switching to Uganda and back', async () => {
    await openZambiaPack();
    const editedStory = 'Tandi counts mangoes safely in Chipata.';
    fireEvent.click(screen.getByRole('button', { name: 'Edit teacher card' }));
    fireEvent.change(screen.getByLabelText('Story to read aloud'), { target: { value: editedStory } });
    await switchCountry('Uganda');
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    await switchCountry('Zambia');
    await screen.findByRole('heading', { name: 'Choose an activity pack' });
    fireEvent.click(screen.getByRole('button', { name: 'Current pack' }));
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect(screen.getByText(editedStory)).toBeTruthy();
    expect(screen.getAllByText('Edited by you').length).toBeGreaterThan(0);
  });

  it('adds checked practice pages for class or home, which clear the sign-off and reach the export', async () => {
    await openZambiaPack();
    fireEvent.click(screen.getByLabelText(/I have read the pack and checked the pictures/));
    fireEvent.click(screen.getByRole('button', { name: 'Picture sheet' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add a practice page for class' }));
    const firstPreview = await screen.findByRole('tabpanel', { name: 'Practice 1' });
    await within(firstPreview).findByRole('link', { name: /Open full size\s*:\s*practice page 1/ });
    expect(vi.mocked(api.previewZambiaEcePdf).mock.calls.some((call) => call[1] === 'practice-1')).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Add one to take home' }));
    const homePreview = await screen.findByRole('tabpanel', { name: 'Practice 2' });
    await within(homePreview).findByRole('link', { name: /Open full size\s*:\s*practice page 2/ });
    expect(vi.mocked(api.previewZambiaEcePdf).mock.calls.some((call) => call[1] === 'practice-2')).toBe(true);
    expect(screen.getByText('Practice page 1')).toBeTruthy();
    expect((screen.getAllByRole('combobox', { name: /^Use for practice page/ }) as HTMLSelectElement[]).map((select) => select.value)).toEqual(['class', 'home']);
    expect((screen.getByLabelText(/I have read the pack and checked the pictures/) as HTMLInputElement).checked).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Remove practice page 1' }));
    const remainingPreview = await screen.findByRole('tabpanel', { name: 'Practice 1' });
    await within(remainingPreview).findByRole('link', { name: /Open full size\s*:\s*practice page 1/ });
    expect(vi.mocked(api.previewZambiaEcePdf).mock.calls.findLast((call) => call[1] === 'practice-1')?.[0].learnerSheet.practicePages?.[0]?.use).toBe('home');
    const firstTab = screen.getByRole('tab', { name: 'Practice 1' });
    fireEvent.keyDown(firstTab, { key: 'Home' });
    expect(screen.getByRole('tab', { name: 'Picture sheet' })).toHaveProperty('tabIndex', 0);
    expect(document.activeElement).toBe(screen.getByRole('tab', { name: 'Picture sheet' }));
    expect(screen.queryByRole('tabpanel', { name: 'Practice 1' })).toBeNull();
    expect(screen.getAllByRole('tabpanel')).toHaveLength(1);
    expect((screen.getAllByRole('combobox', { name: /^Use for practice page/ }) as HTMLSelectElement[]).map((select) => select.value)).toEqual(['home']);
    fireEvent.click(screen.getByLabelText(/I have read the pack and checked the pictures/));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    await screen.findByRole('heading', { name: 'Print' });
    for (const label of [/private information/, /practises only part of the competence/]) fireEvent.click(screen.getByLabelText(label));
    fireEvent.click(screen.getByRole('button', { name: /Download the whole pack/ }));
    await waitFor(() => expect(vi.mocked(api.exportZambiaEcePdf).mock.calls[0]?.[0].learnerSheet.practicePages?.map((page) => page.use)).toEqual(['home']));
  });

  it('retries an extra-practice preview without losing the page and refreshes its colour and school heading', async () => {
    await openZambiaPack();
    fireEvent.click(screen.getByRole('button', { name: 'Picture sheet' }));
    await screen.findByRole('link', { name: /Open full size\s*:\s*picture sheet/ });
    vi.mocked(api.previewZambiaEcePdf).mockRejectedValueOnce(new api.RequestError('Preview unavailable', 'EXPORT_FAILED'));
    fireEvent.click(screen.getByRole('button', { name: 'Add one to take home' }));
    const preview = await screen.findByRole('tabpanel', { name: 'Practice 1' });
    expect(await within(preview).findByText(/Your edits are still here/)).toBeTruthy();
    fireEvent.click(within(preview).getByRole('button', { name: 'Try preview again' }));
    await within(preview).findByRole('link', { name: /Open full size\s*:\s*practice page 1/ });
    fireEvent.change(screen.getByRole('combobox', { name: 'Picture version' }), { target: { value: 'colour' } });
    await waitFor(() => expect(vi.mocked(api.previewZambiaEcePdf).mock.calls.some((call) => call[1] === 'practice-1' && call[3] === true)).toBe(true));
    fireEvent.change(screen.getByLabelText('School name'), { target: { value: 'Practice School' } });
    await waitFor(() => expect(vi.mocked(api.previewZambiaEcePdf).mock.calls.some((call) => call[1] === 'practice-1' && call[4]?.schoolName === 'Practice School')).toBe(true));
    expect(screen.getByRole('combobox', { name: 'Use for practice page 1' })).toHaveProperty('value', 'home');
    expect(api.generateZambiaEcePack).toHaveBeenCalledTimes(1);
  });

  it('has one picture-version control and requires another picture review when that version changes', async () => {
    await openZambiaPack();
    fireEvent.click(screen.getByRole('button', { name: 'Picture sheet' }));
    await screen.findByRole('region', { name: 'Print previews' });
    // With no practice pages there is nothing to choose between, so no preview tabs are shown.
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.getAllByRole('combobox', { name: 'Picture version' })).toHaveLength(1);
    expect(screen.queryByRole('switch', { name: 'Pictures in colour' })).toBeNull();
    fireEvent.click(screen.getByLabelText(/I have read the pack and checked the pictures/));
    fireEvent.change(screen.getByRole('combobox', { name: 'Picture version' }), { target: { value: 'colour' } });
    expect(screen.getByLabelText(/I have read the pack and checked the pictures/)).toHaveProperty('checked', false);
    expect(screen.getByRole('button', { name: 'Continue to print' })).toHaveProperty('disabled', true);
    expect(api.generateZambiaEcePack).toHaveBeenCalledTimes(1);
  });

  it('uses the reviewed icon plural in the learner-sheet summary', async () => {
    const pack = zambiaPackFixture();
    const countTask = pack.learnerSheet.tasks.find((task) => task.kind === 'count-and-circle');
    if (!countTask) throw new Error('Missing count task fixture.');
    countTask.groups[0] = { ...countTask.groups[0]!, iconKey: 'mango-outline' };
    vi.mocked(api.generateZambiaEcePack).mockResolvedValueOnce({ pack, demoLabel: 'Demo content — not from live Muse' });
    await openZambiaPack();
    fireEvent.click(screen.getByRole('button', { name: 'Picture sheet' }));
    expect(screen.getByText(/2 mangoes/)).toBeTruthy();
  });

  it('keeps edits after failed preview and export', async () => {
    vi.mocked(api.previewZambiaEcePdf).mockRejectedValueOnce(new api.RequestError('Preview unavailable', 'EXPORT_FAILED'));
    await openZambiaPack();
    const editedStory = 'Tandi counts oranges safely in Chipata.';
    fireEvent.click(screen.getByRole('button', { name: 'Picture sheet' }));
    expect(await screen.findByText(/Your edits are still here/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Teacher card/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Edit teacher card' }));
    fireEvent.change(screen.getByLabelText('Story to read aloud'), { target: { value: editedStory } });
    fireEvent.click(screen.getByLabelText(/I have read the pack and checked the pictures/));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    await screen.findByRole('heading', { name: 'Print' });
    for (const checkbox of screen.getAllByRole('checkbox')) fireEvent.click(checkbox);
    vi.mocked(api.exportZambiaEcePdf).mockRejectedValueOnce(new api.RequestError('Export unavailable', 'EXPORT_FAILED'));
    fireEvent.click(screen.getByRole('button', { name: /Download the whole pack/ }));
    expect(await screen.findByText(/Your changes are still here/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByText(editedStory)).toBeTruthy();
  });

  it('explains once why the downloads are disabled', async () => {
    await openZambiaPack();
    fireEvent.click(screen.getByLabelText(/I have read the pack and checked the pictures/));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    await screen.findByRole('heading', { name: 'Print' });
    expect(screen.getAllByText('Tick both boxes above to download.')).toHaveLength(1);
    expect((screen.getByRole('button', { name: /Download the whole pack/ }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe('Choose step', () => {
  it('opens on the example outcome and goes back to any choice from the trail', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    expect(screen.getByRole('heading', { name: 'Learning outcome' })).toBeTruthy();
    expect((screen.getByRole('radio', { name: /Convert between bases/ }) as HTMLInputElement).checked).toBe(true);
    // The syllabus letters are shown as words beside the wording.
    expect(screen.getAllByText('Understanding (u)').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Change class: Senior 1' }));
    expect(screen.getByRole('heading', { name: 'Which class?' })).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Class' })).toBeTruthy();
  });

  it('asks for the term, then lists its topics with honest readiness counts and shows each outcome in syllabus wording', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Change term: Term 1' }));
    expect(screen.getByRole('heading', { name: 'Which term?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Term 3/ }));
    const algebra = screen.getByRole('button', { name: /Algebra 1/ });
    expect(algebra.textContent).toMatch(/2 of \d+ outcomes ready/);
    fireEvent.click(algebra);
    // The syllabus letters become coloured tags beside the exact wording.
    expect(screen.getAllByText('evaluate algebraic expressions by substituting numerical values.').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Understanding (u)').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Skills (s)').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByText('Syllabus details for this outcome'));
    expect(screen.getByText('The learner forms and uses simple algebraic expressions.')).toBeTruthy();
    expect(screen.getByText(/label this topic differently/)).toBeTruthy();
  });

  it('suggests a larger workbook for an outcome with more teaching time, and lets the teacher change it', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'Change term: Term 1' }));
    fireEvent.click(screen.getByRole('button', { name: /^Term 2/ }));
    fireEvent.click(screen.getByRole('button', { name: /Data collection and presentation/ }));
    expect(screen.getByText(/about 4 h of teaching time/)).toBeTruthy();
    expect((screen.getByLabelText('Short-response items') as HTMLSelectElement).value).toBe('8');
    expect((screen.getByLabelText(/Situation of Integration/) as HTMLInputElement).checked).toBe(true);
    fireEvent.change(screen.getByLabelText('Short-response items'), { target: { value: '3' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use the suggestion' }));
    expect((screen.getByLabelText('Short-response items') as HTMLSelectElement).value).toBe('8');
  });

  it('searches topics across the class and explains why Generate is unavailable', async () => {
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /^Change topic/ }));
    fireEvent.change(screen.getByLabelText('Search topics and outcomes'), { target: { value: 'bearing' } });
    expect(screen.getAllByRole('button', { name: /outcomes ready/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: /outcomes ready/ }));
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
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect(vi.mocked(api.generateDraft).mock.calls[0]?.[0]).toMatchObject({ objectiveId: 'UG-LS-MATH-2019-S1-T1-NB-002', difficulty: 'challenging',
      sections: { guided: 2, short: 6, extended: 1, integration: true } });
    expect(screen.getByRole('heading', { name: 'Section A: Guided practice' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Section B: Short-response items' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Section C: Item 1' })).toBeTruthy();
    expect(screen.getAllByText('Demo draft').length).toBeGreaterThan(0);
  });

  it('in AI mode shows the checked prepared draft at once, then swaps in Muse wording when it passes', async () => {
    vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'meta', availableProviders: ['mock', 'meta'], promptVersion: 'test' });
    const { museItems: _muse, preparedPassages: _prepared, ...base } = makeWorkbook();
    const prepared = { ...base, provider: 'meta' as const, preparedPassages: ['extended-1', 'extended-1-b'] };
    let finish: (value: ReturnType<typeof generated>) => void = () => undefined;
    const full = new Promise<ReturnType<typeof generated>>((resolve) => { finish = resolve; });
    vi.mocked(api.generateDraft).mockResolvedValueOnce(generated(prepared)).mockReturnValueOnce(full);
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'AI (Muse)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect(vi.mocked(api.generateDraft).mock.calls[0]?.[0]).toMatchObject({ provider: 'meta', stage: 'prepared' });
    expect(vi.mocked(api.generateDraft).mock.calls[1]?.[0]).not.toHaveProperty('stage');
    expect(screen.getAllByText(/Muse is writing the stories/).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Muse writing…').length).toBeGreaterThan(0);
    expect(screen.queryByText('Prepared wording')).toBeNull();
    for (const name of ['Easier version of Section C: Item 1', 'Harder version of Section C: Item 1']) {
      expect((screen.getByRole('button', { name }) as HTMLButtonElement).disabled).toBe(true);
    }
    expect((screen.getByRole('button', { name: 'Continue to print' }) as HTMLButtonElement).disabled).toBe(true);
    const printStep = within(screen.getByRole('navigation', { name: 'Workbook steps' })).getByRole('button', { name: 'Print' });
    expect(printStep.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(printStep);
    expect(screen.getByRole('heading', { name: 'Check and edit' })).toBeTruthy();
    finish(generated({ ...base, provider: 'meta', museItems: ['extended-1'], activities: base.activities.map((activity) => activity.id === 'extended-1' ? { ...activity, title: 'A new situation from Muse' } : activity) }));
    expect(await screen.findByText('A new situation from Muse')).toBeTruthy();
    expect(screen.queryAllByText(/Muse is writing the stories/)).toHaveLength(0);
    expect(screen.getByText('Written by Muse')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Continue to print' }) as HTMLButtonElement).disabled).toBe(false);
    expect(printStep.getAttribute('aria-disabled')).toBeNull();
  });

  it('keeps the prepared draft, labelled, when Muse fails after it was shown', async () => {
    vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'meta', availableProviders: ['mock', 'meta'], promptVersion: 'test' });
    const prepared = { ...makeWorkbook(), provider: 'meta' as const, preparedPassages: ['extended-1', 'extended-1-b'] };
    vi.mocked(api.generateDraft).mockResolvedValueOnce(generated(prepared)).mockRejectedValueOnce(new api.RequestError('private provider text', 'MODEL_TIMEOUT'));
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: 'AI (Muse)' }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    await screen.findByRole('heading', { name: 'Check and edit' });
    expect((await screen.findAllByText(/Muse could not reword this draft/)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/private provider text/)).toBeNull();
    expect(screen.getByRole('heading', { name: 'Section C: Item 1' })).toBeTruthy();
    expect(screen.getAllByText('Prepared wording').length).toBeGreaterThan(0);
    expect((screen.getByRole('button', { name: 'Continue to print' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('keeps the current draft and shows a plain message when generation fails', async () => {
    await openDraft();
    vi.mocked(api.generateDraft).mockRejectedValueOnce(new api.RequestError('private provider text', 'MODEL_TIMEOUT'));
    fireEvent.click(screen.getByRole('button', { name: 'Back to Choose' }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    expect(await screen.findByText(/Drafting took too long/)).toBeTruthy();
    expect(screen.queryByText(/private provider text/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Check' }));
    expect(screen.getByRole('heading', { name: 'Section A: Guided practice' })).toBeTruthy();
  });
});

describe('Review step', () => {
  it('edits with Save and Cancel, marks the section as edited and can restore the original', async () => {
    await openDraft();
    const guided = card('guided');
    fireEvent.click(within(guided).getAllByRole('button', { name: /^Edit Section/ })[0] as HTMLElement);
    fireEvent.change(within(guided).getByLabelText('Instructions'), { target: { value: 'Discarded wording.' } });
    fireEvent.click(within(guided).getByRole('button', { name: 'Cancel' }));
    expect(within(card('guided')).queryByText('Discarded wording.')).toBeNull();
    fireEvent.click(within(card('guided')).getAllByRole('button', { name: /^Edit Section/ })[0] as HTMLElement);
    fireEvent.change(within(card('guided')).getByLabelText('Instructions'), { target: { value: 'Read carefully.' } });
    fireEvent.click(within(card('guided')).getByRole('button', { name: 'Save changes' }));
    expect(within(card('guided')).getByText('Edited')).toBeTruthy();
    expect(within(card('guided')).getByText('Read carefully.')).toBeTruthy();
    fireEvent.click(within(card('guided')).getByRole('button', { name: /^Restore original/ }));
    expect(within(card('guided')).getByText('Read each story.')).toBeTruthy();
  });

  it('keeps a wrong edited answer in Check until it is resolved, including direct Print links', async () => {
    await openDraft();
    fireEvent.click(within(card('short')).getAllByRole('button', { name: /^Edit Section/ })[0] as HTMLElement);
    fireEvent.change(within(card('short')).getAllByLabelText(/Expected answer/)[0] as HTMLElement, { target: { value: '40' } });
    fireEvent.click(within(card('short')).getByRole('button', { name: 'Save changes' }));
    expect(await within(card('short')).findByText(/The answer should be 39/)).toBeTruthy();
    expect(screen.getByText(/1 item needs fixing/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Continue to print' }) as HTMLButtonElement).disabled).toBe(true);
    const printStep = within(screen.getByRole('navigation', { name: 'Workbook steps' })).getByRole('button', { name: 'Print' });
    expect(printStep.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(printStep);
    expect(screen.getByText(/Fix 1 item in Check first/)).toBeTruthy();
    act(() => { window.history.pushState(null, '', '/uganda/export'); window.dispatchEvent(new PopStateEvent('popstate')); });
    await waitFor(() => expect(window.location.pathname).toBe('/uganda/review'));
    expect(screen.getByRole('heading', { name: 'Check and edit' })).toBeTruthy();
    expect(api.exportPdf).not.toHaveBeenCalled();
    fireEvent.click(within(card('short')).getByRole('button', { name: /^Restore original/ }));
    expect((screen.getByRole('button', { name: 'Continue to print' }) as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    expect(screen.getByRole('heading', { name: 'Print', level: 1 })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Download the/ }).every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
  });

  it('regenerates one section in place, using the draft plan and a focus, and can undo it', async () => {
    await openDraft();
    const replacement = makeWorkbook();
    const extended = replacement.activities.find((activity) => activity.id === 'extended-1');
    if (!extended) throw new Error('Missing extended item.');
    vi.mocked(api.generateDraft).mockResolvedValueOnce(generated({ ...replacement, activities: [{ ...extended, title: 'A new situation' }] }));
    fireEvent.click(within(card('extended-1')).getByRole('button', { name: /^New version/ }));
    expect(await within(card('extended-1')).findByText('A new situation')).toBeTruthy();
    expect(vi.mocked(api.generateDraft).mock.calls[1]?.[0]).toMatchObject({ focus: 'extended-1', sections: { guided: 2, short: 2, extended: 1, integration: false } });
    fireEvent.click(within(card('extended-1')).getByRole('button', { name: /^Undo last change/ }));
    expect(within(card('extended-1')).getByText("A coffee cooperative's record in Nebbi")).toBeTruthy();
  });

  it.each(['easier', 'harder'] as const)('adjusts an extended item to %s and can undo it', async (adjust) => {
    await openDraft();
    const replacement = makeWorkbook();
    const extended = replacement.activities.find((activity) => activity.id === 'extended-1');
    if (!extended) throw new Error('Missing extended item.');
    vi.mocked(api.generateDraft).mockResolvedValueOnce(generated({ ...replacement, activities: [{ ...extended, title: 'A new situation' }] }));
    fireEvent.click(within(card('extended-1')).getByRole('button', { name: adjust === 'easier' ? 'Easier version of Section C: Item 1' : 'Harder version of Section C: Item 1' }));
    expect(await within(card('extended-1')).findByText('A new situation')).toBeTruthy();
    expect(vi.mocked(api.generateDraft).mock.calls[1]?.[0]).toMatchObject({ focus: 'extended-1', adjust, sections: { guided: 2, short: 2, extended: 1, integration: false } });
    fireEvent.click(within(card('extended-1')).getByRole('button', { name: /^Undo last change/ }));
    expect(within(card('extended-1')).getByText("A coffee cooperative's record in Nebbi")).toBeTruthy();
  });

  it('shows common mistakes only when answers are visible', async () => {
    const workbook = makeWorkbook();
    const source = workbook.activities.find((a) => a.section === 'short')?.questions[0];
    if (!source) throw new Error('Missing fixture question.');
    const task = { skill: 'percentage-amount' as const, amount: 80, percent: 25, unit: 'number' as const };
    const withNotes = { ...workbook, activities: workbook.activities.map((a) => a.section !== 'short' ? a : { ...a, questions: [{
      ...source, kind: 'math-task' as const, task, expectedAnswer: '20', mistakes: [{ code: 'percent-no-hundred' as const, wrongAnswer: '2000',
        note: 'The learner multiplied without dividing by one hundred.', origin: 'prepared' as const }],
    }] }) };
    // Reuse the prepared task prompt rather than writing a workbook item.
    vi.mocked(api.generateDraft).mockResolvedValue(generated(withNotes));
    await openDraft();
    expect(screen.queryByText(/Common mistake:/)).toBeNull();
    fireEvent.click(screen.getByLabelText('Show answers and scoring'));
    expect(screen.getByText((_, element) => element?.tagName === 'STRONG' && plainText(element) === 'Common mistake: 2000.')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Show answers and scoring'));
    expect(screen.queryByText(/Common mistake:/)).toBeNull();
  });

  it('shows answers with proposed scoring only when asked', async () => {
    await openDraft();
    expect(screen.queryByText('Proposed scoring (not an official scheme)')).toBeNull();
    fireEvent.click(screen.getByLabelText('Show answers and scoring'));
    expect(screen.getAllByText('Proposed scoring (not an official scheme)').length).toBeGreaterThan(0);
    expect(within(card('short')).getAllByText(/39/).length).toBeGreaterThan(0);
  });

  it('opens the studio at Choose and keeps a saved draft one click away under Your work', async () => {
    const workbook = makeWorkbook();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ workbook, original: workbook, editedIds: [], reviewed: false }));
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Choose what to practise' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Current workbook' }));
    expect(await screen.findByRole('heading', { name: 'Check and edit' })).toBeTruthy();
  });

  it('asks in the page, not with a browser prompt, before replacing an edited draft', async () => {
    await openDraft();
    fireEvent.click(within(card('guided')).getAllByRole('button', { name: /^Edit Section/ })[0] as HTMLElement);
    fireEvent.change(within(card('guided')).getByLabelText('Instructions'), { target: { value: 'My wording.' } });
    fireEvent.click(within(card('guided')).getByRole('button', { name: 'Save changes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back to Choose' }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    expect(await screen.findByRole('heading', { name: 'Replace your edited draft?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep my draft' }));
    await waitFor(() => expect(vi.mocked(api.generateDraft)).toHaveBeenCalledTimes(1));
  });
});

describe('Export step', () => {
  it('shows completion in a pop-up and keeps the download area clear', async () => {
    await openDraft();
    const notices = screen.getByRole('region', { name: 'Notifications' });
    expect(within(notices).getByText('Draft saved on this device.')).toBeTruthy();
    fireEvent.click(within(notices).getByRole('button', { name: 'Dismiss notification' }));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    fireEvent.click(screen.getByLabelText(/I have reviewed this workbook/));
    expect(within(notices).queryByText('Draft saved on this device.')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Download the student workbook' }));
    expect(await within(notices).findByText('Student workbook downloaded.')).toBeTruthy();
    expect(document.getElementById('download-status-student')?.textContent).toBe('');
  });

  it('keeps storage failures on the page and does not announce a successful save', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('Storage blocked'); });
    await openDraft();
    expect(await screen.findByText(/This browser is not saving drafts/)).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Notifications' })).queryByText('Draft saved on this device.')).toBeNull();
  });

  it('opens real previews on request and retries a failed preview without signing off the workbook', async () => {
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    expect(vi.mocked(api.previewPdf)).not.toHaveBeenCalled();
    const learnerFile = screen.getByRole('region', { name: "Learners' copy" });
    vi.mocked(api.previewPdf).mockRejectedValueOnce(new api.RequestError('PDF unavailable', 'EXPORT_FAILED'));
    fireEvent.click(within(learnerFile).getByRole('button', { name: 'Preview the student workbook' }));
    const retry = await within(learnerFile).findByRole('button', { name: 'Try preview again' });
    expect(vi.mocked(api.previewPdf).mock.calls.map((call) => call[1])).toEqual(['student']);
    fireEvent.click(retry);
    expect(await within(learnerFile).findByRole('link', { name: 'Open the student workbook PDF in a new tab' })).toBeTruthy();
    expect(vi.mocked(api.previewPdf).mock.calls.map((call) => call[1])).toEqual(['student', 'student']);
    expect((screen.getByRole('button', { name: 'Download the student workbook' }) as HTMLButtonElement).disabled).toBe(true);
    const teacherFile = screen.getByRole('region', { name: "Teacher's copy" });
    fireEvent.click(within(teacherFile).getByRole('button', { name: 'Preview the answer key' }));
    expect(await within(teacherFile).findByRole('link', { name: 'Open the answer key PDF in a new tab' })).toBeTruthy();
    expect(vi.mocked(api.previewPdf).mock.calls.map((call) => call[1])).toEqual(['student', 'student', 'answer-key']);
    expect(within(learnerFile).queryByRole('link')).toBeNull();
  });

  it('takes the teacher directly to the sign-off when downloads are blocked', async () => {
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    fireEvent.click(screen.getByRole('button', { name: 'Review workbook' }));
    expect(document.activeElement).toBe(screen.getByLabelText(/I have reviewed this workbook/));
    expect(vi.mocked(api.exportPdf)).not.toHaveBeenCalled();
  });

  it('requires one review sign-off that covers the notes, then downloads two separate PDFs', async () => {
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    const [student, key] = screen.getAllByRole('button', { name: /^Download the/ }) as HTMLButtonElement[];
    expect(student?.disabled).toBe(true);
    expect(screen.getByText('Tick “I have reviewed this workbook” to download.')).toBeTruthy();
    expect(screen.getByText('Notes for you')).toBeTruthy();
    fireEvent.click(screen.getByLabelText(/I have reviewed this workbook and read the notes/));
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
    fireEvent.click(screen.getByRole('button', { name: 'Change class: Senior 1' }));
    const input = document.querySelector('.paper-upload input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['photo'], 'mock-exam.jpg', { type: 'image/jpeg' })] } });
    expect(await screen.findByText(/Change a base-five count to base ten/)).toBeTruthy();
    expect(screen.getByText(/No matching outcome with practice ready yet/)).toBeTruthy();
    expect(vi.mocked(api.analysePaper).mock.calls[0]?.[0]).toMatchObject({ file: { name: 'mock-exam.jpg', mediaType: 'image/jpeg' } });
    fireEvent.click(screen.getByRole('button', { name: /^Practise this outcome/ }));
    expect((screen.getByRole('radio', { name: /Convert between bases/ }) as HTMLInputElement).checked).toBe(true);
  });

  it('keeps a record of checked papers on this device without the page, and opens the panel from the sidebar', async () => {
    vi.mocked(api.analysePaper).mockResolvedValue({ provider: 'meta', demo: false, durationMs: 1200, items: [
      { label: '2', summary: 'Change a base-five count to base ten.', outcomeId: 'UG-LS-MATH-2019-S1-T1-NB-002', confidence: 'high', reason: 'A base conversion.' },
    ] });
    const first = render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    fireEvent.click(screen.getByRole('button', { name: 'Change class: Senior 1' }));
    expect(screen.getByRole('heading', { name: 'Start from a past paper' })).toBeTruthy();
    const input = document.querySelector('.paper-upload input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['secret-page-bytes'], 'term-two-test.jpg', { type: 'image/jpeg' })] } });
    expect(await screen.findByText(/Muse read term-two-test.jpg and found 1 question/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Papers you have checked (1)' })).toBeTruthy();
    const saved = localStorage.getItem('somapath.papers.v1') ?? '';
    expect(saved).toContain('term-two-test.jpg');
    expect(saved).not.toContain(btoa('secret-page-bytes'));
    first.unmount();

    render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    fireEvent.click(screen.getAllByRole('button', { name: 'From a past paper' })[0]!);
    await waitFor(() => expect(document.activeElement?.id).toBe('past-paper-heading'));
    expect(screen.getByText('term-two-test.jpg', { selector: 'strong' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Remove term-two-test.jpg' }));
    expect(screen.queryByText('term-two-test.jpg', { selector: 'strong' })).toBeNull();
    expect(localStorage.getItem('somapath.papers.v1')).toBeNull();
  });

  it('shows wording suggestions and applies one only when the teacher chooses', async () => {
    vi.mocked(api.reviewWording).mockResolvedValue({ provider: 'meta', demo: false, durationMs: 900, issues: [
      { passageId: 'guided::guided-q1', type: 'unclear', quote: 'counts 33 (base 5) bags of coffee', suggestion: 'records 33 (base 5) bags of coffee at the store', explanation: 'Says where the count happens.' },
    ] });
    vi.mocked(api.getHealth).mockResolvedValue({ status: 'ok', modelProvider: 'meta', availableProviders: ['meta', 'mock'], promptVersion: 'test' });
    await openDraft();
    fireEvent.click(await screen.findByRole('button', { name: 'Check wording with Muse' }));
    expect(await screen.findByText('Says where the count happens.')).toBeTruthy();
    expect(plainText(card('guided'))).toContain('counts 33 (base 5) bags of coffee');
    fireEvent.click(screen.getByRole('button', { name: /^Apply/ }));
    await waitFor(() => expect(plainText(card('guided'))).toContain('records 33 (base 5) bags of coffee at the store'));
  });
});

describe('Focus and accessible names', () => {
  it('explains unavailable steps to keyboard users and focuses the Review heading after Generate', async () => {
    render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    const reviewStep = screen.getByRole('button', { name: 'Check' });
    expect(reviewStep.getAttribute('aria-disabled')).toBe('true');
    expect(document.getElementById(reviewStep.getAttribute('aria-describedby') ?? '')?.textContent).toMatch(/Generate a draft first/);
    fireEvent.click(reviewStep);
    expect(screen.getByRole('heading', { name: 'Choose what to practise' })).toBeTruthy();
    await clickGenerateDraft();
    const heading = await screen.findByRole('heading', { name: 'Check and edit' });
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(screen.queryByText(/No AI service is used/)).toBeNull();
    expect(screen.getByText(/Switch to AI \(Muse\) to have Muse write it/)).toBeTruthy();
  });

  it('focuses the first editor field, returns focus to Edit after Cancel and Save, and names repeated controls', async () => {
    await openDraft();
    const editName = 'Edit Section B: Short-response items';
    fireEvent.click(within(card('short')).getAllByRole('button', { name: editName })[0] as HTMLElement);
    await waitFor(() => expect(document.activeElement).toBe(within(card('short')).getByLabelText('Instructions')));
    fireEvent.click(within(card('short')).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(document.activeElement).toBe(within(card('short')).getByRole('button', { name: editName })));
    fireEvent.click(within(card('short')).getByRole('button', { name: editName }));
    fireEvent.click(await within(card('short')).findByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(document.activeElement).toBe(within(card('short')).getByRole('button', { name: editName })));
    expect(within(card('short')).getByRole('button', { name: 'New version of Section B: Short-response items' })).toBeTruthy();
    expect(card('short').querySelector('summary')?.textContent).toBe('Copy Section B: Short-response items, question 1');
  });

  it('moves focus to the section heading after a new version and after Undo', async () => {
    await openDraft();
    const replacement = makeWorkbook();
    const extended = replacement.activities.find((activity) => activity.id === 'extended-1');
    if (!extended) throw new Error('Missing extended item.');
    vi.mocked(api.generateDraft).mockResolvedValueOnce(generated({ ...replacement, activities: [{ ...extended, title: 'A new situation' }] }));
    fireEvent.click(within(card('extended-1')).getByRole('button', { name: /^New version/ }));
    await within(card('extended-1')).findByText('A new situation');
    const heading = within(card('extended-1')).getByRole('heading', { level: 2 });
    await waitFor(() => expect(document.activeElement).toBe(heading));
    heading.blur();
    fireEvent.click(within(card('extended-1')).getByRole('button', { name: /^Undo last change/ }));
    await waitFor(() => expect(document.activeElement).toBe(within(card('extended-1')).getByRole('heading', { level: 2 })));
  });

  it('focuses the Export heading and keeps focus on Download while announcing its status', async () => {
    let finish: (value: Blob) => void = () => { throw new Error('Request not started'); };
    vi.mocked(api.exportPdf).mockImplementationOnce(() => new Promise((resolve) => { finish = resolve; }));
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Print' })));
    fireEvent.click(screen.getByLabelText(/I have reviewed this workbook/));
    const download = screen.getByRole('button', { name: 'Download the student workbook' });
    download.focus();
    fireEvent.click(download);
    expect(download.getAttribute('aria-busy')).toBe('true');
    expect(download.textContent).toContain('Preparing student workbook…');
    expect(download.querySelector('.spinner[aria-hidden="true"]')).toBeTruthy();
    fireEvent.click(download);
    expect(api.exportPdf).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(download);
    await act(async () => finish(new Blob(['%PDF-FAKE'], { type: 'application/pdf' })));
    expect(await screen.findByText('Student workbook downloaded.')).toBeTruthy();
    expect(download.getAttribute('aria-busy')).toBe('false');
    expect(document.activeElement).toBe(download);
    expect(download.getAttribute('aria-describedby')).toBe('download-status-student');
  });

  it('moves focus to the chosen outcome after a past-paper match', async () => {
    vi.mocked(api.analysePaper).mockResolvedValue({ provider: 'mock', demo: true, durationMs: 0, items: [
      { label: '3(b)', summary: 'Change a base-five count to base ten.', outcomeId: 'UG-LS-MATH-2019-S1-T1-NB-002', confidence: 'high', reason: 'A base conversion.' },
    ] });
    render(<App />);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    fireEvent.click(screen.getByRole('button', { name: 'Change class: Senior 1' }));
    await screen.findByText(/the file you choose is not sent to Muse/);
    const input = document.querySelector('.paper-upload input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['photo'], 'mock-exam.jpg', { type: 'image/jpeg' })] } });
    fireEvent.click(await screen.findByRole('button', { name: /^Practise this outcome for Senior 1/ }));
    const radio = screen.getByRole('radio', { name: /Convert between bases/ });
    await waitFor(() => expect(document.activeElement).toBe(radio));
  });

  it('labels the demo wording check honestly and focuses its results', async () => {
    vi.mocked(api.reviewWording).mockResolvedValue({ provider: 'mock', demo: true, durationMs: 0, issues: [] });
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: 'Run the demo wording check' }));
    const results = await screen.findByRole('heading', { name: 'Wording check results' });
    await waitFor(() => expect(document.activeElement).toBe(results));
  });

  it('describes S1 to S4 mathematics in About, with coverage counted from the catalogue', async () => {
    window.history.replaceState(null, '', '/about');
    render(<App />);
    await screen.findByRole('heading', { name: /From a curriculum outcome to practice/ });
    const about = document.getElementById('main') as HTMLElement;
    expect(about.textContent).toMatch(/Senior 1 to Senior 4/);
    expect(about.textContent).toMatch(/NCDC has not reviewed or approved it/);
    await waitFor(() => expect(about.querySelectorAll('.about-coverage li').length).toBeGreaterThan(0));
  });
});

it('shows the lesson plan row on the Uganda Export step', async () => {
  await openDraft();
  fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
  expect(await screen.findByText('Lesson plan (40 minutes)')).toBeTruthy();
});

it('reorders Section B questions and undoes the move', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  await openDraft();
  const section = card('short');
  const before = Array.from(section.querySelectorAll('ol > li')).map((item) => item.id);
  fireEvent.click(within(section).getByRole('button', { name: 'Move question 2 in Section B: Short-response items earlier' }));
  expect(Array.from(section.querySelectorAll('ol > li')).map((item) => item.id)).toEqual([before[1], before[0]]);
  expect(within(section).getByRole('button', { name: 'Move question 1 in Section B: Short-response items earlier' })).toHaveProperty('disabled', true);
  expect(within(card('extended-1')).queryByRole('button', { name: /Move question/ })).toBeNull();
  const first = section.querySelector('ol > li');
  if (!(first instanceof HTMLElement)) throw new Error('Missing question');
  fireEvent.click(within(first).getByRole('button', { name: 'Question as text' }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^1\. /)));
  fireEvent.click(within(section).getByRole('button', { name: /Undo last change/ }));
  expect(Array.from(section.querySelectorAll('ol > li')).map((item) => item.id)).toEqual(before);
});
