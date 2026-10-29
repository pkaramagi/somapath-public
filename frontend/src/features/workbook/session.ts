import { WorkbookSchema, type Activity, type Workbook } from '@somapath/shared';
import { z } from 'zod';

/** In AI mode the prepared draft shows first; this says where Muse's rewrite has got to. Not saved. */
export type MuseStage =
  | { status: 'writing' }
  | { status: 'done'; kept: number; authored: number }
  | { status: 'failed'; message: string };

export interface ReviewSession {
  phase: 'reviewing';
  workbook: Workbook;
  muse?: MuseStage;
  /** The draft as generated, kept so a teacher can compare or restore an activity. */
  original: Workbook;
  editedIds: string[];
  /** Sections the teacher has marked as checked on the Check step. Any change to a section un-checks it. */
  checkedIds: string[];
  reviewed: boolean;
  /** True when an edit cleared an earlier review sign-off, so the UI can say why. */
  reviewCleared: boolean;
  dirty: boolean;
  undo: { activity: Activity; wasEdited: boolean; workbook: Workbook } | null;
}
export type Session =
  | { phase: 'choosing' }
  | ReviewSession
  | { phase: 'generating'; kept: ReviewSession | null }
  | { phase: 'failed'; error: unknown; kept: ReviewSession | null };
export type SessionAction =
  | { type: 'generate' }
  | { type: 'generated'; workbook: Workbook; museWriting?: boolean }
  | { type: 'upgraded'; workbook: Workbook }
  | { type: 'museFailed'; message: string }
  | { type: 'failed'; error: unknown }
  | { type: 'cancel' }
  | { type: 'clear' }
  | { type: 'edit'; activity: Activity }
  | { type: 'revert'; activityId: string }
  | { type: 'replace'; activity: Activity; preparedPassages?: string[]; museItems?: string[] }
  | { type: 'moveQuestion'; activityId: string; questionId: string; direction: -1 | 1 }
  | { type: 'undo' }
  | { type: 'review'; reviewed: boolean }
  | { type: 'check'; activityId: string; checked: boolean };

export function currentReview(session: Session): ReviewSession | null {
  if (session.phase === 'reviewing') return session;
  return session.phase === 'choosing' ? null : session.kept;
}

function withActivity(workbook: Workbook, activity: Activity): Workbook {
  return { ...workbook, activities: workbook.activities.map((current) => current.id === activity.id ? activity : current) };
}
/** Any change to content needs a fresh review before export. */
function changed(kept: ReviewSession, workbook: Workbook, editedIds: string[], extra: Partial<ReviewSession> = {}, touched?: string): ReviewSession {
  const checkedIds = touched ? kept.checkedIds.filter((id) => id !== touched) : kept.checkedIds;
  return { ...kept, ...extra, workbook, editedIds, checkedIds, reviewed: false, reviewCleared: kept.reviewed || kept.reviewCleared, dirty: true };
}

