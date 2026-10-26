import { clockText, quantityText, type PracticeDefinition, type Question } from '@somapath/shared';
import type { PreparedTask } from './numbers.ts';
import type { PracticeContext } from '../types.ts';
import { scenario } from '../scenarios.ts';

export function buildEverydayTask(context: PracticeContext, definition: PracticeDefinition, seed: number, index: number): PreparedTask {
  const { person, place } = scenario(seed, Math.floor(index / 2));
  if (definition.skill === 'elapsed-time') {
    const nextDay = index % 2 === 1;
    const startMinutes = nextDay ? 23 * 60 + 10 : 8 * 60 + seed % 4 * 10;
    const endMinutes = nextDay ? 40 + seed % 3 * 10 : startMinutes + 35 + index * 5;
    return { task: { skill: 'elapsed-time', startMinutes, endMinutes, nextDay }, prompt: `${person} is planning a ${place === 'Kalangala' ? 'boat' : 'delivery'} journey from ${place} for this exercise. The journey starts at ${clockText(startMinutes)}. It ends at ${clockText(endMinutes)} ${nextDay ? 'the next day, after midnight' : 'on the same day'}. The times are written using the 24-hour clock. Find how long the whole journey takes. Show how you count or calculate the time, and give your answer in minutes.` };
  }
  if (definition.skill === 'business') {
    const operation = context.objectiveId.endsWith('BUS-C') ? 'simple-interest' : context.objectiveId.endsWith('BUS-B') ? 'profit-percent'
      : (['profit', 'loss', 'commission', 'discount', 'insurance', 'simple-interest'] as const)[(seed + index) % 6] ?? 'profit';
    const cost = 20_000 + seed % 5 * 10_000; const expenses = operation === 'profit-percent' ? 0 : 2000;
    const sellingPrice = operation === 'loss' ? cost + expenses - 5000 : operation === 'profit-percent' ? cost * 5 / 4 : cost + expenses + 8000;
    const rate = [5, 10, 15, 20][(seed + index) % 4] ?? 10; const years = 1 + index % 3;
    const stories = {
      profit: 'The record below shows the cost of buying goods, the other expenses and the money received from selling the goods. Profit is the money left after all costs are paid. Add the buying cost and other expenses first. Then find the profit in shillings.',
      loss: 'The record below shows the cost of buying goods, the other expenses and the money received from selling the goods. The sales do not cover all the costs. The money not recovered is called a loss. Find this loss in shillings, including the other expenses in the total cost.',
      'profit-percent': 'The record below shows the cost of buying goods and the money received from selling them. Find the total cost first, then find how much money was gained or lost. Write that gain or loss as a percentage of the total cost. Say whether your answer is a profit or a loss.',
      commission: 'An agent helps to sell goods. The agent is paid a percentage of the sale amount for this work. This payment is called commission. Use the sale amount and rate below to find the commission in shillings. Find the payment to the agent, rather than the money left for the seller.',
      discount: 'A shop is reducing the marked price of some goods. The amount taken off the price is called a discount. The record below gives the marked amount and the percentage reduction. Find how many shillings are taken off. You are finding the discount, rather than the new price.',
      insurance: 'For this exercise, a business pays for insurance cover for its goods. The payment for cover is called a premium. The record below gives the value covered and the premium rate. Find the premium in shillings. This is a practice example; it does not describe an actual insurance policy.',
      'simple-interest': 'For this exercise, a savings scheme pays interest on the original amount saved. The original amount is called the principal. Simple interest is worked out on that same principal each year. Use the principal, yearly rate and number of years below. Find the interest earned in shillings, without adding the principal to your answer.',
    };
    return { task: { skill: 'business', operation, cost, expenses, sellingPrice, rate, years }, prompt: `${person} is checking a business record in ${place}. ${stories[operation]} All money amounts in the record are in shillings. Show the rule you use and each calculation.` };
  }
  throw new Error(`No everyday task builder for ${definition.skill}.`);
}

export function buildOpenQuestion(definition: PracticeDefinition, seed: number, index: number, id: string): Extract<Question, { kind: 'open' }> {
  const { person, place } = scenario(seed, Math.floor(index / 2));
  if (definition.topicId === 'constructions') {
    const parallel = index % 2 === 0;
    return { id, kind: 'open', prompt: `${person} plans a small stall in ${place}. Use a ruler and pencil to draw ${parallel ? 'two straight parallel sides of a path. Label them AB and CD' : 'two straight lines that meet at a right angle. Label them AB and CD and mark the right angle'}.`,
      visual: { kind: 'construction', construction: parallel ? 'parallel' : 'perpendicular' },
      assessmentGuide: parallel
        ? 'Method: Draw a straight line with a ruler and label it AB. Use a set square to draw a second line in the same direction at a fixed distance from AB. Label it CD. Check the distance between the lines at several points. It must stay the same. The lines must not meet when extended. Accept horizontal, vertical or sloping parallel lines. Assess the method, straightness, equal spacing and labels; a finished sketch alone does not show every step.'
        : 'Method: Draw a straight line with a ruler and label it AB. Place a set square with one edge along AB. Draw along its right-angle edge to make CD cross AB. Label CD and mark the right angle with a small square. Check the angle with a set square or protractor: it must be 90 degrees. Assess the drawing steps, straight lines, angle, labels and right-angle mark. Other correct methods are acceptable.' };
  }
  const rows = [{ label: 'Monday', count: 4 + seed % 4 }, { label: 'Tuesday', count: 6 + index % 4 }, { label: 'Wednesday', count: 3 + seed % 5 }];
  return { id, kind: 'open', prompt: `${person} sells bags of maize at a shop in ${place}. The table below shows sample counts of bags sold on different days. Make a tally chart for the counts. Then draw a bar chart: name the days along the bottom and show bags sold up the side. Use equal steps on the number scale and leave gaps between bars. Next choose three types of safe objects nearby. Count each type and make your own chart. Do not collect information about people.`,
    visual: { kind: 'data-chart', unit: 'bags', rows },
    assessmentGuide: `Sample counts: ${rows.map((row) => `${row.label}: ${quantityText(row.count, 'bags')}`).join('; ')}.\nMethod: Write each day and its count. For every full group of five, draw four tally strokes and cross them with the fifth stroke. Add single strokes for the remainder.\nDraw and label the horizontal axis for days and the vertical axis for bags sold. Choose equal steps on the vertical scale, starting at zero. Draw equally wide bars with gaps. Each height must match its day's count.\nFor the learner's own chart, check the recorded object counts against the tallies or bar heights. Accept other correct scales and layouts. Assess the recording, tally groups, scale, labels and heights, rather than only the final chart.` };
}
