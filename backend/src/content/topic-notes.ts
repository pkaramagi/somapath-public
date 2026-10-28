import type { PracticeDefinition, TopicId } from '@somapath/shared';
import { S2_SKILL_NOTES, S2_TOPIC_NOTES, s2SkillNoteKey, type S2TopicKey } from './s2-notes.ts';
import { s2xAlgebraNotes } from './topics/s2x-algebra.ts';
import { s2xNumberNotes } from './topics/s2x-number.ts';
import { s2xGeometryNotes } from './topics/s2x-geometry.ts';
import { s2xSolidsSetsNotes } from './topics/s2x-solids-sets.ts';
import { s3xAlgebraNotes, s3xAlgebraTopicNotes } from './topics/s3x-algebra.ts';
import { s34xMixedNotes, s34xMixedTopicNotes } from './topics/s34x-mixed.ts';
import { s3bBusinessKeyWords, s3bBusinessNotes, s3bTopicNotes } from './topics/s3b-business.ts';
import { s3cDataNotes, s3cDataTopicNotes } from './topics/s3c-data.ts';

/**
 * Topic explanations, structured as the NCDC textbook specification asks for each chapter:
 * key words, an introduction that starts from what learners know, the method from known to
 * unknown, common mistakes and a summary. Teacher notes cite the NCDC S1 prototype teacher's
 * guide or the syllabus. All wording is original; the methods follow Ugandan S1 conventions
 * (base-division ladder, BODMAS, three-figure bearings, I = PRT ÷ 100).
 */
export interface KeyWord { term: string; meaning: string }
export interface TopicNote {
  keyWords: KeyWord[];
  startingPoint: string;
  summary: string[];
  teacher: { opening: string; source: string };
}
export interface SkillNote { steps: string[]; mistakes: string[] }

const GUIDE = 'NCDC Mathematics S1 prototype teacher’s guide';
const SYLLABUS = 'NCDC Mathematics syllabus (2019), suggested learning activities';

