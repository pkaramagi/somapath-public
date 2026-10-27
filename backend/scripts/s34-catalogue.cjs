// Appends Senior 3 and Senior 4 topics and selected outcomes. Wording checked against the PDF text layer (PDF pp. 44–62).
const fs = require('fs');
const dir = process.argv[2];
const read = (name) => JSON.parse(fs.readFileSync(`${dir}/${name}`, 'utf8'));
const write = (name, data) => fs.writeFileSync(`${dir}/${name}`, `${JSON.stringify(data, null, 2)}\n`);
const SYLLABUS = { title: 'Mathematics Syllabus (Lower Secondary Curriculum, 2019)', url: 'https://ncdc.go.ug/wp-content/uploads/2024/02/Mathematics_Syllabus_compressed.pdf' };
const src = (pageOrSection) => ({ ...SYLLABUS, pageOrSection });
const THEMES = { numbers: 'UG-LS-MATH-2019-THEME-NUMBERS', geometry: 'UG-LS-MATH-2019-THEME-GEOMETRY', algebra: 'UG-LS-MATH-2019-THEME-ALGEBRA', data: 'UG-LS-MATH-2019-THEME-DATA' };
const THEME_TITLE = { numbers: 'Numbers', geometry: 'Geometry and Measures', algebra: 'Patterns and Algebra', data: 'Data and Probability' };
const VERIFIED = { status: 'verified', verifiedOn: '2026-10-28' };
const page = (printed) => `p. ${printed} (PDF p. ${printed + 2})`;

