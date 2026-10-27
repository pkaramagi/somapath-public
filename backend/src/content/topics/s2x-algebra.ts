import { calculateMathTask, relationPairsOf, type MathTask } from '@somapath/shared';
import type { Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, he, open, task } from '../s2-kit.ts';
import type { SkillNote } from '../topic-notes.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

/**
 * Senior 2 outcomes MAP-A, VEC-A, VEC-B, VEC-C, VEC-D, GRAPH-B, GRAPH-C, GRAPH-D, ALG2-A and ALG2-C.
 * Every answer comes from the shared calculation; stories only set the scene and ask the question.
 */

type Relation = Extract<MathTask, { skill: 'relation-pairs' }>;
type Vector = Extract<MathTask, { skill: 'vector' }>;
type Quantity = Extract<MathTask, { skill: 'quantity-type' }>['quantity'];
type Collinear = Extract<MathTask, { skill: 'collinear' }>;
type Scale = Extract<MathTask, { skill: 'graph-scale' }>;
type Travel = Extract<MathTask, { skill: 'travel-graph' }>;
type Stage = Travel['stages'][number];
type Quadratic = Extract<MathTask, { skill: 'quadratic' }>;
type Point = [number, number];

/* ---------- shared text helpers ---------- */

const minus = (value: number) => (value < 0 ? `−${-value}` : String(value));
const pointText = ([x, y]: readonly number[]) => `(${minus(x ?? 0)}, ${minus(y ?? 0)})`;
const vectorText = ([x, y]: readonly number[]) => `(${minus(x ?? 0)} over ${minus(y ?? 0)})`;
const setText = (values: readonly number[]) => `{${values.join(', ')}}`;
const units = (value: number, word: string) => `${Math.abs(value)} ${word}${Math.abs(value) === 1 ? '' : 's'}`;
function moveWords([x, y]: readonly number[]): string {
  const across = x === 0 ? '' : `${units(x ?? 0, 'unit')} to the ${(x ?? 0) > 0 ? 'right' : 'left'}`;
  const up = y === 0 ? '' : `${units(y ?? 0, 'unit')} ${(y ?? 0) > 0 ? 'up' : 'down'}`;
  return [across, up].filter(Boolean).join(' and ');
}
const outcomeCode = (build: Build) => build.objectiveId.split('-').slice(-2).join('-');
const nonZero = (build: Build, low: number, high: number) => { let value = 0; while (value === 0) value = build.rng.int(low, high); return value; };
const gridSize = (build: Build) => [5, 7, 9][build.level] ?? 7;
const randomPoint = (build: Build, size = gridSize(build)): Point => [build.rng.int(-size, size), build.rng.int(-size, size)];
const add = (a: readonly number[], b: readonly number[], k = 1): Point => [(a[0] ?? 0) + k * (b[0] ?? 0), (a[1] ?? 0) + k * (b[1] ?? 0)];
const sameVector = (a: readonly number[], b: readonly number[]) => a[0] === b[0] && a[1] === b[1];
function distinctInts(build: Build, count: number, low: number, high: number, include: readonly number[] = []): number[] {
  const values = new Set(include.filter((value) => value >= low && value <= high).slice(0, count));
  for (let guard = 0; values.size < count && guard < 300; guard++) values.add(build.rng.int(low, high));
  return [...values].sort((a, b) => a - b);
}

/* ---------- MAP-A: relations and arrow diagrams ---------- */

const RELATION_SETS: Record<Relation['rule'], (build: Build) => { domain: number[]; codomain: number[] }> = {
  'factor-of': (b) => {
    const domain = distinctInts(b, b.level === 0 ? 3 : 4, 2, b.level === 2 ? 9 : 6);
    const hits = [b.rng.pick(domain) * b.rng.int(2, 8), b.rng.pick(domain) * b.rng.int(3, 9)];
    return { domain, codomain: distinctInts(b, b.level === 0 ? 4 : 5, 6, b.level === 2 ? 90 : 60, hits) };
  },
  'square-of': (b) => {
    const domain = distinctInts(b, b.level === 0 ? 3 : 4, 2, b.level === 2 ? 10 : 9);
    const squares = [b.rng.pick(domain), b.rng.pick(domain)].map((x) => x * x);
    let others = distinctInts(b, 3, 5, 99).filter((y) => !Number.isInteger(Math.sqrt(y)));
    others = others.slice(0, b.level === 0 ? 2 : 3);
    return { domain, codomain: [...new Set([...squares, ...others])].sort((x, y) => x - y) };
  },
  double: (b) => {
    const domain = distinctInts(b, b.level === 0 ? 3 : 4, 2, 15);
    const doubles = [b.rng.pick(domain), b.rng.pick(domain)].map((x) => 2 * x);
    return { domain, codomain: distinctInts(b, b.level === 0 ? 4 : 5, 3, 32, doubles) };
  },
  'one-less': (b) => {
    const domain = distinctInts(b, b.level === 0 ? 3 : 4, 11, 17);
    const next = [b.rng.pick(domain), b.rng.pick(domain)].map((x) => x + 1);
    return { domain, codomain: distinctInts(b, b.level === 0 ? 4 : 5, 11, 19, next) };
  },
  'less-than': (b) => ({ domain: distinctInts(b, b.level === 0 ? 2 : 3, 1, 10), codomain: distinctInts(b, 3, 3, 15) }),
};
function relationTask(build: Build, rule: Relation['rule']): Relation {
  return checked((): Relation => ({ skill: 'relation-pairs', ...RELATION_SETS[rule](build), rule }));
}
const RELATION_FRAMES: readonly { rule: Relation['rule']; story: (p: Character, place: string, r: Relation) => string }[] = [
  { rule: 'factor-of', story: (p, place, r) => `${p.name} runs a bakery in ${place}. Buns are packed in trays that hold A = ${setText(r.domain)} buns. Today's orders are B = ${setText(r.codomain)} buns. A tray size is joined to an order when it is a factor of the order, because the order then fills trays exactly with none left over. Draw an arrow diagram for the relation "is a factor of" from A to B, and list the ordered pairs.` },
  { rule: 'factor-of', story: (p, place, r) => `${p.name}, an agricultural extension officer in ${place}, helps farmers plant tree seedlings in equal rows. The possible row lengths are A = ${setText(r.domain)} seedlings. The farmers have bought B = ${setText(r.codomain)} seedlings. A row length x is joined to a number y when x is a factor of y. Show the relation "is a factor of" on an arrow diagram and write it as a set of ordered pairs.` },
  { rule: 'square-of', story: (p, place, r) => `${p.name} is a builder in ${place}. ${he(p)} lays square floors that are A = ${setText(r.domain)} tiles along each side. Customers have ordered B = ${setText(r.codomain)} tiles. A square floor with x tiles on each side uses x × x tiles, so x is joined to y when x is the square root of y. Draw the arrow diagram from A to B and list the ordered pairs.` },
  { rule: 'double', story: (p, place, r) => `At the market in ${place}, ${p.name} sells groundnuts in small and large bags. A large bag costs double a small bag. Small bags cost A = ${setText(r.domain)} thousand shillings, and the prices on ${p.his} price board are B = ${setText(r.codomain)} thousand shillings. Join a price x in A to a price y in B when x is half of y. Draw the arrow diagram and list the ordered pairs.` },
  { rule: 'one-less', story: (p, place, r) => `${p.name} keeps the register of a youth football club in ${place}. The players' ages this year are A = ${setText(r.domain)} years. The ages written on next year's forms are B = ${setText(r.codomain)} years. An age x is joined to an age y when x is one less than y. Represent the relation "is one less than" on an arrow diagram and give the ordered pairs.` },
  { rule: 'less-than', story: (p, place, r) => `At a school canteen in ${place}, snacks cost A = ${setText(r.domain)} hundred shillings. ${p.name} and ${p.his} friends carry different amounts of money: B = ${setText(r.codomain)} hundred shillings. A price x is joined to an amount y when x is less than y, because the learner can buy the snack and still get change. Draw the arrow diagram for "is less than" and list the ordered pairs.` },
  { rule: 'double', story: (p, place, r) => `${p.name}, a cook at a boarding school in ${place}, doubles recipes for visiting day. On a normal day, the recipes use A = ${setText(r.domain)} kg of beans. The bags in the store hold B = ${setText(r.codomain)} kg. An amount x is joined to a bag of y kg when x is half of y, because that bag is exactly enough for the doubled recipe. Draw the arrow diagram for "is half of" and list the ordered pairs.` },
];

/* ---------- VEC-A, VEC-C and VEC-D: vectors on a grid ---------- */

