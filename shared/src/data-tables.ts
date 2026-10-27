import type { Activity, Question } from './workbook.ts';
import type { MathTask } from './math-tasks.ts';
import { groupedClassesOf, groupedClassLabel } from './s3c-tasks.ts';

/**
 * Data tables printed with an item, as UNEB papers present tax bands and frequency data.
 * A table is always derived from the checked task data, never stored or written by a model,
 * so it cannot disagree with the answer.
 */
export interface DataTable { caption: string; header: readonly string[]; rows: readonly (readonly string[])[] }

const amount = (value: number) => value.toLocaleString('en-UG');

export function taskTable(task: MathTask): DataTable | null {
  if (task.skill === 'income-tax') {
    const rows = task.rates.map((rate, i) => {
      const lower = i === 0 ? 0 : (task.limits[i - 1] ?? 0) + 1; const upper = task.limits[i];
      return [upper === undefined ? `Above ${amount(task.limits.at(-1) ?? 0)}` : `${amount(lower)} – ${amount(upper)}`, String(rate)];
    });
    return { caption: 'Tax bands for this question', header: ['Taxable income (Shs)', 'Rate of tax (%)'], rows };
  }
  if (task.skill === 'grouped-measure' || (task.skill === 'grouped-frequency' && task.frequencies.length > 0)) {
    const unit = task.unit === 'none' ? '' : ` (${task.unit})`;
    return { caption: 'Frequency table', header: [`Class${unit}`, 'Frequency'],
      rows: groupedClassesOf(task).map((c) => [groupedClassLabel(c.low, c.high), String(c.f)]) };
  }
  if (task.skill === 'grouped-frequency' && task.raw.length > 0) {
    const rows: string[][] = [];
    for (let i = 0; i < task.raw.length; i += 10) rows.push(task.raw.slice(i, i + 10).map(String));
    return { caption: `Data${task.unit === 'none' ? '' : ` (${task.unit})`}`, header: [], rows };
  }
  return null;
}

export function questionTable(question: Question): DataTable | null {
  return question.kind === 'math-task' ? taskTable(question.task) : null;
}

/** The distinct tables of an extended item's parts, printed once under its situation. */
export function activityTables(activity: Pick<Activity, 'section' | 'questions'>): DataTable[] {
  if (activity.section !== 'extended') return [];
  const seen = new Set<string>();
  return activity.questions.flatMap((question) => {
    const table = questionTable(question);
    const key = JSON.stringify(table);
    if (!table || seen.has(key)) return [];
    seen.add(key);
    return [table];
  });
}

/** Plain text of a table, for copying and for checking that an item still states its numbers. */
export function tableText(table: DataTable): string {
  return [table.caption, ...(table.header.length ? [table.header.join(' | ')] : []), ...table.rows.map((row) => row.join(' | '))].join('\n');
}
