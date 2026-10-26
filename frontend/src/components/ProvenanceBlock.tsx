import type { ReactNode } from 'react';

export function ProvenanceBlock({ kind, children, source, label }: {
  kind: 'official' | 'generated' | 'edited'; children: ReactNode; source?: ReactNode; label?: string;
}) {
  return <div className={`provenance provenance-${kind}`}>
    <span className="provenance-label">{label ?? (kind === 'official' ? 'Syllabus wording' : kind === 'edited' ? 'Edited by you' : 'Generated draft')}</span>
    <div>{children}</div>{source && <div className="source-line">{source}</div>}
  </div>;
}