const TRANSLATE_FRAMES: readonly { intro: (p: Character, place: string) => string; thing: string }[] = [
  { intro: (p, place) => `${p.name} is a nurse at a health centre in ${place}. The centre uses a small drone to carry medicine to villages. On the map grid, 1 unit stands for 1 km.`, thing: 'drone' },
  { intro: (p, place) => `At a youth club in ${place}, ${p.name} plays a board game on a square grid. Each square is 1 unit, and a card tells the player how to slide a counter.`, thing: 'counter' },
  { intro: (p, place) => `${p.name}, who lives in ${place}, goes fishing on a lake. ${he(p)} plots ${p.his} boat's position on a lake chart where 1 unit stands for 1 km.`, thing: 'boat' },
  { intro: (p, place) => `${p.name}, the head prefect of a school in ${place}, draws a plan of the school compound on a grid where 1 unit stands for 5 m. The notice board is being moved to a place where more learners can see it.`, thing: 'notice board' },
  { intro: (p, place) => `${p.name} drives a tractor on a farm near ${place}. The farm plan is drawn on a grid where 1 unit stands for 10 m.`, thing: 'tractor' },
  { intro: (p, place) => `${p.name}, a tailor in ${place}, designs a kitenge pattern on squared paper. A flower shape is copied to a new place by sliding it, without turning it.`, thing: 'flower' },
  { intro: (p, place) => `The market manager in ${place}, ${p.name}, keeps a plan of the stalls on a grid where 1 unit stands for 2 m. One stall is being moved closer to the gate.`, thing: 'stall' },
];
function translateTask(build: Build, index: number): Vector {
  const step = [3, 5, 6][build.level] ?? 5;
  return checked((): Vector => {
    const a = randomPoint(build);
    const move: Point = [nonZero(build, -step, step), nonZero(build, -step, step)];
    return index % 2 === 0 ? { skill: 'vector', operation: 'translate', a, b: move, scalars: [1, 1] } : { skill: 'vector', operation: 'find-translation', a, b: add(a, move), scalars: [1, 1] };
  });
}
const BETWEEN_FRAMES: readonly ((p: Character, place: string, a: string, b: string) => string)[] = [
  (p, place, a, b) => `${p.name} draws a map of ${place} town on a grid where 1 unit stands for 100 m. The bus park is at A ${a} and the hospital is at B ${b}. Write the column vector AB, which describes the journey from the bus park to the hospital.`,
  (p, place, a, b) => `During a football match in ${place}, ${p.name}, the coach, records passes on a grid drawn over the pitch. A pass starts at A ${a} and reaches a team-mate at B ${b}. Write the column vector AB for the pass.`,
  (p, place, a, b) => `At a school in ${place}, ${p.name} plans a new path from the classroom block at A ${a} to the library at B ${b}. The plan uses a grid where 1 unit stands for 5 m. Write the column vector AB.`,
  (p, place, a, b) => `${p.name}, a dairy farmer near ${place}, plans a water pipe from the tank at A ${a} to the cattle trough at B ${b} on a grid plan of the farm. Write the column vector AB.`,
  (p, place, a, b) => `A surveyor in ${place}, ${p.name}, marks the corners of a plot of land with pegs. On the survey grid, peg A is at ${a} and peg B is at ${b}. Write the column vector AB from peg A to peg B.`,
  (p, place, a, b) => `${p.name}, a ranger in a national park near ${place}, tracks an elephant on a grid map. The elephant moves from a water hole at A ${a} to a tree at B ${b}. Write the column vector AB for its movement.`,
  (p, place, a, b) => `${p.name} leads a school hiking trip near ${place}. On the grid map, the camp is at A ${a} and the viewpoint is at B ${b}. Write the column vector AB from the camp to the viewpoint.`,
];
function betweenTask(build: Build): Vector {
  return checked((): Vector => {
    const a = randomPoint(build); const b = randomPoint(build);
    return { skill: 'vector', operation: 'between-points', a, b, scalars: [1, 1] };
  });
}
function combineText([m, n]: readonly number[]): string {
  const first = m === 1 ? 'a' : `${minus(m ?? 1)}a`;
  return `${first} ${(n ?? 1) < 0 ? '−' : '+'} ${Math.abs(n ?? 1) === 1 ? '' : Math.abs(n ?? 1)}b`;
}
function combineScalars(build: Build): [number, number] {
  const m = build.level === 0 ? build.rng.int(1, 3) : build.rng.pick(build.level === 2 ? [-3, -2, 1, 2, 3, 4] : [1, 2, 3]);
  const n = build.level === 0 ? build.rng.int(1, 3) : nonZero(build, build.level === 2 ? -4 : -3, 3);
  return [m, n];
}
function combineTask(build: Build, scalars = combineScalars(build), a?: Point, b?: Point): Vector {
  const size = [4, 5, 6][build.level] ?? 5;
  return checked((): Vector => ({ skill: 'vector', operation: 'combine', a: a ?? [nonZero(build, -size, size), build.rng.int(-size, size)], b: b ?? [build.rng.int(-size, size), nonZero(build, -size, size)], scalars }));
}
const COMBINE_FRAMES: readonly ((p: Character, place: string, v: Vector, expression: string) => string)[] = [
  (p, place, v, e) => `At a science fair in ${place}, ${p.name} programs a toy robot. Move a is ${vectorText(v.a)} and move b is ${vectorText(v.b)}. A number in front of a vector repeats the move, and a minus sign reverses it. The robot's route is ${e}. Find ${e} as a single column vector.`,
  (p, place, v, e) => `${p.name} plans a dance for a cultural gala in ${place}. On a grid marked on the stage, step a = ${vectorText(v.a)} and step b = ${vectorText(v.b)}. The dance moves are ${e}. Find the single column vector that takes a dancer from the start to the end of the dance.`,
  (p, place, v, e) => `${p.name}, a boda boda rider in ${place}, uses a grid map of the town. One block along the main road is a = ${vectorText(v.a)}, and one block along the side street is b = ${vectorText(v.b)}. A delivery trip is ${e}. Write the whole trip as one column vector.`,
  (p, place, v, e) => `${p.name}, a boat captain from ${place}, plans a trip on a lake chart. One leg along the shore is a = ${vectorText(v.a)} and one leg across open water is b = ${vectorText(v.b)}, in kilometres. A minus sign means sailing the leg in the opposite direction. The trip is ${e}. Find ${e} as a single column vector.`,
  (p, place, v, e) => `${p.name}, a ranger in a national park near ${place}, describes a lion's walks with two vectors: a = ${vectorText(v.a)} and b = ${vectorText(v.b)}. Today's walk is ${e}. Express the walk as a single column vector.`,
  (p, place, v, e) => `In a mathematics lesson in ${place}, ${p.name} is given a = ${vectorText(v.a)} and b = ${vectorText(v.b)}. Multiply each vector by its number, then add the top numbers together and the bottom numbers together. Find ${e}.`,
  (p, place, v, e) => `A drone sprays a coffee farm near ${place}. ${p.name} sets two flight legs: a = ${vectorText(v.a)} and b = ${vectorText(v.b)}, in units of 10 m. The flight plan is ${e}. Find the single column vector for the whole flight.`,
];

/* ---------- VEC-B: scalars and vectors ---------- */

const QUANTITY_LIST = ['speed', 'velocity', 'mass', 'weight', 'distance', 'displacement', 'time', 'force', 'temperature', 'acceleration', 'area', 'volume'] as const satisfies readonly Quantity[];
const QUANTITY_EXAMPLES: Record<Quantity, string> = {
  speed: 'A bus moves at 60 km/h.', velocity: 'A bus moves at 60 km/h towards Gulu.', mass: 'A sack of maize has a mass of 50 kg.',
  weight: 'The sack of maize pulls down on the floor with a weight of 500 newtons.', distance: 'A learner walks 3 km to school along a winding path.',
  displacement: 'The school is 2 km north-east of the learner’s home.', time: 'A football match lasts 90 minutes.', force: 'A worker pushes a wheelbarrow forward with a force of 150 newtons.',
  temperature: 'The temperature at midday is 28 °C.', acceleration: 'A lorry going down a hill speeds up by 2 metres per second every second, in the direction it is moving.',
  area: 'A garden has an area of 120 square metres.', volume: 'A water tank holds 5 cubic metres of water.',
};
const QUANTITY_FRAMES: readonly ((p: Character, place: string, q: Quantity, example: string) => string)[] = [
  (p, place, q, ex) => `In a science lesson at a school in ${place}, ${p.name} sorts measurement cards into two piles: scalars and vectors. One card says: "${ex}" Is ${q} a scalar or a vector quantity? Give a reason.`,
  (p, place, q, ex) => `${p.name}, a journalist at a community radio station in ${place}, reads out facts during a sports programme. One fact is: "${ex}" A listener asks whether ${q} is a scalar or a vector. Answer the listener and give a reason.`,
  (p, place, q, ex) => `${p.name} drives a lorry from ${place} and keeps a notebook of facts about each trip. One entry reads: "${ex}" Decide whether ${q} is a scalar or a vector quantity, and give a reason.`,
  (p, place, q, ex) => `${p.name}, a farmer near ${place}, helps ${p.his} child revise for a test. The child's notes say: "${ex}" Is ${q} a scalar or a vector? Explain using size and direction.`,
  (p, place, q, ex) => `At a garage in ${place}, ${p.name}, a mechanic, explains measurements to an apprentice. ${he(p)} says: "${ex}" The apprentice must say whether ${q} needs a direction. Is ${q} a scalar or a vector quantity? Give a reason.`,
  (p, place, q, ex) => `${p.name}, a nurse at a health centre in ${place}, chats with a learner on holiday about the mathematics in daily life. The learner says: "${ex}" Is ${q} a scalar or a vector? Give a reason for your answer.`,
  (p, place, q, ex) => `${p.name}, a ferry captain from ${place}, writes in the log book after a trip: "${ex}" State whether ${q} is a scalar or a vector quantity. Give a reason.`,
];

/* ---------- GRAPH-B: points on a straight line ---------- */

const LINE_FRAMES: readonly { intro: (p: Character, place: string) => string; things: string }[] = [
  { intro: (p, place) => `${p.name} is an electrician in ${place}. ${he(p)} is putting up poles for a new power line, and the wires must run straight. On the site plan, 1 unit stands for 10 m.`, things: 'poles' },
  { intro: (p, place) => `For a tree planting day at a school in ${place}, ${p.name} wants a straight row of mango trees along the fence. The holes are marked on a grid plan of the compound.`, things: 'holes' },
  { intro: (p, place) => `${p.name}, a farmer near ${place}, is building a straight fence between two gardens. The fence posts are marked on a grid plan of the farm.`, things: 'fence posts' },
  { intro: (p, place) => `A road engineer in ${place}, ${p.name}, places pegs to mark the edge of a new straight road. The pegs are recorded on a survey grid.`, things: 'pegs' },
  { intro: (p, place) => `${p.name}, the games teacher at a school in ${place}, sets out cones for the straight part of a running track. The cones are marked on a grid drawing of the field.`, things: 'cones' },
  { intro: (p, place) => `A water engineer in ${place}, ${p.name}, plans a straight pipe that passes over three boreholes. The boreholes are shown on a grid map.`, things: 'boreholes' },
  { intro: (p, place) => `The town council in ${place} is putting up street lights along a straight street. ${p.name}, the town engineer, marks the lamp posts on a grid plan.`, things: 'lamp posts' },
];
/** Three points from `start` along direction d; when `onLine` is false the third point is moved off the line. */
function linePoints(build: Build, onLine: boolean): Collinear {
  return checked((): Collinear => {
    const start = randomPoint(build, 4);
    const d: Point = [build.rng.int(1, 3), nonZero(build, -3, 3)];
    const k = build.rng.int(2, build.level === 0 ? 2 : 3);
    const third = add(start, d, k);
    if (!onLine) third[1] += build.rng.pick([-2, -1, 1, 2]);
    return { skill: 'collinear', points: [start, add(start, d), third] };
  });
}

/* ---------- GRAPH-C: choosing a scale ---------- */

const AXES = [10, 12, 15, 16, 18, 20, 24];
const SCALE_FRAMES: readonly { unit: Scale['unit']; largest: (build: Build) => number; story: (p: Character, place: string, v: Scale) => string }[] = [
  { unit: 'km', largest: (b) => b.rng.int(12, 48) * 10 - b.rng.int(0, 9), story: (p, place, v) => `${p.name}, a lorry driver in ${place}, draws a bar graph of the length of each trip ${p.he} made this month. The longest trip was ${v.largest} km. The distance axis on ${p.his} graph paper is ${v.length} cm long. Choose a suitable scale: 1 cm represents how many kilometres?` },
  { unit: 'shillings', largest: (b) => b.rng.int(15, 50) * 100, story: (p, place, v) => `${p.name} draws a bar graph of the prices of snacks at a school canteen in ${place}. The most expensive snack costs ${fmt(v.largest)} shillings. The price axis is ${v.length} cm long. Choose a scale: 1 cm represents how many shillings?` },
  { unit: 'litres', largest: (b) => b.rng.int(30, 180) * 5, story: (p, place, v) => `${p.name} is the secretary of a dairy cooperative in ${place}. ${he(p)} wants a graph of the milk collected each day. The largest amount was ${v.largest} litres. The vertical axis is ${v.length} cm long. The scale should be easy to read and should use most of the axis. Choose a scale: 1 cm represents how many litres?` },
  { unit: 'kg', largest: (b) => b.rng.int(40, 600), story: (p, place, v) => `${p.name}, a coffee farmer near ${place}, records the coffee picked each week. The biggest harvest was ${v.largest} kg. ${he(p)} has ${v.length} cm of graph paper for the mass axis. Choose a scale: 1 cm represents how many kilograms?` },
  { unit: 'people', largest: (b) => b.rng.int(60, 900), story: (p, place, v) => `${p.name}, a village health team member in ${place}, plots the number of people who came to a health camp each day. The busiest day had ${v.largest} people. The axis for people is ${v.length} cm long. Choose a scale: 1 cm represents how many people?` },
  { unit: 'minutes', largest: (b) => b.rng.int(9, 60) * 5, story: (p, place, v) => `${p.name} works at a bus company in ${place} and draws a graph of how long each trip takes. The longest trip takes ${v.largest} minutes. The time axis is ${v.length} cm long. Choose a scale: 1 cm represents how many minutes?` },
];
function scaleTask(build: Build, unit: Scale['unit'], largest: number, length = build.rng.pick(AXES)): Scale {
  return { skill: 'graph-scale', largest, length, unit };
}

