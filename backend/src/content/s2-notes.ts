import type { S2BTask, S2Task, S34Task } from '@somapath/shared';
import type { SkillNote, TopicNote } from './topic-notes.ts';

/**
 * Senior 2 explanations in the same textbook-specification order as S1. Wording is original;
 * methods follow Ugandan S2 conventions. Teacher notes cite the NCDC syllabus activities and,
 * where they exist, the 2022 S1/S2 sample assessment items.
 */
const SYLLABUS = (topic: string) => `NCDC Mathematics syllabus (2019), Senior 2 ${topic}, suggested learning activities`;
const SAMPLES = 'NCDC S.1 & S.2 sample assessment items (2022)';

export type S2TopicKey = 'mappings' | 'vectors' | 'graphs' | 'indices' | 'inequalities' | 'quadratics' | 'similarity' | 'circles' | 'rotation' | 'length-area' | 'solids' | 'surds' | 'sets';

export const S2_TOPIC_NOTES: Record<S2TopicKey, TopicNote> = {
  mappings: {
    keyWords: [
      { term: 'Relation', meaning: 'A rule that pairs members of one set with members of another, such as "is the capital of".' },
      { term: 'Arrow diagram (mapping)', meaning: 'Two ovals of members with arrows showing which member goes to which.' },
      { term: 'Domain', meaning: 'The set of first members, the inputs.' },
      { term: 'Range', meaning: 'The set of second members that are used, the outputs or images.' },
      { term: 'Function', meaning: 'A relation where every input has exactly one output.' },
    ],
    startingPoint: 'You already pair things every day: each learner has one class, each town has one district, and one person can have several phone numbers. A relation records such pairs. Some pairings send each input to one output only; these are called functions.',
    summary: ['A relation can be shown as ordered pairs or as an arrow diagram.', 'The domain is the set of inputs; the range is the set of outputs used.', 'Write each member once when you list a set.', 'A function sends every input to exactly one output; one input with two outputs means it is not a function.'],
    teacher: { opening: 'Let groups pair real things, such as mountains with countries, and draw arrow diagrams. Ask which pairings could be called functions and why.', source: `${SYLLABUS('Topic 1')}; ${SAMPLES}, short item 2` },
  },
  vectors: {
    keyWords: [
      { term: 'Vector', meaning: 'A quantity with size and direction, such as a movement of 3 units right and 2 up.' },
      { term: 'Scalar', meaning: 'A quantity with size only, such as a mass of 5 kg.' },
      { term: 'Translation', meaning: 'A slide of every point of a shape by the same vector.' },
      { term: 'Image', meaning: 'The new position of a shape after a transformation.' },
    ],
    startingPoint: 'When you give directions, you say how far and which way: "walk 3 steps forward and 2 to the right". A vector records exactly that. Sliding a shape by the same vector moves every point the same way.',
    summary: ['A vector has size and direction; a scalar has size only.', 'A translation moves every point by the same vector.', 'Add the vector to each object point to get the image point.'],
    teacher: { opening: 'Let learners slide tracing paper across a grid and describe each movement as across and up or down.', source: SYLLABUS('Topic 2') },
  },
  graphs: {
    keyWords: [
      { term: 'Relation', meaning: 'A rule linking x and y, such as y = 2x + 3.' },
      { term: 'Table of values', meaning: 'A table of chosen x values and the y value each one gives.' },
      { term: 'Substitute', meaning: 'Replace a letter with a number.' },
      { term: 'Scale', meaning: 'How many units each centimetre or square on the axes stands for.' },
      { term: 'Gradient', meaning: 'How much y changes each time x goes up by 1.' },
    ],
    startingPoint: 'A boda boda fare that starts at a fixed charge and goes up for each kilometre follows a rule. If you work out the fare for 0, 1, 2 and 3 kilometres, you get a table. Plotting the table gives a straight line.',
    summary: ['Choose x values, substitute each one into the rule, and record y.', 'Take care with negative numbers: multiply first, then add or subtract.', 'Choose a scale that fits all the values on the graph paper.', 'Points from a rule like y = mx + c lie on a straight line.'],
    teacher: { opening: 'Generate graphs from real situations, such as fares, savings or bus journeys, and let learners build the table before plotting.', source: SYLLABUS('Topic 3') },
  },
  indices: {
    keyWords: [
      { term: 'Significant figures', meaning: 'The digits that carry meaning, counted from the first non-zero digit.' },
      { term: 'Standard form', meaning: 'A number written as A × 10^n, where 1 ≤ A < 10.' },
      { term: 'Base and index', meaning: 'In 2^5, the base is 2 and the index (power) is 5.' },
      { term: 'Laws of indices', meaning: 'Rules for multiplying, dividing and raising powers of the same base.' },
      { term: 'Round', meaning: 'Write a number with fewer figures, keeping it close to the true value.' },
    ],
    startingPoint: 'Reports round large numbers so they are easy to remember: a population of 287,456 becomes about 290,000. Scientists write very large and very small numbers in standard form, and 2 × 2 × 2 × 2 × 2 is written as 2^5.',
    summary: ['Significant figures start at the first non-zero digit; look at the next digit to round.', 'In standard form, A is at least 1 and less than 10, and n counts how far the decimal point moves.', 'Multiply powers of the same base: add the indices. Divide: subtract them.', 'A power of a power: multiply the indices.'],
    teacher: { opening: 'Let learners fold a strip of paper repeatedly and record the number of parts in index form, then explore large numbers in the news in standard form.', source: SYLLABUS('Topic 4') },
  },
  inequalities: {
    keyWords: [
      { term: 'Inequality', meaning: 'A statement that one amount is bigger or smaller than another.' },
      { term: 'Symbols', meaning: '< less than, > greater than, ≤ less than or equal to, ≥ greater than or equal to.' },
      { term: 'Solve', meaning: 'Find all the values of x that make the inequality true.' },
      { term: 'Number line', meaning: 'A line of numbers; an open circle shows < or >, a filled circle shows ≤ or ≥.' },
    ],
    startingPoint: 'A sign at a bridge says a lorry must weigh at most 10 tonnes. "At most" means less than or equal to. Many rules in life are inequalities: you must be at least 18 to vote, and you can spend no more than your budget.',
    summary: ['Solve an inequality like an equation: do the same to both sides.', 'Multiplying or dividing both sides by a negative number reverses the sign.', 'Check by testing a value from your answer.', 'Show the answer on a number line with an open or filled circle.'],
    teacher: { opening: 'Match inequalities with number-line pictures, then solve simple inequalities and test values on each side of the boundary.', source: SYLLABUS('Topic 5') },
  },
  quadratics: {
    keyWords: [
      { term: 'Expand', meaning: 'Multiply out brackets so there are no brackets left.' },
      { term: 'Quadratic expression', meaning: 'An expression whose highest power of x is x^2, such as x^2 + 5x + 6.' },
      { term: 'Factorise', meaning: 'Write an expression as a product of brackets; the opposite of expanding.' },
      { term: 'Difference of two squares', meaning: 'x^2 − a^2 = (x − a)(x + a).' },
      { term: 'Root (solution)', meaning: 'A value of x that makes an equation true.' },
    ],
    startingPoint: 'The area of a rectangle is length × width. If the sides are (x + 2) and (x + 3) metres, the area is (x + 2)(x + 3). Multiplying out gives one expression, x^2 + 5x + 6. Going backwards, from the area to the sides, is factorising.',
    summary: ['To expand two brackets, multiply each term in the first by each term in the second, then collect like terms.', 'To factorise x^2 + bx + c, find two numbers that multiply to c and add to b.', 'If two factors multiply to 0, one of them must be 0.', 'Check each root by substituting it back into the equation.'],
    teacher: { opening: 'Use rectangles split into four parts to model (a + b)(c + d), then reverse the process to factorise. Link the sum-and-product puzzle to solving quadratic equations.', source: SYLLABUS('Topic 6') },
  },
  similarity: {
    keyWords: [
      { term: 'Similar figures', meaning: 'Figures with the same shape: equal angles and sides in the same ratio.' },
      { term: 'Scale factor', meaning: 'The number every length is multiplied by; k = new length ÷ old length.' },
      { term: 'Enlargement', meaning: 'A transformation that changes size but keeps shape.' },
      { term: 'Area scale factor', meaning: 'k^2: areas are multiplied by the square of the linear scale factor.' },
      { term: 'Volume scale factor', meaning: 'k^3: volumes are multiplied by the cube of the linear scale factor.' },
    ],
    startingPoint: 'A photograph enlarged to twice the width is also twice the height; nothing looks stretched. Shapes like this are similar. Doubling every length makes the area four times as big and the volume eight times as big.',
    summary: ['In similar figures, corresponding lengths are in the same ratio.', 'Find the linear scale factor k from a pair of corresponding lengths.', 'Areas scale by k^2 and volumes by k^3.', 'Check that the larger figure gives the larger answer.'],
    teacher: { opening: 'Use shadows at the same time of day to find the height of a tree, then compare the sizes of similar containers.', source: SYLLABUS('Topic 7') },
  },
  circles: {
    keyWords: [
      { term: 'Radius', meaning: 'The distance from the centre to the edge of the circle.' },
      { term: 'Diameter', meaning: 'A straight line across the circle through the centre; it is twice the radius.' },
      { term: 'Circumference', meaning: 'The distance all the way around the circle.' },
      { term: 'π (pi)', meaning: 'The number of times the diameter fits around the circumference, about 3.142 or 22/7.' },
    ],
    startingPoint: 'Measure around a round tin with a string, then measure across it. However big the tin, the distance around is a little more than three times the distance across. That number is π.',
    summary: ['Circumference C = 2πr = πd.', 'Area A = πr^2.', 'Halve the diameter to get the radius before finding the area.', 'Use the value of π the question gives, and give units: cm for length, cm² for area.'],
    teacher: { opening: 'Let groups measure the circumference and diameter of round objects, record them, and find circumference ÷ diameter. Then cut a circle into sectors to justify the area.', source: SYLLABUS('Topic 8') },
  },
  rotation: {
    keyWords: [
      { term: 'Rotation', meaning: 'A turn of a shape about a fixed point, called the centre of rotation.' },
      { term: 'Angle of rotation', meaning: 'How far the shape turns, such as 90° or 180°.' },
      { term: 'Clockwise', meaning: 'The direction the hands of a clock turn; anticlockwise is the opposite.' },
      { term: 'Image', meaning: 'The position of the shape after the rotation.' },
    ],
    startingPoint: 'The hands of a clock, a turning wheel and a door on its hinges all rotate. A rotation keeps the shape and size the same; it only turns the shape about a centre.',
    summary: ['About the origin, 90° clockwise: (x, y) → (y, −x).', '90° anticlockwise: (x, y) → (−y, x).', '180°: (x, y) → (−x, −y).', 'The image is the same distance from the centre as the object.'],
    teacher: { opening: 'Cut out a shape, pin it at one point and turn it through 90°, tracing each position. Then rotate points on a coordinate grid.', source: SYLLABUS('Topic 9') },
  },
  'length-area': {
    keyWords: [
      { term: 'Right angle', meaning: 'An angle of 90°, shown with a small square.' },
      { term: 'Hypotenuse', meaning: 'The longest side of a right-angled triangle, opposite the right angle.' },
      { term: 'Pythagoras’ theorem', meaning: 'In a right-angled triangle, c^2 = a^2 + b^2, where c is the hypotenuse.' },
      { term: 'Square root', meaning: 'The number that multiplies by itself to give the starting number: √25 = 5.' },
    ],
    startingPoint: 'Builders check corners with a 3-4-5 triangle: if two sides are 3 m and 4 m and the diagonal is exactly 5 m, the corner is a right angle. This is because 3^2 + 4^2 = 9 + 16 = 25 = 5^2.',
    summary: ['Pythagoras’ theorem only works in right-angled triangles.', 'To find the hypotenuse: square, add, then take the square root.', 'To find a shorter side: square, subtract, then take the square root.', 'The hypotenuse is always the longest side; check your answer against this.'],
    teacher: { opening: 'Let learners draw squares on the sides of right-angled triangles and compare the areas, then use the result to find the longest pole that fits in a room.', source: `${SYLLABUS('Topic 10')}; ${SAMPLES}, extended item 1` },
  },
  solids: {
    keyWords: [
      { term: 'Net', meaning: 'A flat shape that folds up to make a solid.' },
      { term: 'Face, edge, vertex', meaning: 'A flat surface; where two faces meet; a corner.' },
      { term: 'Surface area', meaning: 'The total area of all the faces of a solid.' },
      { term: 'Volume', meaning: 'The space inside a solid, measured in cubic units such as cm³.' },
      { term: 'Unit conversion', meaning: 'Changing a measurement to another unit, such as 1 m = 100 cm or 1 litre = 1000 cm³.' },
    ],
    startingPoint: 'Open out a box of chalk and lay it flat: you get a net of six rectangles. The card used is the surface area. The amount of chalk the box holds is its volume.',
    summary: ['Volume of a cuboid = length × width × height; of a cube = side^3.', 'Surface area of a closed cuboid = 2(lw + lh + wh); of a cube = 6 × side^2.', 'Use the same unit for every length before calculating.', 'Area units are squared (cm²); volume units are cubed (cm³).'],
    teacher: { opening: 'Let groups open up boxes to see their nets, then build cuboids from unit cubes and count them to discover the volume rule.', source: SYLLABUS('Topic 11') },
  },
  surds: {
    keyWords: [
      { term: 'Surd', meaning: 'A square root that cannot be written as an exact whole number or decimal, such as √2.' },
      { term: 'Square factor', meaning: 'A factor that is a square number, such as 4, 9, 16 or 25.' },
      { term: 'Simplest form', meaning: 'A surd with the largest possible square factor taken outside: √72 = 6√2.' },
      { term: 'Like surds', meaning: 'Surds with the same number under the root, such as 2√3 and 5√3.' },
    ],
    startingPoint: 'The diagonal of a square tile of side 1 cm is √2 cm. A calculator shows 1.41421356…, a decimal that never ends or repeats. Writing √2 keeps the exact value.',
    summary: ['√(ab) = √a × √b, so take out the largest square factor.', 'Only like surds can be added or subtracted.', 'Simplify each surd first, then collect like surds.', 'Leave answers in surd form unless asked for a decimal.'],
    teacher: { opening: 'Let learners find the diagonals of squares and rectangles on a grid using Pythagoras’ theorem, then discuss why √2 cannot be written exactly as a decimal.', source: SYLLABUS('Topic 12') },
  },
  sets: {
    keyWords: [
      { term: 'Set', meaning: 'A well-defined collection of things, called members or elements.' },
      { term: 'n(A)', meaning: 'The number of members in set A.' },
      { term: 'Universal set U', meaning: 'The set of everything being considered.' },
      { term: 'Intersection A ∩ B', meaning: 'The members in both A and B.' },
      { term: 'Union A ∪ B', meaning: 'The members in A or B or both.' },
      { term: 'Complement A′', meaning: 'The members of U that are not in A.' },
    ],
    startingPoint: 'In a class, some learners play football, some play netball, some play both and some play neither. A Venn diagram shows these four groups at once, so you can count each group without counting anyone twice.',
    summary: ['List members inside braces { } and write each member once.', 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B).', 'Fill a Venn diagram from the middle (the intersection) outwards.', 'All four regions together add up to n(U).'],
    teacher: { opening: 'Familiarise learners with set notation, then let them survey the class (for example, who likes mangoes and who likes oranges) and record the results on a Venn diagram.', source: `${SYLLABUS('Topic 13')}; ${SAMPLES}` },
  },
};

