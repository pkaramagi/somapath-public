import { BusyButtonLabel } from '../../components/BusyButtonLabel.tsx';
import { useEffect, useRef, useState } from 'react';
import { classLabel, type Activity, type Workbook, type WordingIssue } from '@somapath/shared';
import { reviewWording } from '../../lib/api/index.ts';
import { describeError } from '../../lib/errors.ts';
import { focusSoon } from '../../lib/focus.ts';

const TYPE_LABELS: Record<WordingIssue['type'], string> = {
  unclear: 'Unclear', 'too-long': 'Too long', vocabulary: 'Hard word', cultural: 'Setting', ambiguous: 'Ambiguous', grammar: 'Grammar', realism: 'Realism',
};

/** Every passage a teacher can edit: guided stories, short items, situations and part questions. */
function passagesOf(workbook: Workbook) {
  return workbook.activities.flatMap((activity) => [
    ...(activity.situation ? [{ id: `${activity.id}::situation`, text: activity.situation }] : []),
    ...activity.questions.map((question) => ({ id: `${activity.id}::${question.id}`, text: question.prompt })),
  ]).slice(0, 40);
}

/** Replaces the quoted words in one passage; returns null if the quote is no longer there. */
function applyIssue(activity: Activity, target: string, issue: WordingIssue): Activity | null {
  if (target === 'situation') return activity.situation?.includes(issue.quote) ? { ...activity, situation: activity.situation.replace(issue.quote, issue.suggestion) } : null;
  const question = activity.questions.find((candidate) => candidate.id === target);
  if (!question?.prompt.includes(issue.quote)) return null;
  return { ...activity, questions: activity.questions.map((candidate) => candidate.id === target ? { ...candidate, prompt: candidate.prompt.replace(issue.quote, issue.suggestion) } : candidate) };
}

/**
 * Muse reads the wording and suggests clearer English. Suggestions are checked on the server
 * (the quote must exist and numbers must not change) and are only applied when the teacher chooses.
 */
export function WordingReview({ workbook, onApply, demo }: { workbook: Workbook; onApply: (activity: Activity) => void; demo: boolean }) {
  const [state, setState] = useState<{ phase: 'idle' | 'working' | 'done' | 'failed'; issues: WordingIssue[]; demo: boolean; message?: string }>({ phase: 'idle', issues: [], demo: false });
  const controller = useRef<AbortController | null>(null);
  const run = async () => {
    controller.current?.abort(); const current = new AbortController(); controller.current = current;
    setState({ phase: 'working', issues: [], demo: false });
    try {
      const result = await reviewWording({ passages: passagesOf(workbook), grade: `Senior ${classLabel(workbook.objectiveId).slice(1)}`, provider: demo ? 'mock' : 'meta' }, current.signal);
      setState({ phase: 'done', issues: result.issues, demo: result.demo });
    } catch (error) {
      if (current.signal.aborted) return;
      const friendly = describeError(error);
      setState({ phase: 'failed', issues: [], demo: false, message: `${friendly.title}. ${friendly.detail}` });
    }
  };
  // The applied or dismissed suggestion's buttons disappear, so focus returns to the results heading.
  // The Check button is disabled while working, so focus moves to the results heading once they render.
  useEffect(() => { if (state.phase === 'done') document.getElementById('wording-results')?.focus(); }, [state.phase]);
  const remove = (issue: WordingIssue) => { setState((previous) => ({ ...previous, issues: previous.issues.filter((candidate) => candidate !== issue) })); focusSoon('wording-results'); };
  const apply = (issue: WordingIssue) => {
    const [activityId, target] = issue.passageId.split('::');
    const activity = workbook.activities.find((candidate) => candidate.id === activityId);
    const next = activity && target ? applyIssue(activity, target, issue) : null;
    if (next) onApply(next);
    remove(issue);
  };

  return <section className="mt-3 border-t border-line-soft pt-3" aria-labelledby="wording-review-heading">
    <h2 id="wording-review-heading" className="mb-2 text-md">Check the wording</h2>
    <p className="field-help">{demo ? 'Demo mode: only a simple sentence-length check runs here. In AI mode, Muse reads the stories and questions and suggests clearer English. Nothing changes unless you apply it.'
      : 'Muse reads the stories and questions and suggests clearer English for your learners. Nothing changes unless you apply it. Numbers, names and answers are never changed.'}</p>
    <button className="button secondary" onClick={() => void run()} disabled={state.phase === 'working'} aria-busy={state.phase === 'working'}>
      <BusyButtonLabel busy={state.phase === 'working'} pending="Checking the wording…">{state.phase === 'done' ? 'Check again' : demo ? 'Run the demo wording check' : 'Check wording with Muse'}</BusyButtonLabel>
    </button>
    {state.phase === 'failed' && <p className="message message-error" role="alert">{state.message}</p>}
    {state.phase === 'done' && <div role="status">
      <h3 id="wording-results" tabIndex={-1} className="mt-3">{state.issues.length === 0 ? 'Wording check results' : `${state.issues.length} wording ${state.issues.length === 1 ? 'suggestion' : 'suggestions'}`}</h3>
      {state.demo && <p className="message message-info">Demo mode: only a simple sentence-length check ran. In AI mode, Muse reviews the wording.</p>}
      {state.issues.length === 0 ? <p className="field-help">No suggestions. The wording looks clear.</p>
        : <ul className="m-0 mt-3 grid list-none gap-3 p-0">{state.issues.map((issue, index) => <li key={`${issue.passageId}-${index}`} className="rounded-md border border-line-soft bg-surface p-2">
          <span className="badge badge-draft">{TYPE_LABELS[issue.type]}</span>
          <p><del className="text-error">{issue.quote}</del></p>
          <p><ins className="font-semibold text-success no-underline">{issue.suggestion}</ins></p>
          <p className="field-help">{issue.explanation}</p>
          <div className="button-row">
            {issue.suggestion !== issue.quote && <button className="button secondary" onClick={() => apply(issue)}>Apply<span className="sr-only"> suggestion {index + 1}</span></button>}
            <button className="button quiet" onClick={() => remove(issue)}>Dismiss<span className="sr-only"> suggestion {index + 1}</span></button>
          </div>
        </li>)}</ul>}
    </div>}
  </section>;
}
