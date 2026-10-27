import type { MathTask } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, open, task } from '../s2-kit.ts';
import type { Build, ExtendedItem, GuidedItem, TopicBuilder } from '../types.ts';

type Similar = Extract<MathTask, { skill: 'similar-figures' }>;
type Circle = Extract<MathTask, { skill: 'circle' }>;
type Rotation = Extract<MathTask, { skill: 'rotation' }>;
type Pythagoras = Extract<MathTask, { skill: 'pythagoras' }>;
type Solid = Extract<MathTask, { skill: 'solid' }>;
type Conversion = Extract<MathTask, { skill: 'unit-conversion' }>;
const TURN_WORDS = { '90-clockwise': 'through 90° clockwise', '90-anticlockwise': 'through 90° anticlockwise', '180': 'through 180°' } as const;

/* ---------- similar figures ---------- */

/** small and large are corresponding lengths; known is a length of the smaller figure. */
const SIMILAR_LENGTHS: readonly { unit: Similar['unit']; make: (build: Build) => [number, number, number]; story: (p: Character, place: string, v: Similar) => string }[] = [
  { unit: 'cm', make: (b) => { const s = b.rng.pick([40, 50, 60]); return [s, s * b.rng.int(3, 6), b.rng.int(14, 17) * 10]; },
    story: (p, place, v) => `${p.name} wants to find the height of a tree at a school in ${place} without climbing it. At the same time of day, ${p.name}'s shadow is ${v.small} cm long and the tree's shadow is ${v.large} cm long. ${capitalise(p.he)} is ${v.known} cm tall. The sun makes similar triangles. Find the height of the tree in centimetres.` },
  { unit: 'cm', make: (b) => { const s = b.rng.int(2, 5) * 2; return [s, s * b.rng.int(10, 30), b.rng.int(2, 6)]; },
    story: (p, place, v) => `${p.name} builds a model of a classroom block for a science fair in ${place}. The model is ${v.small} cm long and the real block is ${v.large} cm long. The model door is ${v.known} cm high. The model and the block are similar. Find the height of the real door in centimetres.` },
  { unit: 'cm', make: (b) => { const s = b.rng.int(3, 6); return [s, s * b.rng.int(2, 4), b.rng.int(4, 9)]; },
    story: (p, place, v) => `A photograph of a football team in ${place} is ${v.small} cm wide and ${v.known} cm tall. ${p.name} enlarges it so that the width becomes ${v.large} cm. The enlargement is similar to the original. Find the new height in centimetres.` },
  { unit: 'm', make: (b) => { const s = b.rng.int(2, 4); return [s, s * b.rng.int(2, 5), b.rng.int(3, 7)]; },
    story: (p, place, v) => `A carpenter in ${place}, ${p.name}, makes two similar triangular roof trusses. The base of the small truss is ${v.small} m and the base of the large truss is ${v.large} m. The sloping side of the small truss is ${v.known} m. Find the sloping side of the large truss.` },
  { unit: 'cm', make: (b) => { const s = b.rng.pick([4, 6, 8]); return [s, s * b.rng.int(2, 3) + s / 2, b.rng.int(2, 6) * 2]; },
    story: (p, place, v) => `Two similar ramps are being built at a health centre in ${place}. The short ramp rises ${v.small} cm over a length of ${v.known} cm. The long ramp rises ${v.large} cm. ${p.name} needs the length of the long ramp. Find it in centimetres.` },
  { unit: 'cm', make: (b) => { const s = b.rng.int(2, 5); return [s, s * b.rng.int(3, 6), b.rng.int(3, 8)]; },
    story: (p, place, v) => `${p.name} draws a map of a farm near ${place}. A fence ${v.small} cm long on the small map is ${v.large} cm long on a bigger, similar map. A path is ${v.known} cm long on the small map. Find the length of the path on the bigger map.` },
];
const SIMILAR_SCALES: readonly { measure: 'area' | 'volume'; unit: Similar['unit']; quantity?: Similar['quantity']; size: [number, number]; factor: [number, number]; story: (p: Character, place: string, v: Similar, unit: string) => string }[] = [
  { measure: 'volume', unit: 'cm', quantity: 'people', size: [12, 20], factor: [2, 4], story: (p, place, v) => `${p.name} has a cylindrical saucepan with a diameter of ${v.small} cm. The cook at a school in ${place} has a similar saucepan with a diameter of ${v.large} cm. ${p.name}'s saucepan holds enough porridge for ${v.known} ${v.known === 1 ? 'person' : 'people'}. How many people can the cook serve? Use the volume scale factor.` },
  { measure: 'volume', unit: 'cm', quantity: 'litres', size: [15, 25], factor: [2, 2], story: (p, place, v, unit) => `Two similar jerrycans are sold in ${place}. The small one is ${v.small} cm tall and holds ${v.known} ${unit}; the large one is ${v.large} cm tall. ${p.name} needs the capacity of the large jerrycan, in ${unit}.` },
  { measure: 'area', unit: 'cm', size: [3, 8], factor: [3, 6], story: (p, place, v, unit) => `${p.name} enlarges a school badge for a banner in ${place}. A length of ${v.small} cm on the badge becomes ${v.large} cm on the banner. The badge has an area of ${v.known} ${unit}. Find the area of the badge on the banner.` },
  { measure: 'area', unit: 'm', size: [8, 20], factor: [2, 3], story: (p, place, v, unit) => `Two similar rectangular plots are sold in ${place}. Their lengths are ${v.small} m and ${v.large} m. The smaller plot has an area of ${v.known} ${unit}. ${p.name} wants the area of the larger plot.` },
  { measure: 'volume', unit: 'cm', size: [5, 15], factor: [2, 3], story: (p, place, v, unit) => `A factory in ${place} makes two similar boxes. The small box is ${v.small} cm long and the large box is ${v.large} cm long. The small box holds ${v.known} ${unit}. ${p.name} needs the volume of the large box.` },
  { measure: 'area', unit: 'cm', size: [3, 9], factor: [2, 4], story: (p, place, v, unit) => `${p.name} photocopies a map of ${place}, enlarging every length from ${v.small} cm to ${v.large} cm. A lake on the small map covers ${v.known} ${unit}. Find its area on the enlarged map.` },
];

/* ---------- circles ---------- */

