import { speakingProblem, speakingGuide } from './speaking.ts';
import { sceneObjectAllowed, storyTermInText } from './scene-picture.ts';
import { WorkbookSchema, RUBRIC_CRITERIA, RUBRIC_MARKS, WORKBOOK_LIMITS, storyPictureSourceText, type Activity, type Workbook, type Question } from './workbook.ts';
import { calculateBaseAnswer, readBaseNumber } from './number-bases.ts';
import { calculateIntegerAnswer, describeSignedSituation, formatIntegerExpression, integerAnswerUnit, readIntegerAnswer } from './integers.ts';
import { isSupportedPracticeObjective, PRACTICE_OBJECTIVES, practiceDefinition, taskFitsOutcome } from './practice-objectives.ts';
import { calculateMathTask, describeMathTask, mathAnswerMatches, mathTaskAnswerText } from './math-tasks.ts';
import type { ValidationIssue } from './validation.ts';
import { BLENDED_BUSINESS_OBJECTIVE } from './business-case.ts';
import { hasMethodHint, missingFacts } from './wording.ts';
import { activityTables, questionTable, tableText } from './data-tables.ts';
import { isEnglishObjective, englishPractice } from './english.ts';
import { keyNumbers } from './item-text.ts';

type Report = (code: ValidationIssue['code'], message: string, activityId: string | null, questionId: string | null, severity?: ValidationIssue['severity']) => void;

/** Questions that only restate the data, such as the HCF of a number with itself. */
export function isTrivialQuestion(question: Question): boolean {
  if (question.kind === 'math-task') {
    const task = question.task;
    if (task.skill === 'common-factor') return task.values[0] === task.values[1];
    if (task.skill === 'rational-calculation') return ['multiplication', 'division'].includes(task.operation) && task.right.numerator === task.right.denominator;
  }
  if (question.kind === 'base-place-value') return question.digits.at(-question.position - 1) === '0';
  if (question.kind === 'base-arithmetic') return readBaseNumber(question.right, question.base) === 0 || (['multiplication', 'division'].includes(question.operation) && readBaseNumber(question.right, question.base) === 1);
  return false;
}

function checkSection(activity: Activity, objectiveId: string, issue: Report) {
  const structure = (message: string) => issue('SECTION_STRUCTURE', message, activity.id, null);
  const { section } = activity;
  const pictureText = storyPictureSourceText(activity);
  if (activity.picture && pictureText === null) {
    structure('Pictures are only used for the first guided story or a speaking-card set.');
  } else if (activity.picture?.origin === 'muse' && pictureText !== null) {
    const { place, objects } = activity.picture.description;
    if ((place && !storyTermInText(place, pictureText)) || objects.some((noun) => !sceneObjectAllowed(noun, pictureText))) {
      issue('ITEM_TEXT_CHANGED', 'The story changed after the picture was drawn. Remove the picture or draw another.', activity.id, activity.section === 'guided' ? activity.questions[0]?.id ?? null : null);
    }
  }
  if ((section === 'guided' || section === 'short') && (activity.situation || activity.integration || activity.facts)) structure('Guided and short-response items do not use a shared situation.');
  if (section === 'extended') {
    if (!activity.situation) structure('An extended item needs one situation that all its parts use.');
    if (activity.integration) structure('Only a Situation of Integration has support, resources and a rubric.');
    // An English writing task is one extended response; maths extended items have linked parts.
    // An English reading passage has up to six questions.
    const minParts = isEnglishObjective(objectiveId) ? 1 : WORKBOOK_LIMITS.minExtendedParts;
    const maxParts = isEnglishObjective(objectiveId) ? 6 : WORKBOOK_LIMITS.maxExtendedParts;
    if (activity.questions.length < minParts || activity.questions.length > maxParts) structure(`An extended item needs ${minParts} to ${maxParts} linked parts.`);
    if (activity.questions.every((question) => question.kind === 'open') && isClosedOutcome(objectiveId)) structure('An extended item needs at least one part with a checked answer.');
  }
  if (section === 'integration') {
    if (!activity.situation || !activity.integration) structure('A Situation of Integration needs a scenario, support, resources and a task.');
    if (activity.questions.length !== 1 || activity.questions[0]?.kind !== 'open') structure('A Situation of Integration has one open task, assessed with the rubric.');
    const rubric = activity.integration?.rubric ?? [];
    if (rubric.some((criterion, index) => criterion.code !== RUBRIC_CRITERIA[index] || criterion.marks !== RUBRIC_MARKS[criterion.code])) structure('The rubric needs criteria C1 to C4 worth 3, 3, 3 and 1 marks.');
  }
  if (activity.facts?.length && activity.situation) {
    // A table printed from the task data states its numbers too.
    const missing = missingFacts([activity.situation, ...activityTables(activity).map(tableText)].join(' '), activity.facts);
    if (missing.length) issue('SITUATION_CHANGED', `The situation no longer contains ${missing.join(', ')}. The answers depend on ${missing.length === 1 ? 'this number' : 'these numbers'}. Restore ${missing.length === 1 ? 'it' : 'them'} or regenerate this item.`, activity.id, null);
  }
  if (section === 'short' || section === 'extended') {
    if (activity.situation && hasMethodHint(activity.situation)) issue('METHOD_HINT', 'The situation tells the learner which method to use. Assessment items should leave that choice to the learner.', activity.id, null, 'warning');
    for (const question of activity.questions) {
      if (hasMethodHint(question.prompt)) issue('METHOD_HINT', 'This item tells the learner which method to use. Assessment items should leave that choice to the learner.', activity.id, question.id, 'warning');
    }
  }
  if (section === 'short') for (const question of activity.questions) {
    const data = questionTable(question);
    const missing = missingFacts(data ? `${question.prompt} ${tableText(data)}` : question.prompt, keyNumbers(question));
    if (missing.length) issue('ITEM_TEXT_CHANGED', `The question text no longer contains ${missing.join(', ')}, which the checked answer uses. Restore the number or regenerate this item.`, activity.id, question.id);
  }
  const caseParts = activity.questions.flatMap((question) => question.kind === 'math-task' && question.task.skill === 'business-case' ? [question.task] : []);
  if (caseParts.length) {
    const expectedParts = ['total-cost', 'planned-profit', 'decision'];
    const valid = objectiveId === BLENDED_BUSINESS_OBJECTIVE && section === 'extended' && caseParts.length === activity.questions.length
      && caseParts.every((task, index) => task.part === expectedParts[index] && JSON.stringify(task.values) === JSON.stringify(caseParts[0]?.values))
      && caseParts.length === expectedParts.length;
    if (!valid) structure('The business case needs one shared set of values and linked parts (a), (b) and (c).');
  }
}

