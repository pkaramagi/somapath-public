import { IconSparkles, IconWorld } from '@tabler/icons-react';
import type { ModelProvider } from '@somapath/shared';
import { Logo } from './Logo.tsx';

/** The last crumb is a syllabus label; its printed full stop belongs on the pages, not in the bar. */
const crumb = (text: string) => text.replace(/\.$/, '');
const shortGrade = (grade: string) => grade.replace(/^Senior (\d)$/, 'S$1');
const shortSubject = (subject: string) => subject.replace(/^Mathematics$/, 'Maths');

const MODE = 'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-pill border-0 bg-transparent px-4 font-display text-sm font-bold text-ink-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-50 max-md:px-3';

/**
 * Where the teacher is in the curriculum, and the drafting mode. The switch sets the mode for new
 * drafts; AI mode is offered only when the server has a key. On a phone the path collapses to one line.
 */
export function ContextBar({ country, grade, subject, topic, outcome, mode, available, onMode, onAbout, onChangeCountry }: {
  country: 'Uganda' | 'Zambia';
  grade: string | null; subject: string | null; topic: string | null; periods?: number | null; outcome: string | null;
  mode: ModelProvider | null; available: readonly ModelProvider[]; onMode: (mode: ModelProvider) => void;
  onAbout?: () => void; onChangeCountry?: () => void;
}) {
  const aiOffered = available.includes('meta');
  const level = country === 'Uganda'
    ? [grade ? shortGrade(grade) : 'Lower secondary', subject ? shortSubject(subject) : ''].join(' ').trim()
    : topic ?? grade ?? 'Early childhood';
  const path = [country, level, country === 'Uganda' ? topic : null, outcome ? crumb(outcome) : null].filter(Boolean) as string[];
  return <header className="sticky top-0 z-10 bg-surface/95 shadow-header backdrop-blur print:hidden">
    <div className="kitenge h-1.5" aria-hidden="true" />
    <div className="mx-auto flex max-w-content flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 xl:px-6">
      <Logo size={30} className="text-md" />
      <p className="order-3 m-0 min-w-0 flex-[1_1_100%] truncate text-sm text-ink-muted md:order-none md:flex-1" title={path.join(' › ')}>
        {path.map((part, index) => <span key={index}>{index > 0 && <span className="mx-1.5 text-line" aria-hidden="true">›</span>}<span className={index === path.length - 1 ? 'font-bold text-ink' : ''}>{part}</span></span>)}
      </p>
      <div className="ml-auto flex items-center gap-1">
        {mode && <div className="inline-flex rounded-pill bg-paper p-1" role="group" aria-label="Drafting mode for new drafts">
          <button type="button" className={`${MODE} ${mode === 'mock' ? 'bg-surface text-ink shadow-panel' : ''}`} aria-pressed={mode === 'mock'} onClick={() => onMode('mock')}>Demo</button>
          <button type="button" className={`${MODE} ${mode === 'meta' ? 'bg-muse text-on-action shadow-muse hover:text-on-action' : ''}`} aria-pressed={mode === 'meta'} disabled={!aiOffered}
            aria-describedby={aiOffered ? undefined : 'ai-mode-reason'} onClick={() => onMode('meta')}><IconSparkles size={16} aria-hidden="true" />AI (Muse)</button>
          {!aiOffered && <span id="ai-mode-reason" className="sr-only">AI mode needs a Meta API key on the server.</span>}
        </div>}
        {onChangeCountry && <button type="button" className="button quiet" aria-label="Change country" onClick={onChangeCountry}><IconWorld size={18} aria-hidden="true" /><span className="max-md:hidden">Country</span></button>}
        {onAbout && <button className="button quiet hidden md:inline-flex" onClick={onAbout}>About</button>}
      </div>
    </div>
  </header>;
}