/* ---------- GRAPH-D: distance–time graphs ---------- */

/** Towns on or beside a lake, for boat and ferry stories. */
const LAKE_TOWNS = ['Kalangala', 'Entebbe', 'Jinja', 'Hoima', 'Kasese', 'Namayingo', 'Buikwe', 'Apac', 'Nakasongola', 'Busia'] as const;
const TRAVEL_ASKS = ['stage-speed', 'average-speed', 'rest-time', 'total-distance'] as const;
const MINUTES = [10, 12, 15, 20, 24, 30, 36, 40, 45, 48, 60, 75, 90, 120];
const TRIPS: readonly { intro: (p: Character, place: string, to: string) => string; speeds: number[]; moves: string; rests: string; lake?: boolean }[] = [
  { intro: (p, place, to) => `${p.name} drives a bus from ${place} to ${to}.`, speeds: [40, 45, 48, 50, 60, 72, 80], moves: 'drives', rests: 'stops at a trading centre' },
  { intro: (p, place, to) => `${p.name} cycles from ${place} towards ${to}, delivering milk to shops on the way.`, speeds: [10, 12, 15, 16, 18, 20], moves: 'cycles', rests: 'stops at a shop' },
  { intro: (p, place) => `${p.name} walks from ${p.his} home to a secondary school in ${place}.`, speeds: [4, 5, 6], moves: 'walks', rests: 'waits for a friend at a junction' },
  { intro: (p, place, to) => `${p.name} drives a lorry of cement from a factory near ${place} to a building site in ${to}.`, speeds: [40, 45, 48, 50, 60], moves: 'drives', rests: 'waits at a weighbridge' },
  { intro: (p, place) => `${p.name}, the captain of a ferry, sails from a landing site near ${place} to an island.`, speeds: [15, 18, 20, 24, 30], moves: 'sails', rests: 'stops at a small island', lake: true },
  { intro: (p, place, to) => `${p.name}, a boda boda rider in ${place}, carries a passenger to ${to}.`, speeds: [30, 36, 40, 45, 48], moves: 'rides', rests: 'stops at a fuel station' },
  { intro: (p, place) => `${p.name} drives a tractor from a farm near ${place} to a maize mill.`, speeds: [10, 12, 15, 20], moves: 'drives', rests: 'waits at a loading point' },
];
type Trip = typeof TRIPS[number];
function movingStage(build: Build, speeds: readonly number[]): Stage {
  for (let attempt = 0; attempt < 100; attempt++) {
    const speed = build.rng.pick(speeds); const minutes = build.rng.pick(MINUTES); const km = speed * minutes / 60;
    if (Number.isInteger(km) && km >= 1 && km <= 150) return { minutes, km };
  }
  return { minutes: 60, km: speeds[0] ?? 10 };
}
const restStage = (build: Build): Stage => ({ minutes: build.rng.pick([5, 10, 15, 20, 25, 30, 45]), km: 0 });
/** Stages in the given order, retried until every requested answer is exact. */
function tripStages(build: Build, trip: Trip, layout: readonly ('move' | 'rest')[], asks: readonly Pick<Travel, 'ask' | 'stage'>[]): Stage[] {
  for (let attempt = 0; attempt < 600; attempt++) {
    const stages = layout.map((kind) => (kind === 'rest' ? restStage(build) : movingStage(build, trip.speeds)));
    if (asks.every(({ ask, stage }) => calculateMathTask({ skill: 'travel-graph', stages, ask, stage }).ok)) return stages;
  }
  throw new Error('Could not prepare a journey with exact speeds.');
}
function travelLayout(build: Build, ask: Travel['ask']): ('move' | 'rest')[] {
  if (ask === 'rest-time') return build.level === 0 ? ['move', 'rest', 'move'] : ['rest', 'move', 'rest', 'move'];
  if (build.level === 0) return build.rng.chance(0.5) ? ['move', 'move'] : ['move', 'rest', 'move'];
  if (build.level === 1) return build.rng.chance(0.7) ? ['move', 'rest', 'move'] : ['move', 'move', 'move'];
  return build.rng.pick([['move', 'rest', 'move', 'move'], ['move', 'move', 'rest', 'move'], ['move', 'rest', 'move']]);
}
function stageSentences(p: Character, trip: Trip, stages: readonly Stage[]): string {
  return stages.map((s, i) => (s.km === 0
    ? `In stage ${i + 1}, ${p.he} ${i === 0 ? 'waits before setting off' : trip.rests} for ${s.minutes} minutes.`
    : `In stage ${i + 1}, ${p.he} ${trip.moves} ${s.km} km in ${s.minutes} minutes.`)).join(' ');
}
function travelQuestion(p: Character, value: Travel): string {
  return {
    'stage-speed': `Find ${p.his} speed in stage ${value.stage + 1}, in km/h.`,
    'average-speed': `Find the average speed for the whole journey${value.stages.some((s) => s.km === 0) ? ', including the time spent not moving' : ''}, in km/h.`,
    'rest-time': `For how many minutes altogether is ${p.he} not moving?`,
    'total-distance': `How far does ${p.he} travel altogether, in km?`,
  }[value.ask];
}

/* ---------- ALG2-A and ALG2-C: quadratic expressions ---------- */

function quadText(b: number, c: number): string {
  const sign = (value: number) => (value < 0 ? '−' : '+');
  return `x^2${b === 0 ? '' : ` ${sign(b)} ${Math.abs(b) === 1 ? '' : Math.abs(b)}x`}${c === 0 ? '' : ` ${sign(c)} ${Math.abs(c)}`}`;
}
const coefficients = ([r1, r2]: readonly [number, number]): [number, number] => [-(r1 + r2), r1 * r2];
const factorsOf = (roots: [number, number]) => answerOf({ skill: 'quadratic', operation: 'factorise', roots }).replace(/-/g, '−');
/** A plausible slip: a sign error, a forgotten middle term or a difference in place of a sum. */
function wrongClaim(build: Build, roots: [number, number]): [number, number] {
  const [b, c] = coefficients(roots); const [p, q] = [-roots[0], -roots[1]];
  const options: [number, number][] = [[b, -c], [0, c], [p - q, c], [-b, c], [b, p + q]];
  return build.rng.pick(options.filter(([x, y]) => (x !== b || y !== c) && Math.abs(y) <= 900));
}
function equivalentRoots(build: Build): [number, number] {
  const size = [5, 8, 10][build.level] ?? 8;
  let r1 = nonZero(build, -size, size); let r2 = nonZero(build, -size, size);
  while (r2 === r1 || r2 === -r1) { r1 = nonZero(build, -size, size); r2 = nonZero(build, -size, size); }
  return [r1, r2];
}
function equivalentTask(build: Build, correct: boolean): Quadratic {
  const roots = equivalentRoots(build);
  return { skill: 'quadratic', operation: 'equivalent', roots, claim: correct ? coefficients(roots) : wrongClaim(build, roots) };
}
const EQUIVALENT_FRAMES: readonly ((p: Character, place: string, f: string, q: string) => string)[] = [
  (p, place, f, q) => `${p.name} and a classmate at a school in ${place} compare their homework. ${p.name} expanded ${f} and wrote ${q}. Two expressions are equivalent when they give the same value for every value of x. Is ${p.name}'s answer equivalent to ${f}? Expand to check.`,
  (p, place, f, q) => `${p.name} plans a rectangular vegetable garden at a school in ${place}. The sides, in metres, are the brackets in ${f}. A friend says the area is ${q} square metres. Is the friend's expression equivalent to ${f}? Show your working.`,
  (p, place, f, q) => `At a revision camp in ${place}, ${p.name} picks a true-or-false card. It says: ${f} = ${q}. Decide whether the two expressions are equivalent by expanding the brackets.`,
  (p, place, f, q) => `${p.name}, a carpenter in ${place}, writes the area of a table top as ${f} square centimetres. ${p.his === 'his' ? 'His' : 'Her'} apprentice writes ${q}. Are the two expressions equivalent? Expand ${f} to decide.`,
  (p, place, f, q) => `${p.name} is checking the answers at the back of a textbook in a library in ${place}. The book says that ${f} expands to ${q}. Is the book correct? Expand and compare.`,
  (p, place, f, q) => `In a mathematics club in ${place}, ${p.name} tries x = 1 in ${f} and in ${q}. Trying one value is not enough, because equivalent expressions must agree for every value of x. Are ${f} and ${q} equivalent? Expand to decide.`,
  (p, place, f, q) => `A poster for a school open day in ${place} is a rectangle with sides given by the brackets in ${f}. ${p.name} writes its area as ${q}. Is ${p.name}'s expression equivalent to ${f}? Give a reason.`,
];
function perfectSquareRoots(build: Build, square: boolean): [number, number] {
  const size = [5, 8, 10][build.level] ?? 8;
  const k = nonZero(build, -size, size);
  if (square) return [k, k];
  const near = build.rng.int(0, 2);
  if (near === 0) return [k, -k];
  if (near === 1 && Math.abs(4 * k) <= 30) return [k, 4 * k];
  const other = k + build.rng.pick([-2, -1, 1, 2]);
  return other === 0 || other === k ? [k, k + 3] : [k, other];
}
const SQUARE_FRAMES: readonly ((p: Character, place: string, q: string) => string)[] = [
  (p, place, q) => `${p.name} is tiling a floor at a church in ${place}. The area of the floor is ${q} square metres. ${he(p)} wants to know whether the floor could be a square with sides of (x + a) metres. Is ${q} a perfect square? If it is, write it as (x + a)^2.`,
  (p, place, q) => `A garden plot at a school in ${place} has an area of ${q} square metres. ${p.name}, the agriculture teacher, says a square plot would be easier to fence. Could the plot be a square? Decide whether ${q} is a perfect square, and if it is, write it as (x + a)^2.`,
  (p, place, q) => `${p.name} makes photo frames in ${place}. A customer wants a frame with an area of ${q} square centimetres. A perfect square has the form x^2 + 2ax + a^2 = (x + a)^2. Is ${q} a perfect square? If so, write it in the form (x + a)^2.`,
  (p, place, q) => `A fish farmer near ${place}, ${p.name}, plans a pond with a surface area of ${q} square metres. Is ${q} a perfect square? If it is, write it as (x + a)^2 to give the side of a square pond.`,
  (p, place, q) => `At a revision session in ${place}, ${p.name} sorts cards into "perfect squares" and "not perfect squares". One card shows ${q}. Which pile does it belong to? If it is a perfect square, write it as (x + a)^2.`,
  (p, place, q) => `${p.name}, the games teacher at a school in ${place}, marks a training area of ${q} square metres for netball drills. Is ${q} a perfect square? If it is, write it as (x + a)^2.`,
  (p, place, q) => `${p.name} weaves mats in ${place}. A customer orders a mat with an area of ${q} square centimetres and asks for a square one. Is ${q} a perfect square? If it is, write it as (x + a)^2.`,
];

