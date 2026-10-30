// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from './App.tsx';

const studioModule = vi.hoisted(() => {
  let finish: () => void = () => { throw new Error('Module gate not initialized'); };
  const ready = new Promise<void>((resolve) => { finish = resolve; });
  return { ready, finish: () => finish(), requested: vi.fn() };
});
vi.mock('./app/UgandaStudio.tsx', async () => {
  studioModule.requested();
  await studioModule.ready;
  return { UgandaStudio: () => <h1>Loaded Uganda studio</h1> };
});
vi.mock('./lib/api/index.ts', async (original) => ({ ...await original<typeof import('./lib/api/index.ts')>(),
  getHealth: vi.fn().mockResolvedValue({ status: 'ok', modelProvider: 'mock', availableProviders: ['mock'], promptVersion: 'test' }),
}));
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); });

it('loads the studio only when opened and respects Back while its code is still downloading', async () => {
  localStorage.setItem('somapath.country', 'UG');
  window.history.replaceState(null, '', '/');
  window.scrollTo = vi.fn();
  render(<App />);
  await screen.findByRole('heading', { name: /Find the path/ });
  expect(studioModule.requested).not.toHaveBeenCalled();
  fireEvent.click(screen.getAllByRole('button', { name: 'Open the studio' })[0] as HTMLElement);
  expect(await screen.findByText('Opening the Uganda studio…')).toBeTruthy();
  expect(studioModule.requested).toHaveBeenCalledTimes(1);
  act(() => window.history.back());
  await screen.findByRole('heading', { name: /Find the path/ });
  await act(async () => { studioModule.finish(); await studioModule.ready; });
  expect(screen.queryByRole('heading', { name: 'Loaded Uganda studio' })).toBeNull();
  fireEvent.click(screen.getAllByRole('button', { name: 'Open the studio' })[0] as HTMLElement);
  await screen.findByRole('heading', { name: 'Loaded Uganda studio' });
  expect(studioModule.requested).toHaveBeenCalledTimes(1);
});
