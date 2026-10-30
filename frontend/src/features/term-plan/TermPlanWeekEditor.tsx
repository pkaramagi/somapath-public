import { practiceLabel, type CurriculumCatalogue, type TermPlan } from '@somapath/shared';
import { ProvenanceBlock } from '../../components/ProvenanceBlock.tsx';
import { SyllabusText } from '../../components/SyllabusText.tsx';

export function TermPlanWeekEditor({ plan, weekIndex, catalogue, busy, onEdit, onMove, onWorkbook }: {
  plan: TermPlan; weekIndex: number; catalogue: CurriculumCatalogue; busy: boolean;
  onEdit: (weekIndex: number, lessonIndex: number, field: 'title' | 'activity', value: string) => void;
  onMove: (position: number, direction: -1 | 1) => void; onWorkbook: (outcomeId: string) => void;
}) {
  const week = plan.weeks[weekIndex];
  if (!week) return null;
  const offset = plan.weeks.slice(0, weekIndex).reduce((sum, candidate) => sum + candidate.lessons.length, 0);
  const total = plan.weeks.reduce((sum, candidate) => sum + candidate.lessons.length, 0);
  const topics = [...new Set(week.lessons.map((lesson) => catalogue.objectives.find((outcome) => outcome.id === lesson.outcomeId)?.topic ?? ''))].filter(Boolean);
  return <section aria-labelledby="term-week-heading" className="min-w-0">
    <div className="mb-4"><h2 id="term-week-heading" tabIndex={-1} className="mb-1 scroll-mt-24 text-xl">Week {week.week}</h2><p className="mb-0 text-ink-muted">{week.lessons.length} {week.lessons.length === 1 ? 'lesson' : 'lessons'}{topics.length ? ` · ${topics.join(', ')}` : ''}</p></div>
    {!week.lessons.length && <p className="message message-info">No lessons are allocated to this week.</p>}
    <ol className="m-0 grid list-none gap-4 p-0">{week.lessons.map((lesson, lessonIndex) => {
      const outcome = catalogue.objectives.find((candidate) => candidate.id === lesson.outcomeId);
      const newOutcome = lessonIndex === 0 || week.lessons[lessonIndex - 1]?.outcomeId !== lesson.outcomeId;
      const rowLabel = `week ${week.week}, lesson ${lessonIndex + 1}`;
      const position = offset + lessonIndex;
      return <li key={`${week.week}-${lessonIndex}`} className="min-w-0 rounded-card border border-line-soft bg-surface p-5 shadow-panel max-md:p-4">
        <div className="mb-3 flex flex-wrap items-center gap-2"><h3 className="m-0 text-md">Lesson {lessonIndex + 1}</h3><span className="text-sm text-ink-muted">40 minutes</span></div>
        {newOutcome ? <details className="mb-4 rounded-control bg-official-bg px-3 open:pb-3">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold text-official">Syllabus outcome: {practiceLabel(lesson.outcomeId) ?? outcome?.topic ?? 'View exact wording'}</summary>
          <ProvenanceBlock kind="official" source={<>{outcome?.source.title} · {outcome?.source.pageOrSection} · {lesson.outcomeId}</>}>{outcome ? <SyllabusText text={outcome.objectiveText} /> : lesson.outcomeId}</ProvenanceBlock>
        </details> : <p className="mb-4 text-sm text-ink-muted">Same syllabus outcome as lesson {lessonIndex}.</p>}
        <div className="grid gap-4">
          <div><label className="mb-1 block text-sm font-bold" htmlFor={`title-${position}`}>Lesson title<span className="sr-only">, {rowLabel}</span></label>
            <input id={`title-${position}`} disabled={busy} value={lesson.title} placeholder="Add a lesson title" onChange={(event) => onEdit(weekIndex, lessonIndex, 'title', event.target.value)} /></div>
          <div><label className="mb-1 block text-sm font-bold" htmlFor={`activity-${position}`}>Activity<span className="sr-only">, {rowLabel}</span></label>
            <textarea id={`activity-${position}`} disabled={busy} rows={3} value={lesson.activity} placeholder="What will the class do in this lesson?" onChange={(event) => onEdit(weekIndex, lessonIndex, 'activity', event.target.value)} /></div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line-soft pt-3">
          <button className="button quiet text-sm" aria-label={`Move ${rowLabel} earlier`} disabled={busy || position === 0} onClick={() => onMove(position, -1)}>↑ Earlier</button>
          <button className="button quiet text-sm" aria-label={`Move ${rowLabel} later`} disabled={busy || position === total - 1} onClick={() => onMove(position, 1)}>↓ Later</button>
          <button className="button quiet text-sm sm:ml-auto" disabled={busy} onClick={() => onWorkbook(lesson.outcomeId)}>Make a workbook</button>
        </div>
      </li>;
    })}</ol>
  </section>;
}
