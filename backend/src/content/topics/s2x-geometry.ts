import type { MathTask } from '@somapath/shared';
import type { Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, he, open, task } from '../s2-kit.ts';
import type { SkillNote } from '../topic-notes.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

/**
 * Senior 2 outcomes: SIM-A, SIM-C, SIM-D, CIRC-A, ROT-A, ROT-B, ROT-C, ROT-D, LA-A, LA-B, LA-D.
 * Every answer comes from the shared calculation; stories only set the scene and carry the numbers.
 */

type SimilarCheck = Extract<MathTask, { skill: 'similar-check' }>;
type Enlargement = Extract<MathTask, { skill: 'enlargement' }>;
type CirclePart = Extract<MathTask, { skill: 'circle-part' }>['part'];
type SymmetryShape = Extract<MathTask, { skill: 'rotational-symmetry' }>['shape'];
type Turn = Extract<MathTask, { skill: 'turn' }>;
type Compass = Turn['start'];
type RotationProperty = Extract<MathTask, { skill: 'rotation-property' }>;
type QuarterTurn = RotationProperty['turn'];
type Perimeter = Extract<MathTask, { skill: 'perimeter' }>;
type RightAngle = Extract<MathTask, { skill: 'right-angle-check' }>;
type Area = Extract<MathTask, { skill: 'area' }>;
type Point = [number, number];
type Sides = [number, number, number];

