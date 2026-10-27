import { quantityText, type OpenVisual } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

const PARALLEL_GUIDE = 'Method: Draw a straight line with a ruler and label it AB. Use a set square and ruler to draw a second line in the same direction, at the stated distance from AB. Label it CD. Measure the distance between the lines at two or more points; it must stay the same. The lines must not meet when extended. Accept horizontal, vertical or sloping lines. Assess the method, straightness, equal spacing and labels. Suggested tolerance: lengths and distances within 2 mm (0.2 cm) of the stated value.';
const PERPENDICULAR_GUIDE = 'Method: Draw a straight line with a ruler and label it AB. Place a set square with one edge along AB. Draw along its right-angle edge to make CD meet AB. Mark the right angle with a small square. Check the angle with a protractor: it must be 90°. Other correct methods, such as a compass construction, are acceptable. Assess the steps, straight lines, angle, labels and right-angle mark. Suggested tolerance: the angle within 1° of 90° and lengths within 2 mm.';

/** A round limit clearly above or below `value` (by a tenth of it, and at least 2), so a decision never rests on rounding. */
function clearTarget(value: number, above: boolean, step = 1): number {
  const gap = Math.max(2, Math.ceil(Math.abs(value) / 10));
  const below = Math.floor((value - gap) / step) * step;
  return above || below < Math.max(step, 2) ? Math.ceil((value + gap) / step) * step : below;
}
function chartRows(build: Build, labels: readonly string[]): { label: string; count: number }[] {
  return labels.map((label) => ({ label, count: build.rng.int(2, [10, 15, 20][build.level] ?? 15) }));
}
function chartGuide(rows: readonly { label: string; count: number }[], unit: Extract<OpenVisual, { kind: 'data-chart' }>['unit']): string {
  return `Counts: ${rows.map((row) => `${row.label}: ${quantityText(row.count, unit)}`).join('; ')}.\nTally: groups of five are four strokes crossed by a fifth, then single strokes for the rest.\nBar chart: label both axes, use equal steps starting at zero, draw bars of equal width with gaps, and make each height match its count.\nAccept other correct scales. Assess the recording, tally groups, scale, labels and heights.`;
}

type Unit = Extract<OpenVisual, { kind: 'data-chart' }>['unit'];
interface Dataset { labels: string[]; unit: Unit; category: string; countLabel: string; title: string; story: (person: Character, place: string) => string }

/** Ten different things to count, so data stories in one draft never repeat a setting. */
const DATASETS: readonly Dataset[] = [
  { labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], unit: 'bags', category: 'Day', countLabel: 'Bags sold', title: 'bags of maize sold each day at a shop',
    story: (person, place) => `${person.name} sells maize at a shop in ${place}. ${capitalise(person.he)} wants to know which day is busiest, so ${person.he} writes down the number of bags sold each day. The table below shows the counts.` },
  { labels: ['Soda', 'Water', 'Juice', 'Milk'], unit: 'bottles', category: 'Drink', countLabel: 'Bottles sold', title: 'bottles of drinks sold at a school canteen',
    story: (person, place) => `${person.name} runs the canteen at a secondary school in ${place}. Before ordering new stock, ${person.he} counts how many bottles of each drink were sold in one week. The table below shows the counts.` },
  { labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], unit: 'books', category: 'Day', countLabel: 'Books borrowed', title: 'books borrowed from a school library each day',
    story: (person, place) => `${person.name} is the librarian at a school in ${place}. The school wants to know when the library is most used, so ${person.he} records the number of books borrowed each day. The table below shows the counts.` },
  { labels: ['S1 East', 'S1 West', 'S1 North', 'S1 South'], unit: 'seedlings', category: 'Class', countLabel: 'Seedlings planted', title: 'seedlings planted by each S1 class',
    story: (person, place) => `The environment club at a school in ${place} runs a tree-planting week. ${person.name}, the club secretary, records how many seedlings each S1 class plants. The table below shows the counts.` },
  { labels: ['January', 'February', 'March', 'April'], unit: 'number', category: 'Month', countLabel: 'Rainy days', title: 'rainy days recorded each month at a weather station',
    story: (person, place) => `${person.name} looks after a small weather station at a farm school near ${place}. Farmers want to know when the rains come, so ${person.he} records the number of rainy days in each month. The table below shows the counts.` },
  { labels: ['Beans', 'Groundnuts', 'Rice', 'Millet'], unit: 'kilograms', category: 'Grain', countLabel: 'Kilograms sold', title: 'kilograms of grain sold at a market stall in one day',
    story: (person, place) => `${person.name} sells grain at a market stall in ${place}. At the end of one day, ${person.he} works out how many kilograms of each grain were sold. The table below shows the amounts.` },
  { labels: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], unit: 'litres', category: 'Day', countLabel: 'Litres collected', title: 'litres of milk collected each day at a dairy',
    story: (person, place) => `${person.name} receives milk from farmers at a dairy collection centre near ${place}. ${capitalise(person.he)} records the litres collected each day to plan the cooling. The table below shows the amounts.` },
  { labels: ['S1', 'S2', 'S3', 'S4'], unit: 'packets', category: 'Class', countLabel: 'Packets used', title: 'packets of chalk used by each class in a term',
    story: (person, place) => `${person.name} keeps the stores at a school in ${place}. To order enough chalk, ${person.he} records how many packets each class used last term. The table below shows the counts.` },
  { labels: ['Lions', 'Eagles', 'Cranes', 'Leopards'], unit: 'number', category: 'House team', countLabel: 'Goals scored', title: 'goals scored by each team in a school tournament',
    story: (person, place) => `${person.name} is the games captain at a school in ${place}. After the inter-house football tournament, ${person.he} records the goals each house team scored. The table below shows the counts.` },
  { labels: ['English', 'Maths', 'Science', 'History'], unit: 'books', category: 'Subject', countLabel: 'Textbooks sold', title: 'textbooks sold for each subject at a bookshop',
    story: (person, place) => `${person.name} works at a bookshop in ${place}. At the start of term, ${person.he} records how many textbooks were sold for each subject. The table below shows the counts.` },
];

