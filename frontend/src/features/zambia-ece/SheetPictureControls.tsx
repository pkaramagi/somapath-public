import { useEffect, useRef, useState } from 'react';
import { useNotify } from '../../lib/notifications.ts';
import { ZAMBIA_ECE_OBJECT_ICONS, sheetPictureCoverage, neededSheetObjectKeys, sheetObjectLabel, type ZambiaEcePack, type ZambiaRowPicture, type ZambiaSheetObjectPicture } from '@somapath/shared';
import { drawSheetPictures } from '../../lib/api/index.ts';
import { MuseWorking } from '../../components/MuseWorking.tsx';

/**
 * Reuse checked Muse counting rows and individual objects across the sheet and extra practice.
 * Merge accepted replacements into the latest edits; retain other styles and app backups for refused pictures.
 */
export function SheetPictureControls({ pack, onChange, colour = false, onColour }: { pack: ZambiaEcePack; onChange: (rows: ZambiaRowPicture[], objects?: ZambiaSheetObjectPicture[]) => void; colour?: boolean; onColour?: (colour: boolean) => void }) {
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const request = useRef<AbortController | null>(null);
  const latest = useRef({ pack, onChange });
  useEffect(() => { latest.current = { pack, onChange }; }, [pack, onChange]);
  useEffect(() => () => request.current?.abort(), []);
  const { groups, needed, rows, objects, missing } = sheetPictureCoverage(pack, colour);
  if (!groups.length && !needed.length) return null;
  const allRows = pack.learnerSheet.rowPictures ?? [];
  const allObjects = pack.learnerSheet.objectPictures ?? [];
  const hasSaved = rows.length + objects.length > 0;
  const version = colour ? 'colour' : 'black-and-white';

  const draw = async () => {
    if (busy) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setMessage('');
    try {
      const result = await drawSheetPictures(pack, controller.signal, colour, missing === 0);
      if (controller.signal.aborted || latest.current.pack.id !== pack.id) return;
      const checked = [...result.rows, ...(result.objects ?? [])];
      const accepted = checked.filter((row) => row.accepted).length;
      // Keep earlier drawn rows that this attempt did not replace.
      const kept = (latest.current.pack.learnerSheet.rowPictures ?? []).filter((row) => !result.rowPictures.some((next) => next.taskId === row.taskId && next.groupId === row.groupId && (next.colour === true) === (row.colour === true)));
      const newObjects = result.objectPictures ?? [];
      const currentKeys = neededSheetObjectKeys(latest.current.pack);
      const keptObjects = (latest.current.pack.learnerSheet.objectPictures ?? []).filter((picture) => currentKeys.includes(picture.iconKey) && !newObjects.some((next) => next.iconKey === picture.iconKey && (next.colour === true) === (picture.colour === true)));
      if (result.rowPictures.length || newObjects.length) latest.current.onChange([...kept, ...result.rowPictures], [...keptObjects, ...newObjects.filter((picture) => currentKeys.includes(picture.iconKey))]);
      const refused = checked.find((row) => !row.accepted)?.message;
      setMessage(refused ? `Other pictures: ${refused}` : accepted ? '' : 'No new pictures were accepted. Current Muse pictures or app backups have been kept.');
      if (accepted) notify(`Updated ${accepted} of ${checked.length} pictures.`);
    } catch {
      if (!controller.signal.aborted) setMessage('The pictures could not be drawn and checked. The reviewed drawings and your edits have been kept.');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  };
  const cancel = () => { request.current?.abort(); setBusy(false); setMessage(''); notify('Drawing cancelled. Your sheet and edits have been kept.'); };

  return <section className="grid min-w-0 gap-3 rounded-control border border-line-soft bg-surface-subtle p-3" aria-label="Muse pictures for this pack">
    <h3 className="m-0 text-base">Muse pictures</h3>
    {onColour && <label className="switch text-sm"><input type="checkbox" role="switch" checked={colour} onChange={(event) => onColour(event.target.checked)} /><span>Counting pictures in colour</span></label>}
    <p className="m-0 text-sm font-bold">Selected version: {colour ? 'Colour' : 'Black and white'}</p>
    {pack.provider === 'meta' && groups.length > 0 && <p className="m-0 text-sm">{rows.length ? `Created by Muse Image: ${rows.length} of ${groups.length} ${version} counting rows.` : `App pictures are in use: no accepted ${version} Muse drawings are saved for these rows.`}</p>}
    {needed.length > 0 && <p className="m-0 text-sm">Circle and extra practice: {objects.length} of {needed.length} picture types ready. Saved Muse pictures are reused.</p>}
    <p className="m-0 text-sm text-ink-muted">{missing > 0 ? `${missing} pictures need drawings; app backups are in use.` : 'All requested pictures have saved Muse drawings.'} Check every picture before printing.</p>
    {pack.provider === 'mock'
      ? <p className="m-0 text-sm text-ink-muted">Demo mode uses the reviewed drawings. Switch to AI (Muse) to have Muse Image draw the counting rows.</p>
      : <div className="grid justify-items-start gap-3">
        <button type="button" className="button primary" disabled={busy} aria-busy={busy} onClick={() => void draw()}>
          {busy ? <><span className="spinner" aria-hidden="true" />Drawing…</> : missing === 0 ? `Redraw ${version} pictures with Muse` : hasSaved ? `Draw missing ${version} pictures with Muse` : `Draw ${version} pictures with Muse`}</button>
        {hasSaved && !busy && <details className="w-full border-t border-line-soft pt-2"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Backup pictures</summary><div className="grid justify-items-start gap-2 py-2"><p className="m-0 text-sm">Use app icons for this print version. The other version stays saved.</p><button type="button" className="button quiet" onClick={() => { onChange(allRows.filter((row) => (row.colour === true) !== colour), allObjects.filter((picture) => (picture.colour === true) !== colour)); setMessage(''); notify('App backup pictures are now on the sheet and practice pages.'); }}>Use backup icons</button></div></details>}
      </div>}
    {busy ? <MuseWorking title="Muse is drawing and checking the pictures…" expected="A few pictures are drawn at a time. Extra practice with new objects can take longer. Your current pictures and edits stay available."
      steps={['Draw missing counting rows and individual objects for Circle and extra practice.', 'SAM checks each requested object, people and text. You check its appearance.', 'Keep accepted pictures, preserve the other print version, and use app backups where needed.']}
      onCancel={cancel} />
      : message && <p role="status" aria-live="polite" className="m-0 text-sm">{message}</p>}
    {hasSaved && !busy && <details>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Inspect Muse drawings and counts</summary>
      <p className="text-sm text-ink-muted">The accepted drawings appear on the picture sheet preview below.</p>
      <ul className="m-0 grid list-none gap-3 p-0">{rows.map((row) => {
        const group = groups.find((item) => item.taskId === row.taskId && item.group.sceneGroupId === row.groupId)?.group;
        const plural = group ? ZAMBIA_ECE_OBJECT_ICONS[group.iconKey].plural : 'objects';
        return <li key={row.taskId + row.groupId} className="relative grid gap-1 rounded-control border border-line-soft bg-surface px-2 pb-2 pt-9">
          <span className="absolute left-2 top-2 rounded-pill border border-muse-border bg-muse-tint px-2 py-1 text-sm font-bold text-muse">Created by Muse</span>
          <img className="block h-auto w-full max-w-[760px]" src={`data:image/png;base64,${row.data}`} alt={`${row.requiredCount} ${plural}`} width={row.width} height={row.height} />
          <span className="text-sm text-ink-muted">Created by Muse Image · SAM 3.1 counted {row.samCount} {plural}</span>
        </li>;
      })}</ul>
      {objects.length > 0 && <ul className="m-0 mt-3 grid list-none gap-3 p-0 sm:grid-cols-2">{objects.map((picture) => <li key={picture.iconKey} className="relative grid gap-2 rounded-control border border-line-soft bg-surface px-2 pb-2 pt-9">
        <span className="absolute left-2 top-2 rounded-pill border border-muse-border bg-muse-tint px-2 py-1 text-sm font-bold text-muse">Created by Muse</span>
        <img className="h-auto w-full max-w-64 justify-self-center" src={`data:image/png;base64,${picture.data}`} alt={sheetObjectLabel(picture.iconKey)} width={picture.width} height={picture.height} />
        <span className="text-sm text-ink-muted">{sheetObjectLabel(picture.iconKey)} · SAM found one object</span>
      </li>)}</ul>}
    </details>}
  </section>;
}
