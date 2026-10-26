import { WorkbookSchema, type Workbook, type Question } from './workbook.ts';
import { calculateBaseAnswer, readBaseNumber } from './number-bases.ts';
import { calculateIntegerAnswer, describeSignedSituation, formatIntegerExpression, integerAnswerUnit, readIntegerAnswer } from './integers.ts';
import { isSupportedPracticeObjective, PRACTICE_OBJECTIVES, practiceDefinition, taskFitsOutcome } from './practice-objectives.ts';
import { calculateMathTask, describeMathTask, mathAnswerMatches, mathTaskAnswerText } from './math-tasks.ts';
import type { ValidationIssue } from './validation.ts';
import { BLENDED_BUSINESS_OBJECTIVE } from './business-case.ts';

export function checkWorkbook(workbook: Workbook, objectiveId: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const issue = (code: ValidationIssue['code'], message: string, activityId: string | null, questionId: string | null, severity: ValidationIssue['severity'] = 'error') =>
    issues.push({ severity, code, message, activityId, questionId });
  const parsed = WorkbookSchema.safeParse(workbook);
  if (!parsed.success) {
    for (const error of parsed.error.issues) issue('INVALID_BASE_QUESTION', `${error.path.join('.')}: ${error.message}`, null, null);
    return issues;
  }
  if (workbook.objectiveId !== objectiveId) issue('OBJECTIVE_MISMATCH', 'This draft belongs to a different learning outcome.', null, null);
  const ids = new Set<string>();
  const prompts = new Set<string>();
  const checkQuestion = (question: Question, activityId: string) => {
    if (ids.has(question.id)) issue('DUPLICATE_ID', 'Two questions have the same identifier.', activityId, question.id);
    ids.add(question.id);
    const key = JSON.stringify({ ...question, id: '', prompt: '' });
    if (prompts.has(key)) issue('DUPLICATE_QUESTION', 'This question repeats an earlier question. Review whether it is useful.', activityId, question.id, 'warning');
    prompts.add(key);
    if (isSupportedPracticeObjective(objectiveId)) {
      if (question.kind !== PRACTICE_OBJECTIVES[objectiveId]) {
        issue('QUESTION_TYPE_MISMATCH', 'This question type does not practise the selected outcome.', activityId, question.id);
        return;
      }
    }
    switch (question.kind) {
      case 'math-task': {
        if (!taskFitsOutcome(objectiveId, question.task)) { issue('QUESTION_TYPE_MISMATCH', 'This task does not practise the selected outcome.', activityId, question.id); return; }
        const result = calculateMathTask(question.task);
        if (!result.ok) { issue('INVALID_MATH_TASK', result.error, activityId, question.id); return; }
        if (!mathAnswerMatches(question.task, question.expectedAnswer, result.answer)) issue('MATH_ANSWER_MISMATCH', `The checked answer is ${result.answer}. Review the working and units.`, activityId, question.id);
        if (question.task.skill === 'coordinate-point' && question.task.operation === 'plot') issue('MANUAL_ASSESSMENT_REQUIRED', 'An adult must check the plotted point on the learner’s printed page.', activityId, question.id, 'warning');
        if (question.task.skill === 'business-case' && question.task.part === 'decision') issue('MANUAL_ASSESSMENT_REQUIRED', 'Review the learner’s advice and reasoning using the draft scoring guide. Marks and alternative methods need teacher review.', activityId, question.id, 'warning');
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
      case 'arithmetic': {
        const result = question.operation === 'addition' ? question.operandA + question.operandB : question.operandA - question.operandB;
        if (result !== question.expectedAnswer) issue('ARITHMETIC_MISMATCH', `The calculated answer is ${result}.`, activityId, question.id);
        return;
      }
      case 'counting':
        if (question.itemCount !== question.expectedAnswer) issue('COUNT_MISMATCH', 'The answer does not match the number of objects.', activityId, question.id);
        return;
      case 'open': {
        const topic = practiceDefinition(objectiveId)?.topicId;
        if ((topic === 'constructions' && question.visual?.kind !== 'construction') || (topic === 'data' && question.visual?.kind !== 'data-chart')) issue('QUESTION_TYPE_MISMATCH', 'The drawing or data task does not match this outcome.', activityId, question.id);
        issue('MANUAL_ASSESSMENT_REQUIRED', 'An adult must check the drawing, data display or explanation against the assessment guidance.', activityId, question.id, 'warning'); return;
      }
    }
  };
  for (const activity of parsed.data.activities) {
    if (ids.has(activity.id)) issue('DUPLICATE_ID', 'Two activities have the same identifier.', activity.id, null);
    ids.add(activity.id);
    const caseQuestions = activity.questions.filter((question) => question.kind === 'math-task' && question.task.skill === 'business-case');
    if (activity.caseStudy || activity.format === 'assessment' || caseQuestions.length) {
      const expectedParts = ['total-cost', 'planned-profit', 'decision'];
      const valid = objectiveId === BLENDED_BUSINESS_OBJECTIVE && activity.format === 'assessment' && !!activity.caseStudy && activity.questions.length === 3 && activity.questions.every((question, index) => question.kind === 'math-task' && question.task.skill === 'business-case' && question.task.part === expectedParts[index] && JSON.stringify(question.task.values) === JSON.stringify(activity.caseStudy?.values));
      if (!valid) issue('QUESTION_TYPE_MISMATCH', 'The assessment case needs one shared set of values and linked parts (a), (b), (c) for the supported profit-percentage outcome.', activity.id, null);
    }
    for (const question of activity.questions) checkQuestion(question, activity.id);
  }
  if (workbook.guide) checkQuestion(workbook.guide.example, 'worked-example');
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
    case 'arithmetic': return `${question.operandA} ${question.operation === 'addition' ? '+' : '−'} ${question.operandB} = ____`;
    case 'counting': return `Count ${question.itemCount} ${question.itemLabel}.`;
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
    case 'arithmetic': return question.operation === 'addition'
      ? `Start with ${question.operandA}. Add ${question.operandB} more.\n${question.operandA} + ${question.operandB} = ${question.operandA + question.operandB}.\nCheck by subtracting: ${question.operandA + question.operandB} − ${question.operandB} = ${question.operandA}.`
      : `Start with ${question.operandA}. Take away ${question.operandB}.\n${question.operandA} − ${question.operandB} = ${question.operandA - question.operandB}.\nCheck by adding back: ${question.operandA - question.operandB} + ${question.operandB} = ${question.operandA}.`;
    case 'counting': return `Point to each ${question.itemLabel} once. Say one counting number for each object.\n${Array.from({ length: question.itemCount }, (_, index) => index + 1).join(', ') || 'There are no objects to count.'}\nThe total is ${question.itemCount} ${question.itemLabel}.`;
  }
}

export function displayQuestionAnswer(question: Question): string {
  if (question.kind === 'open') return 'See assessment guidance';
  if (question.kind === 'base-conversion') return `${question.expectedAnswer} (base ${question.toBase})`;
  if (question.kind === 'base-place-value') return `${question.expectedAnswer} (base 10)`;
  if (question.kind === 'base-arithmetic' || question.kind === 'base-abacus') return `${question.expectedAnswer} (base ${question.base})`;
  if (question.kind === 'math-task') return mathTaskAnswerText(question.task, question.expectedAnswer);
  if (question.kind === 'signed-integer') return `${question.expectedAnswer}${question.situation.startsWith('money') ? ' shillings' : question.situation.startsWith('temperature') ? '°C' : ' (floor number)'}`;
  if (question.kind === 'integer-expression') return `${question.expectedAnswer}${integerAnswerUnit(question)}`;
  return String(question.expectedAnswer);
}
