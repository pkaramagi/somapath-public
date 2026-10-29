import { calculateMathTask, checkedMistakeNote, commonMistakes, WorkbookSchema, type Workbook } from '@somapath/shared';
import type { ModelClient } from '../adapters/model-client/model-client.ts';
import { MistakeNotesReplySchema, type MistakeNoteInput } from '../adapters/model-client/mistake-notes.ts';

/** Called only after the draft's structural and mathematical checks. Notes never change task data or answers. */
export async function attachCommonMistakes(workbook: Workbook, client: ModelClient): Promise<Workbook> {
  const patterns: MistakeNoteInput[] = workbook.activities.flatMap((activity) => activity.section !== 'short' ? []
    : activity.questions.flatMap((question) => question.kind !== 'math-task' ? []
      : commonMistakes(question.task).map((pattern) => ({ ...pattern, id: question.id + ':' + pattern.code, task: question.task }))));
  let notes = new Map<string, string>();
  let notesModel: string | undefined;
  if (workbook.provider === 'meta' && client.explainMistakes && patterns.length) {
    try {
      const reply = MistakeNotesReplySchema.safeParse(await client.explainMistakes(patterns, { onModel: (model) => { notesModel = model; } }));
      if (reply.success && new Set(reply.data.notes.map((note) => note.id)).size === reply.data.notes.length
        && reply.data.notes.every((note) => patterns.some((pattern) => pattern.id === note.id))) {
        notes = new Map(reply.data.notes.map((note) => [note.id, note.note]));
      }
    } catch {
      // This optional explanatory call must never discard an already checked workbook. No generated text is logged.
    }
  }
  return WorkbookSchema.parse({ ...workbook, activities: workbook.activities.map((activity) => {
    const { notesModel: _oldModel, ...content } = activity;
    const questions = activity.questions.map((question) => {
      if (question.kind !== 'math-task') return question;
      const { mistakes: _untrusted, ...clean } = question;
      if (activity.section !== 'short') return clean;
      const result = calculateMathTask(question.task);
      if (!result.ok) return clean;
      const mistakes = commonMistakes(question.task).map((pattern) =>
        checkedMistakeNote(pattern, result.answer, notes.get(question.id + ':' + pattern.code)));
      return mistakes.length ? { ...clean, mistakes } : clean;
    });
    return { ...content, questions, ...(notesModel && questions.some((question) => question.kind === 'math-task' && 'mistakes' in question && question.mistakes?.some((mistake) => mistake.origin === 'muse')) ? { notesModel } : {}) };
  }) });

}
