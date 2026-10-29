// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App.tsx';
import { syllabusKinds } from './lib/syllabus-kinds.ts';
import * as api from './lib/api/index.ts';
import { STORAGE_KEY } from './features/workbook/session.ts';
import { fixtureCatalogue, makeWorkbook } from './features/workbook/workbook-fixture.test-data.ts';
import { zambiaCatalogueFixture, zambiaPackFixture, zambiaPreviewFixture } from './features/zambia-ece/zambia-ece-fixture.test-data.ts';
import { CurriculumTopicSchema, ObjectiveSchema, defaultTermLessons, isPracticeObjective, preparedTermPlan } from '@somapath/shared';
import englishOutcomes from '../../backend/data/curriculum/objectives-uganda-lower-secondary-english.json';
import englishTopics from '../../backend/data/curriculum/topics-uganda-lower-secondary-english.json';

vi.mock('./lib/api/index.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('./lib/api/index.ts')>(),
  getHealth: vi.fn(), listObjectives: vi.fn(), generateDraft: vi.fn(), exportPdf: vi.fn(), previewPdf: vi.fn(), downloadBlob: vi.fn(),
  analysePaper: vi.fn(), reviewWording: vi.fn(),
  planTerm: vi.fn(),
  listZambiaEceCatalogue: vi.fn(), generateZambiaEcePack: vi.fn(), checkZambiaEcePack: vi.fn(),
  previewZambiaEcePdf: vi.fn(), exportZambiaEcePdf: vi.fn(),
}));
const generated = (workbook = makeWorkbook()) => ({ workbook, validation: { issues: [] }, generation: { provider: workbook.provider, model: 'demo', durationMs: 0, promptVersion: 'test' } });