const minus = (value: number) => (value < 0 ? `−${-value}` : String(value));
const pt = ([x, y]: readonly number[]) => `(${minus(x ?? 0)}, ${minus(y ?? 0)})`;
const factsOf = (...values: number[]) => [...new Set(values.map(Math.abs).filter((value) => value > 0))];
const outcome = (build: Build) => /-S2-T\d-(.+)$/.exec(build.objectiveId)?.[1] ?? '';
const article = (word: string) => (/^[aeiou]/i.test(word) ? `an ${word}` : `a ${word}`);
const sideList = ([a, b, c]: readonly number[], unit: string) => `${a} ${unit}, ${b} ${unit} and ${c} ${unit}`;
const TURNS: readonly QuarterTurn[] = ['90-clockwise', '90-anticlockwise', '180'];
const TURN_WORDS: Record<QuarterTurn, string> = { '90-clockwise': 'through 90° clockwise', '90-anticlockwise': 'through 90° anticlockwise', '180': 'through 180°' };
const TURN_NAMES: Record<QuarterTurn, string> = { '90-clockwise': '90° clockwise', '90-anticlockwise': '90° anticlockwise', '180': '180° (a half turn)' };
const INVERSE: Record<QuarterTurn, QuarterTurn> = { '90-clockwise': '90-anticlockwise', '90-anticlockwise': '90-clockwise', '180': '180' };
const rotate = ([x, y]: Point, turn: QuarterTurn): Point => (turn === '90-clockwise' ? [y, -x] : turn === '90-anticlockwise' ? [-y, x] : [-x, -y]);
const COMPASS: readonly Compass[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const COMPASS_WORDS: Record<Compass, string> = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' };
const fromWords = (words: string): Compass => COMPASS.find((code) => COMPASS_WORDS[code] === words) ?? 'N';

/* ---------- similar triangles (SIM-A) ---------- */

function triangle(build: Build): Sides {
  const a = build.rng.int(3, 6 + build.level * 4); const b = build.rng.int(a, a + 4);
  return [a, b, build.rng.int(Math.max(b, a + 1), a + b - 1)];
}
/** A triangle k times the first, or the same with one side changed by 1 or 2 so it is not similar. */
function partner(build: Build, first: Sides, similar: boolean, k = build.rng.pick(build.level === 0 ? [2, 3] : build.level === 1 ? [2, 3, 4] : [3, 4, 5])): Sides {
  const second = first.map((side) => side * k) as Sides;
  if (!similar) { const index = build.rng.int(0, 2); second[index] = (second[index] ?? 0) + build.rng.pick([-2, -1, 1, 2]); }
  if (build.level === 2) { const [a, b, c] = second; return build.rng.pick([[b, c, a], [c, a, b], [a, c, b]] as Sides[]); }
  return second;
}
function similarPair(build: Build, similar = build.rng.chance(0.5)): SimilarCheck {
  return checked((): SimilarCheck => { const first = triangle(build); return { skill: 'similar-check', first, second: partner(build, first, similar) }; });
}
const SIMILAR_FRAMES: readonly ((p: Character, place: string, v: SimilarCheck) => string)[] = [
  (p, place, v) => `${p.name} is a carpenter in ${place}. ${he(p)} has a small model of a triangular roof truss with sides ${sideList(v.first, 'cm')}. A client asks for a truss for the roof of a small kiosk with sides ${sideList(v.second, 'cm')} and wants it to have exactly the same shape. Are the two triangles similar? Give a reason.`,
  (p, place, v) => `For sports day at a school in ${place}, ${p.name} sews triangular flags. A small flag has sides ${sideList(v.first, 'cm')}. A big flag for the main gate has sides ${sideList(v.second, 'cm')}. Similar shapes have all their sides in the same ratio. Is the big flag similar to the small one? Give a reason.`,
  (p, place, v) => `${p.name}, a mathematics teacher in ${place}, has a small set square with sides ${sideList(v.first, 'cm')}. The large board set square has sides ${sideList(v.second, 'cm')}. ${he(p)} asks the class whether the two set squares are similar. Are they? Give a reason.`,
  (p, place, v) => `${p.name} is a welder in ${place}. ${he(p)} makes triangular shelf brackets. A sample bracket has sides ${sideList(v.first, 'cm')}. A customer orders a bigger bracket with sides ${sideList(v.second, 'cm')}. Is the bigger bracket the same shape as the sample, that is, similar? Give a reason.`,
  (p, place, v) => `A boat builder at a landing site near ${place} makes toy boats for a craft shop. A small toy boat has a triangular sail with sides ${sideList(v.first, 'cm')}. ${p.name} sews a sail for a bigger toy boat with sides ${sideList(v.second, 'cm')}. Are the two sails similar? Give a reason.`,
  (p, place, v) => `${p.name} designs a kitenge print in ${place}. The print has small triangles with sides ${sideList(v.first, 'mm')} and large triangles with sides ${sideList(v.second, 'mm')}. Compare each pair of matching sides. Are the small and large triangles similar? Give a reason.`,
  (p, place, v) => `On a map in the district office in ${place}, three schools form a triangle with sides ${sideList(v.first, 'cm')}. On a wall chart, ${p.name} has drawn a triangle with sides ${sideList(v.second, 'cm')} for the same schools. Is the triangle on the chart similar to the one on the map? Give a reason.`,
];

/* ---------- enlargement (SIM-C, SIM-D) ---------- */

const enlarge = (centre: Point, point: Point, k: number): Point => [centre[0] + k * (point[0] - centre[0]), centre[1] + k * (point[1] - centre[1])];
function enlargementWith(build: Build, operation: Enlargement['operation'], centre: Point, k: number, avoid: readonly Point[] = []): Enlargement {
  const reach = build.level === 0 ? 3 : 4;
  for (let attempt = 0; attempt < 300; attempt++) {
    const offset: Point = build.level === 0 && k > 0 ? [build.rng.int(1, reach), build.rng.int(0, reach)] : [build.rng.int(-reach, reach), build.rng.int(-reach, reach)];
    const point: Point = [centre[0] + offset[0], centre[1] + offset[1]];
    const image = enlarge(centre, point, k);
    if ((offset[0] === 0 && offset[1] === 0) || point.some((value) => Math.abs(value) > 8) || image.some((value) => Math.abs(value) > 12)) continue;
    if (avoid.some((other) => other[0] === point[0] && other[1] === point[1])) continue;
    const value: Enlargement = { skill: 'enlargement', operation, centre, point, k };
    return checked(() => value);
  }
  throw new Error('Could not place an enlargement on the grid.');
}
function enlargementTask(build: Build, operation: Enlargement['operation'], inverted = false): Enlargement {
  const centre: Point = build.level === 0 && !inverted ? [0, 0] : [build.rng.int(-3, 3), build.rng.int(-3, 3)];
  const k = inverted ? build.rng.pick([-1, -2]) : build.rng.pick(build.level === 0 ? [2, 3] : [2, 3, 4]);
  return enlargementWith(build, operation, centre, k);
}
interface EnlargeFrame { inverted?: boolean; intro: (p: Character, place: string) => string; centre: string; point: string }
const ENLARGE_FRAMES: readonly EnlargeFrame[] = [
  { intro: (p, place) => `${p.name} makes shadow puppets for the drama club at a school in ${place}. A lamp shines on a small cardboard puppet and throws a bigger shadow onto the wall.`, centre: 'the lamp', point: 'the tip of the puppet’s nose' },
  { intro: (p, place) => `${p.name} runs a printing shop in ${place}. A customer wants a small logo made bigger for a signboard, with every length multiplied by the same number.`, centre: 'the centre of enlargement', point: 'one corner of the logo' },
  { intro: (p, place) => `${p.name} teaches at a school in ${place}. ${he(p)} uses a projector to make a small drawing appear large on the classroom wall.`, centre: 'the projector lens', point: 'a corner of the drawing' },
  { intro: (p, place) => `${p.name}, a tailor in ${place}, needs a bigger copy of a flower from a kitenge print to cut a paper pattern.`, centre: 'the centre of enlargement', point: 'the tip of one petal' },
  { intro: (p, place) => `${p.name} drew a sketch map of a farm near ${place}. The farm workers find it too small, so ${p.he} makes a bigger copy of it.`, centre: 'the centre of enlargement', point: 'the water tank' },
  { intro: (p, place) => `During a power cut in ${place}, ${p.name} holds a torch near a toy giraffe. The giraffe’s shadow on the wall is bigger than the toy.`, centre: 'the torch', point: 'the tip of the giraffe’s ear' },
  { intro: (p, place) => `${p.name} is painting a large copy of the school badge on a wall for the open day at a school in ${place}.`, centre: 'the centre of enlargement', point: 'the top of the badge' },
  { inverted: true, intro: (p, place) => `In the physics club at a school in ${place}, ${p.name} makes a pinhole camera from a tin. Light from a candle passes through the pinhole and forms an upside-down image on the other side.`, centre: 'the pinhole', point: 'the tip of the flame' },
];
function enlargementStory(frame: EnlargeFrame, p: Character, place: string, v: Enlargement): string {
  const image = enlarge(v.centre, v.point, v.k);
  return v.operation === 'image'
    ? `${frame.intro(p, place)} On the grid below, ${frame.centre} is at C ${pt(v.centre)} and ${frame.point} is at P ${pt(v.point)}. Find the coordinates of P′, the image of P under an enlargement with scale factor ${minus(v.k)}.`
    : `${frame.intro(p, place)} On the grid below, ${frame.centre} is at C ${pt(v.centre)}, ${frame.point} is at P ${pt(v.point)} and its image is at P′ ${pt(image)}. Find the scale factor of the enlargement.`;
}

/* ---------- parts of a circle (CIRC-A) ---------- */

const CIRCLE_FRAMES: readonly { part: CirclePart; story: (p: Character, place: string) => string }[] = [
  { part: 'radius', story: (p, place) => `${p.name} ties a goat to a peg in a field near ${place}. The rope is pulled tight as the goat walks round, so it always reaches from the peg at the centre to the edge of the circle of grass the goat can eat. What name is given to this straight line from the centre to the edge?` },
  { part: 'diameter', story: (p, place) => `The compound of a health centre in ${place} is a circle with a flagpole at its centre. ${p.name} walks along a straight path from one side of the fence, past the flagpole, to the other side. What name is given to a straight line like this path, which passes through the centre and joins two points on the circle?` },
  { part: 'chord', story: (p, place) => `${p.name} makes a round chapati at a food stall in ${place}. ${he(p)} cuts it once in a straight line, but the cut does not pass through the middle. What name is given to the straight line of this cut, joining two points on the circle?` },
  { part: 'arc', story: (p, place) => `A roundabout in ${place} has a circular edge. The town council asks ${p.name} to plant flowers along only part of the curved edge, from the bank to the post office. What name is given to a part of the curved edge of a circle?` },
  { part: 'sector', story: (p, place) => `${p.name} bakes a round cake for a graduation party in ${place}. ${he(p)} cuts a slice with two straight cuts from the centre to the edge. What name is given to the shape of this slice, between two radii and the curved edge?` },
  { part: 'segment', story: (p, place) => `${p.name} has a round piece of plywood for a table top in a workshop in ${place}. ${he(p)} saws off a piece with one straight cut that misses the centre. What name is given to the smaller piece, between the straight cut and the curved edge?` },
  { part: 'tangent', story: (p, place) => `A bicycle wheel rests on a straight, flat road in ${place}. ${p.name} notices that the road touches the round tyre at only one point. What name is given to a straight line that touches a circle at exactly one point?` },
  { part: 'circumference', story: (p, place) => `${p.name} fixes barbed wire all the way round a circular water tank at a school in ${place}, going once round the whole edge. What name is given to the whole distance round the edge of a circle?` },
];

/* ---------- rotational symmetry (ROT-A) ---------- */

const PLAIN_SHAPES: readonly SymmetryShape[] = ['equilateral triangle', 'square', 'rectangle', 'regular pentagon', 'regular hexagon', 'parallelogram', 'rhombus', 'isosceles triangle', 'kite', 'regular octagon'];
const LETTERS: readonly SymmetryShape[] = ['letter S', 'letter Z', 'letter H', 'letter N', 'letter A'];
const shapeName = (shape: SymmetryShape) => (shape.startsWith('letter') ? `the ${shape}` : article(shape));
/** Floor tiles and church windows are not made in the shape of letters, so those frames use plain shapes only. */
const PLAIN_ONLY_FRAMES = [1, 3];
const SYMMETRY_FRAMES: readonly ((p: Character, place: string, shape: string) => string)[] = [
  (p, place, shape) => `${p.name} paints ${shape} on the signboard of a shop in ${place}. ${he(p)} wants to know how many times it looks the same as it turns once about its centre. What is its order of rotational symmetry?`,
  (p, place, shape) => `A factory in ${place} makes floor tiles shaped like ${shape}. ${p.name}, the tiler, counts how many ways a tile can be turned about its centre and still fit the same space. What is the order of rotational symmetry of the tile?`,
  (p, place, shape) => `In an art lesson at a school in ${place}, ${p.name} cuts ${shape} out of card. ${he(p)} pins it at its centre and turns it through one full turn, counting how often it fits its outline. What is the order of rotational symmetry?`,
  (p, place, shape) => `A church in ${place} has a window shaped like ${shape}. ${p.name} is making a glass panel for it and checks how many turns of the panel would still fit the frame in one full turn. What is the order of rotational symmetry of the window?`,
  (p, place, shape) => `${p.name} designs a badge for a youth group in ${place} in the shape of ${shape}. The badge is pinned through its centre. State the order of rotational symmetry of the badge.`,
  (p, place, shape) => `A tailor in ${place}, ${p.name}, sews a cushion cover with ${shape} in the middle. ${he(p)} turns the cover about the centre of the design. How many times in one full turn does the design look exactly the same?`,
  (p, place, shape) => `${p.name} weaves a mat for a craft shop in ${place}. The pattern in the centre is ${shape}. What is the order of rotational symmetry of this pattern?`,
];

/* ---------- turning (ROT-B) ---------- */

function turnTask(build: Build, start: Compass = build.rng.pick(COMPASS)): Turn {
  const degrees = build.rng.pick(build.level === 0 ? ['90', '180'] as const : build.level === 1 ? ['45', '90', '135', '180', '270'] as const : ['45', '135', '225', '270'] as const);
  return { skill: 'turn', start, degrees, direction: build.rng.pick(['clockwise', 'anticlockwise'] as const) };
}
const TURN_FRAMES: readonly ((p: Character, place: string, v: Turn, start: string) => string)[] = [
  (p, place, v, start) => `At a scouts’ camp near ${place}, ${p.name} stands facing ${start}. The leader calls out: “Turn ${v.degrees}° ${v.direction}!” Which direction does ${p.name} face now?`,
  (p, place, v, start) => `${p.name} is a security guard at a bank in ${place}. ${he(p)} stands at the gate facing ${start}, then turns ${v.degrees}° ${v.direction} to watch the car park. Which direction does ${p.he} face now?`,
  (p, place, v, start) => `The weathervane on a church roof in ${place} points ${start}. When the wind changes, it turns ${v.degrees}° ${v.direction}. Clockwise is the way the hands of a clock move. ${p.name} looks up. Which direction does the weathervane point now?`,
  (p, place, v, start) => `${p.name} steers a fishing boat on the lake near ${place}. The boat is heading ${start}. ${he(p)} turns it ${v.degrees}° ${v.direction} to reach a good fishing ground. In which direction is the boat heading now?`,
  (p, place, v, start) => `In a geography lesson in ${place}, ${p.name} stands on a compass drawn on the school compound, facing ${start}. ${he(p)} turns ${v.degrees}° ${v.direction}. Each 45° moves one step between the eight compass points. Which direction does ${p.he} face now?`,
  (p, place, v, start) => `A technician in ${place}, ${p.name}, sets up a satellite dish facing ${start}. The signal is weak, so ${p.he} turns the dish ${v.degrees}° ${v.direction}. Which direction does the dish face now?`,
  (p, place, v, start) => `During a march-past at the district stadium in ${place}, ${p.name}’s school band faces ${start}. The drum major orders a turn of ${v.degrees}° ${v.direction}. Which direction does the band face after the turn?`,
];

/* ---------- rotation keeps distances, describing a rotation (ROT-C, ROT-D) ---------- */

const DISTANCE_POINTS: readonly Point[] = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5], [9, 12], [12, 9]];
function distanceTask(build: Build, avoid?: Point): RotationProperty {
  for (;;) {
    const [x, y] = build.rng.pick(build.level === 0 ? DISTANCE_POINTS.slice(0, 4) : DISTANCE_POINTS);
    const point: Point = [build.rng.chance(0.5) ? -x : x, build.level === 0 ? y : build.rng.chance(0.5) ? -y : y];
    if (avoid && Math.hypot(...avoid) === Math.hypot(...point)) continue;
    return checked((): RotationProperty => ({ skill: 'rotation-property', operation: 'distance', point, turn: build.rng.pick(TURNS) }));
  }
}
function angleTask(build: Build, turn: QuarterTurn = build.rng.pick(TURNS)): RotationProperty {
  return checked((): RotationProperty => {
    const reach = build.level === 0 ? 5 : 7;
    const point: Point = build.level === 0 ? [build.rng.int(1, reach), build.rng.int(1, reach)] : [build.rng.int(-reach, reach), build.rng.int(-reach, reach)];
    return { skill: 'rotation-property', operation: 'angle', point, turn };
  });
}
const DISTANCE_FRAMES: readonly ((p: Character, place: string, v: RotationProperty) => string)[] = [
  (p, place, v) => `A merry-go-round at a fun day in ${place} is drawn on a grid with its centre at the origin O. ${p.name}’s seat is at P ${pt(v.point)}. The merry-go-round turns ${TURN_WORDS[v.turn]}. Every seat stays the same distance from the centre as it turns. How far is the image P′ from O?`,
  (p, place, v) => `A ceiling fan in a classroom in ${place} is drawn on a grid with its centre at the origin O. The tip of one blade is at P ${pt(v.point)}. ${p.name} switches the fan on and it turns ${TURN_WORDS[v.turn]}. How far from O is the tip after the turn?`,
  (p, place, v) => `The minute hand of a clock on a tower in ${place} is drawn on a grid with its pivot at the origin O. Its tip is at P ${pt(v.point)}. Later the hand has turned ${TURN_WORDS[v.turn]}. ${p.name} says the hand is the same length, so the tip is the same distance from O. Find the distance OP′.`,
  (p, place, v) => `A windmill pumps water on a farm near ${place}. On ${p.name}’s grid plan, the centre of the blades is the origin O and a blade tip is at P ${pt(v.point)}. The blades turn ${TURN_WORDS[v.turn]}. How far is the tip from O after the turn?`,
  (p, place, v) => `A garden sprinkler at a hotel in ${place} turns about its base at the origin O of a grid. The nozzle sends water to a point P ${pt(v.point)}. ${p.name} turns the sprinkler ${TURN_WORDS[v.turn]}. A turn does not change how far the water reaches. How far from O is the new wet point P′?`,
  (p, place, v) => `A Ferris wheel at an agricultural show in ${place} is drawn on a grid with its hub at the origin O. ${p.name} sits in a seat at P ${pt(v.point)}. The wheel turns ${TURN_WORDS[v.turn]}. How far is ${p.name}’s seat from the hub after the turn?`,
  (p, place, v) => `${p.name} marks the valve of a bicycle wheel in ${place} on a grid, with the hub at the origin O and the valve at P ${pt(v.point)}. The wheel turns ${TURN_WORDS[v.turn]}. Find the distance of the valve from the hub after the turn.`,
];
const ANGLE_FRAMES: readonly ((p: Character, place: string, v: RotationProperty, image: Point) => string)[] = [
  (p, place, v, image) => `${p.name} designs a logo for a youth group in ${place} on a grid. A star in the logo is at P ${pt(v.point)}. After a rotation about the origin, the star is at P′ ${pt(image)}. Describe the rotation fully: give the angle and the direction.`,
  (p, place, v, image) => `On a plan of a Ferris wheel at a show in ${place}, the hub is at the origin. ${p.name}’s seat moves from P ${pt(v.point)} to P′ ${pt(image)}. Describe the rotation that moves the seat.`,
  (p, place, v, image) => `${p.name} lays tiles with a turning pattern on a floor in ${place}. On the plan, a corner of one tile is at P ${pt(v.point)}. On the next tile, the same corner is at P′ ${pt(image)}. The pattern turns about the origin. Describe the rotation.`,
  (p, place, v, image) => `A science club in ${place} programs a toy robot that turns about the origin of a grid. ${p.name} sees it move from P ${pt(v.point)} to P′ ${pt(image)}. Describe the rotation: how many degrees, and which way?`,
  (p, place, v, image) => `${p.name} draws a kitenge pattern for a tailor in ${place}. A leaf at P ${pt(v.point)} is rotated about the origin to make a new leaf at P′ ${pt(image)}. Describe the rotation.`,
  (p, place, v, image) => `At a school in ${place}, dancers form a pattern on a grid marked on the field, with the drummer at the origin. ${p.name} moves from P ${pt(v.point)} to P′ ${pt(image)} as the whole group turns about the drummer. Describe the turn.`,
  (p, place, v, image) => `A windmill model for a science fair in ${place} is drawn on a grid with its centre at the origin. ${p.name} turns the blades so that a tip at P ${pt(v.point)} moves to P′ ${pt(image)}. Describe this rotation.`,
];

