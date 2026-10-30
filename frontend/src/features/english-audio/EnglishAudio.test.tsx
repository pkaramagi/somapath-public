// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { EnglishAudioControls, EnglishAudioProvider, EnglishAudioSettings } from './EnglishAudio.tsx';
import { englishVoice, FakeSpeech, FakeUtterance } from './speech-fixture.test-data.ts';
import { voiceId } from './speech-player.ts';
import { SpeakingCards } from '../workbook/SpeakingCards.tsx';
import { speakingWorkbookFixture } from '../../../../backend/src/content/english/speaking-fixture.test-data.ts';
import { navigate } from '../../lib/router.ts';
import { ActivityCard } from '../workbook/ActivityCard.tsx';
import type { Activity } from '@somapath/shared';
import { renderWithNotifications } from '../../test/render.tsx';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function setup(voices = [englishVoice()]) {
  const engine = new FakeSpeech(); engine.voices = voices;
  vi.stubGlobal('speechSynthesis', engine); vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  return engine;
}
const Audio = ({ text = 'Read this teacher script aloud.' }: { text?: string }) => <EnglishAudioProvider><EnglishAudioSettings /><EnglishAudioControls texts={[text]} label="teacher passage" /></EnglishAudioProvider>;

it('keeps text usable when browser speech is unavailable', () => {
  vi.stubGlobal('speechSynthesis', undefined);
  render(<Audio />);
  expect(screen.getByText(/Audio playback is not available/)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Listen to teacher passage' })).toBeNull();
});

it('plays and repeats a chosen useful phrase at normal/slow speed without reading teacher assessment guidance', () => {
  const engine = setup();
  const item = speakingWorkbookFixture().activities[0]?.speaking;
  if (!item) throw new Error('Missing test speaking cards');
  render(<EnglishAudioProvider><EnglishAudioSettings /><SpeakingCards item={item} showAnswers /></EnglishAudioProvider>);
  const card = screen.getByRole('article', { name: 'Test role A' });
  fireEvent.click(within(card).getByRole('button', { name: /^Listen to/ }));
  expect(engine.spoken.at(-1)?.text).toBe(item.cards[0]?.phrases[0]);
  expect(engine.spoken.at(-1)?.text).not.toContain('Test listening criterion');
  fireEvent.change(within(card).getByRole('combobox'), { target: { value: '1' } });
  expect(engine.cancel).toHaveBeenCalledTimes(1);
  fireEvent.click(within(card).getByRole('button', { name: /^Listen slowly/ }));
  expect(engine.spoken.at(-1)?.text).toBe(item.cards[0]?.phrases[1]);
  expect(engine.spoken.at(-1)?.rate).toBe(0.75);
  act(() => engine.start());
  fireEvent.click(within(card).getByRole('button', { name: /^Stop/ }));
  expect(document.activeElement).toBe(within(card).getByRole('button', { name: /^Listen to/ }));
});

it('stops playback on edits, changing screen before unmount, and unmounting', () => {
  const engine = setup(); window.history.replaceState(null, '', '/uganda/review');
  const view = render(<Audio />);
  fireEvent.click(screen.getByRole('button', { name: 'Listen to teacher passage' }));
  expect(screen.getByRole('button', { name: 'Listen to teacher passage' }).getAttribute('aria-busy')).toBe('true');
  view.rerender(<Audio text="An edited teacher script." />);
  expect(engine.cancel).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Listen to teacher passage' }));
  act(() => navigate('/uganda/export'));
  expect(engine.cancel).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole('button', { name: 'Listen to teacher passage' })); view.unmount();
  expect(engine.cancel).toHaveBeenCalledTimes(3);
});

it('requires choosing an online voice explicitly and explains its processing before playback', () => {
  const cloud = englishVoice({ localService: false }); const engine = setup([cloud]);
  render(<Audio />);
  const listen = screen.getByRole('button', { name: 'Listen to teacher passage' });
  expect(listen).toHaveProperty('disabled', true);
  expect(engine.spoken).toHaveLength(0);
  fireEvent.change(screen.getByLabelText('English voice'), { target: { value: voiceId(cloud) } });
  expect(screen.getByText(/your browser sends the text to its speech service/)).toBeTruthy();
  expect(listen).toHaveProperty('disabled', false);
  fireEvent.click(listen);
  expect(engine.spoken.at(-1)?.text).toBe('Read this teacher script aloud.');
});

it('shows delayed voices and playback errors without changing the supplied text', () => {
  const engine = setup([]); render(<Audio />);
  expect(screen.getByText(/No English voice is available yet/)).toBeTruthy();
  act(() => engine.changeVoices([englishVoice()]));
  fireEvent.click(screen.getByRole('button', { name: 'Listen to teacher passage' }));
  act(() => engine.fail());
  expect(screen.getByText(/The voice could not play this text/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Listen to teacher passage' }));
  expect(engine.spoken.at(-1)?.text).toBe('Read this teacher script aloud.');
});

it('reads activity and question listening scripts without adding questions or answer guidance', () => {
  const engine = setup();
  const workbook = speakingWorkbookFixture();
  const base = workbook.activities[0]; if (!base) throw new Error('Missing fixture activity');
  const { speaking: _cards, ...plain } = base;
  const activity: Activity = { ...plain, script: { title: 'Teacher fixture', kind: 'talk', text: 'A teacher reads this whole passage.' }, questions: [
    { id: 'listen-q1', kind: 'open', prompt: 'What place was named?', script: 'This is the shorter teacher script.', assessmentGuide: 'HIDDEN ANSWER GUIDANCE.' },
  ] };
  renderWithNotifications(<EnglishAudioProvider><EnglishAudioSettings /><ActivityCard workbook={workbook} activity={activity} original={activity} provider="mock" edited={false} showAnswers={false}
    issues={[]} busy={false} regenerating={{ active: false, error: null }} canUndo={false} onSave={vi.fn()} onRevert={vi.fn()} onRegenerate={vi.fn()} onUndo={vi.fn()} onDismissError={vi.fn()} /></EnglishAudioProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Listen to listening passage: Teacher fixture' }));
  expect(engine.spoken.at(-1)?.text).toBe(activity.script?.text);
  const questionScript = screen.getByRole('button', { name: /Listen to .*, listening script/ });
  fireEvent.click(questionScript);
  expect(engine.spoken.at(-1)?.text).toBe('This is the shorter teacher script.');
  expect(engine.spoken.map((utterance) => utterance.text).join(' ')).not.toContain('HIDDEN ANSWER');
  expect(screen.queryByText('HIDDEN ANSWER GUIDANCE.')).toBeNull();
});
