// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, within, waitFor } from '@testing-library/react';
import { renderWithNotifications as render } from '../../test/render.tsx';
import { SheetPictureControls } from './SheetPictureControls.tsx';
import { useSheetPictureDrawing } from './useSheetPictureDrawing.ts';
import type { ComponentProps } from 'react';
import { zambiaPackFixture, zambiaRowPictureFixture, zambiaObjectPictureFixture } from './zambia-ece-fixture.test-data.ts';
import { drawSheetPictures } from '../../lib/api/index.ts';

vi.mock('../../lib/api/index.ts', () => ({ drawSheetPictures: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

const picture = zambiaRowPictureFixture();

/** The Check screen holds the drawing; `shown` mimics moving to another page while Muse works. */
function Controls({ shown = true, auto = false, ...props }: Omit<ComponentProps<typeof SheetPictureControls>, 'drawing'> & { shown?: boolean; auto?: boolean }) {
  const drawing = useSheetPictureDrawing(props.pack, props.colour ?? false, props.onChange, auto);
  return shown ? <SheetPictureControls {...props} drawing={drawing} /> : null;
}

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
  render(<Controls pack={pack} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Draw black-and-white pictures with Muse' }));
  expect(await screen.findByText('Other pictures: The count could not be verified.')).toBeTruthy();
  expect(within(screen.getByRole('region', { name: 'Notifications' })).getByText('Updated 1 of 2 pictures.')).toBeTruthy();
  expect(onChange).toHaveBeenCalledWith([picture], []);
});

it('keeps a refusal inline and does not claim success when no new picture is accepted', async () => {
  const pack = { ...zambiaPackFixture(), provider: 'meta' as const };
  pack.learnerSheet.rowPictures = [picture];
  vi.mocked(drawSheetPictures).mockResolvedValue({ rowPictures: [], rows: [
    { taskId: 'count', groupId: 'two', accepted: false, message: 'The count could not be verified.' },
  ] });
  const onChange = vi.fn();
  render(<Controls pack={pack} onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Redraw black-and-white pictures with Muse' }));
  expect(await screen.findByText('The count could not be verified. Backup icons are in use.')).toBeTruthy();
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
  const view = render(<Controls pack={pack} onChange={onChange} />);
  expect(screen.getByText(/^1 of 1 black-and-white pictures drawn by Muse/)).toBeTruthy();
  expect(drawSheetPictures).not.toHaveBeenCalled();
  view.rerender(<Controls pack={pack} colour onChange={onChange} />);
  expect(screen.getByText(/^0 of 1 colour pictures drawn by Muse/)).toBeTruthy();
  expect(drawSheetPictures).not.toHaveBeenCalled();
  vi.mocked(drawSheetPictures).mockResolvedValue({ rowPictures: [coloured], rows: [
    { taskId: 'count', groupId: 'two', accepted: true, message: 'Picture ready.' },
  ] });
  fireEvent.click(screen.getByRole('button', { name: 'Draw colour pictures with Muse' }));
  await waitFor(() => expect(onChange).toHaveBeenCalledWith([mono, coloured], []));
  expect(drawSheetPictures).toHaveBeenCalledWith(pack, expect.any(AbortSignal), true, false);
  pack.learnerSheet.rowPictures = [mono, coloured];
  view.rerender(<Controls pack={pack} colour onChange={onChange} />);
  expect(screen.getByText(/^1 of 1 colour pictures drawn by Muse/)).toBeTruthy();
  fireEvent.click(screen.getByText('Backup pictures'));
  fireEvent.click(screen.getByRole('button', { name: 'Use backup icons' }));
  expect(onChange).toHaveBeenLastCalledWith([mono], []);
});

it('draws missing Circle and practice objects, keeps earlier rows, and credits Muse once rather than on each picture', async () => {
  const pack = { ...zambiaPackFixture(), provider: 'meta' as const };
  const practiceTask = pack.learnerSheet.tasks[0]; if (!practiceTask) throw new Error('Missing practice task');
  pack.learnerSheet.tasks.push({ id: 'circle', observationIndicatorKey: 'recognise', actionWords: ['Circle'], kind: 'circle-pictures', rows: [{ id: 'living', rule: 'living', pictures: [{ iconKey: 'bird-outline' }, { iconKey: 'stone-outline' }] }] });
  pack.learnerSheet.practicePages = [{ id: 'practice-1', use: 'home', tasks: [practiceTask] }];
  pack.learnerSheet.rowPictures = [picture];
  const objects = (['bird-outline', 'stone-outline', 'orange-outline'] as const).map((key) => zambiaObjectPictureFixture(key, true));
  vi.mocked(drawSheetPictures).mockResolvedValue({ rowPictures: [], rows: [], objectPictures: objects, objects: objects.map((object) => ({ iconKey: object.iconKey, accepted: true, message: 'Checked' })) });
  const onChange = vi.fn();
  const view = render(<Controls pack={pack} colour onChange={onChange} />);
  fireEvent.click(screen.getByRole('button', { name: 'Draw colour pictures with Muse' }));
  await waitFor(() => expect(onChange).toHaveBeenCalledWith([picture], objects));
  expect(drawSheetPictures).toHaveBeenCalledWith(pack, expect.any(AbortSignal), true, false);
  pack.learnerSheet.objectPictures = objects;
  view.rerender(<Controls pack={pack} colour onChange={onChange} />);
  fireEvent.click(screen.getByText('Inspect Muse drawings and counts'));
  expect(screen.getByAltText('bird')).toBeTruthy();
  expect(screen.queryByText('Created by Muse')).toBeNull();
  expect(screen.getByText(/All pictures here were created by Muse Image/)).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Draw missing colour pictures with Muse' })).toBeTruthy();
});

it('keeps drawing when the teacher moves to another page and applies the result on return', async () => {
  const pack = { ...zambiaPackFixture(), provider: 'meta' as const };
  let finish: (value: Awaited<ReturnType<typeof drawSheetPictures>>) => void = () => undefined;
  vi.mocked(drawSheetPictures).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
  const onChange = vi.fn();
  const view = render(<Controls pack={pack} onChange={onChange} />);
  expect(screen.getByText(/Backup icons are standing in for 1 picture/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Draw black-and-white pictures with Muse' }));
  view.rerender(<Controls pack={pack} onChange={onChange} shown={false} />);
  const signal = vi.mocked(drawSheetPictures).mock.calls[0]?.[1];
  expect(signal?.aborted).toBe(false);
  finish({ rowPictures: [picture], rows: [{ taskId: 'count', groupId: 'two', accepted: true, message: 'Picture ready.' }] });
  await waitFor(() => expect(onChange).toHaveBeenCalledWith([picture], []));
  view.rerender(<Controls pack={pack} onChange={onChange} />);
  expect(screen.getByRole('button', { name: 'Draw black-and-white pictures with Muse' })).toBeTruthy();
});

it('draws missing pictures with Muse first, once, and keeps backup icons when Muse is unreachable', async () => {
  const pack = { ...zambiaPackFixture(), id: 'auto-pack', provider: 'meta' as const };
  vi.mocked(drawSheetPictures).mockRejectedValue(new TypeError('Failed to fetch'));
  const onChange = vi.fn();
  const view = render(<Controls pack={pack} onChange={onChange} auto />);
  expect(await screen.findByText(/Muse could not be reached or the pictures could not be checked, so backup icons are in use/)).toBeTruthy();
  expect(drawSheetPictures).toHaveBeenCalledTimes(1);
  expect(drawSheetPictures).toHaveBeenCalledWith(pack, expect.any(AbortSignal), false, false);
  view.rerender(<Controls pack={{ ...pack }} onChange={onChange} auto />);
  expect(drawSheetPictures).toHaveBeenCalledTimes(1);
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Draw black-and-white pictures with Muse' })).toBeTruthy();
});

it('saves the pictures Muse draws first', async () => {
  const pack = { ...zambiaPackFixture(), id: 'auto-saved', provider: 'meta' as const };
  vi.mocked(drawSheetPictures).mockResolvedValue({ rowPictures: [picture], rows: [{ taskId: 'count', groupId: 'two', accepted: true, message: 'Picture ready.' }] });
  const onChange = vi.fn();
  render(<Controls pack={pack} onChange={onChange} auto />);
  await waitFor(() => expect(onChange).toHaveBeenCalledWith([picture], []));
  expect(drawSheetPictures).toHaveBeenCalledTimes(1);
});
