import { afterEach, expect, it, vi } from 'vitest';
import { createSpeechPlayer, NORMAL_SPEECH_RATE, SLOW_SPEECH_RATE, SPEECH_START_TIMEOUT_MS, speechChunks, voiceId } from './speech-player.ts';
import { englishVoice, FakeSpeech, FakeUtterance } from './speech-fixture.test-data.ts';
afterEach(() => vi.useRealTimers());

function setup(voices = [englishVoice()]) {
  const engine = new FakeSpeech(); engine.voices = voices;
  const player = createSpeechPlayer(engine, (text) => new FakeUtterance(text));
  const disconnect = player.connect();
  return { engine, player, disconnect };
}

it('handles voices arriving later and prefers installed British English over another language or online default', () => {
  const { engine, player, disconnect } = setup([]);
  expect(player.getSnapshot().selectedVoiceId).toBe('');
  const british = englishVoice({ default: false });
  engine.changeVoices([englishVoice({ name: 'Online English', localService: false, voiceURI: 'cloud' }), englishVoice({ lang: 'fr-FR', voiceURI: 'fr' }), british]);
  expect(player.getSnapshot().voices).toHaveLength(2);
  expect(player.getSnapshot().selectedVoiceId).toBe(voiceId(british));
  disconnect();
});

it('waits for explicit selection when only online voices exist and retains that choice on refresh', () => {
  const cloud = englishVoice({ localService: false });
  const { player, engine, disconnect } = setup([cloud]);
  expect(player.getSnapshot().selectedVoiceId).toBe('');
  expect(engine.spoken).toHaveLength(0);
  player.selectVoice(voiceId(cloud)); player.refreshVoices();
  player.play('a', 'phrase', 'Good morning.', NORMAL_SPEECH_RATE);
  expect(engine.spoken[0]?.text).toBe('Good morning.');
  expect(engine.spoken[0]?.voice).toBe(cloud);
  disconnect();
});

it('replaces active speech, changes speed and ignores stale callbacks and another control’s cleanup', async () => {
  const { player, engine, disconnect } = setup();
  player.play('a', 'first phrase', 'Good morning.', NORMAL_SPEECH_RATE); engine.start();
  const lateEnd = engine.spoken[0]?.onend;
  expect(player.getSnapshot().playback.phase).toBe('speaking');
  player.play('b', 'second phrase', 'Please take a seat.', SLOW_SPEECH_RATE);
  expect(engine.cancel).toHaveBeenCalledTimes(1);
  expect(engine.spoken[1]?.rate).toBe(0.75);
  player.stop('a');
  lateEnd?.call(engine.spoken[0] as SpeechSynthesisUtterance, new Event('end') as SpeechSynthesisEvent);
  await Promise.resolve();
  expect(player.getSnapshot().playback).toMatchObject({ phase: 'starting', owner: 'b' });
  expect(engine.spoken).toHaveLength(2);
  player.stop('b');
  expect(player.getSnapshot().playback.phase).toBe('idle');
  disconnect();
});

it('reads long passages sequentially without losing words or queuing cancelled chunks', async () => {
  const { player, engine, disconnect } = setup();
  const text = 'First, wash the vegetables carefully.\nNext, put the vegetables in the pot. '.repeat(12).trim();
  player.play('script', 'teacher script', text, NORMAL_SPEECH_RATE);
  const count = speechChunks(text).length;
  expect(count).toBeGreaterThan(1);
  for (let index = 0; index < count; index++) { engine.start(); engine.end(); await Promise.resolve(); }
  expect(engine.spoken.map((utterance) => utterance.text).join(' ')).toBe(text.replace(/\s+/g, ' '));
  expect(player.getSnapshot().playback.phase).toBe('finished');
  player.play('script', 'teacher script', text, NORMAL_SPEECH_RATE);
  engine.end(); player.stop(); await Promise.resolve();
  expect(engine.spoken).toHaveLength(count + 1);
  disconnect();
});

it('times out a silent voice startup and permits recovery after a synthesis error', () => {
  vi.useFakeTimers();
  const { player, engine, disconnect } = setup();
  player.play('a', 'phrase', 'Good morning.', NORMAL_SPEECH_RATE);
  vi.advanceTimersByTime(SPEECH_START_TIMEOUT_MS);
  expect(player.getSnapshot().playback).toMatchObject({ phase: 'failed', message: expect.stringContaining('did not start') });
  expect(engine.cancel).toHaveBeenCalledTimes(1);
  player.play('a', 'phrase', 'Good morning.', NORMAL_SPEECH_RATE); engine.fail();
  expect(player.getSnapshot().playback.phase).toBe('failed');
  player.play('a', 'phrase', 'Good morning.', NORMAL_SPEECH_RATE); engine.start();
  expect(player.getSnapshot().playback.phase).toBe('speaking');
  disconnect();
});

it('stops when the chosen voice disappears and removes listeners/late callbacks on cleanup', async () => {
  const { player, engine, disconnect } = setup();
  player.play('a', 'phrase', 'Good morning.', NORMAL_SPEECH_RATE);
  engine.changeVoices([]);
  expect(player.getSnapshot().playback.phase).toBe('idle');
  expect(player.getSnapshot().selectedVoiceId).toBe('');
  disconnect(); engine.changeVoices([englishVoice()]); await Promise.resolve();
  expect(player.getSnapshot().voices).toHaveLength(0);
});

it('exposes voice-loading and synchronous service failures without throwing into the workbook UI', () => {
  const { player, engine, disconnect } = setup();
  engine.getVoices.mockImplementationOnce(() => { throw new Error('voice service blocked'); });
  player.refreshVoices();
  expect(player.getSnapshot().voiceError).toContain('could not be loaded');
  player.refreshVoices();
  engine.speak.mockImplementationOnce(() => { throw new Error('synthesis blocked'); });
  expect(() => player.play('a', 'phrase', 'Good morning.', NORMAL_SPEECH_RATE)).not.toThrow();
  expect(player.getSnapshot().playback.phase).toBe('failed');
  disconnect();
});