export const S2_SKILL_NOTES: Record<string, SkillNote> = {
  mapping: { steps: ['Read each ordered pair as (input, output).', 'For the domain, list every first number once.', 'For the range, list every second number once.', 'Write the set inside braces, in order.'], mistakes: ['Do not repeat a member that appears in two pairs.', 'Do not swap the domain and the range.'] },
  'mapping-function': { steps: ['List each input with all its outputs.', 'Check whether any input has two different outputs.', 'If every input has exactly one output, it is a function.', 'Give the reason using a pair from the relation.'], mistakes: ['Two inputs sharing one output is still a function.', 'One input with two outputs is not a function.'] },
  'table-of-values': { steps: ['Write the rule, such as y = 2x + 3.', 'Substitute each x value, in brackets if it is negative.', 'Multiply first, then add or subtract.', 'Record each y value under its x value.'], mistakes: ['A negative times a negative is positive.', 'Do not add before multiplying.'] },
  rounding: { steps: ['Find the first non-zero digit; it is the first significant figure.', 'Count along to the last figure you need to keep.', 'Look at the next digit: 5 or more, round up; less than 5, leave it.', 'Fill places before the decimal point with zeros to keep the size.'], mistakes: ['Zeros at the front of a decimal are not significant.', 'Do not drop the zeros that keep a large number its size.'] },
  'standard-form': { steps: ['Place the decimal point after the first non-zero digit to get A.', 'Count how many places the point moved.', 'Large numbers give a positive index; numbers below 1 give a negative index.', 'Write A × 10^n.'], mistakes: ['A must be at least 1 and less than 10.', 'Do not mix up the sign of the index.'] },
  'index-laws': { steps: ['Check the bases are the same letter.', 'Multiply or divide the numbers in front.', 'Multiplying: add the indices. Dividing: subtract them. Power of a power: multiply them.', 'Write the coefficient, then the letter with its new index.'], mistakes: ['x^2 × x^3 is x^5, not x^6.', 'In (2x^3)^2, square the 2 as well: 4x^6.'] },
  'linear-inequality': { steps: ['Collect the x terms on one side.', 'Collect the numbers on the other side.', 'Divide by the coefficient of x.', 'If you divide by a negative number, reverse the sign. Check with a test value.'], mistakes: ['Forgetting to reverse the sign when dividing by a negative.', 'Writing an equals sign instead of the inequality sign.'] },
  'quadratic-expand': { steps: ['Multiply the first term of the first bracket by each term of the second.', 'Multiply the second term of the first bracket by each term of the second.', 'Collect the two x terms.', 'Write the answer as x^2 + bx + c.'], mistakes: ['(x + 3)^2 is not x^2 + 9; it is x^2 + 6x + 9.', 'Watch the signs when a bracket has a minus.'] },
  'quadratic-factorise': { steps: ['Write the expression as x^2 + bx + c.', 'Find two numbers that multiply to c and add to b.', 'Write them in two brackets: (x + p)(x + q).', 'Expand to check.'], mistakes: ['The pair must multiply to c, not add to it.', 'Use the difference of two squares for x^2 − a^2.'] },
  'quadratic-solve': { steps: ['Make sure one side of the equation is 0.', 'Factorise the quadratic.', 'Set each bracket equal to 0 and solve.', 'Check each answer by substituting it back.'], mistakes: ['Do not divide by x; you lose a solution.', 'The solution of x − 3 = 0 is x = 3, not −3.'] },
  'similar-length': { steps: ['Match the corresponding sides of the two figures.', 'Find the scale factor k = larger ÷ smaller.', 'Multiply the known length by k.', 'Check that the larger figure has the larger length.'], mistakes: ['Do not add the difference in length; multiply by the scale factor.', 'Match the sides in the same order in both figures.'] },
  'similar-scale': { steps: ['Find the linear scale factor k from two corresponding lengths.', 'For areas use k^2; for volumes use k^3.', 'Multiply the known area or volume by this factor.', 'Give the answer in the correct units.'], mistakes: ['Using k instead of k^2 for area or k^3 for volume.', 'Mixing up which figure is larger.'] },
  circle: { steps: ['Write down the radius; if you have the diameter, halve it.', 'Choose C = 2πr for circumference or A = πr^2 for area.', 'Substitute the value of π given in the question.', 'Give the units: length units for C, square units for A.'], mistakes: ['Using the diameter in A = πr^2.', 'Writing cm for an area instead of cm².'] },
  rotation: { steps: ['Note the centre (here the origin), the angle and the direction.', 'Use the rule: 90° clockwise (x, y) → (y, −x); anticlockwise (x, y) → (−y, x); 180° (x, y) → (−x, −y).', 'Write the image coordinates.', 'Check by sketching on a grid.'], mistakes: ['Mixing up clockwise and anticlockwise.', 'Forgetting to change the sign in the rule.'] },
  pythagoras: { steps: ['Check the triangle has a right angle and find the hypotenuse.', 'For the hypotenuse: c^2 = a^2 + b^2.', 'For a shorter side: b^2 = c^2 − a^2.', 'Take the square root and give the unit.'], mistakes: ['Adding when you should subtract to find a shorter side.', 'Forgetting to take the square root at the end.'] },
  'solid-area': { steps: ['List the faces: a cuboid has three pairs of equal rectangles.', 'Find the area of each different face.', 'Multiply each by 2 and add (a cube: 6 × one face).', 'Give the answer in square units.'], mistakes: ['Counting only three faces instead of six.', 'Using cubic units for an area.'] },
  'solid-volume': { steps: ['Check all lengths are in the same unit.', 'Volume = length × width × height (cube: side × side × side).', 'Multiply carefully.', 'Give the answer in cubic units.'], mistakes: ['Adding the lengths instead of multiplying.', 'Writing cm² for a volume.'] },
  'unit-conversion': { steps: ['Write the fact linking the two units, such as 1 m = 100 cm.', 'Going to a smaller unit, multiply; to a larger unit, divide.', 'Move the decimal point the right number of places.', 'Write the new unit.'], mistakes: ['1 m² is 10,000 cm², not 100 cm².', 'Dividing when you should multiply.'] },
  surd: { steps: ['Find the largest square number that divides the number under the root.', 'Write √n = √(square) × √(rest).', 'Take the square root of the square number outside.', 'Add or subtract only like surds.'], mistakes: ['√a + √b is not √(a + b).', 'Not taking out the largest square factor.'] },
  'set-count': { steps: ['Read the universal set U carefully.', 'Check each member of U against the rule for A.', 'List the members of A in braces.', 'Count them to find n(A).'], mistakes: ['1 is not a prime number.', 'Remember to include the last number of U when it fits the rule.'] },
  'two-sets': { steps: ['Draw two overlapping circles inside a rectangle for U.', 'Fill in the intersection first if you know it, or find it with n(A ∪ B) = n(A) + n(B) − n(A ∩ B).', 'Fill in "A only", "B only" and "neither".', 'Check the four regions add up to n(U).'], mistakes: ['Counting the intersection twice.', 'Forgetting the people who are in neither set.'] },
};

