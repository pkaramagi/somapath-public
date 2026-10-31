import { useEffect, useRef, useState } from 'react';
import { useNotify } from '../../lib/notifications.ts';
import { sheetPictureCoverage, neededSheetObjectKeys, type ZambiaEcePack, type ZambiaRowPicture, type ZambiaSheetObjectPicture } from '@somapath/shared';
import { drawSheetPictures } from '../../lib/api/index.ts';

export type OnPictures = (rows: ZambiaRowPicture[], objects?: ZambiaSheetObjectPicture[]) => void;
export type SheetPictureDrawing = ReturnType<typeof useSheetPictureDrawing>;

/** Missing sets already tried automatically in this tab, so a refusal or an unreachable Muse never loops into repeated paid calls. */
const autoTried = new Set<string>();

function missingKey(pack: ZambiaEcePack, colour: boolean): string | null {
  const { groups, needed, rows, objects } = sheetPictureCoverage(pack, colour);
  const rowsLeft = groups.filter(({ taskId, group }) => !rows.some((row) => row.taskId === taskId && row.groupId === group.sceneGroupId)).map(({ taskId, group }) => `${taskId}/${group.sceneGroupId}/${group.shownCount}`);
  const objectsLeft = needed.filter((key) => !objects.some((picture) => picture.iconKey === key));
  return rowsLeft.length + objectsLeft.length ? [pack.id, colour ? 'colour' : 'mono', ...rowsLeft, ...objectsLeft].join('|') : null;
}

/**
 * Muse draws first: with `auto`, missing pictures for the selected print version are drawn as soon as they are needed
 * (opening a Muse pack, switching version, adding practice), once per missing set. Accepted pictures are saved in the pack;
 * if Muse is unreachable or refuses, the app's backup icons stay in place. Draw/check missing pictures. Held by the whole Check screen, so a drawing keeps going while the teacher reads other pages;
 * it is cancelled only when the teacher cancels or leaves Check.
 * Merge accepted replacements into the latest edits; retain other styles and app backups for refused pictures.
 */
export function useSheetPictureDrawing(pack: ZambiaEcePack, colour: boolean, onChange: OnPictures, auto = false) {
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const request = useRef<AbortController | null>(null);
  const latest = useRef({ pack, onChange });
  useEffect(() => { latest.current = { pack, onChange }; }, [pack, onChange]);
  useEffect(() => () => request.current?.abort(), []);

  const draw = async () => {
    if (busy) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setMessage('');
    try {
      const result = await drawSheetPictures(pack, controller.signal, colour, sheetPictureCoverage(pack, colour).missing === 0);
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
      setMessage(refused ? (accepted ? `Other pictures: ${refused}` : `${refused} Backup icons are in use.`) : accepted ? '' : 'No new pictures were accepted. Current Muse pictures or backup icons have been kept.');
      if (accepted) notify(`Updated ${accepted} of ${checked.length} pictures.`);
    } catch {
      if (!controller.signal.aborted) setMessage('Muse could not be reached or the pictures could not be checked, so backup icons are in use. Your edits have been kept; try Draw again later.');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  };
  const pending = auto ? missingKey(pack, colour) : null;
  const drawNow = useRef(draw);
  useEffect(() => { drawNow.current = draw; });
  useEffect(() => {
    if (!pending || busy || autoTried.has(pending)) return;
    // Start on the next tick (outside the effect); a newer missing set or a cancel clears this one first.
    const timer = window.setTimeout(() => { autoTried.add(pending); void drawNow.current(); }, 0);
    return () => window.clearTimeout(timer);
  }, [pending, busy]);
  const cancel = () => { request.current?.abort(); setBusy(false); setMessage(''); notify('Drawing cancelled. Your sheet and edits have been kept.'); };
  const clearMessage = () => setMessage('');
  return { busy, message, draw, cancel, clearMessage };
}
