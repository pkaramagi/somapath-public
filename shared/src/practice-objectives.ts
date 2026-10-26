import type { QuestionKind } from './workbook.ts';
import type { MathTask } from './math-tasks.ts';
import { BLENDED_BUSINESS_OBJECTIVE } from './business-case.ts';

/** Content routing keys only. Source titles, themes, terms and competencies come from the catalogue. */
export const PRACTICE_TOPIC_KEYS = ['number-bases', 'integers', 'fractions', 'coordinates', 'constructions', 'sequences', 'bearings', 'angles', 'data', 'reflection', 'lines', 'algebra', 'business', 'time'] as const;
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
  if (task.skill === 'business') return id.endsWith('BUS-C') ? task.operation === 'simple-interest' : id.endsWith('BUS-B') ? task.operation === 'profit-percent' : task.operation !== 'profit-percent';
  return true;
}

export function workbookFilename(title: string, kind: 'student' | 'answer-key'): string {
  const topic = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'workbook';
  return `somapath-s1-${topic}-${kind}.pdf`;
}