const PARALLEL_FRAMES: readonly ((person: Character, place: string) => string)[] = [
  (person, place) => `${person.name} is marking out a straight footpath at a school in ${place}. The two edges of the path must be parallel.`,
  (person, place) => `${person.name} is drawing a plan of the railway line near ${place}. The two rails must stay the same distance apart all the way.`,
  (person, place) => `${person.name} is ruling lines in a new exercise book for a class in ${place}. Each line must be parallel to the one above it.`,
  (person, place) => `${person.name} is painting the lines of a netball court at a school in ${place}. The two long sides must be parallel.`,
  (person, place) => `${person.name} is designing a ladder for a carpenter in ${place}. The two side rails must be parallel.`,
  (person, place) => `${person.name} is planning two rows of bean plants in a garden near ${place}. The rows must stay the same distance apart.`,
  (person, place) => `${person.name} is drawing the edges of a straight road for a map of ${place}. The two edges of the road must be parallel.`,
  (person, place) => `${person.name} is making a window frame at a workshop in ${place}. The top and bottom pieces must be parallel.`,
  (person, place) => `${person.name} is marking parking bays at a taxi stage in ${place}. The lines between bays must be parallel.`,
  (person, place) => `${person.name} is laying two water pipes along a trench in ${place}. The pipes must stay the same distance apart.`,
];
const PERPENDICULAR_FRAMES: readonly ((person: Character, place: string) => string)[] = [
  (person, place) => `${person.name} is planning a vegetable garden in ${place}. One path must cross another path at a right angle.`,
  (person, place) => `${person.name} is setting out the corner of a new classroom wall in ${place}. The two walls must meet at a right angle.`,
  (person, place) => `${person.name} is drawing a plan of a road junction in ${place}. A side road joins the main road at a right angle.`,
  (person, place) => `${person.name} is putting up a flagpole at a school in ${place}. The pole must stand at a right angle to the flat ground.`,
  (person, place) => `${person.name} is making a shelf at a workshop in ${place}. The shelf must meet the wall at a right angle.`,
  (person, place) => `${person.name} is marking the halfway line on a football pitch in ${place}. It must cross the touchline at a right angle.`,
  (person, place) => `${person.name} is fixing a signpost beside a road in ${place}. The post must stand at a right angle to the road.`,
  (person, place) => `${person.name} is cutting a sheet of paper for a poster in ${place}. Each corner must be a right angle.`,
  (person, place) => `${person.name} is setting out a foundation for a house in ${place} with string and pegs. The two strings must meet at a right angle.`,
  (person, place) => `${person.name} is drawing the corner of a garden fence in ${place}. The two sides of the fence must meet at a right angle.`,
];

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.topicId === 'constructions') {
    const parallel = index % 2 === 0;
    const gap = build.rng.int(3, 6); const length = build.rng.int(6, 10); const meet = build.rng.int(2, length - 2);
    const guide = parallel ? `AB is ${length} cm long. ${PARALLEL_GUIDE.replace('at the stated distance', `${gap} cm`)}` : `AB is ${length} cm long and CD meets AB at a point ${meet} cm from A. ${PERPENDICULAR_GUIDE}`;
    const setting = pickFrame(build, parallel ? 'parallel' : 'perpendicular', parallel ? PARALLEL_FRAMES : PERPENDICULAR_FRAMES)(person, place);
    return { body: { kind: 'open', visual: { kind: 'construction', construction: parallel ? 'parallel' : 'perpendicular', lengthCm: length, offsetCm: parallel ? gap : meet }, assessmentGuide: guide },
      story: parallel
        ? `${setting} Parallel lines stay the same distance apart and never meet. Draw a line AB ${length} cm long. Then use a ruler and a set square to draw a line CD parallel to AB and ${gap} cm from it.`
        : `${setting} Lines that meet at a right angle (90°) are perpendicular. Draw a line AB ${length} cm long. Use a set square to draw a line CD perpendicular to AB at a point ${meet} cm from A. Mark the right angle.` };
  }
  const dataset = pickFrame(build, 'data', DATASETS);
  const rows = chartRows(build, dataset.labels.slice(0, 3 + (build.level > 0 ? 1 : 0)));
  const task = index % 2 === 0
    ? 'Make a tally chart for the counts. Then draw a bar chart with the categories along the bottom and the counts up the side.'
    : 'Draw a bar chart for the counts. Use equal steps on the scale, starting at zero, and leave gaps between the bars. Then say which category is the largest.';
  return { body: { kind: 'open', visual: { kind: 'data-chart', unit: dataset.unit, category: dataset.category, countLabel: dataset.countLabel, title: dataset.title, rows }, assessmentGuide: chartGuide(rows, dataset.unit) },
    story: `${dataset.story(person, place)} ${task}` };
}

