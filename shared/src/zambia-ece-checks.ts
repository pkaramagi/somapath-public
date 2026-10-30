import {
  type ZambiaEceCatalogueRecord,
  type ZambiaEcePack,
  type ZambiaEceTask,
} from './zambia-ece.ts';
import { ZAMBIA_ECE_CIRCLE_RULES, ZAMBIA_ECE_OBJECT_ICONS, isZambiaEceObjectIconKey, isZambiaEceTraceNumeral, type ZambiaEceInitialSound, type ZambiaEceObjectIconKey } from './zambia-ece-icons.ts';
import { SCENE_MIN_CONFIDENCE } from './scene-picture.ts';
import { neededSheetObjectKeys } from './zambia-sheet-pictures.ts';

export type ZambiaEceCheckCode =
  | 'RANGE_INVALID'
  | 'COUNT_MISMATCH'
  | 'CHOICES_INVALID'
  | 'MATCH_INVALID'
  | 'TASK_LOAD_EXCEEDED'
  | 'ICON_UNKNOWN'
  | 'LEARNER_TEXT_INVALID'
  | 'STANDARD_CHANGED'
  | 'FORBIDDEN_FIELD'
  | 'SCENE_MISMATCH'
  | 'PROVENANCE_INVALID'
  | 'CATALOGUE_MISMATCH'
  | 'TEACHER_TEXT_INVALID'
  | 'OPERATION_INVALID'
  | 'SOUND_INVALID'
  | 'CIRCLE_INVALID'
  | 'DELIVERY_MISMATCH';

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

export function checkNumberWithinRange(
  value: number,
  range: { min: number; max: number },
  label: string,
  path = 'number',
): ZambiaEceCheckIssue[] {
  return value >= range.min && value <= range.max
    ? []
    : [issue('RANGE_INVALID', path, `${label} must stay within ${range.min}–${range.max}.`)];
}

