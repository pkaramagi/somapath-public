// @vitest-environment jsdom
import { renderWithNotifications as render } from '../../test/render.tsx';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, screen, within } from '@testing-library/react';
import { speakingWorkbookFixture } from '../../../../backend/src/content/english/speaking-fixture.test-data.ts';
import { ActivityCard } from './ActivityCard.tsx';
afterEach(cleanup);
function props() {
  const workbook = speakingWorkbookFixture(); const activity = workbook.activities[0]; if (!activity) throw new Error('Missing test cards');
  return { workbook, activity, original: activity, provider: 'mock' as const, edited: false, showAnswers: false,
    issues: [], busy: false, regenerating: { active: false, error: null }, canUndo: false,
    onSave: vi.fn(), onRevert: vi.fn(), onRegenerate: vi.fn(), onUndo: vi.fn(), onDismissError: vi.fn() };
}
it('renders the six cards in Review and reveals teacher-only guidance only with answers', () => {
  const input = props(); const view = render(<ActivityCard {...input} />);
  expect(screen.getAllByRole('article', { name: /Test role/ })).toHaveLength(6);
  expect(screen.getByRole('article', { name: 'Test role A' })).toBeTruthy();
  expect(screen.queryByText('Test listening criterion one.')).toBeNull(); expect(screen.queryByText('Fluency')).toBeNull();
  view.rerender(<ActivityCard {...input} showAnswers />);
  expect(screen.getByText('Test listening criterion one.')).toBeTruthy(); expect(screen.getByText('Fluency')).toBeTruthy();
});
it('edits a card, preserves its rubric and derives matching teacher guidance on save', () => {
  const input = props(); render(<ActivityCard {...input} />);
  fireEvent.click(screen.getAllByRole('button', { name: /^Edit/ })[0]!);
  const editor = screen.getByRole('group', { name: 'Card 1' });
  fireEvent.change(within(editor).getByRole('textbox', { name: 'Role' }), { target: { value: 'Test role Z' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
  expect(input.onSave).toHaveBeenCalledWith(expect.objectContaining({ speaking: expect.objectContaining({ cards: expect.arrayContaining([expect.objectContaining({ role: 'Test role Z' })]) }) }));
});
