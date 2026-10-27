import { SOLIDS, UNIT_CHOICES, VENN_EXPRESSIONS, setRule, type MathTask } from '@somapath/shared';
import type { Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { checked, he, open, task } from '../s2-kit.ts';
import type { SkillNote } from '../topic-notes.ts';
import type { Build, ExtendedItem, GuidedItem, TopicBuilder } from '../types.ts';

/** Senior 2 outcomes: NETS-A, NETS-B, NETS-C, SET-A, SET-B, SET-D. */

type SolidProperty = Extract<MathTask, { skill: 'solid-property' }>;
type UnitChoice = Extract<MathTask, { skill: 'unit-choice' }>;
type SetList = Extract<MathTask, { skill: 'set-list' }>;
type SetOperation = Extract<MathTask, { skill: 'set-operation' }>;
type VennRegion = Extract<MathTask, { skill: 'venn-region' }>;
type Solid = SolidProperty['solid'];
type Quantity = UnitChoice['quantity'];
type Expression = VennRegion['expression'];

const SOLID_NAMES = Object.keys(SOLIDS) as Solid[];
const QUANTITY_NAMES = Object.keys(UNIT_CHOICES) as Quantity[];
const EXPRESSIONS = Object.keys(VENN_EXPRESSIONS) as Expression[];
const outcome = (build: Build) => /-T\d-(.+)$/.exec(build.objectiveId)?.[1] ?? '';
const his = (person: Character) => person.his.charAt(0).toUpperCase() + person.his.slice(1);
const signed = (value: number) => (value < 0 ? `−${-value}` : String(value));
const article = (word: string) => (/^[aeiou]/.test(word) ? `an ${word}` : `a ${word}`);
const numbersIn = (text: string) => [...new Set((text.match(/\d+/g) ?? []).map(Number))];
/** Puts a teaching sentence just before the closing question. */
const beforeLast = (story: string, hint: string) => story.replace(/([^.?!]+[.?!])$/, (last) => ` ${hint}${last}`).replace(/\s+/g, ' ').trim();

/* ---------- NETS-A: solids from their nets ---------- */

/** What happens to the pieces when the net is folded. It helps without naming the solid. */
const FOLDS: Record<Solid, string> = {
  cube: 'Every piece is the same size, so every face of the solid is the same.',
  cuboid: 'Opposite pieces are equal, so the faces come in matching pairs.',
  'triangular prism': 'The two triangles become the two ends, and the rectangles join them along the length.',
  'square-based pyramid': 'The square becomes the base, and the triangles fold up to meet at one point at the top.',
  'triangular pyramid': 'One triangle becomes the base, and the other three fold up to meet at one point.',
  cylinder: 'The rectangle rolls round to make a curved side, and the two circles close the top and the bottom.',
  cone: 'The sector rolls round to make a curved surface that comes to a point, and the circle closes the base.',
};
const NET_STORIES: readonly ((p: Character, place: string, net: string) => string)[] = [
  (p, place, net) => `In an art lesson at a school in ${place}, ${p.name} draws a net on manila paper. The net is made of ${net}. ${he(p)} cuts it out and folds it along the lines. Name the solid ${p.he} makes.`,
  (p, place, net) => `${p.name} runs a small packaging business in ${place}. A customer orders a container for sweets. ${he(p)} cuts a net made of ${net} from cardboard and folds it until the edges meet. Which solid is the container?`,
  (p, place, net) => `${p.name} opens out an empty paper container from a shop in ${place} and lays it flat on a table. The flat shape is a net made of ${net}. Name the solid the container was.`,
  (p, place, net) => `For a Christmas decoration at a church in ${place}, ${p.name} folds a paper net. The pieces of the net are ${net}, joined along their edges. Name the shape of the finished decoration.`,
  (p, place, net) => `At a craft market in ${place}, ${p.name} makes paper lanterns. Each lantern starts as a net made of ${net}. Name the solid each lantern forms.`,
  (p, place, net) => `A mathematics teacher in ${place} gives ${p.name} a net made of ${net}. Before folding it, ${p.name} must say which solid it will make. Name the solid.`,
  (p, place, net) => `${p.name} designs a gift box for a bakery in ${place}. The design on the cardboard sheet is a net made of ${net}. Which solid will the gift box be?`,
];
function netGuided(build: Build): GuidedItem {
  const solid = pickFrame(build, 'net-solid', SOLID_NAMES);
  const value: SolidProperty = { skill: 'solid-property', solid, ask: 'name-from-net' };
  const story = pickFrame(build, 'net-story', NET_STORIES)(build.cast.person(), build.cast.place(), SOLIDS[solid].net);
  return { body: task(value), story: beforeLast(story.replace(/^([^.]+\.) /, "$1 A net is a flat shape that folds up to make a solid. "), `${FOLDS[solid]} `) };
}
/** Three different nets for one situation. */
function threeSolids(build: Build): [Solid, Solid, Solid] {
  const pool = [...SOLID_NAMES];
  const take = () => pool.splice(build.rng.int(0, pool.length - 1), 1)[0] ?? 'cube';
  return [take(), take(), take()];
}
const nameFromNet = (solid: Solid): SolidProperty => ({ skill: 'solid-property', solid, ask: 'name-from-net' });
function netExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const [p, q, r] = threeSolids(build);
  const situation = `${person.name} runs a packaging workshop in ${place}. Three customers order containers, and ${person.he} cuts a net from cardboard for each one. Net P is made of ${SOLIDS[p].net}. Net Q is made of ${SOLIDS[q].net}. Net R is made of ${SOLIDS[r].net}. A fourth customer wants a container that can roll along a table. ${person.name} must decide which of the three nets, if any, to use for this customer.`;
  const rolls = [p, q, r].filter((solid) => solid === 'cylinder' || solid === 'cone');
  return { title: `Containers from nets in ${place}`, situation, facts: numbersIn(situation),
    parts: [
      { body: task(nameFromNet(p)), prompt: 'Name the solid made from net P.' },
      { body: task(nameFromNet(q)), prompt: 'Name the solid made from net Q.' },
      { body: task(nameFromNet(r)), prompt: 'Name the solid made from net R.' },
      { body: open(`P is a ${p} (${SOLIDS[p].faces} faces), Q is a ${q} (${SOLIDS[q].faces} faces) and R is a ${r} (${SOLIDS[r].faces} faces).\n${rolls.length ? `The ${rolls.join(' and the ')} can roll because ${rolls.length === 1 ? 'it has' : 'they have'} a curved surface, so ${person.name} should use ${rolls.length === 1 ? 'that net' : 'either of those nets'}.` : `None of the three can roll: every face is flat. ${person.name} should not use any of these nets and should make a new net, such as one for a cylinder.`}\nAward scores for the correct choice and a reason that refers to the faces of the solid.`),
        prompt: `Which net, if any, should ${person.name} use for the fourth customer? Justify your answer.` },
    ] };
}
function netExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const [x, y] = threeSolids(build);
  const situation = `At a mathematics exhibition in ${place}, learners display flat nets. ${person.name} shows net X, made of ${SOLIDS[x].net}, and net Y, made of ${SOLIDS[y].net}. A visitor claims that 6 equal squares joined in one straight row also fold into a cube. ${person.name} must decide whether to add the visitor's net to the table of cube nets.`;
  return { title: `A nets exhibition in ${place}`, situation, facts: numbersIn(situation),
    parts: [
      { body: task(nameFromNet(x)), prompt: 'Name the solid that net X makes.' },
      { body: task(nameFromNet(y)), prompt: 'Name the solid that net Y makes.' },
      { body: open(`The visitor is wrong. When 6 squares in one row are folded, the first and fifth squares cover the same side and two sides stay open.\nSo ${person.name} should not add the visitor's net to the table of cube nets.\nA correct cube net has a row of 4 squares with one square above and one below the row (or another arrangement of 6 squares where no two squares overlap when folded).\nAward scores for saying "no", a clear reason and a correct sketch of a cube net.`),
        prompt: `Should ${person.name} add the visitor's net to the table of cube nets? Justify your answer and sketch a correct net of a cube.` },
    ] };
}