function checkCountTask(
  task: Extract<ZambiaEceTask, { kind: 'count-and-circle' }>,
  scene: ZambiaEcePack['scene'],
  limits: ZambiaEceCatalogueRecord['limits'],
  path: string,
): ZambiaEceCheckIssue[] {
  const issues = [
    ...checkNumberWithinRange(task.oralRange.min, limits.oral, 'Oral numbers', `${path}.oralRange.min`),
    ...checkNumberWithinRange(task.oralRange.max, limits.oral, 'Oral numbers', `${path}.oralRange.max`),
    ...checkNumberWithinRange(task.writtenNumeralRange.min, limits.written, 'Written numerals', `${path}.writtenNumeralRange.min`),
    ...checkNumberWithinRange(task.writtenNumeralRange.max, limits.written, 'Written numerals', `${path}.writtenNumeralRange.max`),
  ];
  if (task.oralRange.min > task.oralRange.max || task.writtenNumeralRange.min > task.writtenNumeralRange.max) {
    issues.push(issue('RANGE_INVALID', path, 'A range minimum cannot exceed its maximum.'));
  }
  task.groups.forEach((group, index) => {
    const groupPath = `${path}.groups.${index}`;
    issues.push(...checkNumberWithinRange(group.shownCount, limits.picture, 'Picture counts', `${groupPath}.shownCount`));
    issues.push(...checkNumberWithinRange(group.correctNumeral, limits.written, 'Written numerals', `${groupPath}.correctNumeral`));
    group.choices.forEach((choice, choiceIndex) => issues.push(...checkNumberWithinRange(choice, limits.written, 'Written numerals', `${groupPath}.choices.${choiceIndex}`)));
    if (!isZambiaEceObjectIconKey(group.iconKey)) issues.push(issue('ICON_UNKNOWN', `${groupPath}.iconKey`, 'The object icon is not in the reviewed registry.'));
    else if (!ZAMBIA_ECE_OBJECT_ICONS[group.iconKey].countable) issues.push(issue('ICON_UNKNOWN', `${groupPath}.iconKey`, 'This picture is not approved for counting.'));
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

function checkMatchTask(
  task: Extract<ZambiaEceTask, { kind: 'match-left-to-right' }>,
  scene: ZambiaEcePack['scene'],
  limits: ZambiaEceCatalogueRecord['limits'],
  path: string,
): ZambiaEceCheckIssue[] {
  const issues: ZambiaEceCheckIssue[] = [];
  const pairIds = task.pairs.map((pair) => pair.pairId);
  const rightOrder = task.rightOrder;
  task.pairs.forEach((pair, index) => {
    const pairPath = `${path}.pairs.${index}`;
    if (!isZambiaEceObjectIconKey(pair.right.iconKey)) issues.push(issue('ICON_UNKNOWN', `${pairPath}.right.iconKey`, 'The object icon is not in the reviewed registry.'));
    if ('iconKey' in pair.left) {
      if (!isZambiaEceObjectIconKey(pair.left.iconKey)) issues.push(issue('ICON_UNKNOWN', `${pairPath}.left.iconKey`, 'The object icon is not in the reviewed registry.'));
      if (pair.left.iconKey !== pair.right.iconKey || pair.right.shownCount !== 1) issues.push(issue('MATCH_INVALID', pairPath, 'Each picture must pair with one copy of the same picture.'));
      return;
    }
    issues.push(...checkNumberWithinRange(pair.left.numeral, limits.written, 'Written numerals', `${pairPath}.left.numeral`));
    issues.push(...checkNumberWithinRange(pair.right.shownCount, limits.picture, 'Picture counts', `${pairPath}.right.shownCount`));
    if (pair.left.numeral !== pair.right.shownCount) issues.push(issue('MATCH_INVALID', pairPath, 'Each numeral must pair with the same number of objects.'));
    const scenePair = scene.matchPairs.find((candidate) => candidate.pairId === pair.pairId);
    if (!scenePair || scenePair.numeral !== pair.left.numeral || scenePair.iconKey !== pair.right.iconKey || scenePair.shownCount !== pair.right.shownCount) {
      issues.push(issue('SCENE_MISMATCH', pairPath, 'The checked match pair must match its structured scene pair.'));
    }
  });
  if (new Set(task.pairs.map((pair) => 'iconKey' in pair.left ? pair.left.iconKey : `n${pair.left.numeral}`)).size !== task.pairs.length) {
    issues.push(issue('MATCH_INVALID', `${path}.pairs`, 'Each left-hand item must be different, so every match has one answer.'));
  }
  if (new Set(pairIds).size !== pairIds.length || new Set(rightOrder).size !== rightOrder.length || rightOrder.length !== pairIds.length || pairIds.some((id) => !rightOrder.includes(id))) {
    issues.push(issue('MATCH_INVALID', `${path}.rightOrder`, 'Matching must be one-to-one and include every pair once.'));
  } else if (rightOrder.every((id, index) => id === pairIds[index])) {
    issues.push(issue('MATCH_INVALID', `${path}.rightOrder`, 'The right-side order must be shuffled.'));
  }
  return issues;
}

function checkTraceTask(
  task: Extract<ZambiaEceTask, { kind: 'trace-number' }>,
  limits: ZambiaEceCatalogueRecord['limits'],
  path: string,
): ZambiaEceCheckIssue[] {
  return task.numerals.flatMap((numeral, index) => [
    ...checkNumberWithinRange(numeral, limits.written, 'Written numerals', `${path}.numerals.${index}`),
    ...(isZambiaEceTraceNumeral(numeral) ? [] : [issue('ICON_UNKNOWN', `${path}.numerals.${index}`, 'The numeral trace is not in the reviewed registry.')]),
  ]);
}

function checkChoices(choices: readonly number[], correct: number, written: { min: number; max: number }, path: string): ZambiaEceCheckIssue[] {
  const issues = choices.flatMap((choice, index) => checkNumberWithinRange(choice, written, 'Written numerals', `${path}.choices.${index}`));
  if (new Set(choices).size !== choices.length) issues.push(issue('CHOICES_INVALID', `${path}.choices`, 'Choices must be distinct.'));
  if (choices.filter((choice) => choice === correct).length !== 1) issues.push(issue('CHOICES_INVALID', `${path}.choices`, 'The correct numeral must appear exactly once.'));
  return issues;
}

function checkOperationTask(
  task: Extract<ZambiaEceTask, { kind: 'picture-operation' }>,
  limits: ZambiaEceCatalogueRecord['limits'],
  path: string,
): ZambiaEceCheckIssue[] {
  const maxSum = limits.operations?.maxSum ?? limits.picture.max;
  const maxDifference = limits.operations?.maxDifference ?? limits.picture.max;
  return task.rows.flatMap((row, index) => {
    const rowPath = `${path}.rows.${index}`;
    const issues: ZambiaEceCheckIssue[] = [];
    if (!isZambiaEceObjectIconKey(row.iconKey) || !ZAMBIA_ECE_OBJECT_ICONS[row.iconKey].countable) issues.push(issue('ICON_UNKNOWN', `${rowPath}.iconKey`, 'This picture is not approved for counting.'));
    issues.push(...checkNumberWithinRange(row.startCount, limits.picture, 'Picture counts', `${rowPath}.startCount`));
    if (row.changeCount < 1) issues.push(issue('OPERATION_INVALID', `${rowPath}.changeCount`, 'Each row must add or take away at least one object.'));
    if (row.operation === 'add') {
      if (row.startCount + row.changeCount > maxSum) issues.push(issue('OPERATION_INVALID', rowPath, `The sum must stay within ${maxSum}.`));
      if (row.correctNumeral !== row.startCount + row.changeCount) issues.push(issue('COUNT_MISMATCH', rowPath, 'The correct numeral must equal the two groups together.'));
    } else {
      const left = row.startCount - row.changeCount;
      if (left < 1 || left > maxDifference) issues.push(issue('OPERATION_INVALID', rowPath, `The objects left must stay within 1–${maxDifference}.`));
      if (row.correctNumeral !== left) issues.push(issue('COUNT_MISMATCH', rowPath, 'The correct numeral must equal the objects left.'));
    }
    issues.push(...checkChoices(row.choices, row.correctNumeral, limits.written, rowPath));
    return issues;
  });
}

function checkPatternTask(task: Extract<ZambiaEceTask, { kind: 'trace-pattern' }>, path: string): ZambiaEceCheckIssue[] {
  return task.rows.flatMap((row, index) => [row.fromIcon, row.toIcon].flatMap((icon) => icon === undefined || isZambiaEceObjectIconKey(icon) ? []
    : [issue('ICON_UNKNOWN', `${path}.rows.${index}`, 'The object icon is not in the reviewed registry.')]));
}

function checkSoundTask(task: Extract<ZambiaEceTask, { kind: 'initial-sound' }>, path: string): ZambiaEceCheckIssue[] {
  return task.rows.flatMap((row, index) => {
    const rowPath = `${path}.rows.${index}`;
    if (row.pictures.some((key) => !isZambiaEceObjectIconKey(key))) return [issue('ICON_UNKNOWN', rowPath, 'The object icon is not in the reviewed registry.')];
    const sounds = row.pictures.map((key) => (ZAMBIA_ECE_OBJECT_ICONS[key] as { initialSound?: ZambiaEceInitialSound }).initialSound);
    const issues: ZambiaEceCheckIssue[] = [];
    if (sounds.some((sound) => sound === undefined)) issues.push(issue('SOUND_INVALID', rowPath, 'Every picture needs a reviewed first sound.'));
    if (new Set(row.pictures).size !== row.pictures.length) issues.push(issue('SOUND_INVALID', rowPath, 'The pictures in a row must be different.'));
    if (sounds.filter((sound) => sound === row.letter).length !== 1) issues.push(issue('SOUND_INVALID', rowPath, 'Exactly one picture must start with the letter\u2019s sound.'));
    return issues;
  });
}

function checkCircleTask(task: Extract<ZambiaEceTask, { kind: 'circle-pictures' }>, path: string): ZambiaEceCheckIssue[] {
  const issues: ZambiaEceCheckIssue[] = [];
  if (task.actionWords.length !== 1 || task.actionWords[0] !== 'Circle') issues.push(issue('LEARNER_TEXT_INVALID', `${path}.actionWords`, 'A circle-the-pictures task uses the single action word Circle.'));
  task.rows.forEach((row, index) => {
    const rowPath = `${path}.rows.${index}`;
    const rule: { size?: 'big' | 'small'; yes?: readonly ZambiaEceObjectIconKey[]; no?: readonly ZambiaEceObjectIconKey[] } = ZAMBIA_ECE_CIRCLE_RULES[row.rule];
    if (rule.size) {
      const sameIcon = row.pictures.every((picture) => picture.iconKey === row.pictures[0]!.iconKey && picture.size !== undefined);
      const targets = row.pictures.filter((picture) => picture.size === rule.size).length;
      if (!sameIcon) issues.push(issue('CIRCLE_INVALID', rowPath, 'A size row shows one picture, each drawn big or small.'));
      if (targets !== 1) issues.push(issue('CIRCLE_INVALID', rowPath, `Exactly one picture must be ${rule.size}.`));
      return;
    }
    const keys = row.pictures.map((picture) => picture.iconKey);
    if (row.pictures.some((picture) => picture.size !== undefined)) issues.push(issue('CIRCLE_INVALID', rowPath, 'Only size rows draw pictures big or small.'));
    if (new Set(keys).size !== keys.length) issues.push(issue('CIRCLE_INVALID', rowPath, 'The pictures in a row must be different.'));
    if (keys.some((key) => !rule.yes?.includes(key) && !rule.no?.includes(key))) issues.push(issue('CIRCLE_INVALID', rowPath, 'Every picture must be reviewed as fitting or not fitting this rule.'));
    const fits = keys.filter((key) => rule.yes?.includes(key)).length;
    if (fits < 1 || fits === keys.length) issues.push(issue('CIRCLE_INVALID', rowPath, 'A row needs at least one picture that fits the rule and one that does not.'));
  });
  return issues;
}

function sameNumbers(left: readonly number[], right: readonly number[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function contextIssues(pack: ZambiaEcePack, catalogue: ZambiaEceCatalogueRecord): ZambiaEceCheckIssue[] {
  const context = pack.context;
  const matches = pack.competenceId === catalogue.id
    && pack.countryCode === catalogue.countryCode
    && context.section === catalogue.section
    && context.level === catalogue.level
    && context.ageBand === catalogue.ageBand
    && context.learningArea === catalogue.learningArea
    && context.topicCode === catalogue.topic.code
    && context.topicName === catalogue.topic.exactName
    && context.subTopicCode === catalogue.subTopic.code
    && context.subTopicName === catalogue.subTopic.exactName
    && context.printedCode === catalogue.printedCode
    && context.exactCompetence === catalogue.exactCompetence
    && context.sourceTitle === catalogue.source.title
    && context.sourceYear === catalogue.source.year
    && sameNumbers(context.sourcePrintedPages, catalogue.source.printedPages);
  return matches ? [] : [issue('CATALOGUE_MISMATCH', 'pack.context', 'The pack context must match every field in its catalogue record.')];
}

function taskResponses(task: ZambiaEceTask): number {
  switch (task.kind) {
    case 'count-and-circle': return task.groups.length;
    case 'match-left-to-right': return task.pairs.length;
    case 'trace-number': return task.numerals.length * task.repetitions;
    case 'picture-operation': return task.rows.length;
    case 'trace-shape': return task.shapes.length;
    case 'trace-pattern': return task.rows.length;
    case 'initial-sound': return task.rows.length;
    case 'circle-pictures': return task.rows.length;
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

/** One task's checks: allowed kind, approved words, then the rules for its kind. */
function checkTask(task: ZambiaEceTask, scene: ZambiaEcePack['scene'], catalogue: ZambiaEceCatalogueRecord, path: string): ZambiaEceCheckIssue[] {
  const issues: ZambiaEceCheckIssue[] = [];
  if (!catalogue.allowedTaskKinds.includes(task.kind)) issues.push(issue('CATALOGUE_MISMATCH', `${path}.kind`, 'This task type is not allowed for the selected competence.'));
  if (task.actionWords.some((word) => !APPROVED_ACTION_WORDS.has(word))) issues.push(issue('LEARNER_TEXT_INVALID', `${path}.actionWords`, 'Learner-sheet words must come from the approved action list.'));
  switch (task.kind) {
    case 'count-and-circle': issues.push(...checkCountTask(task, scene, catalogue.limits, path)); break;
    case 'match-left-to-right': issues.push(...checkMatchTask(task, scene, catalogue.limits, path)); break;
    case 'trace-number': issues.push(...checkTraceTask(task, catalogue.limits, path)); break;
    case 'picture-operation': issues.push(...checkOperationTask(task, catalogue.limits, path)); break;
    case 'trace-shape': break;
    case 'trace-pattern': issues.push(...checkPatternTask(task, path)); break;
    case 'initial-sound': issues.push(...checkSoundTask(task, path)); break;
    case 'circle-pictures': issues.push(...checkCircleTask(task, path)); break;
    default: { const exhaustive: never = task; return exhaustive; }
  }
  return issues;
}

/** The scene a practice task is checked against: its own groups and pairs, since no story describes them. */
function practiceScene(scene: ZambiaEcePack['scene'], task: ZambiaEceTask): ZambiaEcePack['scene'] {
  return {
    ...scene,
    groups: task.kind === 'count-and-circle' ? task.groups.map((group) => ({ id: group.sceneGroupId, iconKey: group.iconKey, shownCount: group.shownCount })) : [],
    matchPairs: task.kind === 'match-left-to-right' ? task.pairs.flatMap((pair) => 'numeral' in pair.left
      ? [{ pairId: pair.pairId, numeral: pair.left.numeral, iconKey: pair.right.iconKey, shownCount: pair.right.shownCount }] : []) : [],
  };
}

export function checkZambiaEcePack(pack: ZambiaEcePack, catalogue: ZambiaEceCatalogueRecord): ZambiaEceCheckIssue[] {
  const issues: ZambiaEceCheckIssue[] = contextIssues(pack, catalogue);
  if ((pack.provider === 'mock') !== (pack.demoLabel !== undefined)) {
    issues.push(issue('PROVENANCE_INVALID', 'pack.demoLabel', 'Only mock packs carry the demo-content label.'));
  }
  if ((pack.scene.origin === 'rejected-with-reason') !== (pack.scene.rejectedMuseReason !== undefined)) {
    issues.push(issue('PROVENANCE_INVALID', 'pack.scene', 'A rejected scene must carry one plain rejection reason, and accepted scenes must not.'));
  }
  for (const [index, text] of [pack.teacherCard.readAloud, ...pack.teacherCard.spokenPrompts].entries()) {
    if ((text.origin === 'rejected-with-reason') !== (text.rejectedMuseReason !== undefined)) {
      issues.push(issue('PROVENANCE_INVALID', `pack.teacherCard.authoredText.${index}`, 'Rejected wording must carry one plain rejection reason, and accepted wording must not.'));
    }
  }
  if (pack.context.exactExpectedStandard !== catalogue.exactExpectedStandard || pack.observationChecklist.exactExpectedStandard !== catalogue.exactExpectedStandard) {
    issues.push(issue('STANDARD_CHANGED', 'pack.observationChecklist.exactExpectedStandard', 'The syllabus expected standard must be present and unchanged.'));
  }
  const responses = pack.learnerSheet.tasks.reduce((total, task) => total + taskResponses(task), 0);
  if (pack.learnerSheet.tasks.length > catalogue.limits.maxTaskBands || responses > catalogue.limits.maxResponses) {
    issues.push(issue('TASK_LOAD_EXCEEDED', 'pack.learnerSheet.tasks', `This competence permits at most ${catalogue.limits.maxTaskBands} task bands and ${catalogue.limits.maxResponses} learner responses.`));
  }
  pack.learnerSheet.tasks.forEach((task, index) => issues.push(...checkTask(task, pack.scene, catalogue, `pack.learnerSheet.tasks.${index}`)));
  // Practice pages have no story scene: their counts and pairs are checked against themselves, with every other rule unchanged.
  const rows = pack.learnerSheet.rowPictures ?? [];
  rows.forEach((row, index) => {
    const task = pack.learnerSheet.tasks.find((candidate) => candidate.id === row.taskId);
    const group = task?.kind === 'count-and-circle' ? task.groups.find((candidate) => candidate.sceneGroupId === row.groupId) : undefined;
    if (!group || row.requiredCount !== group.shownCount || row.samCount !== row.requiredCount) {
      issues.push(issue('PROVENANCE_INVALID', `pack.learnerSheet.rowPictures.${index}`, 'A drawn counting row must match its row and its checked number.'));
    }
  });
  if (new Set(rows.map((row) => `${row.taskId}/${row.groupId}/${row.colour === true}`)).size !== rows.length) {
    issues.push(issue('PROVENANCE_INVALID', 'pack.learnerSheet.rowPictures', 'Each counting row has at most one drawn picture per print version.'));
  }
  const pictures = pack.learnerSheet.objectPictures ?? [];
  const needed = neededSheetObjectKeys(pack);
  if (pictures.some((picture) => !needed.includes(picture.iconKey) || picture.samCount !== 1 || picture.confidences.length !== 1 || picture.confidences[0] < SCENE_MIN_CONFIDENCE)) {
    issues.push(issue('PROVENANCE_INVALID', 'pack.learnerSheet.objectPictures', 'Each Muse picture must match one required picture and pass its object check.'));
  }
  if (new Set(pictures.map((picture) => `${picture.iconKey}/${picture.colour === true}`)).size !== pictures.length) {
    issues.push(issue('PROVENANCE_INVALID', 'pack.learnerSheet.objectPictures', 'Each object has at most one Muse picture per print version.'));
  }
  const pages = pack.learnerSheet.practicePages ?? [];
  if (pages.length > 0 && pack.learnerSheet.tasks.length === 0) issues.push(issue('DELIVERY_MISMATCH', 'pack.learnerSheet.practicePages', 'A pack without a picture sheet has no practice pages.'));
  if (new Set(pages.map((page) => page.id)).size !== pages.length) issues.push(issue('CATALOGUE_MISMATCH', 'pack.learnerSheet.practicePages', 'Each practice page needs its own id.'));
  pages.forEach((page, pageIndex) => {
    const pagePath = `pack.learnerSheet.practicePages.${pageIndex}`;
    const responses = page.tasks.reduce((total, task) => total + taskResponses(task), 0);
    if (page.tasks.length > catalogue.limits.maxTaskBands || responses > catalogue.limits.maxResponses) {
      issues.push(issue('TASK_LOAD_EXCEEDED', `${pagePath}.tasks`, `A practice page permits at most ${catalogue.limits.maxTaskBands} task bands and ${catalogue.limits.maxResponses} learner responses.`));
    }
    page.tasks.forEach((task, index) => issues.push(...checkTask(task, practiceScene(pack.scene, task), catalogue, `${pagePath}.tasks.${index}`)));
  });
  pack.scene.objects.forEach((iconKey, index) => {
    if (!isZambiaEceObjectIconKey(iconKey)) issues.push(issue('ICON_UNKNOWN', `pack.scene.objects.${index}`, 'The scene object is not in the reviewed registry.'));
  });
  const oral = catalogue.delivery === 'oral';
  if (oral !== (pack.learnerSheet.tasks.length === 0)) {
    issues.push(issue('DELIVERY_MISMATCH', 'pack.learnerSheet.tasks', oral ? 'This competence is practised by speaking and doing, so the pack has no picture sheet.' : 'This pack needs at least one picture-sheet task.'));
  }
  for (const indicator of pack.observationChecklist.indicators) {
    if (indicator.derivedFromTaskIds.some((id) => !pack.learnerSheet.tasks.some((task) => task.id === id))) {
      issues.push(issue('CATALOGUE_MISMATCH', `pack.observationChecklist.indicators.${indicator.key}`, 'Checklist indicators must refer to tasks in this pack.'));
    }
    if (!oral && indicator.derivedFromTaskIds.length === 0) {
      issues.push(issue('CATALOGUE_MISMATCH', `pack.observationChecklist.indicators.${indicator.key}`, 'Each indicator in a picture-sheet pack names the task it is observed in.'));
    }
  }
  const colouring = pack.parentTakeHome.colouring;
  if (colouring) {
    issues.push(...checkNumberWithinRange(colouring.count, catalogue.limits.picture, 'Colouring scene counts', 'pack.parentTakeHome.colouring.count'));
    if (!ZAMBIA_ECE_OBJECT_ICONS[colouring.iconKey].countable) issues.push(issue('ICON_UNKNOWN', 'pack.parentTakeHome.colouring.iconKey', 'This picture is not approved for counting.'));
    if (!pack.scene.objects.includes(colouring.iconKey)) issues.push(issue('SCENE_MISMATCH', 'pack.parentTakeHome.colouring.iconKey', 'The colouring scene must show the counting object of this pack.'));
  }
  issues.push(...forbiddenFieldIssues(pack));
  return issues;
}
