import type { Question } from './workbook.ts';
import { describeSignedSituation, formatIntegerExpression } from './integers.ts';
import { decimalText, fractionText, numberWords, quantityText, simplifyFraction, clockText, type MathTask, type Rational } from './math-tasks.ts';
import { businessCasePrompt } from './business-case.ts';
import { s2ItemText, s2KeyNumbers } from './s2-tasks.ts';
import { isS2BTask, s2bItemText, s2bKeyNumbers } from './s2b-tasks.ts';
import { isS34Task, s34ItemText, s34KeyNumbers } from './s34-tasks.ts';
import { isS3BTask, s3bItemText, s3bKeyNumbers } from './s3b-tasks.ts';
import { isS3CTask, s3cItemText, s3cKeyNumbers } from './s3c-tasks.ts';

/**
 * Exam-style wording for short-response items, built only from checked question data.
 * Phrasing follows the NCDC S1/S2 sample items: one clear command, the numbers, and no method hints.
 */

const OPERATION_SYMBOLS = { addition: '+', subtraction: '−', multiplication: '×', division: '÷' } as const;
const DIRECTION_NAMES = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' } as const;

export function ordinal(value: number): string {
  const suffix = value % 100 >= 11 && value % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[value % 10] ?? 'th';
  return `${value}${suffix}`;
}

function shillings(value: number): string { return quantityText(value, 'shillings'); }
function signedTerm(constant: number): string { return `${constant < 0 ? '−' : '+'} ${Math.abs(constant)}`; }
function rationalText(value: Rational, format: 'fraction' | 'decimal'): string {
  return format === 'decimal' ? decimalText(value) ?? fractionText(value) : fractionText(value);
}

function businessText(task: Extract<MathTask, { skill: 'business' }>): string {
  switch (task.operation) {
    case 'profit': return `A trader bought goods for ${shillings(task.cost)} and spent ${shillings(task.expenses)} on transport. The goods were sold for ${shillings(task.sellingPrice)}. Find the profit.`;
    case 'loss': return `A trader bought goods for ${shillings(task.cost)} and spent ${shillings(task.expenses)} on transport. The goods were sold for ${shillings(task.sellingPrice)}. Find the loss.`;
    case 'profit-percent': return `Goods bought for ${shillings(task.cost)} were sold for ${shillings(task.sellingPrice)}. Find the percentage ${task.sellingPrice < task.cost ? 'loss' : 'profit'}.`;
    case 'commission': return `An agent sold goods worth ${shillings(task.cost)}. The agent is paid a commission of ${task.rate}%. Find the commission.`;
    case 'discount': return `The marked price of a radio is ${shillings(task.cost)}. A discount of ${task.rate}% is given. Find the discount.`;
    case 'insurance': return `Goods worth ${shillings(task.cost)} are insured at a premium rate of ${task.rate}%. Find the premium.`;
    case 'simple-interest': return `Find the simple interest on ${shillings(task.cost)} at ${task.rate}% per year for ${quantityText(task.years, 'years')}.`;
  }
}

function mathTaskText(task: MathTask): string {
  switch (task.skill) {
    case 'business-case': return businessCasePrompt(task.part);
    case 'number-words': return task.direction === 'to-words'
      ? `Write ${quantityText(task.value, task.unit)} in words.`
      : `Write “${numberWords(task.value)}${task.unit === 'number' ? '' : ` ${task.unit}`}” in figures.`;
    case 'number-property': {
      const group = task.property === 'integer' ? 'an integer' : `${['even', 'odd'].includes(task.property) ? 'an' : 'a'} ${task.property} number`;
      return `Is ${task.value} ${group}? Give a reason for your answer.`;
    }
    case 'prime-factors': return `Express ${task.value} as a product of its prime factors.`;
    case 'common-factor': return task.operation === 'hcf'
      ? `Find the highest common factor (HCF) of ${task.values[0]} and ${task.values[1]}.`
      : `Find the lowest common multiple (LCM) of ${task.values[0]} and ${task.values[1]}.`;
    case 'divisibility': return `Without carrying out the division, state whether ${task.value} is divisible by ${task.divisor}. Give a reason.`;
    case 'rational-calculation': return `Without using a calculator, work out ${rationalText(task.left, task.format)} ${OPERATION_SYMBOLS[task.operation]} ${rationalText(task.right, task.format)}${task.format === 'fraction' ? '. Give your answer in its simplest form.' : '.'}`;
    case 'fraction-percent': {
      const percent = decimalText(simplifyFraction(task.fraction.numerator * 100, task.fraction.denominator)) ?? '?';
      if (task.direction === 'fraction-to-percent') return `Express ${fractionText(task.fraction)} as a percentage.`;
      if (task.direction === 'decimal-to-percent') return `Express ${decimalText(task.fraction) ?? fractionText(task.fraction)} as a percentage.`;
      return `Express ${percent}% as ${task.direction === 'percent-to-fraction' ? 'a fraction in its simplest form' : 'a decimal'}.`;
    }
    case 'percentage-amount': return `Find ${task.percent}% of ${quantityText(task.amount, task.unit)}.`;
    case 'coordinate-point': {
      if (task.operation === 'read') return 'Write down the coordinates of point P on the grid.';
      if (task.operation === 'plot') return `On the grid, plot the point P (${task.point.join(', ')}). Label it P.`;
      const line = task.operation === 'reflect-x' ? 'the x-axis' : task.operation === 'reflect-y' ? 'the y-axis' : 'the line y = x';
      return `Point P is shown on the grid. Write down the coordinates of its image after a reflection in ${line}.`;
    }
    case 'sequence-term': return `The first three terms of a sequence are ${task.first}, ${task.first + task.step} and ${task.first + 2 * task.step}. Find the ${ordinal(task.position)} term.`;
    case 'bearing': return `Express the direction ${DIRECTION_NAMES[task.direction]} as a three-figure bearing.`;
    case 'missing-angle': return `Two angles of a triangle are ${task.first}° and ${task.second}°. Find the size of the third angle.`;
    case 'line-equation': return `Find the equation of the straight line that passes through A (${task.first.join(', ')}) and B (${task.second.join(', ')}).`;
    case 'algebra': return task.operation === 'evaluate'
      ? `Given that x = ${task.value}, find the value of ${task.coefficient}x ${signedTerm(task.constant)}.`
      : `Solve the equation ${task.coefficient}x ${signedTerm(task.constant)} = ${task.coefficient * task.value + task.constant}.`;
    case 'business': return businessText(task);
    case 'elapsed-time': return `A bus left at ${clockText(task.startMinutes)} and arrived at ${clockText(task.endMinutes)} ${task.nextDay ? 'the next day' : 'on the same day'}. How long did the journey take? Give your answer in minutes.`;
    default: return isS3CTask(task) ? s3cItemText(task) : isS3BTask(task) ? s3bItemText(task) : isS34Task(task) ? s34ItemText(task) : isS2BTask(task) ? s2bItemText(task) : s2ItemText(task);
  }
}