export function sessionReducer(state: Session, action: SessionAction): Session {
  const kept = currentReview(state);
  switch (action.type) {
    case 'clear': return { phase: 'choosing' };
    case 'generate': return { phase: 'generating', kept };
    case 'generated': return { phase: 'reviewing', workbook: action.workbook, original: action.workbook, editedIds: [], checkedIds: [], reviewed: false, reviewCleared: false, dirty: false, undo: null,
      ...(action.museWriting ? { muse: { status: 'writing' } } : {}) };
    case 'upgraded': {
      // Muse's draft replaces the prepared one card by card, except cards the teacher has already edited.
      if (state.phase !== 'reviewing') return state;
      const edited = new Set(state.editedIds);
      const editedPassages = new Set(state.workbook.activities.filter((activity) => edited.has(activity.id)).flatMap((activity) => [activity.id, ...activity.questions.map((question) => question.id)]));
      const keepEdited = (workbook: Workbook, next: Activity) => edited.has(next.id) ? workbook.activities.find((current) => current.id === next.id) ?? next : next;
      const preparedPassages = [
        ...(action.workbook.preparedPassages ?? []).filter((id) => !editedPassages.has(id)),
        ...(state.workbook.preparedPassages ?? []).filter((id) => editedPassages.has(id)),
      ];
      const museItems = (action.workbook.museItems ?? []).filter((id) => !edited.has(id));
      const { preparedPassages: _prepared, museItems: _muse, ...base } = action.workbook;
      const workbook: Workbook = { ...base, activities: action.workbook.activities.map((next) => keepEdited(state.workbook, next)),
        ...(preparedPassages.length ? { preparedPassages } : {}), ...(museItems.length ? { museItems } : {}) };
      // Cards Muse replaced are new to the teacher, so only edited cards keep their tick.
      return { ...state, workbook, original: { ...action.workbook, activities: action.workbook.activities.map((next) => keepEdited(state.original, next)) },
        checkedIds: state.checkedIds.filter((id) => edited.has(id)), reviewed: false, reviewCleared: state.reviewed || state.reviewCleared, undo: null,
        muse: { status: 'done', kept: (action.workbook.preparedPassages ?? []).length, authored: museItems.length } };
    }
    case 'museFailed': return state.phase === 'reviewing' ? { ...state, muse: { status: 'failed', message: action.message } } : state;
    case 'failed': return { phase: 'failed', error: action.error, kept };
    case 'cancel': return kept ?? { phase: 'choosing' };
    case 'review': return kept ? { ...kept, reviewed: action.reviewed, reviewCleared: action.reviewed ? false : kept.reviewCleared } : state;
    case 'check': return kept ? { ...kept, checkedIds: action.checked ? [...new Set([...kept.checkedIds, action.activityId])] : kept.checkedIds.filter((id) => id !== action.activityId) } : state;
    case 'edit': return kept ? changed(kept, withActivity(kept.workbook, action.activity), [...new Set([...kept.editedIds, action.activity.id])], {}, action.activity.id) : state;
    case 'revert': {
      const original = kept?.original.activities.find((activity) => activity.id === action.activityId);
      return kept && original ? changed(kept, withActivity(kept.workbook, original), kept.editedIds.filter((id) => id !== action.activityId), {}, action.activityId) : state;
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
        undo: { activity: previous, wasEdited: kept.editedIds.includes(previous.id), workbook: kept.workbook },
      }, previous.id);
    }
    case 'moveQuestion': {
      const activity = kept?.workbook.activities.find((current) => current.id === action.activityId);
      if (!kept || !activity || (activity.section !== 'guided' && activity.section !== 'short')) return state;
      const from = activity.questions.findIndex((question) => question.id === action.questionId);
      const to = from + action.direction;
      if (from < 0 || to < 0 || to >= activity.questions.length) return state;
      const questions = [...activity.questions];
      const question = questions.splice(from, 1)[0];
      if (!question) return state;
      questions.splice(to, 0, question);
      // The story picture shows the first question's story; a new first question removes it (Undo restores both).
      const { picture: _picture, ...withoutPicture } = activity;
      const moved = activity.picture && questions[0]?.id !== activity.questions[0]?.id ? { ...withoutPicture, questions } : { ...activity, questions };
      return changed(kept, withActivity(kept.workbook, moved), [...new Set([...kept.editedIds, activity.id])],
        { undo: { activity, wasEdited: kept.editedIds.includes(activity.id), workbook: kept.workbook } }, activity.id);
    }
    case 'undo': {
      if (!kept?.undo) return state;
      const { activity, wasEdited, workbook: previous } = kept.undo;
      const current = kept.workbook.activities.find((entry) => entry.id === activity.id);
      const ids = new Set([activity.id, ...activity.questions.map((question) => question.id), ...(current?.questions.map((question) => question.id) ?? [])]);
      const preparedPassages = [...(kept.workbook.preparedPassages ?? []).filter((id) => !ids.has(id)), ...(previous.preparedPassages ?? []).filter((id) => ids.has(id))];
      const museItems = [...(kept.workbook.museItems ?? []).filter((id) => id !== activity.id), ...(previous.museItems ?? []).filter((id) => id === activity.id)];
      const { preparedPassages: _prepared, museItems: _muse, ...base } = withActivity(kept.workbook, activity);
      const workbook = { ...base, ...(preparedPassages.length ? { preparedPassages } : {}), ...(museItems.length ? { museItems } : {}) };
      return changed(kept, workbook, wasEdited ? [...new Set([...kept.editedIds, activity.id])] : kept.editedIds.filter((id) => id !== activity.id), { undo: null }, activity.id);
    }
  }
}

const SavedSessionSchema = z.strictObject({ workbook: WorkbookSchema, original: WorkbookSchema, editedIds: z.array(z.string()), checkedIds: z.array(z.string()).max(40).default([]), reviewed: z.boolean() });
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
    else localStorage.setItem(STORAGE_KEY, JSON.stringify({ workbook: session.workbook, original: session.original, editedIds: session.editedIds, checkedIds: session.checkedIds, reviewed: session.reviewed }));
    return true;
  } catch { return false; }
}