export const S2_EXPLANATIONS: Record<S2Task['skill'], string> = {
  mapping: 'A relation pairs inputs with outputs. The domain is the set of inputs. The range is the set of outputs that are used. A function is a relation where each input has exactly one output. Two inputs may share an output, but one input may not have two outputs.',
  'table-of-values': 'A relation such as y = 2x + 3 gives one y value for each x value. Substitute each x into the rule. Multiply first, then add or subtract. Put negative numbers in brackets. The pairs (x, y) can then be plotted to draw a graph.',
  rounding: 'Significant figures are counted from the first non-zero digit. To round, keep the number of figures asked for and look at the next digit. If it is 5 or more, round up. Fill any places before the decimal point with zeros so the number keeps its size.',
  'standard-form': 'Standard form writes a number as A × 10^n, where A is at least 1 and less than 10. The index n counts how many places the decimal point moves. Large numbers have a positive index; numbers less than 1 have a negative index.',
  'index-laws': 'In x^5, x is the base and 5 is the index. When multiplying powers of the same base, add the indices. When dividing, subtract them. For a power of a power, multiply the indices. Multiply or divide the numbers in front as usual.',
  'linear-inequality': 'An inequality uses <, >, ≤ or ≥. Solve it like an equation, doing the same to both sides. If you multiply or divide both sides by a negative number, reverse the sign. The answer is a range of values, which can be shown on a number line.',
  quadratic: 'A quadratic expression has x^2 as its highest power. Expanding multiplies out brackets. Factorising does the opposite: find two numbers that multiply to the constant term and add to the x coefficient. To solve a quadratic equation equal to zero, factorise it and set each factor equal to zero.',
  'similar-figures': 'Similar figures have the same shape. Corresponding lengths are in the same ratio, called the linear scale factor k. Areas are multiplied by k^2 and volumes by k^3. Find k from two matching lengths, then use it.',
  circle: 'The radius goes from the centre to the edge; the diameter goes right across and is twice the radius. The circumference is C = 2πr. The area is A = πr^2. Use the value of π given, such as 22/7 or 3.142.',
  rotation: 'A rotation turns a shape about a centre through an angle, clockwise or anticlockwise. About the origin: 90° clockwise takes (x, y) to (y, −x); 90° anticlockwise takes (x, y) to (−y, x); 180° takes (x, y) to (−x, −y). The shape and size do not change.',
  pythagoras: 'In a right-angled triangle, the longest side is the hypotenuse. Pythagoras’ theorem says c^2 = a^2 + b^2. To find the hypotenuse, add the squares and take the square root. To find a shorter side, subtract the squares and take the square root.',
  solid: 'A cuboid has six rectangular faces; a cube has six equal square faces. Surface area is the total area of all the faces. Volume is length × width × height. Use square units for area and cubic units for volume.',
  'unit-conversion': 'Units of the same kind can be changed using known facts: 1 m = 100 cm, 1 kg = 1000 g, 1 litre = 1000 ml = 1000 cm³, 1 m² = 10,000 cm² and 1 hectare = 10,000 m². To change to a smaller unit, multiply. To change to a larger unit, divide.',
  surd: 'A surd is a square root that is not a whole number, such as √2. Simplify a surd by taking out the largest square factor: √72 = √36 × √2 = 6√2. Only like surds, with the same number under the root, can be added or subtracted.',
  'set-count': 'A set is a collection of members written inside braces. The universal set U holds everything being considered. n(A) is the number of members of A. To find it, list the members that fit the rule and count them.',
  'two-sets': 'A Venn diagram shows two sets A and B inside U. The overlap A ∩ B holds members of both. A ∪ B holds members of A or B or both. Use n(A ∪ B) = n(A) + n(B) − n(A ∩ B), and remember the members that are in neither set.',
};

