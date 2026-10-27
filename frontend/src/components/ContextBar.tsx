import { periodTimeText, type ModelProvider } from '@somapath/shared';

/** The last crumb is a syllabus label; its printed full stop belongs on the pages, not in the bar. */
const crumb = (text: string) => text.replace(/\.$/, '');
const shortGrade = (grade: string) => grade.replace(/^Senior (\d)$/, 'S$1');
const shortSubject = (subject: string) => subject.replace(/^Mathematics$/, 'Maths');

/**
 * The one bold element: where the teacher is in the curriculum, and the drafting mode. The switch
 * sets the mode for new drafts; AI mode is offered only when the server has a key. On a phone the
 * path collapses to one line, so the work, not the header, fills the first screen.
 */
export function ContextBar({ country, grade, subject, topic, periods, outcome, mode, available, onMode, onAbout, onChangeCountry }: {
  country: 'Uganda' | 'Zambia';
  grade: string | null; subject: string | null; topic: string | null; periods: number | null; outcome: string | null;
  mode: ModelProvider | null; available: readonly ModelProvider[]; onMode: (mode: ModelProvider) => void;
  onAbout?: () => void; onChangeCountry?: () => void;
}) {
  const aiOffered = available.includes('meta');
  const level = country === 'Uganda'
    ? [grade ? shortGrade(grade) : 'Lower secondary', subject ? shortSubject(subject) : ''].join(' ').trim()
    : topic ?? grade ?? 'Early childhood';
  const compact = [level, outcome ? crumb(outcome) : country === 'Uganda' ? topic : null].filter(Boolean).join(' · ');
  return <header className="context-bar">
    <div className="context-brand"><img src="/favicon-64.png" alt="" width={28} height={28} /><span>SomaPath</span></div>
    <p className="context-path">
      <span>{country}</span><span>{grade ?? (country === 'Uganda' ? 'Lower secondary' : 'Early childhood')} {subject ?? ''}</span>
      {topic && <span>{topic}{periods ? ` · ${periodTimeText(periods)}` : ''}</span>}
      {outcome && <span className="context-outcome">{crumb(outcome)}</span>}
    </p>
    <p className="context-path-compact" aria-hidden="true">{compact}</p>
    <div className="context-meta">
      {mode && <div className="mode-switch" role="group" aria-label="Drafting mode for new drafts">
        <button type="button" className={mode === 'mock' ? 'selected' : ''} aria-pressed={mode === 'mock'} onClick={() => onMode('mock')}>Demo</button>
        <button type="button" className={mode === 'meta' ? 'selected' : ''} aria-pressed={mode === 'meta'} disabled={!aiOffered}
          aria-describedby={aiOffered ? undefined : 'ai-mode-reason'} onClick={() => onMode('meta')}>AI (Muse)</button>
        {!aiOffered && <span id="ai-mode-reason" className="visually-hidden">AI mode needs a Meta API key on the server.</span>}
      </div>}
      {onChangeCountry && <button type="button" className="button quiet on-dark" aria-label="Change country" onClick={onChangeCountry}>Country</button>}
      {onAbout && <button className="button quiet on-dark wide-only" onClick={onAbout}>About</button>}
    </div>
  </header>;
}