/* ---------- NETS-B: faces, edges and vertices ---------- */

const OBJECTS: Record<Solid, string> = {
  cube: 'a wooden dice', cuboid: 'a bar of laundry soap', 'triangular prism': 'a wooden door wedge', 'square-based pyramid': 'a glass paperweight',
  'triangular pyramid': 'a packet of milk', cylinder: 'a tin of paint', cone: 'a solid wooden cone',
};
const PART_MEANING: Record<Exclude<SolidProperty['ask'], 'name-from-net'>, string> = {
  faces: 'A face is a flat or curved surface of a solid.',
  edges: 'An edge is a line where two faces meet.',
  vertices: 'A vertex is a corner where edges meet; "vertices" means more than one vertex.',
};
const PROPERTY_STORIES: readonly ((p: Character, place: string, object: string, solid: string) => string)[] = [
  (p, place, object, solid) => `${p.name} works in a hardware shop in ${place}. ${he(p)} is packing ${object}. Its shape is ${article(solid)}.`,
  (p, place, object, solid) => `In a mathematics lesson in ${place}, ${p.name}'s teacher holds up ${object}. It has the shape of ${article(solid)}.`,
  (p, place, object, solid) => `${p.name} is making a card model of ${object} for a science fair in ${place}. The model is ${article(solid)}.`,
  (p, place, object, solid) => `At a workshop in ${place}, ${p.name} paints ${object} for a customer. The object is shaped like ${article(solid)}.`,
  (p, place, object, solid) => `At a stall in ${place} market, ${p.name} shows a customer ${object}. It is ${article(solid)}.`,
  (p, place, object, solid) => `${p.name} finds ${object} in the school storeroom in ${place}. ${he(p)} notes that it is ${article(solid)}.`,
  (p, place, object, solid) => `${p.name} draws ${object} for a class poster about solids in ${place}. The drawing shows ${article(solid)}.`,
];
function propertyGuided(build: Build): GuidedItem {
  const value: SolidProperty = { skill: 'solid-property', solid: pickFrame(build, 'property-solid', SOLID_NAMES), ask: build.rng.pick(['faces', 'edges', 'vertices'] as const) };
  if (value.ask === 'name-from-net') throw new Error('Unexpected net task.');
  const person = build.cast.person();
  const setting = pickFrame(build, 'property-story', PROPERTY_STORIES)(person, build.cast.place(), OBJECTS[value.solid], value.solid);
  return { body: task(value), story: `${setting} ${PART_MEANING[value.ask]} How many ${value.ask} does ${OBJECTS[value.solid].replace(/^an? /, 'the ')} have?` };
}
const POLYHEDRA = SOLID_NAMES.filter((solid) => solid !== 'cylinder' && solid !== 'cone');
function propertyExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const solid = build.rng.pick(POLYHEDRA); const models = build.rng.int(3, [5, 8, 12][build.level] ?? 8);
  const info = SOLIDS[solid];
  const needed = models * info.edges;
  const sticks = needed + build.rng.pick([-1, 1]) * build.rng.int(3, 8);
  return { title: `Stick models in ${place}`, facts: [models, sticks],
    situation: `${person.name} prepares a mathematics lesson at a school in ${place}. ${he(person)} plans to build ${models} skeleton models of ${article(solid)}. Each edge is one stick and each vertex is one small ball of clay. Afterwards, every face is covered with paper. ${person.name} has a bundle of ${sticks} sticks and plenty of clay. ${he(person)} is not sure whether the sticks are enough for all the models.`,
    parts: [
      { body: task({ skill: 'solid-property', solid, ask: 'edges' }), prompt: `How many sticks does one model need?` },
      { body: task({ skill: 'solid-property', solid, ask: 'vertices' }), prompt: 'How many balls of clay does one model need?' },
      { body: task({ skill: 'solid-property', solid, ask: 'faces' }), prompt: 'How many pieces of paper cover one model?' },
      { body: open(`One model needs ${info.edges} sticks, so ${models} models need ${models} × ${info.edges} = ${needed} sticks.\nSticks in the bundle = ${sticks}.\n${sticks >= needed ? `${sticks} ≥ ${needed}, so the sticks are enough; ${sticks - needed} will be left over.` : `${sticks} < ${needed}, so the sticks are not enough; ${person.name} should get ${needed - sticks} more sticks (or build only ${Math.floor(sticks / info.edges)} models).`}\nAward scores for the number of sticks needed, the comparison with ${sticks} and clear advice.`),
        prompt: `Advise ${person.name} whether ${sticks} sticks are enough for all ${models} models. Support your advice with calculations.` },
    ] };
}
function propertyExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const first = build.rng.pick(POLYHEDRA); const second = build.rng.pick(POLYHEDRA.filter((solid) => SOLIDS[solid].edges !== SOLIDS[first].edges));
  const [a, b] = [SOLIDS[first], SOLIDS[second]];
  const each = build.rng.int(10, [20, 30, 40][build.level] ?? 30);
  const needed = each * (a.edges + b.edges);
  const strips = needed + build.rng.pick([-1, 1]) * build.rng.int(6, 15);
  return { title: `Two packages in ${place}`, facts: [each, strips],
    situation: `A factory in ${place} makes two kinds of packages. One is ${article(first)} and the other is ${article(second)}. ${person.name}, the supervisor, puts one strip of tape along every edge of each package and a sticker on every vertex. Today the factory must pack ${each} packages of each kind. There are ${strips} strips of tape in the store. ${person.name} must decide whether to buy more tape before the work starts.`,
    parts: [
      { body: task({ skill: 'solid-property', solid: first, ask: 'edges' }), prompt: `How many edges does the ${first} have?` },
      { body: task({ skill: 'solid-property', solid: second, ask: 'edges' }), prompt: `How many edges does the ${second} have?` },
      { body: task({ skill: 'solid-property', solid: second, ask: 'vertices' }), prompt: `How many stickers does one ${second} need?` },
      { body: open(`Strips for one ${first} and one ${second} = ${a.edges} + ${b.edges} = ${a.edges + b.edges}.\nStrips for ${each} of each = ${each} × ${a.edges + b.edges} = ${needed}.\nStrips in the store = ${strips}.\n${strips >= needed ? `${strips} ≥ ${needed}, so ${person.name} need not buy more tape; ${strips - needed} strips will be left.` : `${strips} < ${needed}, so ${person.name} should buy at least ${needed - strips} more strips of tape.`}\nAward scores for the total number of strips, the comparison with ${strips} and clear advice.`),
        prompt: `Should ${person.name} buy more tape? Give a reason based on your calculations.` },
    ] };
}