type S34TopicKey = keyof typeof s3xAlgebraTopicNotes | keyof typeof s34xMixedTopicNotes | keyof typeof s3bTopicNotes | keyof typeof s3cDataTopicNotes;
const S1_TOPIC_NOTES: Record<Exclude<TopicId, S2TopicKey | S34TopicKey>, TopicNote> = {
  'number-bases': {
    keyWords: [
      { term: 'Base', meaning: 'The size of the group we make before starting a new column. Base ten groups in tens.' },
      { term: 'Digit', meaning: 'One symbol in a number. In base five, the only digits are 0, 1, 2, 3 and 4.' },
      { term: 'Place value', meaning: 'What a column is worth: ones, then the base, then base × base, and so on.' },
      { term: 'Abacus', meaning: 'A frame with rods and beads. Each rod stands for one place value.' },
      { term: 'Remainder', meaning: 'What is left over after dividing. We use remainders to change from base ten.' },
    ],
    startingPoint: 'You already use groups in daily life. A week groups days in sevens, a dozen groups eggs in twelves, and our money and counting group in tens. A base just tells us the size of the group. The number 23 in base five means 2 groups of five and 3 ones, which is 13 in base ten.',
    summary: [
      'A base tells the size of each group; every digit must be smaller than the base.',
      'To change to base ten, multiply each digit by its place value and add.',
      'To change from base ten, divide by the base again and again, then read the remainders from the bottom up.',
      'To add or subtract in another base, work in columns from the right. Carry or borrow one group of the base, not ten. Changing to base ten is a good check.',
    ],
    teacher: { opening: 'Ask groups to list real-life situations that use grouping, such as days of the week (base seven), and say why that base fits. Then let learners make and read simple abaci.', source: `${GUIDE}, Topic 1, Activities 1.1–1.3` },
  },
  integers: {
    keyWords: [
      { term: 'Natural numbers', meaning: 'The counting numbers 1, 2, 3, …' },
      { term: 'Whole numbers', meaning: 'The natural numbers and zero: 0, 1, 2, 3, …' },
      { term: 'Integers', meaning: 'Whole numbers and their negatives, such as −3, −2, −1, 0, 1, 2, 3.' },
      { term: 'Directed number', meaning: 'A number with a sign that shows direction: + above or right of zero, − below or left.' },
      { term: 'Factor', meaning: 'A number that divides another exactly. 3 is a factor of 12.' },
      { term: 'Prime number', meaning: 'A whole number greater than 1 whose only factors are 1 and itself. 1 is not prime.' },
      { term: 'HCF and LCM', meaning: 'The highest common factor and the lowest common multiple of two or more numbers.' },
    ],
    startingPoint: 'You met counting numbers, even and odd numbers and times tables in primary school. Now we add zero and negative numbers. A floor below the ground, money you owe and a temperature below zero are all negative integers.',
    summary: [
      'Integers include negative numbers, zero and positive numbers.',
      'On a number line, numbers increase to the right and decrease to the left.',
      'Use BODMAS: brackets, of, division and multiplication, then addition and subtraction.',
      'Prime factors, HCF and LCM help us share things equally and find when events happen together.',
    ],
    teacher: { opening: 'Let groups discuss what natural numbers are, then read and write large numbers using a place-value grid. Use real-life situations such as money owed and temperatures to introduce directed numbers.', source: `${GUIDE}, Topic 2, Activities 2.1–2.5` },
  },
  fractions: {
    keyWords: [
      { term: 'Numerator', meaning: 'The top number of a fraction. It counts the parts we have.' },
      { term: 'Denominator', meaning: 'The bottom number. It tells how many equal parts make one whole.' },
      { term: 'Mixed number', meaning: 'A whole number and a fraction together, such as 2 1/4.' },
      { term: 'Simplest form', meaning: 'A fraction whose numerator and denominator have no common factor except 1.' },
      { term: 'Decimal', meaning: 'A way of writing tenths, hundredths and smaller parts using place value.' },
      { term: 'Percentage', meaning: 'A number out of 100. 25% means 25 out of 100.' },
    ],
    startingPoint: 'When a pineapple is cut into 4 equal pieces, each piece is one quarter, 1/4. You also know that half of 10,000 shillings is 5,000 shillings. Fractions, decimals and percentages are three ways of writing the same part of a whole.',
    summary: [
      'To add or subtract fractions, change them to a common denominator first.',
      'To multiply, multiply the numerators and the denominators; to divide, multiply by the reciprocal.',
      'Always give a fraction in its simplest form.',
      'To change a fraction or decimal to a percentage, multiply by 100.',
    ],
    teacher: { opening: 'Let learners describe the types of fractions they know and shade parts of shapes. Move from fractions of real objects to fractions of amounts of money.', source: `${GUIDE}, Topic 3, Sub-topic 3.1 and Activity 3.1` },
  },
  coordinates: {
    keyWords: [
      { term: 'Origin', meaning: 'The point (0, 0) where the two axes cross.' },
      { term: 'x-axis', meaning: 'The horizontal number line.' },
      { term: 'y-axis', meaning: 'The vertical number line.' },
      { term: 'Coordinates', meaning: 'A pair (x, y) that gives the position of a point. x always comes first.' },
      { term: 'Quadrant', meaning: 'One of the four parts of the grid made by the axes.' },
    ],
    startingPoint: 'To tell a friend where you sit in class, you might say "row 3, desk 2". Coordinates work the same way: one number tells you how far to go across, and the other tells you how far to go up or down.',
    summary: [
      'Write coordinates as (x, y): across first, then up or down.',
      'Start every point at the origin.',
      'Negative x means left; negative y means down.',
    ],
    teacher: { opening: 'Learners use what they learned in primary school to plot points on grid paper, then display their graphs for class comments.', source: `${GUIDE}, Topic 4, Activity 4.1` },
  },
  constructions: {
    keyWords: [
      { term: 'Parallel lines', meaning: 'Lines that stay the same distance apart and never meet.' },
      { term: 'Perpendicular lines', meaning: 'Lines that meet at a right angle (90°).' },
      { term: 'Set square', meaning: 'A triangle-shaped tool with a right angle, used to draw parallel and perpendicular lines.' },
      { term: 'Pair of compasses', meaning: 'A tool for drawing arcs and circles.' },
      { term: 'Bisect', meaning: 'Cut into two equal parts.' },
    ],
    startingPoint: 'Look around the classroom. The edges of the door are parallel, and the floor meets the wall at a right angle. Builders use these ideas when they set out the foundation of a house.',
    summary: [
      'Parallel lines never meet; perpendicular lines meet at 90°.',
      'Use a sharp pencil, a ruler and a set square or a pair of compasses.',
      'Label every line and mark right angles with a small square.',
    ],
    teacher: { opening: 'Make sure learners have grid paper and mathematical sets. Let them draw perpendicular and parallel lines and identify them in their surroundings.', source: `${GUIDE}, Topic 5, Activities 5.1–5.2` },
  },
  sequences: {
    keyWords: [
      { term: 'Sequence', meaning: 'A list of numbers that follows a rule.' },
      { term: 'Term', meaning: 'One number in a sequence. The first term is the first number.' },
      { term: 'Common difference', meaning: 'The amount added each time in the sequence.' },
      { term: 'nth term', meaning: 'A rule that gives any term from its position, n.' },
    ],
    startingPoint: 'You know the times tables: 3, 6, 9, 12 goes up by 3 each time. Chairs in a hall, seedlings in rows and bricks in a wall often grow in patterns like this. Spotting the pattern lets you predict what comes next.',
    summary: [
      'Find the common difference by subtracting one term from the next.',
      'Term n = first term + (n − 1) × common difference.',
      'Check your rule with a term you already know.',
    ],
    teacher: { opening: 'Let learners revise multiples from primary school, then identify number patterns in groups and explain how each pattern grows.', source: `${GUIDE}, Topic 6, Activity 6.1` },
  },
  bearings: {
    keyWords: [
      { term: 'Compass points', meaning: 'North, east, south and west, with north-east, south-east, south-west and north-west between them.' },
      { term: 'Clockwise', meaning: 'The direction the hands of a clock turn.' },
      { term: 'Bearing', meaning: 'An angle measured clockwise from north.' },
      { term: 'Three-figure bearing', meaning: 'A bearing written with three digits, such as 045° or 270°.' },
      { term: 'Back bearing', meaning: 'The bearing for the return journey. It differs by 180°.' },
    ],
    startingPoint: 'When you give directions to your home, you might say "go towards the market, then turn right". Pilots, sailors and map readers need something more exact, so they measure the angle from north.',
    summary: [
      'Always start from north and turn clockwise.',
      'Write bearings with three figures: north is 000°.',
      'Each compass point is 45° from the next one.',
      'For the return journey, add or subtract 180°.',
    ],
    teacher: { opening: 'Let learners turn from one compass direction to another, for example north to south, and state the angle turned. Discuss the difference between a direction and a bearing.', source: `${GUIDE}, Topic 7, Activity 7.1` },
  },
  angles: {
    keyWords: [
      { term: 'Angle', meaning: 'The amount of turn between two lines that meet.' },
      { term: 'Acute angle', meaning: 'An angle less than 90°.' },
      { term: 'Obtuse angle', meaning: 'An angle between 90° and 180°.' },
      { term: 'Triangle', meaning: 'A shape with three sides. Its three inside angles add up to 180°.' },
      { term: 'Isosceles triangle', meaning: 'A triangle with two equal sides and two equal angles.' },
    ],
    startingPoint: 'The corner of a book is a right angle, 90°. A straight road is a straight angle, 180°. If you tear the three corners off a paper triangle and put them together, they make a straight line, so they add up to 180°.',
    summary: [
      'Angles on a straight line add up to 180°.',
      'The three angles inside a triangle add up to 180°.',
      'Give a reason, such as "angles in a triangle", for every step.',
    ],
    teacher: { opening: 'Learners should own a mathematical set. Let them identify objects in the classroom that form angles, then measure the angles they make.', source: `${GUIDE}, Topic 8, Activity 8.1` },
  },
  data: {
    keyWords: [
      { term: 'Data', meaning: 'Facts or counts collected to answer a question.' },
      { term: 'Tally', meaning: 'Strokes used to count, grouped in fives with the fifth stroke across the other four.' },
      { term: 'Frequency', meaning: 'How many times something happens.' },
      { term: 'Bar chart', meaning: 'A chart with separate bars whose heights show the frequencies.' },
      { term: 'Scale', meaning: 'The equal steps marked on an axis.' },
    ],
    startingPoint: 'Your school already collects data: the register counts learners, and the canteen counts plates of food. Organising counts in a table and a chart makes them easy to read and compare.',
    summary: [
      'Record data with tally marks in groups of five.',
      'Count the tallies to get each frequency.',
      'Draw bars of equal width with gaps, on a labelled scale that starts at zero.',
      'Never collect personal information about people without permission.',
    ],
    teacher: { opening: 'Let learners work in pairs to classify information as qualitative or quantitative data, then collect simple data from their surroundings.', source: `${GUIDE}, Topic 9, Sub-topic 9.1 and Activity 9.1` },
  },
  reflection: {
    keyWords: [
      { term: 'Mirror line', meaning: 'The line that a shape is reflected in, like a mirror.' },
      { term: 'Object', meaning: 'The point or shape before reflection.' },
      { term: 'Image', meaning: 'The point or shape after reflection, often written with a dash, such as P′.' },
      { term: 'Line of symmetry', meaning: 'A line that cuts a shape into two halves that match exactly.' },
    ],
    startingPoint: 'Fold a sheet of paper, put a drop of ink on one side, then press the sides together. The two halves match. Your reflection in a mirror is just as far behind the mirror as you are in front of it.',
    summary: [
      'The image is the same distance from the mirror line as the object, on the other side.',
      'Reflecting in the x-axis changes the sign of y: (x, y) becomes (x, −y).',
      'Reflecting in the y-axis changes the sign of x: (x, y) becomes (−x, y).',
      'Reflecting in the line y = x swaps the coordinates: (x, y) becomes (y, x).',
    ],
    teacher: { opening: 'Let learners identify lines of symmetry in letters and shapes, then reflect simple shapes on the Cartesian plane and mark each other’s work.', source: `${GUIDE}, Topic 10, Activities 10.1–10.2` },
  },
  lines: {
    keyWords: [
      { term: 'Gradient', meaning: 'How steep a line is: change in y ÷ change in x.' },
      { term: 'y-intercept', meaning: 'Where the line crosses the y-axis.' },
      { term: 'Equation of a line', meaning: 'A rule linking x and y for every point on the line, such as y = 2x + 1.' },
      { term: 'Table of values', meaning: 'A table of x-values and the y-values the rule gives.' },
    ],
    startingPoint: 'Plot the points (3, 0), (3, 1) and (3, 2). Every point has x = 3, so x = 3 is the equation of that line. Every straight line has a rule like this that links x and y.',
    summary: [
      'A straight line can be written as y = mx + c.',
      'm is the gradient: change in y ÷ change in x.',
      'c is the y-intercept, found by substituting one point.',
      'Check the equation with the other point.',
    ],
    teacher: { opening: 'Begin with function machines: put numbers in, record the outputs, and write the rule. Then link the rule to points on a line.', source: `${GUIDE}, Topic 11, Sub-topics 11.1–11.2` },
  },
  algebra: {
    keyWords: [
      { term: 'Variable', meaning: 'A letter that stands for a number, such as x.' },
      { term: 'Expression', meaning: 'Letters and numbers joined by operations, with no equals sign, such as 3x + 2.' },
      { term: 'Substitute', meaning: 'Replace a letter with its given number.' },
      { term: 'Equation', meaning: 'A statement that two expressions are equal, such as 3x + 2 = 14.' },
      { term: 'Solve', meaning: 'Find the value of the letter that makes the equation true.' },
    ],
    startingPoint: 'A number machine takes a number, multiplies it by 3 and adds 2. If you put in 4, out comes 14. Algebra writes this machine as 3x + 2, where x is the number you put in.',
    summary: [
      'To evaluate, substitute the number for the letter, then use BODMAS.',
      'To solve, do the same operation to both sides of the equation.',
      'Undo adding or subtracting first, then multiplying or dividing.',
      'Check your answer in the original equation.',
    ],
    teacher: { opening: 'Use number machines and ask learners to write the equivalent algebraic expressions, then build equations from simple word problems.', source: `${SYLLABUS}, Algebra 1 (printed page 26)` },
  },
  business: {
    keyWords: [
      { term: 'Cost price', meaning: 'What a trader pays for goods, plus expenses such as transport.' },
      { term: 'Selling price', meaning: 'The money received when the goods are sold.' },
      { term: 'Profit and loss', meaning: 'Profit = selling price − cost price. Loss = cost price − selling price.' },
      { term: 'Commission and discount', meaning: 'Commission is a percentage paid to an agent; a discount is an amount taken off a price.' },
      { term: 'Simple interest', meaning: 'Money earned on savings or paid on a loan: I = P × R × T ÷ 100.' },
    ],
    startingPoint: 'Shopkeepers buy goods from wholesalers and sell them at a higher price to make a living. If a trader buys a goat for 200,000 shillings and sells it for 250,000 shillings, the profit is 50,000 shillings.',
    summary: [
      'Include every expense in the cost price.',
      'Profit or loss percentage = profit or loss ÷ cost price × 100.',
      'Simple interest I = P × R × T ÷ 100, with T in years and R per annum.',
      'Commission, discount and premium are percentages of the given amount.',
    ],
    teacher: { opening: 'Let learners set up imaginary shops in the classroom, choose cost and selling prices, and calculate the profit for each item. Discuss why traders make losses and why people buy insurance.', source: `${SYLLABUS}, Business arithmetic (printed page 27)` },
  },
  time: {
    keyWords: [
      { term: '24-hour clock', meaning: 'Time from 00:00 at midnight to 23:59. 3:30 p.m. is 15:30.' },
      { term: 'a.m. and p.m.', meaning: 'a.m. is from midnight to midday; p.m. is from midday to midnight.' },
      { term: 'Duration', meaning: 'How long something takes, from the start to the end.' },
      { term: 'Timetable', meaning: 'A table showing when things start, depart or arrive.' },
    ],
    startingPoint: 'Bus and ferry timetables, school timetables and football fixtures all use time. Buses usually show times in the 24-hour clock, so a bus at 18:30 leaves at half past six in the evening.',
    summary: [
      'One hour has 60 minutes; one day has 24 hours.',
      'For a p.m. time, add 12 to the hours to write it in the 24-hour clock.',
      'For a journey after midnight, count to midnight first, then add the rest.',
    ],
    teacher: { opening: 'Let learners tell the time, convert between the 12-hour and 24-hour clocks, and read real bus timetables.', source: `${GUIDE}, Topic 12 (Time and time tables), Sub-topics 12.1–12.4` },
  },
};