/* ---------- guided practice ---------- */

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (outcomeCode(build)) {
    case 'MAP-A': {
      const frame = pickFrame(build, 'relation-pairs', RELATION_FRAMES);
      const value = relationTask(build, frame.rule);
      return { body: task(value), story: frame.story(person, place, value) };
    }
    case 'VEC-A': {
      const frame = pickFrame(build, 'vector-translate', TRANSLATE_FRAMES);
      const value = translateTask(build, index);
      const story = value.operation === 'translate'
        ? `${frame.intro(person, place)} The ${frame.thing} starts at P ${pointText(value.a)}. It is translated by the vector ${vectorText(value.b)}, which means ${moveWords(value.b)}. Find the coordinates of its new position.`
        : `${frame.intro(person, place)} The ${frame.thing} moves from ${pointText(value.a)} to ${pointText(value.b)} without turning. Write the column vector for this translation.`;
      return { body: task(value), story };
    }
    case 'VEC-B': {
      const frame = pickFrame(build, 'quantity-type', QUANTITY_FRAMES);
      const quantity = build.rng.pick(QUANTITY_LIST);
      return { body: task({ skill: 'quantity-type', quantity }), story: frame(person, place, quantity, QUANTITY_EXAMPLES[quantity]) };
    }
    case 'VEC-C': {
      const frame = pickFrame(build, 'vector-between', BETWEEN_FRAMES);
      const value = betweenTask(build);
      return { body: task(value), story: frame(person, place, pointText(value.a), pointText(value.b)) };
    }
    case 'VEC-D': {
      const frame = pickFrame(build, 'vector-combine', COMBINE_FRAMES);
      const value = combineTask(build);
      return { body: task(value), story: frame(person, place, value, combineText(value.scalars)) };
    }
    case 'GRAPH-B': {
      const frame = pickFrame(build, 'collinear', LINE_FRAMES);
      const value = linePoints(build, index % 2 === 0 ? build.rng.chance(0.7) : build.rng.chance(0.3));
      const [a, b, c] = value.points.map(pointText);
      return { body: task(value), story: `${frame.intro(person, place)} Their positions are ${a}, ${b} and ${c}. Do the three ${frame.things} lie on one straight line? Give a reason.` };
    }
    case 'GRAPH-C': {
      const frame = pickFrame(build, 'graph-scale', SCALE_FRAMES);
      const value = scaleTask(build, frame.unit, frame.largest(build));
      return { body: task(value), story: frame.story(person, place, value) };
    }
    case 'GRAPH-D': {
      const trip = pickFrame(build, 'travel-graph', TRIPS);
      const ask = TRAVEL_ASKS[index % TRAVEL_ASKS.length] ?? 'stage-speed';
      const layout = travelLayout(build, ask);
      const moving = layout.flatMap((kind, i) => (kind === 'move' ? [i] : []));
      const stage = ask === 'stage-speed' ? build.rng.pick(moving) : 0;
      const value: Travel = { skill: 'travel-graph', stages: tripStages(build, trip, layout, [{ ask, stage }]), ask, stage };
      return { body: task(value), story: `${trip.intro(person, trip.lake ? build.rng.pick(LAKE_TOWNS) : place, build.cast.place(place))} ${stageSentences(person, trip, value.stages)} The journey is shown on the distance–time graph. ${travelQuestion(person, value)}` };
    }
    case 'ALG2-A': {
      const frame = pickFrame(build, 'quadratic-equivalent', EQUIVALENT_FRAMES);
      const value = equivalentTask(build, index % 2 === 0);
      const [b, c] = value.claim ?? [0, 0];
      return { body: task(value), story: frame(person, place, factorsOf(value.roots), quadText(b, c)) };
    }
    case 'ALG2-C': {
      const frame = pickFrame(build, 'quadratic-square', SQUARE_FRAMES);
      const roots = perfectSquareRoots(build, index % 2 === 0);
      return { body: task({ skill: 'quadratic', operation: 'perfect-square', roots }), story: frame(person, place, quadText(...coefficients(roots))) };
    }
    default: throw new Error(`No Senior 2 builder for ${build.objectiveId}.`);
  }
}

/* ---------- extended items ---------- */