function shortPrompt(body: QuestionBody): string {
  if (body.kind !== 'open') throw new Error('Drawing prompts need an open question.');
  if (body.visual?.kind === 'construction') {
    const { lengthCm, offsetCm } = body.visual;
    const line = lengthCm ? `Draw a line AB ${lengthCm} cm long. ` : 'Draw a line AB. ';
    return body.visual.construction === 'parallel'
      ? `${line}Using a ruler and a set square, draw a line CD parallel to AB${offsetCm ? ` and ${offsetCm} cm from it` : ''}.`
      : `${line}Using a ruler and a set square, draw a line CD perpendicular to AB${offsetCm ? ` at a point ${offsetCm} cm from A` : ''}. Mark the right angle.`;
  }
  const title = body.visual?.kind === 'data-chart' ? body.visual.title ?? 'the counts' : 'the counts';
  return `The table shows the ${title}. Draw a bar chart to show this information.`;
}

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.topicId === 'constructions') {
    const gap = build.rng.int(4, 7); const length = gap + build.rng.int(3, 5);
    const parallel: OpenVisual = { kind: 'construction', construction: 'parallel', lengthCm: length, offsetCm: gap };
    const perpendicular: OpenVisual = { kind: 'construction', construction: 'perpendicular', lengthCm: length, offsetCm: Math.floor(length / 2) };
    const width = gap * 10; const minimum = clearTarget(width, build.rng.chance(0.5), 5);
    return { title: `Marking a football pitch in ${place}`, facts: [length, gap, 10, minimum],
      situation: `A secondary school in ${place} is marking out a new football pitch. ${person.name}, the games teacher, first draws a plan. On the plan, each touchline is a straight line ${length} cm long. The two touchlines must be parallel and ${gap} cm apart. The halfway line must be perpendicular to both touchlines. On the plan, 1 cm stands for 10 metres on the ground. The district sports office says that a school pitch must be at least ${minimum} metres wide. ${person.name} must decide whether the planned pitch is wide enough.`,
      parts: [
        { body: { kind: 'open', visual: parallel, assessmentGuide: PARALLEL_GUIDE.replace('at the stated distance', `${gap} cm`) }, prompt: 'Draw the two touchlines. Label them AB and CD.' },
        { body: { kind: 'open', visual: perpendicular, assessmentGuide: PERPENDICULAR_GUIDE }, prompt: 'Draw the halfway line EF so that it is perpendicular to AB and CD. Mark the right angles.' },
        { body: { kind: 'open', assessmentGuide: `Parallel: measure the gap between AB and CD at two or more places; each should be ${gap} cm. Perpendicular: measure the angle between EF and AB with a protractor or set square; it should be 90°.\nAward scores for naming a measuring tool and stating what each measurement should show.` },
          prompt: 'Explain how you can check that the touchlines are parallel and that the halfway line is perpendicular to them.' },
        { body: { kind: 'open', assessmentGuide: `Width on the plan: ${gap} cm. Real width = ${gap} × 10 = ${width} metres.\n${width >= minimum ? `${width} ≥ ${minimum}, so the pitch is wide enough, by ${width - minimum} metres.` : `${width} < ${minimum}, so the pitch is ${minimum - width} metres too narrow. ${person.name} should widen the plan.`}\nAward scores for the real width in metres, the comparison with ${minimum} and the advice.` },
          prompt: `Advise ${person.name} whether the planned pitch is wide enough. Support your advice with calculations.` },
      ] };
  }
  const rows = chartRows(build, ['S1 East', 'S1 West', 'S1 North', 'S1 South'].slice(0, 3 + (build.level > 0 ? 1 : 0)));
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const most = Math.max(...rows.map((row) => row.count));
  const winners = rows.filter((row) => row.count === most).map((row) => row.label).join(' and ');
  const visual: OpenVisual = { kind: 'data-chart', unit: 'seedlings', category: 'Class', countLabel: 'Seedlings planted', title: 'seedlings planted by each S1 class', rows };
  const target = clearTarget(total, build.rng.chance(0.5), 5);
  return { title: `A tree planting record in ${place}`, facts: [...rows.map((row) => row.count), target],
    situation: `The environment club at a school in ${place} plants trees in the school compound. ${person.name}, the club secretary, records how many seedlings each S1 class planted: ${rows.map((row) => `${row.label} planted ${row.count}`).join(', ')}. The club set a target of ${target} seedlings for the S1 classes together. If the target is not reached, the club will hold a second planting day. ${person.name} must decide whether a second day is needed.`,
    parts: [
      { body: { kind: 'open', visual, assessmentGuide: chartGuide(rows, 'seedlings') }, prompt: 'Make a tally chart to show the number of seedlings planted by each class.' },
      { body: { kind: 'open', visual, assessmentGuide: chartGuide(rows, 'seedlings') }, prompt: 'Draw a bar chart to show the same information.' },
      { body: { kind: 'open', assessmentGuide: `Most seedlings: ${winners}, with ${most}.\nAward scores for reading the tallest bar correctly.` },
        prompt: 'Which class planted the most seedlings?' },
      { body: { kind: 'open', assessmentGuide: `Total = ${rows.map((row) => row.count).join(' + ')} = ${total} seedlings.\n${total >= target ? `${total} ≥ ${target}, so the S1 classes reached the target. No second planting day is needed.` : `${total} < ${target}, so the S1 classes were ${target - total} seedlings short. The club should hold a second planting day.`}\nAward scores for the total, the comparison with ${target} and the decision.` },
        prompt: 'Should the club hold a second planting day? Give a reason based on your calculations.' },
    ] };
}

