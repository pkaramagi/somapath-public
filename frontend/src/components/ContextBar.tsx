import { periodTimeText, type ModelProvider } from '@somapath/shared';

/** The last crumb is a syllabus label; its printed full stop belongs on the pages, not in the bar. */
const crumb = (text: string) => text.replace(/\.$/, '');
const shortGrade = (grade: string) => grade.replace(/^Senior (\d)$/, 'S$1');
const shortSubject = (subject: string) => subject.replace(/^Mathematics$/, 'Maths');

const MODE_BUTTON = 'min-h-11 cursor-pointer border-0 bg-transparent px-3 text-sm text-inherit focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-55 max-md:px-2.5';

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
  return <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-[3px] border-action bg-official px-4 py-3 text-on-action shadow-header max-md:gap-x-3 print:hidden">
    <div className="flex items-center gap-2 text-md font-bold tracking-[-0.01em] max-md:text-base"><img src="/favicon-64.png" alt="" width={28} height={28} className="rounded-control bg-surface p-0.5" /><span>SomaPath</span></div>
    <p className="m-0 hidden flex-[1_1_320px] flex-wrap gap-x-2 gap-y-1 text-sm md:flex">
      <span>{country}</span><Crumb>{grade ?? (country === 'Uganda' ? 'Lower secondary' : 'Early childhood')} {subject ?? ''}</Crumb>
      {topic && <Crumb>{topic}{periods ? ` · ${periodTimeText(periods)}` : ''}</Crumb>}
      {outcome && <Crumb><span className="rounded-sm bg-white/15 px-2 py-px font-bold">{crumb(outcome)}</span></Crumb>}
    </p>
    <p className="order-3 m-0 flex-[1_1_100%] truncate text-sm opacity-95 md:hidden" aria-hidden="true">{compact}</p>
    <div className="ml-auto flex items-center gap-2 md:ml-0">
      {mode && <div className="inline-flex overflow-hidden rounded-pill border-[1.5px] border-white/65 bg-ink/15" role="group" aria-label="Drafting mode for new drafts">
        <button type="button" className={`${MODE_BUTTON} ${mode === 'mock' ? 'bg-white font-bold text-ink' : ''}`} aria-pressed={mode === 'mock'} onClick={() => onMode('mock')}>Demo</button>
        <button type="button" className={`${MODE_BUTTON} ${mode === 'meta' ? 'bg-white font-bold text-ink' : ''}`} aria-pressed={mode === 'meta'} disabled={!aiOffered}
          aria-describedby={aiOffered ? undefined : 'ai-mode-reason'} onClick={() => onMode('meta')}>AI (Muse)</button>
        {!aiOffered && <span id="ai-mode-reason" className="sr-only">AI mode needs a Meta API key on the server.</span>}
      </div>}
      {onChangeCountry && <button type="button" className="button quiet on-dark" aria-label="Change country" onClick={onChangeCountry}>Country</button>}
      {onAbout && <button className="button quiet on-dark hidden md:inline-flex" onClick={onAbout}>About</button>}
    </div>
  </header>;
}

/** A path segment after the first, with the separator drawn so it is not read aloud as text. */
function Crumb({ children }: { children: React.ReactNode }) {
  return <span className="before:mr-2 before:opacity-80 before:content-['›']">{children}</span>;
}
