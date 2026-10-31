import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { SyllabusText } from '../../components/SyllabusText.tsx';
import { useRef, useState } from 'react';
import { IconCamera } from '@tabler/icons-react';
import { MAX_PAPER_BASE64_LENGTH, PAPER_MEDIA_TYPES, practiceDefinition, type AnalysePaperResponse, type CurriculumCatalogue } from '@somapath/shared';
import { analysePaper } from '../../lib/api/index.ts';
import { loadPaperHistory, savePaperHistory, PAPER_HISTORY_LIMIT, type PaperRecord } from './paper-history.ts';
import { describeError } from '../../lib/errors.ts';

const CONFIDENCE = { high: 'Strong match', medium: 'Partial match', low: 'Possible match' } as const;
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** Each question Muse found, with its matched outcome and a way into practice. Used for the latest paper and saved ones. */
function PaperItems({ result, catalogue, onPick }: { result: AnalysePaperResponse; catalogue: CurriculumCatalogue; onPick: (objectiveId: string) => void }) {
  const objectives = new Map(catalogue.objectives.map((objective) => [objective.id, objective]));
  if (result.items.length === 0) return <p className="field-help">No questions were found. Try a clearer, well-lit photo of one page.</p>;
  return <ul className="m-0 mt-3 grid list-none gap-3 p-0">{result.items.map((item, index) => {
    const objective = item.outcomeId ? objectives.get(item.outcomeId) : undefined;
    return <li key={`${item.label}-${index}`} className="rounded-md border border-line-soft bg-surface p-3">
      <p><strong>Question {item.label}</strong> · {item.summary}</p>
      {objective ? <>
        <p className="flex flex-wrap items-center gap-2"><span className={`badge ${item.confidence === 'high' ? 'badge-official' : 'badge-draft'}`}>{CONFIDENCE[item.confidence]}</span> {objective.gradeOrAgeBand} · {practiceDefinition(objective.id)?.label}</p>
        <p className="text-sm leading-[1.6] text-ink-muted"><SyllabusText text={objective.objectiveText} /></p>
        <p className="field-help">{item.reason}</p>
        <button className="button secondary" onClick={() => onPick(objective.id)}>Practise this outcome<span className="sr-only"> for {objective.gradeOrAgeBand}: {practiceDefinition(objective.id)?.label} (question {item.label})</span></button>
      </> : <p className="field-help">No matching outcome with practice ready yet. {item.reason}</p>}
    </li>;
  })}</ul>;
}

function matchedCount(record: PaperRecord, catalogue: CurriculumCatalogue): number {
  const ids = new Set(catalogue.objectives.map((objective) => objective.id));
  return record.result.items.filter((item) => item.outcomeId && ids.has(item.outcomeId)).length;
}

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).replace(/^data:[^;]+;base64,/, ''));
    reader.onerror = () => reject(new Error('The file could not be read.'));
    reader.readAsDataURL(file);
  });
}

/**
 * The teacher uploads a photo or PDF of an exam page they may use. Muse lists the questions and maps
 * each to a verified outcome; the teacher then builds checked practice for that outcome.
 * Every class is searched: a paper may mix outcomes from several classes.
 */
