// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { renderWithNotifications as render } from '../../test/render.tsx';
import { FeedbackPage } from './FeedbackPage.tsx';
import * as api from '../../lib/api/index.ts';
vi.mock('../../lib/api/index.ts', async (original) => ({ ...await original<typeof import('../../lib/api/index.ts')>(), downloadBlob: vi.fn(), sendFeedback: vi.fn() }));
afterEach(() => { cleanup(); localStorage.clear(); vi.restoreAllMocks(); vi.mocked(api.sendFeedback).mockReset(); });

function fill() {
  fireEvent.change(screen.getByLabelText(/What did you try/), { target: { value: 'Senior 1 percentages worksheet.' } });
  fireEvent.change(screen.getByLabelText('What helped you?'), { target: { value: 'The separate worked solutions.' } });
  fireEvent.change(screen.getByLabelText('What needs to change?'), { target: { value: 'More writing space for longer answers.' } });
}

it('requires task feedback, defaults quote permission to No and downloads a response for manual sharing', async () => {
  render(<FeedbackPage />);
  expect(screen.getByRole('button', { name: 'Download feedback' })).toHaveProperty('disabled', true);
  fill();
  fireEvent.change(screen.getByLabelText('Minutes with SomaPath'), { target: { value: '0' } });
  expect(screen.getByRole('button', { name: 'Copy feedback' })).toHaveProperty('disabled', true);
  fireEvent.change(screen.getByLabelText('Minutes with SomaPath'), { target: { value: '12' } });
  fireEvent.click(screen.getByRole('button', { name: 'Download feedback' }));
  expect(api.downloadBlob).toHaveBeenCalledWith(expect.any(Blob), 'somapath-teacher-feedback.txt');
  const blob = vi.mocked(api.downloadBlob).mock.calls.at(-1)?.[0];
  const text = await new Promise<string>((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.readAsText(blob as Blob); });
  expect(text).toContain('Permission to quote anonymously in the project submission: No');
  expect(text).toContain('12 minutes');
  expect(text).toContain('not a controlled comparison');
});

it('keeps the response after clipboard failure and includes anonymous quote permission only after opting in', async () => {
  const writeText = vi.fn().mockRejectedValueOnce(new Error('clipboard blocked')).mockResolvedValueOnce(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  render(<FeedbackPage />); fill();
  fireEvent.click(screen.getByRole('button', { name: 'Copy feedback' }));
  await screen.findByRole('alert');
  expect(screen.getByLabelText('What helped you?')).toHaveProperty('value', 'The separate worked solutions.');
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Copy feedback' }));
  await waitFor(() => expect(writeText).toHaveBeenLastCalledWith(expect.stringContaining('submission: Yes')));
});

it('sends the checked answers once, without names or contact fields, and says it was sent', async () => {
  vi.mocked(api.sendFeedback).mockResolvedValue({ id: 'abc' });
  render(<FeedbackPage />); fill();
  fireEvent.change(screen.getByLabelText('Minutes usually needed'), { target: { value: '45' } });
  fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }));
  expect(await screen.findByText('Thank you. Your feedback was sent.')).toBeTruthy();
  expect(api.sendFeedback).toHaveBeenCalledWith({ task: 'Uganda workbook', tried: 'Senior 1 percentages worksheet.', helped: 'The separate worked solutions.',
    improve: 'More writing space for longer answers.', useAgain: 'Not sure yet', quoteAllowed: false, usualMinutes: 45 });
  expect(screen.getByRole('button', { name: 'Feedback sent' })).toHaveProperty('disabled', true);
});

it('keeps the answers and offers download or copy when sending fails', async () => {
  vi.mocked(api.sendFeedback).mockRejectedValue(new Error('offline'));
  render(<FeedbackPage />); fill();
  fireEvent.click(screen.getByRole('button', { name: 'Send feedback' }));
  expect((await screen.findByRole('alert')).textContent).toContain('could not be sent');
  expect(screen.getByLabelText('What helped you?')).toHaveProperty('value', 'The separate worked solutions.');
  expect(screen.getByRole('button', { name: 'Send feedback' })).toHaveProperty('disabled', false);
});
