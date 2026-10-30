import { useEffect, useRef, useState } from 'react';
import { useNotify } from '../../lib/notifications.ts';
import {
  storyPictureAlt, storyPictureSourceText,
  type Activity, type StoryPicture, type Workbook,
} from '@somapath/shared';
import { Badge } from '../../components/Badge.tsx';
import { MuseWorking } from '../../components/MuseWorking.tsx';
import { drawWorkbookPicture } from '../../lib/api/index.ts';

interface Props {
  workbook: Workbook;
  activity: Activity;
  disabled?: boolean;
  onChange: (picture: StoryPicture | undefined) => void;
}

export function WorkbookPictureControls({ workbook, activity, disabled = false, onChange }: Props) {
  const notify = useNotify();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const request = useRef<AbortController | null>(null);
  const latest = useRef({ workbook, activity, onChange });
  useEffect(() => { latest.current = { workbook, activity, onChange }; }, [workbook, activity, onChange]);
  useEffect(() => () => request.current?.abort(), []);

  const sourceText = storyPictureSourceText(activity);
  if (sourceText === null) return null;

  const picture = activity.picture;
  const targetLabel = activity.speaking ? 'speaking cards' : 'first guided story';

  const draw = async () => {
    if (busy || disabled) return;
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setMessage('');
    try {
      const result = await drawWorkbookPicture(workbook, activity.id, controller.signal);
      if (controller.signal.aborted || latest.current.workbook.id !== workbook.id || storyPictureSourceText(latest.current.activity) !== sourceText) {
        return;
      }
      if (result.accepted || latest.current.activity.picture?.origin !== 'muse') {
        latest.current.onChange(result.picture);
        setMessage(result.accepted ? '' : result.message);
        if (result.accepted) notify('Picture ready.');
      } else {
        const reason = result.picture.origin === 'prepared' ? result.picture.reason.replace(' The story was kept without a picture.', '') : result.message;
        setMessage(`${reason} Your current picture and edits have been kept.`);
      }
    } catch {
      if (!controller.signal.aborted) {
        setMessage('The picture could not be drawn and checked. Your current picture and edits have been kept.');
      }
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  };

  const cancel = () => {
    request.current?.abort();
    setBusy(false);
    setMessage('');
    notify('Drawing cancelled. Your current picture and edits have been kept.');
  };

  const remove = () => {
    request.current?.abort();
    setBusy(false);
    onChange(undefined);
    setMessage('');
    notify('Picture removed.');
  };

  return (
    <section
      className="my-3 grid gap-2 rounded-control border border-line-soft bg-surface-subtle p-3 print:hidden"
      aria-label={activity.speaking ? 'Speaking-card picture' : 'Guided-story picture'}
    >
      {workbook.provider === 'mock' ? (
        <p className="m-0 text-sm text-ink-muted">
          Demo mode keeps the {targetLabel} without a picture. Switch to AI mode to draw a picture with Muse Image.
        </p>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="button secondary"
            disabled={busy || disabled}
            onClick={() => void draw()}
          >
            {busy ? <><span className="spinner" aria-hidden="true" />Drawing…</> : picture?.origin === 'muse' ? 'Draw another' : 'Draw picture with Muse'}
          </button>
          {picture && (
            <button type="button" className="button quiet" disabled={disabled} onClick={remove}>
              Remove
            </button>
          )}
          <small className="text-xs text-ink-muted">
            Editing the {targetLabel} clears the picture, because the description may no longer match.
          </small>
        </div>
      )}

      {busy ? (
        <MuseWorking title={`Muse is drawing a picture for the ${targetLabel}…`} expected="This usually takes 20 to 40 seconds."
          steps={['Muse Spark describes the scene from the story.', 'Muse Image draws it.', 'SAM 3.1 checks the people, the objects, any counted items and that there is no text.']}
          onCancel={cancel} />
      ) : message ? (
        <p role="status" aria-live="polite" className="m-0 text-sm">{message}</p>
      ) : null}

      {picture?.origin === 'muse' ? (
        <div className="grid gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge kind="muse">Drawn by Muse Image · checked by SAM 3.1</Badge>
          </div>
          <img
            className="block h-auto w-full max-w-[760px] rounded border border-line-soft bg-surface"
            src={`data:image/png;base64,${picture.data}`}
            alt={storyPictureAlt(picture.description)}
            width={picture.width}
            height={picture.height}
          />
          <details className="text-xs text-ink-muted">
            <summary className="cursor-pointer font-semibold">Picture checks</summary>
            <p className="m-0 mt-1">
              {picture.imageModel}; {picture.segmentModel}; {picture.promptVersion}. Setting: {picture.description.setting}
              {picture.description.place ? ` (${picture.description.place})` : ''}. Objects: {picture.description.objects.join(', ')} (counts: {picture.objectCounts.join(', ')}). People: {picture.personCount}.
              {picture.countedObject ? ` Counted item (${picture.countedObject.noun}): SAM found ${picture.countedObject.samCount} (allowed: ${picture.countedObject.allowedCount ?? 0}).` : ''}
              {' '}Attempts: {picture.attempts}. Time: {(picture.durationMs / 1000).toFixed(1)} seconds.
            </p>
          </details>
        </div>
      ) : picture?.origin === 'prepared' && !message.includes(picture.reason.replace(' The story was kept without a picture.', '')) ? (
        <p className="m-0 text-sm text-ink-muted">{picture.reason}</p>
      ) : null}
    </section>
  );
}