export function PaperUpload({ catalogue, onPick, demo }: { catalogue: CurriculumCatalogue; onPick: (objectiveId: string) => void; demo: boolean }) {
  const [state, setState] = useState<{ phase: 'idle' | 'working' | 'done' | 'failed'; result?: AnalysePaperResponse; message?: string; fileName?: string; recordId?: string }>({ phase: 'idle' });
  const controller = useRef<AbortController | null>(null);
  const [history, setHistory] = useState<PaperRecord[]>(loadPaperHistory);
  const [historyNote, setHistoryNote] = useState('');
  // Always from the current list, so a paper removed while another was being read stays removed. Saving twice is harmless.
  const keep = (change: (current: PaperRecord[]) => PaperRecord[]) => setHistory((current) => {
    const next = change(current).slice(0, PAPER_HISTORY_LIMIT);
    setHistoryNote(savePaperHistory(next) ? '' : 'This browser is not saving papers. They show until you leave the page.');
    return next;
  });

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!(PAPER_MEDIA_TYPES as readonly string[]).includes(file.type)) { setState({ phase: 'failed', message: 'Choose a photo (JPEG, PNG or WebP) or a PDF.' }); return; }
    controller.current?.abort(); const current = new AbortController(); controller.current = current;
    setState({ phase: 'working', fileName: file.name });
    try {
      const data = await readBase64(file);
      if (data.length > MAX_PAPER_BASE64_LENGTH) { setState({ phase: 'failed', message: 'The file is too large. Use a photo under 6 MB or a shorter PDF.' }); return; }
      const result = await analysePaper({ file: { name: file.name.slice(0, 120), mediaType: file.type as typeof PAPER_MEDIA_TYPES[number], data }, grade: null, provider: demo ? 'mock' : 'meta' }, current.signal);
      // Newest first, opened, so the result shows once: in the list. Only the file name, date and matches are kept, never the page.
      const record = { id: crypto.randomUUID(), fileName: file.name.slice(0, 120), checkedAt: new Date().toISOString(), result };
      keep((current) => [record, ...current]);
      setState({ phase: 'done', result, fileName: file.name, recordId: record.id });
    } catch (error) {
      if (current.signal.aborted) return;
      const friendly = describeError(error);
      setState({ phase: 'failed', message: `${friendly.title}. ${friendly.detail}` });
    }
  };

  // Always open: starting from a past paper is a main route into practice, not a hidden extra.
  return <section id="past-paper" aria-labelledby="past-paper-heading" className="paper-upload mt-4 scroll-mt-24 rounded-control border border-muse-border bg-muse-tint px-4 py-3">
    <h3 id="past-paper-heading" tabIndex={-1} className="m-0 flex items-center gap-2 font-display text-md text-muse"><IconCamera size={22} aria-hidden="true" />Start from a past paper</h3>
    <p className="m-0 mt-1">{demo ? 'See how Muse matches an exam page to syllabus outcomes.' : 'Photograph an exam page. Muse finds the syllabus outcomes its questions test, and you can practise any of them.'}</p>
    {demo ? <p className="field-help mt-2">Demo mode: the file you choose is not sent to Muse and is not read; you see a fixed example. Do not upload learners' work or names.</p>
      : <p className="field-help mt-2">Use pages you may share, such as your school's own test. Do not upload learners' work or names. Muse reads the page and does not store it.</p>}
    <label className="button secondary relative my-2 inline-flex cursor-pointer" aria-busy={state.phase === 'working'}>
      <BusyButtonLabel busy={state.phase === 'working'} pending={demo ? 'Preparing demo example…' : 'Reading the paper…'}>Choose a photo or PDF</BusyButtonLabel>
      <input type="file" accept={PAPER_MEDIA_TYPES.join(',')} className="sr-only" disabled={state.phase === 'working'} onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ''; }} />
    </label>
    {state.phase === 'working' && <p className="generating" role="status"><span className="spinner" aria-hidden="true" />{demo ? `Preparing the demo example for ${state.fileName ?? 'the file'}.` : `Muse is reading ${state.fileName ?? 'the file'}. This can take up to a minute.`}</p>}
    {state.phase === 'failed' && <p className="message message-error" role="alert">{state.message}</p>}
    {state.phase === 'done' && state.result && <p role="status" className={`message ${state.result.demo ? 'message-info' : 'message-success'} mt-2`}>{state.result.demo
      ? 'Demo mode: the page was not read. The questions below are a fixed example. In AI mode, Muse reads the page.'
      : `Muse read ${state.fileName ?? 'the page'} and found ${state.result.items.length} ${state.result.items.length === 1 ? 'question' : 'questions'}. They are listed below.`}</p>}
    {history.length > 0 && <section aria-labelledby="paper-history-heading" className="mt-4 border-t border-muse-border pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id="paper-history-heading" className="m-0 font-display text-base">Papers you have checked ({history.length})</h4>
        <button type="button" className="button quiet" onClick={() => keep(() => [])}>Clear all</button>
      </div>
      <p className="field-help m-0">Saved on this device only: the file name, date and Muse's matches. The page itself is not kept. The last {PAPER_HISTORY_LIMIT} papers are listed.</p>
      {historyNote && <p className="message message-warn mt-2">{historyNote}</p>}
      <ul className="m-0 mt-2 grid list-none gap-2 p-0">{history.map((record) => <li key={record.id}>
        <details className="rounded-control border border-line-soft bg-surface px-3 open:pb-3" open={record.id === state.recordId || undefined}>
          <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 py-2">
            <strong className="min-w-0 break-words">{record.fileName}</strong>
            <span className="text-sm text-ink-muted">{DATE.format(new Date(record.checkedAt))} · {record.result.items.length} {record.result.items.length === 1 ? 'question' : 'questions'}, {matchedCount(record, catalogue)} with practice</span>
            {record.result.demo && <span className="badge badge-demo">Demo example</span>}
          </summary>
          <PaperItems result={record.result} catalogue={catalogue} onPick={onPick} />
          <button type="button" className="button quiet mt-2" onClick={() => keep((current) => current.filter((item) => item.id !== record.id))}>Remove<span className="sr-only"> {record.fileName}</span></button>
        </details>
      </li>)}</ul>
    </section>}
  </section>;
}
