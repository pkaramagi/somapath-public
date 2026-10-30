import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { IconPlayerStop, IconVolume } from '@tabler/icons-react';
import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { createSpeechPlayer, EMPTY_SPEECH_STATE, NORMAL_SPEECH_RATE, SLOW_SPEECH_RATE, voiceId, type SpeechPlayer } from './speech-player.ts';

const AudioContext = createContext<{ enabled: boolean; player: SpeechPlayer | null } | null>(null);
const emptySubscribe = () => () => {};
const emptySnapshot = () => EMPTY_SPEECH_STATE;
function browserPlayer(enabled: boolean): SpeechPlayer | null {
  if (!enabled) return null;
  try {
    const engine = window.speechSynthesis;
    if (!engine || typeof window.SpeechSynthesisUtterance !== 'function' || !['speak', 'cancel', 'getVoices', 'addEventListener', 'removeEventListener'].every((key) => typeof engine[key as keyof SpeechSynthesis] === 'function')) return null;
    return createSpeechPlayer(engine, (text) => new window.SpeechSynthesisUtterance(text));
  } catch { return null; }
}
function usePlayer() {
  const context = useContext(AudioContext);
  const player = context?.player ?? null;
  const state = useSyncExternalStore(player?.subscribe ?? emptySubscribe, player?.getSnapshot ?? emptySnapshot, emptySnapshot);
  return { context, player, state };
}

export function EnglishAudioProvider({ enabled = true, children }: { enabled?: boolean; children: ReactNode }) {
  const player = useMemo(() => browserPlayer(enabled), [enabled]);
  useEffect(() => {
    if (!player) return;
    const disconnect = player.connect();
    const stop = () => player.stop();
    const reviewPath = window.location.pathname;
    const navigate = () => { if (window.location.pathname !== reviewPath) stop(); };
    window.addEventListener('pagehide', stop); window.addEventListener('beforeprint', stop);
    window.addEventListener('popstate', navigate);
    return () => { window.removeEventListener('pagehide', stop); window.removeEventListener('beforeprint', stop); window.removeEventListener('popstate', navigate); disconnect(); };
  }, [player]);
  return <AudioContext.Provider value={{ enabled, player }}>{children}</AudioContext.Provider>;
}

export function EnglishAudioSettings() {
  const { context, player, state } = usePlayer();
  const id = useId();
  if (!context?.enabled) return null;
  const voice = state.voices.find((candidate) => voiceId(candidate) === state.selectedVoiceId);
  const playback = state.playback;
  return <section className="mb-4 border-y border-line-soft py-4 print:hidden" aria-label="English classroom audio">
    <h2 className="mb-2 text-md">Listen and practise</h2>
    <p className="mb-2 text-sm text-ink-muted">Play a useful phrase or a teacher listening passage, then let the class repeat. The voice is provided by your browser/device, not Muse. Listen first and check that it suits your class. The teacher assesses speaking by listening.</p>
    {!player ? <p role="status" className="m-0 text-sm">Audio playback is not available in this browser. You can still read the phrases and scripts aloud.</p> : <>
      <div className="flex flex-wrap items-end gap-2"><div className="min-w-0 flex-1"><label htmlFor={id} className="mb-1 block text-sm font-bold">English voice</label>
        <select id={id} className="min-w-0 max-w-full" value={state.selectedVoiceId} onChange={(event) => player.selectVoice(event.target.value)}>
          <option value="">Choose an English voice</option>
          {state.voices.map((candidate) => <option key={voiceId(candidate)} value={voiceId(candidate)}>{candidate.name} ({candidate.lang}) · {candidate.localService ? 'on this device' : 'online service'}</option>)}
        </select></div>
        <button type="button" className="button quiet" onClick={player.refreshVoices}>Refresh voices</button>
      </div>
      {voice && !voice.localService && <p className="mb-0 mt-2 text-sm text-ink-muted">Online voice: your browser sends the text to its speech service. An installed voice is preferable when working offline.</p>}
      {!voice && <p className="mb-0 mt-2 text-sm text-ink-muted">{state.voices.length ? 'Choose a voice to enable playback. Online voices use a speech service.' : 'No English voice is available yet. Try Refresh voices or enable an English voice in your device settings. The text remains available to read aloud.'}</p>}
      <p role="status" className={`mb-0 mt-2 text-sm ${playback.phase === 'failed' || state.voiceError ? 'text-error' : 'text-ink-muted'}`}>
        {state.voiceError ?? (playback.phase === 'starting' ? `Starting ${playback.label}…` : playback.phase === 'speaking' ? `Playing ${playback.label}${playback.rate === SLOW_SPEECH_RATE ? ' slowly' : ''}.` : playback.phase === 'finished' ? `Finished ${playback.label}. Choose Listen or Slow to repeat it.` : playback.phase === 'failed' ? playback.message : 'Choose Listen or Slow beside a phrase or listening script. Replay it as often as your class needs.')}
      </p>
    </>}
  </section>;
}

/** Reads only explicitly supplied examples; questions, keys and rubric guidance are never included. */
export function EnglishAudioControls({ texts, label }: { texts: readonly string[]; label: string }) {
  const { player, state } = usePlayer();
  const owner = useId();
  const [selected, setSelected] = useState(0);
  const listen = useRef<HTMLButtonElement>(null);
  const chosen = selected < texts.length ? selected : 0;
  const text = texts[chosen] ?? '';
  useEffect(() => () => player?.stop(owner), [player, owner, text]);
  if (!player) return null;
  const active = (state.playback.phase === 'starting' || state.playback.phase === 'speaking') && state.playback.owner === owner;
  const starting = state.playback.phase === 'starting' && active;
  const rate = state.playback.phase === 'starting' || state.playback.phase === 'speaking' ? state.playback.rate : NORMAL_SPEECH_RATE;
  const disabled = !text.trim() || !state.selectedVoiceId;
  return <div className="mt-3 grid gap-2 border-t border-line-soft pt-3 print:hidden" role="group" aria-label={`Audio: ${label}`}>
    {texts.length > 1 && <label className="grid min-w-0 gap-1 text-sm font-bold">Phrase to hear<span className="sr-only"> for {label}</span><select className="min-w-0 max-w-full" value={chosen} onChange={(event) => setSelected(Number(event.target.value))}>{texts.map((phrase, index) => <option key={index} value={index}>{phrase}</option>)}</select></label>}
    <div className="flex flex-wrap gap-2">
      <button ref={listen} type="button" className="button secondary" disabled={disabled} aria-busy={starting && rate === NORMAL_SPEECH_RATE} aria-label={`Listen to ${label}`} onClick={() => player.play(owner, label, text, NORMAL_SPEECH_RATE)}>
        <BusyButtonLabel busy={starting && rate === NORMAL_SPEECH_RATE} pending="Starting…"><IconVolume size={18} aria-hidden="true" />Listen</BusyButtonLabel>
      </button>
      <button type="button" className="button secondary" disabled={disabled} aria-busy={starting && rate === SLOW_SPEECH_RATE} aria-label={`Listen slowly to ${label}`} onClick={() => player.play(owner, label, text, SLOW_SPEECH_RATE)}>
        <BusyButtonLabel busy={starting && rate === SLOW_SPEECH_RATE} pending="Starting…">Slow</BusyButtonLabel>
      </button>
      <button type="button" className="button quiet" disabled={!active} aria-label={`Stop ${label}`} onClick={() => { player.stop(owner); listen.current?.focus(); }}><IconPlayerStop size={18} aria-hidden="true" />Stop</button>
    </div>
  </div>;
}