/* ---------- NETS-C: units of measure ---------- */

const UNIT_KIND: Record<string, string> = {
  km: 'For length, use kilometres for long distances, metres for rooms and fields, centimetres for small objects and millimetres for very thin things.',
  m: 'For length, use kilometres for long distances, metres for rooms and fields, centimetres for small objects and millimetres for very thin things.',
  cm: 'For length, use kilometres for long distances, metres for rooms and fields, centimetres for small objects and millimetres for very thin things.',
  mm: 'For length, use kilometres for long distances, metres for rooms and fields, centimetres for small objects and millimetres for very thin things.',
  tonnes: 'For mass, use tonnes for very heavy loads, kilograms for things a person can lift, and grams for light things.',
  kg: 'For mass, use tonnes for very heavy loads, kilograms for things a person can lift, and grams for light things.',
  g: 'For mass, use tonnes for very heavy loads, kilograms for things a person can lift, and grams for light things.',
  litres: 'For liquids, use litres for large amounts and millilitres (ml) for small amounts.',
  ml: 'For liquids, use litres for large amounts and millilitres (ml) for small amounts.',
};
const AREA_HINT = 'Area is measured in square units: hectares for land, m² for floors and cm² for small flat surfaces.';
const UNIT_STORIES: readonly ((p: Character, place: string, quantity: string) => string)[] = [
  (p, place, q) => `${p.name} writes a report for a school project in ${place}. ${he(p)} needs to record ${q}. A good unit gives a number that is not too big and not too small. Which unit should ${p.he} use?`,
  (p, place, q) => `In a mathematics quiz in ${place}, ${p.name}'s team gets a card that says "${q.charAt(0).toUpperCase()}${q.slice(1)}". The team must give the most suitable unit. Which unit should they choose?`,
  (p, place, q) => `${p.name} is making a classroom poster about measuring in ${place}. Next to a picture showing ${q}, ${p.he} must write the best unit. Which unit is it?`,
  (p, place, q) => `A visitor to ${place} asks ${p.name} about ${q}. ${p.name} wants to answer in a sensible unit. Which unit is most suitable?`,
  (p, place, q) => `${p.name} reads a newspaper in ${place}. A story gives ${q}, but the unit has been torn off the page. Which unit was most likely printed?`,
  (p, place, q) => `During a lesson on measures in ${place}, ${p.name} lists things to measure. The next thing on the list is ${q}. Which unit is best for it?`,
  (p, place, q) => `${p.name} is checking a stock book at a shop in ${place}. One line records ${q}, but the unit is missing. Which unit should ${p.he} write?`,
];
function unitGuided(build: Build): GuidedItem {
  const quantity = pickFrame(build, 'unit-quantity', QUANTITY_NAMES);
  const unit = UNIT_CHOICES[quantity];
  const hint = UNIT_KIND[unit] ?? AREA_HINT;
  const story = pickFrame(build, 'unit-story', UNIT_STORIES)(build.cast.person(), build.cast.place(), quantity);
  return { body: task({ skill: 'unit-choice', quantity }), story: beforeLast(story, `${hint} `) };
}
const unitTask = (quantity: Quantity): UnitChoice => ({ skill: 'unit-choice', quantity });
function unitExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const sack = build.rng.pick([50, 90, 100, 120]); const lorry = build.rng.int(5, [10, 20, 30][build.level] ?? 20); const water = build.rng.pick([10, 20]); const syrup = build.rng.pick([5, 10, 15]);
  const situation = `${person.name} keeps the stock book for a shop and pharmacy in ${place}. Some units have been rubbed out. The book says: a lorry delivered ${lorry} ___ of sugar; one sack of maize has a mass of ${sack} ___; a jerrycan holds ${water} ___ of water; and one dose of cough syrup is ${syrup} ___. A customer reads the jerrycan line as ${water} ml. ${person.name} must decide whether to write ml on that line.`;
  return { title: `A stock book in ${place}`, situation, facts: [lorry, sack, water, syrup],
    parts: [
      { body: task(unitTask('the mass of a lorry of sugar')), prompt: 'Write the missing unit for the lorry of sugar.' },
      { body: task(unitTask('the mass of a sack of maize')), prompt: 'Write the missing unit for the sack of maize.' },
      { body: task(unitTask('a dose of cough syrup')), prompt: 'Write the missing unit for the dose of cough syrup.' },
      { body: open(`${water} ml is about ${water / 5} teaspoons, a small amount like a dose of cough syrup (${syrup} ml). That is far too little to fill a jerrycan.\nSo ${person.name} should not write ml. The unit must be litres: ${water} litres.\nAward scores for "no" and a reason that compares the size of the amount with the unit.`),
        prompt: `Should ${person.name} write ml on the jerrycan line? Justify your answer.` },
    ] };
}
function unitExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const distance = build.rng.int(4, 30); const length = build.rng.int(8, 12); const width = build.rng.int(6, length - 1); const farm = build.rng.int(2, [6, 10, 20][build.level] ?? 10);
  const floor = length * width;
  const tile = 2; const boxes = Math.ceil(floor / tile);
  const ordered = boxes + build.rng.pick([-1, 1]) * build.rng.int(3, 6);
  const situation = `A new secondary school is being built near ${place}. ${person.name}, the planning officer, writes a list without units: the school is ${distance} ___ from the town centre; each classroom is ${length} ___ long and ${width} ___ wide, so its floor has an area of ${floor} ___; and the school farm covers ${farm} ___. One box of floor tiles covers ${tile} square metres. ${person.name} has ordered ${ordered} boxes for one classroom and must decide whether to order more.`;
  return { title: `Planning a school near ${place}`, situation, facts: [distance, length, width, floor, farm, tile, ordered],
    parts: [
      { body: task(unitTask('the distance between two towns')), prompt: 'Write the unit for the distance from the town centre.' },
      { body: task(unitTask('the length of a classroom')), prompt: 'Write the unit for the length of a classroom.' },
      { body: task(unitTask('the area of a farm')), prompt: 'Write the unit for the area of the school farm.' },
      { body: open(`The floor area is ${length} m × ${width} m = ${floor} m². It is an area, so it needs a square unit.\nBoxes needed = ${floor} ÷ ${tile} = ${floor / tile}${floor % tile ? `, so ${boxes} boxes` : ''}.\nBoxes ordered = ${ordered}.\n${ordered >= boxes ? `${ordered} ≥ ${boxes}, so ${person.name} need not order more; ${ordered - boxes} ${ordered - boxes === 1 ? 'box' : 'boxes'} will be spare.` : `${ordered} < ${boxes}, so ${person.name} should order ${boxes - ordered} more boxes.`}\nAward scores for the floor area in m², the number of boxes needed and clear advice.`),
        prompt: `Advise ${person.name} whether ${ordered} boxes of tiles are enough for one classroom floor. Support your advice with calculations.` },
    ] };
}

