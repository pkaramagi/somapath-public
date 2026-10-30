import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { SyllabusText } from '../../components/SyllabusText.tsx';
import { useState } from 'react';
import { LESSON_STAGES, type LessonResponse, type Workbook, type PrintBranding } from '@somapath/shared';
import { PdfPages } from '../../components/PdfPages.tsx';
import { draftLessonPlan, lessonPlanPdf, downloadBlob } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import { useNotify } from '../../lib/notifications.ts';
import { usePrintSettings } from '../../lib/print-settings.ts';

export function LessonPlanRow({ workbook }: { workbook: Workbook }) {
  const notify = useNotify();
  const { branding } = usePrintSettings();
  const [draft, setDraft] = useState<LessonResponse | null>(null);
  const [preview, setPreview] = useState<{ blob: Blob; branding: PrintBranding | undefined } | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [edited, setEdited] = useState<string[]>([]);
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState<'preview' | 'download' | null>(null);
  const busy = pending !== null;
  async function load() {
    if (busy) return;
    setPending('preview'); setStatus('Preparing the lesson plan...');
    try {
      const next = draft ?? await draftLessonPlan(workbook);
      setDraft(next);
      setPreview({ blob: await lessonPlanPdf(workbook, next.plan, false, branding), branding }); setStatus(''); notify('Lesson plan preview ready.');
    } catch (error) { const friendly = describeError(error); setStatus(`${friendly.title}. ${friendly.detail}`); }
    finally { setPending(null); }
  }
  function update(field: string, text: string) {
    if (!draft) return;
    const [root, key] = field.split('.');
    const plan = root === 'stages' ? { ...draft.plan, stages: draft.plan.stages.map((s, i) => i === Number(key) ? { ...s, text } : s) as typeof draft.plan.stages }
      : root === 'materials' ? { ...draft.plan, materials: text.split('\n') }
      : { ...draft.plan, differentiation: { ...draft.plan.differentiation, [key ?? 'support']: text } };
    setDraft({ ...draft, plan }); setReviewed(false); setPreview(null); setEdited([...new Set([...edited, field])]);
  }
  async function download() {
    if (!draft || busy || !reviewed) return;
    setPending('download'); setStatus('Preparing the lesson plan PDF...');
    try { downloadBlob(await lessonPlanPdf(workbook, draft.plan, true, branding), 'somapath-lesson-plan.pdf'); setStatus(''); notify('Lesson plan downloaded.'); }
    catch (error) { const friendly = describeError(error); setStatus(`${friendly.title}. ${friendly.detail}`); }
    finally { setPending(null); }
  }
  return <div className="grid min-w-0 gap-3 rounded-card border-[1.5px] border-line-soft bg-surface p-5 shadow-panel">
    <div><strong className="font-display text-md">Lesson plan (40 minutes)</strong><small className="block">Teacher only. Five stages using this workbook. {workbook.provider === 'mock' ? 'Demo - prepared by code.' : 'Drafted by Muse, checked by the studio.'}</small></div>
    <div className="button-row"><button className="button secondary" disabled={busy} aria-busy={pending === 'preview'} onClick={() => { void load(); }}><BusyButtonLabel busy={pending === 'preview'} pending="Preparing lesson preview…">Preview lesson plan</BusyButtonLabel></button>
      <button className="button secondary" disabled={!draft || !reviewed || busy} aria-busy={pending === 'download'} onClick={() => { void download(); }}><BusyButtonLabel busy={pending === 'download'} pending="Preparing lesson PDF…">Download lesson plan</BusyButtonLabel></button></div>
    {status && <p role="status" className="text-sm">{status}</p>}
    {draft && <div className="grid min-w-0 gap-3">
      <p className="text-sm"><strong>Learning outcome (syllabus):</strong> <SyllabusText text={draft.outcome} /></p>
      {draft.plan.stages.map((stage, i) => {
        const field = `stages.${i}`;
        const reasons = draft.kept.filter((issue) => issue.field === field || issue.field === 'all');
        return <div key={stage.stage}><label className="grid gap-2 text-sm"><strong>{stage.stage} | {LESSON_STAGES[i]?.minutes} minutes</strong>
          <span className={edited.includes(field) ? 'badge' : !draft.demo && !reasons.length ? 'badge-muse' : 'badge'}>{edited.includes(field) ? 'Edited by you' : draft.demo ? 'Demo' : reasons.length ? 'Prepared text kept' : 'Muse'}</span>
          <textarea className="min-h-24 w-full text-base" minLength={10} maxLength={400} value={stage.text} onChange={(event) => update(field, event.target.value)} /></label>
          {reasons.map((issue, index) => <p key={index} className="text-sm">{issue.reason}</p>)}</div>;
      })}
      <label className="grid gap-2 text-sm"><strong>Materials (one per line, at most five)</strong><textarea className="min-h-24 w-full text-base" value={draft.plan.materials.join('\n')} onChange={(event) => update('materials', event.target.value)} /></label>
      {(['support', 'earlyFinishers'] as const).map((key) => <label key={key} className="grid gap-2 text-sm"><strong>{key === 'support' ? 'Support' : 'Finish early'}</strong><textarea className="min-h-24 w-full text-base" maxLength={400} value={draft.plan.differentiation[key]} onChange={(event) => update(`differentiation.${key}`, event.target.value)} /></label>)}
      {draft.kept.filter((issue) => !issue.field.startsWith('stages.') && issue.field !== 'all').map((issue, i) => <p key={i} className="text-sm">Prepared text kept ({issue.field}): {issue.reason}</p>)}
      <label className="check-field"><input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} /><span>I have reviewed this lesson plan.</span></label>
    </div>}
    {preview && preview.branding !== branding && <p className="message message-info">The school details changed. Preview the lesson plan again to see the updated heading.</p>}
    {preview && preview.branding === branding && <section aria-label="Lesson plan PDF preview"><PdfPages blob={preview.blob} label="Lesson plan PDF preview" maxPages={2} /></section>}
  </div>;
}
