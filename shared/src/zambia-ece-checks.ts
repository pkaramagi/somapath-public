import {
  ZAMBIA_ECE_EXPECTED_STANDARD,
  type ZambiaEceCatalogueRecord,
  type ZambiaEcePack,
  type ZambiaEceTask,
} from './zambia-ece.ts';
import { isZambiaEceObjectIconKey, isZambiaEceTraceNumeral } from './zambia-ece-icons.ts';

export type ZambiaEceCheckCode =
  | 'RANGE_INVALID'
  | 'COUNT_MISMATCH'
  | 'CHOICES_INVALID'
  | 'MATCH_INVALID'
  | 'NURSERY_OVERLOAD'
  | 'ICON_UNKNOWN'
  | 'LEARNER_TEXT_INVALID'
  | 'STANDARD_CHANGED'
  | 'FORBIDDEN_FIELD'
  | 'SCENE_MISMATCH'
  | 'CATALOGUE_MISMATCH';

export interface ZambiaEceCheckIssue {
  code: ZambiaEceCheckCode;
  path: string;
  message: string;
}

const APPROVED_ACTION_WORDS = new Set(['Count', 'Circle', 'Match', 'Trace']);
const FORBIDDEN_FIELD = /^(answer|answers|answerKey|expectedAnswer|mark|marks|score|scores|totalMarks)$/i;

function issue(code: ZambiaEceCheckCode, path: string, message: string): ZambiaEceCheckIssue {
  return { code, path, message };
}

export function checkNurseryOralNumber(value: number, path = 'oralRange'): ZambiaEceCheckIssue[] {
  return value >= 1 && value <= 10 ? [] : [issue('RANGE_INVALID', path, 'Nursery oral numbers must stay within 1–10.')];
}

export function checkNurseryPictureNumber(value: number, path = 'number'): ZambiaEceCheckIssue[] {
  return value >= 1 && value <= 5 ? [] : [issue('RANGE_INVALID', path, 'Nursery picture counts and written numerals must stay within 1–5.')];
}

function checkCountTask(task: Extract<ZambiaEceTask, { kind: 'count-and-circle' }>, scene: ZambiaEcePack['scene'], path: string): ZambiaEceCheckIssue[] {
  const issues = [
    ...checkNurseryOralNumber(task.oralRange.min, `${path}.oralRange.min`),
    ...checkNurseryOralNumber(task.oralRange.max, `${path}.oralRange.max`),
    ...checkNurseryPictureNumber(task.writtenNumeralRange.min, `${path}.writtenNumeralRange.min`),
    ...checkNurseryPictureNumber(task.writtenNumeralRange.max, `${path}.writtenNumeralRange.max`),
  ];
  if (task.oralRange.min > task.oralRange.max || task.writtenNumeralRange.min > task.writtenNumeralRange.max) {
    issues.push(issue('RANGE_INVALID', path, 'A range minimum cannot exceed its maximum.'));
  }
  task.groups.forEach((group, index) => {
    const groupPath = `${path}.groups.${index}`;
    issues.push(...checkNurseryPictureNumber(group.shownCount, `${groupPath}.shownCount`));
    issues.push(...checkNurseryPictureNumber(group.correctNumeral, `${groupPath}.correctNumeral`));
    group.choices.forEach((choice, choiceIndex) => issues.push(...checkNurseryPictureNumber(choice, `${groupPath}.choices.${choiceIndex}`)));
    if (!isZambiaEceObjectIconKey(group.iconKey)) issues.push(issue('ICON_UNKNOWN', `${groupPath}.iconKey`, 'The object icon is not in the reviewed registry.'));
    if (group.shownCount !== group.correctNumeral) issues.push(issue('COUNT_MISMATCH', groupPath, 'The drawn object count must equal the correct numeral.'));
    if (new Set(group.choices).size !== group.choices.length) issues.push(issue('CHOICES_INVALID', `${groupPath}.choices`, 'Choices must be distinct.'));
    if (group.choices.filter((choice) => choice === group.correctNumeral).length !== 1) issues.push(issue('CHOICES_INVALID', `${groupPath}.choices`, 'The correct numeral must appear exactly once.'));
    const sceneGroup = scene.groups.find((candidate) => candidate.id === group.sceneGroupId);
    if (!sceneGroup || sceneGroup.iconKey !== group.iconKey || sceneGroup.shownCount !== group.shownCount) {
      issues.push(issue('SCENE_MISMATCH', groupPath, 'The checked task group must match its structured scene group.'));
    }
  });
  return issues;
}