/** A second extended scenario for each case, with a different setting and angle from `extended`. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  if (build.definition.topicId === 'constructions') {
    const width = build.rng.int(3, 6); const length = width + build.rng.int(4, 6); const crossing = build.rng.int(2, length - 2);
    const edges: OpenVisual = { kind: 'construction', construction: 'parallel', lengthCm: length, offsetCm: width };
    const path: OpenVisual = { kind: 'construction', construction: 'perpendicular', lengthCm: length, offsetCm: crossing };
    const real = width * 2; const reach = clearTarget(real, build.rng.chance(0.5));
    return { title: `A road plan for the town council in ${place}`, facts: [length, width, crossing, 2, reach],
      situation: `The town council in ${place} plans a new road beside the market. ${person.name}, a surveyor, draws the plan. On the plan, each edge of the road is a straight line ${length} cm long. The two edges must be parallel and ${width} cm apart. A footpath for pedestrians must cross the road at a right angle, at a point ${crossing} cm from A. On the plan, 1 cm stands for 2 metres on the ground. The council has one tin of road paint, which can mark a crossing up to ${reach} metres long. The council must decide whether to buy a second tin.`,
      parts: [
        { body: { kind: 'open', visual: edges, assessmentGuide: PARALLEL_GUIDE.replace('at the stated distance', `${width} cm`) }, prompt: 'Draw the two edges of the road. Label them AB and CD.' },
        { body: { kind: 'open', visual: path, assessmentGuide: `EF meets AB at a point ${crossing} cm from A. ${PERPENDICULAR_GUIDE}` }, prompt: 'Draw the footpath EF across the road, perpendicular to AB. Mark the right angle.' },
        { body: { kind: 'open', assessmentGuide: `The footpath is perpendicular to both edges, so it is the shortest way across. On the plan it is ${width} cm long, the same as the distance between AB and CD. Any sloping path across the road is longer.\nAward scores for stating that the perpendicular path is the shortest and for giving its length on the plan as ${width} cm.` },
          prompt: `Why is a footpath at a right angle the shortest way across the road? How long is the footpath on the plan?` },
        { body: { kind: 'open', assessmentGuide: `Crossing on the ground = ${width} × 2 = ${real} metres.\n${reach >= real ? `${reach} ≥ ${real}, so one tin is enough. There is no need to buy a second tin.` : `${reach} < ${real}, so one tin is ${real - reach} metres short. The council should buy a second tin.`}\nAward scores for the real length in metres, the comparison with ${reach} and the advice.` },
          prompt: 'Advise the council whether to buy a second tin of road paint for the crossing. Support your advice with calculations.' },
      ] };
  }
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].slice(0, 4 + (build.level > 0 ? 1 : 0));
  const rows = chartRows(build, days);
  const counts = rows.map((row) => row.count);
  const most = Math.max(...counts); const least = Math.min(...counts); const total = counts.reduce((sum, count) => sum + count, 0);
  const named = (value: number) => rows.filter((row) => row.count === value).map((row) => row.label).join(' and ');
  const visual: OpenVisual = { kind: 'data-chart', unit: 'litres', category: 'Day', countLabel: 'Litres bought', title: 'litres of petrol bought each day by a boda boda rider', rows };
  const plan = clearTarget(total, build.rng.chance(0.5), 5);
  return { title: `Petrol for a boda boda in ${place}`, facts: [...counts, plan],
    situation: `${person.name} rides a boda boda in ${place}. To plan ${person.his} spending on fuel, ${person.he} writes down how many litres of petrol ${person.he} buys each day from Monday to ${days[days.length - 1]}: ${rows.map((row) => `${row.label} ${quantityText(row.count, 'litres')}`).join(', ')}. ${capitalise(person.he)} planned to buy no more than ${plan} litres in these days. ${person.name} must decide whether to change the plan for next week.`,
    parts: [
      { body: { kind: 'open', visual, assessmentGuide: chartGuide(rows, 'litres') }, prompt: 'Draw a bar chart to show the litres of petrol bought each day.' },
      { body: { kind: 'open', assessmentGuide: `Most petrol: ${named(most)}, with ${quantityText(most, 'litres')}. Least petrol: ${named(least)}, with ${quantityText(least, 'litres')}.\nDifference = ${most} − ${least} = ${quantityText(most - least, 'litres')}.\nAward scores for reading the highest and lowest bars correctly and for the difference.` },
        prompt: `On which day did ${person.name} buy the most petrol, and on which day the least? How many more litres were bought on the busiest day?` },
      { body: { kind: 'open', assessmentGuide: `Total = ${counts.join(' + ')} = ${quantityText(total, 'litres')}.\n${total <= plan ? `${total} ≤ ${plan}, so ${person.name} kept within the plan, with ${quantityText(plan - total, 'litres')} to spare. The plan can stay the same.` : `${total} > ${plan}, so ${person.name} bought ${quantityText(total - plan, 'litres')} more than planned. ${capitalise(person.he)} should plan for more petrol or ride less on the busiest days.`}\nAward scores for adding all the days correctly with the unit, the comparison with ${plan} and the advice.` },
        prompt: `Did ${person.name} keep within the plan? Advise ${person.him} whether to change the plan for next week. Support your advice with calculations.` },
    ] };
}

export const drawingBuilder: TopicBuilder = { guided, extended, extendedAlt, shortPrompt };
