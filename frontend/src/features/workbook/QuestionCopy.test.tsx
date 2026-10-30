// @vitest-environment jsdom
import { renderWithNotifications as render } from '../../test/render.tsx';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { QuestionCopy } from './QuestionCopy.tsx';
import type { Question } from '@somapath/shared';

const question: Question = { id: 'base', kind: 'base-conversion', prompt: 'Peter counts books in Nebbi.', digits: '23', fromBase: 5, toBase: 10, expectedAnswer: '13' };
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
describe('copy controls', () => {
  it('copies plain question text without leaking an answer and copies LaTeX on request', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    render(<QuestionCopy question={question} showWorking={false} />);
    fireEvent.click(screen.getByText('Copy'));
    expect(screen.queryByText('With full working, as text')).toBeNull();
    fireEvent.click(screen.getByText('Question as text'));
    await waitFor(() => expect(screen.getByRole('region', { name: 'Notifications' }).textContent).toContain('plain text'));
    expect(writeText.mock.calls[0]?.[0]).toContain('23 (base 5)');
    expect(writeText.mock.calls[0]?.[0]).not.toContain('Answer:');
    fireEvent.click(screen.getByText('Question as LaTeX'));
    await waitFor(() => expect(writeText.mock.calls[1]?.[0]).toContain('23_{5}'));
  });
  it('offers a selectable fallback after clipboard failure and hides stale text after a question changes', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } });
    const { rerender } = render(<QuestionCopy question={question} showWorking />);
    fireEvent.click(screen.getByText('Copy'));
    fireEvent.click(screen.getByText('With full working, as text'));
    const text = await screen.findByLabelText('Text to copy');
    expect((text as HTMLTextAreaElement).value).toContain('Answer: 13 (base 10)');
    rerender(<QuestionCopy question={question} showWorking={false} />);
    expect(screen.queryByLabelText('Text to copy')).toBeNull();
    rerender(<QuestionCopy question={{ ...question, digits: '24', expectedAnswer: '14' }} showWorking />);
    expect(screen.queryByLabelText('Text to copy')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe('');
  });
});
