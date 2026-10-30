import { useEffect, useReducer, useRef, useState } from 'react';
import {
  checkWorkbook, DEFAULT_SECTION_PLAN, workbookFilename,
  type Activity, type Difficulty, type ExportKind, type GenerateWorkbookRequest, type SectionPlan, type Workbook,
} from '@somapath/shared';
import { downloadBlob, exportPdf, generateDraft, RequestError } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import { currentReview, loadSavedSession, saveSession, sessionReducer, type Session } from './session.ts';
import { useModelProvider } from './useModelProvider.ts';
import { useNotify } from '../../lib/notifications.ts';
import { isSampleLesson, SAMPLE_LESSON } from '../../lib/sample-lesson.ts';
import { usePrintSettings } from '../../lib/print-settings.ts';

const DEFAULT_OBJECTIVE = 'UG-LS-MATH-2019-S1-T1-NB-002';
type Confirm = (options: { title: string; body: string; confirmLabel: string }) => Promise<boolean>;
export type ExportStatus = { kind: ExportKind; state: 'working' | 'done' | 'failed'; message: string };

/** The section plan that produced a workbook, so one activity can be regenerated in place. */
function planOf(workbook: Workbook): SectionPlan {
  const count = (section: Activity['section']) => workbook.activities.filter((activity) => activity.section === section);
  return {
    guided: count('guided')[0]?.questions.length ?? 0,
    short: count('short')[0]?.questions.length ?? 0,
    extended: count('extended').length,
    integration: count('integration').length > 0,
  };
}

