import { useCallback, useState, useSyncExternalStore } from 'react';
import { navigate } from './router.ts';

function subscribe(listener: () => void) {
  window.addEventListener('popstate', listener);
  window.addEventListener('hashchange', listener);
  return () => { window.removeEventListener('popstate', listener); window.removeEventListener('hashchange', listener); };
}

/** Keep a screen's inner steps in browser history, including Back, Forward and reload. */
export function useHashStep<T extends string>(steps: readonly T[], fallback: T) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash.slice(1));
  const step = steps.find((candidate) => candidate === hash) ?? fallback;
  const setStep = useCallback((next: T, options?: { replace: boolean }) => navigate(`${window.location.pathname}${window.location.search}#${next}`, options), []);
  return [step, setStep] as const;
}

/** Choice screens restore their choices with each history entry, not just the heading. */
export function useChoiceStep<T extends string, S>(steps: readonly T[], fallback: T, initial: S, parse: (value: unknown) => S | null) {
  const [step] = useHashStep(steps, fallback);
  const [startingChoice] = useState(initial);
  const recorded: unknown = useSyncExternalStore(subscribe, () => window.history.state);
  const stored = typeof recorded === 'object' && recorded !== null && 'choicePage' in recorded
    && recorded.choicePage === window.location.pathname && 'choice' in recorded ? parse(recorded.choice) : null;
  const choice = stored ?? startingChoice;
  const go = (next: T, nextChoice = choice) => {
    // Save the first entry too, so Back restores the choices before an upstream change.
    window.history.replaceState({ choicePage: window.location.pathname, choice }, '', window.location.href);
    navigate(`${window.location.pathname}#${next}`, { state: { choicePage: window.location.pathname, choice: nextChoice } });
  };
  return [step, choice, go] as const;
}