function checkMatchTask(task: Extract<ZambiaEceTask, { kind: 'match-left-to-right' }>, scene: ZambiaEcePack['scene'], path: string): ZambiaEceCheckIssue[] {
  const issues: ZambiaEceCheckIssue[] = [];
  const pairIds = task.pairs.map((pair) => pair.pairId);
  const rightOrder = task.rightOrder;
  task.pairs.forEach((pair, index) => {
    const pairPath = `${path}.pairs.${index}`;
    issues.push(...checkNurseryPictureNumber(pair.left.numeral, `${pairPath}.left.numeral`));
    issues.push(...checkNurseryPictureNumber(pair.right.shownCount, `${pairPath}.right.shownCount`));
    if (!isZambiaEceObjectIconKey(pair.right.iconKey)) issues.push(issue('ICON_UNKNOWN', `${pairPath}.right.iconKey`, 'The object icon is not in the reviewed registry.'));
    if (pair.left.numeral !== pair.right.shownCount) issues.push(issue('MATCH_INVALID', pairPath, 'Each numeral must pair with the same number of objects.'));
    const scenePair = scene.matchPairs.find((candidate) => candidate.pairId === pair.pairId);
    if (!scenePair || scenePair.numeral !== pair.left.numeral || scenePair.iconKey !== pair.right.iconKey || scenePair.shownCount !== pair.right.shownCount) {
      issues.push(issue('SCENE_MISMATCH', pairPath, 'The checked match pair must match its structured scene pair.'));
    }
  });
  if (new Set(pairIds).size !== pairIds.length || new Set(rightOrder).size !== rightOrder.length || rightOrder.length !== pairIds.length || pairIds.some((id) => !rightOrder.includes(id))) {
    issues.push(issue('MATCH_INVALID', `${path}.rightOrder`, 'Matching must be one-to-one and include every pair once.'));
  } else if (rightOrder.every((id, index) => id === pairIds[index])) {
    issues.push(issue('MATCH_INVALID', `${path}.rightOrder`, 'The right-side order must be shuffled.'));
  }
  return issues;
}

function checkTraceTask(task: Extract<ZambiaEceTask, { kind: 'trace-number' }>, path: string): ZambiaEceCheckIssue[] {
  return task.numerals.flatMap((numeral, index) => [
    ...checkNurseryPictureNumber(numeral, `${path}.numerals.${index}`),
    ...(isZambiaEceTraceNumeral(numeral) ? [] : [issue('ICON_UNKNOWN', `${path}.numerals.${index}`, 'The numeral trace is not in the reviewed registry.')]),
  ]);
}

function taskResponses(task: ZambiaEceTask): number {
  switch (task.kind) {
    case 'count-and-circle': return task.groups.length;
    case 'match-left-to-right': return task.pairs.length;
    case 'trace-number': return task.numerals.length * task.repetitions;
    default: { const exhaustive: never = task; return exhaustive; }
  }
}

function forbiddenFieldIssues(value: unknown, path = 'pack'): ZambiaEceCheckIssue[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => forbiddenFieldIssues(item, `${path}.${index}`));
  if (typeof value !== 'object' || value === null) return [];
  return Object.entries(value).flatMap(([key, child]) => [
    ...(FORBIDDEN_FIELD.test(key) ? [issue('FORBIDDEN_FIELD', `${path}.${key}`, 'ECE packs cannot contain answer, mark or score fields.')] : []),
    ...forbiddenFieldIssues(child, `${path}.${key}`),
  ]);
}

export function checkZambiaEcePack(pack: ZambiaEcePack, catalogue: ZambiaEceCatalogueRecord): ZambiaEceCheckIssue[] {
  const issues: ZambiaEceCheckIssue[] = [];
  if (pack.competenceId !== catalogue.id || pack.context.printedCode !== catalogue.printedCode || pack.context.exactCompetence !== catalogue.exactCompetence) {
    issues.push(issue('CATALOGUE_MISMATCH', 'pack.context', 'The pack must retain its catalogue competence identity and wording.'));
  }
  if (pack.context.exactExpectedStandard !== catalogue.exactExpectedStandard || pack.observationChecklist.exactExpectedStandard !== catalogue.exactExpectedStandard || catalogue.exactExpectedStandard !== ZAMBIA_ECE_EXPECTED_STANDARD) {
    issues.push(issue('STANDARD_CHANGED', 'pack.observationChecklist.exactExpectedStandard', 'The syllabus expected standard must be present and unchanged.'));
  }
  const responses = pack.learnerSheet.tasks.reduce((total, task) => total + taskResponses(task), 0);
  if (pack.learnerSheet.tasks.length > 2 || responses > 6) issues.push(issue('NURSERY_OVERLOAD', 'pack.learnerSheet.tasks', 'A Nursery sheet may contain at most two task bands and six learner responses.'));
  pack.learnerSheet.tasks.forEach((task, index) => {
    const path = `pack.learnerSheet.tasks.${index}`;
    if (!catalogue.allowedTaskKinds.includes(task.kind)) issues.push(issue('CATALOGUE_MISMATCH', `${path}.kind`, 'This task type is not allowed for the selected competence.'));
    if (task.actionWords.some((word) => !APPROVED_ACTION_WORDS.has(word))) issues.push(issue('LEARNER_TEXT_INVALID', `${path}.actionWords`, 'Learner-sheet words must come from the approved action list.'));
    switch (task.kind) {
      case 'count-and-circle': issues.push(...checkCountTask(task, pack.scene, path)); break;
      case 'match-left-to-right': issues.push(...checkMatchTask(task, pack.scene, path)); break;
      case 'trace-number': issues.push(...checkTraceTask(task, path)); break;
      default: { const exhaustive: never = task; return exhaustive; }
    }
  });
  pack.scene.objects.forEach((iconKey, index) => {
    if (!isZambiaEceObjectIconKey(iconKey)) issues.push(issue('ICON_UNKNOWN', `pack.scene.objects.${index}`, 'The scene object is not in the reviewed registry.'));
  });
  for (const indicator of pack.observationChecklist.indicators) {
    if (indicator.derivedFromTaskIds.some((id) => !pack.learnerSheet.tasks.some((task) => task.id === id))) {
      issues.push(issue('CATALOGUE_MISMATCH', `pack.observationChecklist.indicators.${indicator.key}`, 'Checklist indicators must refer to tasks in this pack.'));
    }
  }
  issues.push(...forbiddenFieldIssues(pack));
  return issues;
}
