import { ZAMBIA_ECE_OBJECT_ICONS, type ZambiaEceObjectIconKey } from './zambia-ece-icons.ts';
import type { ZambiaEcePack, ZambiaEceTask } from './zambia-ece.ts';

export const MAX_SHEET_OBJECT_TYPES = 32;

/** Individual drawings are reusable; the checked task data still determines order, size and repetition. */
export function sheetObjectKeys(tasks: readonly ZambiaEceTask[]): ZambiaEceObjectIconKey[] {
  return [...new Set(tasks.flatMap((task) => {
    switch (task.kind) {
      case 'circle-pictures': return task.rows.flatMap((row) => row.pictures.map((picture) => picture.iconKey));
      case 'count-and-circle': return task.groups.map((group) => group.iconKey);
      case 'initial-sound': return task.rows.flatMap((row) => row.pictures);
      case 'match-left-to-right': return task.pairs.flatMap((pair) => [...('iconKey' in pair.left ? [pair.left.iconKey] : []), pair.right.iconKey]);
      case 'picture-operation': return task.rows.map((row) => row.iconKey);
      case 'trace-pattern': return task.rows.flatMap((row) => [row.fromIcon, row.toIcon].filter((key): key is ZambiaEceObjectIconKey => key !== undefined));
      case 'trace-number': case 'trace-shape': return [];
    }
  }))];
}

export function neededSheetObjectKeys(pack: ZambiaEcePack): ZambiaEceObjectIconKey[] {
  const circleTasks = pack.learnerSheet.tasks.filter((task) => task.kind !== 'count-and-circle');
  return [...new Set([...sheetObjectKeys(circleTasks), ...sheetObjectKeys((pack.learnerSheet.practicePages ?? []).flatMap((page) => page.tasks))])];
}

export function sheetCountingGroups(pack: ZambiaEcePack) {
  return pack.learnerSheet.tasks.flatMap((task) => task.kind === 'count-and-circle'
    ? task.groups.map((group) => ({ taskId: task.id, group })) : []);
}

export function sheetPictureCoverage(pack: ZambiaEcePack, colour: boolean) {
  const groups = sheetCountingGroups(pack);
  const needed = neededSheetObjectKeys(pack);
  const rows = (pack.learnerSheet.rowPictures ?? []).filter((row) => (row.colour === true) === colour && groups.some(({ taskId, group }) => taskId === row.taskId && group.sceneGroupId === row.groupId && group.shownCount === row.requiredCount));
  const objects = (pack.learnerSheet.objectPictures ?? []).filter((picture) => (picture.colour === true) === colour && needed.includes(picture.iconKey));
  return { groups, needed, rows, objects, missing: groups.length - rows.length + needed.length - objects.length };
}

export function sheetObjectLabel(key: ZambiaEceObjectIconKey): string {
  return ZAMBIA_ECE_OBJECT_ICONS[key].label;
}
