// @vitest-environment jsdom
import { renderWithNotifications as render } from '../../test/render.tsx';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { preparedLessonPlan } from '@somapath/shared';
import { makeWorkbook } from '../workbook/workbook-fixture.test-data.ts';
import * as api from '../../lib/api/index.ts';
import { LessonPlanRow } from './LessonPlanRow.tsx';
vi.mock('../../lib/api/index.ts', async (importOriginal) => ({ ...await importOriginal<typeof import('../../lib/api/index.ts')>(), draftLessonPlan: vi.fn(), lessonPlanPdf: vi.fn(), downloadBlob: vi.fn() }));
vi.mock('../../components/PdfPages.tsx', () => ({ PdfPages: () => <p>Rendered lesson PDF</p> }));
afterEach(cleanup);
it('loads the preview and sends the edited stage on reviewed export', async () => {
  const workbook = makeWorkbook(); const plan = preparedLessonPlan(workbook);
  vi.mocked(api.draftLessonPlan).mockResolvedValue({ plan, demo: true, kept: [], outcome: 'Catalogue outcome' });
  vi.mocked(api.lessonPlanPdf).mockResolvedValue(new Blob(['%PDF'], { type: 'application/pdf' }));
  render(<LessonPlanRow workbook={workbook} />);
  expect(screen.getByText('Lesson plan (40 minutes)')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Preview lesson plan' }));
  expect(await screen.findByText('Rendered lesson PDF')).toBeTruthy();
  const text = 'Ask learners to explain their working.';
  fireEvent.change(screen.getByRole('textbox', { name: /Starter/ }), { target: { value: text } });
  fireEvent.click(screen.getByRole('checkbox', { name: 'I have reviewed this lesson plan.' }));
  fireEvent.click(screen.getByRole('button', { name: 'Download lesson plan' }));
  await waitFor(() => expect(api.lessonPlanPdf).toHaveBeenLastCalledWith(workbook, expect.objectContaining({ stages: expect.arrayContaining([expect.objectContaining({ stage: 'Starter', text })]) }), true));
});
it('preserves edits after a failed export', async () => {
  const workbook = makeWorkbook();
  vi.mocked(api.draftLessonPlan).mockResolvedValue({ plan: preparedLessonPlan(workbook), demo: true, kept: [], outcome: 'Catalogue outcome' });
  vi.mocked(api.lessonPlanPdf).mockResolvedValueOnce(new Blob(['%PDF'])).mockRejectedValueOnce(new Error('offline'));
  render(<LessonPlanRow workbook={workbook} />);
  fireEvent.click(screen.getByRole('button', { name: 'Preview lesson plan' }));
  await screen.findByText('Rendered lesson PDF');
  fireEvent.change(screen.getByRole('textbox', { name: /Starter/ }), { target: { value: 'Ask learners to check their working.' } });
  fireEvent.click(screen.getByRole('checkbox', { name: 'I have reviewed this lesson plan.' }));
  fireEvent.click(screen.getByRole('button', { name: 'Download lesson plan' }));
  await screen.findByText(/Something went wrong/);
  await waitFor(() => expect(screen.getByRole('textbox', { name: /Starter/ })).toHaveProperty('value', 'Ask learners to check their working.'));
});
