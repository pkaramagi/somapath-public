import { describe, expect, it } from 'vitest';
import { calculateMathTask, mathAnswerMatches, mathTaskAnswerText, MathTaskSchema, type MathTask } from './math-tasks.ts';
import { mathTextParts } from './math-notation.ts';

function answer(task: MathTask): string {
  const result = calculateMathTask(MathTaskSchema.parse(task));
  if (!result.ok) throw new Error(result.error);
  return result.answer;
}
const fails = (task: MathTask) => calculateMathTask(task).ok === false;

describe('More Senior 2 calculations', () => {
  it('translates, finds and combines vectors, written as column vectors', () => {
    expect(answer({ skill: 'vector', operation: 'translate', a: [1, 4], b: [3, -2], scalars: [1, 1] })).toBe('(4, 2)');
    expect(answer({ skill: 'vector', operation: 'find-translation', a: [3, -2], b: [5, 2], scalars: [1, 1] })).toBe('(2 over 4)');
    expect(answer({ skill: 'vector', operation: 'combine', a: [2, 1], b: [-1, 3], scalars: [2, 3] })).toBe('(1 over 11)');
    expect(mathAnswerMatches({ skill: 'vector', operation: 'between-points', a: [0, 0], b: [2, -3], scalars: [1, 1] }, '(2 over -3)', '(2, −3)')).toBe(true);
    expect(mathTextParts('AB = (2 over −3)').some((part) => part.kind === 'math' && part.latex.includes('pmatrix'))).toBe(true);
    expect(answer({ skill: 'quantity-type', quantity: 'velocity' })).toBe('vector');
  });

  it('lists related pairs, checks points on a line, chooses scales and reads journeys', () => {
    expect(answer({ skill: 'relation-pairs', domain: [2, 3], codomain: [4, 6, 9], rule: 'factor-of' })).toBe('{(2, 4), (2, 6), (3, 6), (3, 9)}');
    expect(mathAnswerMatches({ skill: 'relation-pairs', domain: [2, 3], codomain: [4, 6, 9], rule: 'factor-of' }, '{(2, 4), (2, 6), (3, 6), (3, 9)}', '{(3,9),(2,4),(3,6),(2,6)}')).toBe(true);
    expect(answer({ skill: 'collinear', points: [[0, 1], [1, 3], [2, 5]] })).toBe('yes');
    expect(answer({ skill: 'collinear', points: [[0, 1], [1, 3], [2, 6]] })).toBe('no');
    expect(answer({ skill: 'graph-scale', largest: 380, length: 16, unit: 'km' })).toBe('25');
    const trip: MathTask = { skill: 'travel-graph', stages: [{ minutes: 90, km: 120 }, { minutes: 30, km: 0 }, { minutes: 60, km: 60 }], ask: 'stage-speed', stage: 0 };
    expect(answer(trip)).toBe('80');
    expect(answer({ ...trip, ask: 'average-speed' })).toBe('60');
    expect(answer({ ...trip, ask: 'rest-time' })).toBe('30');
    expect(mathTaskAnswerText(trip, '80')).toBe('80 km/h');
  });

  it('estimates, writes index form and finds powers and roots', () => {
    expect(answer({ skill: 'estimate', values: ['48.7', '21.3'], operation: 'multiply' })).toBe('1000');
    expect(answer({ skill: 'estimate', values: ['612', '19.8'], operation: 'divide' })).toBe('30');
    expect(answer({ skill: 'index-form', operation: 'write', factors: [2, 5, 2, 2, 5], base: 2, power: 2 })).toBe('2^3 × 5^2');
    expect(answer({ skill: 'index-form', operation: 'evaluate', factors: [2, 2], base: 3, power: 4 })).toBe('81');
    expect(answer({ skill: 'power-root', operation: 'cube-root', value: 6 })).toBe('6');
  });

  it('writes inequalities from words, number lines and regions', () => {
    expect(answer({ skill: 'inequality-words', phrase: 'at-least', value: 18, quantity: 'the age of a voter' })).toBe('x ≥ 18');
    expect(answer({ skill: 'number-line', lower: { value: -1, closed: true }, upper: { value: 3, closed: false } })).toBe('-1 ≤ x < 3');
    expect(mathAnswerMatches({ skill: 'number-line', lower: { value: 2, closed: false }, upper: null }, 'x > 2', 'x>2')).toBe(true);
    expect(answer({ skill: 'region', operation: 'test-point', vertical: false, m: 2, c: 1, symbol: '<', point: [1, 2] })).toBe('yes');
    expect(answer({ skill: 'region', operation: 'describe', vertical: false, m: -1, c: 4, symbol: '≥', point: [3, 5] })).toBe('y ≥ -x + 4');
    expect(fails({ skill: 'region', operation: 'describe', vertical: false, m: 1, c: 0, symbol: '>', point: [2, 1] })).toBe(true);
  });

  it('checks similarity, enlarges and rotates', () => {
    expect(answer({ skill: 'similar-check', first: [3, 4, 5], second: [9, 12, 15] })).toBe('yes');
    expect(answer({ skill: 'similar-check', first: [3, 4, 5], second: [6, 8, 9] })).toBe('no');
    expect(answer({ skill: 'enlargement', operation: 'image', centre: [1, 1], point: [3, 2], k: 3 })).toBe('(7, 4)');
    expect(answer({ skill: 'enlargement', operation: 'scale-factor', centre: [0, 0], point: [2, 1], k: -2 })).toBe('-2');
    expect(answer({ skill: 'rotational-symmetry', shape: 'regular hexagon' })).toBe('6');
    expect(answer({ skill: 'turn', start: 'N', degrees: '90', direction: 'clockwise' })).toBe('east');
    expect(answer({ skill: 'turn', start: 'E', degrees: '135', direction: 'anticlockwise' })).toBe('north-west');
    expect(answer({ skill: 'rotation-property', operation: 'distance', point: [3, 4], turn: '180' })).toBe('5');
    expect(answer({ skill: 'rotation-property', operation: 'angle', point: [2, 1], turn: '90-clockwise' })).toBe('90° clockwise');
  });

  it('finds perimeters, areas, right angles, solid properties and units', () => {
    expect(answer({ skill: 'perimeter', shape: 'l-shape', sides: [10, 6, 2], unit: 'm' })).toBe('32');
    expect(answer({ skill: 'right-angle-check', sides: [5, 13, 12], unit: 'cm' })).toBe('yes');
    expect(answer({ skill: 'area', shape: 'triangle', sides: [7, 5, 0], unit: 'cm' })).toBe('17.5');
    expect(answer({ skill: 'area', shape: 'composite', sides: [8, 5, 3], unit: 'm' })).toBe('52');
    expect(answer({ skill: 'solid-property', solid: 'triangular prism', ask: 'edges' })).toBe('9');
    expect(answer({ skill: 'solid-property', solid: 'square-based pyramid', ask: 'name-from-net' })).toBe('square-based pyramid');
    expect(answer({ skill: 'unit-choice', quantity: 'the area of a farm' })).toBe('hectares');
    expect(answer({ skill: 'circle-part', part: 'chord' })).toBe('chord');
  });

  it('lists sets, combines them and names Venn regions', () => {
    expect(answer({ skill: 'set-list', lower: 3, upper: 9, lowerClosed: false, upperClosed: true, property: 'odd' })).toBe('{5, 7, 9}');
    expect(answer({ skill: 'set-operation', universal: 10, a: [2, 4, 6, 8, 10], b: [1, 4, 9], operation: 'intersection' })).toBe('{4}');
    expect(answer({ skill: 'set-operation', universal: 10, a: [2, 4, 6, 8, 10], b: [1, 4, 9], operation: 'complement' })).toBe('{1, 3, 5, 7, 9}');
    expect(answer({ skill: 'venn-region', expression: '(A ∪ B)′' })).toBe('4');
    expect(mathAnswerMatches({ skill: 'venn-region', expression: 'A′' }, '3, 4', 'regions 4 and 3')).toBe(true);
  });

  it('checks equivalent expressions, perfect squares and exact surd lengths', () => {
    expect(answer({ skill: 'quadratic', operation: 'equivalent', roots: [-2, -3], claim: [5, 6] })).toBe('yes');
    expect(answer({ skill: 'quadratic', operation: 'equivalent', roots: [-2, -3], claim: [5, 5] })).toBe('no');
    expect(answer({ skill: 'quadratic', operation: 'perfect-square', roots: [-3, -3] })).toBe('(x + 3)^2');
    expect(answer({ skill: 'quadratic', operation: 'perfect-square', roots: [-2, -3] })).toBe('no');
    expect(answer({ skill: 'surd', operation: 'hypotenuse', values: [2, 3] })).toBe('√13');
    expect(answer({ skill: 'surd', operation: 'hypotenuse', values: [2, 4] })).toBe('2√5');
    expect(fails({ skill: 'surd', operation: 'hypotenuse', values: [3, 4] })).toBe(true);
  });
});
