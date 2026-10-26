import { useEffect, useReducer, useRef, useState } from 'react';
import { checkWorkbook, workbookFilename, type Activity, type Difficulty, type ExportKind } from '@somapath/shared';
import { downloadBlob, exportPdf, generateDraft, RequestError } from '../../lib/api/index.ts';
import { currentReview, loadSavedSession, saveSession, sessionReducer, type Session } from './session.ts';
import { useModelProvider } from './useModelProvider.ts';

const DEFAULT_OBJECTIVE = 'UG-LS-MATH-2019-S1-T1-NB-002';
export function useWorkbookStudio() {
  const modelProvider = useModelProvider();
  const [session, dispatch] = useReducer(sessionReducer, undefined, (): Session => loadSavedSession() ?? { phase: 'choosing' });
  const review = currentReview(session);
  const [objectiveId, setObjectiveId] = useState(() => review?.workbook.objectiveId ?? DEFAULT_OBJECTIVE);
  const [activityCount, setActivityCount] = useState(review?.workbook.activities.length ?? 2);
  const [difficulty, setDifficulty] = useState<Difficulty>(review?.workbook.difficulty ?? 'medium');
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null);
  const [exportingKind, setExportingKind] = useState<ExportKind | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [retryAt, setRetryAt] = useState(0);
  const [clock, setClock] = useState(0);
  const generation = useRef<AbortController | null>(null);
  const regeneration = useRef<AbortController | null>(null);
  const exporting = useRef<AbortController | null>(null);
  const variation = useRef(0);
  const issues = review ? checkWorkbook(review.workbook, objectiveId) : [];
  const errors = issues.filter((issue) => issue.severity === 'error');
  const busy = session.phase === 'generating' || exportingKind !== null;
  const retryInSeconds = Math.max(0, Math.ceil((retryAt - clock) / 1000));

  useEffect(() => {
    const saved = saveSession(review);
    if (!saved) queueMicrotask(() => setStorageAvailable(false));
  }, [review]);
  useEffect(() => {
    if (retryAt === 0) return;
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (review?.dirty && !review.reviewed) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [review]);
  useEffect(() => () => { generation.current?.abort(); regeneration.current?.abort(); exporting.current?.abort(); }, []);

  function chooseObjective(id: string) {
    if (review && !window.confirm('Start a different learning outcome? This replaces the current draft on this device.')) return false;
    regeneration.current?.abort();
    setRegeneratingId(null); setObjectiveId(id); dispatch({ type: 'clear' }); setNotice(null);
    return true;
  }

  async function generate() {
    if (retryInSeconds > 0) return;
    if (review?.dirty && !window.confirm('Generate a new draft? Your edits will be replaced when the new draft is ready.')) return;
    const controller = new AbortController(); generation.current = controller;
    dispatch({ type: 'generate' }); setNotice(null);
    try {
      const result = await generateDraft({ objectiveId, activityCount, difficulty, audience: 'teacher', language: 'en' }, controller.signal);
      if (!controller.signal.aborted) dispatch({ type: 'generated', workbook: result.workbook });
    } catch (error) {
      if (error instanceof RequestError && error.retryAfterSeconds > 0) { setClock(Date.now()); setRetryAt(Date.now() + error.retryAfterSeconds * 1000); }
      if (!controller.signal.aborted) dispatch({ type: 'failed', message: error instanceof Error ? error.message : 'The draft could not be generated.' });
    }
  }

  async function regenerate(activity: Activity) {
    if (retryInSeconds > 0) return;
    if (modelProvider.state.status !== 'ready' || modelProvider.state.provider !== review?.workbook.provider) {
      setNotice('The generation mode has changed or could not be checked. Generate a new draft to use the current mode. Your edits are safe.');
      return;
    }
    const controller = new AbortController(); regeneration.current = controller;
    setRegeneratingId(activity.id); setNotice(null); variation.current = variation.current % 90 + 7;
    try {
      const result = await generateDraft({ objectiveId, activityCount: 1, difficulty, audience: 'teacher', language: 'en', variation: variation.current, ...(activity.format ? { activityFormat: activity.format } : {}) }, controller.signal);
      if (result.workbook.provider !== review?.workbook.provider) throw new Error('The generation mode changed. Generate a new draft to use it. Your edits are safe.');
      const replacement = result.workbook.activities[0];
      if (!controller.signal.aborted && replacement) dispatch({ type: 'replace', activity: replacement, targetId: activity.id });
    } catch (error) {
      if (error instanceof RequestError && error.retryAfterSeconds > 0) { setClock(Date.now()); setRetryAt(Date.now() + error.retryAfterSeconds * 1000); }
      if (!controller.signal.aborted) setNotice(error instanceof Error ? error.message : 'The activity could not be regenerated. Your edits are safe.');
    } finally { if (!controller.signal.aborted) setRegeneratingId(null); }
  }

  async function download(kind: ExportKind) {
    if (!review?.reviewed || errors.length > 0) return;
    const controller = new AbortController(); exporting.current = controller; setExportingKind(kind); setNotice(null);
    try {
      const blob = await exportPdf(review.workbook, kind, controller.signal);
      downloadBlob(blob, workbookFilename(review.workbook.title, kind));
      setNotice(kind === 'student' ? 'Student workbook downloaded.' : 'Answer key downloaded.');
    } catch (error) {
      if (!controller.signal.aborted) setNotice(error instanceof Error ? error.message : 'The download failed. Your edits are safe.');
    } finally { setExportingKind(null); }
  }

  return {
    modelProvider,
    session, review, objectiveId, activityCount, difficulty, issues, errors, busy, notice, retryInSeconds,
    storageAvailable, regeneratingId, exportingKind, dispatch, chooseObjective, setActivityCount,
    setDifficulty, generate, regenerate, download,
    cancel: () => { generation.current?.abort(); dispatch({ type: 'cancel' }); },
  };
}
