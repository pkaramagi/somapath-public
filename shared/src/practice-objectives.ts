import type { QuestionKind } from './workbook.ts';
import type { MathTask } from './math-tasks.ts';
import { BLENDED_BUSINESS_OBJECTIVE } from './business-case.ts';

/** Content routing keys only. Source titles, themes, terms and competencies come from the catalogue. */
export const PRACTICE_TOPIC_KEYS = ['number-bases', 'integers', 'fractions', 'coordinates', 'constructions', 'sequences', 'bearings', 'angles', 'data', 'reflection', 'lines', 'algebra', 'business', 'time',
  'mappings', 'vectors', 'graphs', 'indices', 'inequalities', 'quadratics', 'similarity', 'circles', 'rotation', 'length-area', 'solids', 'surds', 'sets',
  'straight-lines', 'business-3', 'matrices', 'simultaneous', 'probability', 'composite-functions', 'three-d',
  'ratio', 'statistics', 'trigonometry-2', 'linear-programming'] as const;
export type TopicId = typeof PRACTICE_TOPIC_KEYS[number];
export interface PracticeDefinition { kind: QuestionKind; label: string; topicId: TopicId; skill: MathTask['skill'] | null }
function define<K extends QuestionKind>(kind: K, label: string, topicId: TopicId, skill: MathTask['skill'] | null = null) {
  return { kind, label, topicId, skill };
}
export const PRACTICE_DEFINITIONS = {
  'UG-LS-MATH-2019-S1-T1-NB-001': define('base-abacus', 'Read an abacus', 'number-bases'),
  'UG-LS-MATH-2019-S1-T1-NB-002': define('base-conversion', 'Convert between bases', 'number-bases'),
  'UG-LS-MATH-2019-S1-T1-NB-003': define('base-arithmetic', 'Calculate in other bases', 'number-bases'),
  'UG-LS-MATH-2019-S1-T1-NB-004': define('base-place-value', 'Explore place value', 'number-bases'),
  'UG-LS-MATH-2019-S1-T1-INT-A': define('math-task', 'Read and write large numbers', 'integers', 'number-words'),
  'UG-LS-MATH-2019-S1-T1-INT-B': define('math-task', 'Natural, whole and integer numbers', 'integers', 'number-property'),
  'UG-LS-MATH-2019-S1-T1-INT-C': define('signed-integer', 'Read positive and negative numbers', 'integers'),
  'UG-LS-MATH-2019-S1-T1-INT-D': define('signed-integer', 'Use signed numbers in a story', 'integers'),
  'UG-LS-MATH-2019-S1-T1-INT-E': define('integer-expression', 'Work out steps in the right order', 'integers'),
  'UG-LS-MATH-2019-S1-T1-INT-F': define('math-task', 'Even, odd, prime and composite numbers', 'integers', 'number-property'),
  'UG-LS-MATH-2019-S1-T1-INT-G': define('math-task', 'Find prime factors', 'integers', 'prime-factors'),
  'UG-LS-MATH-2019-S1-T1-INT-H': define('math-task', 'Find HCF and LCM', 'integers', 'common-factor'),
  'UG-LS-MATH-2019-S1-T1-INT-I': define('math-task', 'Use divisibility tests', 'integers', 'divisibility'),
  'UG-LS-MATH-2019-S1-T1-FPD-C': define('math-task', 'Solve everyday fraction problems', 'fractions', 'rational-calculation'),
  'UG-LS-MATH-2019-S1-T1-FPD-D': define('math-task', 'Calculate with decimals', 'fractions', 'rational-calculation'),
  'UG-LS-MATH-2019-S1-T1-FPD-H': define('math-task', 'Connect fractions and percentages', 'fractions', 'fraction-percent'),
  'UG-LS-MATH-2019-S1-T1-FPD-I': define('math-task', 'Find a percentage of an amount', 'fractions', 'percentage-amount'),
  'UG-LS-MATH-2019-S1-T1-COORD-C': define('math-task', 'Read and plot coordinates', 'coordinates', 'coordinate-point'),
  'UG-LS-MATH-2019-S1-T2-CONST-A': define('open', 'Draw parallel and perpendicular lines', 'constructions'),
  'UG-LS-MATH-2019-S1-T2-SEQ-E': define('math-task', 'Find terms in a sequence', 'sequences', 'sequence-term'),
  'UG-LS-MATH-2019-S1-T2-BEAR-C': define('math-task', 'Describe a bearing', 'bearings', 'bearing'),
  'UG-LS-MATH-2019-S1-T2-ANGLE-C': define('math-task', 'Use the angle sum of a triangle', 'angles', 'missing-angle'),
  'UG-LS-MATH-2019-S1-T2-DATA-B': define('open', 'Collect and show data', 'data'),
  'UG-LS-MATH-2019-S1-T3-REFLECT-C': define('math-task', 'Reflect points on a grid', 'reflection', 'coordinate-point'),
  'UG-LS-MATH-2019-S1-T3-LINE-A': define('math-task', 'Find a line equation from points', 'lines', 'line-equation'),
  'UG-LS-MATH-2019-S1-T3-ALG-D': define('math-task', 'Substitute numbers into expressions', 'algebra', 'algebra'),
  'UG-LS-MATH-2019-S1-T3-ALG-E': define('math-task', 'Solve an equation in one unknown', 'algebra', 'algebra'),
  'UG-LS-MATH-2019-S1-T3-BUS-A': define('math-task', 'Costs, profit, loss and percentage charges', 'business', 'business'),
  'UG-LS-MATH-2019-S1-T3-BUS-B': define('math-task', 'Express profit or loss as a percentage', 'business', 'business'),
  'UG-LS-MATH-2019-S1-T3-BUS-C': define('math-task', 'Calculate simple interest', 'business', 'business'),
  'UG-LS-MATH-2019-S1-T3-TIME-C': define('math-task', 'Use time in everyday journeys', 'time', 'elapsed-time'),
  'UG-LS-MATH-2019-S2-T1-MAP-B': define('math-task', 'Find the domain and range', 'mappings', 'mapping'),
  'UG-LS-MATH-2019-S2-T1-MAP-C': define('math-task', 'Decide whether a relation is a function', 'mappings', 'mapping'),
  'UG-LS-MATH-2019-S2-T1-GRAPH-A': define('math-task', 'Complete a table of values', 'graphs', 'table-of-values'),
  'UG-LS-MATH-2019-S2-T1-IND-B': define('math-task', 'Round to significant figures', 'indices', 'rounding'),
  'UG-LS-MATH-2019-S2-T1-IND-D': define('math-task', 'Write numbers in standard form', 'indices', 'standard-form'),
  'UG-LS-MATH-2019-S2-T1-IND-F': define('math-task', 'Use the laws of indices', 'indices', 'index-laws'),
  'UG-LS-MATH-2019-S2-T2-INEQ-C': define('math-task', 'Solve linear inequalities', 'inequalities', 'linear-inequality'),
  'UG-LS-MATH-2019-S2-T2-ALG2-B': define('math-task', 'Expand two brackets', 'quadratics', 'quadratic'),
  'UG-LS-MATH-2019-S2-T2-ALG2-D': define('math-task', 'Factorise quadratic expressions', 'quadratics', 'quadratic'),
  'UG-LS-MATH-2019-S2-T2-ALG2-E': define('math-task', 'Solve quadratic equations by factorising', 'quadratics', 'quadratic'),
  'UG-LS-MATH-2019-S2-T2-SIM-B': define('math-task', 'Find lengths in similar figures', 'similarity', 'similar-figures'),
  'UG-LS-MATH-2019-S2-T2-SIM-E': define('math-task', 'Use area and volume scale factors', 'similarity', 'similar-figures'),
  'UG-LS-MATH-2019-S2-T2-CIRC-B': define('math-task', 'Find the circumference and area of a circle', 'circles', 'circle'),
  'UG-LS-MATH-2019-S2-T2-ROT-E': define('math-task', 'Rotate points about the origin', 'rotation', 'rotation'),
  'UG-LS-MATH-2019-S2-T3-LA-C': define('math-task', 'Use Pythagoras’ theorem', 'length-area', 'pythagoras'),
  'UG-LS-MATH-2019-S2-T3-NETS-D': define('math-task', 'Convert units of measure', 'solids', 'unit-conversion'),
  'UG-LS-MATH-2019-S2-T3-NETS-E': define('math-task', 'Find the surface area of solids', 'solids', 'solid'),
  'UG-LS-MATH-2019-S2-T3-NETS-F': define('math-task', 'Find the volume of cubes and cuboids', 'solids', 'solid'),
  'UG-LS-MATH-2019-S2-T3-SURD-B': define('math-task', 'Simplify and combine surds', 'surds', 'surd'),
  'UG-LS-MATH-2019-S2-T3-SET-C': define('math-task', 'Count the members of a set', 'sets', 'set-count'),
  'UG-LS-MATH-2019-S2-T3-SET-E': define('math-task', 'Solve problems with Venn diagrams', 'sets', 'two-sets'),
  'UG-LS-MATH-2019-S3-T1-SLINE-D': define('math-task', 'State the gradient from an equation', 'straight-lines', 'line-gradient'),
  'UG-LS-MATH-2019-S3-T1-SLINE-E': define('math-task', 'Parallel and perpendicular lines', 'straight-lines', 'line-through'),
  'UG-LS-MATH-2019-S3-T2-BUS3-B': define('math-task', 'Calculate compound interest', 'business-3', 'compound-interest'),
  'UG-LS-MATH-2019-S3-T2-BUS3-D': define('math-task', 'Convert currencies', 'business-3', 'currency'),
  'UG-LS-MATH-2019-S3-T2-BUS3-A': define('math-task', 'Use a multiplier for percentage change', 'business-3', 'percent-change'),
  'UG-LS-MATH-2019-S3-T2-BUS3-C': define('math-task', 'Calculate depreciation and appreciation', 'business-3', 'depreciation'),
  'UG-LS-MATH-2019-S3-T2-BUS3-E': define('math-task', 'Calculate hire purchase', 'business-3', 'hire-purchase'),
  'UG-LS-MATH-2019-S3-T2-BUS3-G': define('math-task', 'Calculate income tax from tax bands', 'business-3', 'income-tax'),
  'UG-LS-MATH-2019-S3-T2-RATIO-B': define('math-task', 'Use direct and inverse proportion', 'ratio', 'proportion'),
  'UG-LS-MATH-2019-S3-T2-MAT-C': define('math-task', 'Find the determinant of a matrix', 'matrices', 'matrix-2x2'),
  'UG-LS-MATH-2019-S3-T2-MAT-D': define('math-task', 'Find the inverse of a matrix', 'matrices', 'matrix-2x2'),
  'UG-LS-MATH-2019-S3-T3-SIMEQ-A': define('math-task', 'Solve simultaneous equations by substitution', 'simultaneous', 'simultaneous'),
  'UG-LS-MATH-2019-S3-T3-SIMEQ-B': define('math-task', 'Solve simultaneous equations by elimination', 'simultaneous', 'simultaneous'),
  'UG-LS-MATH-2019-S3-T3-PROB-B': define('math-task', 'Use a probability space', 'probability', 'probability'),
  'UG-LS-MATH-2019-S3-T3-PROB-C': define('math-task', 'Find probabilities from data', 'probability', 'probability'),
  'UG-LS-MATH-2019-S4-T1-FUNC-A': define('math-task', 'Use function notation', 'composite-functions', 'function-value'),
  'UG-LS-MATH-2019-S4-T1-FUNC-B': define('math-task', 'Work out composite functions', 'composite-functions', 'function-value'),
  'UG-LS-MATH-2019-S4-T2-PLANE-A': define('math-task', 'Find distances in three dimensions', 'three-d', 'distance-3d'),
  'UG-LS-MATH-2019-S3-T1-DATA3-D': define('math-task', 'Make and use grouped frequency tables', 'statistics', 'grouped-frequency'),
  'UG-LS-MATH-2019-S3-T1-DATA3-E': define('math-task', 'Estimate averages and spread from grouped data', 'statistics', 'grouped-measure'),
  'UG-LS-MATH-2019-S3-T2-TRIG2-C': define('math-task', 'Use the sine and cosine rules', 'trigonometry-2', 'triangle-rule'),
  'UG-LS-MATH-2019-S3-T3-PROB-G': define('math-task', 'Find probabilities with Venn diagrams', 'probability', 'venn-probability'),
  'UG-LS-MATH-2019-S4-T1-LP-A': define('math-task', 'Form linear inequalities from situations', 'linear-programming', 'lp-inequality'),
  'UG-LS-MATH-2019-S4-T1-LP-C': define('math-task', 'Find and interpret the optimum solution', 'linear-programming', 'lp-optimum'),
  'UG-LS-MATH-2019-S2-T1-MAP-A': define('math-task', 'Represent relations with arrow diagrams', 'mappings', 'relation-pairs'),
  'UG-LS-MATH-2019-S2-T1-VEC-A': define('math-task', 'Translate points with vectors', 'vectors', 'vector'),
  'UG-LS-MATH-2019-S2-T1-VEC-B': define('math-task', 'Tell scalars from vectors', 'vectors', 'quantity-type'),
  'UG-LS-MATH-2019-S2-T1-VEC-C': define('math-task', 'Write column vectors between points', 'vectors', 'vector'),
  'UG-LS-MATH-2019-S2-T1-VEC-D': define('math-task', 'Combine vectors', 'vectors', 'vector'),
  'UG-LS-MATH-2019-S2-T1-GRAPH-B': define('math-task', 'Check points on a straight line', 'graphs', 'collinear'),
  'UG-LS-MATH-2019-S2-T1-GRAPH-C': define('math-task', 'Choose a scale for a graph', 'graphs', 'graph-scale'),
  'UG-LS-MATH-2019-S2-T1-GRAPH-D': define('math-task', 'Read distance–time graphs', 'graphs', 'travel-graph'),
  'UG-LS-MATH-2019-S2-T1-IND-A': define('math-task', 'Estimate answers by rounding', 'indices', 'estimate'),
  'UG-LS-MATH-2019-S2-T1-IND-C': define('math-task', 'Significant figures and decimal places', 'indices', 'rounding'),
  'UG-LS-MATH-2019-S2-T1-IND-E': define('math-task', 'Base, index and index form', 'indices', 'index-form'),
  'UG-LS-MATH-2019-S2-T1-IND-G': define('math-task', 'Find powers and roots', 'indices', 'power-root'),
  'UG-LS-MATH-2019-S2-T2-INEQ-A': define('math-task', 'Use inequality symbols', 'inequalities', 'inequality-words'),
  'UG-LS-MATH-2019-S2-T2-INEQ-B': define('math-task', 'Inequalities on a number line', 'inequalities', 'number-line'),
  'UG-LS-MATH-2019-S2-T2-INEQ-D': define('math-task', 'Test points in a region', 'inequalities', 'region'),
  'UG-LS-MATH-2019-S2-T2-INEQ-E': define('math-task', 'Write inequalities for regions', 'inequalities', 'region'),
  'UG-LS-MATH-2019-S2-T2-ALG2-A': define('math-task', 'Recognise equivalent expressions', 'quadratics', 'quadratic'),
  'UG-LS-MATH-2019-S2-T2-ALG2-C': define('math-task', 'Identify perfect squares', 'quadratics', 'quadratic'),
  'UG-LS-MATH-2019-S2-T2-SIM-A': define('math-task', 'Identify similar figures', 'similarity', 'similar-check'),
  'UG-LS-MATH-2019-S2-T2-SIM-C': define('math-task', 'Find a scale factor of enlargement', 'similarity', 'enlargement'),
  'UG-LS-MATH-2019-S2-T2-SIM-D': define('math-task', 'Enlarge points from a centre', 'similarity', 'enlargement'),
  'UG-LS-MATH-2019-S2-T2-CIRC-A': define('math-task', 'Name the parts of a circle', 'circles', 'circle-part'),
  'UG-LS-MATH-2019-S2-T2-ROT-A': define('math-task', 'Find the order of rotational symmetry', 'rotation', 'rotational-symmetry'),
  'UG-LS-MATH-2019-S2-T2-ROT-B': define('math-task', 'Clockwise and anticlockwise turns', 'rotation', 'turn'),
  'UG-LS-MATH-2019-S2-T2-ROT-C': define('math-task', 'Rotation keeps distances', 'rotation', 'rotation-property'),
  'UG-LS-MATH-2019-S2-T2-ROT-D': define('math-task', 'Describe a rotation', 'rotation', 'rotation-property'),
  'UG-LS-MATH-2019-S2-T3-LA-A': define('math-task', 'Find perimeters', 'length-area', 'perimeter'),
  'UG-LS-MATH-2019-S2-T3-LA-B': define('math-task', 'Test for a right angle', 'length-area', 'right-angle-check'),
  'UG-LS-MATH-2019-S2-T3-LA-D': define('math-task', 'Find areas of triangles and rectangles', 'length-area', 'area'),
  'UG-LS-MATH-2019-S2-T3-NETS-A': define('math-task', 'Recognise solids from their nets', 'solids', 'solid-property'),
  'UG-LS-MATH-2019-S2-T3-NETS-B': define('math-task', 'Count faces, edges and vertices', 'solids', 'solid-property'),
  'UG-LS-MATH-2019-S2-T3-NETS-C': define('math-task', 'Choose units of measure', 'solids', 'unit-choice'),
  'UG-LS-MATH-2019-S2-T3-SURD-A': define('math-task', 'Write exact lengths as surds', 'surds', 'surd'),
  'UG-LS-MATH-2019-S2-T3-SET-A': define('math-task', 'Describe sets and list members', 'sets', 'set-list'),
  'UG-LS-MATH-2019-S2-T3-SET-B': define('math-task', 'Union, intersection and complement', 'sets', 'set-operation'),
  'UG-LS-MATH-2019-S2-T3-SET-D': define('math-task', 'Shade regions of a Venn diagram', 'sets', 'venn-region'),
} as const;