/* ---------- perimeter (LA-A) ---------- */

const triangleSides = (build: Build, low: number, high: number): Sides => {
  for (;;) {
    const a = build.rng.int(low, high); const b = build.rng.int(low, high); const c = build.rng.int(Math.abs(a - b) + 1, Math.min(a + b - 1, 200));
    if (c >= low / 2) return [a, b, c];
  }
};
const PERIMETER_FRAMES: readonly { shape: Perimeter['shape']; unit: Perimeter['unit']; sides: (b: Build) => Sides; story: (p: Character, place: string, v: Perimeter) => string }[] = [
  { shape: 'rectangle', unit: 'm', sides: (b) => [b.rng.int(12, 25 + 10 * b.level), b.rng.int(6, 15 + 5 * b.level), 0],
    story: (p, place, v) => `${p.name} grows vegetables in a rectangular garden in ${place}, ${v.sides[0]} m long and ${v.sides[1]} m wide. Goats keep eating the cabbages, so ${p.he} wants to put a fence all the way round. How many metres of fencing are needed?` },
  { shape: 'rectangle', unit: 'cm', sides: (b) => [b.rng.int(25, 45 + 10 * b.level), b.rng.int(18, 35), 0],
    story: (p, place, v) => `${p.name} makes wooden frames for certificates at a workshop in ${place}. A certificate is ${v.sides[0]} cm long and ${v.sides[1]} cm wide. How long a strip of wood goes round its edge?` },
  { shape: 'square', unit: 'm', sides: (b) => { const s = b.rng.int(4, 12 + 4 * b.level); return [s, s, 0]; },
    story: (p, place, v) => `A poultry farmer in ${place}, ${p.name}, builds a square chicken run with sides of ${v.sides[0]} m. The run is enclosed with wire mesh on all four sides. Find the length of wire mesh needed.` },
  { shape: 'square', unit: 'cm', sides: (b) => { const s = b.rng.int(60, 150); return [s, s, 0]; },
    story: (p, place, v) => `${p.name} sews lace round the edge of a square tablecloth for a church in ${place}. Each side of the cloth is ${v.sides[0]} cm. How much lace is needed to go once round the cloth?` },
  { shape: 'triangle', unit: 'm', sides: (b) => triangleSides(b, 10, 30 + 10 * b.level),
    story: (p, place, v) => `At a road junction in ${place}, the town council has a triangular plot with sides ${sideList(v.sides, 'm')}. ${p.name} is hired to put a low fence round it. Find the length of fence needed.` },
  { shape: 'triangle', unit: 'cm', sides: (b) => { const s = b.rng.int(20, 40); return [s, s, b.rng.int(12, 30)]; },
    story: (p, place, v) => `For a school sports day in ${place}, ${p.name} sticks coloured tape round the edges of a triangular pennant with sides ${sideList(v.sides, 'cm')}. How much tape does one pennant need?` },
  { shape: 'l-shape', unit: 'm', sides: (b) => { const a = b.rng.int(12, 25); const w = b.rng.int(9, 20); return [a, w, b.rng.int(2, Math.min(a, w) - 3)]; },
    story: (p, place, v) => `${p.name} buys a plot of land in ${place}. It is a rectangle ${v.sides[0]} m by ${v.sides[1]} m, except for a square corner ${v.sides[2]} m by ${v.sides[2]} m that belongs to a neighbour’s kiosk. The plot is L-shaped. Find the length of the boundary of ${p.name}’s plot.` },
  { shape: 'l-shape', unit: 'cm', sides: (b) => { const a = b.rng.int(120, 180); const w = b.rng.int(100, 150); return [a, w, b.rng.int(30, 80)]; },
    story: (p, place, v) => `A carpenter in ${place}, ${p.name}, makes an L-shaped desk top. It is cut from a rectangle ${v.sides[0]} cm by ${v.sides[1]} cm by removing a square ${v.sides[2]} cm by ${v.sides[2]} cm from one corner. ${he(p)} puts an edging strip all round it. How long is the strip?` },
];

/* ---------- testing for a right angle (LA-B) ---------- */

const TRIPLES: readonly Sides[] = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [7, 24, 25], [20, 21, 29]];
function rightSides(build: Build, longest: number, right: boolean, minimum = 1): Sides {
  for (;;) {
    const base = build.rng.pick(build.level === 0 ? TRIPLES.slice(0, 3) : TRIPLES);
    const most = Math.floor(longest / base[2]);
    if (most < 1) continue;
    const k = build.rng.int(1, most);
    const sides = base.map((side) => side * k) as Sides;
    if (sides[0] < minimum) continue;
    if (!right) {
      const index = build.rng.pick([0, 1, 2, 2]); const side = sides[index] ?? 0;
      sides[index] = side >= 100 ? side - 1 : side + build.rng.pick([-1, 1]);
    }
    return sides;
  }
}
const RIGHT_FRAMES: readonly { unit: RightAngle['unit']; longest: number; minimum?: number; story: (p: Character, place: string, v: RightAngle) => string }[] = [
  { unit: 'm', longest: 15, story: (p, place, v) => `${p.name} is setting out the foundation of a house in ${place}. At one corner, ${p.he} stretches strings between pegs to make a triangle with sides ${sideList(v.sides, 'm')}. The corner must be a right angle. Is it? Give a reason.` },
  { unit: 'cm', longest: 100, minimum: 20, story: (p, place, v) => `${p.name}, a carpenter in ${place}, checks a cupboard door. The width is ${v.sides[0]} cm, the height is ${v.sides[1]} cm and the diagonal is ${v.sides[2]} cm. If the corner is a right angle, the square on the diagonal equals the sum of the squares on the other two sides. Is the corner a right angle?` },
  { unit: 'm', longest: 30, story: (p, place, v) => `A farmer near ${place}, ${p.name}, marks out a corner of a garden with ropes. The ropes form a triangle with sides ${sideList(v.sides, 'm')}. Does the corner make a right angle? Give a reason.` },
  { unit: 'cm', longest: 90, minimum: 15, story: (p, place, v) => `${p.name} is a tailor in ${place}. ${he(p)} folds a piece of cloth into a triangle with sides ${sideList(v.sides, 'cm')} to check whether the corner of the cloth is square. Is the triangle right-angled? Give a reason.` },
  { unit: 'm', longest: 40, minimum: 5, story: (p, place, v) => `The grounds keeper at a stadium in ${place}, ${p.name}, checks a corner of the football pitch. ${he(p)} measures ${v.sides[0]} m along one touchline, ${v.sides[1]} m along the goal line and ${v.sides[2]} m straight across between the two marks. Is the corner a right angle?` },
  { unit: 'cm', longest: 100, minimum: 20, story: (p, place, v) => `A welder in ${place}, ${p.name}, makes a metal gate. A brace across one corner forms a triangle with sides ${sideList(v.sides, 'cm')}. Is the corner of the gate a right angle? Give a reason.` },
  { unit: 'm', longest: 20, story: (p, place, v) => `A signpost in ${place} is held up by a straight wire from the top to a peg in the level ground. ${p.name} measures the post as ${v.sides[1]} m tall, the peg as ${v.sides[0]} m from its foot and the wire as ${v.sides[2]} m long. Is the post upright, at a right angle to the ground? Give a reason.` },
];

/* ---------- area (LA-D) ---------- */

const AREA_FRAMES: readonly { shape: Area['shape']; unit: Area['unit']; sides: (b: Build) => Sides; story: (p: Character, place: string, v: Area) => string }[] = [
  { shape: 'rectangle', unit: 'm', sides: (b) => [b.rng.int(6, 10 + 2 * b.level), b.rng.int(5, 8 + b.level), 0],
    story: (p, place, v) => `A classroom floor at a school in ${place} is a rectangle ${v.sides[0]} m long and ${v.sides[1]} m wide. ${p.name} needs to know its area to order floor tiles. Find the area of the floor.` },
  { shape: 'rectangle', unit: 'cm', sides: (b) => [b.rng.int(60, 120), b.rng.int(40, 90), 0],
    story: (p, place, v) => `${p.name} covers a rectangular notice board at a health centre in ${place} with green cloth. The board is ${v.sides[0]} cm long and ${v.sides[1]} cm wide. How much cloth is needed to cover it?` },
  { shape: 'triangle', unit: 'm', sides: (b) => [b.rng.int(10, 40), b.rng.int(6, 30), 0],
    story: (p, place, v) => `At a road junction in ${place}, there is a triangular plot with a base of ${v.sides[0]} m and a height of ${v.sides[1]} m. ${p.name} plans to plant grass on it. The area of a triangle is half of base × height. Find the area of the plot.` },
  { shape: 'triangle', unit: 'cm', sides: (b) => [b.rng.int(20, 60), b.rng.int(15, 40), 0],
    story: (p, place, v) => `${p.name} cuts triangular flags for a wedding in ${place}. Each flag has a base of ${v.sides[0]} cm and a height of ${v.sides[1]} cm. Find the area of material in one flag.` },
  { shape: 'composite', unit: 'm', sides: (b) => [b.rng.int(5, 9), b.rng.int(3, 4), b.rng.int(2, 3)],
    story: (p, place, v) => `${p.name} is painting the end wall of a house in ${place}. The wall is a rectangle ${v.sides[0]} m wide and ${v.sides[1]} m high, with a triangle on top that has the same base and a height of ${v.sides[2]} m. Find the total area of the wall.` },
  { shape: 'composite', unit: 'cm', sides: (b) => [b.rng.int(40, 80), b.rng.int(30, 60), b.rng.int(15, 30)],
    story: (p, place, v) => `A shop in ${place} orders a sign shaped like a house from ${p.name}, a signwriter. It is a rectangle ${v.sides[0]} cm wide and ${v.sides[1]} cm high with a triangular roof of base ${v.sides[0]} cm and height ${v.sides[2]} cm. Find the area of the sign.` },
  { shape: 'triangle', unit: 'm', sides: (b) => [b.rng.int(2, 6), b.rng.int(3, 8), 0],
    story: (p, place, v) => `A boat owner at a landing site in ${place}, ${p.name}, is replacing the sail on a boat. The sail is a triangle with a base of ${v.sides[0]} m and a height of ${v.sides[1]} m. How much canvas is in the sail?` },
  { shape: 'rectangle', unit: 'm', sides: (b) => [b.rng.int(4, 12), b.rng.int(3, 8), 0],
    story: (p, place, v) => `${p.name} keeps fish in a rectangular pond in ${place}, ${v.sides[0]} m long and ${v.sides[1]} m wide. ${he(p)} wants a net that covers the whole top of the pond. Find the area of the top of the pond.` },
];

