import { WorkbookSchema, type Activity, type Workbook } from '@somapath/shared';
import { z } from 'zod';

export interface ReviewSession {
  phase: 'reviewing';
  workbook: Workbook;
  /** The draft as generated, kept so a teacher can compare or restore an activity. */
  original: Workbook;
  editedIds: string[];
  reviewed: boolean;
  /** True when an edit cleared an earlier review sign-off, so the UI can say why. */
  reviewCleared: boolean;
  dirty: boolean;
  undo: { activity: Activity; wasEdited: boolean } | null;
}
export type Session =
  | { phase: 'choosing' }
  | ReviewSession
  | { phase: 'generating'; kept: ReviewSession | null }
  | { phase: 'failed'; error: unknown; kept: ReviewSession | null };
export type SessionAction =
  | { type: 'generate' }
  | { type: 'generated'; workbook: Workbook }
  | { type: 'failed'; error: unknown }
  | { type: 'cancel' }
  | { type: 'clear' }
  | { type: 'edit'; activity: Activity }
  | { type: 'revert'; activityId: string }
  | { type: 'replace'; activity: Activity; preparedPassages?: string[]; museItems?: string[] }
  | { type: 'undo' }
  | { type: 'review'; reviewed: boolean };

export function currentReview(session: Session): ReviewSession | null {
  if (session.phase === 'reviewing') return session;
  return session.phase === 'choosing' ? null : session.kept;
}

function withActivity(workbook: Workbook, activity: Activity): Workbook {
  return { ...workbook, activities: workbook.activities.map((current) => current.id === activity.id ? activity : current) };
}
/** Any change to content needs a fresh review before export. */
function changed(kept: ReviewSession, workbook: Workbook, editedIds: string[], extra: Partial<ReviewSession> = {}): ReviewSession {
  return { ...kept, ...extra, workbook, editedIds, reviewed: false, reviewCleared: kept.reviewed || kept.reviewCleared, dirty: true };
}

export function sessionReducer(state: Session, action: SessionAction): Session {
  const kept = currentReview(state);
  switch (action.type) {
    case 'clear': return { phase: 'choosing' };
    case 'generate': return { phase: 'generating', kept };
    case 'generated': return { phase: 'reviewing', workbook: action.workbook, original: action.workbook, editedIds: [], reviewed: false, reviewCleared: false, dirty: false, undo: null };
    case 'failed': return { phase: 'failed', error: action.error, kept };
    case 'cancel': return kept ?? { phase: 'choosing' };
    case 'review': return kept ? { ...kept, reviewed: action.reviewed, reviewCleared: action.reviewed ? false : kept.reviewCleared } : state;
    case 'edit': return kept ? changed(kept, withActivity(kept.workbook, action.activity), [...new Set([...kept.editedIds, action.activity.id])]) : state;
    case 'revert': {
      const original = kept?.original.activities.find((activity) => activity.id === action.activityId);
      return kept && original ? changed(kept, withActivity(kept.workbook, original), kept.editedIds.filter((id) => id !== action.activityId)) : state;
    }
    case 'replace': {
      const previous = kept?.workbook.activities.find((activity) => activity.id === action.activity.id);
      if (!kept || !previous) return state;
      // The replaced section's passages take the new section's labels; other sections keep theirs.
      const ids = new Set([previous.id, ...previous.questions.map((question) => question.id)]);
      const prepared = [...(kept.workbook.preparedPassages ?? []).filter((id) => !ids.has(id)), ...(action.preparedPassages ?? [])];
      const muse = [...(kept.workbook.museItems ?? []).filter((id) => id !== previous.id), ...(action.museItems ?? [])];
      const { preparedPassages: _old, museItems: _oldMuse, ...base } = withActivity(kept.workbook, action.activity);
      return changed(kept, { ...base, ...(prepared.length ? { preparedPassages: prepared } : {}), ...(muse.length ? { museItems: muse } : {}) }, kept.editedIds.filter((id) => id !== previous.id), {
        original: withActivity(kept.original, action.activity),
        undo: { activity: previous, wasEdited: kept.editedIds.includes(previous.id) },
      });
    }
    case 'undo': {
      if (!kept?.undo) return state;
      const { activity, wasEdited } = kept.undo;
      return changed(kept, withActivity(kept.workbook, activity), wasEdited ? [...new Set([...kept.editedIds, activity.id])] : kept.editedIds.filter((id) => id !== activity.id), { undo: null });
    }
  }
}

const SavedSessionSchema = z.strictObject({ workbook: WorkbookSchema, original: WorkbookSchema, editedIds: z.array(z.string()), reviewed: z.boolean() });
/** Versioned: drafts saved before the section redesign do not load into the new editor. */
export const STORAGE_KEY = 'somapath-s1-workbook-v2';

export function loadSavedSession(): ReviewSession | null {
  try {
    const parsed = SavedSessionSchema.safeParse(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as unknown);
    return parsed.success ? { phase: 'reviewing', ...parsed.data, reviewCleared: false, dirty: parsed.data.editedIds.length > 0, undo: null } : null;
  } catch { return null; }
}

export function saveSession(session: ReviewSession | null): boolean {
  try {
    if (!session) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify({ workbook: session.workbook, original: session.original, editedIds: session.editedIds, reviewed: session.reviewed }));
    return true;
  } catch { return false; }
}
