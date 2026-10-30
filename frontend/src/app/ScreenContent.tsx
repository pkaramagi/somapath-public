import { useEffect, type ReactNode } from 'react';

/** Inside Suspense, this effect waits until the screen's heading is actually mounted. */
export function ScreenContent({ focusHeading, children }: { focusHeading: boolean; children: ReactNode }) {
  useEffect(() => { if (focusHeading) document.getElementById('step-title')?.focus(); }, [focusHeading]);
  return children;
}
