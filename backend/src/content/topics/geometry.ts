import { bearingDegrees, linearEquationText, type MathTask } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

const task = (value: MathTask): QuestionBody => ({ kind: 'math-task', task: value });
const point = (value: readonly number[]) => `(${value.join(', ')})`;
const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
const DIRECTION_NAMES = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' } as const;
const MIRRORS = { 'reflect-x': 'the x-axis', 'reflect-y': 'the y-axis', 'reflect-diagonal': 'the line y = x' } as const;
/** A round limit clearly above or below `value` (by a tenth of it, and at least 2), so a decision never rests on rounding. */
function clearTarget(value: number, above: boolean, step = 1): number {
  const gap = Math.max(2, Math.ceil(Math.abs(value) / 10));
  const below = Math.floor((value - gap) / step) * step;
  return above || below < Math.max(step, 2) ? Math.ceil((value + gap) / step) * step : below;
}
const BEARING = 'A bearing is an angle measured clockwise from north. A bearing is always written with three figures, such as 045°.';

function gridPoint(build: Build): [number, number] {
  const range = [4, 6, 7][build.level] ?? 6;
  const value = () => { let n = 0; while (n === 0) n = build.rng.int(-range, range); return n; };
  return build.level === 0 ? [Math.abs(value()), Math.abs(value())] : [value(), value()];
}
function linePoints(build: Build): { first: [number, number]; second: [number, number]; slope: number; intercept: number } {
  for (let attempt = 0; attempt < 40; attempt++) {
    const slope = build.rng.pick(build.level === 0 ? [1, 2] : [1, 2, 3, -1, -2]);
    const intercept = build.rng.int(-3, 3);
    const x1 = build.rng.int(-3, -1); const x2 = build.rng.int(1, 3);
    const first: [number, number] = [x1, slope * x1 + intercept]; const second: [number, number] = [x2, slope * x2 + intercept];
    if ([...first, ...second].every((value) => Math.abs(value) <= 8)) return { first, second, slope, intercept };
  }
  return { first: [-1, -1], second: [2, 5], slope: 2, intercept: 1 };
}
function triangleAngles(build: Build): [number, number] {
  const first = build.rng.int(3, [9, 11, 13][build.level] ?? 11) * 5 + (build.level === 2 ? build.rng.int(0, 4) : 0);
  const second = build.rng.int(4, Math.max(5, Math.floor((170 - first) / 5))) * 5 - (build.level === 2 ? build.rng.int(0, 3) : 0);
  return first + second < 175 ? [first, second] : [50, 60];
}

