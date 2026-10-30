import { useEffect, useRef, useState } from 'react';
import { useNotify } from '../../lib/notifications.ts';
import { ZAMBIA_ECE_OBJECT_ICONS, type ZambiaEcePack, type ZambiaRowPicture } from '@somapath/shared';
import { drawSheetPictures } from '../../lib/api/index.ts';
import { MuseWorking } from '../../components/MuseWorking.tsx';

/**
 * Muse Image draws each counting row of the children's sheet and SAM 3.1 counts it. Rows that pass are shown
 * here and printed; rows that do not keep the reviewed drawings. Edits made while drawing are kept.
 */
export function SheetPictureControls({ pack, onChange, notice }: { pack: ZambiaEcePack; onChange: (rows: ZambiaRowPicture[]) => void; notice?: string | undefined }) {
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const request = useRef<AbortController | null>(null);
  const latest = useRef({ pack, onChange });
  useEffect(() => { latest.current = { pack, onChange }; }, [pack, onChange]);
  useEffect(() => () => request.current?.abort(), []);
  const groups = pack.learnerSheet.tasks.flatMap((task) => task.kind === 'count-and-circle' ? task.groups.map((group) => ({ taskId: task.id, group })) : []);
  if (!groups.length) return null;
  const rows = pack.learnerSheet.rowPictures ?? [];

  const draw = async () => {
    if (busy) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setMessage('');
    try {
      const result = await drawSheetPictures(pack, controller.signal);
      if (controller.signal.aborted || latest.current.pack.id !== pack.id) return;
      const accepted = result.rows.filter((row) => row.accepted).length;
      // Keep earlier drawn rows that this attempt did not replace.
      const kept = (latest.current.pack.learnerSheet.rowPictures ?? []).filter((row) => !result.rowPictures.some((next) => next.taskId === row.taskId && next.groupId === row.groupId));
      if (result.rowPictures.length) latest.current.onChange([...kept, ...result.rowPictures]);
      const refused = result.rows.find((row) => !row.accepted)?.message;
      setMessage(refused ? `Other rows: ${refused}` : accepted ? '' : 'No counting pictures were accepted. The reviewed drawings have been kept.');
      if (accepted) notify(`Updated ${accepted} of ${result.rows.length} counting rows.`);
    } catch {
      if (!controller.signal.aborted) setMessage('The pictures could not be drawn and checked. The reviewed drawings and your edits have been kept.');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  };
  const cancel = () => { request.current?.abort(); setBusy(false); setMessage(''); notify('Drawing cancelled. Your sheet and edits have been kept.'); };

  return <section className="grid gap-3 rounded-control border border-line-soft bg-surface-subtle p-3" aria-label="Counting pictures drawn by Muse">
    <h3 className="m-0 text-base">Counting pictures</h3>
    {pack.provider === 'meta' && <p className="m-0 text-sm">{rows.length ? `${rows.length} of ${groups.length} counting rows use Muse drawings. These are the main pictures on the printed sheet.` : 'Backup counting icons are currently on this sheet. Draw with Muse to replace them.'} {rows.length > 0 && rows.length < groups.length ? 'The remaining rows use backup icons.' : ''} Check each picture before printing.</p>}
    {pack.provider === 'mock'
      ? <p className="m-0 text-sm text-ink-muted">Demo mode uses the reviewed drawings. Switch to AI (Muse) to have Muse Image draw the counting rows.</p>
      : <div className="button-row">
        <button type="button" className="button primary" disabled={busy} aria-busy={busy} onClick={() => void draw()}>
          {busy ? <><span className="spinner" aria-hidden="true" />Drawing…</> : rows.length ? 'Draw the counting pictures again' : 'Draw the counting pictures with Muse'}</button>
        {rows.length > 0 && !busy && <details><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Backup pictures</summary><p className="text-sm">Use the checked icons if these drawings do not suit your class.</p><button type="button" className="button quiet" onClick={() => { onChange([]); setMessage(''); notify('Backup counting icons are now on the sheet.'); }}>Use backup icons</button></details>}
      </div>}
    {busy ? <MuseWorking title="Muse is drawing the counting pictures…" expected="All rows are drawn at the same time; this usually takes 20 to 40 seconds."
      steps={groups.map(({ group }) => `Draw exactly ${group.shownCount} ${ZAMBIA_ECE_OBJECT_ICONS[group.iconKey].plural}, then SAM 3.1 counts them.`)}
      onCancel={cancel} />
      : (message || notice) && <p role="status" aria-live="polite" className="m-0 text-sm">{message || notice}</p>}
    {rows.length > 0 && !busy && <details>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Inspect Muse drawings and counts</summary>
      <p className="text-sm text-ink-muted">The accepted drawings appear on the picture sheet preview below.</p>
      <ul className="m-0 grid list-none gap-3 p-0">{rows.map((row) => {
        const group = groups.find((item) => item.taskId === row.taskId && item.group.sceneGroupId === row.groupId)?.group;
        const plural = group ? ZAMBIA_ECE_OBJECT_ICONS[group.iconKey].plural : 'objects';
        return <li key={row.taskId + row.groupId} className="grid gap-1 rounded-control border border-line-soft bg-surface p-2">
          <img className="block h-auto w-full max-w-[760px]" src={`data:image/png;base64,${row.data}`} alt={`${row.requiredCount} ${plural}`} width={row.width} height={row.height} />
          <span className="text-sm text-ink-muted">SAM 3.1 counted {row.samCount} {plural}</span>
        </li>;
      })}</ul>
    </details>}
  </section>;
}