export const TOPIC_NOTES: Record<TopicId, TopicNote> = { ...S1_TOPIC_NOTES, ...S2_TOPIC_NOTES, ...s3xAlgebraTopicNotes, ...s34xMixedTopicNotes, ...s3bTopicNotes, ...s3cDataTopicNotes,
  'business-3': { ...s3xAlgebraTopicNotes['business-3'], keyWords: [...s3xAlgebraTopicNotes['business-3'].keyWords, ...s3bBusinessKeyWords] } };

const SKILL_NOTES: Record<string, SkillNote> = {
  ...S2_SKILL_NOTES,
  'base-abacus': {
    steps: ['Start from the rod on the right: it counts ones.', 'Each rod to the left is worth base times the rod before it.', 'Count the beads on each rod; that count is the digit.', 'Write the digits from left to right and show the base.'],
    mistakes: ['A rod can never hold as many beads as the base.', 'Write 0 for an empty rod; do not skip it.'],
  },
  'base-conversion': {
    steps: ['To change to base ten, write each digit times its place value.', 'Work out each product and add them.', 'To change from base ten, divide by the new base and write the remainder.', 'Keep dividing the answer until you reach 0.', 'Read the remainders from the bottom up.', 'To change between two other bases, go through base ten.'],
    mistakes: ['Reading the remainders from the top down gives the wrong number.', 'Every digit in the answer must be smaller than the base.'],
  },
  'base-place-value': {
    steps: ['Write the place values above the digits, starting with 1 on the right.', 'Each place to the left is worth base times the place before it.', 'Multiply the digit by its place value.'],
    mistakes: ['The place on the right is worth 1, not the base.', 'Give the value in base ten unless the question asks otherwise.'],
  },
  'base-arithmetic': {
    steps: ['Change each number to base ten.', 'Work out the calculation in base ten.', 'Change the answer back to the given base using the division ladder.', 'Check that every digit is smaller than the base.'],
    mistakes: ['When adding in a column, carry when you reach the base, not ten.', 'Write the base with your answer.'],
  },
  'signed-integer': {
    steps: ['Decide what zero stands for, such as ground level or no money.', 'Use + for above zero, money held or a rise.', 'Use − for below zero, money owed or a fall.', 'Write the sign in front of the number.'],
    mistakes: ['Zero is neither positive nor negative.', 'Do not leave out the sign of a negative number.'],
  },
  'integer-expression': {
    steps: ['Work out any brackets first.', 'Then do multiplication and division, from left to right.', 'Then do addition and subtraction, from left to right.', 'Put negative numbers in brackets, such as 8 × (−4).'],
    mistakes: ['Working strictly from left to right ignores BODMAS.', 'Subtracting a negative is the same as adding: 5 − (−2) = 7.', 'Like signs give +; unlike signs give − when multiplying or dividing.'],
  },
  'number-words': {
    steps: ['Split the digits into groups of three from the right.', 'Name each group: ones, thousands, millions, billions, trillions.', 'Read each group as a number from 1 to 999, then say its name.', 'To write in figures, fill each group with three digits, using zeros where needed.'],
    mistakes: ['Do not leave out zeros in an empty group, such as 2,004,000.', 'Keep the unit, such as shillings, in the answer.'],
  },
  'number-property-sets': {
    steps: ['Ask: is the number positive and whole? Then it is a natural number.', 'Is it zero or a natural number? Then it is a whole number.', 'Is it a whole number or the negative of one? Then it is an integer.', 'Give your reason using these definitions.'],
    mistakes: ['Zero is a whole number but not a natural number.', 'Every natural number is also a whole number and an integer.'],
  },
  'number-property-kinds': {
    steps: ['Divide by 2. A remainder of 0 means even; a remainder of 1 means odd.', 'List the factors of the number.', 'A whole number greater than 1 whose only factors are 1 and itself is prime.', 'More than two factors means composite.'],
    mistakes: ['1 is neither prime nor composite.', '2 is the only even prime number.'],
  },
  'prime-factors': {
    steps: ['Divide by the smallest prime that divides exactly, starting with 2.', 'Keep dividing the answer by primes until you reach 1.', 'Write the number as the product of all the primes you used.', 'You may write repeated primes as powers, such as 2² × 3.'],
    mistakes: ['Do not use a composite number, such as 4 or 6, as a factor.', 'Multiply your primes together to check that they give the number.'],
  },
  'common-factor': {
    steps: ['For the HCF, list the factors of each number and choose the largest one they share.', 'Or use prime factors: multiply the primes the numbers share.', 'For the LCM, list multiples of each number until one appears in both lists.', 'Or use LCM = first number × second number ÷ HCF.'],
    mistakes: ['The HCF cannot be bigger than the smaller number.', 'The LCM cannot be smaller than the bigger number.', 'Use the HCF to share into equal groups; use the LCM to find when events happen together.'],
  },
  divisibility: {
    steps: ['By 2: the last digit is even. By 5: the last digit is 0 or 5. By 10: the last digit is 0.', 'By 3: the sum of the digits divides by 3. By 9: the sum divides by 9.', 'By 4: the last two digits divide by 4. By 8: the last three digits divide by 8.', 'By 6: the number passes the tests for 2 and 3.', 'By 11: the difference between the sums of alternate digits is 0 or divides by 11.'],
    mistakes: ['Passing the test for 3 does not mean the number divides by 9.', 'State the test you used as your reason.'],
  },
  'rational-calculation-fraction': {
    steps: ['Change mixed numbers to improper fractions.', 'To add or subtract, find the LCM of the denominators and make equivalent fractions.', 'Add or subtract the numerators; keep the denominator.', 'To multiply, multiply the numerators and the denominators.', 'To divide, turn the second fraction upside down and multiply.', 'Simplify, and change an improper answer to a mixed number if asked.'],
    mistakes: ['Never add the denominators together.', 'Always give the answer in its simplest form.'],
  },
  'rational-calculation-decimal': {
    steps: ['To add or subtract, line up the decimal points.', 'To multiply, multiply as whole numbers, then count the decimal places in the question.', 'To divide, multiply both numbers by 10 until the divisor is a whole number.', 'Write the unit with the answer.'],
    mistakes: ['Misplacing the decimal point changes the answer by 10 times or more.', 'Fill empty places with zeros before adding, such as 2.50 + 1.75.'],
  },
  'fraction-percent': {
    steps: ['To change a fraction or decimal to a percentage, multiply by 100.', 'To change a percentage to a fraction, put it over 100 and simplify.', 'To change a percentage to a decimal, divide by 100.'],
    mistakes: ['Write the % sign with a percentage answer.', 'Simplify the fraction fully.'],
  },
  'percentage-amount': {
    steps: ['Write the percentage as a fraction over 100.', 'Multiply it by the amount.', 'Keep the unit of the amount, such as shillings or kilograms.'],
    mistakes: ['The answer is part of the amount, so it should be smaller when the percentage is under 100%.', 'Do not add the percentage to the amount unless the question asks for a new total.'],
  },
  'coordinate-point': {
    steps: ['Start at the origin (0, 0).', 'Move across for x: right if positive, left if negative.', 'Then move up for positive y or down for negative y.', 'Write the point as (x, y).'],
    mistakes: ['Writing (y, x) instead of (x, y) gives a different point.', 'Count grid units from the origin, not from the edge of the paper.'],
  },
  reflection: {
    steps: ['Find the distance from the point to the mirror line.', 'Go the same distance on the other side of the line.', 'Use the rules: x-axis (x, −y); y-axis (−x, y); y = x swaps to (y, x).', 'Label the image with a dash, such as P′.'],
    mistakes: ['Measure distances at right angles to the mirror line.', 'A point on the mirror line is its own image.'],
  },
  construction: {
    steps: ['Draw the first line with a ruler and label its ends.', 'For a parallel line, slide a set square along a ruler and draw at the stated distance.', 'For a perpendicular line, place one edge of the set square along the line and draw along the right-angle edge.', 'Measure to check, then label the lines and mark right angles.'],
    mistakes: ['A thick or blunt pencil makes the construction inaccurate.', 'Do not rub out construction arcs or marks.'],
  },
  data: {
    steps: ['Read or collect the counts and write them in a table.', 'Make tally marks in groups of five.', 'Choose a scale with equal steps that starts at zero.', 'Draw bars of equal width with gaps, and label both axes and the title.'],
    mistakes: ['Unequal steps on the scale make the chart misleading.', 'Check that the total of the frequencies matches the data.'],
  },
  'sequence-term': {
    steps: ['Subtract each term from the next to find the common difference.', 'Count how many steps are needed: position − 1.', 'Multiply the number of steps by the common difference.', 'Add this to the first term.'],
    mistakes: ['The 10th term needs 9 steps, not 10.', 'Check your rule with the second or third term.'],
  },
  bearing: {
    steps: ['Draw a north line at the starting point.', 'Turn clockwise from north to the direction you want.', 'Each compass point is 45° from the next.', 'Write the angle with three figures, adding zeros in front if needed.'],
    mistakes: ['Measuring anticlockwise gives the wrong bearing.', 'Write 045°, not 45°.'],
  },
  'missing-angle': {
    steps: ['Add the angles you know.', 'Subtract the total from 180°.', 'Write the answer in degrees and give the reason: angles in a triangle add up to 180°.'],
    mistakes: ['Every angle in a triangle must be greater than 0°.', 'Check that all three angles add up to 180°.'],
  },
  'line-equation': {
    steps: ['Find the gradient: m = (change in y) ÷ (change in x).', 'Substitute one point and m into y = mx + c.', 'Solve for c.', 'Write y = mx + c and check it with the other point.'],
    mistakes: ['Subtract the coordinates in the same order for y and for x.', 'Take care with negative signs when you substitute.'],
  },
  'algebra-evaluate': {
    steps: ['Write the expression.', 'Replace the letter with its number, using brackets.', 'Multiply before you add or subtract.', 'Write the answer with its unit.'],
    mistakes: ['3x means 3 × x, not 3 followed by x.', 'Use brackets when you substitute a negative number.'],
  },
  'algebra-solve': {
    steps: ['Undo adding or subtracting: do the same to both sides.', 'Undo multiplying: divide both sides by the number in front of x.', 'Write the value of x.', 'Check by substituting into the original equation.'],
    mistakes: ['Whatever you do to one side, do the same to the other side.', 'Say what x stands for and give its unit.'],
  },
  business: {
    steps: ['Find the total cost: buying price plus all expenses.', 'Profit = selling price − total cost; loss = total cost − selling price.', 'Commission, discount and premium = rate ÷ 100 × amount.', 'Write the answer in shillings.'],
    mistakes: ['Forgetting expenses such as transport makes the profit too big.', 'A discount is the amount taken off, not the new price.'],
  },
  'business-percent': {
    steps: ['Find the total cost price.', 'Find the profit or loss.', 'Divide by the cost price and multiply by 100.', 'Say whether it is a profit or a loss.'],
    mistakes: ['Use the cost price, not the selling price, as the base.', 'Write the % sign and the word profit or loss.'],
  },
  'simple-interest': {
    steps: ['Identify the principal P, the rate R per annum and the time T in years.', 'Use I = P × R × T ÷ 100.', 'If the question asks for the amount, add the interest to the principal.'],
    mistakes: ['Do not forget to divide by 100.', 'Change months to years before you substitute: 6 months = 6/12 years.'],
  },
  'elapsed-time': {
    steps: ['Change both times to minutes after midnight: hours × 60 + minutes.', 'If the journey ends the next day, add 24 × 60 = 1,440 minutes to the finish.', 'Subtract the start from the finish.', 'Change to hours and minutes if asked.'],
    mistakes: ['An hour has 60 minutes, not 100: 8:50 + 20 minutes is 9:10.', 'Check whether the journey passes midnight.'],
  },
};

