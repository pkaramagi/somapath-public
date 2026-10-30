import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { IconX } from '@tabler/icons-react';
import { Icon } from './Icon.tsx';
import { NotificationContext } from '../lib/notifications.ts';

const NOTIFICATION_DURATION_MS = 6500;
const MAX_NOTIFICATIONS = 3;
type Notice = { id: number; message: string; returnFocus: HTMLElement | null };

function Notification({ notice, dismiss }: { notice: Notice; dismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => dismiss(notice.id), NOTIFICATION_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [notice.id, paused, dismiss]);
  return <li className="notification" onMouseEnter={() => setPaused(true)}
    onMouseLeave={(event) => { if (!event.currentTarget.contains(document.activeElement)) setPaused(false); }}
    onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(':hover')) setPaused(false);
    }}>
    <Icon name="check" />
    <p className="m-0 min-w-0 flex-1">{notice.message}</p>
    <button type="button" className="notification-close" aria-label="Dismiss notification" onClick={(event) => {
      if (document.activeElement === event.currentTarget && notice.returnFocus?.isConnected) notice.returnFocus.focus({ preventScroll: true });
      dismiss(notice.id);
    }}>
      <IconX size={20} stroke={1.8} aria-hidden="true" />
    </button>
  </li>;
}

/** Shared confirmations remain available when a completed action moves to another screen. */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const nextId = useRef(0);
  const notify = useCallback((message: string) => {
    const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const notice = { id: ++nextId.current, message, returnFocus };
    setNotices((current) => [...current.filter((item) => item.message !== message), notice].slice(-MAX_NOTIFICATIONS));
  }, []);
  const dismiss = useCallback((id: number) => setNotices((current) => current.filter((item) => item.id !== id)), []);
  return <NotificationContext.Provider value={notify}>
    {children}
    <div className="notification-region print:hidden" role="region" aria-label="Notifications" aria-live="polite" aria-atomic="false" aria-relevant="additions text">
      <ol className="m-0 grid list-none gap-2 p-0">{notices.map((notice) => <Notification key={notice.id} notice={notice} dismiss={dismiss} />)}</ol>
    </div>
  </NotificationContext.Provider>;
}
