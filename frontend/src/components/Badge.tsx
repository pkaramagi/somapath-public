import type { ReactNode } from 'react';
import { IconSparkles } from '@tabler/icons-react';

export type BadgeKind = 'official' | 'draft' | 'edited' | 'reviewed' | 'warn' | 'error' | 'demo' | 'muse';

/** Small status label: colour plus a word, so it survives greyscale printing and colour blindness. Muse badges carry the sparkle. */
export function Badge({ kind, children }: { kind: BadgeKind; children: ReactNode }) {
  return <span className={`badge badge-${kind}`}>{kind === 'muse' && <IconSparkles size={14} aria-hidden="true" />}{children}</span>;
}
