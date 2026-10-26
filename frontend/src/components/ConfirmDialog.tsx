import { useCallback, useEffect, useRef, useState } from 'react';

interface Request { title: string; body: string; confirmLabel: string; resolve: (confirmed: boolean) => void }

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
  const element = <dialog ref={dialog} className="dialog" aria-labelledby="confirm-title" onCancel={(event) => { event.preventDefault(); answer(false); }}>
    {request && <>
      <h2 id="confirm-title">{request.title}</h2>
      <p>{request.body}</p>
      <div className="dialog-actions">
        <button className="button primary" onClick={() => answer(true)}>{request.confirmLabel}</button>
        <button className="button quiet" autoFocus onClick={() => answer(false)}>Keep my draft</button>
      </div>
    </>}
  </dialog>;
  return { confirm, element };
}