/* ---------- SET-A: describing sets and listing members ---------- */

const propertyWords = (v: SetList) => ({ integer: v.lower < 0 ? 'integers' : 'whole numbers', even: 'even numbers', odd: 'odd numbers', prime: 'prime numbers' })[v.property];
const rangeWords = (v: SetList) => `${v.lowerClosed ? `${signed(v.lower)} or more` : `more than ${signed(v.lower)}`} and ${v.upperClosed ? `${signed(v.upper)} or less` : `less than ${signed(v.upper)}`}`;
const symbolHint = (v: SetList) => v.lowerClosed === v.upperClosed
  ? (v.lowerClosed ? 'The sign ≤ means "less than or equal to", so both end numbers are included.' : 'The sign < means "less than", so both end numbers are left out.')
  : 'The sign ≤ includes its end number, but the sign < leaves its end number out.';
const LIST_STORIES: readonly { negative: boolean; property?: SetList['property']; story: (p: Character, place: string, words: string, v: SetList) => string }[] = [
  { negative: false, story: (p, place, words) => `A football coach in ${place}, ${p.name}, gives out shirts to a new team. The shirt numbers used are the ${words}. Let A be the set of shirt numbers.` },
  { negative: false, story: (p, place, words) => `${p.name}, a librarian in ${place}, sets a reading task. Learners must read the pages whose numbers are the ${words}. Let A be the set of these page numbers.` },
  { negative: false, story: (p, place, words) => `A school hostel in ${place} has rooms numbered in order. ${p.name}, the hostel warden, inspects the rooms whose numbers are the ${words}. Let A be the set of rooms ${p.he} inspects.` },
  { negative: true, story: (p, place, words) => `In a number-line game at a school in ${place}, ${p.name} hides bottle tops on the ${words}. Let A be the set of numbers with a bottle top.` },
  { negative: true, property: 'integer', story: (p, place, words) => `${p.name} checks a cold store for fish in ${place}. The temperature readings, in whole degrees Celsius, are the ${words}. Integers are whole numbers that can be negative, zero or positive. Let A be the set of readings.` },
  { negative: true, property: 'integer', story: (p, place, words) => `${p.name}, who comes from ${place}, works in a tall building in Kampala. It has floors below the ground (negative numbers), a ground floor (0) and floors above. ${p.name} cleans the floors numbered with the ${words}. Let A be the set of these floor numbers.` },
  { negative: false, story: (p, place, words) => `${p.name} organises a youth camp in ${place}. Children whose ages in years are the ${words} join the swimming group. Let A be the set of these ages.` },
];
function listTask(build: Build, negative: boolean, property: SetList['property']): SetList {
  const width = [8, 12, 18][build.level] ?? 12;
  return checked((): SetList => {
    const lower = negative ? build.rng.int(-9, -2) : build.rng.int(property === 'integer' ? 3 : 1, 10 + 8 * build.level);
    return { skill: 'set-list', lower, upper: lower + build.rng.int(Math.ceil(width / 2) + 2, width), lowerClosed: build.rng.chance(0.5), upperClosed: build.rng.chance(0.5), property };
  });
}
function listGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'set-list-story', LIST_STORIES);
  const value = listTask(build, frame.negative && build.rng.chance(0.7), frame.property ?? build.rng.pick(['integer', 'even', 'odd', 'prime'] as const));
  const words = `${propertyWords(value)} that are ${rangeWords(value)}`;
  return { body: task(value), story: `${frame.story(build.cast.person(), build.cast.place(), words, value)} In set notation, ${setRule(value)}. ${symbolHint(value)} List the members of A.` };
}
function listExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const lower = build.rng.int(1, 8); const upper = lower + build.rng.int(12, 14 + 6 * build.level);
  const evens: SetList = { skill: 'set-list', lower, upper, lowerClosed: true, upperClosed: true, property: 'even' };
  const primes: SetList = { ...evens, property: 'prime' };
  return { title: `Membership cards in ${place}`, facts: [lower, upper],
    situation: `A youth club in ${place} gives each member a card. ${person.name} hands out cards numbered from ${lower} to ${upper}, including both. Members with even card numbers join the drama group (set D). Members with prime card numbers join the music group (set M). The two groups meet at the same time. ${person.name} must decide whether any member will have to choose between the groups.`,
    parts: [
      { body: task(evens), prompt: 'List the members of D.' },
      { body: task(primes), prompt: 'List the members of M.' },
      { body: open(`D = {x: ${lower} ≤ x ≤ ${upper}, x is an even number} and M = {x: ${lower} ≤ x ≤ ${upper}, x is a prime number}.\n${lower <= 2 ? `Only 2 is both even and prime, so D ∩ M = {2}. The member with card 2 is in both groups and must choose one of them.` : 'The only even prime number is 2, which is not on any card, so D ∩ M = { }. No member has to choose between the groups.'}\nAward scores for correct set-builder notation and the correct conclusion.`),
        prompt: 'Describe D and M in set-builder notation. Does any member have to choose between the groups? Justify your answer.' },
    ] };
}
function listExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const lower = -build.rng.int(3, 8); const upper = build.rng.int(4, 6 + 3 * build.level);
  const all: SetList = { skill: 'set-list', lower, upper, lowerClosed: false, upperClosed: true, property: 'integer' };
  const odd: SetList = { ...all, property: 'odd' };
  const count = upper - lower;
  const columns = count + build.rng.pick([-1, 1]) * build.rng.int(2, 4);
  return { title: `Night temperatures in ${place}`, facts: [Math.abs(lower), upper, columns],
    situation: `${person.name} records the night temperature in ${place} every day for a geography project. All the readings are whole numbers of degrees Celsius. They are greater than ${signed(lower)} °C and at most ${upper} °C. Let T be the set of possible readings. ${person.name} plans a bar chart with one column for each possible reading. ${his(person)} sheet of graph paper has room for ${columns} columns. ${he(person)} is not sure whether the sheet is big enough.`,
    parts: [
      { body: open(`T = {x: ${signed(lower)} < x ≤ ${upper}, x is an integer}.\nAward scores for the correct signs: < at ${signed(lower)} (not included) and ≤ at ${upper} (included).`), prompt: 'Describe T in set-builder notation.' },
      { body: task(all), prompt: 'List the members of T.' },
      { body: task(odd), prompt: 'The odd readings are set O. List the members of O.' },
      { body: open(`n(T) = ${count}: the integers from ${signed(lower + 1)} to ${upper}, including 0.\nColumns that fit = ${columns}.\n${columns >= count ? `${columns} ≥ ${count}, so the sheet is big enough; ${columns - count} ${columns - count === 1 ? 'space' : 'spaces'} will be left.` : `${columns} < ${count}, so the sheet is not big enough; ${person.name} should use a bigger sheet with room for at least ${count} columns.`}\nAward scores for n(T), the comparison with ${columns} and clear advice.`),
        prompt: `Advise ${person.name} whether the sheet has room for a column for every possible reading. Support your advice with calculations.` },
    ] };
}