export function shortItemText(question: Question): string {
  switch (question.kind) {
    case 'math-task': return mathTaskText(question.task);
    case 'base-conversion': return `Convert ${question.digits} (base ${question.fromBase}) to base ${question.toBase}.`;
    case 'base-place-value': {
      const digit = question.digits.at(-question.position - 1) ?? '?';
      const unique = question.digits.split(digit).length === 2;
      return unique
        ? `What is the value of the digit ${digit} in ${question.digits} (base ${question.base})? Give your answer in base 10.`
        : `In ${question.digits} (base ${question.base}), find the value of the digit in place ${question.position}, counting the last digit as place 0. Give your answer in base 10.`;
    }
    case 'base-abacus': return `The abacus below shows a number in base ${question.base}. Write down the number it shows.`;
    case 'base-arithmetic': return `Work out ${question.left} (base ${question.base}) ${OPERATION_SYMBOLS[question.operation]} ${question.right} (base ${question.base}). Give your answer in base ${question.base}.`;
    case 'signed-integer': return `Write ${describeSignedSituation(question).replace(/ \(ground = 0\)$/, ', where ground level is 0,')} as a signed number.`;
    case 'integer-expression': return `Work out ${formatIntegerExpression(question)}.`;
    case 'open': return question.prompt;
  }
}

function digitsValue(digits: string): number[] {
  return /^\d+$/.test(digits) ? [Number(digits)] : [];
}

/** Numbers the checked answer depends on. A short item must keep every one of them in its text. */
export function keyNumbers(question: Question): number[] {
  switch (question.kind) {
    case 'base-conversion': return [...digitsValue(question.digits), question.fromBase];
    case 'base-place-value': return [...digitsValue(question.digits), question.base];
    case 'base-abacus': return [question.base];
    case 'base-arithmetic': return [...digitsValue(question.left), ...digitsValue(question.right), question.base];
    case 'signed-integer': return [question.magnitude];
    case 'integer-expression': return question.values.map((value) => Math.abs(value));
    case 'open': return [];
    case 'math-task': {
      const task = question.task;
      switch (task.skill) {
        case 'number-words': return task.direction === 'to-words' ? [task.value] : [];
        case 'number-property': case 'prime-factors': return [task.value];
        case 'common-factor': return [...task.values];
        case 'divisibility': return [task.value, task.divisor];
        case 'rational-calculation': return [task.left, task.right].flatMap((value) => {
          const simple = simplifyFraction(value.numerator, value.denominator);
          const decimal = task.format === 'decimal' ? decimalText(value) : null;
          return decimal !== null ? [Number(decimal)] : simple.denominator === 1 ? [simple.numerator] : [simple.numerator, simple.denominator];
        });
        case 'fraction-percent': return [];
        case 'percentage-amount': return [task.percent, task.amount];
        case 'coordinate-point': return task.operation === 'plot' ? task.point.map((value) => Math.abs(value)) : [];
        case 'sequence-term': return [task.first, task.first + task.step, task.position];
        case 'missing-angle': return [task.first, task.second];
        case 'line-equation': return [...task.first, ...task.second].map((value) => Math.abs(value));
        case 'algebra': return [task.coefficient, Math.abs(task.constant), task.operation === 'evaluate' ? task.value : task.coefficient * task.value + task.constant];
        case 'business': return ['commission', 'discount', 'insurance', 'simple-interest'].includes(task.operation) ? [task.cost, task.rate] : task.operation === 'profit-percent' ? [task.cost, task.sellingPrice] : [task.cost, task.expenses, task.sellingPrice];
        case 'bearing': case 'elapsed-time': case 'business-case': return [];
        default: return isS3CTask(task) ? s3cKeyNumbers(task) : isS3BTask(task) ? s3bKeyNumbers(task) : isS34Task(task) ? s34KeyNumbers(task) : isS2BTask(task) ? s2bKeyNumbers(task) : s2KeyNumbers(task);
      }
    }
  }
}
