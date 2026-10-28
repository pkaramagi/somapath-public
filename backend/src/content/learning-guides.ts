import type { MathTask, PracticeDefinition, WorkbookDraft } from '@somapath/shared';
import { skillNote, TOPIC_NOTES } from './topic-notes.ts';
import { S2B_EXPLANATIONS, S2_EXPLANATIONS, S34_EXPLANATIONS } from './s2-notes.ts';
import { S3B_EXPLANATIONS } from './topics/s3b-business.ts';
import { S3C_EXPLANATIONS } from './topics/s3c-data.ts';

const BASES = 'A base tells us when to make a new group. In base five, five ones make one group of five, and five groups of five make one group of 25. In base ten, we make a new group each time we reach ten. A digit is one symbol in a number. Its place tells the size of the group it counts. The same number of objects can be written in different bases.';

const EXPLANATIONS: Record<MathTask['skill'], string> = {
  ...S2_EXPLANATIONS,
  ...S2B_EXPLANATIONS,
  ...S34_EXPLANATIONS,
  ...S3B_EXPLANATIONS,
  ...S3C_EXPLANATIONS,
  'business-case': 'Use the same business record throughout the problem. Include every cost. Profit is sales minus total cost. Express profit as a percentage of total cost. Use calculations to support any advice about a buyer’s offer.',
  'number-words': 'A million is 1,000,000. A billion is 1,000 million. A trillion is 1,000 billion. Split a large number into groups of three digits from the right. Read each group with its place name. Keep the unit, such as shillings, when you read the amount.',
  'number-property': 'Natural numbers start at 1 in this workbook. Whole numbers include zero. Integers include negative numbers, zero and positive numbers, with no fraction part. An even number is a whole number that leaves a remainder of 0 when divided by 2. An odd number is a whole number that leaves a remainder of 1 when divided by 2. A prime number is a whole number greater than 1 whose only factors are 1 and itself. A composite number has more than two. The number 1 is neither prime nor composite.',
  'prime-factors': 'A factor divides a number with no remainder. A prime number is a whole number greater than 1 whose only factors are 1 and itself. Keep splitting a number into factors until every factor is prime. Multiply the prime factors to check that they give the starting number.',
  'common-factor': 'A factor divides a number exactly. The highest common factor, or HCF, is the largest factor two numbers share. It helps us make the greatest number of identical groups. A multiple is a number in a times table. The lowest common multiple, or LCM, is the first positive multiple both numbers share. It helps us find when repeating events meet again.',
  divisibility: 'A divisibility test tells us whether a number divides exactly. For 2, check whether the last digit is even. For 3 or 9, add the digits and test that sum. For 4, test the last two digits; for 8, the last three. For 5, the last digit must be 0 or 5. For 6, both the 2 and 3 tests must pass. For 10, the last digit must be 0. For 11, the difference between alternating digit sums must be 0 or a multiple of 11.',
  'rational-calculation': 'A fraction describes equal parts. The numerator is the top number: it counts the parts. The denominator is the bottom number: it tells how many equal parts make one whole. A decimal writes tenths, hundredths and smaller parts using place value. Keep the measurement unit throughout a calculation. When dividing milk by the amount in one bottle, the result counts bottles.',
  'fraction-percent': 'A percentage is a number out of 100. To change a fraction to a percentage, multiply it by 100. To change a percentage back to a fraction, put it over 100 and simplify. For example, 25% = 25/100 = 1/4 = 0.25. These are different ways of describing the same part of a whole.',
  'percentage-amount': 'Percent means out of 100. To find a percentage of an amount, multiply the amount by the percentage and divide by 100. For example, 25% is one quarter. Always write the unit of the original amount in your answer: litres stay litres, and shillings stay shillings.',
  'coordinate-point': 'A coordinate pair gives a position. Write the horizontal x-number first, then the vertical y-number: (x, y). Start at zero where the axes cross. Positive x goes right; positive y goes up. Reflection makes a mirror image. Reflecting in the x-axis changes the sign of y; reflecting in the y-axis changes the sign of x. Reflecting in y = x swaps the two numbers.',
  'sequence-term': 'A sequence is an ordered list of numbers. Each number is a term. In this practice, the same amount is added each time. Find the first term and the amount added. To reach term n, make n minus 1 additions. Keep the unit: if terms count bags, the answer counts bags.',
  bearing: 'A bearing describes direction using degrees. Start from north and turn clockwise. North is 000 degrees, east is 090 degrees, south is 180 degrees and west is 270 degrees. Write three figures, including starting zeros. The local maps in these stories are fictional; they do not state actual bearings between Ugandan towns.',
  'missing-angle': 'The three inside angles of a triangle add to 180 degrees. Add the two known angles. Subtract their total from 180 degrees to find the missing angle. Every inside angle must be greater than zero. The degree symbol is °.',
  'line-equation': 'A straight line can be written as y = mx + c when it is not vertical. The gradient m is the change in y divided by the change in x. It tells us how steep the line is. The intercept c is the y-value where the line crosses the y-axis. Use a known point to find c after finding m.',
  algebra: 'A letter can stand for a number. In 3x, the 3 tells us to multiply x by 3. To evaluate an expression, replace the letter with its given number. To solve an equation, find the unknown number that makes both sides equal. Undo operations in reverse order, doing the same thing to both sides. Keep units clear.',
  business: 'Profit is sales minus all costs, including other expenses. Loss is all costs minus sales when costs are greater. Commission is a percentage fee. A discount is the amount taken off a price. An insurance premium is a payment for cover. Simple interest is principal × rate × time ÷ 100, using the original principal. Profit or loss percentage uses total cost as its base in these exercises. All money is in shillings; these are fictional examples.',
  'elapsed-time': 'The 24-hour clock runs from 00:00 to 23:59. One hour has 60 minutes. For times on the same day, subtract the starting time from the finishing time. For a journey that crosses midnight, count to midnight first, then add the time after midnight. Write the time unit in the answer.',
};

