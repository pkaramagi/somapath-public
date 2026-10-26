import type { PracticeDefinition } from '@somapath/shared';
import type { PreparedTask } from './numbers.ts';
import type { PracticeContext } from '../types.ts';
import { scenario } from '../scenarios.ts';

export function buildGeometryTask(_context: PracticeContext, definition: PracticeDefinition, seed: number, index: number): PreparedTask {
  const { person, place } = scenario(seed, Math.floor(index / 2));
  switch (definition.skill) {
    case 'coordinate-point': {
      const point: [number, number] = [1 + seed % 5, (index % 2 === 0 ? 1 : -1) * (1 + (seed + index) % 5)];
      const operation = definition.topicId === 'reflection' ? (['reflect-x', 'reflect-y', 'reflect-diagonal'] as const)[(seed + index) % 3] ?? 'reflect-x' : index % 2 === 0 ? 'read' : 'plot';
      return { task: { skill: 'coordinate-point', point, operation }, prompt: `${person} is drawing a tile pattern for a room in ${place}. The grid below is a plan of the pattern. Each small square is one grid unit. ${definition.topicId === 'reflection' ? 'P marks a corner of a tile. Make a mirror image of this point using the line named below. Write the coordinates of the new point.' : operation === 'read' ? 'P marks a corner of a tile. Find its position on the grid. Write the horizontal x-number first, then the vertical y-number.' : 'Add the corner P using the coordinates given below. Start where the axes cross, move across first, then move up or down. Mark the point and label it P.'}` };
    }
    case 'bearing': {
      const direction = (['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const)[(seed + index) % 8] ?? 'E';
      const names = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' };
      return { task: { skill: 'bearing', direction }, prompt: `${person} uses a practice map of a neighbourhood in ${place}. On this map, a shop is ${names[direction]} (${direction}) of the starting point. ${person} needs to describe this direction as a bearing in degrees. Start facing north and turn clockwise, in the direction the hands of a clock move. What is the shop's three-figure bearing? The map is made for this exercise.` };
    }
    case 'missing-angle': {
      const first = 30 + seed % 5 * 10; const second = 40 + index % 4 * 10;
      return { task: { skill: 'missing-angle', first, second }, prompt: `${person} is making a triangular support for a market stall in ${place}. The support has three inside angles. The measurements of two angles are ${first} degrees and ${second} degrees. The last angle has not been measured. Use the angle rule for a triangle to find this missing angle. Show your calculation and give the answer in degrees.` };
    }
    case 'line-equation': {
      const slope = 1 + seed % 2; const intercept = seed % 3 - 1;
      return { task: { skill: 'line-equation', first: [-2, -2 * slope + intercept], second: [2, 2 * slope + intercept] }, prompt: `${person} is drawing a plan for a straight path in ${place}. The plan uses a coordinate grid. Points A and B, given below, are on the path. Find an equation that describes this straight line. First find the gradient, which tells how steep the line is. Then find where the line crosses the y-axis. Show how you use both values to write the equation.` };
    }
    default: throw new Error(`No geometry task builder for ${definition.skill}.`);
  }
}
