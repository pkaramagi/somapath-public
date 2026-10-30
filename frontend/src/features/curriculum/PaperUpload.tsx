import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { SyllabusText } from '../../components/SyllabusText.tsx';
import { useRef, useState } from 'react';
import { IconCamera } from '@tabler/icons-react';
import { MAX_PAPER_BASE64_LENGTH, PAPER_MEDIA_TYPES, practiceDefinition, type AnalysePaperResponse, type CurriculumCatalogue } from '@somapath/shared';
import { analysePaper } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';

const CONFIDENCE = { high: 'Strong match', medium: 'Partial match', low: 'Possible match' } as const;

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
  const [state, setState] = useState<{ phase: 'idle' | 'working' | 'done' | 'failed'; result?: AnalysePaperResponse; message?: string; fileName?: string }>({ phase: 'idle' });
  const controller = useRef<AbortController | null>(null);
  const objectives = new Map(catalogue.objectives.map((objective) => [objective.id, objective]));

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (!(PAPER_MEDIA_TYPES as readonly string[]).includes(file.type)) { setState({ phase: 'failed', message: 'Choose a photo (JPEG, PNG or WebP) or a PDF.' }); return; }
    controller.current?.abort(); const current = new AbortController(); controller.current = current;
    setState({ phase: 'working', fileName: file.name });
    try {
      const data = await readBase64(file);
      if (data.length > MAX_PAPER_BASE64_LENGTH) { setState({ phase: 'failed', message: 'The file is too large. Use a photo under 6 MB or a shorter PDF.' }); return; }
      const result = await analysePaper({ file: { name: file.name.slice(0, 120), mediaType: file.type as typeof PAPER_MEDIA_TYPES[number], data }, grade: null, provider: demo ? 'mock' : 'meta' }, current.signal);
      setState({ phase: 'done', result, fileName: file.name });
    } catch (error) {
      if (current.signal.aborted) return;
      const friendly = describeError(error);
      setState({ phase: 'failed', message: `${friendly.title}. ${friendly.detail}` });
    }
  };

  return <details className="paper-upload mt-4 rounded-control border border-muse-border bg-muse-tint px-4 py-2 open:pb-4">
    <summary className="flex min-h-11 cursor-pointer flex-wrap items-center gap-x-3 gap-y-1"><IconCamera size={20} className="text-muse" aria-hidden="true" /><strong className="font-display text-muse">Start from a past paper</strong> <span className="field-help">{demo ? 'See how Muse matches an exam page to outcomes.' : 'Snap an exam page; Muse finds the outcomes.'}</span></summary>
    {demo ? <p className="field-help mt-2">Demo mode: the file you choose is not sent to Muse and is not read; you see a fixed example. Do not upload learners' work or names.</p>
      : <p className="field-help mt-2">Use pages you may share, such as your school's own test. Do not upload learners' work or names. Muse reads the page and does not store it.</p>}
    <label className="button secondary relative my-2 inline-flex cursor-pointer" aria-busy={state.phase === 'working'}>
      <BusyButtonLabel busy={state.phase === 'working'} pending={demo ? 'Preparing demo example…' : 'Reading the paper…'}>Choose a photo or PDF</BusyButtonLabel>
      <input type="file" accept={PAPER_MEDIA_TYPES.join(',')} className="sr-only" disabled={state.phase === 'working'} onChange={(event) => { void upload(event.target.files?.[0]); event.target.value = ''; }} />
    </label>
    {state.phase === 'working' && <p className="generating" role="status"><span className="spinner" aria-hidden="true" />{demo ? `Preparing the demo example for ${state.fileName ?? 'the file'}.` : `Muse is reading ${state.fileName ?? 'the file'}. This can take up to a minute.`}</p>}
    {state.phase === 'failed' && <p className="message message-error" role="alert">{state.message}</p>}
    {state.phase === 'done' && state.result && <div role="status">
      {state.result.demo && <p className="message message-info">Demo mode: the page was not read. These rows are a fixed example. In AI mode, Muse reads the page.</p>}
      {state.result.items.length === 0 ? <p className="field-help">No questions were found. Try a clearer, well-lit photo of one page.</p>
        : <ul className="m-0 mt-3 grid list-none gap-3 p-0">{state.result.items.map((item, index) => {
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
        })}</ul>}
    </div>}
  </details>;
}