/** Constructions and data outcomes are drawn or collected, so their parts are open. */
function isClosedOutcome(objectiveId: string): boolean {
  return isSupportedPracticeObjective(objectiveId) && PRACTICE_OBJECTIVES[objectiveId] !== 'open';
}

export function checkWorkbook(workbook: Workbook, objectiveId: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const issue: Report = (code, message, activityId, questionId, severity = 'error') =>
    issues.push({ severity, code, message, activityId, questionId });
  const parsed = WorkbookSchema.safeParse(workbook);
  if (!parsed.success) {
    for (const error of parsed.error.issues) issue('INVALID_BASE_QUESTION', `${error.path.join('.')}: ${error.message}`, null, null);
    return issues;
  }
  if (workbook.objectiveId !== objectiveId) issue('OBJECTIVE_MISMATCH', 'This draft belongs to a different learning outcome.', null, null);
  const ids = new Set<string>();
  const seen = new Set<string>();
  const checkQuestion = (question: Question, activity: Pick<Activity, 'id' | 'section'> & { questions?: Activity['questions'] }, compare: boolean) => {
    const activityId = activity.id;
    if (ids.has(question.id)) issue('DUPLICATE_ID', 'Two questions have the same identifier.', activityId, question.id);
    ids.add(question.id);
    if (compare) {
      // Practice items are compared across guided and short sections; linked parts only within their item.
      const scope = activity.section === 'extended' || activity.section === 'integration' ? activity.id : 'practice';
      const key = JSON.stringify({ scope, ...question, id: '', prompt: question.kind === 'open' ? question.prompt : '' });
      if (seen.has(key)) issue('DUPLICATE_QUESTION', 'This question repeats an earlier one. Change the numbers or regenerate this item.', activityId, question.id);
      seen.add(key);
      if (isTrivialQuestion(question)) issue('TRIVIAL_QUESTION', 'This question has no real calculation to do. Change the numbers or regenerate this item.', activityId, question.id);
    }
    const linked = activity.section === 'extended' || activity.section === 'integration';
    if (isSupportedPracticeObjective(objectiveId) && question.kind !== PRACTICE_OBJECTIVES[objectiveId] && !(linked && question.kind === 'open')) {
      issue('QUESTION_TYPE_MISMATCH', 'This question type does not practise the selected outcome.', activityId, question.id);
      return;
    }
    switch (question.kind) {
      case 'math-task': {
        if (!taskFitsOutcome(objectiveId, question.task)) { issue('QUESTION_TYPE_MISMATCH', 'This task does not practise the selected outcome.', activityId, question.id); return; }
        const result = calculateMathTask(question.task);
        if (!result.ok) { issue('INVALID_MATH_TASK', result.error, activityId, question.id); return; }
        if (!mathAnswerMatches(question.task, question.expectedAnswer, result.answer)) issue('MATH_ANSWER_MISMATCH', `The checked answer is ${result.answer}. Review the working and units.`, activityId, question.id);
        if (question.task.skill === 'coordinate-point' && question.task.operation === 'plot') issue('MANUAL_ASSESSMENT_REQUIRED', 'A teacher must check the plotted point on the learner’s printed page.', activityId, question.id, 'warning');
        if (question.task.skill === 'business-case' && question.task.part === 'decision') issue('MANUAL_ASSESSMENT_REQUIRED', 'Review the learner’s advice and reasoning using the proposed scoring. Accept valid alternative methods.', activityId, question.id, 'warning');
        return;
      }
      case 'signed-integer': case 'integer-expression': {
        const result = calculateIntegerAnswer(question);
        if (!result.ok) { issue('INVALID_INTEGER_QUESTION', result.error, activityId, question.id); return; }
        if (readIntegerAnswer(question.expectedAnswer) === null || readIntegerAnswer(question.expectedAnswer) !== readIntegerAnswer(result.answer)) {
          issue('INTEGER_ANSWER_MISMATCH', `The answer should be ${result.answer}. Check each sign and the order of the steps.`, activityId, question.id);
        }
        return;
      }
      case 'base-conversion': case 'base-place-value': case 'base-arithmetic': case 'base-abacus': {
        const result = calculateBaseAnswer(question);
        if (!result.ok) { issue('INVALID_BASE_QUESTION', result.error, activityId, question.id); return; }
        const answerBase = question.kind === 'base-conversion' ? question.toBase : question.kind === 'base-place-value' ? 10 : question.base;
        if (readBaseNumber(question.expectedAnswer, answerBase) === null ||
            readBaseNumber(question.expectedAnswer, answerBase) !== readBaseNumber(result.answer, answerBase)) {
          issue('BASE_ANSWER_MISMATCH', `The answer should be ${result.answer} in base ${answerBase}. Review the working and edit the expected answer.`, activityId, question.id);
        }
        return;
      }
      case 'open': {
        const topic = practiceDefinition(objectiveId)?.topicId;
        if (!linked && ((topic === 'constructions' && question.visual?.kind !== 'construction') || (topic === 'data' && question.visual?.kind !== 'data-chart'))) issue('QUESTION_TYPE_MISMATCH', 'The drawing or data task does not match this outcome.', activityId, question.id);
        // English: one note per section, not per item, because every English answer is teacher-marked.
        if (isEnglishObjective(objectiveId)) {
          if (question === activity.questions?.[0] && !('speaking' in activity)) issue('MANUAL_ASSESSMENT_REQUIRED', activity.section === 'guided' || activity.section === 'short'
            ? 'A teacher marks these answers against the guide. The keys are proposals: accept other correct answers.'
            : 'A teacher marks this writing with the rubric. Automatic checks do not assess the learner’s writing.', activityId, null, 'warning');
          return;
        }
        issue('MANUAL_ASSESSMENT_REQUIRED', activity.section === 'integration'
          ? 'A teacher assesses this task with the rubric. Automatic checks do not assess the learner’s plan or reasoning.'
          // Name what the teacher actually marks, so the note matches the workbook in front of them.
          : question.visual?.kind === 'construction' ? 'A teacher checks the learner’s drawing against the assessment guidance.'
            : question.visual?.kind === 'data-chart' ? 'A teacher checks the learner’s data display against the assessment guidance.'
              : 'A teacher marks the learner’s written advice or explanation against the scoring guide.', activityId, question.id, 'warning');
        return;
      }
    }
  };
  for (const activity of parsed.data.activities) {
    if (ids.has(activity.id)) issue('DUPLICATE_ID', 'Two activities have the same identifier.', activity.id, null);
    ids.add(activity.id);
    if (activity.speaking) {
      const problem = speakingProblem(activity.speaking, activity.title);
      if (problem) issue('SECTION_STRUCTURE', problem, activity.id, null);
      if (englishPractice(objectiveId)?.kind !== 'speaking' || activity.section !== 'extended' || activity.questions.length !== 1 || activity.questions[0]?.kind !== 'open') issue('QUESTION_TYPE_MISMATCH', 'Speaking cards need a mapped English speaking outcome and one extended oral task.', activity.id, null);
      const question = activity.questions[0];
      if (question?.kind === 'open' && (question.assessmentGuide !== speakingGuide(activity.speaking) || JSON.stringify(question.criteria) !== JSON.stringify(activity.speaking.rubric.map((c) => ({ marks: c.marks, evidence: `${c.category}: ${c.evidence}` }))))) issue('SECTION_STRUCTURE', 'The speaking guidance and scores must match the card rubric.', activity.id, null);
      issue('MANUAL_ASSESSMENT_REQUIRED', 'The teacher assesses speaking by listening. The 10-score rubric is a proposal, not an official scheme.', activity.id, null, 'warning');
    } else if (englishPractice(objectiveId)?.kind === 'speaking') issue('QUESTION_TYPE_MISMATCH', 'This speaking outcome needs speaking cards.', activity.id, null);
    checkSection(activity, objectiveId, issue);
    for (const question of activity.questions) checkQuestion(question, activity, true);
  }
  if (workbook.guide) checkQuestion(workbook.guide.example, { id: 'worked-example', section: 'guided' }, false);
  return issues;
}