type Setting = (person: Character, place: string) => string;
/** Ten grid plans. Each names what the plan shows and what point P marks. */
const GRID_PLANS: readonly { plan: Setting; feature: string }[] = [
  { plan: (p, place) => `${p.name} is drawing a plan of a school compound in ${place} on a grid.`, feature: 'the flagpole' },
  { plan: (p, place) => `${p.name} is drawing a plan of a market in ${place} on a grid.`, feature: 'the new water tap' },
  { plan: (p, place) => `${p.name} is mapping a farm near ${place} on a grid.`, feature: 'the borehole' },
  { plan: (p, place) => `${p.name} is drawing a seating plan for a hall in ${place} on a grid.`, feature: 'the head teacher’s chair' },
  { plan: (p, place) => `${p.name} is drawing a plan of a health centre in ${place} on a grid.`, feature: 'the main gate' },
  { plan: (p, place) => `${p.name} is designing a football pitch for a school in ${place} on a grid.`, feature: 'the centre spot' },
  { plan: (p, place) => `${p.name} is drawing a map of a taxi park in ${place} on a grid.`, feature: 'the ticket office' },
  { plan: (p, place) => `${p.name} is planning a tree nursery near ${place} on a grid.`, feature: 'the water tank' },
  { plan: (p, place) => `${p.name} is drawing a plan of a church compound in ${place} on a grid.`, feature: 'the bell tower' },
  { plan: (p, place) => `${p.name} is drawing a plan of a fish landing site near ${place} on a grid.`, feature: 'the cold room' },
];
/** Ten symmetrical designs for reflection. */
const MIRROR_DESIGNS: readonly { design: Setting; object: string }[] = [
  { design: (p, place) => `${p.name} is designing a garden for a hotel in ${place}.`, object: 'a flower bed' },
  { design: (p, place) => `${p.name} is designing a kitenge pattern at a tailoring shop in ${place}.`, object: 'a star shape' },
  { design: (p, place) => `${p.name} is painting a school badge for a school in ${place}.`, object: 'a small shield' },
  { design: (p, place) => `${p.name} is planning the front of a new church in ${place}.`, object: 'a window' },
  { design: (p, place) => `${p.name} is weaving a basket pattern in ${place}.`, object: 'a coloured square' },
  { design: (p, place) => `${p.name} is laying tiles in a hotel lobby in ${place}.`, object: 'a dark tile' },
  { design: (p, place) => `${p.name} is designing a signboard for a shop in ${place}.`, object: 'a light' },
  { design: (p, place) => `${p.name} is arranging the mirrors in a hair salon in ${place}.`, object: 'a chair' },
  { design: (p, place) => `${p.name} is drawing a butterfly for a science poster in ${place}.`, object: 'a spot on one wing' },
  { design: (p, place) => `${p.name} is planning the plots on a farm near ${place}.`, object: 'a fruit tree' },
];
/** Ten journeys that start facing a direction from a fixed point. */
const JOURNEYS: readonly ((p: Character, place: string, direction: string) => string)[] = [
  (p, place, d) => `${p.name} rides a boda boda from the stage in ${place}. ${capitalise(p.he)} travels ${d} to deliver a parcel.`,
  (p, place, d) => `${p.name} walks from the school gate in ${place} towards the market, which is to the ${d}.`,
  (p, place, d) => `A fishing boat leaves the landing site near ${place} and sails ${d}. ${p.name} records the direction.`,
  (p, place, d) => `${p.name} is a scout at a camp near ${place}. The next checkpoint is ${d} of the camp.`,
  (p, place, d) => `${p.name} flies a small plane from the airstrip at ${place}. The pilot is told to fly ${d}.`,
  (p, place, d) => `${p.name} is a surveyor in ${place}. A new borehole is ${d} of the health centre.`,
  (p, place, d) => `${p.name} drives a lorry from the depot in ${place}. The next drop-off is to the ${d}.`,
  (p, place, d) => `${p.name} takes cattle from the kraal near ${place} to graze ${d} of the kraal.`,
  (p, place, d) => `${p.name} cycles from home in ${place} to visit a friend who lives to the ${d}.`,
  (p, place, d) => `A ranger in a park near ${place}, ${p.name}, spots elephants to the ${d} of the camp.`,
];
/** Ten triangles in everyday things. */
const TRIANGLES: readonly ((p: Character, place: string) => string)[] = [
  (p, place) => `${p.name} is a carpenter in ${place}. ${capitalise(p.he)} makes a triangular frame for the roof of a classroom.`,
  (p, place) => `${p.name} cuts a triangular piece of cloth for a flag at a school in ${place}.`,
  (p, place) => `${p.name} builds a triangular support for a water tank in ${place}.`,
  (p, place) => `${p.name} marks out a triangular flower bed in a garden in ${place}.`,
  (p, place) => `${p.name} draws a triangular road sign for a road in ${place}.`,
  (p, place) => `${p.name} is a welder in ${place} making a triangular bracket for a shelf.`,
  (p, place) => `${p.name} makes a triangular kite for a children's day in ${place}.`,
  (p, place) => `${p.name} measures a triangular plot of land near ${place}.`,
  (p, place) => `${p.name} props a ladder against a wall in ${place}; the ladder, wall and ground make a triangle.`,
  (p, place) => `${p.name} designs a triangular roof for a bus shelter in ${place}.`,
];
/** Ten straight features drawn on a grid plan. */
const STRAIGHT_LINES: readonly ((p: Character, place: string) => string)[] = [
  (p, place) => `${p.name} is planning a straight path across a farm near ${place}.`,
  (p, place) => `${p.name} is drawing a straight water pipe on a plan of ${place}.`,
  (p, place) => `${p.name} is planning a straight fence across a school field in ${place}.`,
  (p, place) => `${p.name} is drawing a straight power line on a map of ${place}.`,
  (p, place) => `${p.name} is marking a straight running track at a stadium in ${place}.`,
  (p, place) => `${p.name} is planning a straight drainage channel in ${place}.`,
  (p, place) => `${p.name} is drawing a straight road on a town plan of ${place}.`,
  (p, place) => `${p.name} is laying a straight row of paving stones in ${place}.`,
  (p, place) => `${p.name} is planning a straight irrigation channel on a farm near ${place}.`,
  (p, place) => `${p.name} is drawing the straight edge of a new car park in ${place}.`,
];

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'coordinate-point': {
      const at = gridPoint(build);
      if (build.definition.topicId === 'reflection') {
        const operation = (['reflect-x', 'reflect-y', 'reflect-diagonal'] as const)[index % (build.level === 0 ? 2 : 3)] ?? 'reflect-x';
        const { design, object } = pickFrame(build, 'reflection', MIRROR_DESIGNS);
        return { body: task({ skill: 'coordinate-point', point: at, operation }), story: `${design(person, place)} The design is drawn on a grid, and ${object} is at point P. The design must be symmetrical about ${MIRRORS[operation]}, which acts as a mirror line. Each point and its image are the same distance from the mirror line. Find the coordinates of the image of P.` };
      }
      const operation = index % 2 === 0 ? 'read' : 'plot';
      const { plan, feature } = pickFrame(build, 'grid-plan', GRID_PLANS);
      return { body: task({ skill: 'coordinate-point', point: at, operation }), story: operation === 'read'
        ? `${plan(person, place)} Each small square is one unit. Point P marks ${feature}. Write down the coordinates of P. Write the x-coordinate, across, first and the y-coordinate, up or down, second.`
        : `${plan(person, place)} ${capitalise(feature)} will be at the point ${point(at)}. Start at the origin, where the axes cross. Move across for the x-coordinate, then up or down for the y-coordinate. Plot the point and label it P.` };
    }
    case 'bearing': {
      const direction = DIRECTIONS[(index + build.rng.int(0, 7)) % 8] ?? 'E';
      return { body: task({ skill: 'bearing', direction }), story: `${pickFrame(build, 'bearing', JOURNEYS)(person, place, DIRECTION_NAMES[direction])} ${BEARING} What is the bearing of this direction?` };
    }
    case 'missing-angle': {
      const [first, second] = triangleAngles(build);
      return { body: task({ skill: 'missing-angle', first, second }), story: `${pickFrame(build, 'triangle', TRIANGLES)(person, place)} Two of its angles measure ${first}° and ${second}°. The three angles inside any triangle add up to 180°. Find the size of the third angle.` };
    }
    case 'line-equation': {
      const { first, second } = linePoints(build);
      return { body: task({ skill: 'line-equation', first, second }), story: `${pickFrame(build, 'line', STRAIGHT_LINES)(person, place)} On the grid plan, it passes through A ${point(first)} and B ${point(second)}. The equation of a straight line can be written as y = mx + c. Here m is the gradient, which tells how steep the line is, and c is where the line crosses the y-axis. Find the equation of the line.` };
    }
    default: throw new Error(`No geometry builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'coordinate-point': {
      const lamp = gridPoint(build);
      if (build.definition.topicId === 'reflection') {
        const [x, y] = lamp;
        const span = 2 * Math.abs(x); const cable = clearTarget(span, build.rng.chance(0.5));
        return { title: `A symmetrical garden in ${place}`, facts: [...lamp.map(Math.abs), 1, cable],
          situation: `${person.name} is designing a garden for a hotel in ${place}. The plan is drawn on a grid, and each square stands for 1 metre. A lamp stands at P ${point(lamp)}. The owner wants the garden to be symmetrical, so more lamps will be placed as mirror images of P. The electrician has one cable ${cable} metres long to join two of the new lamps in a straight line. The owner wants to know whether the cable is long enough.`,
          parts: [
            { body: task({ skill: 'coordinate-point', point: lamp, operation: 'reflect-x' }), prompt: 'A second lamp is the image of P after a reflection in the x-axis. Write down its coordinates.' },
            { body: task({ skill: 'coordinate-point', point: lamp, operation: 'reflect-y' }), prompt: 'A third lamp is the image of P after a reflection in the y-axis. Write down its coordinates.' },
            { body: { kind: 'open', assessmentGuide: `Reflect P ${point(lamp)} in the x-axis: (${x}, ${-y}). Then reflect that image in the y-axis: (${-x}, ${-y}).\nThe fourth lamp is at (${-x}, ${-y}).\nBoth coordinates change sign. This is the same as a half turn (rotation of 180°) about the origin. Award scores for each reflection and a correct description.` },
              prompt: 'A fourth lamp is placed by reflecting the second lamp in the y-axis. Where is the fourth lamp? Describe how its position is related to P.' },
            { body: { kind: 'open', assessmentGuide: `Second lamp (${x}, ${-y}); fourth lamp (${-x}, ${-y}). They have the same y-coordinate, so the distance is across only.\nDistance = ${Math.abs(x)} + ${Math.abs(x)} = ${span} squares = ${span} metres.\n${cable >= span ? `${cable} ≥ ${span}, so the cable is long enough, with ${cable - span} metres to spare.` : `${cable} < ${span}, so the cable is ${span - cable} metres too short. The electrician should buy a longer cable.`}\nAward scores for the distance in metres, the comparison with ${cable} and the advice.` },
              prompt: 'The cable will join the second lamp and the fourth lamp. Is the cable long enough? Advise the electrician, with calculations.' },
          ] };
      }
      let tank = gridPoint(build);
      while (tank[0] === lamp[0] && tank[1] === lamp[1]) tank = gridPoint(build);
      const dx = tank[0] - lamp[0]; const dy = tank[1] - lamp[1];
      const length = (Math.abs(dx) + Math.abs(dy)) * 10; const pipe = clearTarget(length, build.rng.chance(0.5), 10);
      return { title: `Planning a health centre in ${place}`, facts: [...tank.map(Math.abs), 10, pipe],
        situation: `${person.name} draws a plan of a new health centre in ${place} on a grid. Each small square is 10 metres. The gate is marked P on the grid in part (a). The builders will put the water tank at the point ${point(tank)}. A water pipe will be laid from the gate to the tank along the grid lines. The builders have ${pipe} metres of pipe and must decide whether to buy more.`,
        parts: [
          { body: task({ skill: 'coordinate-point', point: lamp, operation: 'read' }), prompt: 'Write down the coordinates of the gate, P.' },
          { body: task({ skill: 'coordinate-point', point: tank, operation: 'plot' }), prompt: `On the grid in part (b), plot the water tank. Label it P.` },
          { body: { kind: 'open', assessmentGuide: `Gate ${point(lamp)}; tank ${point(tank)}.\nAcross: ${tank[0]} − (${lamp[0]}) = ${dx} units, so ${Math.abs(dx)} ${dx >= 0 ? 'to the right' : 'to the left'} = ${Math.abs(dx) * 10} metres.\nUp or down: ${tank[1]} − (${lamp[1]}) = ${dy} units, so ${Math.abs(dy)} ${dy >= 0 ? 'up' : 'down'} = ${Math.abs(dy) * 10} metres.\nAccept the moves in either order.` },
            prompt: 'Describe how a worker can walk from the gate to the water tank, moving only along the grid lines. Give the distances in metres.' },
          { body: { kind: 'open', assessmentGuide: `Pipe needed = ${Math.abs(dx) * 10} + ${Math.abs(dy) * 10} = ${length} metres.\n${pipe >= length ? `${pipe} ≥ ${length}, so the pipe is enough, with ${pipe - length} metres to spare. No more pipe is needed.` : `${pipe} < ${length}, so the builders should buy ${length - pipe} metres more pipe.`}\nAward scores for the total length in metres, the comparison with ${pipe} and the advice.` },
            prompt: 'Should the builders buy more pipe? Give a reason based on your calculations.' },
        ] };
    }
    case 'bearing': {
      const picks = new Set<typeof DIRECTIONS[number]>();
      while (picks.size < 3) picks.add(build.rng.pick(DIRECTIONS));
      const [market, school, clinic] = [...picks] as [typeof DIRECTIONS[number], typeof DIRECTIONS[number], typeof DIRECTIONS[number]];
      const back = (bearingDegrees(market) + 180) % 360;
      const three = (value: number) => `${String(value).padStart(3, '0')}°`;
      const call = bearingDegrees(clinic);
      return { title: `Boda boda trips in ${place}`, facts: [call],
        situation: `${person.name} is a boda boda rider at a stage in ${place}. From the stage, the market is to the ${DIRECTION_NAMES[market]}, the school is to the ${DIRECTION_NAMES[school]} and the clinic is to the ${DIRECTION_NAMES[clinic]}. ${BEARING} Later, a customer phones and asks ${person.name} to collect a parcel from the place that is on a bearing of ${three(call)} from the stage. ${person.name} must decide where to ride.`,
        parts: [
          { body: task({ skill: 'bearing', direction: market }), prompt: 'Find the bearing of the market from the stage.' },
          { body: task({ skill: 'bearing', direction: school }), prompt: 'Find the bearing of the school from the stage.' },
          { body: { kind: 'open', assessmentGuide: `Bearing of the market from the stage: ${three(bearingDegrees(market))}.\nThe return journey points the opposite way, so add or subtract 180°.\n${bearingDegrees(market)}° ${bearingDegrees(market) < 180 ? '+' : '−'} 180° = ${three(back)}.\nAward scores for the reason, the calculation and three figures.` },
            prompt: `After a delivery, ${person.name} rides from the market back to the stage. Find the bearing of the stage from the market. Explain your answer.` },
          { body: { kind: 'open', assessmentGuide: `Market: ${three(bearingDegrees(market))}. School: ${three(bearingDegrees(school))}. Clinic (${DIRECTION_NAMES[clinic]}): ${three(call)}.\nOnly the clinic is on a bearing of ${three(call)}, so ${person.name} should ride to the clinic.\nAward scores for finding the bearing of the clinic, ruling out the market and the school, and the decision.` },
            prompt: `Which place should ${person.name} ride to for the parcel? Justify your answer.` },
        ] };
    }
    case 'missing-angle': {
      const apex = build.rng.int(4, 14) * 5 + (build.level === 2 ? 2 : 0);
      const base = (180 - apex) / 2;
      const [c, d] = triangleAngles(build);
      const isosceles = Number.isInteger(base);
      const [a, b] = isosceles ? [apex, base] : [apex, 180 - apex - 70];
      const third = 180 - a - b; const r = 180 - c - d;
      const equalPair = (angles: number[]) => angles.find((angle, index) => angles.indexOf(angle) !== index);
      const [abc, pqr] = [equalPair([a, b, third]), equalPair([c, d, r])];
      const describe = (name: string, angles: number[], equal: number | undefined) => `Triangle ${name} has angles ${angles.map((angle) => `${angle}°`).join(', ')}. ${equal === undefined ? 'No two angles are equal, so it is not isosceles.' : `Two angles are equal (${equal}°), so it is isosceles: the sides opposite the equal angles are equal.`}`;
      const choice = abc !== undefined && pqr !== undefined ? 'Either frame can be used, because both are isosceles.'
        : abc !== undefined ? `${person.name} should use frame ABC.` : pqr !== undefined ? `${person.name} should use frame PQR.` : `Neither frame is isosceles, so ${person.name} should make a new frame for the middle of the roof.`;
      return { title: `A roof truss in ${place}`, facts: [a, b, c, d],
        situation: `${person.name} is a carpenter in ${place}. ${capitalise(person.he)} is making two triangular frames for the roof of a new classroom. In triangle ABC, angle A is ${a}° and angle B is ${b}°. In triangle PQR, angle P is ${c}° and angle Q is ${d}°. The frame for the middle of the roof must be an isosceles triangle, so that both sides of the roof slope equally. ${person.name} must decide which frame to use there.`,
        parts: [
          { body: task({ skill: 'missing-angle', first: a, second: b }), prompt: 'Find angle C in triangle ABC.' },
          { body: task({ skill: 'missing-angle', first: c, second: d }), prompt: 'Find angle R in triangle PQR.' },
          { body: { kind: 'open', assessmentGuide: `${describe('ABC', [a, b, third], abc)}\n${describe('PQR', [c, d, r], pqr)}\n${choice}\nAward scores for using the angles from parts (a) and (b), a correct reason for each triangle and the decision.` },
            prompt: `Which frame should ${person.name} use for the middle of the roof? Justify your answer.` },
        ] };
    }
    case 'line-equation': {
      const road = linePoints(build); let path = linePoints(build);
      for (let attempt = 0; attempt < 20 && path.slope === road.slope && path.intercept === road.intercept; attempt++) path = linePoints(build);
      const market: [number, number] = build.rng.chance(0.5) ? [road.second[0] + 1, road.slope * (road.second[0] + 1) + road.intercept] : [road.second[0] + 1, road.slope * (road.second[0] + 1) + road.intercept + 1];
      const onRoad = market[1] === road.slope * market[0] + road.intercept;
      const facts = [...road.first, ...road.second, ...path.first, ...path.second].map(Math.abs);
      return { title: `Roads on a map of ${place}`, facts,
        situation: `A map of part of ${place} is drawn on a grid. A new road passes through the school at A ${point(road.first)} and the health centre at B ${point(road.second)}. The market is at M ${point(market)}. A footpath passes through C ${point(path.first)} and D ${point(path.second)}. If the road passes through the market, the traders there must move before building starts. ${person.name}, the town clerk, must decide whether to tell the traders to move.`,
        parts: [
          { body: task({ skill: 'line-equation', first: road.first, second: road.second }), prompt: 'Find the equation of the road.' },
          { body: task({ skill: 'line-equation', first: path.first, second: path.second }), prompt: 'Find the equation of the footpath.' },
          { body: { kind: 'open', assessmentGuide: `Road: ${linearEquationText(road.slope, road.intercept)}.\nSubstitute x = ${market[0]}: y = ${road.slope} × ${market[0]} + (${road.intercept}) = ${road.slope * market[0] + road.intercept}.\nThe market has y = ${market[1]}, so the road ${onRoad ? 'passes' : 'does not pass'} through the market.\n${onRoad ? `${person.name} should tell the traders to move.` : 'The traders do not need to move.'}\nAward scores for substitution, the comparison and the decision.` },
            prompt: `Should ${person.name} tell the traders at the market to move? Justify your answer using the equation of the road.` },
        ] };
    }
    default: throw new Error(`No geometry builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

/** A second extended scenario per skill, so two extended items never share a setting. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (build.definition.skill) {
    case 'coordinate-point': {
      if (build.definition.topicId === 'reflection') {
        let sun = gridPoint(build);
        while (sun[0] === sun[1]) sun = gridPoint(build);
        const [x, y] = sun;
        const second = build.level === 0 ? 'reflect-x' : 'reflect-diagonal';
        const apart = 2 * Math.abs(x); const board = clearTarget(apart, build.rng.chance(0.5));
        return { title: `A wall painting at a health centre in ${place}`, facts: [...sun.map(Math.abs), 1, board],
          situation: `${person.name} is painting a picture on the wall of the children’s ward at a health centre in ${place}. ${capitalise(person.he)} draws the picture on a grid first. Each square on the grid stands for 1 metre of wall. A yellow sun is painted at P ${point(sun)}. The nurses want the picture to look balanced, so ${person.name} will paint more suns as mirror images of P. The nurses also want to hang a row of children’s drawings, ${board} metres long, on the wall between the first sun and the second sun. They must decide whether the row will fit.`,
          parts: [
            { body: task({ skill: 'coordinate-point', point: sun, operation: 'reflect-y' }), prompt: 'A second sun is the image of P after a reflection in the y-axis. Write down its coordinates.' },
            { body: task({ skill: 'coordinate-point', point: sun, operation: second }), prompt: `A third sun is the image of P after a reflection in ${MIRRORS[second]}. Write down its coordinates.` },
            { body: { kind: 'open', assessmentGuide: `P ${point(sun)} is ${Math.abs(x)} ${Math.abs(x) === 1 ? 'unit' : 'units'} from the y-axis.\nIts image (${-x}, ${y}) is also ${Math.abs(x)} ${Math.abs(x) === 1 ? 'unit' : 'units'} from the y-axis, on the other side.\nDistance apart = ${Math.abs(x)} + ${Math.abs(x)} = ${2 * Math.abs(x)} units = ${2 * Math.abs(x)} metres.\nThe y-coordinate (${y}) does not change, so the two suns are at the same height.\nAward scores for the equal distances, the total distance in metres and the reason about height.` },
              prompt: 'How far apart, in metres, are the first sun and the second sun on the wall? Explain why they are at the same height.' },
            { body: { kind: 'open', assessmentGuide: `Space between the first and second suns (part (c)): ${apart} metres. Row of drawings: ${board} metres.\n${board <= apart ? `${board} ≤ ${apart}, so the row of drawings fits, with ${apart - board} metres to spare.` : `${board} > ${apart}, so the row is ${board - apart} metres too long. The nurses should take some drawings out or hang the row somewhere else.`}\nAward scores for using the answer to part (c), the comparison with ${board} and the advice.` },
              prompt: 'Will the row of drawings fit between the first sun and the second sun? Advise the nurses, giving a reason based on your calculations.' },
          ] };
      }
      const borehole = gridPoint(build);
      let dip = gridPoint(build);
      while (dip[0] === borehole[0] && dip[1] === borehole[1]) dip = gridPoint(build);
      const [bx, by] = dip;
      const roll = clearTarget(Math.abs(bx) * 5, build.rng.chance(0.5), 5);
      return { title: `A farm map near ${place}`, facts: [...dip.map(Math.abs), 5, roll],
        situation: `${person.name} keeps cattle on a farm near ${place}. ${capitalise(person.he)} draws a map of the farm on a grid so that workers can find things. Each square on the grid is 5 metres. The borehole is marked P on the grid in part (a). A new cattle dip will be built at the point ${point(dip)}. The farm fence runs along the y-axis. ${person.name} has a roll of water pipe ${roll} metres long and must decide whether to buy more pipe.`,
        parts: [
          { body: task({ skill: 'coordinate-point', point: borehole, operation: 'read' }), prompt: 'Write down the coordinates of the borehole, P.' },
          { body: task({ skill: 'coordinate-point', point: dip, operation: 'plot' }), prompt: 'On the grid in part (b), plot the cattle dip. Label it P.' },
          { body: { kind: 'open', assessmentGuide: `Cattle dip ${point(dip)}. The fence is the y-axis, where x = 0.\nA pipe straight across to the fence keeps the same y-coordinate, so it meets the fence at (0, ${by}).\nLength: the dip is ${Math.abs(bx)} ${Math.abs(bx) === 1 ? 'square' : 'squares'} from the y-axis. ${Math.abs(bx)} × 5 = ${Math.abs(bx) * 5} metres.\nAward scores for the meeting point and the length in metres.` },
            prompt: 'A water pipe will run straight across from the cattle dip to the fence, meeting the fence at a right angle. Write down the point where the pipe meets the fence. How long is the pipe, in metres?' },
          { body: { kind: 'open', assessmentGuide: `Pipe needed (part (c)): ${Math.abs(bx) * 5} metres. Roll: ${roll} metres.\n${roll >= Math.abs(bx) * 5 ? `${roll} ≥ ${Math.abs(bx) * 5}, so the roll is long enough, with ${roll - Math.abs(bx) * 5} metres to spare. No more pipe is needed.` : `${roll} < ${Math.abs(bx) * 5}, so the roll is ${Math.abs(bx) * 5 - roll} metres too short. ${person.name} should buy more pipe.`}\nAward scores for using the answer to part (c), the comparison with ${roll} and the advice.` },
            prompt: `Advise ${person.name} whether to buy more pipe. Support your advice with calculations.` },
        ] };
    }
    case 'bearing': {
      const school = build.rng.pick(DIRECTIONS);
      let clinic = build.rng.pick(DIRECTIONS);
      // Never opposite the school, so turning one way is always clearly shorter than the other.
      while (clinic === school || (bearingDegrees(clinic) - bearingDegrees(school) + 360) % 360 === 180) clinic = build.rng.pick(DIRECTIONS);
      const from = bearingDegrees(school); const to = bearingDegrees(clinic);
      const turn = (to - from + 360) % 360;
      const three = (value: number) => `${String(value).padStart(3, '0')}°`;
      return { title: `Water pipes from a hill tank in ${place}`, facts: [],
        situation: `${person.name} is an engineer bringing clean water to a village near ${place}. A large water tank stands on a hill. From the tank, one pipe will go to the primary school, which is to the ${DIRECTION_NAMES[school]}. Another pipe will go to the health centre, which is to the ${DIRECTION_NAMES[clinic]}. ${BEARING} ${person.name} stands at the tank facing the school. To check the pipe to the health centre, ${person.he} wants to turn through the smaller angle and must decide which way to turn.`,
        parts: [
          { body: task({ skill: 'bearing', direction: school }), prompt: 'Find the bearing of the primary school from the tank.' },
          { body: task({ skill: 'bearing', direction: clinic }), prompt: 'Find the bearing of the health centre from the tank.' },
          { body: { kind: 'open', assessmentGuide: `School: ${three(from)}. Health centre: ${three(to)}.\n${to > from ? `Turning clockwise: ${to}° − ${from}° = ${turn}°.` : `Turning clockwise past north: (360° − ${from}°) + ${to}° = ${360 - from}° + ${to}° = ${turn}°.`}\nThe engineer turns through ${turn}°.\nAward scores for both bearings, the clockwise calculation and the final angle.` },
            prompt: `If ${person.name} turns clockwise from facing the school until ${person.he} faces the health centre, through what angle does ${person.he} turn? Show your working.` },
          { body: { kind: 'open', assessmentGuide: `Clockwise turn (part (c)): ${turn}°. Anticlockwise turn = 360° − ${turn}° = ${360 - turn}°.\n${turn < 180 ? `${turn}° < ${360 - turn}°, so ${person.name} should turn clockwise.` : `${360 - turn}° < ${turn}°, so ${person.name} should turn anticlockwise.`}\nAward scores for the anticlockwise angle, the comparison and the decision.` },
            prompt: `Should ${person.name} turn clockwise or anticlockwise to turn through the smaller angle? Justify your answer.` },
        ] };
    }
    case 'missing-angle': {
      const ground = build.rng.int(11, 16) * 5 + (build.level === 2 ? build.rng.int(1, 4) : 0);
      let top = build.rng.int(3, 7) * 5 + (build.level === 2 ? build.rng.int(1, 4) : 0);
      if (top === 90 - ground) top += 5;
      let [c, d] = triangleAngles(build);
      if (c === 90 && d === ground) [c, d] = [50, 60];
      const moved = 90 - top;
      // A safety angle at least 3° from both positions, preferably one that only one position meets.
      const options = [60, 65, 70, 75].filter((limit) => Math.abs(ground - limit) >= 3 && Math.abs(moved - limit) >= 3);
      const split = options.filter((limit) => (ground >= limit) !== (moved >= limit));
      const safe = split.length ? build.rng.pick(split) : options.length ? build.rng.pick(options) : Math.min(ground, moved) - 5;
      const verdict = (angle: number) => angle >= safe ? `${angle}° ≥ ${safe}°, so it is safe` : `${angle}° < ${safe}°, so it is not safe`;
      const advice = ground >= safe && moved >= safe ? 'Both positions are safe; either can be used.' : ground >= safe ? `${person.name} should use the first position.` : moved >= safe ? `${person.name} should use the second position.` : `Neither position is safe; ${person.name} should move the ladder closer to the wall.`;
      return { title: `Painting a church in ${place}`, facts: [90, ground, top, c, d, safe],
        situation: `${person.name} is painting the walls of a church in ${place}. ${capitalise(person.he)} leans a ladder against a wall. The wall stands at 90° to the flat ground, so the ladder, the wall and the ground make a triangle. The ladder makes an angle of ${ground}° with the ground. Later, ${person.he} moves the ladder so that the angle between the ladder and the wall is ${top}°. The church also orders a triangular banner. Two angles of the banner are ${c}° and ${d}°. A safety notice says that a ladder is safe only when it makes an angle of at least ${safe}° with the ground. ${person.name} must decide which ladder position to use.`,
        parts: [
          { body: task({ skill: 'missing-angle', first: 90, second: ground }), prompt: 'Find the angle between the ladder and the wall in the first position.' },
          { body: { kind: 'open', assessmentGuide: `The three angles of the triangle add up to 180°.\nAngle with the ground = 180° − 90° − ${top}° = ${moved}°.\nCheck: 90° + ${top}° + ${moved}° = 180°.\nAward scores for using 90° at the wall, the subtraction and the check.` },
            prompt: 'After the ladder is moved, what angle does it make with the ground? Show your working.' },
          { body: task({ skill: 'missing-angle', first: c, second: d }), prompt: 'Find the third angle of the banner.' },
          { body: { kind: 'open', assessmentGuide: `First position: ${verdict(ground)}.\nSecond position (part (b)): ${verdict(moved)}.\n${advice}\nAward scores for comparing each angle with the ground with ${safe}° and the advice.` },
            prompt: `Which position of the ladder should ${person.name} use? Justify your answer.` },
        ] };
    }
    case 'line-equation': {
      const first = linePoints(build); let second = linePoints(build);
      const wantParallel = build.rng.chance(0.5);
      for (let attempt = 0; attempt < 40; attempt++) {
        const same = second.slope === first.slope && second.intercept === first.intercept;
        if (!same && (second.slope === first.slope) === wantParallel) break;
        second = linePoints(build);
      }
      if (second.slope === first.slope && second.intercept === first.intercept) second = { first: [-1, -1], second: [2, 5], slope: 2, intercept: 1 };
      const parallel = first.slope === second.slope;
      const gradient = (line: typeof first) => `(${line.second[1]} − (${line.first[1]})) ÷ (${line.second[0]} − (${line.first[0]})) = ${line.second[1] - line.first[1]} ÷ ${line.second[0] - line.first[0]} = ${line.slope}`;
      const facts = [...first.first, ...first.second, ...second.first, ...second.second].map(Math.abs);
      return { title: `Irrigation channels on a farm near ${place}`, facts,
        situation: `${person.name} grows tomatoes and onions on a farm near ${place}. ${capitalise(person.he)} plans two straight irrigation channels to carry water from a stream. The farm is drawn on a grid. The tomato channel runs from E ${point(first.first)} to F ${point(first.second)}. The onion channel runs from G ${point(second.first)} to H ${point(second.second)}. The channels may be made longer later, but they must never meet, or the water will flood one garden. ${person.name} must decide whether to dig the channels as planned.`,
        parts: [
          { body: task({ skill: 'line-equation', first: first.first, second: first.second }), prompt: 'Find the equation of the tomato channel.' },
          { body: task({ skill: 'line-equation', first: second.first, second: second.second }), prompt: 'Find the equation of the onion channel.' },
          { body: { kind: 'open', assessmentGuide: `Tomato channel: gradient = ${gradient(first)}; ${linearEquationText(first.slope, first.intercept)}.\nOnion channel: gradient = ${gradient(second)}; ${linearEquationText(second.slope, second.intercept)}.\n${parallel ? `The gradients are equal and the lines cross the y-axis at different points, so the channels are parallel. If they are extended, they never meet.` : `The gradients are different (${first.slope} and ${second.slope}), so the lines are not parallel. If they are extended far enough, they will meet.`}\n${parallel ? `${person.name} can dig the channels as planned.` : `${person.name} should not dig the channels as planned; one channel should be changed so that the gradients are equal.`}\nAward scores for both gradients, the comparison and the advice.` },
            prompt: `Advise ${person.name} whether to dig the channels as planned. Justify your answer using the gradients.` },
        ] };
    }
    default: throw new Error(`No geometry builder for ${build.definition.skill ?? 'this skill'}.`);
  }
}

export const geometryBuilder: TopicBuilder = { guided, extended, extendedAlt };
