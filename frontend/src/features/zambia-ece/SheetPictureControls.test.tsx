// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { ROW_PICTURE_PROMPT_VERSION, SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, type ZambiaRowPicture } from '@somapath/shared';
import { renderWithNotifications as render } from '../../test/render.tsx';
import { SheetPictureControls } from './SheetPictureControls.tsx';
import { zambiaPackFixture } from './zambia-ece-fixture.test-data.ts';
import { drawSheetPictures } from '../../lib/api/index.ts';

vi.mock('../../lib/api/index.ts', () => ({ drawSheetPictures: vi.fn() }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

const picture: ZambiaRowPicture = {
  taskId: 'count', groupId: 'two', promptVersion: ROW_PICTURE_PROMPT_VERSION,
  imageModel: SCENE_IMAGE_MODEL, segmentModel: SCENE_SEGMENT_MODEL,
  requiredCount: 2, samCount: 2, confidences: [0.9, 0.9], attempts: 1, durationMs: 1000,
  mime: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB', width: 1, height: 1, signature: '0'.repeat(64),
};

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
  fireEvent.click(screen.getByRole('button', { name: 'Draw the counting pictures with Muse' }));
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
  fireEvent.click(screen.getByRole('button', { name: 'Draw the counting pictures again' }));
  expect(await screen.findByText('Other rows: The count could not be verified.')).toBeTruthy();
  expect(within(screen.getByRole('region', { name: 'Notifications' })).queryByRole('listitem')).toBeNull();
  expect(screen.getByRole('img')).toBeTruthy();
  expect(onChange).not.toHaveBeenCalled();
});