/** Names the slip in a wrong expansion by comparing it with x^2 + bx + c. */
function slip([wrongB, wrongC]: readonly number[], b: number, c: number): string {
  const middle = wrongB === 0 ? 'the middle term is missing' : wrongB === -b ? 'the middle term has the wrong sign' : wrongB !== b ? 'the middle term is wrong' : '';
  const end = wrongC === -c ? 'the number term has the wrong sign' : wrongC !== c ? 'the number term is wrong' : '';
  const text = [middle, end].filter(Boolean).join(', and ');
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}: the correct answer is ${quadText(b, c)}.`;
}
const arrows = (pairs: readonly [number, number][]) => pairs.map(([x, y]) => `${x} → ${y}`).join(', ');

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (outcomeCode(build)) {
    case 'MAP-A': {
      const value = checked((): Relation => ({ skill: 'relation-pairs', domain: distinctInts(build, build.level === 0 ? 3 : 4, 3, 6), codomain: distinctInts(build, 4, 24, 48, [build.rng.int(6, 9) * 4, build.rng.int(5, 9) * 5]), rule: 'factor-of' }));
      const pairs = relationPairsOf(value);
      const counts = value.codomain.map((y) => ({ y, ways: pairs.filter(([, other]) => other === y).length }));
      const most = Math.max(...counts.map((item) => item.ways));
      const unused = value.domain.filter((x) => !pairs.some(([other]) => other === x));
      const fits = value.domain.map((x) => ({ x, classes: pairs.filter(([other]) => other === x).map(([, y]) => y) }));
      const top = Math.max(...fits.map((item) => item.classes.length));
      const best = fits.filter((item) => item.classes.length === top).map((item) => item.x);
      const fitText = fits.map((item) => `size ${item.x} fits ${item.classes.length ? `${item.classes.length} (${item.classes.join(', ')})` : 'no class'}`).join('; ');
      return { title: `Sports teams in ${place}`, facts: [...value.domain, ...value.codomain],
        situation: `${person.name} is the games teacher at a secondary school in ${place}. ${he(person)} splits each class into equal teams for a sports competition, with nobody left out. The possible team sizes are A = ${setText(value.domain)} learners. The class sizes are B = ${setText(value.codomain)} learners. A team size in A is related to a class size in B when it "is a factor of" the class size. The competition rule says every team must have the same number of learners. ${person.name} must decide which team size lets the most classes take part.`,
        parts: [
          { body: open(`Two labelled ovals: A ${setText(value.domain)} and B ${setText(value.codomain)}. Arrows: ${arrows(pairs)}.\nAward scores for labelled sets, every correct arrow and no extra arrows.`), prompt: 'Draw an arrow diagram to represent the relation.' },
          { body: task(value), prompt: 'Write the relation as a set of ordered pairs.' },
          { body: open(`${counts.filter((item) => item.ways === most).map((item) => `A class of ${item.y}`).join(' and ')} can be split in ${most} ways (the most arrows). ${unused.length ? `Team size ${unused.join(' and ')} fits none of the classes, because no class size is a multiple of it.` : 'Every team size fits at least one class.'}\nAward scores for reading the arrows correctly and a reason.`), prompt: 'Which class can be split into equal teams in the most ways? Is there a team size that fits none of the classes?' },
          { body: open(`Count the arrows from each team size: ${fitText}.\n${best.length === 1 ? `Team size ${best[0]} fits ${top} classes, more than any other size, so ${person.name} should choose teams of ${best[0]}.` : `Team sizes ${best.join(' and ')} each fit ${top} classes, so ${person.name} may choose any of them.`}${top === value.codomain.length ? ' Every class can take part.' : ` The other ${value.codomain.length - top} ${value.codomain.length - top === 1 ? 'class' : 'classes'} cannot take part with this size.`}\nAward scores for counting the arrows from each team size and a clear choice.`),
            prompt: `Which team size should ${person.name} choose so that the most classes can take part? Justify your answer.` },
        ] };
    }
    case 'VEC-A': {
      const centre = randomPoint(build, 4);
      const move: Point = [nonZero(build, -5, 5), nonZero(build, -5, 5)];
      let school = randomPoint(build, 6); while (sameVector(school, centre) || sameVector(school, add(centre, move))) school = randomPoint(build, 6);
      const out: Vector = { skill: 'vector', operation: 'find-translation', a: centre, b: school, scalars: [1, 1] };
      const hs = add(school, centre, -1); const sh: Point = [-hs[0], -hs[1]];
      const helper = build.cast.person();
      const setRight = build.rng.chance(0.5); const entered = setRight ? sh : hs;
      return { title: `Medicine by drone in ${place}`, facts: [...centre, ...move, ...school].map(Math.abs),
        situation: `${person.name} is a nurse at a health centre in ${place}. The centre sends medicine by drone. On the map grid, 1 unit stands for 1 km. The health centre is at H ${pointText(centre)}. To reach a clinic C, the drone is translated by the vector ${vectorText(move)}. A school is at S ${pointText(school)}. After a delivery to the school, ${helper.name} enters the vector ${vectorText(entered)} for the flight back from S to H. ${person.name} must decide whether this setting will bring the drone home.`,
        parts: [
          { body: task({ skill: 'vector', operation: 'translate', a: centre, b: move, scalars: [1, 1] }), prompt: 'Find the coordinates of the clinic C.' },
          { body: task(out), prompt: 'Write the translation vector that takes the drone from the health centre H to the school S.' },
          { body: open(`SH = H − S = (${minus(centre[0])} − ${school[0] < 0 ? `(${minus(school[0])})` : school[0]} over ${minus(centre[1])} − ${school[1] < 0 ? `(${minus(school[1])})` : school[1]}) = ${vectorText(sh)}.\nEntered vector = ${vectorText(entered)}.\n${setRight ? `The vectors are the same, so the setting is correct and ${person.name} can send the drone.` : `The entered vector is HS, the flight out. Its numbers have the wrong signs, so the drone would fly further away to ${pointText(add(school, hs))}. ${person.name} should change the setting to ${vectorText(sh)}.`}\nAward scores for the vector SH, the comparison and a clear decision.`),
            prompt: `Should ${person.name} accept the vector that ${helper.name} entered for the flight back? Justify your answer.` },
        ] };
    }
    case 'VEC-B': {
      const hours = build.rng.int(2, 4); const speed = build.rng.pick([40, 45, 50, 55, 60]); const distance = hours * speed;
      const straight = Math.round(distance * build.rng.int(55, 80) / 500) * 5;
      const rate = [3, 4].find((km) => distance % km === 0) ?? 5;
      const needed = distance / rate; const diesel = needed + build.rng.pick([-1, 1]) * (build.rng.int(3, 6) + Math.round(needed / 10));
      return { title: `A bus journey from ${place}`, facts: [distance, hours, speed, straight, rate, diesel],
        situation: `${person.name} will drive a bus from ${place}. The road bends around hills and swamps. The trip is ${distance} km along the road and takes ${hours} hours, at an average speed of ${speed} km/h. At the end of the trip, the bus will be ${straight} km due north of ${place}. The bus uses 1 litre of diesel for every ${rate} km it travels along the road. The tank has ${diesel} litres of diesel. ${person.name} is not sure whether this is enough for the trip.`,
        parts: [
          { body: task({ skill: 'quantity-type', quantity: 'distance' }), prompt: `The bus travels a distance of ${distance} km. Is distance a scalar or a vector quantity? Give a reason.` },
          { body: task({ skill: 'quantity-type', quantity: 'displacement' }), prompt: `The bus ends ${straight} km due north of ${place}. This is its displacement. Is displacement a scalar or a vector quantity? Give a reason.` },
          { body: open(`Distance (${distance} km) is the length of the winding road actually travelled; it has no direction. Displacement (${straight} km due north) is the straight-line change in position, with a direction. The road bends, so the distance is longer than the displacement.\nAward scores for using both numbers and the idea of direction.`), prompt: `Explain why the distance (${distance} km) is greater than the displacement (${straight} km).` },
          { body: open(`The bus burns diesel for every kilometre of road, so the distance is used, not the displacement.\nDiesel needed = ${distance} ÷ ${rate} = ${needed} litres.\nDiesel in the tank = ${diesel} litres.\n${diesel >= needed ? `${diesel} ≥ ${needed}, so the diesel is enough; ${diesel - needed} litres will be left.` : `${diesel} < ${needed}, so the diesel is not enough; ${person.name} should add at least ${needed - diesel} litres before leaving.`}\nAward scores for using the distance, the diesel needed, the comparison and clear advice.`),
            prompt: `Advise ${person.name} whether the diesel in the tank is enough for the trip. Support your advice with calculations.` },
        ] };
    }
    case 'VEC-C': {
      const [p, q, r] = [randomPoint(build), randomPoint(build), randomPoint(build)];
      const vector = (a: Point, b: Point): Vector => ({ skill: 'vector', operation: 'between-points', a, b, scalars: [1, 1] });
      const pq = add(q, p, -1); const qr = add(r, q, -1);
      if (sameVector(p, q) || sameVector(q, r) || sameVector(p, r) || sameVector(pq, qr)) return extended(build);
      const pr = add(pq, qr); const friend = build.cast.person();
      const claimRight = build.rng.chance(0.5);
      const claim: Point = claimRight ? pr : build.rng.pick([add(pq, qr, -1), [-pr[0], -pr[1]] as Point]);
      return { title: `A delivery route in ${place}`, facts: [...p, ...q, ...r].map(Math.abs),
        situation: `${person.name} is a boda boda rider in ${place}. ${he(person)} uses a grid map of the town where 1 unit stands for 100 m. ${person.his === 'his' ? 'His' : 'Her'} stage is at P ${pointText(p)}, a shop that orders goods is at Q ${pointText(q)}, and the market is at R ${pointText(r)}. ${person.name} rides from P to the shop and then on to the market. ${friend.name} says the single vector for the whole trip from P to R is ${vectorText(claim)}. ${person.name} is not sure whether ${friend.name} is right.`,
        parts: [
          { body: task(vector(p, q)), prompt: 'Write the column vector PQ.' },
          { body: task(vector(q, r)), prompt: 'Write the column vector QR.' },
          { body: task(vector(p, r)), prompt: 'Write the column vector PR.' },
          { body: open(`PQ + QR = ${vectorText(pq)} + ${vectorText(qr)} = ${vectorText(pr)}, which equals PR. Going from P to Q and then from Q to R ends at the same place as going straight from P to R.\n${friend.name}'s vector = ${vectorText(claim)}.\n${claimRight ? `This equals PQ + QR = PR, so ${friend.name} is correct.` : `This is not equal to ${vectorText(pr)}, so ${friend.name} is wrong; the vector for the whole trip is ${vectorText(pr)}.`}\nAward scores for adding top and bottom numbers, the comparison and a clear decision.`),
            prompt: `Is ${friend.name}'s vector for the whole trip correct? Justify your answer.` },
        ] };
    }
    case 'VEC-D': {
      const base = combineTask(build, [1, 1]);
      const pairs: [number, number][] = [[1, 1], [2, -1], build.level === 0 ? [3, 2] : [build.rng.pick([2, 3]), build.rng.pick([-3, -2, 2, 3])]];
      if (sameVector(pairs[1] ?? [], pairs[2] ?? [])) pairs[2] = [3, 2];
      const tasks = pairs.map((scalars) => combineTask(build, scalars, base.a, base.b));
      const ends = tasks.map((value): Point => [value.scalars[0] * value.a[0] + value.scalars[1] * value.b[0], value.scalars[0] * value.a[1] + value.scalars[1] * value.b[1]]);
      const routes = pairs.map(combineText);
      const unique = ends.flatMap((end, i) => (ends.filter((other) => sameVector(other, end)).length === 1 && !sameVector(end, [0, 0]) ? [i] : []));
      if (!unique.length) return extended(build);
      const winner = build.rng.pick(unique); const star = ends[winner] ?? [0, 0];
      return { title: `A robot race in ${place}`, facts: [...base.a, ...base.b].map(Math.abs),
        situation: `At a science fair in ${place}, ${person.name} programs a toy robot on a grid. The robot knows two moves: a = ${vectorText(base.a)} and b = ${vectorText(base.b)}. A number in front of a move repeats it, and a minus sign makes the robot do the move backwards. A star is drawn ${moveWords(star)} from the start. The robot wins a prize if it stops exactly on the star. ${person.name} can load one of three routes: ${routes.map((route, i) => `route ${i + 1} is ${route}`).join(', ')}. ${he(person)} must decide which route to load.`,
        parts: [
          ...tasks.map((value, i) => ({ body: task(value), prompt: `Write route ${i + 1} as a single column vector.` })),
          { body: open(`Routes as single vectors: ${ends.map((end, i) => `route ${i + 1} = ${vectorText(end)}`).join('; ')}.\nThe star is ${vectorText(star)} from the start.\nOnly route ${winner + 1} gives ${vectorText(star)}, so ${person.name} should load route ${winner + 1}.\nAward scores for comparing each route with the star and a clear choice.`), prompt: `Which route should ${person.name} load so that the robot stops on the star? Justify your answer.` },
        ] };
    }
    case 'GRAPH-B': {
      const line = linePoints(build, true);
      const [a, b, c] = line.points; const d: Point = [b[0] - a[0], b[1] - a[1]];
      const k = build.rng.int(4, 5); const onLine = add(a, d, k);
      const offset = build.rng.pick([-2, -1, 1, 2]); const pole: Point = [onLine[0], onLine[1] + offset];
      return { title: `A power line in ${place}`, facts: [...a, ...b, ...c, ...pole].map(Math.abs),
        situation: `${person.name}, an electrician in ${place}, is putting up poles for a straight power line. On the site plan, 1 unit stands for 10 m. Pole A is at ${pointText(a)}, pole B at ${pointText(b)}, pole C at ${pointText(c)} and pole D at ${pointText(pole)}.`,
        parts: [
          { body: task(line), prompt: 'Do poles A, B and C lie on one straight line? Give a reason.' },
          { body: task({ skill: 'collinear', points: [a, b, pole] }), prompt: 'Do poles A, B and D lie on one straight line? Give a reason.' },
          { body: open(`The gradient of AB is ${minus(d[1])} ÷ ${d[0]}. Moving ${k} × ${d[0]} = ${k * d[0]} units across from A means moving ${k} × ${minus(d[1])} = ${minus(k * d[1])} units up, so D should be at ${pointText(onLine)}. D must move ${Math.abs(offset)} ${Math.abs(offset) === 1 ? 'unit' : 'units'} (${Math.abs(offset) * 10} m) ${offset > 0 ? 'down' : 'up'}.\nAward scores for using the gradient and giving the new coordinates.`), prompt: `Pole D must stay at x = ${minus(pole[0])}. Where should it be placed so that it is on the same line as A and B?` },
        ] };
    }
    case 'GRAPH-C': {
      const minutes = build.rng.int(6, 18) * 15; const km = build.rng.int(6, 30) * 10 - build.rng.int(0, 9);
      const across = build.rng.pick([12, 15, 16]); const up = build.rng.pick([18, 20, 24]);
      const time = scaleTask(build, 'minutes', minutes, across); const distance = scaleTask(build, 'km', km, up);
      const t = Number(answerOf(time)); const s = Number(answerOf(distance));
      const steps = [5, 10, 20, 25, 50].filter((step) => step !== s && km / step >= 3 && Math.abs(km / step - up) >= 2);
      const friendStep = steps.length ? build.rng.pick(steps) : 2 * s;
      const friendCm = Number((km / friendStep).toFixed(2)); const fitsPaper = friendCm <= up;
      return { title: `A taxi journey graph in ${place}`, facts: [minutes, km, across, up, friendStep],
        situation: `${person.name}, a taxi driver in ${place}, wants to draw a distance–time graph of a trip. The trip takes ${minutes} minutes and covers ${km} km. On ${person.his} graph paper, the time axis can be ${across} cm long and the distance axis can be ${up} cm long. A friend says that a scale of 1 cm to ${friendStep} km on the distance axis is easy to read. ${person.name} must decide whether to use the friend's scale.`,
        parts: [
          { body: task(time), prompt: 'Choose a suitable scale for the time axis: 1 cm represents how many minutes?' },
          { body: task(distance), prompt: 'Choose a suitable scale for the distance axis: 1 cm represents how many kilometres?' },
          { body: open(`Time: ${minutes} ÷ ${t} = ${String(Number((minutes / t).toFixed(2)))} cm of the ${across} cm axis. Distance: ${km} ÷ ${s} = ${String(Number((km / s).toFixed(2)))} cm of the ${up} cm axis. Both fit, and each scale uses an easy step.\nAward scores for using the scales from parts (a) and (b) and checking that the graph fits.`), prompt: 'Using your scales, how many centimetres long will each axis need to be for the whole trip? Explain why the scales are suitable.' },
          { body: open(`With 1 cm to ${friendStep} km, the distance axis needs ${km} ÷ ${friendStep} = ${friendCm} cm.\nThe paper allows ${up} cm.\n${fitsPaper ? `${friendCm} ≤ ${up}, so the graph fits. ${person.name} may use the friend's scale, but it uses only ${friendCm} cm of the ${up} cm, so the graph is smaller and harder to read than with 1 cm to ${s} km.` : `${friendCm} > ${up}, so the graph would run off the paper. ${person.name} should not use the friend's scale; 1 cm to ${s} km fits.`}\nAward scores for the length needed, the comparison with ${up} cm and a clear decision.`),
            prompt: `Should ${person.name} use the friend's scale for the distance axis? Justify your answer.` },
        ] };
    }
    case 'GRAPH-D': {
      const trip = TRIPS[0] as Trip; const to = build.cast.place(place);
      const stages = tripStages(build, trip, ['move', 'rest', 'move'], [{ ask: 'stage-speed', stage: 0 }, { ask: 'stage-speed', stage: 2 }, { ask: 'average-speed', stage: 0 }]);
      const travel = (ask: Travel['ask'], stage = 0): Travel => ({ skill: 'travel-graph', stages, ask, stage });
      const [first, rest, last] = stages as [Stage, Stage, Stage];
      const average = Number(answerOf(travel('average-speed')));
      const totalKm = first.km + last.km; const totalMinutes = first.minutes + rest.minutes + last.minutes;
      const options = [-15, -10, -5, 5, 10, 15].map((shift) => 5 * Math.round((average + shift) / 5)).filter((value) => value > 0 && Math.abs(value - average) >= Math.max(4, average * 0.1));
      const target = options.length ? build.rng.pick(options) : 5 * Math.round(average / 5) + 10;
      const meets = average >= target;
      return { title: `A bus journey from ${place}`, facts: [...stages.flatMap((s) => [s.minutes, s.km]).filter((value) => value > 0), target],
        situation: `${person.name} drives a bus from ${place} to ${to}. The bus travels ${first.km} km in ${first.minutes} minutes. It then stops at a trading centre for ${rest.minutes} minutes. Finally, it travels another ${last.km} km in ${last.minutes} minutes to reach ${to}. The bus company wants each trip to have an average speed of at least ${target} km/h, including stops. The manager wants to know whether this trip meets the target.`,
        parts: [
          { body: open(`Time across (minutes), distance up (km). Points: (0, 0), (${first.minutes}, ${first.km}), (${first.minutes + rest.minutes}, ${first.km}), (${totalMinutes}, ${totalKm}). The stop is a flat line.\nAward scores for labelled axes with a suitable scale, correct points and straight lines.`), prompt: 'Draw a distance–time graph of the journey.' },
          { body: task(travel('stage-speed', 0)), prompt: 'Find the speed of the bus before the stop, in km/h.' },
          { body: task(travel('average-speed')), prompt: 'Find the average speed for the whole journey, including the stop, in km/h.' },
          { body: open(`Average speed = ${totalKm} km ÷ (${totalMinutes} ÷ 60) h = ${average} km/h.\nTarget = ${target} km/h.\n${meets ? `${average} ≥ ${target}, so the trip meets the target; the company need not change the timetable.` : `${average} < ${target}, so the trip does not meet the target. The manager should shorten the stop at the trading centre or change the target for this route.`}\nAward scores for the average speed including the stop, the comparison with ${target} km/h and clear advice.`),
            prompt: 'Advise the manager whether this trip meets the company\'s target. Support your advice with calculations.' },
        ] };
    }
    case 'ALG2-A': {
      const a = build.rng.int(2, 9); let b = build.rng.int(2, 9); while (b === a) b = build.rng.int(2, 9);
      const roots: [number, number] = [-a, b];
      const firstRight = build.rng.chance(0.5);
      const claims = [firstRight ? coefficients(roots) : wrongClaim(build, roots), firstRight ? wrongClaim(build, roots) : coefficients(roots)];
      const [other, friend] = [build.cast.person(), build.cast.person()];
      const x = b + build.rng.int(2, 5); const area = (x + a) * (x - b);
      const values = claims.map(([cb, cc]) => x * x + cb * x + cc);
      const rightName = firstRight ? other.name : friend.name; const wrongValue = values[firstRight ? 1 : 0] ?? 0;
      return { title: `The area of a garden in ${place}`, facts: [...[a, b, ...claims.flat()].map(Math.abs).filter((value) => value > 1), x],
        situation: `The S2 class at a school in ${place} is planning a rectangular garden. Its length is (x + ${a}) metres and its width is (x − ${b}) metres, so its area is (x + ${a})(x − ${b}) square metres. ${other.name} writes the area as ${quadText(...(claims[0] ?? [0, 0]))}. ${friend.name} writes it as ${quadText(...(claims[1] ?? [0, 0]))}. The class will plant one seedling on each square metre. When x = ${x}, ${person.name}, the class teacher, must decide how many seedlings to buy and whose expression to use.`,
        parts: [
          { body: task({ skill: 'quadratic', operation: 'equivalent', roots, claim: claims[0] }), prompt: `Is ${other.name}'s expression equivalent to (x + ${a})(x − ${b})? Show your working.` },
          { body: task({ skill: 'quadratic', operation: 'equivalent', roots, claim: claims[1] }), prompt: `Is ${friend.name}'s expression equivalent to (x + ${a})(x − ${b})? Show your working.` },
          { body: open(`When x = ${x}: (${x} + ${a})(${x} − ${b}) = ${x + a} × ${x - b} = ${area} m². ${other.name}'s expression gives ${values[0]} and ${friend.name}'s gives ${values[1]}.\nOnly ${rightName}'s expression is equivalent, and it gives ${area}. The other expression gives ${wrongValue}, which would mean ${Math.abs(wrongValue - area)} seedlings too ${wrongValue > area ? 'many' : 'few'}.\nThe class should use ${rightName}'s expression and buy ${area} seedlings.\nAward scores for correct substitution, the number of seedlings and a choice that matches parts (a) and (b).`),
            prompt: `When x = ${x}, how many seedlings should the class buy, and whose expression should the class use? Justify your answer.` },
        ] };
    }
    case 'ALG2-C': {
      const k = build.rng.int(2, 9); const near: [number, number] = [-k, -(k + 2)];
      const square = coefficients([-k, -k]); const rect = coefficients(near);
      const x = build.rng.int(5, 15);
      const needed = 4 * (x + k); const fence = needed + build.rng.pick([-1, 1]) * build.rng.int(3, 8);
      return { title: `Two gardens in ${place}`, facts: [...square, ...rect, x, fence],
        situation: `${person.name} is planning two gardens at a school in ${place}. Garden A has an area of ${quadText(...square)} square metres. Garden B has an area of ${quadText(...rect)} square metres. ${he(person)} wants to know which garden can be a square. The school has ${fence} metres of fencing wire for the square garden. When x = ${x}, ${person.name} is not sure whether this wire will go all the way round.`,
        parts: [
          { body: task({ skill: 'quadratic', operation: 'perfect-square', roots: [-k, -k] }), prompt: `Is ${quadText(...square)} a perfect square? If it is, write it in the form (x + a)^2.` },
          { body: task({ skill: 'quadratic', operation: 'perfect-square', roots: near }), prompt: `Is ${quadText(...rect)} a perfect square? Give a reason.` },
          { body: open(`Garden A = (x + ${k})^2, so it is a square with side (x + ${k}) m. When x = ${x}, each side is ${x + k} m and the area is ${x + k} × ${x + k} = ${(x + k) ** 2} m². Garden B factorises to (x + ${k})(x + ${k + 2}), a rectangle that is not square.\nAward scores for the side, the area and a reason about garden B.`), prompt: `When x = ${x}, find the side and the area of the garden that is a square. Explain why the other garden is not a square.` },
          { body: open(`Side of garden A = ${x} + ${k} = ${x + k} m.\nDistance round = 4 × ${x + k} = ${needed} m.\nWire = ${fence} m.\n${fence >= needed ? `${fence} ≥ ${needed}, so the wire is enough; ${fence - needed} m will be left.` : `${fence} < ${needed}, so the wire is not enough; ${person.name} should buy at least ${needed - fence} m more.`}\nAward scores for the distance round the garden, the comparison with ${fence} m and clear advice.`),
            prompt: `Advise ${person.name} whether the fencing wire is enough to go round the square garden. Support your advice with calculations.` },
        ] };
    }
    default: throw new Error(`No Senior 2 builder for ${build.objectiveId}.`);
  }
}

