import { quantityText, type PracticeDefinition } from '@somapath/shared';
import type { PreparedTask } from './numbers.ts';
import type { PracticeContext } from '../types.ts';
import { scenario } from '../scenarios.ts';

export function buildAlgebraTask(context: PracticeContext, definition: PracticeDefinition, seed: number, index: number): PreparedTask {
  const { person, place } = scenario(seed, Math.floor(index / 2));
  if (definition.skill === 'sequence-term') {
    const first = 2 + seed % 5; const step = 1 + index % 4; const position = 5 + seed % 5;
    return { task: { skill: 'sequence-term', first, step, position, unit: 'bags' }, prompt: `${person} is arranging bags of maize in rows at a store in ${place}. Row 1 has ${first} bags. Each new row has ${step} more ${step === 1 ? 'bag' : 'bags'} than the row just before it. This increase stays the same for every row. How many bags will be in row ${position}? Show how many increases are needed and how you find the number of bags.` };
  }
  if (definition.skill === 'algebra') {
    const coefficient = 2 + seed % 5; const constant = 1 + index % 5; const value = 2 + seed % 7;
    const operation = context.objectiveId.endsWith('ALG-D') ? 'evaluate' : 'solve';
    return { task: { skill: 'algebra', coefficient, constant, value, operation, unit: 'books' }, prompt: `${person} packs books at a shop in ${place}. There are ${coefficient} packs, and every pack holds the same number of books. The letter x stands for the number of books in each pack. There ${constant === 1 ? 'is' : 'are'} also ${constant} loose ${constant === 1 ? 'book' : 'books'} outside the packs. ${operation === 'evaluate' ? `Each pack holds ${quantityText(value, 'books')}. Find the total number of books, including the loose books.` : `There are ${quantityText(coefficient * value + constant, 'books')} altogether, including the loose books. Find how many books each pack holds.`} Show each step using the expression or equation below.` };
  }
  throw new Error(`No algebra task builder for ${definition.skill}.`);
}