const KIND_EXPLANATIONS: Partial<Record<PracticeDefinition['kind'], string>> = {
  'base-conversion': BASES, 'base-place-value': BASES, 'base-arithmetic': BASES, 'base-abacus': BASES,
  'signed-integer': 'Integers are numbers without a fraction part, such as −2, −1, 0, 1 and 2. A plus or minus sign shows which side of zero a number is on. Positive numbers are above zero, such as money held or floors above ground. Negative numbers are below zero, such as money owed or floors below ground. On a number line, negative numbers are to the left of zero.',
  'integer-expression': 'Integers are numbers without a fraction part. A negative number can show money paid out or a fall in temperature. When a calculation has several steps, work out brackets first. Next do multiplication and division, from left to right. Then do addition and subtraction, from left to right.',
};

export function buildLearningGuide(objectiveId: string, definition: PracticeDefinition, example: NonNullable<WorkbookDraft['guide']>['example'], story: string): NonNullable<WorkbookDraft['guide']> {
  let explanation = definition.skill ? EXPLANATIONS[definition.skill] : KIND_EXPLANATIONS[definition.kind] ?? (definition.topicId === 'constructions'
    ? 'Parallel lines are straight lines that stay the same distance apart and never meet. Perpendicular lines meet at a right angle, which is 90 degrees. Use a ruler for straight lines. A set square helps you draw a right angle. Mark the right angle with a small square. A teacher checks the drawing and the labels.'
    : 'Data are recorded facts or counts. These sample counts are fictional. A tally chart groups marks in fives. A bar chart uses separate bars with heights matching the counts. Label both axes and use a consistent scale. Collect your own non-personal object counts and check that your chart matches them. A teacher checks the chart; there can be more than one correct scale or layout.');
  if (example.kind === 'math-task' && example.task.skill === 'rational-calculation' && example.task.format === 'decimal') explanation = 'Decimals show tenths, hundredths and smaller parts of a whole. When adding or subtracting, line up the decimal points. For multiplication, multiply the digits, then count the decimal places in both inputs. For division, multiply both numbers by the same power of ten until the divisor is a whole number. Keep the units: litres measure milk; bottles count containers.';
  const topic = TOPIC_NOTES[definition.topicId];
  const skill = skillNote(objectiveId, definition);
  return { title: `${definition.label}: a worked example`, context: story,
    explanation, example: { ...example, id: 'worked-example-q', prompt: 'Work through this example using the numbers or diagram below.' },
    keyWords: topic.keyWords, startingPoint: topic.startingPoint, summary: topic.summary, teacherNote: topic.teacher,
    ...(skill ? { steps: skill.steps, mistakes: skill.mistakes } : {}) };
}
