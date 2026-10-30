import { useEffect, useReducer, useRef, useState } from 'react';
import { TermPlanResponseSchema, type PlanTermRequest, type TermPlan, type TermPlanResponse } from '@somapath/shared';
import { planTerm } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';

type State = { phase: 'idle' | 'loading' | 'ready' | 'failed'; draft: TermPlanResponse | null; error: string | null; edited: boolean; offered: TermPlanResponse | null };
type Action = { type: 'loading' } | { type: 'received'; draft: TermPlanResponse } | { type: 'failed'; error: string }
  | { type: 'edit'; plan: TermPlan } | { type: 'accept' } | { type: 'cancel' };
const KEY = 'somapath.term-plan.v1';
function initial(): State {
  let draft: TermPlanResponse | null = null;
  let edited = false;
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (typeof stored === 'object' && stored !== null && 'draft' in stored && 'edited' in stored) {
      const parsed = TermPlanResponseSchema.safeParse(stored.draft);
      if (parsed.success) { draft = parsed.data; edited = stored.edited === true; }
    }
  }
  catch { /* Storage can be unavailable; editing still works for this visit. */ }
  return { phase: draft ? 'ready' : 'idle', draft, error: null, edited, offered: null };
}
function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'loading': return { ...state, phase: 'loading', error: null };
    case 'received': return action.draft.label === 'Prepared plan' ? { ...state, phase: 'ready', error: null, offered: action.draft }
      : { phase: 'ready', draft: action.draft, error: null, edited: false, offered: null };
    case 'failed': return { ...state, phase: 'failed', error: action.error };
    case 'cancel': return { ...state, phase: state.draft ? 'ready' : 'idle' };
    case 'accept': return state.offered ? { ...state, draft: state.offered, offered: null, edited: false } : state;
    case 'edit': return state.draft ? { ...state, draft: { ...state.draft, plan: action.plan }, edited: true } : state;
  }
}

export function useTermPlan() {
  const [state, dispatch] = useReducer(reducer, undefined, initial);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!state.draft) return;
    try { sessionStorage.setItem(KEY, JSON.stringify({ draft: state.draft, edited: state.edited })); }
    catch { queueMicrotask(() => setStorageAvailable(false)); }
  }, [state.draft, state.edited]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (state.edited) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state.edited]);
  async function generate(settings: PlanTermRequest) {
    controller.current?.abort();
    const current = new AbortController(); controller.current = current;
    dispatch({ type: 'loading' });
    try {
      const draft = await planTerm(settings, current.signal);
      if (!current.signal.aborted) { dispatch({ type: 'received', draft }); return draft.label !== 'Prepared plan'; }
    }
    catch (error) { if (!current.signal.aborted) { const friendly = describeError(error); dispatch({ type: 'failed', error: `${friendly.title}. ${friendly.detail}` }); } }
    return false;
  }
  return { state, storageAvailable, generate, edit: (plan: TermPlan) => dispatch({ type: 'edit', plan }), accept: () => dispatch({ type: 'accept' }),
    cancel: () => { controller.current?.abort(); dispatch({ type: 'cancel' }); } };
}