export function describeQuestion(question: Question): string {
  switch (question.kind) {
    case 'math-task': return describeMathTask(question.task);
    case 'signed-integer': return `${describeSignedSituation(question)}. Signed number: ____`;
    case 'integer-expression': return `${formatIntegerExpression(question)} = ____${integerAnswerUnit(question)}`;
    case 'base-conversion': return `${question.digits} (base ${question.fromBase}) = ____ (base ${question.toBase})`;
    case 'base-place-value': return `${question.digits} (base ${question.base}): value of the digit at position ${question.position} from the right (starting at 0), in base ten`;
    case 'base-abacus': return `Read the abacus in base ${question.base}. Beads left to right: ${question.columns.join(', ')}`;
    case 'base-arithmetic': {
      const symbols = { addition: '+', subtraction: '−', multiplication: '×', division: '÷' };
      return `${question.left} ${symbols[question.operation]} ${question.right} = ____ (all in base ${question.base})`;
    }
    case 'open': return question.prompt;
  }
}

export function explainAnswer(question: Question): string {
  switch (question.kind) {
    case 'math-task': { const result = calculateMathTask(question.task); return result.ok ? result.explanation : result.error; }
    case 'signed-integer': case 'integer-expression': {
      const result = calculateIntegerAnswer(question);
      return result.ok ? result.explanation : result.error;
    }
    case 'base-conversion': case 'base-place-value': case 'base-arithmetic': case 'base-abacus': {
      const result = calculateBaseAnswer(question);
      return result.ok ? result.explanation : result.error;
    }
    case 'open': return question.assessmentGuide;
  }
}