// [grade, code, contentKey, term, theme, planner title, detailed title, periods, printed page, competency, total, discrepancies[[field, planner, detailed]]]
const TOPICS = [
  ['Senior 3', 'SLINE', 'straight-lines', 1, 'algebra', 'Equation of a straight line', 'EQUATION OF A STRAIGHT LINE', 15, 42, 'The learner understands and uses linear equations and their graphs', 5, []],
  ['Senior 3', 'TRIG1', 'trigonometry', 1, 'geometry', 'Trigonometry 1', 'TRIGONOMETRY I', 15, 43, 'The learner understands and uses the three basic trigonometric functions.', 4, [['title', 'Trigonometry 1', 'TRIGONOMETRY I']]],
  ['Senior 3', 'DATA3', 'statistics', 1, 'data', 'Data collection /display', 'DATA COLLECTION /DISPLAY', 15, 44, 'The learner collects and represents different sorts of data.', 8, []],
  ['Senior 3', 'VEC3', 'position-vectors', 1, 'geometry', 'Vectors', 'VECTORS', 15, 45, 'The learner understands the nature of vector quantities, manipulate and represent them in order to solve problems.', 6, []],
  ['Senior 3', 'RATIO', 'ratio', 2, 'data', 'Ratios and proportions', 'RATIO AND PROPORTION', 12, 46, 'The learner understands ratio and proportion, and use them in a range of contexts.', 4, [['theme', 'Data and Probability', 'Patterns and Algebra'], ['title', 'Ratios and proportions', 'RATIO AND PROPORTION']]],
  ['Senior 3', 'BUS3', 'business-3', 2, 'geometry', 'Business mathematics', 'BUSINESS MATHEMATICS', 12, 47, 'The learner understands and applies business mathematics when solving problems.', 7, [['theme', 'Geometry and Measures', 'Geometry and Measure']]],
  ['Senior 3', 'TRIG2', 'trigonometry-2', 2, 'geometry', 'Trigonometry 2', 'TRIGONOMETRY 2', 12, 48, 'The learner understands and applies the three basic trigonometric functions.', 3, [['theme', 'Geometry and Measures', 'Geometry and Measure']]],
  ['Senior 3', 'MAT', 'matrices', 2, 'data', 'Matrices', 'MATRICES', 12, 49, 'The learner understands and uses matrices.', 5, []],
  ['Senior 3', 'MATT', 'matrix-transformations', 2, 'geometry', 'Matrix transformations', 'MATRIX TRANSFORMATIONS', 12, 50, 'The learner understands and uses matrices to transform shapes on a coordinate grid.', 7, []],
  ['Senior 3', 'SIMEQ', 'simultaneous', 3, 'algebra', 'Simultaneous equations', 'SIMULTANEOUS EQUATIONS', 15, 51, 'The learner understands, forms and solves simultaneous equations.', 4, []],
  ['Senior 3', 'PROB', 'probability', 3, 'data', 'Probability', 'PROBABILITY', 15, 52, 'The learner applies their understanding of probability to solve a wide range of problems.', 7, []],
  ['Senior 3', 'QUAD3', 'quadratic-equations', 3, 'algebra', 'Quadratic equations', 'QUADRATIC EQUATIONS', 15, 54, 'The learner understands and solves quadratic equations and relate them to the graphs.', 5, []],
  ['Senior 3', 'CIRP', 'circle-properties', 3, 'geometry', 'Circle properties', 'CIRCLE PROPERTIES', 15, 55, 'Learners should be able to understand and use circle properties to solve problems.', 6, []],
  ['Senior 4', 'FUNC', 'composite-functions', 1, 'algebra', 'Composite functions', 'COMPOSITE FUNCTIONS', 20, 56, 'The learner understands and uses composite functions.', 3, []],
  ['Senior 4', 'EQIN', 'equations-inequalities', 1, 'algebra', 'Equations and inequalities', 'EQUATIONS AND INEQUALITIES', 20, 57, 'The learner understands, uses and solves problems using equations and inequalities.', 3, []],
  ['Senior 4', 'LP', 'linear-programming', 1, 'algebra', 'Linear programming', 'LINEAR PROGRAMMING', 20, 58, 'The learner understands and uses linear programming to solve problems.', 3, [['title', 'Linear – programming', 'LINEAR PROGRAMMING']]],
  ['Senior 4', 'LOCI', 'loci', 2, 'algebra', 'Loci', 'LOCI', 20, 59, 'The learner understands and applies loci.', 4, []],
  ['Senior 4', 'PLANE', 'three-d', 2, 'geometry', 'Lines and planes in three dimensions', 'LINES AND PLANES IN THREE DIMENSIONS', 20, 60, 'The learner understands and applies lines and planes in 3D to solve problems.', 3, []],
];
// [code, letter, exact text, how the source labels it]
const OUTCOMES = [
  ['SLINE', 'D', 'state the gradient of a straight line when given the equation. (k u)', 'outcome iv'],
  ['SLINE', 'E', 'apply the relationship of gradients of parallel and perpendicular lines to determine the equation of a straight line. (k u s)', 'outcome v'],
  ['BUS3', 'B', 'calculate compound interest. (u s)', 'outcome b'],
  ['BUS3', 'D', 'understand and convert local or foreign currencies. (u s)', 'outcome d'],
  ['MAT', 'C', 'find the determinant of a 2 × 2 matrix. (u s)', 'outcome c'],
  ['MAT', 'D', 'find the inverse of a 2 × 2 matrix and understands why it may not be possible to do so. (k, u, s)', 'outcome d'],
  ['SIMEQ', 'A', 'solves simultaneous equations using substitution. (u, s)', 'outcome a'],
  ['SIMEQ', 'B', 'solves simultaneous equations using elimination. (u, s)', 'outcome b'],
  ['PROB', 'B', 'construct the probability space. (u, s)', 'outcome b'],
  ['PROB', 'C', 'determine probabilities from experiments and real-life data. (u, s)', 'outcome c'],
  ['FUNC', 'A', 'understand and use function notation. (k u s)', 'outcome a'],
  ['FUNC', 'B', 'describe and understand a composite function. (k u s)', 'outcome b'],
  ['PLANE', 'A', 'applies Pythagoras theorem in 3D to calculate the distance between two points. (u s)', 'outcome a'],
  // Added 2026-10-29: the outcomes most often examined in S3/S4 papers (docs/curriculum/UGANDA-PAPER-STYLE.md).
  ['BUS3', 'A', 'use a multiplier when calculating percentage change. (u s)', 'outcome a', '2026-10-29'],
  ['BUS3', 'C', 'understand and calculate depreciation and appreciation. (u s)', 'outcome c', '2026-10-29'],
  ['BUS3', 'E', 'understand and calculate hire purchase. (u)', 'outcome e', '2026-10-29'],
  ['BUS3', 'G', 'calculate income tax given income tax bands. (u, v/a)', 'outcome g', '2026-10-29'],
  ['RATIO', 'B', 'understand and apply direct and inverse proportional reasoning. (u s)', 'outcome b', '2026-10-29'],
  ['DATA3', 'D', 'draw and use frequency tables for grouped data. (u, s)', 'outcome d', '2026-10-29'],
  ['DATA3', 'E', 'estimate measures of location and dispersion for grouped data, (u, s)', 'outcome e', '2026-10-29'],
  ['TRIG2', 'C', 'apply sine and cosine rules to solve real life problems. (k u s)', 'outcome c', '2026-10-29'],
  ['PROB', 'G', 'use Venn diagrams to determine probabilities. (u, s, v/a)', 'outcome g', '2026-10-29'],
  ['LP', 'A', 'form linear inequalities based on real life situations. (u, s)', 'outcome a', '2026-10-29'],
  ['LP', 'C', 'find and interpret the optimum solution of a set of linear inequalities in two unknowns. (u, s, v/a)', 'outcome c', '2026-10-29'],
];