const CIRCLES: readonly { measure: Circle['measure']; unit: Circle['unit']; story: (p: Character, place: string, v: Circle) => string }[] = [
  { measure: 'circumference', unit: 'cm', story: (p, place, v) => `${p.name} rides a bicycle in ${place}. Each wheel has a ${v.given} of ${v.length} ${v.unit}. In one full turn, the bicycle moves forward by the circumference of a wheel. Take π = ${v.pi}. Find how far it moves in one turn.` },
  { measure: 'area', unit: 'm', story: (p, place, v) => `A round flower bed in front of the town council offices in ${place} has a ${v.given} of ${v.length} ${v.unit}. ${p.name} must buy grass to cover it. Take π = ${v.pi}. Find the area of the flower bed.` },
  { measure: 'circumference', unit: 'm', story: (p, place, v) => `${p.name} is putting a wire fence around a circular borehole platform in ${place}. The platform has a ${v.given} of ${v.length} ${v.unit}. Take π = ${v.pi}. Find the length of fence needed for one round.` },
  { measure: 'area', unit: 'cm', story: (p, place, v) => `A circular water tank at a school in ${place} has a lid with a ${v.given} of ${v.length} ${v.unit}. ${p.name} wants to paint the top of the lid. Take π = ${v.pi}. Find the area of the lid.` },
  { measure: 'circumference', unit: 'm', story: (p, place, v) => `A roundabout in ${place} is a circle with a ${v.given} of ${v.length} ${v.unit}. ${p.name} plans to plant flowers around its edge. Take π = ${v.pi}. Find the distance around the roundabout.` },
  { measure: 'area', unit: 'cm', story: (p, place, v) => `${p.name} bakes a round cake for a wedding in ${place}. The cake has a ${v.given} of ${v.length} ${v.unit}. Take π = ${v.pi}. Find the area of the top of the cake.` },
  { measure: 'circumference', unit: 'm', story: (p, place, v) => `The running track in a stadium in ${place} has a circular warm-up area with a ${v.given} of ${v.length} ${v.unit}. ${p.name} jogs once around its edge. Take π = ${v.pi}. How far does ${p.he} jog?` },
];
function circleTask(build: Build, measure: Circle['measure'], unit: Circle['unit']): Circle {
  return checked((): Circle => {
    const sevens = build.rng.chance(0.55);
    const given = build.rng.pick(['radius', 'diameter'] as const);
    const length = sevens ? (given === 'radius' ? 7 : 14) * build.rng.int(1, build.level === 2 ? 6 : 3) : build.rng.int(2, 20) * (given === 'diameter' ? 2 : 1);
    return { skill: 'circle', measure, given, length, pi: sevens ? '22/7' : '3.142', unit };
  });
}

/* ---------- rotation ---------- */

const ROTATIONS: readonly ((p: Character, place: string, point: string, turn: string) => string)[] = [
  (p, place, pt, turn) => `${p.name} designs a school badge for a school in ${place} on a square grid. One corner of the design is at P ${pt}. To make a pattern, the design is rotated ${turn} about the origin. Find the coordinates of the image of P.`,
  (p, place, pt, turn) => `A windmill model in a science fair in ${place} has a blade tip at P ${pt} on a grid. ${p.name} turns the blades ${turn} about the centre at the origin. Find where the tip moves to.`,
  (p, place, pt, turn) => `${p.name} draws a kitenge pattern for a tailor in ${place} on a grid. A flower in the pattern sits at P ${pt}. It is rotated ${turn} about the origin to make the next flower. Find its new coordinates.`,
  (p, place, pt, turn) => `In a mathematics lesson in ${place}, ${p.name} plots the point P ${pt} and rotates it ${turn} about the origin. Find the coordinates of the image P′.`,
  (p, place, pt, turn) => `A Ferris wheel at an agricultural show in ${place} is drawn on a grid with its centre at the origin. One seat is at P ${pt}. The wheel turns ${turn}. ${p.name} wants the new position of the seat.`,
  (p, place, pt, turn) => `${p.name} is tiling a floor in ${place} with a rotating design. A tile corner is at P ${pt} on the plan. The tile is rotated ${turn} about the origin. Find the image of P.`,
];
function rotationTask(build: Build, index: number): Rotation {
  const turn = (['90-clockwise', '90-anticlockwise', '180'] as const)[index % 3] ?? '180';
  let point: [number, number] = [build.rng.int(-5, 5), build.rng.int(-5, 5)];
  while (point[0] === 0 && point[1] === 0) point = [build.rng.int(1, 5), build.rng.int(-5, 5)];
  return { skill: 'rotation', point, turn };
}
const pointText = ([x, y]: readonly [number, number]) => `(${x < 0 ? `−${-x}` : x}, ${y < 0 ? `−${-y}` : y})`;

/* ---------- Pythagoras ---------- */

const TRIPLES = [[3, 4], [5, 12], [6, 8], [8, 15], [9, 12], [7, 24], [12, 16], [20, 21]] as const;
const RIGHT_TRIANGLES: readonly { find: Pythagoras['find']; unit: Pythagoras['unit']; story: (p: Character, place: string, v: Pythagoras, c: number) => string }[] = [
  { find: 'hypotenuse', unit: 'km', story: (p, place, v) => `${p.name} rides a boda boda ${v.legs[0]} km east from a stage in ${place}, then ${v.legs[1]} km north. The two roads meet at a right angle. Find the straight-line distance back to the stage in kilometres.` },
  { find: 'leg', unit: 'm', story: (p, place, v, c) => `A ladder ${c} ${v.unit} long leans against the wall of a church in ${place}. Its foot is ${v.legs[0]} ${v.unit} from the bottom of the wall, and the wall is upright. ${p.name} wants to know how high up the wall the ladder reaches. Find this height.` },
  { find: 'hypotenuse', unit: 'm', story: (p, place, v) => `A rectangular football pitch in ${place} is ${v.legs[1]} ${v.unit} long and ${v.legs[0]} ${v.unit} wide. ${p.name} runs straight across it from one corner to the opposite corner. Find the length of this diagonal.` },
  { find: 'leg', unit: 'm', story: (p, place, v, c) => `${p.name} flies a kite in ${place}. The string is ${c} ${v.unit} long and pulled straight, and the kite is directly above a point ${v.legs[0]} ${v.unit} away. Find the height of the kite.` },
  { find: 'hypotenuse', unit: 'm', story: (p, place, v) => `A tent pole at a camp near ${place} is ${v.legs[0]} ${v.unit} tall. A rope is tied from its top to a peg ${v.legs[1]} ${v.unit} from its foot on level ground. ${p.name} needs the length of the rope. Find it.` },
  { find: 'leg', unit: 'cm', story: (p, place, v, c) => `A rectangular tablet screen sold in ${place} has a diagonal of ${c} ${v.unit} and a height of ${v.legs[0]} ${v.unit}. ${p.name} wants to know its width. Find the width.` },
];
function pythagorasTask(build: Build, find: Pythagoras['find'], unit: Pythagoras['unit']): Pythagoras {
  const [a, b] = build.rng.pick(build.level === 0 ? TRIPLES.slice(0, 3) : TRIPLES);
  const k = build.level === 2 ? build.rng.int(1, 3) : 1;
  return { skill: 'pythagoras', legs: [a * k, b * k], find, unit };
}

/* ---------- solids and units ---------- */

