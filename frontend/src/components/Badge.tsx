import type { ReactNode } from 'react';

export type BadgeKind = 'official' | 'draft' | 'edited' | 'reviewed' | 'warn' | 'error' | 'demo';

/** Small status label: colour plus a word, so it survives greyscale printing and colour blindness. */
export function Badge({ kind, children }: { kind: BadgeKind; children: ReactNode }) {
  return <span className={`badge badge-${kind}`}>{children}</span>;
}