/* ---------- SET-B: union, intersection and complement ---------- */

const OPERATION_ASK = {
  union: (noun: string) => `List A ∪ B, the ${noun} in A or B or both.`,
  intersection: (noun: string) => `List A ∩ B, the ${noun} in both A and B.`,
  complement: (noun: string) => `List A′, the ${noun} in U that are not in A.`,
  difference: (noun: string) => `List A ∩ B′, the ${noun} in A but not in B.`,
} as const;
const OPERATION_HINT = {
  union: 'The union joins the two sets; a number in both is written once.',
  intersection: 'The intersection keeps only the numbers that appear in both lists.',
  complement: 'The complement of A is everything in U that is left after taking out A.',
  difference: 'Start with A and remove every number that is also in B.',
} as const;
const OPERATION_STORIES: readonly { noun: string; story: (p: Character, place: string, n: number, a: string, b: string) => string }[] = [
  { noun: 'stalls', story: (p, place, n, a, b) => `A market in ${place} has ${n} stalls numbered 1 to ${n}. ${p.name}, the market manager, notes that stalls ${a} sell tomatoes and stalls ${b} sell onions. Let U be the set of stall numbers, A the tomato stalls and B the onion stalls.` },
  { noun: 'houses', story: (p, place, n, a, b) => `A street in ${place} has ${n} houses numbered 1 to ${n}. ${p.name} surveys them for the village council. Houses ${a} have solar panels and houses ${b} have a rainwater tank. Let U be the set of house numbers, A the houses with solar panels and B those with a tank.` },
  { noun: 'learners', story: (p, place, n, a, b) => `A class in ${place} has ${n} learners, numbered 1 to ${n} on the register. ${p.name}, the class teacher, sees that learners ${a} sing in the choir and learners ${b} play football. Let U be the register numbers, A the choir and B the football team.` },
  { noun: 'days', story: (p, place, n, a, b) => `${p.name} keeps a weather diary in ${place} for the first ${n} days of April. It rained on days ${a}, and the wind was strong on days ${b}. Let U be the days 1 to ${n}, A the rainy days and B the windy days.` },
  { noun: 'plots', story: (p, place, n, a, b) => `A school garden in ${place} has ${n} plots numbered 1 to ${n}. ${p.name} plants beans on plots ${a} and cabbages on plots ${b}. Let U be the plot numbers, A the bean plots and B the cabbage plots.` },
  { noun: 'riders', story: (p, place, n, a, b) => `A boda boda stage in ${place} has ${n} riders wearing jackets numbered 1 to ${n}. ${p.name}, the stage chairperson, checks that riders ${a} have a helmet and riders ${b} have a reflector jacket. Let U be the rider numbers, A those with a helmet and B those with a reflector jacket.` },
  { noun: 'seats', story: (p, place, n, a, b) => `A bus leaving ${place} has ${n} seats numbered 1 to ${n}. ${p.name}, the conductor, notes that the passengers in seats ${a} are going to the last stop and those in seats ${b} carry luggage. Let U be the seat numbers, A the seats going to the last stop and B the seats with luggage.` },
];
const listText = (values: readonly number[]) => values.join(', ').replace(/, (\d+)$/, ' and $1');
const setText = (values: readonly number[]) => `{${values.join(', ')}}`;
function subset(build: Build, n: number, size: number): number[] {
  const pool = Array.from({ length: n }, (_, i) => i + 1); const chosen: number[] = [];
  for (let i = 0; i < size; i++) chosen.push(pool.splice(build.rng.int(0, pool.length - 1), 1)[0] ?? 1);
  return chosen.sort((x, y) => x - y);
}
function operationTask(build: Build, operation: SetOperation['operation']): SetOperation {
  const [low, high] = ([[8, 10], [10, 14], [12, 18]] as const)[build.level];
  for (let attempt = 0; attempt < 60; attempt++) {
    const universal = build.rng.int(low, high);
    const a = subset(build, universal, build.rng.int(3, Math.floor(universal / 2)));
    const b = subset(build, universal, build.rng.int(3, Math.floor(universal / 2)));
    const both = a.filter((value) => b.includes(value)).length;
    if (both === 0 || both === Math.min(a.length, b.length)) continue;
    return checked((): SetOperation => ({ skill: 'set-operation', universal, a, b, operation }));
  }
  throw new Error('Could not prepare two overlapping sets.');
}
function operationGuided(build: Build): GuidedItem {
  const value = operationTask(build, build.rng.pick(['union', 'intersection', 'complement', 'difference'] as const));
  const frame = pickFrame(build, 'set-operation-story', OPERATION_STORIES);
  return { body: task(value), story: `${frame.story(build.cast.person(), build.cast.place(), value.universal, listText(value.a), listText(value.b))} ${OPERATION_HINT[value.operation]} ${OPERATION_ASK[value.operation](frame.noun)}` };
}
const operationFacts = (value: SetOperation) => [...new Set([value.universal, ...value.a, ...value.b])];
function operationExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const union = operationTask(build, 'union');
  const intersection: SetOperation = { ...union, operation: 'intersection' }; const complement: SetOperation = { ...union, operation: 'complement' };
  const onlyA = union.a.filter((x) => !union.b.includes(x)); const onlyB = union.b.filter((x) => !union.a.includes(x));
  const both = union.a.filter((x) => union.b.includes(x)); const outside = Array.from({ length: union.universal }, (_, i) => i + 1).filter((x) => !union.a.includes(x) && !union.b.includes(x));
  const offset = build.rng.int(2, 3);
  const places = outside.length - offset >= 1 && build.rng.chance(0.5) ? outside.length - offset : outside.length + offset;
  return { title: `Clubs at a school in ${place}`, facts: [...new Set([...operationFacts(union), places])],
    situation: `${person.name} is the patron of two clubs at a school in ${place}. U = {1, 2, 3, …, ${union.universal}} is the set of learners in one class, by register number. Set A = ${setText(union.a)} are the learners in the Science Club. Set B = ${setText(union.b)} are the learners in the Debate Club. Every learner who is in neither club must join the Sports Club, which has ${places} places left. ${person.name} must decide whether to ask for more places in the Sports Club.`,
    parts: [
      { body: task(union), prompt: 'List A ∪ B, the learners in at least one club.' },
      { body: task(intersection), prompt: 'List A ∩ B, the learners in both clubs.' },
      { body: task(complement), prompt: 'List A′, the learners who are not in the Science Club.' },
      { body: open(`A only: ${setText(onlyA)}; A ∩ B: ${setText(both)}; B only: ${setText(onlyB)}.\nLearners in neither club: (A ∪ B)′ = ${outside.length ? setText(outside) : '{ }'}, so n(A ∪ B)′ = ${union.universal} − ${union.universal - outside.length} = ${outside.length}.\nPlaces left = ${places}.\n${places >= outside.length ? `${places} ≥ ${outside.length}, so the places are enough and ${person.name} need not ask for more; ${places - outside.length} will be free.` : `${places} < ${outside.length}, so ${person.name} should ask for at least ${outside.length - places} more places.`}\nAward scores for (A ∪ B)′, the comparison with ${places} and clear advice.`),
        prompt: `Should ${person.name} ask for more places in the Sports Club? Give a reason based on your calculations.` },
    ] };
}
function operationExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const difference = operationTask(build, 'difference');
  const union: SetOperation = { ...difference, operation: 'union' }; const complement: SetOperation = { ...difference, operation: 'complement' };
  const neither = difference.universal - new Set([...difference.a, ...difference.b]).size;
  const offset = build.rng.int(2, 3);
  const allowed = neither - offset >= 1 && build.rng.chance(0.5) ? neither - offset : neither + offset;
  return { title: `Fish deliveries to ${place}`, facts: [...new Set([...operationFacts(difference), allowed])],
    situation: `${person.name} buys fish for a restaurant in ${place}. The trader can deliver on days 1 to ${difference.universal} of the month, so U = {1, 2, 3, …, ${difference.universal}}. Tilapia is available on the days in T = ${setText(difference.a)}. Nile perch is available on the days in N = ${setText(difference.b)}. The restaurant closes on any day with no fish, and the owner accepts at most ${allowed} closed days. ${person.name} must decide whether to look for a second fish trader.`,
    parts: [
      { body: task(difference), prompt: 'List T ∩ N′, the days with tilapia but no Nile perch.' },
      { body: task(union), prompt: 'List T ∪ N, the days when at least one kind of fish is available.' },
      { body: task(complement), prompt: 'List T′, the days with no tilapia.' },
      { body: open(`n(T ∪ N) = ${difference.universal - neither}, so n(T ∪ N)′ = ${difference.universal} − ${difference.universal - neither} = ${neither}.\nOn ${neither} ${neither === 1 ? 'day' : 'days'} the restaurant gets no fish. Closed days allowed = ${allowed}.\n${neither <= allowed ? `${neither} ≤ ${allowed}, so the restaurant stays within the limit and ${person.name} need not look for a second trader.` : `${neither} > ${allowed}, so the restaurant would close too often; ${person.name} should look for a second trader.`}\nAward scores for n(T ∪ N)′ with working, the comparison with ${allowed} and clear advice.`),
        prompt: `Should ${person.name} look for a second fish trader? Give a reason based on your calculations.` },
    ] };
}

