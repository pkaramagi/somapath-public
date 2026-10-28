import { useEffect, useReducer, useRef, useState } from 'react';
import { TermTestResponseSchema, type TermTest, type TermTestBlueprint, type TermTestRequest, type TermTestSettings } from '@somapath/shared';
import { buildTermTest } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';

interface Draft { test: TermTest; blueprint: TermTestBlueprint; settings: TermTestSettings; dirty: boolean }
type State = { phase: 'empty' } | { phase: 'ready'; draft: Draft } | { phase: 'working'; kept: Draft | null } | { phase: 'failed'; kept: Draft | null; error: string };
type Action = { type: 'start' } | { type: 'received'; test: TermTest } | { type: 'failed'; error: string } | { type: 'cancel' }
  | { type: 'edit'; blueprint: TermTestBlueprint };
const STORAGE = 'somapath.term-test.v1';
function current(state: State): Draft | null { return state.phase === 'ready' ? state.draft : state.phase === 'empty' ? null : state.kept; }
function reducer(state: State, action: Action): State {
  const draft = current(state);
  switch (action.type) {
    case 'start': return { phase: 'working', kept: draft };
    case 'received': return { phase: 'ready', draft: { test: action.test, blueprint: action.test.blueprint, settings: action.test.settings, dirty: false } };
    case 'failed': return { phase: 'failed', kept: draft, error: action.error };
    case 'cancel': return draft ? { phase: 'ready', draft } : { phase: 'empty' };
    case 'edit': return draft ? { phase: 'ready', draft: { ...draft, blueprint: action.blueprint, settings: { ...draft.settings, itemCount: action.blueprint.items.length }, dirty: true } } : state;
  }
}
function initial(): State {
  try {
    const parsed = TermTestResponseSchema.safeParse(JSON.parse(sessionStorage.getItem(STORAGE) ?? 'null'));
    if (parsed.success) return { phase: 'ready', draft: { test: parsed.data, blueprint: parsed.data.blueprint, settings: parsed.data.settings, dirty: parsed.data.planningLabel === 'Teacher-edited blueprint' } };
  } catch { /* The editor still works if this browser blocks storage. */ }
  return { phase: 'empty' };
}
export function useTermTest() {
  const [state, dispatch] = useReducer(reducer, undefined, initial);
  const [offered, setOffered] = useState<TermTest | null>(null);
  const controller = useRef<AbortController | null>(null);
  const draft = current(state);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (!draft) return;
    try { sessionStorage.setItem(STORAGE, JSON.stringify({ ...draft.test, blueprint: draft.blueprint, settings: draft.settings,
      ...(draft.dirty ? { planningLabel: 'Teacher-edited blueprint' } : {}) })); }
    catch { /* The beforeunload guard protects edits when storage fails. */ }
  }, [draft]);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (draft?.dirty) event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [draft?.dirty]);
  async function generate(request: TermTestRequest): Promise<boolean> {
    controller.current?.abort(); const active = new AbortController(); controller.current = active;
    dispatch({ type: 'start' }); setOffered(null);
    try {
      const test = await buildTermTest(request, active.signal);
      if (active.signal.aborted) return false;
      if (test.planningLabel === 'Prepared blueprint') { setOffered(test); dispatch({ type: 'cancel' }); return false; }
      dispatch({ type: 'received', test }); return true;
    } catch (error) {
      if (!active.signal.aborted) { const friendly = describeError(error); dispatch({ type: 'failed', error: `${friendly.title}. ${friendly.detail}` }); }
      return false;
    }
  }
  return { state, draft, offered, busy: state.phase === 'working', generate,
    acceptPrepared: () => { if (offered) { dispatch({ type: 'received', test: offered }); setOffered(null); } },
    edit: (blueprint: TermTestBlueprint) => dispatch({ type: 'edit', blueprint }),
    cancel: () => { controller.current?.abort(); dispatch({ type: 'cancel' }); } };
}
