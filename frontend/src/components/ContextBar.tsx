import { periodTimeText, type ModelProvider } from '@somapath/shared';

/**
 * The one bold element: where the teacher is in the curriculum, and the drafting mode. The switch
 * sets the mode for new drafts; AI mode is offered only when the server has a key.
 */
export function ContextBar({ country, grade, subject, topic, periods, outcome, mode, available, onMode, onAbout }: {
  country: 'Uganda' | 'Zambia';
  grade: string | null; subject: string | null; topic: string | null; periods: number | null; outcome: string | null;
  mode: ModelProvider | null; available: readonly ModelProvider[]; onMode: (mode: ModelProvider) => void; onAbout?: () => void;
}) {
  const aiOffered = available.includes('meta');
  return <header className="context-bar">
    <div className="context-brand"><img src="/favicon-64.png" alt="" width={28} height={28} /><span>SomaPath</span></div>
    <p className="context-path">
      <span>{country}</span><span>{grade ?? (country === 'Uganda' ? 'Lower secondary' : 'Early childhood')} {subject ?? ''}</span>
      {topic && <span>{topic}{periods ? ` · ${periodTimeText(periods)}` : ''}</span>}
      {outcome && <span className="context-outcome">{outcome}</span>}
    </p>
    <div className="context-meta">
      {mode && <div className="mode-switch" role="group" aria-label="Drafting mode for new drafts">
        <button type="button" className={mode === 'mock' ? 'selected' : ''} aria-pressed={mode === 'mock'} onClick={() => onMode('mock')}>Demo</button>
        <button type="button" className={mode === 'meta' ? 'selected' : ''} aria-pressed={mode === 'meta'} disabled={!aiOffered}
          aria-describedby={aiOffered ? undefined : 'ai-mode-reason'} onClick={() => onMode('meta')}>AI (Muse)</button>
        {!aiOffered && <span id="ai-mode-reason" className="visually-hidden">AI mode needs a Meta API key on the server.</span>}
      </div>}
      {onAbout && <button className="button quiet on-dark" onClick={onAbout}>About</button>}
    </div>
  </header>;
}
