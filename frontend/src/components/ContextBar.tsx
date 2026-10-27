import { periodTimeText, type ModelProvider } from '@somapath/shared';
import { Badge } from './Badge.tsx';

/** The one bold element: where the teacher is in the curriculum, and whether the content is a demo. */
export function ContextBar({ grade, subject, topic, periods, outcome, provider, onAbout }: {
  grade: string | null; subject: string | null; topic: string | null; periods: number | null; outcome: string | null; provider: ModelProvider | null; onAbout: () => void;
}) {
  return <header className="context-bar">
    <div className="context-brand"><img src="/favicon-64.png" alt="" width={28} height={28} /><span>SomaPath</span></div>
    <p className="context-path">
      <span>Uganda</span><span>{grade ?? 'Lower secondary'} {subject ?? ''}</span>
      {topic && <span>{topic}{periods ? ` (${periodTimeText(periods)})` : ''}</span>}
      {outcome && <span className="context-outcome">{outcome}</span>}
    </p>
    <div className="context-meta">
      {provider === 'mock' && <Badge kind="demo">Demo drafts</Badge>}
      {provider === 'meta' && <Badge kind="draft">AI drafts</Badge>}
      <button className="button quiet on-dark" onClick={onAbout}>About</button>
    </div>
  </header>;
}