/** A second, clearly different scenario for each outcome. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (outcomeCode(build)) {
    case 'MAP-A': {
      const value = checked((): Relation => {
        const domain = distinctInts(build, build.level === 0 ? 3 : 4, 3, 9);
        const squares = [...new Set([build.rng.pick(domain), build.rng.pick(domain)])].map((x) => x * x);
        const others = distinctInts(build, 4, 10, 99).filter((y) => !Number.isInteger(Math.sqrt(y))).slice(0, 2);
        return { skill: 'relation-pairs', domain, codomain: [...squares, ...others].sort((x, y) => x - y), rule: 'square-of' };
      });
      const pairs = relationPairsOf(value);
      const unused = value.codomain.filter((y) => !pairs.some(([, other]) => other === y));
      return { title: `Square floors in ${place}`, facts: [...value.domain, ...value.codomain],
        situation: `${person.name}, a tiler in ${place}, lays square floors. A square floor with x tiles along each side uses x × x tiles. ${he(person)} can lay floors with sides of A = ${setText(value.domain)} tiles. Customers have ordered B = ${setText(value.codomain)} tiles. A side x in A is related to an order y in B when x "is the square root of" y. Each order must make one complete square floor with no tiles left over. ${person.name} must decide which orders to accept.`,
        parts: [
          { body: task(value), prompt: 'List the ordered pairs of the relation.' },
          { body: open(`Ovals A ${setText(value.domain)} and B ${setText(value.codomain)} with arrows ${arrows(pairs)}.\nAward scores for labelled sets, every correct arrow and no extra arrows.`), prompt: 'Represent the relation on an arrow diagram.' },
          { body: open(`Orders with an arrow: ${pairs.map(([x, y]) => `${y} = ${x} × ${x}`).join(', ')}. ${person.name} should accept these orders.\n${unused.length ? `The orders of ${unused.join(' and ')} tiles have no arrow: none of them is the square of a side in A, so ${person.name} should not accept them as one complete square floor.` : 'Every order has an arrow, so all the orders can be accepted.'}\nAward scores for using the diagram, a clear decision for each order and a reason.`),
            prompt: `Which orders should ${person.name} accept? Justify your answer.` },
        ] };
    }
    case 'VEC-A': {
      const lake = build.rng.pick(LAKE_TOWNS);
      const site = randomPoint(build, 4);
      const go: Point = [nonZero(build, -6, 6), nonZero(build, -6, 6)];
      const ground = add(site, go);
      let market = randomPoint(build, 7);
      while (sameVector(market, site) || Math.abs(market[0] - ground[0]) < 2) market = randomPoint(build, 7);
      const toMarket: Vector = { skill: 'vector', operation: 'find-translation', a: site, b: market, scalars: [1, 1] };
      const gap = Math.abs(market[0] - ground[0]); const east = market[0] > ground[0];
      const friend = build.cast.person(); const claimRight = build.rng.chance(0.5);
      const claimEast = claimRight ? east : !east;
      return { title: `Fishing on the lake near ${lake}`, facts: [...site, ...go, ...market].map(Math.abs),
        situation: `${person.name} fishes from a landing site near ${lake}. On a lake chart, 1 unit stands for 1 km. The landing site is at L ${pointText(site)}. Each morning the boat is translated by the vector ${vectorText(go)} to reach the fishing ground F. An island market is at M ${pointText(market)}. ${friend.name} says the market is further ${claimEast ? 'east' : 'west'} than the fishing ground. ${person.name} must decide whether to believe ${friend.him}.`,
        parts: [
          { body: task({ skill: 'vector', operation: 'translate', a: site, b: go, scalars: [1, 1] }), prompt: 'Find the coordinates of the fishing ground F.' },
          { body: task(toMarket), prompt: 'Write the translation vector that takes the boat from the landing site L to the market M.' },
          { body: open(`F is ${pointText(ground)} and M is ${pointText(market)}. The x-coordinates are ${minus(market[0])} and ${minus(ground[0])}, so the market is ${gap} km further ${east ? 'east' : 'west'} than the fishing ground.\n${claimRight ? `${friend.name} is correct.` : `${friend.name} is wrong: the market is further ${east ? 'east' : 'west'}, not ${east ? 'west' : 'east'}.`}\nAward scores for comparing x-coordinates, the distance of ${gap} km and a clear decision.`),
            prompt: `Is ${friend.name} right? Justify your answer and state by how many kilometres the market is further east or west.` },
        ] };
    }
    case 'VEC-B': {
      const lap = 400; const seconds = build.rng.int(70, 95); const push = build.rng.int(12, 20) * 10;
      const laps = build.rng.int(4, 7); const run = laps * lap; const target = run + build.rng.pick([-1, 1]) * build.rng.int(1, 2) * 400;
      const coach = build.cast.person(); const friend = build.cast.person();
      return { title: `Sports day in ${place}`, facts: [lap, seconds, push, laps, target],
        situation: `At a sports day at a school in ${place}, ${person.name} runs one lap of ${lap} m around the track in ${seconds} seconds. ${he(person)} finishes at the same point where ${person.he} started. Later, ${person.he} throws the shot put, pushing it upwards and forwards with a force of ${push} newtons. To join the school team, a runner must cover at least ${fmt(target)} m in one training session. In training, ${person.name} runs ${laps} laps of the track and stops where ${person.he} started. ${friend.name} says ${person.name}'s displacement is 0 m, so ${person.he} has run nothing. ${coach.name}, the coach, must decide whether ${person.name} can join the team.`,
        parts: [
          { body: task({ skill: 'quantity-type', quantity: 'force' }), prompt: `${person.name} pushes the shot put with a force of ${push} newtons upwards and forwards. Is force a scalar or a vector quantity? Give a reason.` },
          { body: task({ skill: 'quantity-type', quantity: 'speed' }), prompt: 'Is speed a scalar or a vector quantity? Give a reason.' },
          { body: open(`The distance run is ${lap} m, the length of the path. The displacement is 0 m, because ${person.name} ends where ${person.he} started: there is no change in position. Distance is a scalar; displacement is a vector.\nAward scores for both values and a reason.`), prompt: `What is ${person.name}'s distance and what is ${person.his} displacement after one lap? Explain the difference.` },
          { body: open(`The rule is about how far the runner covers, so it uses distance, not displacement. ${friend.name} is wrong to use the displacement of 0 m.\nDistance in training = ${laps} × ${lap} = ${fmt(run)} m.\nTarget = ${fmt(target)} m.\n${run >= target ? `${fmt(run)} ≥ ${fmt(target)}, so ${person.name} can join the team.` : `${fmt(run)} < ${fmt(target)}, so ${person.name} cannot join yet; ${person.he} needs ${fmt(target - run)} m more, which is ${(target - run) / lap} more ${(target - run) / lap === 1 ? 'lap' : 'laps'}.`}\nAward scores for choosing distance, the total distance, the comparison and a clear decision.`),
            prompt: `Should ${coach.name} let ${person.name} join the team? Give a reason based on your calculations.` },
        ] };
    }
    case 'VEC-C': {
      const [a, b, c] = [randomPoint(build), randomPoint(build), randomPoint(build)];
      if (sameVector(a, b) || sameVector(a, c) || sameVector(b, c)) return extendedAlt(build);
      const vector = (from: Point, to: Point): Vector => ({ skill: 'vector', operation: 'between-points', a: from, b: to, scalars: [1, 1] });
      const ab = add(b, a, -1); const ba: Point = [-ab[0], -ab[1]];
      const assistant = build.cast.person(); const claimRight = build.rng.chance(0.5);
      const claim = claimRight ? ba : ab;
      return { title: `Three villages near ${place}`, facts: [...a, ...b, ...c].map(Math.abs),
        situation: `A water engineer, ${person.name}, plans pipes between three villages near ${place}. On a grid map where 1 unit stands for 1 km, village A is at ${pointText(a)}, village B is at ${pointText(b)} and village C, where the borehole is, is at ${pointText(c)}. A second pipe will carry water back from village B to village A. ${person.name}'s assistant, ${assistant.name}, writes the vector for this pipe as BA = ${vectorText(claim)}. ${person.name} must decide whether to accept this vector on the plan.`,
        parts: [
          { body: task(vector(a, b)), prompt: 'Write the column vector AB.' },
          { body: task(vector(c, a)), prompt: 'Water flows from the borehole at C to village A. Write the column vector CA.' },
          { body: open(`BA = A − B = ${vectorText(ba)}. This is −AB: the same length as AB = ${vectorText(ab)} in the opposite direction.\n${assistant.name} wrote ${vectorText(claim)}.\n${claimRight ? `This equals BA, so ${person.name} should accept it.` : `This is AB, not BA; the signs are wrong. ${person.name} should not accept it and should write BA = ${vectorText(ba)}.`}\nAward scores for BA, the link with AB and a clear decision.`),
            prompt: `Should ${person.name} accept the vector that ${assistant.name} wrote for BA? Justify your answer.` },
        ] };
    }
    case 'VEC-D': {
      const base = combineTask(build, [1, 1]);
      const pairs: [number, number][] = [[2, 3], [1, build.level === 0 ? 2 : -2]];
      const tasks = pairs.map((scalars) => combineTask(build, scalars, base.a, base.b));
      const first = tasks[0] as Vector;
      const end: Point = [2 * base.a[0] + 3 * base.b[0], 2 * base.a[1] + 3 * base.b[1]];
      const home: Point = [-end[0], -end[1]];
      const vectorOf = ([m, n]: readonly number[]): Point => [(m ?? 0) * base.a[0] + (n ?? 0) * base.b[0], (m ?? 0) * base.a[1] + (n ?? 0) * base.b[1]];
      const wrongs = ([[-2, 3], [-3, -2], [2, -3]] as [number, number][]).filter((s) => !sameVector(vectorOf(s), home));
      const advice: [number, number] = build.rng.chance(0.5) || !wrongs.length ? [-2, -3] : build.rng.pick(wrongs);
      const adviceRight = sameVector(vectorOf(advice), home);
      const guide = build.cast.person();
      return { title: `A ranger's patrol near ${place}`, facts: [...base.a, ...base.b].map(Math.abs),
        situation: `${person.name} is a ranger in a national park near ${place}. On ${person.his} grid map, 1 unit stands for 1 km. ${he(person)} plans patrols using two paths: path a = ${vectorText(base.a)} and path b = ${vectorText(base.b)}. After the morning patrol, ${person.name} must walk straight back to the camp. ${guide.name}, a guide, tells ${person.him} to walk ${combineText(advice)} to get back. ${person.name} must decide whether to follow this route.`,
        parts: [
          { body: task(first), prompt: `The morning patrol is ${combineText(first.scalars)}. Write it as a single column vector.` },
          { body: task(tasks[1] as Vector), prompt: `The afternoon patrol is ${combineText(pairs[1] ?? [1, 1])}. Write it as a single column vector.` },
          { body: open(`The morning patrol ends at ${vectorText(end)} from the camp, so the way back is −(2a + 3b) = ${vectorText(home)}.\nThe guide's route ${combineText(advice)} = ${vectorText(vectorOf(advice))}.\n${adviceRight ? `The two vectors are equal, so ${person.name} should follow the guide's route.` : `The vectors are not equal, so the route would not reach the camp; ${person.name} should walk ${vectorText(home)} instead.`}\nAward scores for the return vector, the guide's vector and a clear decision.`),
            prompt: `Should ${person.name} follow the guide's route back to the camp? Justify your answer.` },
        ] };
    }
    case 'GRAPH-B': {
      const crooked = linePoints(build, false);
      const [p, q, r] = crooked.points; const d: Point = [q[0] - p[0], q[1] - p[1]];
      const s = add(p, d, build.rng.int(3, 4));
      const straight: Collinear = { skill: 'collinear', points: [p, q, s] };
      return { title: `A row of trees in ${place}`, facts: [...p, ...q, ...r, ...s].map(Math.abs),
        situation: `For a tree planting day at a school in ${place}, ${person.name} marks holes for a straight row of mango trees. On a grid plan of the compound, the holes are at P ${pointText(p)}, Q ${pointText(q)}, R ${pointText(r)} and S ${pointText(s)}.`,
        parts: [
          { body: task(crooked), prompt: 'Do the holes P, Q and R lie on one straight line? Give a reason.' },
          { body: task(straight), prompt: 'Do the holes P, Q and S lie on one straight line? Give a reason.' },
          { body: open(`The gradient of PQ is ${minus(d[1])} ÷ ${d[0]}${d[1] % d[0] === 0 ? ` = ${minus(d[1] / d[0])}` : ''}. Hole R is off the line, so it should be moved to keep the row straight; P, Q and S can stay.\nAward scores for the gradient and naming the hole to move.`), prompt: 'Find the gradient of the line through P and Q. Which hole should be moved so that the trees are in a straight row?' },
        ] };
    }
    case 'GRAPH-C': {
      const people = build.rng.int(120, 480); const water = build.rng.int(30, 180) * 5;
      const peopleAxis = build.rng.pick([15, 16, 18]); const waterAxis = build.rng.pick([10, 12, 20]);
      const visits = scaleTask(build, 'people', people, peopleAxis); const litres = scaleTask(build, 'litres', water, waterAxis);
      const v = Number(answerOf(visits)); const w = Number(answerOf(litres));
      const tallest = Number((water / w).toFixed(2));
      const sizes = [-3, -2, 2, 3].map((shift) => Math.ceil(tallest) + shift).filter((cm) => cm >= 3 && cm < waterAxis && Math.abs(cm - tallest) >= 1);
      const sheet = sizes.length ? build.rng.pick(sizes) : Math.max(3, Math.ceil(tallest) - 2);
      const fitsSheet = tallest <= sheet;
      return { title: `A health camp in ${place}`, facts: [people, water, peopleAxis, waterAxis, sheet],
        situation: `${person.name}, a village health team member in ${place}, records a five-day health camp. The busiest day had ${people} patients. The camp used at most ${water} litres of drinking water in one day. ${he(person)} will draw two bar graphs: the patients axis is ${peopleAxis} cm long and the water axis is ${waterAxis} cm long. ${person.name} also has a smaller sheet on which the water axis can be only ${sheet} cm long. ${he(person)} wants to know whether the water graph can go on the smaller sheet with the same scale.`,
        parts: [
          { body: task(visits), prompt: 'Choose a suitable scale for the patients axis: 1 cm represents how many people?' },
          { body: task(litres), prompt: 'Choose a suitable scale for the water axis: 1 cm represents how many litres?' },
          { body: open(`With 1 cm to ${v} people, the tallest patients bar is ${people} ÷ ${v} = ${String(Number((people / v).toFixed(2)))} cm. With 1 cm to ${w} litres, the tallest water bar is ${water} ÷ ${w} = ${String(tallest)} cm. Both fit on their axes.\nAward scores for using both scales correctly and checking that the bars fit.`), prompt: 'How tall will the tallest bar be on each graph? Do both bars fit?' },
          { body: open(`Tallest water bar = ${water} ÷ ${w} = ${String(tallest)} cm.\nSmaller sheet = ${sheet} cm.\n${fitsSheet ? `${String(tallest)} ≤ ${sheet}, so the water graph fits; ${person.name} can use the smaller sheet.` : `${String(tallest)} > ${sheet}, so the tallest bar would not fit; ${person.name} should use the ${waterAxis} cm axis or choose a larger step.`}\nAward scores for the height of the tallest bar, the comparison with ${sheet} cm and a clear decision.`),
            prompt: `Should ${person.name} draw the water graph on the smaller sheet with the same scale? Give a reason based on your calculations.` },
        ] };
    }
    case 'GRAPH-D': {
      const trip = TRIPS[1] as Trip;
      const stages = tripStages(build, trip, ['rest', 'move', 'rest', 'move'], [{ ask: 'average-speed', stage: 0 }]);
      const travel = (ask: Travel['ask']): Travel => ({ skill: 'travel-graph', stages, ask, stage: 0 });
      const [wait, go, stop, last] = stages as [Stage, Stage, Stage, Stage];
      const total = wait.minutes + go.minutes + stop.minutes + last.minutes;
      const shift = build.rng.int(2, 4) * 5; const rounded = 5 * Math.round(total / 5);
      const limit = build.rng.chance(0.5) && rounded - shift >= 20 ? rounded - shift : rounded + shift;
      const inTime = total <= limit;
      return { title: `Delivering milk from ${place}`, facts: [...stages.flatMap((s) => [s.minutes, s.km]).filter((value) => value > 0), limit],
        situation: `${person.name} delivers milk by bicycle from a dairy in ${place}. ${he(person)} waits ${wait.minutes} minutes while the milk cans are filled. ${he(person)} cycles ${go.km} km in ${go.minutes} minutes to a shop and stays there for ${stop.minutes} minutes. Then ${person.he} cycles ${last.km} km in ${last.minutes} minutes to a school. The school wants the milk to arrive within ${limit} minutes of the time ${person.name} reaches the dairy. ${person.name} wants to know whether ${person.he} can keep this promise without changing ${person.his} plan.`,
        parts: [
          { body: task(travel('total-distance')), prompt: 'How far does the cyclist travel altogether, in km?' },
          { body: task(travel('rest-time')), prompt: 'For how many minutes altogether is the cyclist not moving?' },
          { body: task(travel('average-speed')), prompt: 'Find the average speed for the whole trip, including the waiting time, in km/h.' },
          { body: open(`Total time = ${wait.minutes} + ${go.minutes} + ${stop.minutes} + ${last.minutes} = ${total} minutes.\nTime allowed = ${limit} minutes.\n${inTime ? `${total} ≤ ${limit}, so the milk arrives in time, with ${limit - total} minutes to spare; ${person.name} can keep the plan.` : `${total} > ${limit}, so the milk arrives ${total - limit} minutes late. ${total - limit <= stop.minutes ? `${person.name} should cut the stop at the shop by at least ${total - limit} minutes.` : `Even with no stop at the shop, the milk would be ${total - limit - stop.minutes} minutes late, so ${person.name} should ask the school for more time.`}`}\nAward scores for the total time, the comparison with ${limit} minutes and clear advice.`),
            prompt: `Advise ${person.name} whether the milk will reach the school in time. Support your advice with calculations.` },
        ] };
    }
    case 'ALG2-A': {
      const p = build.rng.int(2, 9); let q = build.rng.int(2, 9); while (q === p) q = build.rng.int(2, 9);
      const roots: [number, number] = [p, -q];
      const claims = [wrongClaim(build, roots), coefficients(roots)];
      if (build.rng.chance(0.5)) claims.reverse();
      const [b, c] = coefficients(roots);
      const [first, second] = [build.cast.person(), build.cast.person()];
      const wrong = claims.findIndex(([x, y]) => x !== b || y !== c);
      return { title: `A mathematics club in ${place}`, facts: [p, q, ...claims.flat()].map(Math.abs).filter((value) => value > 1),
        situation: `At a mathematics club in ${place}, ${person.name} asks members to expand (x − ${p})(x + ${q}). ${first.name} gets ${quadText(...(claims[0] ?? [0, 0]))} and ${second.name} gets ${quadText(...(claims[1] ?? [0, 0]))}. ${person.name} will ask the member with the correct answer to explain it on the board, and must decide which member to choose.`,
        parts: [
          { body: task({ skill: 'quadratic', operation: 'equivalent', roots, claim: claims[0] }), prompt: `Is ${first.name}'s answer equivalent to (x − ${p})(x + ${q})? Show your working.` },
          { body: task({ skill: 'quadratic', operation: 'equivalent', roots, claim: claims[1] }), prompt: `Is ${second.name}'s answer equivalent to (x − ${p})(x + ${q})? Show your working.` },
          { body: open(`(x − ${p})(x + ${q}) = x^2 + ${q}x − ${p}x − ${p * q} = ${quadText(b, c)}. ${[first, second][wrong]?.name ?? 'One member'} wrote ${quadText(...(claims[wrong] ?? [0, 0]))}. ${slip(claims[wrong] ?? [0, 0], b, c)}\n${person.name} should choose ${[first, second][1 - wrong]?.name ?? 'the other member'}, whose answer is equivalent.\nAward scores for the correct expansion, naming the mistake and a clear choice.`),
            prompt: `Which member should ${person.name} choose to explain the answer on the board? Justify your answer and state the mistake in the other answer.` },
        ] };
    }
    case 'ALG2-C': {
      const k = build.rng.int(3, 9);
      const squareRoots: [number, number] = [k, k]; const nearRoots: [number, number] = [k - 1, k + 1];
      const square = coefficients(squareRoots); const near = coefficients(nearRoots);
      const x = build.rng.int(k + 10, k + 30);
      return { title: `Pieces of cloth in ${place}`, facts: [...square, ...near].map(Math.abs),
        situation: `${person.name}, a tailor in ${place}, cuts two pieces of kitenge for table covers. Piece P has an area of ${quadText(...square)} square centimetres and piece Q has an area of ${quadText(...near)} square centimetres. A customer wants a square table cover, and ${person.name} must decide which piece to give the customer.`,
        parts: [
          { body: task({ skill: 'quadratic', operation: 'perfect-square', roots: squareRoots }), prompt: `Is ${quadText(...square)} a perfect square? If it is, write it in the form (x + a)^2.` },
          { body: task({ skill: 'quadratic', operation: 'perfect-square', roots: nearRoots }), prompt: `Is ${quadText(...near)} a perfect square? Give a reason.` },
          { body: open(`Piece P = (x − ${k})^2, a square of side (x − ${k}) cm. When x = ${x}, the side is ${x - k} cm and the area is ${(x - k) ** 2} cm². Piece Q = (x − ${k - 1})(x − ${k + 1}), which is ${x - k + 1} cm by ${x - k - 1} cm, so it is not square.\nAward scores for choosing P, the side and the area.`), prompt: `Which piece should the tailor give the customer? When x = ${x}, find the length of its side.` },
        ] };
    }
    default: throw new Error(`No Senior 2 builder for ${build.objectiveId}.`);
  }
}

/** Exam wording for distance–time items: rests are described as rests, not as "0 km". */
function shortPrompt(body: QuestionBody): string | undefined {
  if (body.kind !== 'math-task' || body.task.skill !== 'travel-graph') return undefined;
  const value = body.task;
  const stages = value.stages.map((s, i) => `stage ${i + 1}, ${s.km === 0 ? `a rest of ${s.minutes} minutes` : `${s.km} km in ${s.minutes} minutes`}`).join('; ');
  const ask = { 'stage-speed': `Find the speed in stage ${value.stage + 1}, in km/h.`, 'average-speed': 'Find the average speed for the whole journey, in km/h.', 'rest-time': 'Find the total time spent resting, in minutes.', 'total-distance': 'Find the total distance travelled, in km.' }[value.ask];
  return `A distance–time graph shows a journey in ${value.stages.length} stages: ${stages}. ${ask}`;
}

