import type { ReactNode } from 'react';

/** Keep the action's pending text visible even when reduced motion stops the spinner. */
export function BusyButtonLabel({ busy, pending, children }: { busy: boolean; pending: string; children: ReactNode }) {
  return busy ? <><span className="spinner border-current border-t-transparent" aria-hidden="true" />{pending}</> : <>{children}</>;
}
