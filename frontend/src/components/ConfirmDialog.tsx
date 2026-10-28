import { useCallback, useEffect, useRef, useState } from 'react';

interface Request { title: string; body: string; confirmLabel: string; resolve: (confirmed: boolean) => void }

/** A native <dialog>, styled as the app's card; shared by the confirm prompt and the About panel. */
export const DIALOG = 'm-auto max-w-[min(580px,calc(100vw-32px))] rounded-card border border-line bg-surface p-6 text-ink shadow-sheet backdrop:bg-ink/55';
export const DIALOG_ACTIONS = 'mt-4 flex flex-wrap gap-2';

/** In-app replacement for window.confirm: a native <dialog>, styled and keyboard friendly. */
export function useConfirm() {
  const [request, setRequest] = useState<Request | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (request && !element.open) element.showModal?.();
    if (!request && element.open) element.close();
  }, [request]);
  const confirm = useCallback((options: Omit<Request, 'resolve'>) => new Promise<boolean>((resolve) => setRequest({ ...options, resolve })), []);
  const answer = (confirmed: boolean) => { request?.resolve(confirmed); setRequest(null); };
  const element = <dialog ref={dialog} className={DIALOG} aria-labelledby="confirm-title" onCancel={(event) => { event.preventDefault(); answer(false); }}>
    {request && <>
      <h2 id="confirm-title">{request.title}</h2>
      <p>{request.body}</p>
      <div className={DIALOG_ACTIONS}>
        <button className="button primary" onClick={() => answer(true)}>{request.confirmLabel}</button>
        <button className="button quiet" autoFocus onClick={() => answer(false)}>Keep my draft</button>
      </div>
    </>}
  </dialog>;
  return { confirm, element };
}
