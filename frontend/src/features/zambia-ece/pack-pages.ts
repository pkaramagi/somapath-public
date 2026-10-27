import type { ZambiaEcePart } from '@somapath/shared';

/** The four printed pages in print order, named in the teacher's words. */
export const PACK_PAGES: ReadonlyArray<{ part: ZambiaEcePart; name: string; help: string }> = [
  { part: 'teacher-card', name: 'Teacher card', help: 'How to run the activity, the story to read aloud and the questions to ask.' },
  { part: 'learner-sheet', name: 'Picture sheet', help: 'Large pictures and numerals for each child. No answers are printed.' },
  { part: 'observation-checklist', name: 'Checklist', help: 'Twelve rows to note what you see each child do. No marks.' },
  { part: 'parent-take-home', name: 'Parent page', help: 'One simple activity to do at home.' },
];

export function pageName(part: ZambiaEcePart): string {
  return PACK_PAGES.find((page) => page.part === part)?.name ?? part;
}