/** The note key for an outcome: most follow the skill; some outcomes share a skill but need different steps. */
export function skillNoteKey(objectiveId: string, definition: PracticeDefinition): string {
  if (definition.topicId === 'reflection') return 'reflection';
  if (definition.topicId === 'constructions') return 'construction';
  if (definition.topicId === 'data') return 'data';
  if (!definition.skill) return definition.kind;
  const s2 = s2SkillNoteKey(objectiveId, definition.skill);
  if (s2) return s2;
  if (definition.skill === 'number-property') return objectiveId.endsWith('INT-B') ? 'number-property-sets' : 'number-property-kinds';
  if (definition.skill === 'rational-calculation') return objectiveId.endsWith('FPD-D') ? 'rational-calculation-decimal' : 'rational-calculation-fraction';
  if (definition.skill === 'algebra') return objectiveId.endsWith('ALG-E') ? 'algebra-solve' : 'algebra-evaluate';
  if (definition.skill === 'business') return objectiveId.endsWith('BUS-B') ? 'business-percent' : objectiveId.endsWith('BUS-C') ? 'simple-interest' : 'business';
  return definition.skill;
}

/** Notes written per outcome for the later Senior 2 outcomes, by outcome code such as 'VEC-A'. */
const OUTCOME_NOTES: Readonly<Record<string, SkillNote>> = { ...s2xAlgebraNotes, ...s2xNumberNotes, ...s2xGeometryNotes, ...s2xSolidsSetsNotes, ...s3xAlgebraNotes, ...s34xMixedNotes, ...s3bBusinessNotes, ...s3cDataNotes };

export function skillNote(objectiveId: string, definition: PracticeDefinition): SkillNote | undefined {
  const code = /-S[2-4]-T\d-(.+)$/.exec(objectiveId)?.[1];
  if (code && OUTCOME_NOTES[code]) return OUTCOME_NOTES[code];
  return SKILL_NOTES[skillNoteKey(objectiveId, definition)];
}
