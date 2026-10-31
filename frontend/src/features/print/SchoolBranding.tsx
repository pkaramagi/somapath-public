import { useId, useRef, useState } from 'react';
import { MAX_SCHOOL_LOGO_BYTES, SchoolLogoSchema } from '@somapath/shared';
import { usePrintSettings } from '../../lib/print-settings.ts';
import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';

async function readLogo(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 2_000_000) throw new Error('Choose a PNG or JPEG logo under 2 MB.');
  // A data URL works with the production img-src policy; a blob URL would need a broader policy.
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('The logo could not be read.'));
    reader.onerror = () => reject(new Error('The logo could not be read. Choose the file again.'));
    reader.readAsDataURL(file);
  });
  const image = new Image();
  image.src = url; await image.decode();
  if (image.naturalWidth * image.naturalHeight > 4_000_000) throw new Error('Choose a logo smaller than four million pixels.');
  const scale = Math.min(240 / image.naturalWidth, 120 / image.naturalHeight, 1);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser could not prepare the logo. Try another browser, or print without a logo.');
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const logo = canvas.toDataURL('image/png');
  if (logo.length * 0.75 > MAX_SCHOOL_LOGO_BYTES || !SchoolLogoSchema.safeParse(logo).success) throw new Error('The logo is too detailed. Choose a simpler or smaller image.');
  return logo;
}

export function SchoolPrintHeading({ teacher = false }: { teacher?: boolean }) {
  const { branding } = usePrintSettings();
  if (!branding) return null;
  return <header className="mb-4 border-b border-line-soft pb-3" aria-label="School document heading">
    <div className="flex items-center gap-3">
      {branding.logo && <img src={branding.logo} alt="School logo" className="h-12 w-16 shrink-0 object-contain" />}
      <div className="min-w-0"><p className="mb-0 font-display text-lg font-bold break-words">{branding.schoolName}</p>
        {branding.documentTitle && <p className="mb-0 font-bold break-words">{branding.documentTitle}{teacher ? ' - teacher copy' : ''}</p>}
        {(branding.term || branding.date) && <p className="mb-0 text-sm">{[branding.term, branding.date].filter(Boolean).join(' · ')}</p>}
      </div>
    </div>
    {branding.instructions && <p className="mb-0 mt-2 text-sm break-words">{branding.instructions.replace(/\s+/g, ' ')}</p>}
  </header>;
}

export function SchoolBranding() {
  const { profile, update, clear, storageAvailable } = usePrintSettings();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const version = useRef(0);
  async function upload(file: File | undefined) {
    if (!file) return;
    const current = ++version.current; setBusy(true); setError('');
    try { const logo = await readLogo(file); if (current === version.current) update({ logo }); }
    catch (cause) { if (current === version.current) setError(cause instanceof Error ? cause.message : 'The logo could not be read. Choose a PNG or JPEG image.'); }
    finally { if (current === version.current) setBusy(false); }
  }
  return <details className="@container mb-5 rounded-control border border-line-soft bg-surface px-4 open:pb-4">
    <summary className="flex min-h-14 cursor-pointer flex-wrap items-center justify-between gap-x-2 gap-y-1 py-2 font-bold">School details and print heading<span className="text-sm font-normal text-ink-muted">Optional · saved on this device</span></summary>
    <p className="text-sm text-ink-muted">Use your school name and logo on previews and printed documents. These details go to the PDF renderer, never to Muse. Learner names and admission numbers stay as blank lines for handwriting. The selected curriculum and review labels stay visible.</p>
    {!storageAvailable && <p role="status" className="message message-warn">These settings could not be saved on this device. They still apply for this visit.</p>}
    <div className="grid gap-4 @md:grid-cols-2">
      <label className="grid gap-1 font-bold">School name<input type="text" maxLength={90} value={profile.schoolName} onChange={(event) => update({ schoolName: event.target.value })} /></label>
      <label className="grid gap-1 font-bold">Document title<input type="text" maxLength={90} placeholder="For example: Revision worksheet" value={profile.documentTitle} onChange={(event) => update({ documentTitle: event.target.value })} /></label>
      <label className="grid gap-1 font-bold">Term or occasion<input type="text" maxLength={32} value={profile.term} onChange={(event) => update({ term: event.target.value })} /></label>
      <label className="grid gap-1 font-bold">Document date<input className="min-h-11 w-full min-w-0 rounded-control border-[1.5px] border-line bg-surface px-3 py-2" type="date" value={profile.date} onChange={(event) => update({ date: event.target.value })} /></label>
      <label className="grid gap-1 font-bold sm:col-span-2">Instructions for the printed document<span className="text-sm font-normal text-ink-muted">Up to 240 characters, printed as a short paragraph.</span><textarea maxLength={240} rows={2} value={profile.instructions} onChange={(event) => update({ instructions: event.target.value })} /></label>
      <div className="sm:col-span-2"><label htmlFor={`${id}-logo`} className="block font-bold">School logo (PNG or JPEG, up to 2 MB)</label>
        <input id={`${id}-logo`} className="block min-h-11 w-full py-2" type="file" accept="image/png,image/jpeg" disabled={busy} onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ''; }} />
        {busy && <p role="status" className="generating"><BusyButtonLabel busy pending="Preparing the logo…">School logo</BusyButtonLabel></p>}
        {profile.logo && <div className="mt-2 flex items-center gap-3"><img src={profile.logo} alt="Current school logo" className="h-16 w-24 object-contain" /><button type="button" className="button quiet" disabled={busy} onClick={() => update({ logo: undefined })}>Remove logo</button></div>}
        {error && <p role="alert" className="message message-error">{error} Your previous logo is kept.</p>}
      </div>
    </div>
    <p className="my-3 text-sm text-ink-muted">This heading applies to the documents you print next. It does not change the syllabus term, class or test duration. Check the actual PDF preview before printing.</p>
    <SchoolPrintHeading />
    <button type="button" className="button quiet" disabled={busy} onClick={() => { version.current++; clear(); setError(''); }}>Clear school details</button>
  </details>;
}
