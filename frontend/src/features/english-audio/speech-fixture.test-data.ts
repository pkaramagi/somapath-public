import { vi } from 'vitest';

export const englishVoice = (change: Partial<SpeechSynthesisVoice> = {}): SpeechSynthesisVoice => ({
  name: 'Installed English', lang: 'en-GB', localService: true, default: true, voiceURI: 'fixture-en', ...change,
});

/** DOM speech objects are unavailable in jsdom; callbacks model the browser boundary. */
export class FakeUtterance extends EventTarget implements SpeechSynthesisUtterance {
  lang = ''; pitch = 1; rate = 1; volume = 1;
  voice: SpeechSynthesisVoice | null = null;
  onboundary: SpeechSynthesisUtterance['onboundary'] = null;
  onend: SpeechSynthesisUtterance['onend'] = null;
  onerror: SpeechSynthesisUtterance['onerror'] = null;
  onmark: SpeechSynthesisUtterance['onmark'] = null;
  onpause: SpeechSynthesisUtterance['onpause'] = null;
  onresume: SpeechSynthesisUtterance['onresume'] = null;
  onstart: SpeechSynthesisUtterance['onstart'] = null;
  text: string;
  constructor(text = '') { super(); this.text = text; }
}

export class FakeSpeech extends EventTarget {
  voices: SpeechSynthesisVoice[] = [englishVoice()];
  spoken: SpeechSynthesisUtterance[] = [];
  getVoices = vi.fn(() => this.voices);
  speak = vi.fn((utterance: SpeechSynthesisUtterance) => { this.spoken.push(utterance); });
  cancel = vi.fn();
  changeVoices(voices: SpeechSynthesisVoice[]) { this.voices = voices; this.dispatchEvent(new Event('voiceschanged')); }
  start() { const utterance = this.spoken.at(-1); utterance?.onstart?.(new Event('start') as SpeechSynthesisEvent); }
  end() { const utterance = this.spoken.at(-1); utterance?.onend?.(new Event('end') as SpeechSynthesisEvent); }
  fail() { const utterance = this.spoken.at(-1); utterance?.onerror?.(Object.assign(new Event('error'), { error: 'synthesis-failed' }) as SpeechSynthesisErrorEvent); }
}
