// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, within, waitFor } from '@testing-library/react';
import { renderWithNotifications as render } from '../../test/render.tsx';
import { SheetPictureControls } from './SheetPictureControls.tsx';
import { zambiaPackFixture, zambiaRowPictureFixture } from './zambia-ece-fixture.test-data.ts';
import { drawSheetPictures } from '../../lib/api/index.ts';

vi.mock('../../lib/api/index.ts', () => ({ drawSheetPictures: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

const picture = zambiaRowPictureFixture();

it('confirms accepted rows in a pop-up while keeping partial refusal details on the sheet', async () => {
  const pack = { ...zambiaPackFixture(), provider: 'meta' as const };
  const countTask = pack.learnerSheet.tasks.find((task) => task.kind === 'count-and-circle');
  if (!countTask) throw new Error('Missing count fixture.');
  countTask.groups.push({ sceneGroupId: 'four', iconKey: 'orange-outline', shownCount: 4, choices: [3, 4, 5], correctNumeral: 4 });
  pack.scene.groups.push({ id: 'four', iconKey: 'orange-outline', shownCount: 4 });
  vi.mocked(drawSheetPictures).mockResolvedValue({ rowPictures: [picture], rows: [
    { taskId: 'count', groupId: 'two', accepted: true, message: 'Picture ready.' },
    { taskId: 'count', groupId: 'four', accepted: false, message: 'The count could not be verified.' },
  ] });
  const onChange = vi.fn();
  render(<SheetPictureControls pack={pack} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Draw black-and-white pictures with Muse' }));
  expect(await screen.findByText('Other rows: The count could not be verified.')).toBeTruthy();
  expect(within(screen.getByRole('region', { name: 'Notifications' })).getByText('Updated 1 of 2 counting rows.')).toBeTruthy();
  expect(onChange).toHaveBeenCalledWith([picture]);
});

it('keeps a refusal inline and does not claim success when no new picture is accepted', async () => {
  const pack = { ...zambiaPackFixture(), provider: 'meta' as const };
  pack.learnerSheet.rowPictures = [picture];
  vi.mocked(drawSheetPictures).mockResolvedValue({ rowPictures: [], rows: [
    { taskId: 'count', groupId: 'two', accepted: false, message: 'The count could not be verified.' },
  ] });
  const onChange = vi.fn();
  render(<SheetPictureControls pack={pack} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Redraw black-and-white pictures with Muse' }));
  expect(await screen.findByText('Other rows: The count could not be verified.')).toBeTruthy();
  expect(within(screen.getByRole('region', { name: 'Notifications' })).queryByRole('listitem')).toBeNull();
  expect(screen.getByRole('img')).toBeTruthy();
  expect(onChange).not.toHaveBeenCalled();
});

it('reuses saved versions without drawing and preserves black-and-white pictures when drawing colour', async () => {
  const mono = zambiaRowPictureFixture();
  const coloured = { ...zambiaRowPictureFixture(), colour: true };
  const pack = { ...zambiaPackFixture(), provider: 'meta' as const };
  pack.learnerSheet.rowPictures = [mono];
  const onChange = vi.fn();
  const view = render(<SheetPictureControls pack={pack} onChange={onChange} />);
  expect(screen.getByText(/Created by Muse Image: 1 of 1 black-and-white/)).toBeTruthy();
  expect(drawSheetPictures).not.toHaveBeenCalled();
  view.rerender(<SheetPictureControls pack={pack} colour onChange={onChange} />);
  expect(screen.getByText(/App pictures are in use: no accepted colour/)).toBeTruthy();
  expect(drawSheetPictures).not.toHaveBeenCalled();
  vi.mocked(drawSheetPictures).mockResolvedValue({ rowPictures: [coloured], rows: [
    { taskId: 'count', groupId: 'two', accepted: true, message: 'Picture ready.' },
  ] });
  fireEvent.click(screen.getByRole('button', { name: 'Draw colour pictures with Muse' }));
  await waitFor(() => expect(onChange).toHaveBeenCalledWith([mono, coloured]));
  expect(drawSheetPictures).toHaveBeenCalledWith(pack, expect.any(AbortSignal), true);
  pack.learnerSheet.rowPictures = [mono, coloured];
  view.rerender(<SheetPictureControls pack={pack} colour onChange={onChange} />);
  expect(screen.getByText(/Created by Muse Image: 1 of 1 colour/)).toBeTruthy();
  fireEvent.click(screen.getByText('Backup pictures'));
  fireEvent.click(screen.getByRole('button', { name: 'Use backup icons' }));
  expect(onChange).toHaveBeenLastCalledWith([mono]);
});
