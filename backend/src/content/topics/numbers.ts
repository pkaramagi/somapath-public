import { fractionText, numberWords, type MathTask, type PracticeDefinition } from '@somapath/shared';
import { scenario } from '../scenarios.ts';
import type { PracticeContext } from '../types.ts';

export interface PreparedTask { task: MathTask; prompt: string }
export function buildNumberTask(context: PracticeContext, definition: PracticeDefinition, seed: number, index: number): PreparedTask {
  const { person, place } = scenario(seed, Math.floor(index / 2));
  const setting = `${person} works in ${place}.`;
  switch (definition.skill) {
    case 'number-words': {
      const value = [1_000_000 + seed * 1000 + index, 2_000_000_000 + seed * 1_000_000 + index * 1000, 1_000_000_000_000][(seed + index) % 3] ?? 1_000_000;
      const direction = index % 2 === 0 ? 'to-words' : 'to-digits';
      return { task: { skill: 'number-words', value, direction, unit: 'shillings' }, prompt: `${person} is checking a sample budget for a project in ${place}. A budget is a plan for how money will be used. The amount written in the plan is ${direction === 'to-words' ? value.toLocaleString('en-UG') : numberWords(value)} shillings. Help ${person} write this amount ${direction === 'to-words' ? 'in words instead of digits' : 'using digits instead of words'}. Keep the money amount the same and include shillings in your answer.` };
    }
    case 'number-property': {
      const sets = context.objectiveId.endsWith('INT-B');
      const properties = sets ? ['natural', 'whole', 'integer'] as const : ['even', 'odd', 'prime', 'composite'] as const;
      const property = properties[(index + seed) % properties.length] ?? 'whole';
      const value = sets ? [-3, 0, 1, 6][(index + seed) % 4] ?? 0 : [1, 2, 7, 12, 15, 20][(index + seed) % 6] ?? 12;
      return { task: { skill: 'number-property', value, property }, prompt: `${person} works at a shop in ${place}. The shop uses numbered cards to organise its stock records. A card shows ${value}. Look at the number group named in the question below. Decide whether this card's number belongs to that group, and explain why. In this workbook, natural numbers start at 1 and whole numbers start at 0.` };
    }
    case 'prime-factors': {
      const value = [12, 18, 24, 36, 60, 84, 90, 120][(seed + index) % 8] ?? 12;
      return { task: { skill: 'prime-factors', value }, prompt: `${person} is packing ${value} exercise books at a shop in ${place}. To practise working with groups, ${person} wants to write the book count as prime numbers multiplied together. A prime number is greater than 1 and has exactly two positive factors: itself and 1. Break the count into prime factors. Show the divisions or a factor tree that you use.` };
    }
    case 'common-factor': {
      const first = 6 * (2 + seed % 3); const second = 6 * (3 + index % 3);
      const operation = index % 2 === 0 ? 'hcf' : 'lcm';
      return { task: { skill: 'common-factor', values: [first, second], operation, unit: operation === 'hcf' ? 'loads' : 'minutes' }, prompt: operation === 'hcf'
        ? `${person} prepares deliveries at a store in ${place}. There are ${first} bags of maize and ${second} bags of beans. The bags must be put into equal loads for delivery. Every load must contain the same number of maize bags and the same number of bean bags. Use every bag without splitting any bag. What is the greatest number of equal loads that ${person} can make?`
        : `${person} watches deliveries at a store in ${place}. A delivery on one route leaves every ${first} minutes. A delivery on another route leaves every ${second} minutes. The deliveries on both routes leave together now. The pattern continues without a break. After how many minutes will deliveries on the two routes next leave together?` };
    }
    case 'divisibility': {
      const divisor = [2, 3, 4, 5, 6, 8, 9, 10, 11] as const;
      const chosen = divisor[(seed + index) % divisor.length] ?? 3;
      const value = chosen * (5 + seed % 6) + index % 2;
      return { task: { skill: 'divisibility', value, divisor: chosen }, prompt: `${person} is packing ${value} exercise books at a shop in ${place}. Each pack must contain ${chosen} books. ${person} wants to use all the books without leaving a partly filled pack. Can this be done? Use a divisibility test, a rule that tells you whether a number divides exactly. Show the test and explain whether any books will be left over.` };
    }
    case 'rational-calculation': {
      const operation = (['addition', 'subtraction', 'multiplication', 'division'] as const)[(seed + index) % 4] ?? 'addition';
      const decimal = context.objectiveId.endsWith('FPD-D');
      const left = { numerator: operation === 'division' ? 3 : operation === 'multiplication' ? 3 : 5 + seed % 3, denominator: operation === 'division' ? 1 : 4 };
      const right = { numerator: operation === 'multiplication' ? 2 + index % 3 : 1, denominator: operation === 'multiplication' ? 1 : 4 };
      const unit = operation === 'division' ? 'bottles' : 'litres';
      const amount = (value: { numerator: number; denominator: number }) => decimal ? String(value.numerator / value.denominator) : fractionText(value);
      const stories = {
        addition: `Two containers hold ${amount(left)} litres and ${amount(right)} litres of milk. How many litres are there altogether?`,
        subtraction: `A container holds ${amount(left)} litres of milk. ${amount(right)} litres is sold. How many litres remain?`,
        multiplication: `Each batch uses ${amount(left)} litres of milk. How many litres do ${right.numerator} batches use?`,
        division: `There are ${amount(left)} litres of milk. Each bottle holds ${amount(right)} litres. How many bottles can be filled?`,
      };
      return { task: { skill: 'rational-calculation', left, right, operation, format: decimal ? 'decimal' : 'fraction', unit }, prompt: `${person} sells milk at a shop in ${place}. The milk is measured in litres. ${stories[operation]} Use the amounts in the story to choose the calculation. Show each step, and write ${unit} with your answer.` };
    }
    case 'fraction-percent': {
      const denominator = [2, 4, 5, 10, 20][(seed + index) % 5] ?? 4;
      const numerator = 1 + seed % (denominator - 1);
      const direction = (['fraction-to-percent', 'decimal-to-percent', 'percent-to-fraction', 'percent-to-decimal'] as const)[(seed + index) % 4] ?? 'fraction-to-percent';
      const portion = direction === 'fraction-to-percent' ? `${numerator} out of ${denominator}` : direction === 'decimal-to-percent' ? `${numerator / denominator}` : `${numerator / denominator * 100}%`;
      return { task: { skill: 'fraction-percent', fraction: { numerator, denominator }, direction }, prompt: `${person} sells bags of rice at a shop in ${place}. The shop record shows how much of the stock has been sold. The share sold is ${portion}${direction === 'fraction-to-percent' ? ' bags' : ' of all the bags'}. Help ${person} write this same share as ${direction.endsWith('to-percent') ? 'a percentage, which means a number out of a hundred' : direction === 'percent-to-fraction' ? 'a fraction in its simplest form' : 'a decimal'}. Only the way of writing the share changes; the share sold stays the same.` };
    }
    case 'percentage-amount': {
      const amount = 20 * (1 + seed % 4); const percent = [10, 25, 50, 75][(seed + index) % 4] ?? 25;
      return { task: { skill: 'percentage-amount', amount, percent, unit: 'litres' }, prompt: `${person} runs a milk shop in ${place}. The shop has ${amount} litres of milk ready for sale. ${person} puts aside ${percent}% of this milk for a delivery. That milk will be taken to a customer instead of being sold at the shop. How many litres of milk are put aside? Show how you use the percentage to find the amount.` };
    }
    default: throw new Error(`No number task builder for ${definition.skill}. ${setting}`);
  }
}