const plannerPage = (grade, term) => (grade === 'Senior 4' || term === 3 ? 'p. 15 (PDF p. 17), S3 Term 3 and S4 programme planner' : 'p. 14 (PDF p. 16), S3 programme planner');
const short = (grade) => (grade === 'Senior 3' ? 'S3' : 'S4');
const base = { curriculumId: 'ug-lower-secondary-mathematics-2019', countryCode: 'UG', educationStage: 'lower-secondary', subject: 'Mathematics' };
const topics = read('topics-uganda-lower-secondary-math.json').filter((t) => !['Senior 3', 'Senior 4'].includes(t.gradeOrAgeBand));
const objectives = read('objectives-uganda-lower-secondary-math.json').filter((o) => !['Senior 3', 'Senior 4'].includes(o.gradeOrAgeBand));
const orders = { 'Senior 3': 0, 'Senior 4': 0 };
for (const [grade, code, contentKey, term, theme, title, detailedTitle, periods, printed, competency, total, discrepancies] of TOPICS) {
  const detailed = src(`${page(printed)}, ${short(grade)} ${code === 'SLINE' ? '(term not printed)' : `Term ${term}`}, topic heading and competency`);
  topics.push({ id: `UG-LS-MATH-2019-${short(grade)}-TOPIC-${code}`, contentKey, ...base, gradeOrAgeBand: grade, term, themeId: THEMES[theme], title, detailedTitle,
    order: ++orders[grade], totalOutcomes: total, plannedPeriods: periods, competency: { text: competency, source: detailed },
    source: src(plannerPage(grade, term)), detailedSource: detailed,
    discrepancies: discrepancies.map(([field, plannerValue, detailedValue]) => ({ field, plannerValue, detailedValue, plannerSource: src(plannerPage(grade, term)), detailedSource: detailed })),
    verification: VERIFIED });
}
for (const [code, letter, text, label, verifiedOn] of OUTCOMES) {
  const [grade, , , term, theme, title, , , printed, competency] = TOPICS.find((t) => t[1] === code);
  objectives.push({ id: `UG-LS-MATH-2019-${short(grade)}-T${term}-${code}-${letter}`, ...base, gradeOrAgeBand: grade, topic: title, objectiveText: text,
    source: src(`${page(printed)}, ${short(grade)} Term ${term}, ${label}`), verification: verifiedOn ? { ...VERIFIED, verifiedOn } : VERIFIED,
    notes: `Term ${term}; Theme: ${THEME_TITLE[theme]}. Competency: ${competency} Shared column lead-in: "The learner should be able to:". ${label.startsWith('outcome i') || label === 'outcome v' ? `The source numbers this outcome with roman numerals (${label.replace('outcome ', '')}); the ID letter ${letter} is assigned by position.` : 'Source outcome markers are retained; letter labels and line wrapping are omitted.'}`.slice(0, 500),
    topicId: `UG-LS-MATH-2019-${short(grade)}-TOPIC-${code}` });
}
write('topics-uganda-lower-secondary-math.json', topics);
write('objectives-uganda-lower-secondary-math.json', objectives);
console.log(topics.length, objectives.length);
