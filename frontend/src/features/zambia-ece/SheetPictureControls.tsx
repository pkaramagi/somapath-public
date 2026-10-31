import { useNotify } from '../../lib/notifications.ts';
import { ZAMBIA_ECE_OBJECT_ICONS, sheetPictureCoverage, sheetObjectLabel, type ZambiaEcePack } from '@somapath/shared';
import { MuseWorking } from '../../components/MuseWorking.tsx';
import type { OnPictures, SheetPictureDrawing } from './useSheetPictureDrawing.ts';

/** Reuse checked Muse counting rows and individual objects across the sheet and extra practice; app icons are the backup. */
export function SheetPictureControls({ pack, onChange, drawing, colour = false, onColour }: { pack: ZambiaEcePack; onChange: OnPictures; drawing: SheetPictureDrawing; colour?: boolean; onColour?: (colour: boolean) => void }) {
  const notify = useNotify();
  const { busy, message, draw, cancel, clearMessage } = drawing;
  const { groups, needed, rows, objects, missing } = sheetPictureCoverage(pack, colour);
  if (!groups.length && !needed.length) return null;
  const allRows = pack.learnerSheet.rowPictures ?? [];
  const allObjects = pack.learnerSheet.objectPictures ?? [];
  const hasSaved = rows.length + objects.length > 0;
  const version = colour ? 'colour' : 'black-and-white';
  const muse = pack.provider !== 'mock';
  const total = groups.length + needed.length;

  return <section className="grid min-w-0 gap-3 rounded-control border border-line-soft bg-surface-subtle p-3" aria-label="Muse pictures for this pack">
    <h3 className="m-0 text-base">Muse pictures</h3>
    {onColour && <label className="switch text-sm"><input type="checkbox" role="switch" checked={colour} onChange={(event) => onColour(event.target.checked)} /><span>Counting pictures in colour</span></label>}
    {/* One count and one status line; the version is named here because the print-style selector sits above. */}
    {muse && <p className="m-0 text-sm">{`${total - missing} of ${total} ${version} pictures drawn by Muse`}{groups.length > 0 && needed.length > 0 ? ` (counting rows ${rows.length} of ${groups.length}; single pictures ${objects.length} of ${needed.length})` : ''}.</p>}
    <p className="m-0 text-sm text-ink-muted">{!muse ? 'Demo mode uses the reviewed drawings. Switch to AI (Muse) to have Muse Image draw them.'
      : busy ? "Backup icons stay on the sheet until Muse's pictures pass their checks."
      : missing === 0 ? 'Every picture on these pages is drawn by Muse.'
      : `Backup icons are standing in for ${missing} ${missing === 1 ? 'picture' : 'pictures'}. Draw ${missing === 1 ? 'it' : 'them'} with Muse.`} Check every picture before printing.</p>
    {muse && !busy && <div className="grid justify-items-start gap-3">
        <button type="button" className={`button ${missing === 0 ? 'secondary' : 'primary'}`} onClick={() => void draw()}>
          {missing === 0 ? `Redraw ${version} pictures with Muse` : hasSaved ? `Draw missing ${version} pictures with Muse` : `Draw ${version} pictures with Muse`}</button>
        {hasSaved && <details className="w-full border-t border-line-soft pt-2"><summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Backup pictures</summary><div className="grid justify-items-start gap-2 py-2"><p className="m-0 text-sm">Use app icons for this print version. The other version stays saved.</p><button type="button" className="button quiet" onClick={() => { onChange(allRows.filter((row) => (row.colour === true) !== colour), allObjects.filter((picture) => (picture.colour === true) !== colour)); clearMessage(); notify('Backup icons are now on the sheet and practice pages.'); }}>Use backup icons</button></div></details>}
      </div>}
    {busy ? <MuseWorking title="Muse is drawing and checking the pictures…" expected="A few pictures are drawn at a time. Extra practice with new objects can take longer. You can read other pages while Muse works; your current pictures and edits stay available."
      steps={['Draw missing counting rows and individual objects for Circle and extra practice.', 'SAM checks each requested object, people and text. You check its appearance.', 'Keep accepted pictures, preserve the other print version, and keep backup icons where needed.']}
      onCancel={cancel} />
      : message && <p role="status" aria-live="polite" className="m-0 text-sm">{message}</p>}
    {hasSaved && !busy && <details>
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-action">Inspect Muse drawings and counts</summary>
      <p className="text-sm text-ink-muted">All pictures here were created by Muse Image and checked by SAM 3.1. They appear on the picture sheet preview.</p>
      <ul className="m-0 grid list-none gap-3 p-0">{rows.map((row) => {
        const group = groups.find((item) => item.taskId === row.taskId && item.group.sceneGroupId === row.groupId)?.group;
        const plural = group ? ZAMBIA_ECE_OBJECT_ICONS[group.iconKey].plural : 'objects';
        return <li key={row.taskId + row.groupId} className="grid gap-1 rounded-control border border-line-soft bg-surface p-2">
          <img className="block h-auto w-full max-w-[760px]" src={`data:image/png;base64,${row.data}`} alt={`${row.requiredCount} ${plural}`} width={row.width} height={row.height} />
          <span className="text-sm text-ink-muted">SAM 3.1 counted {row.samCount} {plural}</span>
        </li>;
      })}</ul>
      {objects.length > 0 && <ul className="m-0 mt-3 grid list-none gap-3 p-0 sm:grid-cols-2">{objects.map((picture) => <li key={picture.iconKey} className="grid gap-2 rounded-control border border-line-soft bg-surface p-2">
        <img className="h-auto w-full max-w-64 justify-self-center" src={`data:image/png;base64,${picture.data}`} alt={sheetObjectLabel(picture.iconKey)} width={picture.width} height={picture.height} />
        <span className="text-sm text-ink-muted">{sheetObjectLabel(picture.iconKey)} · SAM found one object</span>
      </li>)}</ul>}
    </details>}
  </section>;
}