export const s2xAlgebraBuilder: TopicBuilder = { guided, extended, extendedAlt, shortPrompt };

/** Steps and common mistakes for each outcome, keyed by the outcome code such as 'MAP-A'. */
export const s2xAlgebraNotes: Record<string, SkillNote> = {
  'MAP-A': {
    steps: ['Write the members of the first set (the domain) in one oval and the second set (the codomain) in another.', 'Take each member of the domain in turn and test it against every member of the codomain using the rule.', 'Draw an arrow for each pair that fits the rule.', 'Write each arrow as an ordered pair (x, y), with the domain member first.'],
    mistakes: ['Testing only some pairs, so some arrows are missed.', 'Reversing the pair: writing (y, x) instead of (x, y).', 'Reading the rule the wrong way round, for example taking "x is a factor of y" as "y is a factor of x".'],
  },
  'VEC-A': {
    steps: ['Read the column vector: the top number moves across (right is positive) and the bottom number moves up (up is positive).', 'Add the top number to the x-coordinate.', 'Add the bottom number to the y-coordinate.', 'To find a translation vector, subtract the starting coordinates from the end coordinates.'],
    mistakes: ['Adding the top number to the y-coordinate.', 'Ignoring a negative sign, so the point moves the wrong way.', 'Subtracting the end point from the start point when finding the vector.'],
  },
  'VEC-B': {
    steps: ['Ask: does this quantity need a direction to describe it fully?', 'If it has a size only, it is a scalar.', 'If it has a size and a direction, it is a vector.', 'Give a reason that names the direction (or says there is none).'],
    mistakes: ['Calling speed a vector: speed has no direction, but velocity does.', 'Mixing up mass (a scalar, in kg) with weight (a force, a vector).', 'Mixing up distance (a scalar) with displacement (a vector).'],
  },
  'VEC-C': {
    steps: ['Write down the coordinates of A and B.', 'Across: subtract the x-coordinate of A from the x-coordinate of B.', 'Up: subtract the y-coordinate of A from the y-coordinate of B.', 'Write the two answers as a column vector, across on top.'],
    mistakes: ['Subtracting B from A, which gives the vector BA instead of AB.', 'Writing the column vector with the up number on top.', 'Losing a negative sign when subtracting a negative coordinate.'],
  },
  'VEC-D': {
    steps: ['Multiply each number in vector a by its number.', 'Multiply each number in vector b by its number.', 'Add the two top numbers, then add the two bottom numbers.', 'Write the result as one column vector.'],
    mistakes: ['Multiplying only the top number of a vector.', 'Forgetting that a minus sign in front of b changes the sign of both of its numbers.', 'Adding a top number to a bottom number.'],
  },
  'GRAPH-B': {
    steps: ['Find the gradient between the first two points: change in y ÷ change in x.', 'Find the gradient between the first and third points.', 'Compare the two gradients.', 'If they are equal, the points lie on one straight line; if not, they do not.'],
    mistakes: ['Dividing change in x by change in y.', 'Subtracting the coordinates in a different order on the top and bottom.', 'Deciding from a rough sketch without calculating.'],
  },
  'GRAPH-C': {
    steps: ['Find the largest value to be shown on the axis.', 'Divide it by the length of the axis in centimetres.', 'Choose the smallest easy step (1, 2, 5, 10, 20, 25, 50, 100, …) that is at least that big.', 'Check that the largest value fits on the axis with this scale.'],
    mistakes: ['Choosing an awkward step, such as 1 cm to 7 units, which is hard to read.', 'Choosing a scale that is too small, so the graph runs off the paper.', 'Choosing a scale that is too large, so the graph uses only a small part of the axis.'],
  },
  'GRAPH-D': {
    steps: ['Read the distance and the time for each stage of the journey.', 'A flat part of the graph is a rest: the time passes but the distance does not change.', 'Speed = distance ÷ time; change minutes to hours by dividing by 60.', 'For the average speed, divide the total distance by the total time, including rests.'],
    mistakes: ['Leaving the time in minutes when the speed is asked for in km/h.', 'Leaving out the rest time when finding the average speed.', 'Finding the average speed by averaging the stage speeds.'],
  },
  'ALG2-A': {
    steps: ['Expand the brackets: multiply each term in the first bracket by each term in the second.', 'Collect the like terms to get x^2 + bx + c.', 'Compare each term with the other expression: x^2, the x term and the number term.', 'They are equivalent only if every term matches.'],
    mistakes: ['Forgetting the middle term, for example writing (x + 3)(x − 2) = x^2 − 6.', 'Making a sign slip when multiplying two negative numbers.', 'Checking with one value of x only, which does not prove two expressions are equivalent.'],
  },
  'ALG2-C': {
    steps: ['Write the expression as x^2 + bx + c.', 'Halve the middle coefficient b.', 'Square the half and compare it with the number term c.', 'If they are equal, write the expression as (x + half of b)^2; otherwise it is not a perfect square.'],
    mistakes: ['Thinking any expression whose number term is a square number is a perfect square.', 'Losing the sign: x^2 − 10x + 25 is (x − 5)^2, not (x + 5)^2.', 'Doubling instead of halving the middle coefficient.'],
  },
};
