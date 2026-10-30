// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { NotificationProvider } from './Notifications.tsx';
import { useNotify } from '../lib/notifications.ts';

function Actions() {
  const notify = useNotify();
  const [away, setAway] = useState(false);
  return <>{away ? <h1>Another screen</h1> : <>
    {['Copied.', 'Downloaded.', 'Picture ready.', 'Draft saved.'].map((message) =>
      <button key={message} onClick={() => notify(message)}>{message}</button>)}
    <button onClick={() => { notify('Changes saved.'); setAway(true); }}>Save and continue</button>
  </>}</>;
}
function open() {
  vi.useFakeTimers();
  render(<NotificationProvider><Actions /></NotificationProvider>);
  return screen.getByRole('region', { name: 'Notifications' });
}
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('confirmation pop-ups', () => {
  it('announces a confirmation without moving focus and dismisses it automatically', () => {
    const region = open();
    const trigger = screen.getByRole('button', { name: 'Copied.' });
    trigger.focus(); fireEvent.click(trigger);
    expect(within(region).getByText('Copied.')).toBeTruthy();
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(document.activeElement).toBe(trigger);
    act(() => vi.advanceTimersByTime(6501));
    expect(within(region).queryByText('Copied.')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('keeps a pop-up open while hovered or keyboard-focused and returns focus on dismissal', () => {
    const region = open();
    const trigger = screen.getByRole('button', { name: 'Copied.' });
    trigger.focus(); fireEvent.click(trigger);
    const notice = within(region).getByRole('listitem');
    fireEvent.mouseEnter(notice);
    act(() => vi.advanceTimersByTime(7000));
    expect(within(region).getByText('Copied.')).toBeTruthy();
    fireEvent.mouseLeave(notice);
    const close = within(region).getByRole('button', { name: 'Dismiss notification' });
    act(() => close.focus());
    act(() => vi.advanceTimersByTime(7000));
    expect(within(region).getByText('Copied.')).toBeTruthy();
    fireEvent.click(close);
    expect(within(region).queryByText('Copied.')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('does not stack duplicate messages and bounds the number shown together', () => {
    const region = open();
    fireEvent.click(screen.getByRole('button', { name: 'Copied.' }));
    fireEvent.click(screen.getByRole('button', { name: 'Copied.' }));
    expect(within(region).getAllByRole('listitem')).toHaveLength(1);
    for (const message of ['Downloaded.', 'Picture ready.', 'Draft saved.']) fireEvent.click(screen.getByRole('button', { name: message }));
    expect(within(region).getAllByRole('listitem')).toHaveLength(3);
    expect(within(region).queryByText('Copied.')).toBeNull();
  });

  it('keeps completion feedback when an action moves to another screen', () => {
    const region = open();
    fireEvent.click(screen.getByRole('button', { name: 'Save and continue' }));
    expect(screen.getByRole('heading', { name: 'Another screen' })).toBeTruthy();
    expect(within(region).getByText('Changes saved.')).toBeTruthy();
  });
});
