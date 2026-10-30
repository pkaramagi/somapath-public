import { useState } from 'react';
import { downloadBlob } from '../../lib/api/index.ts';
import { useNotify } from '../../lib/notifications.ts';
import { SITE_SECTION } from '../../components/PublicLayout.tsx';

const TASKS = ['Uganda workbook', 'Zambia activity pack', 'Term plan', 'Term test', 'Lesson plan'] as const;

export function FeedbackPage() {
  const notify = useNotify();
  const [task, setTask] = useState<string>(TASKS[0]);
  const [usualMinutes, setUsualMinutes] = useState('');
  const [appMinutes, setAppMinutes] = useState('');
  const [tried, setTried] = useState('');
  const [helped, setHelped] = useState('');
  const [improve, setImprove] = useState('');
  const [useAgain, setUseAgain] = useState('Not sure yet');
  const [quote, setQuote] = useState(false);
  const [error, setError] = useState('');
  const validTimes = [usualMinutes, appMinutes].every((value) => value === '' || Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 480);
  const ready = [tried, helped, improve].every((text) => text.trim().length >= 3) && validTimes;
  const report = () => [
    'SomaPath - teacher feedback', `Date: ${new Date().toISOString().slice(0, 10)}`, `Resource tried: ${task}`,
    `What I tried: ${tried.trim()}`, `What helped: ${helped.trim()}`, `What needs to change: ${improve.trim()}`,
    `Usual preparation time: ${usualMinutes || 'Not recorded'}${usualMinutes ? ' minutes' : ''}`,
    `Time with SomaPath: ${appMinutes || 'Not recorded'}${appMinutes ? ' minutes' : ''}`,
    'Times are self-reported for this task, not a controlled comparison.',
    `Would I use it again? ${useAgain}`, `Permission to quote anonymously in the project submission: ${quote ? 'Yes' : 'No'}`,
  ].join('\n\n');
  async function copy() {
    if (!ready) return;
    setError('');
    try { await navigator.clipboard.writeText(report()); notify('Feedback copied. Share it with the person who invited you to try SomaPath.'); }
    catch { setError('The feedback could not be copied. Download the text file, or select the text under Review your feedback.'); }
  }
  function download() {
    if (!ready) return;
    setError('');
    try { downloadBlob(new Blob([report()], { type: 'text/plain;charset=utf-8' }), 'somapath-teacher-feedback.txt'); notify('Feedback downloaded. Share the file with the person who invited you.'); }
    catch { setError('The feedback file could not be downloaded. Copy the feedback or select the text under Review your feedback.'); }
  }
  return <section className={`${SITE_SECTION} max-w-[800px] py-10`} aria-labelledby="step-title">
    <h1 id="step-title" tabIndex={-1}>Teacher feedback</h1>
    <p className="text-md text-ink-muted">Try preparing one resource for a lesson you actually teach. Check the questions, answers and printed pages, then tell Phillip what worked and what needs to improve.</p>
    <p>This form has no sign-in. Responses stay on this page until you copy or download them; they are not submitted online or saved when you leave. Share the result with the person who invited you. Please leave out learner names, contact details and private school information.</p>
    <form className="grid gap-5" onSubmit={(event) => { event.preventDefault(); download(); }}>
      <label className="grid gap-1 font-bold">Resource tried<select value={task} onChange={(event) => setTask(event.target.value)}>{TASKS.map((name) => <option key={name}>{name}</option>)}</select></label>
      <label className="grid gap-1 font-bold">What did you try? <span className="text-sm font-normal text-ink-muted">For example, the subject, class and topic. No learner names.</span><textarea required minLength={3} maxLength={600} value={tried} onChange={(event) => setTried(event.target.value)} /></label>
      <label className="grid gap-1 font-bold">What helped you?<textarea required minLength={3} maxLength={600} value={helped} onChange={(event) => setHelped(event.target.value)} /></label>
      <label className="grid gap-1 font-bold">What needs to change?<textarea required minLength={3} maxLength={600} value={improve} onChange={(event) => setImprove(event.target.value)} /></label>
      <fieldset className="m-0 grid gap-4 rounded-control border border-line-soft p-4 sm:grid-cols-2"><legend className="px-1 font-bold">Preparation time (optional)</legend>
        <label className="grid gap-1">Minutes usually needed<input className="min-h-11 w-full rounded-control border-[1.5px] border-line bg-surface px-3 py-2" type="number" min={1} max={480} step={1} value={usualMinutes} onChange={(event) => setUsualMinutes(event.target.value)} /></label>
        <label className="grid gap-1">Minutes with SomaPath<input className="min-h-11 w-full rounded-control border-[1.5px] border-line bg-surface px-3 py-2" type="number" min={1} max={480} step={1} value={appMinutes} onChange={(event) => setAppMinutes(event.target.value)} /></label>
        <p className="m-0 text-sm text-ink-muted sm:col-span-2">Use the same kind of task for both estimates. Leave a field blank if you do not know.</p>
      </fieldset>
      <label className="grid gap-1 font-bold">Would you use SomaPath again?<select value={useAgain} onChange={(event) => setUseAgain(event.target.value)}>{['Yes', 'With changes', 'Not sure yet', 'No'].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label className="check-field"><input type="checkbox" checked={quote} onChange={(event) => setQuote(event.target.checked)} /><span>Phillip may quote this feedback anonymously in the project submission. (Optional)</span></label>
      {!ready && <p id="feedback-reason" className="field-help m-0">{validTimes ? 'Describe what you tried, what helped and what needs to change before copying or downloading.' : 'Use whole minutes from 1 to 480, or leave preparation times blank.'}</p>}
      {error && <p role="alert" className="message message-error">{error}</p>}
      <div className="button-row"><button type="submit" className="button primary" disabled={!ready} aria-describedby={!ready ? 'feedback-reason' : undefined}>Download feedback</button><button type="button" className="button secondary" disabled={!ready} onClick={() => void copy()}>Copy feedback</button></div>
      <details><summary className="min-h-11 cursor-pointer font-bold">Review your feedback</summary><pre className="whitespace-pre-wrap break-words rounded-control border border-line-soft p-4 font-body text-sm">{report()}</pre></details>
    </form>
  </section>;
}
