import type { Build, IntegrationItem } from './types.ts';
import type { S2TopicKey } from './s2-notes.ts';
import { fmt } from './s2-kit.ts';

/**
 * Senior 2 Situations of Integration: original scenarios in the NCDC shape (scenario, support,
 * resources, task) with C1–C4 indicators. Expected outlines are computed from the same numbers.
 */
const COMMON = {
  interpretation: ['Identifies what the task asks for and who the work is for.', 'Picks out the correct facts from the scenario.'],
  coherence: ['Steps follow a logical order with clear working.', 'Gives a complete answer with a conclusion or advice.'],
  excellence: ['Work is neat and organised, with units, labels and a clear final answer.'],
};
const indicators = (resources: string[]): IntegrationItem['indicators'] => ({ interpretation: COMMON.interpretation, resources, coherence: COMMON.coherence, excellence: COMMON.excellence });
type Builder = (build: Build) => IntegrationItem;

export const S2_INTEGRATION: Record<S2TopicKey, Builder> = {
  mappings: (build) => {
    const place = build.cast.place(); const teacher = build.cast.person();
    const learners = ['Akello', 'Musoke', 'Nakato', 'Opio', 'Atim'];
    const clubs = ['Science', 'Debate', 'Music', 'Football'];
    const choices = learners.map(() => build.rng.pick(clubs));
    const twice = build.rng.pick(learners);
    return { title: `Club registration in ${place}`,
      scenario: `${teacher.name}, the patron of clubs at a secondary school in ${place}, wants a clear record of which learners belong to which clubs. Each learner should belong to only one club, but the register may have mistakes. The register shows: ${learners.map((name, i) => `${name} – ${choices[i]}`).join('; ')}; ${twice} – ${clubs.find((club) => club !== choices[learners.indexOf(twice)])}.`,
      support: 'A function links each member of the domain to exactly one member of the range.',
      resources: 'Knowledge of relations, arrow diagrams, domain, range and functions.',
      task: `Draw an arrow diagram for the register. State the domain and the range. Decide whether the register is a function, and advise ${teacher.name} how to correct it so that each learner has one club.`,
      guide: `Domain = {${learners.join(', ')}}. Range = the clubs that appear.\n${twice} is linked to two clubs, so the relation is not a function.\nGood advice: ${twice} must choose one club; then every learner has exactly one output and the register becomes a function.`,
      indicators: indicators(['Draws a correct arrow diagram and states the domain and range.', 'Uses the definition of a function to identify the problem.']) };
  },
  vectors: (build) => {
    const place = build.cast.place(); const guide = build.cast.person();
    const moves = [[build.rng.int(1, 4), build.rng.int(1, 3)], [build.rng.int(-3, -1), build.rng.int(1, 4)], [build.rng.int(1, 3), build.rng.int(-4, -1)]];
    const end = moves.reduce((sum, [x = 0, y = 0]) => [(sum[0] ?? 0) + x, (sum[1] ?? 0) + y], [0, 0]);
    return { title: `A treasure hunt in ${place}`,
      scenario: `${guide.name} organises a treasure hunt in a school compound in ${place}. The compound is drawn on a grid with the gate at the origin, and each clue tells the team how to move. Clue 1: ${moves[0]?.[0]} across, ${moves[0]?.[1]} up. Clue 2: ${moves[1]?.[0]} across, ${moves[1]?.[1]} up. Clue 3: ${moves[2]?.[0]} across, ${moves[2]?.[1]} up. Negative across means left; negative up means down.`,
      support: 'Write each move as a column vector, with the move across on top.',
      resources: 'Knowledge of vectors, translation and coordinates.',
      task: 'Write each clue as a column vector. Find the position of the treasure. Write a single vector that would take a team straight from the gate to the treasure.',
      guide: `Adding the vectors: (${end[0]}, ${end[1]}). The treasure is at (${end[0]}, ${end[1]}), and the single vector from the gate is ${end[0]} across, ${end[1]} up.`,
      indicators: indicators(['Writes each movement as a vector.', 'Adds vectors correctly to find the final position.']) };
  },
  graphs: (build) => {
    const place = build.cast.place(); const planner = build.cast.person();
    const fixedA = build.rng.int(2, 5) * 1000; const perA = build.rng.int(4, 7) * 100;
    const fixedB = fixedA + build.rng.int(3, 6) * 1000; const perB = perA - build.rng.int(2, 3) * 100;
    const meet = (fixedB - fixedA) / (perA - perB);
    return { title: `Choosing a water supplier in ${place}`,
      scenario: `A school in ${place} buys water in jerrycans. ${planner.name}, the bursar, has two offers and wants to know which is cheaper. Supplier A charges ${fmt(fixedA)} shillings for delivery plus ${fmt(perA)} shillings per jerrycan. Supplier B charges ${fmt(fixedB)} shillings for delivery plus ${fmt(perB)} shillings per jerrycan.`,
      support: 'For each supplier, the cost is the delivery charge plus the cost of the jerrycans.',
      resources: 'Knowledge of tables of values, plotting straight-line graphs and reading graphs.',
      task: `Make a table of costs for 0 to 40 jerrycans for each supplier. Draw both graphs on the same axes. Use the graphs to advise ${planner.name} which supplier to choose for different numbers of jerrycans.`,
      guide: `Cost A = ${fmt(fixedA)} + ${fmt(perA)}n; Cost B = ${fmt(fixedB)} + ${fmt(perB)}n.\nThe lines meet when n = ${meet % 1 === 0 ? meet : meet.toFixed(1)} jerrycans. Fewer jerrycans: A is cheaper; more: B is cheaper.\nAccept values read from accurate graphs.`,
      indicators: indicators(['Builds correct tables of values and plots both lines with a suitable scale.', 'Reads the crossing point and uses it in the advice.']) };
  },
  indices: (build) => {
    const place = build.cast.place(); const officer = build.cast.person();
    const people = build.rng.int(150, 950) * 1000; const budget = build.rng.int(12, 98) * 100_000_000;
    return { title: `A health budget for ${place}`,
      scenario: `${officer.name}, a health officer in ${place}, is preparing a poster for a community meeting about the district's health budget. The district has ${fmt(people)} people. The health budget is ${fmt(budget)} shillings.`,
      support: 'In standard form, a number between one and ten is multiplied by a power of ten.',
      resources: 'Knowledge of significant figures, standard form and the laws of indices.',
      task: 'Write the population and the budget in standard form and correct to 2 significant figures. Estimate the budget per person. Explain why rounded figures in standard form are useful on a poster.',
      guide: `Population ≈ ${(people / 10 ** Math.floor(Math.log10(people))).toPrecision(2)} × 10^${Math.floor(Math.log10(people))}. Budget ≈ ${(budget / 10 ** Math.floor(Math.log10(budget))).toPrecision(2)} × 10^${Math.floor(Math.log10(budget))} shillings.\nBudget per person ≈ ${fmt(Math.round(budget / people))} shillings.\nRounded figures are easier to read and compare.`,
      indicators: indicators(['Writes numbers correctly in standard form and to 2 significant figures.', 'Divides powers of ten correctly for the estimate.']) };
  },
  inequalities: (build) => {
    const place = build.cast.place(); const leader = build.cast.person();
    const ticket = build.rng.int(5, 12) * 1000; const bus = build.rng.int(10, 30) * 1000; const budget = bus + ticket * build.rng.int(20, 40) + build.rng.int(1, 4) * 500;
    const most = Math.floor((budget - bus) / ticket);
    return { title: `A youth trip from ${place}`,
      scenario: `${leader.name}, the leader of a youth group in ${place}, plans a trip to a national park. The group must stay within its budget. Each entry ticket costs ${fmt(ticket)} shillings. Hiring the bus costs ${fmt(bus)} shillings. The group has ${fmt(budget)} shillings.`,
      support: 'Let n stand for the number of members who go.',
      resources: 'Knowledge of forming and solving linear inequalities.',
      task: 'Write an inequality for the number of members who can go. Solve it, show the solution on a number line, and advise the leader how many members can go and how much money will be left.',
      guide: `${fmt(ticket)}n + ${fmt(bus)} ≤ ${fmt(budget)} gives n ≤ ${((budget - bus) / ticket).toFixed(2)}.\nAt most ${most} members. Money left = ${fmt(budget - bus - ticket * most)} shillings.`,
      indicators: indicators(['Forms a correct inequality from the facts.', 'Solves it and interprets the answer as a whole number of people.']) };
  },
  quadratics: (build) => {
    const place = build.cast.place(); const farmer = build.cast.person();
    const width = build.rng.int(6, 15); const extra = build.rng.int(3, 8); const area = width * (width + extra);
    return { title: `Fencing a garden in ${place}`,
      scenario: `${farmer.name} wants to fence a rectangular vegetable garden in ${place}. The length must be ${extra} m more than the width, and the garden must have an area of ${area} m². Fencing costs ${fmt(build.rng.int(3, 8) * 1000)} shillings per metre.`,
      support: 'Let the width be x metres.',
      resources: 'Knowledge of forming quadratic equations, factorising and solving them.',
      task: `Form an equation for the area and solve it to find the dimensions of the garden. Find the length of fencing needed and advise ${farmer.name} on the cost.`,
      guide: `x(x + ${extra}) = ${area}, so x^2 + ${extra}x − ${area} = 0, (x − ${width})(x + ${width + extra}) = 0.\nx = ${width} (reject x = −${width + extra}, a width cannot be negative). Length = ${width + extra} m.\nPerimeter = 2(${width} + ${width + extra}) = ${2 * (2 * width + extra)} m; multiply by the price for the cost.`,
      indicators: indicators(['Forms and factorises the quadratic equation correctly.', 'Rejects the negative solution with a reason and finds the perimeter.']) };
  },
  similarity: (build) => {
    const place = build.cast.place(); const trader = build.cast.person();
    const small = build.rng.pick([10, 12, 15]); const k = build.rng.int(2, 3); const price = build.rng.int(3, 6) * 1000;
    return { title: `Buying jerrycans in ${place}`,
      scenario: `${trader.name} sells cooking oil in ${place} in two similar jerrycans. Customers ask which size gives better value. The small jerrycan is ${small} cm tall, holds 2 litres and costs ${fmt(price)} shillings. The large jerrycan is ${small * k} cm tall and costs ${fmt(price * k * k * 2)} shillings.`,
      support: 'Similar containers have the same shape. Compare their heights first.',
      resources: 'Knowledge of linear, area and volume scale factors.',
      task: 'Find the capacity of the large jerrycan. Compare the cost per litre for both sizes and advise customers which to buy.',
      guide: `Linear factor = ${k}; volume factor = ${k ** 3}. Large capacity = 2 × ${k ** 3} = ${2 * k ** 3} litres.\nSmall: ${fmt(price / 2)} shillings per litre. Large: ${fmt(Math.round(price * k * k * 2 / (2 * k ** 3)))} shillings per litre. The large jerrycan is cheaper per litre.`,
      indicators: indicators(['Uses the volume scale factor k^3, not k.', 'Compares cost per litre to support the advice.']) };
  },
  circles: (build) => {
    const place = build.cast.place(); const planner = build.cast.person();
    const radius = 7 * build.rng.int(1, 3); const flowers = build.rng.int(2, 5);
    return { title: `A roundabout garden in ${place}`,
      scenario: `The town council in ${place} is planting a circular garden in the middle of a roundabout. ${planner.name}, the town planner, needs to order materials. The garden has a radius of ${radius} m. Kerb stones are 0.5 m long. Grass costs 4,000 shillings per square metre. Flowers are planted ${flowers} per metre around the edge. Take π = 22/7.`,
      support: 'The edge of the garden is its circumference.',
      resources: 'Knowledge of the circumference and area of a circle.',
      task: `Find how many kerb stones, how much grass and how many flowers are needed. Prepare an order for ${planner.name} with the cost of the grass.`,
      guide: `Circumference = 2 × 22/7 × ${radius} = ${44 * radius / 7} m. Kerb stones = ${44 * radius / 7} ÷ 0.5 = ${88 * radius / 7}.\nArea = 22/7 × ${radius}^2 = ${22 * radius * radius / 7} m²; grass cost = ${fmt(22 * radius * radius / 7 * 4000)} shillings.\nFlowers = ${44 * radius / 7} × ${flowers} = ${44 * radius / 7 * flowers}.`,
      indicators: indicators(['Uses C = 2πr and A = πr^2 with the given π.', 'Converts lengths to numbers of stones and flowers sensibly.']) };
  },
  rotation: (build) => {
    const place = build.cast.place(); const designer = build.cast.person();
    const [x, y] = [build.rng.int(1, 4), build.rng.int(1, 4)];
    return { title: `A fabric pattern in ${place}`,
      scenario: `${designer.name}, a tailor in ${place}, designs a kitenge pattern on a grid. The pattern is made by rotating one leaf shape about the origin. The tip of the leaf is at (${x}, ${y}). The pattern uses the leaf and its images after rotations of 90°, 180° and 270° anticlockwise about the origin.`,
      support: 'A rotation turns every point through the same angle about the same centre.',
      resources: 'Knowledge of rotation, centre and angle of rotation, and coordinates.',
      task: `Find the coordinates of the tip in each rotated leaf. Draw the complete pattern and describe its order of rotational symmetry to ${designer.name}.`,
      guide: `Tips: (${x}, ${y}), (${-y}, ${x}), (${-x}, ${-y}), (${y}, ${-x}).\nThe pattern looks the same after each quarter turn, so it has rotational symmetry of order 4.`,
      indicators: indicators(['Applies the rotation rules correctly about the origin.', 'Describes the order of rotational symmetry with a reason.']) };
  },
  'length-area': (build) => {
    const place = build.cast.place(); const builder = build.cast.person();
    const [a, b] = build.rng.pick([[6, 8], [9, 12], [5, 12], [8, 15]] as const); const c = Math.hypot(a, b);
    return { title: `Squaring a foundation in ${place}`,
      scenario: `${builder.name} is laying the foundation for a rectangular classroom in ${place}. The corners must be exact right angles, and timber is needed for the ceiling. The classroom is ${b} m long and ${a} m wide. The longest timber available is 15 m.`,
      support: 'The diagonal and two sides of the floor form a right-angled triangle.',
      resources: 'Knowledge of Pythagoras’ theorem and the area of rectangles and triangles.',
      task: `Explain how ${builder.name} can use the diagonal to check that a corner is a right angle. Find the length of the diagonal and the area of the floor. Advise whether a single piece of timber can reach from corner to corner.`,
      guide: `Diagonal^2 = ${a}^2 + ${b}^2 = ${a * a + b * b}, so the diagonal = ${c} m. If the measured diagonal is ${c} m, the corner is a right angle.\nFloor area = ${a} × ${b} = ${a * b} m². ${c <= 15 ? 'The 15 m timber can reach.' : 'The 15 m timber is too short.'}`,
      indicators: indicators(['Applies Pythagoras’ theorem to the diagonal.', 'Uses the result to check the right angle and give advice.']) };
  },
  solids: (build) => {
    const place = build.cast.place(); const bursar = build.cast.person();
    const [l, w, h] = [build.rng.int(2, 4), build.rng.int(2, 3), build.rng.int(1, 2)]; const learners = build.rng.int(300, 800);
    return { title: `Water for a boarding school in ${place}`,
      scenario: `A boarding school in ${place} needs a new water tank. ${bursar.name}, the bursar, must check that it holds enough water for one day. The proposed tank is a cuboid ${l} m long, ${w} m wide and ${h} m high. Each of the ${learners} learners needs about 10 litres a day. 1 m³ = 1000 litres.`,
      support: 'Change cubic metres to litres before you compare.',
      resources: 'Knowledge of volume, surface area and unit conversion.',
      task: `Find the capacity of the tank in litres and compare it with the daily need. Find the area of metal sheet needed to make the closed tank. Advise ${bursar.name}.`,
      guide: `Volume = ${l} × ${w} × ${h} = ${l * w * h} m³ = ${fmt(l * w * h * 1000)} litres. Need = ${learners} × 10 = ${fmt(learners * 10)} litres.\n${l * w * h * 1000 >= learners * 10 ? 'The tank is big enough.' : 'The tank is too small; a bigger tank or a second tank is needed.'}\nSurface area = 2(${l * w} + ${l * h} + ${w * h}) = ${2 * (l * w + l * h + w * h)} m².`,
      indicators: indicators(['Finds the volume and converts to litres correctly.', 'Compares capacity with need and finds the surface area.']) };
  },
  surds: (build) => {
    const place = build.cast.place(); const fundi = build.cast.person();
    const side = build.rng.int(2, 5);
    return { title: `Bracing a square frame in ${place}`,
      scenario: `${fundi.name}, a welder in ${place}, makes square window frames and strengthens each one with metal bars along both diagonals. Each frame is a square of side ${side} m. Metal bar is sold by the metre. Take √2 ≈ 1.414.`,
      support: 'Simplify the surd before you multiply.',
      resources: 'Knowledge of Pythagoras’ theorem and simplifying surds.',
      task: `Find the exact length of one diagonal in simplest surd form. Find the exact total length of bar for both diagonals of 10 frames, then estimate it in metres and advise ${fundi.name} how many metres to buy.`,
      guide: `Diagonal = √(${side}^2 + ${side}^2) = √${2 * side * side} = ${side}√2 m.\nBoth diagonals of 10 frames: 20 × ${side}√2 = ${20 * side}√2 ≈ ${(20 * side * 1.414).toFixed(1)} m. Buy at least ${Math.ceil(20 * side * 1.414)} m.`,
      indicators: indicators(['Simplifies the surd correctly.', 'Uses the exact form, then a sensible estimate for buying.']) };
  },
  sets: (build) => {
    const place = build.cast.place(); const nurse = build.cast.person();
    const onlyA = build.rng.int(20, 60); const both = build.rng.int(10, 30); const onlyB = build.rng.int(15, 50); const neither = build.rng.int(5, 20);
    const total = onlyA + both + onlyB + neither;
    return { title: `A vaccination survey in ${place}`,
      scenario: `${nurse.name}, a nurse at a health centre in ${place}, surveyed children to plan an immunisation day. Some had received the measles vaccine, some the polio vaccine, some both and some neither. ${total} children were surveyed. ${onlyA + both} had the measles vaccine. ${onlyB + both} had the polio vaccine. ${neither} had neither.`,
      support: 'Start with the children who had neither vaccine.',
      resources: 'Knowledge of sets, Venn diagrams and n(A ∪ B) = n(A) + n(B) − n(A ∩ B).',
      task: `Draw a Venn diagram for the survey. Find how many children had both vaccines and how many had only one. Advise ${nurse.name} how many children need each vaccine on the immunisation day.`,
      guide: `n(M ∪ P) = ${total} − ${neither} = ${total - neither}. n(M ∩ P) = ${onlyA + both} + ${onlyB + both} − ${total - neither} = ${both}.\nMeasles only ${onlyA}, polio only ${onlyB}, both ${both}, neither ${neither}.\nNeed measles: ${onlyB + neither}; need polio: ${onlyA + neither}.`,
      indicators: indicators(['Draws a correct Venn diagram with all four regions.', 'Uses the regions to plan the number of vaccines.']) };
  },
};