/* ---------- SET-D: regions of a Venn diagram ---------- */

const VENN_PAIRS: readonly { who: string; a: string; b: string; intro: (p: Character, place: string) => string }[] = [
  { who: 'learners', a: 'walk to school', b: 'eat lunch at school', intro: (p, place) => `${p.name} surveys the learners in a senior two class in ${place}.` },
  { who: 'farmers', a: 'grow coffee', b: 'keep goats', intro: (p, place) => `${p.name}, an agricultural officer, visits farmers in a village near ${place}.` },
  { who: 'families', a: 'own a radio', b: 'own a bicycle', intro: (p, place) => `${p.name} collects information about the families on one street in ${place}.` },
  { who: 'traders', a: 'sell fish', b: 'sell vegetables', intro: (p, place) => `${p.name} counts the traders at the main market in ${place}.` },
  { who: 'members', a: 'play football', b: 'sing in the choir', intro: (p, place) => `${p.name} is the leader of a youth club in ${place}.` },
  { who: 'teachers', a: 'drink tea at break', b: 'read the newspaper at break', intro: (p, place) => `${p.name} watches the staffroom at a school in ${place} one morning.` },
  { who: 'passengers', a: 'speak Luganda', b: 'speak Kiswahili', intro: (p, place) => `${p.name} talks to the passengers waiting at the taxi park in ${place}.` },
];
/** The region in words, as a noun phrase about the people counted. */
const EXPRESSION_WORDS: Record<Expression, (who: string, a: string, b: string) => string> = {
  'A ∪ B': (who, a, b) => `the ${who} who ${a} or ${b} or both`,
  'A ∩ B': (who, a, b) => `the ${who} who ${a} and also ${b}`,
  "A′": (who, a) => `the ${who} who do not ${a}`,
  "B′": (who, _a, b) => `the ${who} who do not ${b}`,
  "(A ∪ B)′": (who, a, b) => `the ${who} who neither ${a} nor ${b}`,
  "A ∩ B′": (who, a, b) => `the ${who} who ${a} but do not ${b}`,
  "A′ ∩ B": (who, a, b) => `the ${who} who ${b} but do not ${a}`,
  "A′ ∪ B": (who, a, b) => `all the ${who} except those who ${a} but do not ${b}`,
  "(A ∩ B)′": (who, a, b) => `all the ${who} except those who ${a} and also ${b}`,
};
function symbolMeaning(expression: Expression): string {
  return [
    expression.includes('′') ? 'The mark ′ means "not in", so A′ is everything outside circle A.' : '',
    expression.includes('∪') ? 'The sign ∪ means "or": a region counts if it is in either set.' : '',
    expression.includes('∩') ? 'The sign ∩ means "and": a region counts only if it is in both parts.' : '',
  ].filter(Boolean).join(' ');
}
const REGION_LABELS = 'The regions are numbered 1 (A only), 2 (A ∩ B), 3 (B only) and 4 (outside both circles).';
function vennGuided(build: Build): GuidedItem {
  const expression = pickFrame(build, 'venn-expression', EXPRESSIONS);
  const pair = pickFrame(build, 'venn-pair', VENN_PAIRS);
  const value: VennRegion = { skill: 'venn-region', expression };
  return { body: task(value), story: `${pair.intro(build.cast.person(), build.cast.place())} On a Venn diagram, A is the set of ${pair.who} who ${pair.a} and B is the set who ${pair.b}. ${REGION_LABELS} ${symbolMeaning(expression)} Which regions show ${expression}, ${EXPRESSION_WORDS[expression](pair.who, pair.a, pair.b)}?` };
}
function threeExpressions(build: Build): [Expression, Expression, Expression] {
  const pool = [...EXPRESSIONS];
  const take = () => pool.splice(build.rng.int(0, pool.length - 1), 1)[0] ?? 'A ∪ B';
  return [take(), take(), take()];
}
const venn = (expression: Expression): VennRegion => ({ skill: 'venn-region', expression });
function vennExtended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const [x, y, z] = threeExpressions(build);
  const net = 'have a mosquito net'; const latrine = 'have a pit latrine';
  return { title: `A health survey in ${place}`, facts: [],
    situation: `${person.name}, a village health worker near ${place}, visits every family in the village. N is the set of families that ${net}, and L is the set of families that ${latrine}. ${person.name} draws a Venn diagram with region 1 for N only, region 2 for N ∩ L, region 3 for L only and region 4 outside both circles. ${person.name} must decide which group of families to visit first.`,
    parts: [
      { body: task(venn(x)), prompt: `Which regions make up ${x.replaceAll('A', 'N').replaceAll('B', 'L')}, ${EXPRESSION_WORDS[x]('families', 'have a mosquito net', 'have a pit latrine')}?` },
      { body: task(venn(y)), prompt: `Which regions make up ${y.replaceAll('A', 'N').replaceAll('B', 'L')}?` },
      { body: task(venn(z)), prompt: `Which regions make up ${z.replaceAll('A', 'N').replaceAll('B', 'L')}?` },
      { body: open('Region 4 is the families with no mosquito net and no pit latrine, written (N ∪ L)′.\nThese families are at most risk of malaria and of diseases spread by poor sanitation, so the health worker should visit them first.\nAward scores for a correct description in words and a sensible reason.'),
        prompt: `Describe the families in region 4 in words. Should ${person.name} visit these families first? Justify your answer.` },
    ] };
}
function vennExtendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  const scale = [1, 2, 3][build.level] ?? 2;
  const draw = () => {
    const regions = [build.rng.int(4, 12) * scale, build.rng.int(3, 9) * scale, build.rng.int(4, 12) * scale, build.rng.int(2, 7) * scale] as const;
    const [x, y] = threeExpressions(build);
    const sum = (expression: Expression) => VENN_EXPRESSIONS[expression].reduce((total, region) => total + (regions[region - 1] ?? 0), 0);
    return { regions, x, y, gap: Math.abs(sum(x) - sum(y)) };
  };
  let pick = draw();
  for (let attempt = 0; attempt < 100 && pick.gap < 2; attempt++) pick = draw();
  const { regions, x, y } = pick;
  const [r1, r2, r3, r4] = regions;
  const counts = (expression: Expression) => VENN_EXPRESSIONS[expression].map((region) => regions[region - 1] ?? 0);
  const sum = (expression: Expression) => counts(expression).reduce((total, value) => total + value, 0);
  const [xR, yR] = [x, y].map((e) => e.replaceAll('A', 'R').replaceAll('B', 'J')) as [string, string];
  const claimTrue = sum(y) > sum(x);
  return { title: `Sports day in ${place}`, facts: [r1, r2, r3, r4],
    situation: `${person.name} records which learners in a class in ${place} took part in races (set R) and in the long jump (set J) on sports day. The Venn diagram has ${r1} learners in region 1 (R only), ${r2} in region 2 (R ∩ J), ${r3} in region 3 (J only) and ${r4} in region 4 (outside both). A classmate claims that more learners are in ${yR} than in ${xR}. ${person.name} must decide whether the claim is correct.`,
    parts: [
      { body: task(venn(x)), prompt: `Which regions make up ${xR}?` },
      { body: open(`${xR} is regions ${VENN_EXPRESSIONS[x].join(', ')}: ${counts(x).join(' + ')} = ${sum(x)} learners.\nAward scores for the correct regions and the correct total.`), prompt: `How many learners are in ${xR}?` },
      { body: task(venn(y)), prompt: `Which regions make up ${yR}?` },
      { body: open(`${yR} is regions ${VENN_EXPRESSIONS[y].join(', ')}: ${counts(y).join(' + ')} = ${sum(y)} learners.\n${xR} has ${sum(x)} learners.\n${claimTrue ? `${sum(y)} > ${sum(x)}, so the claim is correct: ${yR} has ${sum(y) - sum(x)} more learners.` : `${sum(y)} < ${sum(x)}, so the claim is not correct: ${yR} has ${sum(x) - sum(y)} fewer learners than ${xR}.`}\nAward scores for the total for ${yR}, the comparison with ${sum(x)} and a clear conclusion.`),
        prompt: `How many learners are in ${yR}? Is the classmate's claim correct? Justify your answer.` },
    ] };
}