/* ---------- guided items ---------- */

function guided(build: Build, _index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'similar-check': {
      const value = similarPair(build);
      return { body: task(value), story: pickFrame(build, 'similar-check', SIMILAR_FRAMES)(person, place, value) };
    }
    case 'enlargement': {
      const operation = outcome(build) === 'SIM-C' ? 'scale-factor' : 'image';
      const frame = pickFrame(build, `enlargement-${operation}`, ENLARGE_FRAMES);
      const value = enlargementTask(build, operation, frame.inverted);
      return { body: task(value), story: enlargementStory(frame, person, place, value) };
    }
    case 'circle-part': {
      const frame = pickFrame(build, 'circle-part', CIRCLE_FRAMES);
      return { body: task({ skill: 'circle-part', part: frame.part }), story: frame.story(person, place) };
    }
    case 'rotational-symmetry': {
      const frame = pickFrame(build, 'rotational-symmetry', SYMMETRY_FRAMES);
      const letters = build.level > 0 && !PLAIN_ONLY_FRAMES.includes(SYMMETRY_FRAMES.indexOf(frame));
      const shape = build.rng.pick(letters ? [...PLAIN_SHAPES, ...LETTERS] : PLAIN_SHAPES);
      return { body: task({ skill: 'rotational-symmetry', shape }), story: frame(person, place, shapeName(shape)) };
    }
    case 'turn': {
      const value = turnTask(build);
      return { body: task(value), story: pickFrame(build, 'turn', TURN_FRAMES)(person, place, value, COMPASS_WORDS[value.start]) };
    }
    case 'rotation-property': {
      if (outcome(build) === 'ROT-C') {
        const value = distanceTask(build);
        return { body: task(value), story: pickFrame(build, 'rotation-distance', DISTANCE_FRAMES)(person, place, value) };
      }
      const value = angleTask(build);
      return { body: task(value), story: pickFrame(build, 'rotation-angle', ANGLE_FRAMES)(person, place, value, rotate(value.point, value.turn)) };
    }
    case 'perimeter': {
      const frame = pickFrame(build, 'perimeter', PERIMETER_FRAMES);
      const value = checked((): Perimeter => ({ skill: 'perimeter', shape: frame.shape, sides: frame.sides(build), unit: frame.unit }));
      return { body: task(value), story: frame.story(person, place, value) };
    }
    case 'right-angle-check': {
      const frame = pickFrame(build, 'right-angle', RIGHT_FRAMES);
      const value = checked((): RightAngle => ({ skill: 'right-angle-check', sides: rightSides(build, frame.longest, build.rng.chance(0.5), frame.minimum), unit: frame.unit }));
      return { body: task(value), story: frame.story(person, place, value) };
    }
    case 'area': {
      const frame = pickFrame(build, 'area', AREA_FRAMES);
      const value = checked((): Area => ({ skill: 'area', shape: frame.shape, sides: frame.sides(build), unit: frame.unit }));
      return { body: task(value), story: frame.story(person, place, value) };
    }
    default: throw new Error(`No Senior 2 geometry builder for ${build.objectiveId}.`);
  }
}

/* ---------- extended items ---------- */

type Part = { body: QuestionBody; prompt: string };
const letters = ['A', 'B', 'C', 'D'];
/** A limit above or below `needed` by 8–25% (at least `least`), rounded to `step`, so the decision is never close. */
function near(build: Build, needed: number, step: number, least = step): { limit: number; enough: boolean } {
  const gap = Math.max(least, Math.round(needed * build.rng.int(8, 25) / 100 / step) * step);
  const enough = needed - gap <= 0 || build.rng.chance(0.5);
  return { limit: enough ? needed + gap : needed - gap, enough };
}

function similarExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const first = triangle(build);
  const k = build.rng.pick([2, 3, 4]);
  if (!alt) {
    const similarFirst = build.rng.chance(0.5);
    const like = partner({ ...build, level: 1 }, first, true, k); const unlike = checked((): SimilarCheck => ({ skill: 'similar-check', first, second: partner({ ...build, level: 1 }, first, false, k) })).second;
    const [b, c] = similarFirst ? [like, unlike] : [unlike, like];
    const name = similarFirst ? 'B' : 'C';
    const real = 25; const longest = first[2] * real;
    const { limit: timber, enough } = near(build, longest, 10, 20);
    return { title: `Roof trusses for a classroom in ${place}`, facts: factsOf(...first, ...b, ...c, real, timber),
      situation: `${person.name} is a carpenter building a new classroom block at a school in ${place}. Before cutting the timber, ${person.he} makes three small model trusses from sticks. Model truss A has sides ${sideList(first, 'cm')}. Truss B has sides ${sideList(b, 'cm')}. Truss C has sides ${sideList(c, 'cm')}. All the trusses on one roof must have the same shape as truss A. Each real truss will be ${real} times as big as model truss A, and each side must be cut from one piece of timber. The timber yard sells pieces ${timber} cm long. ${person.name} must decide whether these pieces are long enough.`,
      parts: [
        { body: task({ skill: 'similar-check', first, second: b }), prompt: 'Is truss B similar to truss A? Give a reason.' },
        { body: task({ skill: 'similar-check', first, second: c }), prompt: 'Is truss C similar to truss A? Give a reason.' },
        { body: open(`Truss ${name} is similar to truss A. Each side of truss ${name} is ${k} times the matching side of truss A (${first.map((side) => `${side * k} ÷ ${side} = ${k}`).join(', ')}), so the scale factor is ${k}.\nAward scores for matching the sides in order of size, the equal ratios and the scale factor ${k}.`), prompt: 'For the truss that is similar to truss A, find the scale factor and explain what it tells the carpenter.' },
        { body: open(`Longest side of a real truss = ${first[2]} × ${real} = ${longest} cm. Timber pieces are ${timber} cm long.\n${enough ? `${timber} ≥ ${longest}, so every side can be cut from one piece; ${person.name} should buy these pieces.` : `${timber} < ${longest}, so the longest side cannot be cut from one piece; ${person.name} should look for pieces at least ${longest} cm long.`}\nAward scores for the longest real side, the comparison with ${timber} cm and clear advice.`),
          prompt: `Advise ${person.name} whether the ${timber} cm pieces are long enough for every side of a real truss. Support your advice with calculations.` },
      ] };
  }
  const k2 = k === 2 ? 3 : 2;
  const gate = partner({ ...build, level: 1 }, first, true, k);
  const hall = checked((): SimilarCheck => ({ skill: 'similar-check', first, second: partner({ ...build, level: 1 }, first, build.rng.chance(0.5), k2) })).second;
  const shortest = first[0] * 5;
  const edge = 5 * (first[0] + first[1] + first[2]);
  const { limit: braid, enough } = near(build, edge, 5, 10);
  return { title: `Flags for a sports day in ${place}`, facts: factsOf(...first, ...gate, ...hall, shortest, braid),
    situation: `${person.name}, a tailor in ${place}, is sewing triangular flags for a school sports day. The pattern flag has sides ${sideList(first, 'cm')}. ${he(person)} has cut a flag for the gate with sides ${sideList(gate, 'cm')} and a flag for the hall with sides ${sideList(hall, 'cm')}. The head teacher wants every flag to be the same shape as the pattern flag. A giant flag for the stage must have its shortest side ${shortest} cm long. ${person.name} has ${braid} cm of gold braid to sew once round the edge of the giant flag, but is not sure whether it is enough.`,
    parts: [
      { body: task({ skill: 'similar-check', first, second: gate }), prompt: 'Is the gate flag similar to the pattern flag? Give a reason.' },
      { body: task({ skill: 'similar-check', first, second: hall }), prompt: 'Is the hall flag similar to the pattern flag? Give a reason.' },
      { body: open(`Scale factor = ${shortest} ÷ ${first[0]} = 5. Other sides: ${first[1]} × 5 = ${first[1] * 5} cm and ${first[2]} × 5 = ${first[2] * 5} cm.\nAward scores for the scale factor 5 and both sides with units.`), prompt: 'Find the lengths of the other two sides of the giant flag.' },
      { body: open(`Distance round the giant flag = ${shortest} + ${first[1] * 5} + ${first[2] * 5} = ${edge} cm. Braid = ${braid} cm.\n${enough ? `${braid} ≥ ${edge}, so the braid is enough; ${braid - edge} cm will be left over.` : `${braid} < ${edge}, so the braid is not enough; ${person.name} should buy at least ${edge - braid} cm more.`}\nAward scores for the distance round the flag, the comparison with ${braid} cm and clear advice.`),
        prompt: `Advise ${person.name} whether ${person.he} has enough braid for the giant flag. Support your advice with calculations.` },
    ] };
}

function enlargementExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const imageOutcome = outcome(build) === 'SIM-D';
  const operation = imageOutcome ? 'image' : 'scale-factor';
  const centre: Point = [build.rng.int(-2, 2), build.rng.int(-2, 2)];
  const k = alt && !imageOutcome ? build.rng.pick([-1, -2]) : build.rng.pick([2, 3]);
  const first = enlargementWith(build, operation, centre, k);
  const second = enlargementWith(build, operation, centre, k, [first.point]);
  const [a, b] = [first.point, second.point]; const [a2, b2] = [enlarge(centre, a, k), enlarge(centre, b, k)];
  if (imageOutcome && !alt) {
    const third = enlargementWith(build, operation, centre, k, [a, b]);
    const c = third.point;
    const tall = build.rng.int(15, 35); const copy = tall * k;
    const { limit: panel, enough } = near(build, copy, 5, 10);
    return { title: `A badge for the school gate in ${place}`, facts: factsOf(...centre, ...a, ...b, ...c, k, tall, panel),
      situation: `${person.name} is painting a large copy of the school badge on the gate of a school in ${place}. On a grid, the badge is a triangle with corners A ${pt(a)}, B ${pt(b)} and C ${pt(c)}. The copy is an enlargement with centre O ${pt(centre)} and scale factor ${k}. The badge on paper is ${tall} cm tall. The flat panel on the gate is ${panel} cm tall. ${person.name} wants to know whether the copy will fit on the panel.`,
      parts: [
        ...[first, second, third].map((value, i): Part => ({ body: task(value), prompt: `Find the coordinates of ${letters[i]}′, the image of ${letters[i]}.` })),
        { body: open(`Every length is multiplied by ${k}, so the copy is ${tall} × ${k} = ${copy} cm tall. The panel is ${panel} cm tall.\n${enough ? `${panel} ≥ ${copy}, so the copy fits on the panel with ${panel - copy} cm to spare.` : `${panel} < ${copy}, so the copy will not fit; ${person.name} should use a smaller scale factor or a taller panel.`}\nAward scores for the height of the copy, the comparison with ${panel} cm and clear advice.`),
          prompt: `Advise ${person.name} whether the copy of the badge will fit on the panel. Support your advice with calculations.` },
      ] };
  }
  if (imageOutcome) {
    const width = build.rng.int(15, 30); const shadow = width * k;
    const { limit: screen, enough } = near(build, shadow, 5, 10);
    return { title: `Shadow puppets in ${place}`, facts: factsOf(...centre, ...a, ...b, k, width, screen),
      situation: `For a drama club show at a school in ${place}, ${person.name} shines a lamp on a cardboard puppet so that its shadow falls on a screen. On a grid, the lamp is at L ${pt(centre)}. The puppet’s hand is at H ${pt(a)} and its foot is at F ${pt(b)}. The shadow is an enlargement of the puppet with centre L and scale factor ${k}. The puppet is ${width} cm wide and the screen is ${screen} cm wide. ${person.name} is not sure whether the whole shadow will fit on the screen.`,
      parts: [
        { body: task(first), prompt: 'Find the coordinates of H′, the shadow of the hand.' },
        { body: task(second), prompt: 'Find the coordinates of F′, the shadow of the foot.' },
        { body: open(`Every length is multiplied by the scale factor, so the shadow is ${width} × ${k} = ${shadow} cm wide. The screen is ${screen} cm wide.\n${enough ? `${screen} ≥ ${shadow}, so the whole shadow fits on the screen with ${screen - shadow} cm to spare.` : `${screen} < ${shadow}, so the shadow is too wide; ${person.name} should use a wider screen or move the puppet to make the shadow smaller.`}\nAward scores for the width of the shadow with its unit, the comparison with ${screen} cm and clear advice.`),
          prompt: `Advise ${person.name} whether the whole width of the shadow will fit on the screen. Support your advice with calculations.` },
      ] };
  }
  if (!alt) {
    const width = build.rng.int(15, 40); const big = width * k;
    const { limit: space, enough } = near(build, big, 5, 10);
    return { title: `A bigger logo for a signboard in ${place}`, facts: factsOf(...centre, ...a, ...a2, ...b, ...b2, width, space),
      situation: `${person.name} runs a printing shop in ${place}. A customer’s logo is ${width} cm wide on paper. ${he(person)} enlarges it for a signboard using a grid. The centre of enlargement is C ${pt(centre)}. Corner A ${pt(a)} of the logo moves to A′ ${pt(a2)}, and corner B ${pt(b)} moves to B′ ${pt(b2)}. The space for the logo on the signboard is ${space} cm wide. The customer wants to know whether the enlarged logo will fit in this space.`,
      parts: [
        { body: task(first), prompt: 'Find the scale factor of the enlargement, using A and A′.' },
        { body: task(second), prompt: 'Check the scale factor using B and B′.' },
        { body: open(`The scale factor is ${k}, so every length is ${k} times as long. Width on the signboard = ${width} × ${k} = ${big} cm. The space is ${space} cm wide.\n${enough ? `${space} ≥ ${big}, so the logo fits with ${space - big} cm to spare.` : `${space} < ${big}, so the logo will not fit; ${person.name} should advise a smaller enlargement or a bigger space.`}\nAward scores for the width of the enlarged logo, the comparison with ${space} cm and clear advice.`),
          prompt: `Advise the customer whether the enlarged logo will fit in the space on the signboard. Support your advice with calculations.` },
      ] };
  }
  const candle = build.rng.int(6, 12); const image = candle * Math.abs(k);
  const { limit: paper, enough } = near(build, image, 1, 2);
  return { title: `A pinhole camera in ${place}`, facts: factsOf(...centre, ...a, ...a2, ...b, ...b2, candle, paper),
    situation: `In the physics club at a school in ${place}, ${person.name} makes a pinhole camera from a tin. Light from a candle passes through the pinhole and forms an image on a paper screen. On a grid, the pinhole is at C ${pt(centre)}. The tip of the flame is at T ${pt(a)} and its image is at T′ ${pt(a2)}. The base of the candle is at B ${pt(b)} and its image is at B′ ${pt(b2)}. The candle with its flame is ${candle} cm tall. The paper screen is ${paper} cm tall. ${person.name} wants to know whether the whole image will fit on the screen.`,
    parts: [
      { body: task(first), prompt: 'Find the scale factor of the enlargement that maps T to T′.' },
      { body: task(second), prompt: 'Find the scale factor using B and B′.' },
      { body: open(`The scale factor is ${k}. The negative sign means the image is on the other side of the centre (the pinhole) and upside down. Its size is ${Math.abs(k) === 1 ? 'the same as the candle' : `${Math.abs(k)} times the size of the candle`}.\nAward scores for the meaning of the sign and the size.`), prompt: 'What does the scale factor tell you about the image of the candle?' },
      { body: open(`Height of the image = ${candle} × ${Math.abs(k)} = ${image} cm (the sign shows only that it is upside down). The screen is ${paper} cm tall.\n${enough ? `${paper} ≥ ${image}, so the whole image fits on the screen.` : `${paper} < ${image}, so part of the image is lost; ${person.name} should use a taller paper screen.`}\nAward scores for the height of the image, the comparison with ${paper} cm and clear advice.`),
        prompt: `Advise ${person.name} whether the whole image of the candle will fit on the paper screen. Support your advice with calculations.` },
    ] };
}

const GARDEN_FEATURES: readonly { part: CirclePart; text: string; ask: string }[] = [
  { part: 'radius', text: 'A straight path OA runs from the fountain O to the gate A on the fence.', ask: 'What name is given to the path OA?' },
  { part: 'diameter', text: 'A straight path BC crosses the garden through the fountain from one side of the fence to the other.', ask: 'What name is given to the path BC?' },
  { part: 'chord', text: 'A straight hedge DE joins two points on the fence but does not pass through the fountain.', ask: 'What name is given to the straight hedge DE?' },
  { part: 'arc', text: 'A bed of roses runs along the curved fence from F to G.', ask: 'What name is given to the curved part of the fence from F to G?' },
  { part: 'tangent', text: 'A straight road outside the garden touches the fence at only one point, T.', ask: 'What name is given to the line of the road?' },
  { part: 'circumference', text: 'The fence goes all the way round the edge of the garden.', ask: 'What name is given to the whole distance round the edge of the garden?' },
];
const CAKE_FEATURES: readonly { part: CirclePart; text: string; ask: string }[] = [
  { part: 'sector', text: 'The bride’s mother cuts a slice with two straight cuts from the centre to the edge.', ask: 'What name is given to the shape of the slice cut by the bride’s mother?' },
  { part: 'chord', text: 'The bride’s brother makes one straight cut PQ across the cake that misses the centre.', ask: 'What name is given to the straight cut PQ?' },
  { part: 'segment', text: 'The smaller piece cut off by PQ is given to the children.', ask: 'What name is given to the shape of the children’s piece?' },
  { part: 'tangent', text: 'A straight knife lies on the table, touching the edge of the cake at only one point.', ask: 'What name is given to the line of the knife?' },
  { part: 'radius', text: 'A candle stands at the centre, and a straight line of icing runs from the candle to the edge.', ask: 'What name is given to the line of icing?' },
  { part: 'arc', text: 'A row of sweets is placed along part of the curved edge of the cake.', ask: 'What name is given to the curved part of the edge with the sweets?' },
];

function circlePartExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const pool = alt ? CAKE_FEATURES : GARDEN_FEATURES;
  const chosen: typeof pool[number][] = [];
  while (chosen.length < 3) { const feature = build.rng.pick(pool); if (!chosen.includes(feature)) chosen.push(feature); }
  const parts: Part[] = chosen.map((feature) => ({ body: task({ skill: 'circle-part', part: feature.part }), prompt: feature.ask }));
  if (!alt) {
    const across = build.rng.int(6, 20) * 2; const reach = across / 2;
    const hose = reach + build.rng.pick([-1, 1]) * build.rng.int(2, 4);
    return { title: `A round garden in ${place}`, facts: [across, hose],
      situation: `The sub-county offices in ${place} have a round garden with a fountain at its centre O. ${person.name}, the gardener, describes it. ${pool.map((feature) => feature.text).join(' ')} The path BC is ${across} m long. A water tap stands beside the fountain at O, and ${person.name} has a hosepipe ${hose} m long. ${he(person)} must decide whether to buy a longer hosepipe to water the flowers along the fence.`,
      parts: [...parts, { body: open(`OA goes from the centre to the edge, so it is half of BC, which passes through the centre: ${across} ÷ 2 = ${reach} m. Every point on the fence is ${reach} m from O. The hosepipe is ${hose} m long.\n${hose >= reach ? `${hose} ≥ ${reach}, so the hosepipe reaches every point on the fence; ${person.name} need not buy a longer one.` : `${hose} < ${reach}, so the hosepipe cannot reach the fence; ${person.name} should buy one at least ${reach} m long.`}\nAward scores for the distance from O to the fence, the comparison with ${hose} m and clear advice.`),
        prompt: `Should ${person.name} buy a longer hosepipe to reach the fence from the tap at O? Give a reason based on your calculations.` }] };
  }
  const diameter = build.rng.pick([14, 21, 28, 35]); const round = 22 * diameter / 7;
  const ribbon = round + build.rng.pick([-1, 1]) * build.rng.int(6, 12);
  return { title: `A wedding cake in ${place}`, facts: [diameter, ribbon],
    situation: `${person.name} bakes a round wedding cake for a reception in ${place}. The cake has a diameter of ${diameter} cm. ${pool.map((feature) => feature.text).join(' ')} ${person.name} has a piece of ribbon ${ribbon} cm long to go once round the side of the cake. ${he(person)} is not sure whether it is long enough.`,
    parts: [...parts, { body: open(`The ribbon goes once round the edge, the circumference: C = πd = 22/7 × ${diameter} = ${round} cm. Ribbon = ${ribbon} cm.\n${ribbon >= round ? `${ribbon} ≥ ${round}, so the ribbon is long enough; ${ribbon - round} cm is left for the join.` : `${ribbon} < ${round}, so the ribbon is too short; ${person.name} should buy at least ${round - ribbon} cm more.`}\nAward scores for naming the circumference, the length ${round} cm, the comparison and clear advice.`),
      prompt: `Advise ${person.name} whether the ribbon is long enough to go once round the side of the cake. Take π = 22/7 and support your advice with calculations.` }] };
}

function symmetryExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const pool = alt ? LETTERS : PLAIN_SHAPES;
  const orderOf = (shape: SymmetryShape) => Number(answerOf({ skill: 'rotational-symmetry', shape }));
  const shapes: SymmetryShape[] = [];
  for (;;) {
    shapes.length = 0;
    while (shapes.length < 3) { const shape = build.rng.pick(pool); if (!shapes.includes(shape)) shapes.push(shape); }
    const highest = Math.max(...shapes.map(orderOf));
    // The tile choice needs one clear winner; the letter sign is decided by whichever letters have order 1.
    if (alt || shapes.filter((shape) => orderOf(shape) === highest).length === 1) break;
  }
  const orders = shapes.map(orderOf);
  const parts: Part[] = shapes.map((shape, i) => ({ body: task({ skill: 'rotational-symmetry', shape }), prompt: alt ? `What is the order of rotational symmetry of the ${shape}?` : `What is the order of rotational symmetry of tile ${letters[i]}?` }));
  if (!alt) {
    const best = Math.max(...orders); const tile = letters[orders.indexOf(best)];
    return { title: `Floor tiles for a clinic in ${place}`, facts: [],
      situation: `${person.name} is choosing floor tiles for a new clinic in ${place}. Tile A is ${article(shapes[0] ?? '')}, tile B is ${article(shapes[1] ?? '')} and tile C is ${article(shapes[2] ?? '')}. The tiler wants a tile that can be laid in as many ways as possible, so that it still fits its space after being turned about its centre. ${person.name} must decide which tile to buy.`,
      parts: [...parts, { body: open(`Tile ${tile} has the highest order, ${best}, so it fits in the most ways. It looks the same after every turn of 360° ÷ ${best} = ${360 / best}°.\nAward scores for choosing tile ${tile}, the reason and the angle ${360 / best}°.`), prompt: `Which tile should ${person.name} buy? Justify your answer, and give the angle through which it must turn each time to look the same.` }] };
  }
  const halfTurn = shapes.filter((_, i) => (orders[i] ?? 1) % 2 === 0);
  const mark = shapes.filter((shape) => !halfTurn.includes(shape));
  const listed = (group: readonly string[]) => group.map((shape) => shape.replace('letter ', '')).join(' and ');
  return { title: `Letters for a shop sign in ${place}`, facts: [],
    situation: `${person.name} is a signwriter in ${place}. ${he(person)} cuts large wooden letters for a shop sign: the letters ${shapes.slice(0, 2).map((shape) => shape.replace('letter ', '')).join(', ')} and ${(shapes[2] ?? '').replace('letter ', '')}. The worker who fixes the sign may put some letters upside down by mistake. ${person.name} wants to mark “TOP” only on the letters that would look wrong upside down, and must decide which letters need the mark.`,
    parts: [...parts, { body: open(`A letter looks the same after a half turn (180°) when its order is even. ${halfTurn.length ? `${listed(halfTurn)} ${halfTurn.length === 1 ? 'has' : 'have'} an even order, so ${halfTurn.length === 1 ? 'it looks' : 'they look'} correct upside down and need no mark` : 'None of these letters has an even order'}. ${mark.length ? `${listed(mark)} ${mark.length === 1 ? 'has' : 'have'} order 1 and ${mark.length === 1 ? 'looks' : 'look'} wrong upside down, so ${person.name} should mark ${mark.length === 1 ? 'it' : 'them'}.` : `No letter needs a mark.`}\nAward scores for each letter correctly sorted and the reason.`),
      prompt: `Which letters should ${person.name} mark “TOP”? Justify your answer.` }] };
}

function turnExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const level = { ...build, level: 1 as const };
  for (;;) {
    const first = turnTask(level, build.rng.pick(['N', 'E', 'S', 'W'] as const));
    const middle = fromWords(answerOf(first));
    const second = turnTask(level, alt ? build.rng.pick(COMPASS.filter((code) => code !== middle)) : middle);
    const end = fromWords(answerOf(second));
    if (second.degrees === first.degrees || (!alt && end === first.start)) continue;
    if (!alt) {
      const steps = ((COMPASS.indexOf(end) - COMPASS.indexOf(first.start)) % 8 + 8) % 8;
      const clockwise = steps * 45;
      const friend = build.cast.person();
      const right = build.rng.chance(0.5);
      const claim = right
        ? (build.rng.chance(0.5) ? { degrees: clockwise, direction: 'clockwise' } : { degrees: 360 - clockwise, direction: 'anticlockwise' })
        : clockwise === 180 ? { degrees: 90, direction: 'clockwise' } : { degrees: clockwise, direction: 'anticlockwise' };
      const claimSteps = claim.direction === 'clockwise' ? claim.degrees / 45 : 8 - claim.degrees / 45;
      const claimEnd = COMPASS[(COMPASS.indexOf(first.start) + claimSteps) % 8] ?? 'N';
      return { title: `A scouts’ game in ${place}`, facts: [Number(first.degrees), Number(second.degrees), claim.degrees],
        situation: `At a scouts’ camp near ${place}, ${person.name} plays a direction game. ${he(person)} starts facing ${COMPASS_WORDS[first.start]}. The leader calls: “Turn ${first.degrees}° ${first.direction}!” Then the leader calls: “Turn ${second.degrees}° ${second.direction}!” Another scout, ${friend.name}, says that one turn of ${claim.degrees}° ${claim.direction} from the start would end in the same direction. ${person.name} is not sure whether ${friend.name} is right.`,
        parts: [
          { body: task(first), prompt: `Which direction does ${person.name} face after the first call?` },
          { body: task(second), prompt: `Which direction does ${person.name} face after the second call?` },
          { body: open(`From ${COMPASS_WORDS[first.start]} to ${COMPASS_WORDS[end]} is ${steps} step${steps === 1 ? '' : 's'} of 45° clockwise: ${clockwise}° clockwise, which is the same as ${360 - clockwise}° anticlockwise.\nA turn of ${claim.degrees}° ${claim.direction} from ${COMPASS_WORDS[first.start]} ends facing ${COMPASS_WORDS[claimEnd]}.\n${right ? `This is the same as the final direction, so ${friend.name} is right.` : `The final direction is ${COMPASS_WORDS[end]}, not ${COMPASS_WORDS[claimEnd]}, so ${friend.name} is wrong; the single turn is ${clockwise}° clockwise or ${360 - clockwise}° anticlockwise.`}\nAward scores for the single turn from the start, the direction it gives and a clear decision.`),
            prompt: `Is ${friend.name}’s claim correct? Justify your answer.` },
        ] };
    }
    // Not the same or the opposite direction, so one way round is always shorter by at least 90°.
    const target = build.rng.pick(COMPASS.filter((code) => (COMPASS.indexOf(code) - COMPASS.indexOf(end) + 8) % 4 !== 0));
    const cw = (COMPASS.indexOf(target) - COMPASS.indexOf(end) + 8) % 8 * 45; const acw = 360 - cw;
    const way = cw < acw ? 'clockwise' : 'anticlockwise';
    return { title: `A fishing boat on the lake near ${place}`, facts: [Number(first.degrees), Number(second.degrees)],
      situation: `${person.name} steers a fishing boat on the lake near ${place}. Early in the morning, the boat is heading ${COMPASS_WORDS[first.start]} and ${person.name} turns it ${first.degrees}° ${first.direction}. Later, while heading ${COMPASS_WORDS[second.start]}, ${person.he} turns it ${second.degrees}° ${second.direction} to avoid a storm. After the storm, the landing site lies to the ${COMPASS_WORDS[target]} of the boat. ${person.name} wants to turn the boat through the smallest angle, and must decide whether to turn clockwise or anticlockwise.`,
      parts: [
        { body: task(first), prompt: 'In which direction is the boat heading after the morning turn?' },
        { body: task(second), prompt: 'In which direction is the boat heading after turning away from the storm?' },
        { body: open(`The boat is heading ${COMPASS_WORDS[end]} and must head ${COMPASS_WORDS[target]}.\nClockwise: ${cw / 45} step${cw === 45 ? '' : 's'} × 45° = ${cw}°. Anticlockwise: ${acw / 45} step${acw === 45 ? '' : 's'} × 45° = ${acw}°.\n${Math.min(cw, acw)}° < ${Math.max(cw, acw)}°, so ${person.name} should turn ${Math.min(cw, acw)}° ${way}.\nAward scores for both angles, the comparison and the chosen turn with its direction.`),
          prompt: `Which way should ${person.name} turn the boat to head for the landing site, and through what angle? Justify your answer.` },
      ] };
  }
}

function distanceExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const turn = build.rng.pick(TURNS);
  const first: RotationProperty = { ...distanceTask(build), turn };
  const second: RotationProperty = { ...distanceTask(build, first.point), turn };
  const [p, q] = [first.point, second.point]; const image = rotate(p, turn);
  if (!alt) {
    const [near1, far] = [Math.min(Math.hypot(...p), Math.hypot(...q)), Math.max(Math.hypot(...p), Math.hypot(...q))];
    const covered = build.rng.chance(0.5);
    let shade = covered ? far + build.rng.int(2, 4) : far - build.rng.int(2, 3);
    if (shade === near1) shade -= 1;
    return { title: `A merry-go-round in ${place}`, facts: factsOf(...p, ...q, shade),
      situation: `At a fun day in ${place}, a merry-go-round is drawn on a grid with its centre at the origin O. ${person.name} sits in a seat at A ${pt(p)} and a friend sits at B ${pt(q)}. The merry-go-round turns ${TURN_WORDS[turn]} about O. A round shade over the merry-go-round covers every point up to ${shade} units from O. The operator must decide whether both seats will still be in the shade after the turn.`,
      parts: [
        { body: task(first), prompt: `How far is ${person.name}’s seat from the centre O after the turn?` },
        { body: task(second), prompt: 'How far is the friend’s seat from O after the turn?' },
        { body: open(`A′ = ${pt(image)}. OA′ = √(${minus(image[0])}^2 + ${minus(image[1])}^2) = √${image[0] ** 2 + image[1] ** 2} = ${Math.hypot(...image)}, the same as part (a), because a rotation does not change distances from the centre.\nAward scores for A′, the distance and the reason.`), prompt: 'Write the coordinates of A′, the new position of the seat, and check your answer to part (a).' },
        { body: open(`After the turn the seats are ${Math.hypot(...p)} and ${Math.hypot(...q)} units from O, the same as before. The shade reaches ${shade} units.\n${covered ? `${far} ≤ ${shade}, so both seats stay in the shade.` : `${far} > ${shade}, so the seat ${far} units from O is outside the shade; the operator should not tell the riders that both seats are shaded.`}\nAward scores for using both distances, the comparison with ${shade} units and a clear decision.`),
          prompt: 'Advise the operator whether both seats are in the shade after the turn. Support your advice with calculations.' },
      ] };
  }
  return { title: `A ceiling fan in ${place}`, facts: factsOf(...p, ...q),
    situation: `A ceiling fan hangs in a staff room in ${place}. On ${person.name}’s grid drawing, the centre of the fan is at the origin O. The tip of one blade is at P ${pt(p)} and a dot of paint on another blade is at Q ${pt(q)}. The fan is switched on and turns ${TURN_WORDS[turn]}. A learner says the tip gets further from the centre the longer the fan turns. ${person.name} must decide whether the learner is right.`,
    parts: [
      { body: task(first), prompt: 'How far is the blade tip from O after the turn?' },
      { body: task(second), prompt: 'How far is the dot of paint from O after the turn?' },
      { body: open(`OP = √(${minus(p[0])}^2 + ${minus(p[1])}^2) = ${Math.hypot(...p)} before the turn, and OP′ = ${Math.hypot(...p)} after it.\nThe distances are equal, so the learner is wrong. A rotation keeps every point the same distance from the centre, however far the fan turns; only the direction changes.\nAward scores for comparing the two distances, “no” and the reason.`),
        prompt: 'Is the learner right? Justify your answer.' },
    ] };
}

function angleExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const firstTurn = build.rng.pick(TURNS); const secondTurn = build.rng.pick(TURNS.filter((turn) => turn !== firstTurn));
  const level = { ...build, level: 1 as const };
  const first = angleTask(level, firstTurn); let second = angleTask(level, secondTurn);
  while (second.point[0] === first.point[0] && second.point[1] === first.point[1]) second = angleTask(level, secondTurn);
  const [p, q] = [first.point, second.point]; const [p2, q2] = [rotate(p, firstTurn), rotate(q, secondTurn)];
  const facts = factsOf(...p, ...p2, ...q, ...q2);
  if (!alt) {
    // Repeating the same turn brings the star back only for a half turn.
    const again = rotate(p2, firstTurn); const back = firstTurn === '180';
    return { title: `A logo for a youth group in ${place}`, facts,
      situation: `${person.name} designs a logo for a youth group in ${place} on a grid. A star at S ${pt(p)} is rotated about the origin to S′ ${pt(p2)}. A drum at D ${pt(q)} is rotated about the origin to D′ ${pt(q2)}. ${person.name} now wants to move the star back from S′ to S. ${he(person)} plans to repeat the same rotation that moved S to S′, but is not sure whether this will work.`,
      parts: [
        { body: task(first), prompt: 'Describe the rotation that maps S to S′.' },
        { body: task(second), prompt: 'Describe the rotation that maps D to D′.' },
        { body: open(`Repeating ${TURN_NAMES[firstTurn]} about the origin maps S′ ${pt(p2)} to ${pt(again)}.\n${back ? `${pt(again)} is S, so the plan works: a half turn done twice is a full turn.` : `${pt(again)} is not S ${pt(p)}, so the plan does not work. ${person.name} should turn S′ ${TURN_NAMES[INVERSE[firstTurn]]} about the origin instead, which maps it to ${pt(rotate(p2, INVERSE[firstTurn]))}.`}\nAward scores for the image of S′, the comparison with S and a correct reverse rotation.`),
          prompt: `Should ${person.name} repeat the same rotation to move the star back to S? Justify your answer.` },
      ] };
  }
  const offered = build.rng.chance(0.5) ? INVERSE[secondTurn] : build.rng.pick(TURNS.filter((turn) => turn !== INVERSE[secondTurn]));
  const lands = rotate(q2, offered); const works = offered === INVERSE[secondTurn];
  return { title: `A Ferris wheel at a show in ${place}`, facts,
    situation: `At an agricultural show in ${place}, a Ferris wheel is drawn on a grid with its hub at the origin. On the first ride, ${person.name}’s seat moves from A ${pt(p)} to A′ ${pt(p2)}. On the second ride, the seat starts at B ${pt(q)} and stops at B′ ${pt(q2)}. To let the next rider in, the seat must go back from B′ to B. The operator plans to turn the wheel ${TURN_NAMES[offered]} and must decide whether this is correct.`,
    parts: [
      { body: task(first), prompt: 'Describe the rotation of the wheel on the first ride.' },
      { body: task(second), prompt: 'Describe the rotation of the wheel on the second ride.' },
      { body: open(`A turn of ${TURN_NAMES[offered]} about the origin maps B′ ${pt(q2)} to ${pt(lands)}.\n${works ? `${pt(lands)} is B, so the operator’s plan is correct; it undoes the second ride.` : `${pt(lands)} is not B ${pt(q)}, so the plan is wrong. The operator should turn the wheel ${TURN_NAMES[INVERSE[secondTurn]]}.`}\nAward scores for the image of B′, the comparison with B and a clear decision.`),
        prompt: 'Is the operator’s plan correct? Justify your answer.' },
    ] };
}

function perimeterExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (!alt) {
    const garden = checked((): Perimeter => ({ skill: 'perimeter', shape: 'rectangle', sides: [build.rng.int(15, 30), build.rng.int(8, 14), 0], unit: 'm' }));
    const pen = checked((): Perimeter => ({ skill: 'perimeter', shape: 'triangle', sides: triangleSides(build, 5, 12), unit: 'm' }));
    const price = build.rng.int(3, 8) * 500;
    const total = Number(answerOf(garden)) + Number(answerOf(pen)); const cost = total * price;
    const { limit: savings, enough } = near(build, cost, 5_000, 10_000);
    return { title: `Fencing a farm in ${place}`, facts: factsOf(...garden.sides, ...pen.sides, price, savings),
      situation: `${person.name} has a farm near ${place}. The vegetable garden is a rectangle ${garden.sides[0]} m long and ${garden.sides[1]} m wide. The goat pen is a triangle with sides ${sideList(pen.sides, 'm')}. ${he(person)} wants to fence both of them. Fencing wire costs ${fmt(price)} shillings per metre. ${person.name} has saved ${fmt(savings)} shillings for the wire and must decide whether to fence both this season.`,
      parts: [
        { body: task(garden), prompt: 'Find the perimeter of the vegetable garden.' },
        { body: task(pen), prompt: 'Find the perimeter of the goat pen.' },
        { body: open(`Total fence = ${answerOf(garden)} + ${answerOf(pen)} = ${total} m. Cost = ${total} × ${fmt(price)} = ${fmt(cost)} shillings. Savings = ${fmt(savings)} shillings.\n${enough ? `${fmt(savings)} ≥ ${fmt(cost)}, so ${person.name} can fence both this season and will have ${fmt(savings - cost)} shillings left.` : `${fmt(savings)} < ${fmt(cost)}, so the savings are not enough; ${person.name} needs ${fmt(cost - savings)} shillings more, or should fence only one of them now.`}\nAward scores for the total length, the cost in shillings, the comparison with the savings and clear advice.`),
          prompt: `Advise ${person.name} whether ${person.his} savings are enough to fence both the garden and the pen. Support your advice with calculations.` },
      ] };
  }
  const side = build.rng.int(40, 90);
  const mirror = checked((): Perimeter => ({ skill: 'perimeter', shape: 'square', sides: [side, side, 0], unit: 'cm' }));
  const desk = checked((): Perimeter => { const a = build.rng.int(120, 180); const w = build.rng.int(100, 150); return { skill: 'perimeter', shape: 'l-shape', sides: [a, w, build.rng.int(30, 70)], unit: 'cm' }; });
  const strip = build.rng.pick([200, 250, 300]);
  const total = Number(answerOf(mirror)) + Number(answerOf(desk)); const pieces = Math.ceil(total / strip);
  const stock = pieces >= 4 && build.rng.chance(0.5) ? pieces - build.rng.int(2, 3) : pieces + build.rng.int(2, 3);
  return { title: `Edging strips at a workshop in ${place}`, facts: factsOf(side, ...desk.sides, strip, stock),
    situation: `${person.name} is a carpenter in ${place}. ${he(person)} is putting an edging strip round a square mirror with sides of ${side} cm, and round an L-shaped desk top. The desk top is a rectangle ${desk.sides[0]} cm by ${desk.sides[1]} cm with a square ${desk.sides[2]} cm by ${desk.sides[2]} cm cut from one corner. Edging strip is sold in pieces ${strip} cm long. The workshop has ${stock} pieces in store. ${person.name} must decide whether to buy more pieces before starting.`,
    parts: [
      { body: task(mirror), prompt: 'Find the length of edging needed for the mirror.' },
      { body: task(desk), prompt: 'Find the length of edging needed for the desk top.' },
      { body: open(`Total = ${answerOf(mirror)} + ${answerOf(desk)} = ${total} cm. ${total} ÷ ${strip} = ${(total / strip).toFixed(2).replace(/\.?0+$/, '')}, so ${pieces} pieces are needed (round up). Pieces in store = ${stock}.\n${stock >= pieces ? `${stock} ≥ ${pieces}, so ${person.name} need not buy more; ${stock - pieces} pieces will be left.` : `${stock} < ${pieces}, so ${person.name} should buy ${pieces - stock} more pieces.`}\nAward scores for the total, rounding up, the comparison with ${stock} and clear advice.`),
        prompt: `Advise ${person.name} whether to buy more edging strip and, if so, how many pieces. Support your advice with calculations.` },
    ] };
}

function rightAngleExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const level = { ...build, level: 1 as const };
  if (!alt) {
    const good = checked((): RightAngle => ({ skill: 'right-angle-check', sides: rightSides(level, 15, true), unit: 'm' }));
    let base = rightSides(level, 15, true);
    while (base.join() === good.sides.join()) base = rightSides(level, 15, true);
    const bad: RightAngle = checked(() => ({ skill: 'right-angle-check', sides: [base[0], base[1], base[2] + build.rng.pick([-1, 1])], unit: 'm' }));
    return { title: `Setting out a house in ${place}`, facts: factsOf(...good.sides, ...bad.sides),
      situation: `${person.name} is a builder setting out the foundation of a house in ${place}. Every corner must be a right angle. At corner P, the strings form a triangle with sides ${sideList(good.sides, 'm')}. At corner Q, they form a triangle with sides ${sideList(bad.sides, 'm')}. ${person.name} must decide whether to move the strings at either corner before digging.`,
      parts: [
        { body: task(good), prompt: 'Is corner P a right angle? Give a reason.' },
        { body: task(bad), prompt: 'Is corner Q a right angle? Give a reason.' },
        { body: open(`Keep the two shorter sides ${base[0]} m and ${base[1]} m. For a right angle the longest side must be √(${base[0]}^2 + ${base[1]}^2) = √${base[0] ** 2 + base[1] ** 2} = ${base[2]} m, not ${bad.sides[2]} m.\nAward scores for the squares, the square root and ${base[2]} m.`), prompt: 'At corner Q, the two shorter strings are correct. How long should the longest string be?' },
      ] };
  }
  const first = checked((): RightAngle => ({ skill: 'right-angle-check', sides: rightSides(level, 100, build.rng.chance(0.5), 30), unit: 'cm' }));
  let second = checked((): RightAngle => ({ skill: 'right-angle-check', sides: rightSides(level, 100, build.rng.chance(0.5), 30), unit: 'cm' }));
  while (second.sides.join() === first.sides.join()) second = checked((): RightAngle => ({ skill: 'right-angle-check', sides: rightSides(level, 100, build.rng.chance(0.5), 30), unit: 'cm' }));
  const square = (sides: Sides) => sides[0] ** 2 + sides[1] ** 2 === sides[2] ** 2;
  const verdict = (label: string, sides: Sides) => `${label}: ${sides[0]}^2 + ${sides[1]}^2 = ${fmt(sides[0] ** 2 + sides[1] ** 2)} and ${sides[2]}^2 = ${fmt(sides[2] ** 2)}, ${square(sides) ? 'equal, so the corner is a right angle and the frame is ready for glass' : 'not equal, so the corner is not a right angle and the frame must be fixed first'}.`;
  const ready = [first, second].filter((frame) => square(frame.sides)).length;
  return { title: `Window frames at a workshop in ${place}`, facts: factsOf(...first.sides, ...second.sides),
    situation: `${person.name} makes wooden window frames at a workshop in ${place}. The first frame is ${first.sides[0]} cm wide and ${first.sides[1]} cm high, and its diagonal measures ${first.sides[2]} cm. The second frame is ${second.sides[0]} cm wide and ${second.sides[1]} cm high, and its diagonal measures ${second.sides[2]} cm. A frame whose corners are not right angles will not hold the glass. The glass cutter comes tomorrow, and ${person.name} must decide which frames to send for glass.`,
    parts: [
      { body: task(first), prompt: 'Does the first frame have a right-angled corner? Give a reason.' },
      { body: task(second), prompt: 'Does the second frame have a right-angled corner? Give a reason.' },
      { body: open(`${verdict('First frame', first.sides)}\n${verdict('Second frame', second.sides)}\n${ready === 2 ? `Both frames are ready, so ${person.name} should send both for glass.` : ready === 0 ? `Neither frame is ready, so ${person.name} should fix both before the glass cutter comes.` : `${person.name} should send only the ${square(first.sides) ? 'first' : 'second'} frame for glass and fix the other one.`}\nAward scores for each comparison of squares and clear advice for each frame.`),
        prompt: `Advise ${person.name} which frames to send for glass. Support your advice with calculations.` },
    ] };
}

