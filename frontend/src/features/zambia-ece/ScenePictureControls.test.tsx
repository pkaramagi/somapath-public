// @vitest-environment jsdom
import { renderWithNotifications as render } from '../../test/render.tsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { SCENE_IMAGE_MODEL, SCENE_SEGMENT_MODEL, SCENE_PROMPT_VERSION, type ScenePicture } from '@somapath/shared';
import { ScenePictureControls } from './ScenePictureControls.tsx';
import { zambiaPackFixture as basePackFixture } from './zambia-ece-fixture.test-data.ts';
import * as api from '../../lib/api/index.ts';
vi.mock('../../lib/api/index.ts', () => ({ drawZambiaScene: vi.fn() }));
function zambiaPackFixture() {
  const pack = basePackFixture();
  return { ...pack, parentTakeHome: { ...pack.parentTakeHome, colouring: { iconKey: 'orange-outline' as const, count: 3 } } };
}
const picture: ScenePicture = { origin: 'muse', promptVersion: SCENE_PROMPT_VERSION, imageModel: SCENE_IMAGE_MODEL, segmentModel: SCENE_SEGMENT_MODEL,
  requiredCount: 3, samCount: 3, confidences: [0.75, 0.76, 0.77], attempts: 1, durationMs: 30,
  mime: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB', width: 1, height: 1, signature: '0'.repeat(64) };
afterEach(() => { cleanup(); vi.resetAllMocks(); });
function Harness({ saved = false }: { saved?: boolean }) {
  const { demoLabel: _demo, ...base } = zambiaPackFixture();
  const [pack, setPack] = useState({ ...base, provider: 'meta' as const, parentTakeHome: { ...base.parentTakeHome, ...(saved ? { picture } : {}) } });
  const [reviewed, setReviewed] = useState(true);
  return <><input aria-label="Teacher title" value={pack.parentTakeHome.title} onChange={(event) => setPack({ ...pack, parentTakeHome: { ...pack.parentTakeHome, title: event.target.value } })} />
    <span>{reviewed ? 'Signed off' : 'Review again'}</span>
    <ScenePictureControls pack={pack} onChange={(next) => { setPack({ ...pack, parentTakeHome: { ...pack.parentTakeHome, picture: next } }); setReviewed(false); }} /></>;
}
describe('take-home picture controls', () => {
  it('explains demo mode without offering a paid action', () => {
    render(<ScenePictureControls pack={zambiaPackFixture()} onChange={vi.fn()} />);
    expect(screen.getByText(/Demo mode uses/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Draw a picture/ })).toBeNull();
    expect(api.drawZambiaScene).not.toHaveBeenCalled();
  });
  it('offers no scene action on a non-counting pack', () => {
    const pack = zambiaPackFixture();
    render(<ScenePictureControls pack={{ ...pack, learnerSheet: { ...pack.learnerSheet, tasks: [] } }} onChange={vi.fn()} />);
    expect(screen.queryByRole('region', { name: 'Take-home picture' })).toBeNull();
  });
  it('preserves edits made while drawing and clears review on replacement/removal', async () => {
    let finish: (value: { accepted: boolean; picture: ScenePicture; message: string }) => void = () => undefined;
    vi.mocked(api.drawZambiaScene).mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Draw a picture with Muse' }));
    // While Muse works, the button says so and a busy panel lists the steps with a Cancel button.
    expect((screen.getByRole('button', { name: /Drawing/ }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('status').textContent).toContain('Muse is drawing');
    expect(screen.getByText(/SAM 3.1 counts/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Teacher title'), { target: { value: 'Edited while drawing' } });
    finish({ accepted: true, picture, message: 'Drawn by Muse Image - SAM 3.1 counted 3 oranges.' });
    expect(await screen.findByRole('img', { name: /Market stall in Chipata with 3 oranges/ })).toBeTruthy();
    expect(screen.getAllByText(/Drawn by Muse Image/)).toHaveLength(1);
    expect(screen.getByRole('region', { name: 'Notifications' }).textContent).toBe('Picture ready.');
    expect((screen.getByLabelText('Teacher title') as HTMLInputElement).value).toBe('Edited while drawing');
    expect(screen.getByText('Review again')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Use the studio backup scene' }));
    expect(screen.queryByRole('img')).toBeNull();
  });
  it('lets the teacher cancel a slow drawing and keeps everything as it was', () => {
    vi.mocked(api.drawZambiaScene).mockReturnValueOnce(new Promise(() => undefined));
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Draw a picture with Muse' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('region', { name: 'Notifications' }).textContent).toContain('Drawing cancelled');
    expect((screen.getByRole('button', { name: 'Draw a picture with Muse' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('keeps an existing picture and edits when a new attempt is refused', async () => {
    const { data: _data, mime: _mime, width: _w, height: _h, signature: _sig, ...metadata } = picture;
    vi.mocked(api.drawZambiaScene).mockResolvedValue({ accepted: false, picture: { ...metadata, origin: 'prepared', reason: 'SAM found text. The studio-drawn scene was kept.' }, message: 'No picture accepted.' });
    render(<Harness saved />);
    fireEvent.click(screen.getByRole('button', { name: 'Draw another' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('SAM found text'));
    expect(screen.getByRole('img')).toBeTruthy();
    expect(screen.getByText('Signed off')).toBeTruthy();
  });
  it('keeps the current picture on an unavailable service', async () => {
    vi.mocked(api.drawZambiaScene).mockRejectedValue(new Error('offline'));
    render(<Harness saved />);
    fireEvent.click(screen.getByRole('button', { name: 'Draw another' }));
    await waitFor(() => expect(screen.getByRole('status').textContent).toContain('current picture and edits'));
    expect(screen.getByRole('img')).toBeTruthy();
  });
});