/** The note key for a Senior 2 outcome whose skill has several kinds of question. */
export function s2SkillNoteKey(objectiveId: string, skill: string): string | null {
  if (skill === 'mapping') return objectiveId.endsWith('MAP-C') ? 'mapping-function' : 'mapping';
  if (skill === 'quadratic') return objectiveId.endsWith('ALG2-B') ? 'quadratic-expand' : objectiveId.endsWith('ALG2-D') ? 'quadratic-factorise' : 'quadratic-solve';
  if (skill === 'similar-figures') return objectiveId.endsWith('SIM-B') ? 'similar-length' : 'similar-scale';
  if (skill === 'solid') return objectiveId.endsWith('NETS-F') ? 'solid-volume' : 'solid-area';
  return null;
}

export const S2B_EXPLANATIONS: Record<S2BTask['skill'], string> = {
  vector: 'A vector describes a movement with a size and a direction. A column vector (3 over −2) means 3 units across to the right and 2 units down. A translation slides every point by the same vector: add the top number to x and the bottom number to y. The vector from A to B is B minus A.',
  'quantity-type': 'A scalar has size only, such as a mass of 5 kg or a time of 10 minutes. A vector has size and direction, such as a velocity of 60 km/h towards Gulu or a force pushing down. Ask: does the direction matter? If yes, it is a vector.',
  'relation-pairs': 'A relation links members of one set (the domain) with members of another (the codomain) by a rule, such as "is a factor of". An arrow diagram draws an arrow for each linked pair. The same links can be written as ordered pairs (x, y).',
  collinear: 'Points are collinear when they lie on one straight line. Between any two points on a straight line the gradient (change in y ÷ change in x) is the same. If the gradients differ, the points do not lie on one line.',
  'graph-scale': 'A scale tells how much each centimetre on an axis stands for. Divide the largest value by the length of the axis, then choose an easy step such as 1, 2, 5, 10, 20, 25 or 50 that is at least that big. A good scale uses most of the graph paper.',
  'travel-graph': 'A distance–time graph shows a journey. A sloping line means moving; a flat line means resting. Speed = distance ÷ time; change minutes to hours by dividing by 60. Average speed = total distance ÷ total time, including rests.',
  estimate: 'An estimate is a quick, rough answer. Round each number to 1 significant figure, then calculate. Estimates help you check that an exact answer is sensible.',
  'index-form': 'Index form writes repeated multiplication shortly: 2 × 2 × 2 = 2^3. The base is the number being multiplied (2) and the index or power tells how many times (3). Group equal factors and count them.',
  'power-root': 'Squaring multiplies a number by itself: 7^2 = 49. Cubing multiplies it three times: 4^3 = 64. A square root undoes squaring, √49 = 7, and a cube root undoes cubing. A calculator has keys for these, but knowing small squares and cubes helps you check.',
  'inequality-words': 'Inequality symbols compare amounts: < less than, > greater than, ≤ less than or equal to, ≥ greater than or equal to. "At least" means ≥ and "at most" means ≤. "More than" and "less than" do not include the number itself.',
  'number-line': 'On a number line, an open circle means the end number is not included (< or >) and a filled circle means it is included (≤ or ≥). An arrow shows that the values continue in that direction. A line between two circles shows values between two numbers.',
  region: 'A straight line splits a graph into two regions. An inequality such as y > 2x + 1 describes one side. A broken line means the line itself is not included; a solid line means it is. Test a point by substituting its coordinates.',
  'similar-check': 'Two triangles are similar when they have the same shape: every pair of corresponding sides is in the same ratio. Match the sides from shortest to longest and divide each pair. If all the ratios are equal, the triangles are similar.',
  enlargement: 'An enlargement changes the size of a shape from a fixed centre. Every distance from the centre is multiplied by the scale factor k. If k is bigger than 1 the image is bigger; if k is negative the image is on the other side of the centre and upside down.',
  'circle-part': 'The parts of a circle have names: the centre, the radius (centre to edge), the diameter (across through the centre), the circumference (the distance around), a chord, an arc, a sector (like a slice of cake), a segment and a tangent (touching at one point).',
  'rotational-symmetry': 'A shape has rotational symmetry when it looks the same after a turn of less than a full turn. The order is the number of times it looks the same in one complete turn. A regular polygon has order equal to its number of sides.',
  turn: 'A clockwise turn goes the same way as the hands of a clock; anticlockwise goes the other way. On a compass, each 45° turn moves one step between N, NE, E, SE, S, SW, W and NW. A quarter turn is 90°, a half turn 180°.',
  'rotation-property': 'A rotation turns a shape about a centre. It keeps lengths, angles and shape the same, so the image is congruent to the object, and every point stays the same distance from the centre. Comparing a point with its image shows the angle and direction of the turn.',
  perimeter: 'Perimeter is the distance all the way around a shape. Add the lengths of all the sides. For a rectangle, perimeter = 2 × (length + width). Give the answer in length units such as m or cm.',
  'right-angle-check': 'Pythagoras’ theorem says that in a right-angled triangle the square of the longest side equals the sum of the squares of the other two. It also works backwards: if c^2 = a^2 + b^2 for the longest side c, the triangle has a right angle.',
  area: 'Area is the space inside a flat shape, measured in square units. Area of a rectangle = length × width. A triangle is half of a rectangle, so its area = ½ × base × height. Split a combined shape into simple parts and add their areas.',
  'solid-property': 'A solid has faces (flat or curved surfaces), edges (where faces meet) and vertices (corners). A net is the flat shape that folds up to make the solid. For solids with flat faces, faces + vertices − edges = 2.',
  'unit-choice': 'Choose a unit that gives a sensible number. Long distances use kilometres, rooms use metres, small objects use centimetres or millimetres. Heavy loads use tonnes, people and sacks use kilograms, small items use grams. Large capacities use litres; doses use millilitres.',
  'set-list': 'A set can be described by a rule, such as A = {x: 3 < x ≤ 9, x is odd}. "<" leaves out the end number and "≤" includes it. List every member that fits the rule, inside braces, each one once.',
  'set-operation': 'A ∪ B (union) holds members in A or B or both. A ∩ B (intersection) holds members in both. A′ (complement) holds members of U that are not in A. Two sets with no common members are disjoint; the empty set is { }.',
  'venn-region': 'A two-set Venn diagram has four regions: A only, A ∩ B, B only and outside both. Each set expression is made of some of these regions. Shade the regions that belong to the expression.',
};

