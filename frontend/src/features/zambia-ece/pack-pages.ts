import type { ZambiaEcePart, ZambiaEcePreviewPart } from '@somapath/shared';

/** The printed pages in print order, named in the teacher's words. */
export const PACK_PAGES: ReadonlyArray<{ part: ZambiaEcePart; name: string; help: string }> = [
  { part: 'teacher-card', name: 'Teacher card', help: 'How to run the activity, the story to read aloud and the questions to ask.' },
  { part: 'learner-sheet', name: 'Picture sheet', help: 'Large pictures for each child to count, circle, match or trace. No answers are printed.' },
  { part: 'observation-checklist', name: 'Checklist', help: 'Twelve rows to note what you see each child do. No marks.' },
  { part: 'parent-take-home', name: 'Take-home assignment', help: 'A short task with pictures for the child to do at home with an adult.' },
];

/** The pages a pack prints: speaking-and-doing packs have no picture sheet. */
export function packPages(pictureSheet: boolean) {
  return PACK_PAGES.filter((page) => pictureSheet || page.part !== 'learner-sheet');
}

export function pageName(part: ZambiaEcePreviewPart): string {
  if (part.startsWith('practice-')) return `Practice page ${part.slice(-1)}`;
  return PACK_PAGES.find((page) => page.part === part)?.name ?? part;
}