const SOLIDS: readonly { solid: Solid['solid']; story: (p: Character, place: string, v: Solid, wanted: string) => string }[] = [
  { solid: 'cuboid', story: (p, place, v, wanted) => `A water tank at a health centre in ${place} is a closed cuboid ${v.length} ${v.unit} long, ${v.width} ${v.unit} wide and ${v.height} ${v.unit} high. ${p.name} needs its ${wanted}.` },
  { solid: 'cube', story: (p, place, v, wanted) => `${p.name} makes wooden cubes with edges of ${v.length} ${v.unit} for a nursery class in ${place}. Find the ${wanted} of one cube.` },
  { solid: 'cuboid', story: (p, place, v, wanted) => `A box of exercise books delivered to a school in ${place} measures ${v.length} ${v.unit} by ${v.width} ${v.unit} by ${v.height} ${v.unit}. ${p.name}, the store keeper, wants its ${wanted}.` },
  { solid: 'cuboid', story: (p, place, v, wanted) => `${p.name} is building a brick store in ${place}. The store is a closed cuboid ${v.length} ${v.unit} long, ${v.width} ${v.unit} wide and ${v.height} ${v.unit} high. Find its ${wanted}.` },
  { solid: 'cube', story: (p, place, v, wanted) => `A cube-shaped tin for tea leaves made in ${place} has edges of ${v.length} ${v.unit}. ${p.name} needs the ${wanted} of the tin.` },
  { solid: 'cuboid', story: (p, place, v, wanted) => `A classroom in ${place} is ${v.length} ${v.unit} long, ${v.width} ${v.unit} wide and ${v.height} ${v.unit} high. ${p.name} treats it as a closed cuboid and finds its ${wanted}.` },
];
function solidTask(build: Build, solid: Solid['solid'], measure: Solid['measure']): Solid {
  const size = (low: number, high: number) => build.rng.int(low, high + build.level * 4);
  const length = size(3, 12);
  return solid === 'cube' ? { skill: 'solid', solid, measure, length, width: length, height: length, unit: build.rng.pick(['cm', 'm']) }
    : { skill: 'solid', solid, measure, length, width: size(2, 9), height: size(2, 8), unit: build.rng.pick(['cm', 'm']) };
}
const CONVERSIONS: readonly { from: Conversion['from']; to: Conversion['to']; make: (build: Build) => string; story: (p: Character, place: string, v: Conversion) => string }[] = [
  { from: 'kg', to: 'g', make: (b) => `${b.rng.int(1, 9)}.${b.rng.int(1, 9)}${b.rng.int(0, 9)}`, story: (p, place, v) => `${p.name} buys ${v.value} kg of sugar at a shop in ${place}. A recipe uses grams. Change ${v.value} kg to grams.` },
  { from: 'ml', to: 'litres', make: (b) => String(b.rng.int(2, 95) * 50), story: (p, place, v) => `A nurse at a health centre in ${place}, ${p.name}, records ${v.value} ml of water given to patients. The report uses litres. Change ${v.value} ml to litres.` },
  { from: 'm', to: 'cm', make: (b) => `${b.rng.int(1, 9)}.${b.rng.int(1, 9)}${b.rng.int(0, 9)}`, story: (p, place, v) => `${p.name} measures a window in ${place} as ${v.value} m wide. The glass cutter works in centimetres. Change ${v.value} m to centimetres.` },
  { from: 'cm³', to: 'litres', make: (b) => String(b.rng.int(2, 40) * 250), story: (p, place, v) => `A jerrycan sold in ${place} holds ${fmt(Number(v.value))} cm³ of water. ${p.name} wants the capacity in litres. Change ${fmt(Number(v.value))} cm³ to litres.` },
  { from: 'm²', to: 'cm²', make: (b) => `${b.rng.int(1, 6)}.${b.rng.int(1, 9)}`, story: (p, place, v) => `A tile layer in ${place}, ${p.name}, covers ${v.value} m² of floor. The tile packets give areas in cm². Change ${v.value} m² to cm².` },
  { from: 'm²', to: 'hectares', make: (b) => String(b.rng.int(3, 95) * 500), story: (p, place, v) => `A farm near ${place} measures ${fmt(Number(v.value))} m². ${p.name}, an extension officer, records land in hectares. Change the area to hectares.` },
  { from: 'g', to: 'kg', make: (b) => String(b.rng.int(15, 990) * 5), story: (p, place, v) => `${p.name} weighs a bag of groundnuts at a market in ${place}. It is ${fmt(Number(v.value))} g. Change the mass to kilograms.` },
  { from: 'km', to: 'm', make: (b) => `${b.rng.int(1, 30)}.${b.rng.int(1, 9)}`, story: (p, place, v) => `A runner in ${place} trains on a route of ${v.value} km. ${p.name}, the coach, wants the distance in metres. Change ${v.value} km to metres.` },
];

