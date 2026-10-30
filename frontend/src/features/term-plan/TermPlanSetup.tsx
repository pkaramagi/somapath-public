import { defaultTermLessons, type CurriculumCatalogue, type TermPlanSettings } from '@somapath/shared';

const NUMBER_FIELD = 'min-h-11 w-full min-w-0 rounded-control border-[1.5px] border-line bg-surface px-3 py-2';
const pill = (active: boolean) => `min-h-11 cursor-pointer rounded-pill border-[1.5px] px-4 font-display font-bold ${active ? 'border-action bg-action text-on-action' : 'border-line-soft bg-surface text-ink hover:border-action'}`;

export function TermPlanSetup({ catalogue, settings, busy, onSelection, onTimetable }: {
  catalogue: CurriculumCatalogue; settings: TermPlanSettings; busy: boolean;
  onSelection: (change: Partial<TermPlanSettings>) => void; onTimetable: (change: Partial<TermPlanSettings>) => void;
}) {
  const topics = catalogue.topics.filter((topic) => topic.countryCode === 'UG' && topic.verification.status === 'verified');
  const subjects = [...new Set(topics.map((topic) => topic.subject))].sort();
  const classes = [...new Set(topics.filter((topic) => topic.subject === settings.subject).map((topic) => topic.gradeOrAgeBand))].sort();
  const terms = [...new Set(topics.filter((topic) => topic.subject === settings.subject && topic.gradeOrAgeBand === settings.gradeOrAgeBand).flatMap((topic) => topic.term ? [topic.term] : []))].sort();
  const suggested = defaultTermLessons(catalogue, settings);
  return <div className="grid gap-6">
    <section aria-labelledby="term-course-heading">
      <h2 id="term-course-heading" className="text-lg">Your class and term</h2>
      <div className="grid gap-5">
        <fieldset className="m-0 min-w-0 border-0 p-0"><legend className="mb-2 font-bold">Subject</legend><div className="flex flex-wrap gap-2">
          {subjects.map((subject) => <button key={subject} className={pill(settings.subject === subject)} aria-pressed={settings.subject === subject} disabled={busy} onClick={() => onSelection({ subject })}>{subject}</button>)}
        </div></fieldset>
        <fieldset className="m-0 min-w-0 border-0 p-0"><legend className="mb-2 font-bold">Class</legend><div className="flex flex-wrap gap-2">
          {classes.map((grade) => <button key={grade} className={pill(settings.gradeOrAgeBand === grade)} aria-pressed={settings.gradeOrAgeBand === grade} disabled={busy} onClick={() => onSelection({ gradeOrAgeBand: grade })}>{grade}</button>)}
        </div></fieldset>
        <fieldset className="m-0 min-w-0 border-0 p-0"><legend className="mb-2 font-bold">Term</legend><div className="flex flex-wrap gap-2">
          {terms.map((term) => <button key={term} className={pill(settings.term === term)} aria-pressed={settings.term === term} disabled={busy} onClick={() => onSelection({ term })}>Term {term}</button>)}
        </div></fieldset>
      </div>
    </section>
    <section className="border-t border-line-soft pt-5" aria-labelledby="term-timetable-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 id="term-timetable-heading" className="m-0 text-lg">Your timetable</h2>
        <button className="button quiet text-sm" disabled={busy || settings.weeks === 12 && settings.lessonsPerWeek === suggested} onClick={() => onTimetable({ weeks: 12, lessonsPerWeek: suggested })}>Use suggested timetable</button></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="term-weeks" className="mb-1 block font-bold">Teaching weeks</label><input id="term-weeks" className={NUMBER_FIELD} type="number" min={1} max={24} value={settings.weeks} disabled={busy} aria-describedby="term-weeks-help" onChange={(event) => onTimetable({ weeks: Number(event.target.value) })} /><small id="term-weeks-help">1–24 weeks</small></div>
        <div><label htmlFor="term-lessons" className="mb-1 block font-bold">Lessons per week</label><input id="term-lessons" className={NUMBER_FIELD} type="number" min={1} max={20} value={settings.lessonsPerWeek} disabled={busy} aria-describedby="term-lessons-help" onChange={(event) => onTimetable({ lessonsPerWeek: Number(event.target.value) })} /><small id="term-lessons-help">1–20 lessons · 40 minutes each</small></div>
      </div>
      <p className="mb-0 mt-3 text-sm text-ink-muted">The suggestion spreads the syllabus periods over 12 weeks. Change it to fit your timetable.</p>
    </section>
  </div>;
}