export function useWorkbookStudio(confirm: Confirm) {
  const notify = useNotify();
  const { branding } = usePrintSettings();
  const modelProvider = useModelProvider();
  const [session, dispatch] = useReducer(sessionReducer, undefined, (): Session => loadSavedSession() ?? { phase: 'choosing' });
  const review = currentReview(session);
  const savedWorkbookId = useRef(review?.workbook.id);
  const [sample] = useState(() => isSampleLesson(window.location.search));
  const [objectiveId, setObjectiveId] = useState(() => sample ? SAMPLE_LESSON.objectiveId : review?.workbook.objectiveId ?? DEFAULT_OBJECTIVE);
  const [sections, setSections] = useState<SectionPlan>(() => !sample && review ? planOf(review.workbook) : DEFAULT_SECTION_PLAN);
  const [difficulty, setDifficulty] = useState<Difficulty>(() => !sample && review ? review.workbook.difficulty : 'medium');
  const [localContext, setLocalContext] = useState('');
  const [regenerating, setRegenerating] = useState<{ id: string; error: string | null } | null>(null);
  const [exportStatus, setExportStatus] = useState<ExportStatus | null>(null);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [retryAt, setRetryAt] = useState(0);
  const [clock, setClock] = useState(0);
  const generation = useRef<AbortController | null>(null);
  const regeneration = useRef<AbortController | null>(null);
  const exporting = useRef<AbortController | null>(null);
  const variation = useRef(0);
  const issues = review ? checkWorkbook(review.workbook, review.workbook.objectiveId) : [];
  const errors = issues.filter((issue) => issue.severity === 'error');
  const warnings = issues.filter((issue) => issue.severity === 'warning');
  const printBlocked = !review ? 'Generate a draft first.'
    : errors.length > 0 ? `Fix ${errors.length} ${errors.length === 1 ? 'item' : 'items'} in Check first.`
      : review.muse?.status === 'writing' ? 'Wait for Muse to finish, or choose Keep prepared wording in Check.' : null;
  const retryInSeconds = Math.max(0, Math.ceil((retryAt - clock) / 1000));

  useEffect(() => {
    const saved = saveSession(review);
    if (!saved) queueMicrotask(() => setStorageAvailable(false));
    if (saved && review && review.muse?.status !== 'writing' && savedWorkbookId.current !== review.workbook.id) {
      savedWorkbookId.current = review.workbook.id;
      notify('Draft saved on this device.');
    }
  }, [review, notify]);
  useEffect(() => {
    if (retryAt === 0) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (review?.dirty && !storageAvailable) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [review, storageAvailable]);
  useEffect(() => () => { generation.current?.abort(); regeneration.current?.abort(); exporting.current?.abort(); }, []);

  function noteRetry(error: unknown) {
    if (error instanceof RequestError && error.retryAfterSeconds > 0) { setClock(Date.now()); setRetryAt(Date.now() + error.retryAfterSeconds * 1000); }
  }
  function nextVariation() {
    variation.current = (variation.current + 29 + Math.floor(Math.random() * 40)) % 101;
    return variation.current;
  }

  /** Returns true when a new draft arrived. */
  async function generate(chosenObjectiveId = objectiveId): Promise<boolean> {
    if (retryInSeconds > 0) return false;
    if (review?.dirty && !await confirm({ title: 'Replace your edited draft?', body: 'The new draft replaces your current one, including your edits. Download the PDFs first if you want to keep it.', confirmLabel: 'Generate new draft' })) return false;
    generation.current?.abort();
    const controller = new AbortController(); generation.current = controller;
    dispatch({ type: 'generate' }); setExportStatus(null);
    const provider = modelProvider.state.status === 'ready' ? modelProvider.state.provider : undefined;
    const body: GenerateWorkbookRequest = { objectiveId: chosenObjectiveId, sections, difficulty, audience: 'teacher', language: 'en', variation: nextVariation(),
      ...(provider ? { provider } : {}), ...(localContext.trim().length >= 3 ? { localContext: localContext.trim().slice(0, 160) } : {}) };
    try {
      if (provider === 'meta') {
        // The checked prepared draft shows at once; Muse's wording replaces it card by card as it passes the checks.
        const prepared = await generateDraft({ ...body, stage: 'prepared' }, controller.signal);
        if (controller.signal.aborted) return false;
        dispatch({ type: 'generated', workbook: prepared.workbook, museWriting: true });
        void writeWithMuse(body, controller);
        return true;
      }
      const result = await generateDraft(body, controller.signal);
      if (controller.signal.aborted) return false;
      dispatch({ type: 'generated', workbook: result.workbook });
      return true;
    } catch (error) {
      noteRetry(error);
      if (!controller.signal.aborted) dispatch({ type: 'failed', error });
      return false;
    }
  }

  /** The second stage of an AI draft. A failure keeps the prepared draft, which is already on screen and labelled. */
  async function writeWithMuse(body: GenerateWorkbookRequest, controller: AbortController) {
    try {
      const result = await generateDraft(body, controller.signal);
      if (controller.signal.aborted) return;
      dispatch({ type: 'upgraded', workbook: result.workbook });
    } catch (error) {
      noteRetry(error);
      if (controller.signal.aborted) { dispatch({ type: 'museFailed', message: 'Muse was stopped. The prepared, checked draft is kept.' }); return; }
      const friendly = describeError(error);
      dispatch({ type: 'museFailed', message: `${friendly.title}. ${friendly.detail}` });
    }
  }

  async function regenerate(activity: Activity, adjust?: 'easier' | 'harder') {
    if (retryInSeconds > 0 || !review) return;
    if (review.muse?.status === 'writing') { setRegenerating({ id: activity.id, error: 'Muse is still writing this draft. Wait for it to finish, or stop it, before asking for a new version.' }); return; }
    const workbook = review.workbook;
    // A new version uses the draft's own mode, so one draft never mixes demo and AI content.
    if (modelProvider.state.status !== 'ready' || !modelProvider.state.available.includes(workbook.provider)) {
      setRegenerating({ id: activity.id, error: workbook.provider === 'meta' ? 'This draft was made in AI mode, which this server does not offer now. Generate a new draft instead.' : 'The mode this draft was made in is not available now. Generate a new draft instead.' });
      return;
    }
    const controller = new AbortController(); regeneration.current = controller;
    setRegenerating({ id: activity.id, error: null });
    try {
      const result = await generateDraft({ objectiveId: workbook.objectiveId, sections: planOf(workbook), difficulty: workbook.difficulty,
        audience: 'teacher', language: 'en', variation: nextVariation(), focus: activity.id, ...(adjust ? { adjust } : {}), provider: workbook.provider }, controller.signal);
      const replacement = result.workbook.activities[0];
      if (controller.signal.aborted) return;
      if (result.workbook.provider !== workbook.provider || replacement?.id !== activity.id) throw new RequestError('The new version did not match this draft.', 'MODEL_OUTPUT_INVALID');
      dispatch({ type: 'replace', activity: replacement, ...(result.workbook.preparedPassages ? { preparedPassages: result.workbook.preparedPassages } : {}),
        ...(result.workbook.museItems ? { museItems: result.workbook.museItems } : {}) });
      setRegenerating(null);
    } catch (error) {
      noteRetry(error);
      if (!controller.signal.aborted) { const friendly = describeError(error); setRegenerating({ id: activity.id, error: `${friendly.title}. ${friendly.detail}` }); }
    }
  }

  async function download(kind: ExportKind) {
    if (!review?.reviewed || printBlocked !== null) return;
    exporting.current?.abort();
    const controller = new AbortController(); exporting.current = controller;
    setExportStatus({ kind, state: 'working', message: kind === 'student' ? 'Preparing the student workbook…' : 'Preparing the answer key…' });
    try {
      const blob = await exportPdf(review.workbook, kind, controller.signal, branding);
      downloadBlob(blob, workbookFilename(review.workbook.title, kind, review.workbook.objectiveId));
      setExportStatus({ kind, state: 'done', message: kind === 'student' ? 'Student workbook downloaded.' : 'Answer key downloaded.' });
      notify(kind === 'student' ? 'Student workbook downloaded.' : 'Answer key downloaded.');
    } catch (error) {
      if (!controller.signal.aborted) { const friendly = describeError(error); setExportStatus({ kind, state: 'failed', message: `${friendly.title}. ${friendly.detail}` }); }
    }
  }

  return {
    modelProvider, session, review, objectiveId, sections, difficulty, issues, errors, warnings, printBlocked, retryInSeconds,
    storageAvailable, regenerating, exportStatus, dispatch,
    localContext, setLocalContext,
    chooseObjective: setObjectiveId, setSections, setDifficulty, generate, regenerate, download,
    dismissRegenerationError: () => setRegenerating(null),
    cancel: () => { generation.current?.abort(); dispatch({ type: 'cancel' }); },
    /** Stops Muse's rewrite and keeps the prepared draft that is already on screen. */
    stopMuse: () => generation.current?.abort(),
  };
}
export type Studio = ReturnType<typeof useWorkbookStudio>;