// Object.fromEntries loses literal keys; each value comes directly from its typed definition.
export const PRACTICE_OBJECTIVES = Object.fromEntries(Object.entries(PRACTICE_DEFINITIONS).map(([id, definition]) => [id, definition.kind])) as {
  [Id in keyof typeof PRACTICE_DEFINITIONS]: typeof PRACTICE_DEFINITIONS[Id]['kind'];
};
export function isSupportedPracticeObjective(id: string): id is keyof typeof PRACTICE_DEFINITIONS { return Object.hasOwn(PRACTICE_DEFINITIONS, id); }
export function practiceDefinition(id: string): PracticeDefinition | null { return isSupportedPracticeObjective(id) ? PRACTICE_DEFINITIONS[id] : null; }

export function taskFitsOutcome(id: string, task: MathTask): boolean {
  if (task.skill === 'business-case') return id === BLENDED_BUSINESS_OBJECTIVE;
  const definition = practiceDefinition(id);
  if (definition?.skill !== task.skill) return false;
  if (task.skill === 'number-property') return id.endsWith('INT-B') ? ['natural', 'whole', 'integer'].includes(task.property) : ['even', 'odd', 'prime', 'composite'].includes(task.property);
  if (task.skill === 'rational-calculation') return task.format === (id.endsWith('FPD-D') ? 'decimal' : 'fraction');
  if (task.skill === 'coordinate-point') return definition.topicId === 'coordinates' ? ['read', 'plot'].includes(task.operation) : task.operation.startsWith('reflect-');
  if (task.skill === 'algebra') return task.operation === (id.endsWith('ALG-D') ? 'evaluate' : 'solve');
  if (task.skill === 'mapping') return id.endsWith('MAP-C') ? task.ask === 'function' : task.ask !== 'function';
  if (task.skill === 'rounding') return id.endsWith('IND-C') || task.mode === 'significant-figures';
  if (task.skill === 'quadratic') return task.operation === (id.endsWith('ALG2-A') ? 'equivalent' : id.endsWith('ALG2-B') ? 'expand' : id.endsWith('ALG2-C') ? 'perfect-square' : id.endsWith('ALG2-D') ? 'factorise' : 'solve');
  if (task.skill === 'vector') return id.endsWith('VEC-A') ? ['translate', 'find-translation'].includes(task.operation) : id.endsWith('VEC-C') ? task.operation === 'between-points' : task.operation === 'combine';
  if (task.skill === 'region') return task.operation === (id.endsWith('INEQ-D') ? 'test-point' : 'describe');
  if (task.skill === 'enlargement') return task.operation === (id.endsWith('SIM-C') ? 'scale-factor' : 'image');
  if (task.skill === 'rotation-property') return task.operation === (id.endsWith('ROT-C') ? 'distance' : 'angle');
  if (task.skill === 'solid-property') return id.endsWith('NETS-A') ? task.ask === 'name-from-net' : task.ask !== 'name-from-net';
  if (task.skill === 'matrix-2x2') return task.operation === (id.endsWith('MAT-C') ? 'determinant' : 'inverse');
  if (task.skill === 'simultaneous') return task.method === (id.endsWith('SIMEQ-A') ? 'substitution' : 'elimination');
  if (task.skill === 'probability') return task.mode === (id.endsWith('PROB-B') ? 'dice' : 'counts');
  if (task.skill === 'function-value') return id.endsWith('FUNC-A') ? ['f', 'f-inverse'].includes(task.ask) : ['fg', 'gf'].includes(task.ask);
  if (task.skill === 'surd') return id.endsWith('SURD-A') ? task.operation === 'hypotenuse' : task.operation !== 'hypotenuse';
  if (task.skill === 'similar-figures') return id.endsWith('SIM-B') ? task.measure === 'length' : task.measure !== 'length';
  if (task.skill === 'solid') return task.measure === (id.endsWith('NETS-F') ? 'volume' : 'surface-area');
  if (task.skill === 'business') return id.endsWith('BUS-C') ? task.operation === 'simple-interest' : id.endsWith('BUS-B') ? task.operation === 'profit-percent' : task.operation !== 'profit-percent';
  return true;
}

/** "S1" to "S4" from an objective ID, for labels and filenames. */
export function classLabel(objectiveId: string): string { return `S${/-S(\d)-/.exec(objectiveId)?.[1] ?? '1'}`; }
export function workbookFilename(title: string, kind: 'student' | 'answer-key', objectiveId = ''): string {
  const topic = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'workbook';
  return `somapath-${classLabel(objectiveId).toLowerCase()}-${topic}-${kind}.pdf`;
}