const PROMPT_UNIT = /\bin (thousands? of shillings|shillings|km\/h|kilometres|kilograms|kg|metres|centimetres|cm|litres|hours|minutes|seconds|days|weeks|months|years)\b/i;
const MONEY = /\b(?:money|cost|costs|price|fare|pay|pays|paid|budget|profit|shillings)\b/i;

/**
 * A bare number shown with the unit its question asks for ("the fare in thousands of shillings") and with
 * thousands separators, as UNEB scoring guides expect. Display only: the checked answer is unchanged.
 */
function withPromptUnit(prompt: string, answer: string): string {
  if (!/^-?\d+(?:\.\d+)?$/.test(answer)) return answer;
  const value = Number(answer);
  const shown = Number.isInteger(value) && Math.abs(value) >= 10_000 ? value.toLocaleString('en-UG') : answer;
  const unit = PROMPT_UNIT.exec(prompt)?.[1]?.toLowerCase();
  if (unit === 'shillings') return `Shs ${shown}`;
  if (unit) return `${shown} ${unit.replace(/^thousands? of shillings$/, 'thousand shillings')}`;
  return MONEY.test(prompt) && Math.abs(value) >= 100 ? `Shs ${shown}` : shown;
}

export function displayQuestionAnswer(question: Question): string {
  if (question.kind === 'open') return 'See assessment guidance';
  if (question.kind === 'base-conversion') return `${question.expectedAnswer} (base ${question.toBase})`;
  if (question.kind === 'base-place-value') return `${question.expectedAnswer} (base 10)`;
  if (question.kind === 'base-arithmetic' || question.kind === 'base-abacus') return `${question.expectedAnswer} (base ${question.base})`;
  if (question.kind === 'math-task') return withPromptUnit(question.prompt, mathTaskAnswerText(question.task, question.expectedAnswer));
  if (question.kind === 'signed-integer') return `${question.expectedAnswer}${question.situation.startsWith('money') ? ' shillings' : question.situation.startsWith('temperature') ? '°C' : ' (floor number)'}`;
  return `${question.expectedAnswer}${integerAnswerUnit(question)}`;
}
