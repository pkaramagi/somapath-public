export const NORMAL_SPEECH_RATE = 1;
export const SLOW_SPEECH_RATE = 0.75;
export const SPEECH_START_TIMEOUT_MS = 10_000;
const TARGET_CHUNK_LENGTH = 240;
const MAX_AUDIO_TEXT_LENGTH = 4_000;

export type Playback = { phase: 'idle' }
  | { phase: 'starting' | 'speaking'; owner: string; label: string; rate: number }
  | { phase: 'finished'; owner: string; label: string }
  | { phase: 'failed'; owner: string; message: string };
export interface SpeechState {
  voices: readonly SpeechSynthesisVoice[];
  selectedVoiceId: string;
  voiceError: string | null;
  playback: Playback;
}
export const EMPTY_SPEECH_STATE: SpeechState = { voices: [], selectedVoiceId: '', voiceError: null, playback: { phase: 'idle' } };
type Engine = Pick<SpeechSynthesis, 'getVoices' | 'speak' | 'cancel' | 'addEventListener' | 'removeEventListener'>;

export function voiceId(voice: SpeechSynthesisVoice): string {
  return JSON.stringify([voice.voiceURI, voice.name, voice.lang, voice.localService]);
}

/** Preserve words/punctuation, using short sentence-sized utterances for longer listening passages. */
export function speechChunks(text: string): string[] {
  const chunks: string[] = [];
  let current = '';
  for (const sentence of text.trim().split(/(?<=[.!?])\s+|\n+/u).filter(Boolean)) {
    const pieces = sentence.length > TARGET_CHUNK_LENGTH ? sentence.split(/\s+/u) : [sentence.replace(/\s+/gu, ' ')];
    for (const piece of pieces) {
      if (current && current.length + piece.length + 1 > TARGET_CHUNK_LENGTH) { chunks.push(current); current = ''; }
      current = current ? `${current} ${piece}` : piece;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

/** One owner at a time. A run token prevents cancelled/late browser events restarting speech. */
export function createSpeechPlayer(engine: Engine, utteranceFor: (text: string) => SpeechSynthesisUtterance) {
  let state = EMPTY_SPEECH_STATE;
  let token = 0;
  let current: SpeechSynthesisUtterance | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new Set<() => void>();
  const publish = (change: Partial<SpeechState>) => { state = { ...state, ...change }; listeners.forEach((listener) => listener()); };
  const clearTimer = () => { if (timer !== undefined) clearTimeout(timer); timer = undefined; };
  function halt(): boolean {
    token++; clearTimer();
    const previous = current; current = null;
    if (!previous) return true;
    previous.onstart = null; previous.onend = null; previous.onerror = null;
    try { engine.cancel(); return true; }
    catch { return false; }
  }
  function stop(owner?: string) {
    if (owner && (state.playback.phase === 'idle' || state.playback.owner !== owner)) return;
    const stopped = halt();
    publish({ playback: stopped ? { phase: 'idle' } : { phase: 'failed', owner: owner ?? '', message: 'The voice service could not stop playback. Close this page if audio continues.' } });
  }
  function refreshVoices() {
    try {
      const voices = [...new Map(engine.getVoices().filter((voice) => /^en(?:[-_]|$)/i.test(voice.lang)).map((voice) => [voiceId(voice), voice])).values()];
      const installed = voices.filter((voice) => voice.localService);
      const preferred = installed.find((voice) => /^en[-_]GB$/i.test(voice.lang)) ?? installed.find((voice) => voice.default) ?? installed[0];
      const selectedVoiceId = voices.some((voice) => voiceId(voice) === state.selectedVoiceId) ? state.selectedVoiceId : preferred ? voiceId(preferred) : '';
      if (selectedVoiceId !== state.selectedVoiceId) stop();
      publish({ voices, selectedVoiceId, voiceError: null });
    } catch {
      stop(); publish({ voices: [], selectedVoiceId: '', voiceError: 'English voices could not be loaded. Try Refresh voices or read the text aloud.' });
    }
  }
  function play(owner: string, label: string, text: string, rate: number) {
    if (!halt()) { publish({ playback: { phase: 'failed', owner, message: 'The voice service could not stop the previous audio. Close this page if it continues.' } }); return; }
    const voice = state.voices.find((candidate) => voiceId(candidate) === state.selectedVoiceId);
    if (!voice) { publish({ playback: { phase: 'failed', owner, message: 'Choose an available English voice above before playing.' } }); return; }
    if (!text.trim() || text.length > MAX_AUDIO_TEXT_LENGTH) { publish({ playback: { phase: 'failed', owner, message: 'Choose a non-empty phrase or a listening passage under 4,000 characters.' } }); return; }
    const run = token;
    const chunks = speechChunks(text);
    publish({ playback: { phase: 'starting', owner, label, rate } });
    const fail = (message: string) => { halt(); publish({ playback: { phase: 'failed', owner, message } }); };
    function read(index: number) {
      if (run !== token) return;
      const part = chunks[index];
      if (part === undefined) { publish({ playback: { phase: 'finished', owner, label } }); return; }
      try {
        const utterance = utteranceFor(part); current = utterance;
        utterance.voice = voice ?? null; utterance.lang = voice?.lang.replace(/_/g, '-') ?? 'en'; utterance.rate = rate;
        const active = () => run === token && current === utterance;
        utterance.onstart = () => { if (active()) { clearTimer(); publish({ playback: { phase: 'speaking', owner, label, rate } }); } };
        utterance.onend = () => {
          if (!active()) return;
          clearTimer(); current = null;
          queueMicrotask(() => read(index + 1));
        };
        utterance.onerror = (event) => {
          if (!active()) return;
          if (event.error === 'canceled' || event.error === 'interrupted') { stop(owner); return; }
          fail('The voice could not play this text. Try again, choose another English voice, or read it aloud.');
        };
        timer = setTimeout(() => { if (active()) fail('Audio did not start. Check your sound settings, refresh the voices or choose another English voice.'); }, SPEECH_START_TIMEOUT_MS);
        engine.speak(utterance);
      } catch { if (run === token) fail('The voice could not start. Choose another English voice or read the text aloud.'); }
    }
    read(0);
  }
  return {
    getSnapshot: () => state,
    subscribe: (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    connect: () => { refreshVoices(); engine.addEventListener('voiceschanged', refreshVoices); return () => { engine.removeEventListener('voiceschanged', refreshVoices); stop(); }; },
    refreshVoices, play, stop,
    selectVoice: (id: string) => { stop(); publish({ selectedVoiceId: state.voices.some((voice) => voiceId(voice) === id) ? id : '' }); },
  };
}
export type SpeechPlayer = ReturnType<typeof createSpeechPlayer>;