/** Senior 3 and Senior 4 explanations (simple English, one idea at a time). */
export const S34_EXPLANATIONS: Record<S34Task['skill'], string> = {
  'line-gradient': 'The gradient tells how steep a line is: how much y changes when x goes up by 1. Write the equation in the form y = mx + c by making y the subject. Then m is the gradient and c is where the line crosses the y-axis.',
  'line-through': 'Parallel lines have the same gradient. Perpendicular lines meet at a right angle, and their gradients multiply to −1, so one gradient is −1 divided by the other. Use the gradient and a point on the line in y = mx + c to find c.',
  'compound-interest': 'With compound interest, the interest is added to the money each year, so next year interest is paid on a bigger amount. Amount A = P × (1 + r/100)^n, where P is the principal, r the rate per year and n the number of years. Interest = A − P.',
  currency: 'An exchange rate tells how many Uganda shillings one unit of another currency is worth. To change foreign money into shillings, multiply by the rate. To change shillings into foreign money, divide by the rate. These rates are examples for practice, not today’s bank rates.',
  'matrix-2x2': 'A matrix is a table of numbers in rows and columns. For (a b over c d), the determinant is ad − bc. If the determinant is not zero, the inverse is 1 ÷ (ad − bc) times (d −b over −c a). If the determinant is zero, there is no inverse.',
  simultaneous: 'Simultaneous equations are two equations that are true at the same time. Substitution: make one letter the subject of one equation and put it into the other. Elimination: multiply the equations so one letter has the same coefficient, then add or subtract to remove it. Always check both equations.',
  probability: 'Probability measures how likely an event is, from 0 (impossible) to 1 (certain). When all outcomes are equally likely, probability = favourable outcomes ÷ total outcomes. The list of all possible outcomes is the probability space; two dice give 36.',
  'function-value': 'A function is a rule that gives one output for each input. f(3) means put 3 into the rule f. A composite function such as fg(x) means do g first, then f. The inverse f^-1 undoes f.',
  'distance-3d': 'In three dimensions a point has three coordinates (x, y, z). The distance between two points uses Pythagoras’ theorem twice: d = √(Δx^2 + Δy^2 + Δz^2), where Δ means the difference between the coordinates.',
};
