import { WorkbookSchema, type Activity, type Workbook } from '@somapath/shared';
import { z } from 'zod';

export interface ReviewSession {
  phase: 'reviewing'; workbook: Workbook; editedIds: string[]; reviewed: boolean; dirty: boolean;
  undo: { activity: Activity; wasEdited: boolean } | null;
}
export type Session =
  | { phase: 'choosing' }
  | ReviewSession
  | { phase: 'generating'; kept: ReviewSession | null }
  | { phase: 'failed'; message: string; kept: ReviewSession | null };
type Action =
  | { type: 'generate' }
  | { type: 'generated'; workbook: Workbook }
  | { type: 'failed'; message: string }
  | { type: 'cancel' }
  | { type: 'clear' }
  | { type: 'restore'; session: ReviewSession }
  | { type: 'edit'; activity: Activity }
  | { type: 'replace'; activity: Activity; targetId: string }
  | { type: 'undo' }
  | { type: 'review'; reviewed: boolean };

export function currentReview(session: Session): ReviewSession | null {
  if (session.phase === 'reviewing') return session;
  return session.phase === 'choosing' ? null : session.kept;
}

export function sessionReducer(state: Session, action: Action): Session {
  const kept = currentReview(state);
  switch (action.type) {
    case 'clear': return { phase: 'choosing' };
    case 'generate': return { phase: 'generating', kept };
    case 'generated': return { phase: 'reviewing', workbook: action.workbook, editedIds: [], reviewed: false, dirty: false, undo: null };
    case 'failed': return { phase: 'failed', message: action.message, kept };
    case 'cancel': return kept ?? { phase: 'choosing' };
    case 'restore': return action.session;
    case 'review': return kept ? { ...kept, reviewed: action.reviewed } : state;
    case 'edit': return kept ? {
      ...kept, workbook: { ...kept.workbook, activities: kept.workbook.activities.map((activity) => activity.id === action.activity.id ? action.activity : activity) },
      reviewed: false, dirty: true, editedIds: [...new Set([...kept.editedIds, action.activity.id])],
    } : state;
    case 'replace': {
      const original = kept?.workbook.activities.find((activity) => activity.id === action.targetId);
      if (!kept || !original) return state;
      const replacement = { ...action.activity, id: original.id,
        questions: action.activity.questions.map((question, index) => ({ ...question, id: `${original.id}-q${index + 1}` })) };
      return { ...kept, reviewed: false, dirty: true,
        workbook: { ...kept.workbook, activities: kept.workbook.activities.map((activity) => activity.id === original.id ? replacement : activity) },
        undo: { activity: original, wasEdited: kept.editedIds.includes(original.id) },
        editedIds: kept.editedIds.filter((id) => id !== original.id),
      };
    }
    case 'undo': {
      if (!kept?.undo) return state;
      const previous = kept.undo;
      return { ...kept, reviewed: false, dirty: true, undo: null,
        workbook: { ...kept.workbook, activities: kept.workbook.activities.map((activity) => activity.id === previous.activity.id ? previous.activity : activity) },
        editedIds: previous.wasEdited ? [...new Set([...kept.editedIds, previous.activity.id])] : kept.editedIds.filter((id) => id !== previous.activity.id),
      };
    }
  }
}

const SavedSessionSchema = z.strictObject({ workbook: WorkbookSchema, editedIds: z.array(z.string()), reviewed: z.boolean() });
const STORAGE_KEY = 'somapath-s1-session-v1';

export function loadSavedSession(): ReviewSession | null {
  try {
    const raw: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null');
    const parsed = SavedSessionSchema.safeParse(raw);
    return parsed.success ? { phase: 'reviewing', ...parsed.data, dirty: parsed.data.editedIds.length > 0, undo: null } : null;
  } catch { return null; }
}

export function saveSession(session: ReviewSession | null): boolean {
  try {
    if (!session) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ workbook: session.workbook, editedIds: session.editedIds, reviewed: session.reviewed }));
    return true;
  } catch { return false; }
}
