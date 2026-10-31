import { useEffect, useState } from 'react';

/**
 * A small History API router: each screen has its own address, so Back, Forward, bookmarks and refresh
 * work. Only these paths exist; anything else goes to the welcome page.
 *
 *   /                      website Home (the studio button resumes the remembered country)
 *   /about, /team          the website's About and Team pages
 *   /feedback, /privacy    teacher feedback and the privacy note
 *   /uganda                the Uganda studio, starting at Choose
 *   /uganda/choose | /review | /export | /term-plan | /term-test
 *   /zambia                the Zambia studio, starting at Choose
 *   /zambia/choose | /review | /export
 */
export type CountryCode = 'UG' | 'ZM';
export type Screen = 'choose' | 'review' | 'export' | 'term-plan' | 'term-test';
export type SitePage = 'about' | 'team' | 'feedback' | 'privacy';
export type Route = { kind: 'welcome' } | { kind: 'site'; page: SitePage } | { kind: 'studio'; country: CountryCode; screen: Screen | null };

const SLUG: Record<CountryCode, string> = { UG: 'uganda', ZM: 'zambia' };
const SCREENS: Record<CountryCode, readonly Screen[]> = { UG: ['choose', 'review', 'export', 'term-plan', 'term-test'], ZM: ['choose', 'review', 'export'] };

/** The route for a path, or null when the path is not one of ours. */
export function parseRoute(path: string): Route | null {
  const parts = path.split('/').filter(Boolean);
  if (parts.length === 0) return { kind: 'welcome' };
  if (parts.length === 1 && (parts[0] === 'about' || parts[0] === 'team' || parts[0] === 'feedback' || parts[0] === 'privacy')) return { kind: 'site', page: parts[0] };
  const country = (Object.keys(SLUG) as CountryCode[]).find((code) => SLUG[code] === parts[0]);
  if (!country || parts.length > 2) return null;
  const screen = parts[1];
  if (screen === undefined) return { kind: 'studio', country, screen: null };
  return SCREENS[country].includes(screen as Screen) ? { kind: 'studio', country, screen: screen as Screen } : null;
}

export function studioPath(country: CountryCode, screen?: Screen): string {
  return `/${SLUG[country]}${screen ? `/${screen}` : ''}`;
}

/** Changes the address and tells every `usePath` listener; `replace` keeps Back from returning to a redirect. */
export function navigate(path: string, { replace = false, state = null }: { replace?: boolean; state?: unknown } = {}): void {
  if (`${window.location.pathname}${window.location.search}${window.location.hash}` === path && state === null) return;
  window.history[replace ? 'replaceState' : 'pushState'](state, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

/** The current path. `initial` may correct the first address before anything renders, without a flash. */
export function usePath(initial?: (path: string) => string): string {
  const [path, setPath] = useState(() => {
    const start = window.location.pathname;
    const corrected = initial ? initial(start) : start;
    if (corrected !== start) window.history.replaceState(null, '', corrected);
    return corrected;
  });
  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener('popstate', update);
    return () => window.removeEventListener('popstate', update);
  }, []);
  return path;
}
