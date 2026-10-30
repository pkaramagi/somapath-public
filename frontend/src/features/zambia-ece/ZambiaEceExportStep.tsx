import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { useState } from 'react';
import { hasPictureSheet, zambiaEcePackFilename, type ZambiaEceExportPart, type ZambiaEcePart } from '@somapath/shared';
import { Badge } from '../../components/Badge.tsx';
import { Icon } from '../../components/Icon.tsx';
import { useNotify } from '../../lib/notifications.ts';
import { downloadBlob, exportZambiaEcePdf } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import type { ZambiaEceDraft } from './zambia-ece-session.ts';
import { packPages, pageName } from './pack-pages.ts';
import { SchoolBranding } from '../print/index.ts';
import { usePrintSettings } from '../../lib/print-settings.ts';

const CHECKS = [
  'I have not written any child’s name or private information in the pack.',
  'I understand that this pack practises only part of the competence.',
] as const;

/** The two ways to print; black and white is the default because most schools photocopy. */
const PRINT_CHOICES = [
  { colour: false, label: 'Black and white', help: 'Best for photocopying. Children can colour the pictures in.' },
  { colour: true, label: 'Colour', help: 'For a colour printer. The colouring-in picture on the parent page stays in outline.' },
] as const;

export function ZambiaEceExportStep({ draft, onColour, onBackToReview }: { draft: ZambiaEceDraft; onColour: (colour: boolean) => void; onBackToReview: () => void }) {
  const notify = useNotify();
  const { branding } = usePrintSettings();
  const [checks, setChecks] = useState(CHECKS.map(() => false));
  const [status, setStatus] = useState<{ part: ZambiaEceExportPart; state: 'working' | 'done' | 'failed'; message: string } | null>(null);
  const ready = checks.every(Boolean) && draft.reviewSigned;
  const blocked = !draft.reviewSigned ? 'Go back to Check and tick the sign-off first.' : !checks.every(Boolean) ? 'Tick both boxes above to download.' : null;
  const name = (part: ZambiaEceExportPart) => part === 'whole-pack' ? 'Whole pack' : part.startsWith('practice-') ? 'Practice page ' + part.slice(-1) : pageName(part as ZambiaEcePart);
  const download = async (part: ZambiaEceExportPart) => {
    if (!ready) return;
    const controller = new AbortController(); setStatus({ part, state: 'working', message: `Preparing the ${name(part).toLowerCase()}…` });
    try {
      const pack = { ...draft.pack, reviewed: true };
      const blob = await exportZambiaEcePdf(pack, part, controller.signal, draft.colour, branding);
      downloadBlob(blob, zambiaEcePackFilename(pack, part));
      setStatus({ part, state: 'done', message: `${name(part)} downloaded.` });
      notify(`${name(part)} downloaded.`);
    } catch (error) {
      const friendly = describeError(error);
      setStatus({ part, state: 'failed', message: `${friendly.title}. ${friendly.detail} Your changes are still here.` });
    }
  };
  const busy = status?.state === 'working';
  const pages: { part: ZambiaEceExportPart; name: string }[] = [
    ...packPages(hasPictureSheet(draft.pack)),
    ...(draft.pack.learnerSheet.practicePages ?? []).map((page, index) => ({ part: ('practice-' + (index + 1)) as ZambiaEceExportPart, name: 'Practice page ' + (index + 1) + ' (' + page.use + ')' })),
  ];
  const rows = (draft.pack.learnerSheet.rowPictures ?? []).filter((row) => (row.colour === true) === draft.colour).length;
  const objects = (draft.pack.learnerSheet.objectPictures ?? []).filter((picture) => (picture.colour === true) === draft.colour).length;
  const drawn = [
    ...(rows ? [`${rows} counting ${rows === 1 ? 'row' : 'rows'} on the picture sheet`] : []),
    ...(objects ? [`${objects} picture types on the sheet and extra practice`] : []),
    ...(draft.pack.parentTakeHome.picture?.origin === 'muse' ? ['the take-home picture'] : []),
  ];
  return <div>
    <button className="button secondary mb-4" onClick={onBackToReview}>Back to Check</button>
    <div className="step-heading"><h1 id="step-title" tabIndex={-1}>Print</h1><p>Choose colour or black and white, complete the checks below, then download the whole A4 pack or individual pages. Use Back to Check to preview or edit a page.</p></div>
    {!draft.reviewSigned && <p className="message message-warn">The pack has changed since you signed it off. <button className="button quiet" onClick={onBackToReview}>Go back to Check</button></p>}
    <section className="panel" aria-labelledby="ece-export-checklist">
      <h2 id="ece-export-checklist" className="mb-2">Before you print</h2>
      <div className="grid gap-1">{CHECKS.map((label, index) => <label key={label} className="check-field"><input type="checkbox" checked={checks[index]} onChange={(event) => setChecks(checks.map((value, itemIndex) => itemIndex === index ? event.target.checked : value))} /><span>{label}</span></label>)}</div>
    </section>
    <SchoolBranding />
    <section className="panel grid justify-items-start gap-3 max-xs:justify-items-stretch" aria-labelledby="ece-download-heading">
      <h2 id="ece-download-heading">Download</h2>
      {drawn.length > 0 && <p className="m-0 flex flex-wrap items-center gap-2"><Badge kind="muse">Created by Muse Image · counted by SAM 3.1</Badge>
        <span className="text-sm">This pack prints {drawn.join(' and ')} drawn by Muse. The credit is printed on the page.</span></p>}
      <fieldset className="m-0 grid w-full gap-2 border-0 p-0 sm:grid-cols-2">
        <legend className="mb-2 font-bold">How will you print the pictures?</legend>
        {PRINT_CHOICES.map((choice) => <label key={choice.label} className={`flex cursor-pointer items-start gap-3 rounded-control border-[1.5px] p-3 ${draft.colour === choice.colour ? 'border-action bg-action-tint' : 'border-line-soft bg-surface'}`}>
          <input type="radio" name="ece-print-colour" className="mt-1" checked={draft.colour === choice.colour} onChange={() => onColour(choice.colour)} />
          <span><strong>{choice.label}</strong><small className="block text-ink-muted">{choice.help}</small></span>
        </label>)}
      </fieldset>
      <button className="button primary min-h-14 px-6 text-md max-xs:w-full" disabled={!ready || busy} aria-busy={busy && status.part === 'whole-pack'} aria-describedby="download-reason" onClick={() => void download('whole-pack')}>
        <BusyButtonLabel busy={busy && status.part === 'whole-pack'} pending="Preparing whole pack…"><Icon name="download" />Download the whole pack</BusyButtonLabel></button>
      <p className="field-help m-0">All {pages.length} pages in one PDF, in print order. Or download one page at a time:</p>
      <div className="flex flex-wrap gap-2 max-xs:grid">{pages.map(({ part, name: pageLabel }) => <button key={part} className="button secondary" disabled={!ready || busy} aria-busy={busy && status.part === part} aria-describedby="download-reason" onClick={() => void download(part)}>
        <BusyButtonLabel busy={busy && status.part === part} pending={`Preparing ${pageLabel.toLowerCase()}…`}><Icon name="download" />{pageLabel}</BusyButtonLabel></button>)}</div>
      <p id="download-reason" role="status" className={blocked ? 'field-help m-0' : status && status.state !== 'done' ? `message message-${status.state === 'failed' ? 'error' : 'info'}` : 'sr-only'}>{blocked ?? (status?.state !== 'done' ? status?.message : '') ?? ''}</p>
    </section>
  </div>;
}
