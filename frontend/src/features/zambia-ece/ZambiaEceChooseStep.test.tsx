// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { DrawSheetPicturesResponse } from '@somapath/shared';
import { ZambiaEceChooseStep } from './ZambiaEceChooseStep.tsx';
import { zambiaCatalogueFixture, zambiaPackFixture, zambiaPreviewFixture, zambiaRowPictureFixture } from './zambia-ece-fixture.test-data.ts';
import { drawSheetPictures, generateZambiaEcePack } from '../../lib/api/index.ts';

vi.mock('../../lib/api/index.ts', () => ({ drawSheetPictures: vi.fn(), generateZambiaEcePack: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

function setup(provider: 'mock' | 'meta' = 'meta') {
  window.history.replaceState(null, '', '/zambia/choose');
  const pack = { ...zambiaPackFixture(), provider };
  vi.mocked(generateZambiaEcePack).mockResolvedValue({ pack });
  const onCreated = vi.fn();
  render(<ZambiaEceChooseStep records={[zambiaCatalogueFixture()]} previews={[zambiaPreviewFixture()]} provider={provider} onCreated={onCreated} />);
  fireEvent.click(screen.getByRole('button', { name: 'Create activity pack' }));
  return { pack, onCreated };
}

it('automatically keeps accepted Muse drawings as the main counting pictures', async () => {
  const picture = zambiaRowPictureFixture();
  vi.mocked(drawSheetPictures).mockResolvedValue({ rowPictures: [picture], rows: [
    { taskId: 'count', groupId: 'two', accepted: true, message: 'SAM counted two oranges.' },
  ] });
  const { pack, onCreated } = setup();
  await waitFor(() => expect(onCreated).toHaveBeenCalled());
  expect(drawSheetPictures).toHaveBeenCalledWith(pack, expect.any(AbortSignal));
  expect(onCreated.mock.calls[0]?.[0].learnerSheet.rowPictures).toEqual([picture]);
  expect(onCreated.mock.calls[0]?.[1]).toBeUndefined();
});

it('explains refused drawings without discarding the pack', async () => {
  vi.mocked(drawSheetPictures).mockResolvedValue({ rowPictures: [], rows: [
    { taskId: 'count', groupId: 'two', accepted: false, message: 'The count could not be verified.' },
  ] });
  const { pack, onCreated } = setup();
  await waitFor(() => expect(onCreated).toHaveBeenCalled());
  expect(drawSheetPictures).toHaveBeenCalledWith(pack, expect.any(AbortSignal));
  expect(onCreated.mock.calls[0]?.[0].teacherCard).toEqual(pack.teacherCard);
  expect(onCreated.mock.calls[0]?.[1]).toContain('The count could not be verified');
});

it('allows continuing with backup icons while drawing and ignores a late image response', async () => {
  let finish: ((response: DrawSheetPicturesResponse) => void) | undefined;
  vi.mocked(drawSheetPictures).mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  const { pack, onCreated } = setup();
  await screen.findByText('Muse is drawing the counting pictures…');
  expect(onCreated).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Continue with backup icons' }));
  expect(vi.mocked(drawSheetPictures).mock.calls[0]?.[1].aborted).toBe(true);
  expect(onCreated.mock.calls[0]?.[0]).toEqual(pack);
  await act(async () => finish?.({ rowPictures: [], rows: [] }));
  expect(onCreated).toHaveBeenCalledTimes(1);
});

it('cancels drawing without replacing the current pack or accepting a late response', async () => {
  let finish: ((response: DrawSheetPicturesResponse) => void) | undefined;
  vi.mocked(drawSheetPictures).mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  const { onCreated } = setup();
  await screen.findByText('Muse is drawing the counting pictures…');
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByText('Muse is drawing the counting pictures…')).toBeNull();
  expect(screen.getByRole('button', { name: 'Create activity pack' })).toHaveProperty('disabled', false);
  expect(vi.mocked(drawSheetPictures).mock.calls[0]?.[1].aborted).toBe(true);
  await act(async () => finish?.({ rowPictures: [], rows: [] }));
  expect(onCreated).not.toHaveBeenCalled();
});

it('keeps a failed image service optional and makes no drawing request in demo mode', async () => {
  vi.mocked(drawSheetPictures).mockRejectedValue(new Error('Image service unavailable'));
  const live = setup();
  await waitFor(() => expect(live.onCreated).toHaveBeenCalled());
  expect(live.onCreated.mock.calls[0]?.[1]).toContain('could not be drawn and checked');
  cleanup(); vi.mocked(drawSheetPictures).mockClear();
  const demo = setup('mock');
  await waitFor(() => expect(demo.onCreated).toHaveBeenCalled());
  expect(drawSheetPictures).not.toHaveBeenCalled();
  expect(demo.onCreated.mock.calls[0]?.[0]).toEqual(demo.pack);
});
