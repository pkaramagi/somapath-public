import { useEffect, useRef, useState } from 'react';
import { useNotify } from '../../lib/notifications.ts';
import { ZAMBIA_ECE_OBJECT_ICONS, type ScenePicture, type ZambiaEcePack } from '@somapath/shared';
import { drawZambiaScene } from '../../lib/api/index.ts';
import { MuseWorking } from '../../components/MuseWorking.tsx';

export function ScenePictureControls({ pack, onChange }: { pack: ZambiaEcePack; onChange: (picture: ScenePicture | undefined) => void }) {
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const request = useRef<AbortController | null>(null);
  const latest = useRef({ pack, onChange });
  useEffect(() => { latest.current = { pack, onChange }; }, [pack, onChange]);
  useEffect(() => () => request.current?.abort(), []);
  const scene = pack.parentTakeHome.colouring;
  if (!scene || !pack.learnerSheet.tasks.some((task) => task.kind === 'count-and-circle')) return null;
  const picture = pack.parentTakeHome.picture;
  const plural = ZAMBIA_ECE_OBJECT_ICONS[scene.iconKey].plural;
  const draw = async () => {
    if (busy) return;
    const controller = new AbortController(); request.current = controller; setBusy(true); setMessage('');
    try {
      const result = await drawZambiaScene(pack, controller.signal);
      if (controller.signal.aborted || latest.current.pack.id !== pack.id) return;
      if (result.accepted || latest.current.pack.parentTakeHome.picture?.origin !== 'muse') {
        // Use the latest parent's callback, so edits made during drawing survive the response.
        latest.current.onChange(result.picture); setMessage(result.accepted ? '' : result.message);
        if (result.accepted) notify('Picture ready.');
      } else {
        const reason = result.picture.origin === 'prepared' ? result.picture.reason.replace(' The studio-drawn scene was kept.', '') : result.message;
        setMessage(reason + ' Your current picture and edits have been kept.');
      }
    } catch {
      if (!controller.signal.aborted) setMessage('The picture could not be drawn and checked. Your current picture and edits have been kept.');
    } finally { if (!controller.signal.aborted) setBusy(false); }
  };
  const remove = () => { request.current?.abort(); setBusy(false); onChange(undefined); setMessage(''); notify('The studio backup scene is selected.'); };
  return <section className="mt-3 grid gap-3 rounded-control border border-line-soft p-3" aria-label="Take-home picture">
    {pack.provider === 'mock'
      ? <p>Demo mode uses the studio-drawn scene. Muse Image is not called.</p>
      : <div className="button-row"><button type="button" className="button secondary" disabled={busy} onClick={() => void draw()}>
        {busy ? <><span className="spinner" aria-hidden="true" />Drawing…</> : picture?.origin === 'muse' ? 'Draw another' : 'Draw a picture with Muse'}</button>
        {picture && <button type="button" className="button quiet" onClick={remove}>Use the studio backup scene</button>}</div>}
    {busy ? <MuseWorking title="Muse is drawing the take-home picture…" expected="This usually takes 20 to 40 seconds."
      steps={['Muse Image draws a market stall with ' + scene.count + ' ' + plural + '.', 'SAM 3.1 counts the ' + plural + ' and checks for people and text.', 'If the count is wrong, Muse draws once more.']}
      onCancel={() => { request.current?.abort(); setBusy(false); setMessage(''); notify('Drawing cancelled. Your current picture and edits have been kept.'); }} />
      : message && <p role="status" aria-live="polite" className="m-0 text-sm">{message}</p>}
    {picture?.origin === 'muse' ? <>
      <p className="m-0 font-bold">Drawn by Muse Image - SAM 3.1 counted {picture.samCount} {plural}</p>
      <img className="block h-auto w-full max-w-[760px]" src={'data:image/png;base64,' + picture.data}
        alt={'Market stall in ' + pack.scene.setting.place + ' with ' + scene.count + ' ' + plural + ' on the table'}
        width={picture.width} height={picture.height} />
    </> : <p className="m-0 text-sm">Studio-drawn scene{picture?.origin === 'prepared' && !message ? ': ' + picture.reason : ''}</p>}
    {picture && <details><summary>Picture checks</summary><p>{picture.imageModel}; {picture.segmentModel}; {picture.promptVersion}.
      Required count: {picture.requiredCount}. SAM count: {picture.samCount ?? 'not checked'}. Confidences: {picture.confidences.join(', ') || 'not checked'}.
      Attempts: {picture.attempts}. Time: {(picture.durationMs / 1000).toFixed(1)} seconds.</p></details>}
  </section>;
}