/* ---------- builder ---------- */

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'similar-figures': {
      if (build.objectiveId.endsWith('SIM-B')) {
        const frame = pickFrame(build, 'similar-length', SIMILAR_LENGTHS);
        const value = checked((): Similar => { const [small, large, known] = frame.make(build); return { skill: 'similar-figures', measure: 'length', small, large, known, unit: frame.unit }; });
        return { body: task(value), story: frame.story(person, place, value) };
      }
      const frame = pickFrame(build, 'similar-scale', SIMILAR_SCALES);
      const value = checked((): Similar => {
        const small = build.rng.int(...frame.size); const large = small * build.rng.int(...frame.factor);
        return { skill: 'similar-figures', measure: frame.measure, small, large, known: frame.quantity ? build.rng.int(1, 5) : build.rng.int(4, 60), unit: frame.unit, ...(frame.quantity ? { quantity: frame.quantity } : {}) };
      });
      const unit = value.quantity ?? (value.measure === 'area' ? `${value.unit}²` : `${value.unit}³`);
      return { body: task(value), story: frame.story(person, place, value, unit) };
    }
    case 'circle': {
      const measure = index % 2 === 0 ? 'circumference' : 'area';
      const frames = CIRCLES.filter((frame) => frame.measure === measure);
      const frame = pickFrame(build, `circle-${measure}`, frames);
      const value = circleTask(build, measure, frame.unit);
      return { body: task(value), story: `${frame.story(person, place, value)} The radius is half the diameter.` };
    }
    case 'rotation': {
      const value = rotationTask(build, index);
      return { body: task(value), story: pickFrame(build, 'rotation', ROTATIONS)(person, place, pointText(value.point), TURN_WORDS[value.turn]) };
    }
    case 'pythagoras': {
      const frame = pickFrame(build, 'pythagoras', RIGHT_TRIANGLES);
      const value = pythagorasTask(build, frame.find, frame.unit);
      const story = frame.story(person, place, value, Math.hypot(...value.legs));
      return { body: task(value), story: `${story} By Pythagoras’ theorem, the square on the hypotenuse equals the sum of the squares on the other two sides.` };
    }
    case 'solid': {
      const measure = build.objectiveId.endsWith('NETS-F') ? 'volume' : 'surface-area';
      const frame = pickFrame(build, 'solid', SOLIDS);
      const value = solidTask(build, frame.solid, measure);
      const wanted = measure === 'volume' ? 'volume' : 'total surface area (the area of all its faces)';
      return { body: task(value), story: frame.story(person, place, value, wanted) };
    }
    case 'unit-conversion': {
      const frame = pickFrame(build, 'conversion', CONVERSIONS);
      const value = checked((): Conversion => ({ skill: 'unit-conversion', value: frame.make(build), from: frame.from, to: frame.to }));
      return { body: task(value), story: frame.story(person, place, value) };
    }
    default: throw new Error(`No Senior 2 measures builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

/** A limit (budget, supply, target) 8–15% above or below `value`, rounded to `step`, so the decision is never close. */
function nearLimit(build: Build, value: number, step: number): number {
  const percent = build.rng.int(8, 15) * build.rng.pick([-1, 1]);
  return Math.round(value * (1 + percent / 100) / step) * step;
}
/** A whole count clearly above or below `count`: off by at least 3, and by roughly 10% for large counts. */
function nearCount(build: Build, count: number): number {
  const low = Math.max(3, Math.round(count * 0.08));
  return count + build.rng.pick([-1, 1]) * build.rng.int(low, low + 3);
}
const imageOf = ([x, y]: readonly [number, number], turn: Rotation['turn']): [number, number] =>
  turn === '180' ? [-x, -y] : turn === '90-clockwise' ? [y, -x] : [-y, x];
const OTHER_WAY = { '90-clockwise': '90-anticlockwise', '90-anticlockwise': '90-clockwise', '180': '180' } as const;

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'similar-figures': {
      if (build.objectiveId.endsWith('SIM-B')) {
        const shadow = build.rng.pick([40, 50, 60]); const height = build.rng.int(15, 17) * 10;
        const tree = shadow * build.rng.int(3, 6); const pole = shadow * build.rng.int(2, 4) + shadow / 2;
        const treeTask: Similar = { skill: 'similar-figures', measure: 'length', small: shadow, large: tree, known: height, unit: 'cm' };
        const poleTask = checked((): Similar => ({ skill: 'similar-figures', measure: 'length', small: shadow, large: pole === tree ? pole + shadow : pole, known: height, unit: 'cm' }));
        const poleHeight = Number(answerOf(poleTask));
        const reach = Math.round(poleHeight / 10) * 10 + build.rng.pick([-1, 1]) * build.rng.int(4, 8) * 10;
        return { title: `Measuring without climbing in ${place}`, facts: [shadow, height, tree, poleTask.large, reach],
          situation: `${person.name} and a friend want to find the heights of a tree and a flagpole at their school in ${place}. They cannot climb either one. At 10 o'clock, ${person.name} is ${height} cm tall and casts a shadow ${shadow} cm long. At the same time, the tree's shadow is ${tree} cm and the flagpole's shadow is ${poleTask.large} cm. The rope at the top of the flagpole has broken. The school's longest ladder can reach ${reach} cm up an upright pole. The head teacher must decide whether this ladder can reach the top of the flagpole.`,
          parts: [
            { body: open('The sun\'s rays meet the level ground at the same angle for all three objects, and each object is upright, so the triangles (object, shadow, ray) have equal angles and are similar.\nAward scores for equal angles and the word similar.'), prompt: 'Explain why the triangles formed by each object and its shadow are similar.' },
            { body: task(treeTask), prompt: 'Find the height of the tree in centimetres.' },
            { body: task(poleTask), prompt: 'Find the height of the flagpole in centimetres.' },
            { body: open(`Height of the flagpole = ${height} × ${poleTask.large} ÷ ${shadow} = ${poleHeight} cm.\nThe ladder reaches ${reach} cm.\n${reach >= poleHeight ? `${reach} ≥ ${poleHeight}, so the ladder reaches the top of the flagpole; the school can use it to fix the rope.` : `${reach} < ${poleHeight}, so the ladder is ${poleHeight - reach} cm too short; the school should hire a longer ladder.`}\nAward scores for the height of the flagpole, the comparison with ${reach} cm and clear advice.`),
              prompt: 'Should the school use this ladder to fix the rope, or hire a longer one? Give a reason based on your calculations.' },
          ] };
      }
      const small = build.rng.pick([9, 12, 18]); const factor = build.rng.int(2, 4); const large = small * factor;
      const serves = build.rng.int(2, 4); const served = serves * factor ** 3;
      const volume: Similar = { skill: 'similar-figures', measure: 'volume', small, large, known: serves, unit: 'cm', quantity: 'people' };
      const lid = build.rng.int(6, 12) * 10;
      const area: Similar = { skill: 'similar-figures', measure: 'area', small, large, known: lid, unit: 'cm' };
      const learners = nearCount(build, served);
      return { title: `Saucepans for the school kitchen in ${place}`, facts: [small, large, lid, serves, learners],
        situation: `${person.name} is the cook at a school in ${place}. At home, ${person.he} cooks porridge in a cylindrical saucepan with a diameter of ${small} cm. It holds enough porridge for ${serves} people. The school kitchen has a similar saucepan with a diameter of ${large} cm. The lid of the home saucepan has an area of ${lid} cm². At break time, ${learners} learners each need one serving of porridge. ${person.name} must decide whether one full school saucepan is enough or whether to cook a second time.`,
        parts: [
          { body: open(`Linear scale factor k = ${large} ÷ ${small} = ${factor}. Area factor = k^2 = ${factor * factor}; volume factor = k^3 = ${factor ** 3}.\nAward scores for each factor.`), prompt: 'Find the linear, area and volume scale factors from the small saucepan to the large one.' },
          { body: task(volume), prompt: 'How many people can the school saucepan serve?' },
          { body: task(area), prompt: 'Find the area of the lid of the school saucepan.' },
          { body: open(`People served by one school saucepan = ${serves} × ${factor ** 3} = ${served}.\nLearners = ${learners}.\n${served >= learners ? `${served} ≥ ${learners}, so one saucepan is enough and ${person.name} need not cook again; ${served - learners} servings will be spare.` : `${served} < ${learners}, so one saucepan is not enough; ${person.name} should cook a second time for the other ${learners - served} learners.`}\nAward scores for the number served, the comparison with ${learners} and clear advice.`),
            prompt: `Should ${person.name} cook a second saucepan of porridge at break time? Give a reason based on your calculations.` },
        ] };
    }
    case 'circle': {
      const value = circleTask(build, 'circumference', 'm');
      const areaTask: Circle = { ...value, measure: 'area' };
      const price = build.rng.int(2, 6) * 1000;
      const length = Number(answerOf(value));
      const cost = Math.round(length * price); const budget = nearLimit(build, cost, 1000);
      return { title: `A round garden at the sub-county offices in ${place}`, facts: [value.length, price, budget],
        situation: `The sub-county offices in ${place} have a round garden with a ${value.given} of ${value.length} ${value.unit}. ${person.name} is asked to put a fence around it and plant grass inside it. Fencing costs ${fmt(price)} shillings per ${value.unit}. Take π = ${value.pi}. The sub-county has set aside ${fmt(budget)} shillings for the fence. ${person.name} must decide whether this money is enough.`,
        parts: [
          { body: task(value), prompt: `Find the length of fencing needed to go once around the garden.` },
          { body: task(areaTask), prompt: 'Find the area of grass needed to cover the garden.' },
          { body: open(`Fencing cost = ${length} × ${fmt(price)} = ${fmt(cost)} shillings (accept a sensibly rounded value).\nMoney set aside = ${fmt(budget)} shillings.\n${cost <= budget ? `${fmt(cost)} ≤ ${fmt(budget)}, so the money is enough; about ${fmt(budget - cost)} shillings will remain.` : `${fmt(cost)} > ${fmt(budget)}, so the money is not enough; ${person.name} should ask for about ${fmt(cost - budget)} shillings more.`}\nAward scores for using the answer to part (a), the cost, the comparison and clear advice.`),
            prompt: `Advise ${person.name} whether ${fmt(budget)} shillings is enough for the fencing. Support your advice with calculations.` },
        ] };
    }
    case 'rotation': {
      const [dx, dy] = [build.rng.int(-1, 1), build.rng.int(0, 2)];
      const corners: [number, number][] = [[-2 + dx, 1 + dy], [dx, 2 + dy], [1 + dx, 2 + dy]];
      const turn = build.rng.pick(['90-clockwise', '90-anticlockwise', '180'] as const);
      const names = ['P', 'Q', 'R'];
      const images = corners.map((point) => imageOf(point, turn));
      const outside = images.map((point, i) => ({ name: `${names[i]}′`, x: point[0] })).filter((image) => image.x <= 0);
      return { title: `A rotating design in ${place}`, facts: corners.flat().map(Math.abs).filter((value) => value > 0),
        situation: `${person.name} is designing a logo for a youth group in ${place} on a square grid. A triangle PQR has vertices ${corners.map((point, i) => `${names[i]} ${pointText(point)}`).join(', ')}. The logo is made by rotating triangle PQR ${TURN_WORDS[turn]} about the origin. It will be printed on a banner drawn on the same grid, with the y-axis down the middle. The group's name fills the left half, so every vertex of the logo must have an x-coordinate greater than 0. ${person.name} must decide whether this rotation keeps the logo in the right half.`,
        parts: [
          ...corners.map((point, i) => ({ body: task({ skill: 'rotation', point, turn }), prompt: `Find the coordinates of ${names[i]}′, the image of ${names[i]}.` })),
          { body: open(`Images: ${images.map((point, i) => `${names[i]}′ ${pointText(point)}`).join(', ')}.\n${outside.length === 0 ? `Every x-coordinate is greater than 0, so the logo lies in the right half; ${person.name} can use this rotation.` : `${outside.map((image) => `${image.name} has x = ${image.x < 0 ? `−${-image.x}` : 0}`).join(' and ')}, which is not greater than 0, so part of the logo is not in the right half; ${person.name} should not use this rotation (a turn through 90° clockwise would keep it in the right half).`}\nAward scores for the image coordinates, checking each x-coordinate and a clear decision.`),
            prompt: `Should ${person.name} use this rotation for the banner? Justify your answer.` },
        ],
      };
    }
    case 'pythagoras': {
      const [a, b] = build.rng.pick(TRIPLES); const c = Math.hypot(a, b);
      const ladder = build.rng.pick(TRIPLES.filter((triple) => triple[0] !== a)); const lc = Math.hypot(...ladder);
      const pole = c + build.rng.pick([-1, 1]) * Math.max(1, Math.round(c / 10));
      return { title: `A new storeroom in ${place}`, facts: [a, b, lc, ladder[0], pole],
        situation: `A school in ${place} is building a rectangular storeroom with a floor ${b} m long and ${a} m wide. ${person.name}, the builder, has a ladder ${lc} m long and will stand its foot ${ladder[0]} m from an upright wall on level ground. The school has also bought timber poles, each ${pole} m long. ${person.name} wants to store them lying flat on the storeroom floor and is not sure whether they will fit.`,
        parts: [
          { body: task({ skill: 'pythagoras', legs: [a, b], find: 'hypotenuse', unit: 'm' }), prompt: 'Find the length of a diagonal of the floor.' },
          { body: task({ skill: 'pythagoras', legs: [ladder[0], ladder[1]], find: 'leg', unit: 'm' }), prompt: 'How high up the wall does the ladder reach?' },
          { body: open(`The longest straight length on the floor is the diagonal: ${c} m.\nEach pole = ${pole} m.\n${pole <= c ? `${pole} ≤ ${c}, so a pole fits along the diagonal and can lie flat on the floor.` : `${pole} > ${c}, so a pole is longer than the diagonal and cannot lie flat; ${person.name} should store the poles another way, for example outside under a shelter.`}\nAward scores for linking the diagonal to the longest length, the comparison and clear advice.`),
            prompt: `Advise ${person.name} whether the ${pole} m poles can lie flat on the floor. Support your advice with calculations.` },
        ] };
    }
    case 'solid': {
      if (build.objectiveId.endsWith('NETS-F')) {
        const tank: Solid = { skill: 'solid', solid: 'cuboid', measure: 'volume', length: build.rng.int(2, 4), width: build.rng.int(1, 3), height: build.rng.int(1, 3), unit: 'm' };
        const edge = build.rng.int(1, 3);
        const cube: Solid = { skill: 'solid', solid: 'cube', measure: 'volume', length: edge, width: edge, height: edge, unit: 'm' };
        const stored = (Number(answerOf(tank)) + Number(answerOf(cube))) * 1000;
        const used = nearLimit(build, stored, 100);
        return { title: `Water storage at a school in ${place}`, facts: [tank.length, tank.width, tank.height, edge, used],
          situation: `A school in ${place} collects rainwater in two tanks. One tank is a cuboid ${tank.length} m long, ${tank.width} m wide and ${tank.height} m high. The other tank is a cube with edges of ${edge} m. In the dry season the school uses ${fmt(used)} litres of water each week. Both tanks are full at the start of a week with no rain. ${person.name}, the bursar, must decide whether to order water from a water truck for that week.`,
          parts: [
            { body: task(tank), prompt: 'Find the volume of the cuboid tank.' },
            { body: task(cube), prompt: 'Find the volume of the cube tank.' },
            { body: open(`Water stored = ${answerOf(tank)} + ${answerOf(cube)} = ${stored / 1000} m³ = ${fmt(stored)} litres (1 m³ = 1000 litres).\nWater used in the week = ${fmt(used)} litres.\n${stored >= used ? `${fmt(stored)} ≥ ${fmt(used)}, so the tanks hold enough water; ${person.name} need not order from the truck, and ${fmt(stored - used)} litres will be left.` : `${fmt(stored)} < ${fmt(used)}, so the tanks do not hold enough; ${person.name} should order at least ${fmt(used - stored)} litres from the truck.`}\nAward scores for the total volume, changing m³ to litres, the comparison and clear advice.`),
              prompt: `Should ${person.name} order water from the truck for that week? Give a reason based on your calculations.` },
          ] };
      }
      const [l, w, h] = [build.rng.int(20, 40), build.rng.int(10, 25), build.rng.int(10, 20)]; const edge = build.rng.int(10, 25);
      const box: Solid = { skill: 'solid', solid: 'cuboid', measure: 'surface-area', length: l, width: w === l ? w + 1 : w, height: h, unit: 'cm' };
      const cube: Solid = { skill: 'solid', solid: 'cube', measure: 'surface-area', length: edge, width: edge, height: edge, unit: 'cm' };
      const order = build.rng.int(3, 6);
      const each = Number(answerOf(box)) + Number(answerOf(cube)); const needed = order * each;
      const cover = nearLimit(build, needed, 100);
      return { title: `Varnishing boxes in ${place}`, facts: [l, box.width, h, edge, order, cover],
        situation: `${person.name} makes closed wooden boxes in ${place}. A cuboid box is ${l} cm long, ${box.width} cm wide and ${h} cm high. A cube box has edges of ${edge} cm. A shop has ordered ${order} cuboid boxes and ${order} cube boxes, varnished on every face. ${person.name} has varnish that will cover ${fmt(cover)} cm². ${capitalise(person.he)} wants to know whether this is enough for the whole order.`,
        parts: [
          { body: open(`A net of six rectangles: two ${l} cm × ${box.width} cm, two ${l} cm × ${h} cm and two ${box.width} cm × ${h} cm, joined so that they fold into a closed box.\nAward scores for six faces, correct labels and a net that folds into the box.`), prompt: 'Sketch a net of the cuboid box and label the length of each edge.' },
          { body: task(box), prompt: 'Find the total surface area of one cuboid box.' },
          { body: task(cube), prompt: 'Find the total surface area of one cube box.' },
          { body: open(`Area for one pair = ${answerOf(box)} + ${answerOf(cube)} = ${fmt(each)} cm². Whole order = ${order} × ${fmt(each)} = ${fmt(needed)} cm².\nVarnish covers ${fmt(cover)} cm².\n${cover >= needed ? `${fmt(cover)} ≥ ${fmt(needed)}, so the varnish is enough; ${fmt(cover - needed)} cm² of cover is spare.` : `${fmt(cover)} < ${fmt(needed)}, so the varnish is not enough; ${person.name} should buy varnish for at least ${fmt(needed - cover)} cm² more.`}\nAward scores for the area of the whole order, the comparison and clear advice.`),
            prompt: `Advise ${person.name} whether the varnish is enough for the whole order. Support your advice with calculations.` },
        ] };
    }
    case 'unit-conversion': {
      const litres: Conversion = { skill: 'unit-conversion', value: String(build.rng.int(8, 40) * 500), from: 'cm³', to: 'litres' };
      const grams: Conversion = { skill: 'unit-conversion', value: `${build.rng.int(1, 4)}.${build.rng.int(1, 9)}`, from: 'kg', to: 'g' };
      const packets = build.rng.pick([100, 250, 500]);
      const ml = Number(litres.value); const cup = build.rng.pick([200, 250]);
      const cups = Math.floor(ml / cup); const players = nearCount(build, cups);
      return { title: `Preparing a school meal in ${place}`, facts: [ml, Number(grams.value), packets, players, cup],
        situation: `${person.name}, the cook at a boarding school in ${place}, uses a cooking pot that holds ${fmt(ml)} cm³ and has ${grams.value} kg of salt in the store. The salt will be packed into packets of ${packets} g. After a football match, ${players} players will each get a cup of ${cup} ml of tea from one full pot. ${person.name} is not sure whether one pot of tea is enough.`,
        parts: [
          { body: task(litres), prompt: 'Change the capacity of the pot to litres.' },
          { body: task(grams), prompt: 'Change the mass of salt to grams.' },
          { body: open(`${answerOf(grams)} g ÷ ${packets} g = ${Number(answerOf(grams)) / packets} packets, so ${Math.floor(Number(answerOf(grams)) / packets)} full packets.\nAward scores for using grams and giving a whole number of full packets.`), prompt: `How many full packets of ${packets} g can be made? Show your working.` },
          { body: open(`One pot = ${answerOf(litres)} litres = ${fmt(ml)} ml. Cups = ${fmt(ml)} ÷ ${cup} = ${ml / cup}, so ${cups} full cups.\nPlayers = ${players}.\n${cups >= players ? `${cups} ≥ ${players}, so one pot is enough; ${person.name} need not make a second pot.` : `${cups} < ${players}, so one pot is not enough; ${person.name} should make a second pot for the other ${players - cups} players.`}\nAward scores for changing to the same unit, the number of cups, the comparison and clear advice.`),
            prompt: `Should ${person.name} make a second pot of tea for the players? Give a reason based on your calculations.` },
        ] };
    }
    default: throw new Error(`No Senior 2 measures builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

/** A second scenario for each outcome, in a different setting from `extended`. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'similar-figures': {
      if (build.objectiveId.endsWith('SIM-B')) {
        const width = build.rng.pick([10, 12, 15, 20]); const k = build.rng.int(3, 5); const large = width * k;
        const height = build.rng.int(8, 14); const face = build.rng.int(2, 5);
        const heightTask: Similar = { skill: 'similar-figures', measure: 'length', small: width, large, known: height, unit: 'cm' };
        const faceTask: Similar = checked(() => ({ skill: 'similar-figures', measure: 'length', small: width, large, known: face === height ? face + 1 : face, unit: 'cm' }));
        const tall = height * k; const space = nearCount(build, tall);
        return { title: `A photograph for the notice board in ${place}`, facts: [width, large, height, faceTask.known, space],
          situation: `${person.name} has a photograph of the school football team in ${place}. The photograph is ${width} cm wide and ${height} cm tall. In it, the captain’s face is ${faceTask.known} cm tall. A printing shop can make a similar enlargement for the notice board, ${large} cm wide. The space on the notice board is wide enough, but it is only ${space} cm tall. ${person.name} must decide whether to order this enlargement.`,
          parts: [
            { body: task(heightTask), prompt: 'Find the height of the enlargement.' },
            { body: task(faceTask), prompt: 'How tall is the captain’s face on the enlargement?' },
            { body: open(`Scale factor = ${large} ÷ ${width} = ${k}. Every length on the enlargement is ${k} times the matching length on the photograph, and the angles stay the same, so the shapes are similar.\nAward scores for the scale factor and the reason.`), prompt: 'Find the scale factor and explain what it means for every length in the picture.' },
            { body: open(`Height of the enlargement = ${height} × ${k} = ${tall} cm.\nSpace on the notice board = ${space} cm.\n${tall <= space ? `${tall} ≤ ${space}, so the enlargement fits; ${person.name} can order it.` : `${tall} > ${space}, so the enlargement is ${tall - space} cm too tall; ${person.name} should not order it and should ask for a smaller enlargement.`}\nAward scores for the height, the comparison with ${space} cm and clear advice.`),
              prompt: `Should ${person.name} order this enlargement for the notice board? Give a reason based on your calculations.` },
          ] };
      }
      const small = build.rng.pick([8, 10, 12]); const factor = build.rng.int(2, 3); const large = small * factor;
      const litres = factor === 3 ? 1 : build.rng.int(1, 2); const label = build.rng.int(4, 12) * 10;
      const volume: Similar = { skill: 'similar-figures', measure: 'volume', small, large, known: litres, unit: 'cm', quantity: 'litres' };
      const area: Similar = { skill: 'similar-figures', measure: 'area', small, large, known: label, unit: 'cm' };
      const smallRate = build.rng.int(8, 12) * 1000; const largeRate = smallRate + build.rng.pick([-1, 1]) * build.rng.int(1, 3) * 1000;
      const largeLitres = litres * factor ** 3;
      const [smallPrice, largePrice] = [litres * smallRate, largeLitres * largeRate];
      return { title: `Tins of paint at a hardware shop in ${place}`, facts: [small, large, litres, label, smallPrice, largePrice],
        situation: `A hardware shop in ${place} sells paint in two similar tins. The small tin is ${small} cm tall and holds ${litres} ${litres === 1 ? 'litre' : 'litres'}. The large tin is ${large} cm tall. The label on the small tin has an area of ${label} cm². The small tin costs ${fmt(smallPrice)} shillings and the large tin costs ${fmt(largePrice)} shillings. ${person.name} needs a lot of paint for several classrooms and wants to pay as little as possible for each litre. ${capitalise(person.he)} must decide which tin to buy.`,
        parts: [
          { body: task(volume), prompt: 'How many litres does the large tin hold?' },
          { body: task(area), prompt: 'Find the area of the label on the large tin.' },
          { body: open(`Small tin: ${fmt(smallPrice)} ÷ ${litres} = ${fmt(smallRate)} shillings per litre. Large tin: ${fmt(largePrice)} ÷ ${largeLitres} = ${fmt(largeRate)} shillings per litre.\n${smallRate < largeRate ? `${fmt(smallRate)} < ${fmt(largeRate)}, so ${person.name} should buy small tins.` : `${fmt(largeRate)} < ${fmt(smallRate)}, so ${person.name} should buy large tins.`}\nAward scores for the price per litre of each tin and a clear choice.`),
            prompt: `Which tin should ${person.name} buy? Justify your answer with calculations.` },
        ] };
    }
    case 'circle': {
      const diameter = build.rng.pick([70, 84, 98, 112, 126, 140]);
      const lace: Circle = { skill: 'circle', measure: 'circumference', given: 'diameter', length: diameter, pi: '22/7', unit: 'cm' };
      const cloth: Circle = { ...lace, measure: 'area' };
      const tables = build.rng.int(10, 30); const price = build.rng.int(2, 6) * 500;
      const metres = Number(answerOf(lace)) * tables / 100;
      const cost = Math.round(metres * price); const budget = nearLimit(build, cost, 1000);
      return { title: `Round tables for a wedding reception in ${place}`, facts: [diameter, tables, price, budget],
        situation: `${person.name} is decorating ${tables} round tables for a wedding reception in ${place}. Each table top is a circle with a diameter of ${diameter} cm. Every table gets a cloth that covers the top exactly and a lace border round its edge. Lace costs ${fmt(price)} shillings per metre. Take π = 22/7. The couple has given ${person.name} ${fmt(budget)} shillings for lace. ${capitalise(person.he)} must decide whether this money is enough.`,
        parts: [
          { body: task(lace), prompt: 'Find the length of lace needed for one table.' },
          { body: task(cloth), prompt: 'Find the area of cloth needed for one table top.' },
          { body: open(`Lace for all tables = ${answerOf(lace)} × ${tables} = ${Number(answerOf(lace)) * tables} cm = ${metres} m. Cost = ${metres} × ${fmt(price)} = ${fmt(cost)} shillings.\nMoney given = ${fmt(budget)} shillings.\n${cost <= budget ? `${fmt(cost)} ≤ ${fmt(budget)}, so the money is enough; ${fmt(budget - cost)} shillings will remain.` : `${fmt(cost)} > ${fmt(budget)}, so the money is not enough; ${person.name} should ask the couple for ${fmt(cost - budget)} shillings more.`}\nAward scores for changing cm to m, multiplying by ${tables}, the cost, the comparison and clear advice.`),
            prompt: `Advise ${person.name} whether ${fmt(budget)} shillings is enough for the lace for all the tables. Support your advice with calculations.` },
        ] };
    }
    case 'rotation': {
      const turn = build.rng.pick(['90-clockwise', '90-anticlockwise'] as const);
      let a: [number, number] = [build.rng.int(1, 5), build.rng.int(1, 5)];
      let b: [number, number] = [-build.rng.int(1, 5), build.rng.int(1, 5)];
      if (build.rng.chance(0.5)) [a, b] = [[a[0], -a[1]], [b[0], -b[1]]];
      const correct = build.rng.chance(0.5);
      const claim = imageOf(b, correct ? turn : OTHER_WAY[turn]);
      return { title: `A windmill on a school farm in ${place}`, facts: [...a, ...b].map(Math.abs),
        situation: `A windmill pumps water on a school farm in ${place}. ${person.name} draws it on a grid with the centre of the blades at the origin. The tip of blade A is at A ${pointText(a)} and the tip of blade B is at B ${pointText(b)}. The wind turns the blades ${TURN_WORDS[turn]}. A learner on the farm says that tip B will stop at ${pointText(claim)}. ${person.name} is not sure whether the learner is right.`,
        parts: [
          { body: task({ skill: 'rotation', point: a, turn }), prompt: 'Find the coordinates of A′, the new position of tip A.' },
          { body: task({ skill: 'rotation', point: a, turn: '180' }), prompt: 'Another day the blades stop after a half turn (180°) from the start. Where is tip A then?' },
          { body: open(`B ${pointText(b)} rotated ${TURN_WORDS[turn]} about the origin goes to B′ ${pointText(imageOf(b, turn))}.\n${correct ? `This is the point ${pointText(claim)}, so the learner is correct.` : `${pointText(claim)} is not B′, so the learner is wrong; ${pointText(claim)} is where B would go after a turn in the opposite direction.`}\nAward scores for B′ and a clear decision about the learner's claim.`),
            prompt: `The learner says tip B stops at ${pointText(claim)}. Is that correct? Justify your answer.` },
        ] };
    }
    case 'pythagoras': {
      const [x, y] = build.rng.pick(TRIPLES); const k = Math.max(2, Math.ceil(build.rng.int(60, 120) / Math.hypot(x, y)));
      const [a, b] = [x * k, y * k]; const c = Math.round(Math.hypot(a, b));
      const gravel = nearCount(build, c);
      return { title: `A short cut across a school field in ${place}`, facts: [a, b, gravel],
        situation: `A school field in ${place} is a rectangle ${b} m long and ${a} m wide. Learners walk along two sides of the field to reach the dining hall at the opposite corner. ${person.name} plans a straight path across the field instead. The school has enough gravel for a path ${gravel} m long. ${person.name} must decide whether this gravel will cover the whole path.`,
        parts: [
          { body: task({ skill: 'pythagoras', legs: [a, b], find: 'hypotenuse', unit: 'm' }), prompt: 'Find the length of the straight path across the field.' },
          { body: open(`Along two sides: ${a} + ${b} = ${a + b} m. Across: ${c} m. Saving = ${a + b} − ${c} = ${a + b - c} m.\nAward scores for both distances and the difference.`), prompt: 'How many metres shorter is the straight path than walking along two sides?' },
          { body: open(`Path = ${c} m. Gravel is enough for ${gravel} m.\n${gravel >= c ? `${gravel} ≥ ${c}, so the gravel covers the whole path; ${gravel - c} m of gravel is spare.` : `${gravel} < ${c}, so the gravel is not enough; ${person.name} should get gravel for ${c - gravel} m more.`}\nAward scores for the length of the path, the comparison with ${gravel} m and clear advice.`),
            prompt: `Advise ${person.name} whether the gravel is enough for the whole path. Support your advice with calculations.` },
        ] };
    }
    case 'solid': {
      if (build.objectiveId.endsWith('NETS-F')) {
        const edge = build.rng.pick([5, 6, 8, 10]);
        const [l, w, h] = [edge * build.rng.int(3, 6), edge * build.rng.int(2, 4), edge * build.rng.int(2, 4)];
        const carton: Solid = { skill: 'solid', solid: 'cuboid', measure: 'volume', length: l, width: w, height: h, unit: 'cm' };
        const box: Solid = { skill: 'solid', solid: 'cube', measure: 'volume', length: edge, width: edge, height: edge, unit: 'cm' };
        const boxes = (l * w * h) / edge ** 3; const order = nearCount(build, boxes);
        return { title: `Packing chalk at a stationery shop in ${place}`, facts: [l, w, h, edge, order],
          situation: `${person.name} runs a stationery shop in ${place}. Boxes of chalk are cubes with edges of ${edge} cm. They are packed into a carton shaped like a cuboid, ${l} cm long, ${w} cm wide and ${h} cm high, with no space left over. A school has ordered ${order} boxes of chalk. ${person.name} has one full carton in the shop and must decide whether to open a second carton for this order.`,
          parts: [
            { body: task(carton), prompt: 'Find the volume of the carton.' },
            { body: task(box), prompt: 'Find the volume of one box of chalk.' },
            { body: open(`Boxes = ${l * w * h} ÷ ${edge ** 3} = ${boxes}. Check: ${l / edge} along × ${w / edge} across × ${h / edge} high = ${boxes} boxes.\nAward scores for dividing the volumes (or counting rows) and the number of boxes.`), prompt: 'How many boxes of chalk fill the carton?' },
            { body: open(`One carton holds ${boxes} boxes. The order is for ${order} boxes.\n${boxes >= order ? `${boxes} ≥ ${order}, so one carton is enough; ${person.name} need not open a second carton, and ${boxes - order} boxes will be left.` : `${boxes} < ${order}, so one carton is not enough; ${person.name} should open a second carton for the other ${order - boxes} boxes.`}\nAward scores for the comparison with ${order} and clear advice.`),
              prompt: `Should ${person.name} open a second carton for this order? Give a reason based on your calculations.` },
          ] };
      }
      const [l, w, h] = [build.rng.int(2, 5), build.rng.int(1, 3), build.rng.int(1, 3)]; const edge = build.rng.int(1, 3);
      const tank: Solid = { skill: 'solid', solid: 'cuboid', measure: 'surface-area', length: l, width: w === l ? w + 1 : w, height: h, unit: 'm' };
      const cube: Solid = { skill: 'solid', solid: 'cube', measure: 'surface-area', length: edge, width: edge, height: edge, unit: 'm' };
      const price = build.rng.int(4, 9) * 5000;
      const sheet = Number(answerOf(tank)) + Number(answerOf(cube));
      const cost = sheet * price; const budget = nearLimit(build, cost, 10000);
      return { title: `Metal water tanks in ${place}`, facts: [l, tank.width, h, edge, price, budget],
        situation: `${person.name} is a metal worker in ${place}. ${capitalise(person.he)} makes closed water tanks from metal sheet. One tank is a cuboid ${l} m long, ${tank.width} m wide and ${h} m high. Another tank is a cube with edges of ${edge} m. Metal sheet costs ${fmt(price)} shillings per square metre. ${person.name} has ${fmt(budget)} shillings for metal sheet and must decide whether this is enough for both tanks.`,
        parts: [
          { body: task(tank), prompt: 'Find the area of metal sheet needed for the cuboid tank.' },
          { body: task(cube), prompt: 'Find the area of metal sheet needed for the cube tank.' },
          { body: open(`Total sheet = ${answerOf(tank)} + ${answerOf(cube)} = ${sheet} m². Cost = ${sheet} × ${fmt(price)} = ${fmt(cost)} shillings.\nMoney available = ${fmt(budget)} shillings.\n${cost <= budget ? `${fmt(cost)} ≤ ${fmt(budget)}, so the money is enough; ${fmt(budget - cost)} shillings will remain.` : `${fmt(cost)} > ${fmt(budget)}, so the money is not enough; ${person.name} needs ${fmt(cost - budget)} shillings more or should make the smaller tank first.`}\nAward scores for the total area, the cost, the comparison and clear advice.`),
            prompt: `Advise ${person.name} whether ${fmt(budget)} shillings is enough to buy the metal sheet for both tanks. Support your advice with calculations.` },
        ] };
    }
    case 'unit-conversion': {
      const route: Conversion = { skill: 'unit-conversion', value: `${build.rng.int(2, 9)}.${build.rng.int(1, 9)}`, from: 'km', to: 'm' };
      const cup = build.rng.pick([200, 250, 300]); const runners = build.rng.int(40, 120);
      const juice: Conversion = { skill: 'unit-conversion', value: String(cup * runners), from: 'ml', to: 'litres' };
      const lap = build.rng.pick([400, 500, 600]);
      const entered = nearCount(build, runners);
      return { title: `A cross-country race in ${place}`, facts: [Number(route.value), cup * runners, cup, lap, entered],
        situation: `${person.name} is organising a cross-country race for schools in ${place}. The route is ${route.value} km long, and the warm-up track is ${lap} m round. The school has prepared ${fmt(cup * runners)} ml of juice, and each runner will get a cup of ${cup} ml at the finish. ${entered} runners have entered the race. ${person.name} must decide whether to prepare more juice.`,
        parts: [
          { body: task(route), prompt: 'Change the length of the route to metres.' },
          { body: task(juice), prompt: 'Change the amount of juice to litres.' },
          { body: open(`Route in metres: ${answerOf(route)} m ÷ ${lap} m = ${(Number(answerOf(route)) / lap).toFixed(2).replace(/\.?0+$/, '')} laps of the warm-up track.\nAward scores for using the same units before dividing.`), prompt: 'How many laps of the warm-up track are equal in length to the route?' },
          { body: open(`Cups = ${fmt(cup * runners)} ml ÷ ${cup} ml = ${runners}.\nRunners entered = ${entered}.\n${runners >= entered ? `${runners} ≥ ${entered}, so the juice is enough; ${person.name} need not prepare more, and ${runners - entered} cups will be spare.` : `${runners} < ${entered}, so the juice is not enough; ${person.name} should prepare ${entered - runners} more cups, that is ${fmt((entered - runners) * cup)} ml.`}\nAward scores for the number of cups, the comparison with ${entered} and clear advice.`),
            prompt: `Should ${person.name} prepare more juice? Give a reason based on your calculations.` },
        ] };
    }
    default: throw new Error(`No Senior 2 measures builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

export const s2MeasuresBuilder: TopicBuilder = { guided, extended, extendedAlt };