/* ---------- builder ---------- */

const BUILDERS: Record<string, { guided(build: Build): GuidedItem; extended(build: Build): ExtendedItem; extendedAlt(build: Build): ExtendedItem }> = {
  'NETS-A': { guided: netGuided, extended: netExtended, extendedAlt: netExtendedAlt },
  'NETS-B': { guided: propertyGuided, extended: propertyExtended, extendedAlt: propertyExtendedAlt },
  'NETS-C': { guided: unitGuided, extended: unitExtended, extendedAlt: unitExtendedAlt },
  'SET-A': { guided: listGuided, extended: listExtended, extendedAlt: listExtendedAlt },
  'SET-B': { guided: operationGuided, extended: operationExtended, extendedAlt: operationExtendedAlt },
  'SET-D': { guided: vennGuided, extended: vennExtended, extendedAlt: vennExtendedAlt },
};
function builderFor(build: Build) {
  const builder = BUILDERS[outcome(build)];
  if (!builder) throw new Error(`No builder for ${build.objectiveId}.`);
  return builder;
}

export const s2xSolidsSetsBuilder: TopicBuilder = {
  guided: (build) => builderFor(build).guided(build),
  extended: (build) => builderFor(build).extended(build),
  extendedAlt: (build) => builderFor(build).extendedAlt(build),
};

