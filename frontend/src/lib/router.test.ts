import { describe, expect, it } from 'vitest';
import { parseRoute, studioPath } from './router.ts';

describe('routes', () => {
  it('reads every studio address', () => {
    expect(parseRoute('/')).toEqual({ kind: 'welcome' });
    expect(parseRoute('/about')).toEqual({ kind: 'site', page: 'about' });
    expect(parseRoute('/privacy')).toEqual({ kind: 'site', page: 'privacy' });
    expect(parseRoute('/team/')).toEqual({ kind: 'site', page: 'team' });
    expect(parseRoute('/uganda')).toEqual({ kind: 'studio', country: 'UG', screen: null });
    expect(parseRoute('/uganda/review/')).toEqual({ kind: 'studio', country: 'UG', screen: 'review' });
    expect(parseRoute('/uganda/term-plan')).toEqual({ kind: 'studio', country: 'UG', screen: 'term-plan' });
    expect(parseRoute('/uganda/term-test')).toEqual({ kind: 'studio', country: 'UG', screen: 'term-test' });
    expect(parseRoute('/zambia/export')).toEqual({ kind: 'studio', country: 'ZM', screen: 'export' });
  });
  it('refuses addresses that are not ours', () => {
    for (const path of ['/kenya', '/uganda/settings', '/zambia/term-plan', '/zambia/term-test', '/uganda/review/extra']) expect(parseRoute(path)).toBeNull();
  });
  it('builds the address for a screen', () => {
    expect(studioPath('UG')).toBe('/uganda');
    expect(studioPath('ZM', 'review')).toBe('/zambia/review');
  });
});