async function openDraft() {
  render(<App />);
  fireEvent.click(await screen.findByRole('button', { name: 'Generate draft' }));
  await screen.findByRole('heading', { name: 'Check and edit' });
}
function card(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing ${id}.`);
  return element;
}

beforeEach(() => {
  localStorage.clear(); vi.resetAllMocks();
  // Every test starts at the root address, as a teacher opening the app does.
  window.history.replaceState(null, '', '/');
  sessionStorage.clear();
  // Most tests start inside the Uganda studio, as a returning teacher does; the welcome tests clear this.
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
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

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
  it('generates, checks title edits, preserves them on a failed call and opens Choose on the row outcome', async () => {
    const { catalogue, plan } = preparePlanner();
    const title = await openPlanner();
    expect(screen.getByText(/Plan checks passed/)).toBeTruthy();
    fireEvent.change(title, { target: { value: 'x'.repeat(61) } });
    expect(screen.getByText(/Plan checks failed/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Print term plan' }).hasAttribute('disabled')).toBe(true);
    fireEvent.change(title, { target: { value: 'Review' } });
    expect(screen.getByText(/Plan checks passed/)).toBeTruthy();
    expect(screen.getByText(/Edited by you/)).toBeTruthy();
    vi.mocked(api.planTerm).mockRejectedValue(new Error('offline'));
    fireEvent.click(screen.getByRole('button', { name: 'Draft term plan' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Draft a new plan' }));
    await screen.findByRole('alert');
    expect((screen.getByLabelText('Lesson title, week 1, lesson 1') as HTMLInputElement).value).toBe('Review');
    fireEvent.click(screen.getAllByRole('button', { name: 'Make a workbook' })[0] as HTMLElement);
    await screen.findByRole('heading', { name: 'Choose what to practise' });
    const firstId = plan.weeks[0]?.lessons[0]?.outcomeId;
    const selected = document.querySelector<HTMLInputElement>('input[name="outcome"]:checked');
    expect(selected?.closest('label')?.textContent).toContain(syllabusKinds(catalogue.objectives.find((outcome) => outcome.id === firstId)?.objectiveText ?? '').text);
    fireEvent.click(screen.getByRole('button', { name: 'Plan a whole term' }));
    expect((await screen.findByLabelText('Lesson title, week 1, lesson 1') as HTMLInputElement).value).toBe('Review');
  }, 30_000); // Multi-step interaction over a full 60-lesson plan on shared developer machines.
  it('offers rejected-output fallback explicitly and keeps edits until the teacher accepts it', async () => {
    const { response } = preparePlanner();
    const title = await openPlanner();
    fireEvent.change(title, { target: { value: 'Review' } });
    vi.mocked(api.planTerm).mockResolvedValue({ ...response, provider: 'meta', label: 'Prepared plan', reasons: ['An invented outcome was rejected.'] });
    fireEvent.click(screen.getByRole('button', { name: 'Draft term plan' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Draft a new plan' }));
    const accept = await screen.findByRole('button', { name: 'Use prepared plan' });
    expect((screen.getByLabelText('Lesson title, week 1, lesson 1') as HTMLInputElement).value).toBe('Review');
    expect(screen.getByText('An invented outcome was rejected.')).toBeTruthy();
    fireEvent.click(accept);
    expect((screen.getByLabelText('Lesson title, week 1, lesson 1') as HTMLInputElement).value).toBe('Number Bases');
  });
  it('checks moved rows and requires a fresh review after editing; reports clipboard failure', async () => {
    const { plan } = preparePlanner();
    const title = await openPlanner();
    const rows = plan.weeks.flatMap((week) => week.lessons.map((lesson, index) => ({ ...lesson, label: `week ${week.week}, lesson ${index + 1}` })));
    const later = rows.findIndex((row) => row.outcomeId !== rows[0]?.outcomeId);
    const row = rows[later]; const previous = rows[later - 1];
    if (!row || !previous) throw new Error('Expected an outcome boundary.');
    fireEvent.click(screen.getByRole('button', { name: `Move ${row.label} earlier` }));
    expect(screen.getByText(/Plan checks failed/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: `Move ${previous.label} later` }));
    expect(screen.getByText(/Plan checks passed/)).toBeTruthy();
    const review = screen.getByRole('checkbox');
    fireEvent.click(review);
    expect(screen.getByRole('button', { name: 'Print term plan' }).hasAttribute('disabled')).toBe(false);
    // One week prints on its own: the print table holds only that week while the dialog is open.
    let printedCaption = '';
    const print = vi.spyOn(window, 'print').mockImplementation(() => { printedCaption = document.querySelector('.term-table caption')?.textContent ?? ''; });
    fireEvent.click(screen.getByRole('button', { name: 'Print week 2' }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(printedCaption).toMatch(/^Week 2 plan/);
    expect(document.querySelector('.term-table caption')?.textContent).toMatch(/^Term scheme of work/);
    print.mockRestore();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    fireEvent.click(screen.getByRole('button', { name: 'Copy term plan' }));
    await screen.findByText('Copy failed. Check clipboard permission and try again.');
    fireEvent.change(title, { target: { value: 'Review' } });
    expect((review as HTMLInputElement).checked).toBe(false);
    expect(screen.getByRole('button', { name: 'Print term plan' }).hasAttribute('disabled')).toBe(true);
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
    render(<App />);
    const slides = screen.getAllByRole('group', { hidden: true }).filter((slide) => slide.getAttribute('aria-roledescription') === 'slide');
    expect(slides).toHaveLength(3);
    expect(slides.map((slide) => slide.getAttribute('aria-hidden'))).toEqual(['false', 'true', 'true']);
    fireEvent.click(screen.getByRole('button', { name: 'Show example 3: Zambia Nursery' }));
    expect(slides[2]?.getAttribute('aria-hidden')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Next example' }));
    expect(slides[0]?.getAttribute('aria-hidden')).toBe('false');
    fireEvent.click(screen.getByRole('button', { name: 'Pause the examples' }));
    expect(screen.getByRole('button', { name: 'Play the examples' })).toBeTruthy();
  });

  it('moves the carousel on by itself', () => {
    vi.useFakeTimers();
    try {
      localStorage.removeItem('somapath.country');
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
    render(<App />);
    expect(screen.getByRole('heading', { name: /Find the path/ })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'What Muse does here' })).toBeTruthy();
    expect(await screen.findByText('This server runs in demo mode: no Meta API key is set.')).toBeTruthy();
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
    expect(screen.getByText(/tick the sign-off at the bottom/i)).toBeTruthy();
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
    fireEvent.click(screen.getByRole('button', { name: 'Add one to take home' }));
    expect(screen.getByText('Practice page 1')).toBeTruthy();
    expect((screen.getAllByRole('combobox') as HTMLSelectElement[]).map((select) => select.value)).toEqual(['class', 'home']);
    expect((screen.getByLabelText(/I have read the pack and checked the pictures/) as HTMLInputElement).checked).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: 'Remove practice page 1' }));
    expect((screen.getAllByRole('combobox') as HTMLSelectElement[]).map((select) => select.value)).toEqual(['home']);
    fireEvent.click(screen.getByLabelText(/I have read the pack and checked the pictures/));
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    await screen.findByRole('heading', { name: 'Print' });
    for (const label of [/private information/, /practises only part of the competence/]) fireEvent.click(screen.getByLabelText(label));
    fireEvent.click(screen.getByRole('button', { name: /Download the whole pack/ }));
    await waitFor(() => expect(vi.mocked(api.exportZambiaEcePdf).mock.calls[0]?.[0].learnerSheet.practicePages?.map((page) => page.use)).toEqual(['home']));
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
    finish(generated({ ...base, provider: 'meta', museItems: ['extended-1'], activities: base.activities.map((activity) => activity.id === 'extended-1' ? { ...activity, title: 'A new situation from Muse' } : activity) }));
    expect(await screen.findByText('A new situation from Muse')).toBeTruthy();
    expect(screen.queryAllByText(/Muse is writing the stories/)).toHaveLength(0);
    expect(screen.getByText('Written by Muse')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Continue to print' }) as HTMLButtonElement).disabled).toBe(false);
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
    fireEvent.click(screen.getByRole('button', { name: /Choose/ }));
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

  it('flags a wrong edited answer without fixing it and blocks export with a reason', async () => {
    await openDraft();
    fireEvent.click(within(card('short')).getAllByRole('button', { name: /^Edit Section/ })[0] as HTMLElement);
    fireEvent.change(within(card('short')).getAllByLabelText(/Expected answer/)[0] as HTMLElement, { target: { value: '40' } });
    fireEvent.click(within(card('short')).getByRole('button', { name: 'Save changes' }));
    expect(await within(card('short')).findByText(/The answer should be 39/)).toBeTruthy();
    expect(screen.getByText(/1 item needs fixing/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    expect(screen.getAllByRole('button', { name: /^Download the/ }).every((button) => (button as HTMLButtonElement).disabled)).toBe(true);
    expect(screen.getByText('Fix 1 item in Check first.')).toBeTruthy();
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
    fireEvent.click(screen.getByRole('button', { name: /Choose/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Generate draft' }));
    expect(await screen.findByRole('heading', { name: 'Replace your edited draft?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Keep my draft' }));
    await waitFor(() => expect(vi.mocked(api.generateDraft)).toHaveBeenCalledTimes(1));
  });
});

describe('Export step', () => {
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
    fireEvent.click(screen.getByText('Start from a past paper'));
    const input = document.querySelector('.paper-upload input[type=file]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [new File(['photo'], 'mock-exam.jpg', { type: 'image/jpeg' })] } });
    expect(await screen.findByText(/Change a base-five count to base ten/)).toBeTruthy();
    expect(screen.getByText(/No matching outcome with practice ready yet/)).toBeTruthy();
    expect(vi.mocked(api.analysePaper).mock.calls[0]?.[0]).toMatchObject({ file: { name: 'mock-exam.jpg', mediaType: 'image/jpeg' } });
    fireEvent.click(screen.getByRole('button', { name: /^Practise this outcome/ }));
    expect((screen.getByRole('radio', { name: /Convert between bases/ }) as HTMLInputElement).checked).toBe(true);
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
    fireEvent.click(await screen.findByRole('button', { name: 'Generate draft' }));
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
    await openDraft();
    fireEvent.click(screen.getByRole('button', { name: 'Continue to print' }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Print' })));
    fireEvent.click(screen.getByLabelText(/I have reviewed this workbook/));
    const download = screen.getByRole('button', { name: 'Download the student workbook' });
    download.focus();
    fireEvent.click(download);
    expect(await screen.findByText('Student workbook downloaded.')).toBeTruthy();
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
    fireEvent.click(screen.getByText('Start from a past paper'));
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
    await screen.findByRole('heading', { name: /Good practice should not take/ });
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