function areaExtended(build: Build, alt: boolean): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (!alt) {
    const wall = checked((): Area => ({ skill: 'area', shape: 'composite', sides: [build.rng.int(6, 10), build.rng.int(3, 4), build.rng.int(2, 3)], unit: 'm' }));
    const door = checked((): Area => ({ skill: 'area', shape: 'rectangle', sides: [build.rng.int(1, 2), build.rng.pick([2, 3]), 0], unit: 'm' }));
    const cover = build.rng.pick([8, 10, 12]);
    const paint = Number(answerOf(wall)) - Number(answerOf(door)); const tins = Math.ceil(paint / cover);
    const have = tins >= 4 && build.rng.chance(0.5) ? tins - 2 : tins + 2;
    return { title: `Painting a house in ${place}`, facts: factsOf(...wall.sides, door.sides[0], door.sides[1], cover, have),
      situation: `${person.name} is painting the end wall of a house in ${place}. The wall is a rectangle ${wall.sides[0]} m wide and ${wall.sides[1]} m high, with a triangle on top of the same width and ${wall.sides[2]} m high. In the wall is a door ${door.sides[0]} m wide and ${door.sides[1]} m high, which is not painted. One tin of paint covers ${cover} m². ${person.name} has ${have} tins left from an earlier job and must decide whether to buy more paint.`,
      parts: [
        { body: task(wall), prompt: 'Find the total area of the end wall, including the door.' },
        { body: task(door), prompt: 'Find the area of the door.' },
        { body: open(`Area to paint = ${answerOf(wall)} − ${answerOf(door)} = ${paint} m². Tins = ${paint} ÷ ${cover} = ${(paint / cover).toFixed(2).replace(/\.?0+$/, '')}, so ${tins} tins are needed (round up). Tins in hand = ${have}.\n${have >= tins ? `${have} ≥ ${tins}, so ${person.name} need not buy more paint; ${have - tins} tins will be left.` : `${have} < ${tins}, so ${person.name} should buy ${tins - have} more tins.`}\nAward scores for subtracting the door, dividing by ${cover}, rounding up and clear advice.`),
          prompt: `Advise ${person.name} whether ${person.he} needs to buy more paint and, if so, how many tins. Support your advice with calculations.` },
      ] };
  }
  for (;;) {
    const plot = checked((): Area => ({ skill: 'area', shape: 'triangle', sides: [build.rng.int(15, 40), build.rng.int(10, 30), 0], unit: 'm' }));
    const garden = checked((): Area => ({ skill: 'area', shape: 'rectangle', sides: [build.rng.int(12, 30), build.rng.int(8, 20), 0], unit: 'm' }));
    const [t, r] = [Number(answerOf(plot)), Number(answerOf(garden))];
    // A clear winner: the areas differ by at least a tenth of the larger one.
    if (Math.abs(t - r) < Math.max(t, r) / 10) continue;
    return { title: `Two plots of land in ${place}`, facts: factsOf(plot.sides[0], plot.sides[1], garden.sides[0], garden.sides[1]),
      situation: `${person.name}, a farmer near ${place}, is offered two plots for the same price. Plot A is a triangle with a base of ${plot.sides[0]} m and a height of ${plot.sides[1]} m. Plot B is a rectangle ${garden.sides[0]} m long and ${garden.sides[1]} m wide. ${he(person)} wants the plot with more land for growing beans, but must decide which plot that is.`,
      parts: [
        { body: task(plot), prompt: 'Find the area of plot A.' },
        { body: task(garden), prompt: 'Find the area of plot B.' },
        { body: open(`Plot A = ${t} m² and plot B = ${r} m². ${Math.max(t, r)} > ${Math.min(t, r)}, so ${person.name} should choose plot ${t > r ? 'A' : 'B'}; it is bigger by ${Math.max(t, r)} − ${Math.min(t, r)} = ${Math.abs(t - r)} m².\nAward scores for comparing the two areas, the choice and the difference.`),
          prompt: `Which plot should ${person.name} choose? Justify your answer and state by how many square metres it is bigger.` },
      ] };
  }
}

function extendedFor(build: Build, alt: boolean): ExtendedItem {
  switch (build.definition.skill) {
    case 'similar-check': return similarExtended(build, alt);
    case 'enlargement': return enlargementExtended(build, alt);
    case 'circle-part': return circlePartExtended(build, alt);
    case 'rotational-symmetry': return symmetryExtended(build, alt);
    case 'turn': return turnExtended(build, alt);
    case 'rotation-property': return outcome(build) === 'ROT-C' ? distanceExtended(build, alt) : angleExtended(build, alt);
    case 'perimeter': return perimeterExtended(build, alt);
    case 'right-angle-check': return rightAngleExtended(build, alt);
    case 'area': return areaExtended(build, alt);
    default: throw new Error(`No Senior 2 geometry builder for ${build.objectiveId}.`);
  }
}

/** Exam wording; only rotational symmetry needs a correct article before the shape. */
function shortPrompt(body: QuestionBody): string | undefined {
  if (body.kind !== 'math-task' || body.task.skill !== 'rotational-symmetry') return undefined;
  return `State the order of rotational symmetry of ${shapeName(body.task.shape)}.`;
}

export const s2xGeometryBuilder: TopicBuilder = { guided, extended: (build) => extendedFor(build, false), extendedAlt: (build) => extendedFor(build, true), shortPrompt };

/** Steps and common mistakes for each outcome, keyed by the outcome code such as 'SIM-A'. */
export const s2xGeometryNotes: Record<string, SkillNote> = {
  'SIM-A': {
    steps: ['Write the sides of each triangle from shortest to longest.', 'Divide each side of the bigger triangle by the matching side of the smaller one.', 'If all three answers are equal, the triangles are similar.', 'If even one answer is different, they are not similar.'],
    mistakes: ['Matching sides in the order they are written instead of shortest with shortest.', 'Checking only two pairs of sides.'],
  },
  'SIM-C': {
    steps: ['Find how far P is from the centre: across and up.', 'Find how far P′ is from the centre in the same way.', 'Divide the image distance by the object distance.', 'A negative answer means the image is on the other side of the centre.'],
    mistakes: ['Dividing the coordinates of P′ by the coordinates of P without using the centre.', 'Dropping the minus sign of a negative scale factor.'],
  },
  'SIM-D': {
    steps: ['Find how far P is from the centre: across and up.', 'Multiply both distances by the scale factor.', 'Add the new distances to the centre to get P′.', 'Check that P′, P and the centre lie on one straight line.'],
    mistakes: ['Multiplying the coordinates of P by the scale factor when the centre is not the origin.', 'Adding the distances to P instead of to the centre.'],
  },
  'CIRC-A': {
    steps: ['Ask: is it a straight line or a curved part?', 'For a line, check whether it passes through the centre or touches the circle at one point.', 'For a region, check whether it is bounded by two radii or by a chord.', 'Name the part with the correct word.'],
    mistakes: ['Calling every straight line across a circle a diameter; only one through the centre is.', 'Mixing up a sector (two radii) and a segment (a chord).'],
  },
  'ROT-A': {
    steps: ['Mark one corner of the shape so you can follow it.', 'Turn the shape about its centre through one full turn.', 'Count how many times it looks exactly as it did at the start.', 'That count is the order; order 1 means no rotational symmetry.'],
    mistakes: ['Counting lines of symmetry instead of turns.', 'Giving order 0 for a shape with no rotational symmetry; the order is 1.'],
  },
  'ROT-B': {
    steps: ['Find your starting direction on the compass.', 'Divide the angle by 45° to count the steps between compass points.', 'Move that many steps clockwise (the way clock hands go) or anticlockwise.', 'Name the direction where you stop.'],
    mistakes: ['Turning the wrong way: clockwise goes N, NE, E, SE.', 'Counting the starting point as one step.'],
  },
  'ROT-C': {
    steps: ['Remember that a rotation does not change distances from the centre.', 'Find the distance of P from the origin: √(x^2 + y^2).', 'The image P′ is the same distance from the origin.', 'Give the answer in units.'],
    mistakes: ['Adding x and y instead of using √(x^2 + y^2).', 'Thinking the distance changes with the angle of turn.'],
  },
  'ROT-D': {
    steps: ['Write P and its image P′.', 'Compare them with the rules: 90° clockwise (x, y) → (y, −x); 90° anticlockwise (x, y) → (−y, x); 180° (x, y) → (−x, −y).', 'Choose the rule that gives P′.', 'Describe the rotation by its centre, angle and direction.'],
    mistakes: ['Leaving out the direction for a quarter turn.', 'Mixing up the clockwise and anticlockwise rules.'],
  },
  'LA-A': {
    steps: ['Sketch the shape and write every side on it.', 'Find any missing side lengths.', 'Add all the outside edges.', 'Write the unit of length.'],
    mistakes: ['Adding only two sides of a rectangle.', 'For an L-shape, forgetting that cutting out a corner square leaves the perimeter the same.'],
  },
  'LA-B': {
    steps: ['Find the longest side.', 'Square the two shorter sides and add them.', 'Square the longest side.', 'If the two answers are equal, the triangle is right-angled; if not, it is not.'],
    mistakes: ['Squaring the wrong side as the longest.', 'Adding the sides without squaring them.'],
  },
  'LA-D': {
    steps: ['Decide whether the shape is a rectangle, a triangle or both together.', 'Rectangle: length × width.', 'Triangle: ½ × base × height.', 'For a composite shape, add the parts and write square units.'],
    mistakes: ['Forgetting the ½ for a triangle.', 'Writing m instead of m² for an area.'],
  },
};