/** Steps and common mistakes for each outcome, keyed by the outcome code such as 'NETS-A'. */
export const s2xSolidsSetsNotes: Record<string, SkillNote> = {
  'NETS-A': {
    steps: ['Count the pieces of the net and name their shapes.', 'Picture folding the net along each line: each piece becomes one face.', 'Two equal ends joined by rectangles make a prism; a base with triangles meeting at one point makes a pyramid.', 'Name the solid.'],
    mistakes: ['Mixing up a triangular prism (2 triangles and 3 rectangles) with a triangular pyramid (4 triangles).', 'Forgetting that the curved side of a cylinder unrolls into a rectangle.'],
  },
  'NETS-B': {
    steps: ['Count the faces: the flat or curved surfaces.', 'Count the edges: the lines where two faces meet.', 'Count the vertices: the corners where edges meet.', 'For a solid with flat faces, check that faces + vertices − edges = 2.'],
    mistakes: ['Counting only the edges you can see in a drawing and missing the hidden ones.', 'Mixing up edges (lines) and vertices (corners).'],
  },
  'NETS-C': {
    steps: ['Decide what is measured: length, mass, liquid or area.', 'Think about how big or heavy the thing is.', 'Choose the unit that gives a sensible number, not too big and not too small.', 'Use square units, such as m² or hectares, for area.'],
    mistakes: ['Using a length unit such as m for an area.', 'Choosing a unit so small that the number becomes huge, such as mm for the distance between towns.'],
  },
  'SET-A': {
    steps: ['Read the range: ≤ includes the end number and < leaves it out.', 'Write all the whole numbers in the range in order.', 'Keep only the numbers with the stated property.', 'Write the members inside curly brackets, separated by commas.'],
    mistakes: ['Including an end number when the sign is <.', 'Counting 1 as a prime number.'],
  },
  'SET-B': {
    steps: ['Write U, A and B clearly.', 'For A ∪ B, list every member of A or B, and write a shared member only once.', 'For A ∩ B, list only the members in both sets.', 'For A′, list the members of U that are not in A.'],
    mistakes: ['Writing a shared member twice in a union.', 'Finding A′ without using U, the universal set.'],
  },
  'SET-D': {
    steps: ['Label the regions: 1 is A only, 2 is A ∩ B, 3 is B only and 4 is outside both circles.', 'Read the symbols: ′ means "not in", ∪ means "or" and ∩ means "and".', 'Test each region from 1 to 4 against the expression.', 'Shade every region that fits.'],
    mistakes: ['Shading only region 1 for A, when A is regions 1 and 2.', 'Forgetting region 4, outside both circles, when shading a complement.'],
  },
};
