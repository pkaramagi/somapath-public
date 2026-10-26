import {
  calculateIntegerAnswer, isSupportedIntegerObjective, type IntegerQuestion,
} from '@somapath/shared';
import type { PracticeContext } from '../types.ts';

function withAnswer(question: IntegerQuestion): IntegerQuestion {
  const result = calculateIntegerAnswer(question);
  if (!result.ok) throw new Error('The prepared integer question could not be calculated.');
  return { ...question, expectedAnswer: result.answer };
}

function directedQuestion(id: string, seed: number, index: number): IntegerQuestion {
  const magnitude = 1 + seed % (index % 2 === 0 ? 5 : 18);
  const floors = `${magnitude} ${magnitude === 1 ? 'floor' : 'floors'}`;
  const situation = (['floors-below-ground', 'temperature-above-zero', 'floors-above-ground', 'temperature-below-zero'] as const)[index % 4] ?? 'floors-below-ground';
  const prompts = {
    'floors-below-ground': `Mr Kato carries books to a room ${floors} below ground level. Call ground level 0. Write the room's floor as a signed number.`,
    'floors-above-ground': `Mr Kato takes books to an office ${floors} above ground level. Call ground level 0. Write the office floor as a signed number.`,
    'temperature-above-zero': `Auntie Amina checks a thermometer at her fruit stall. It shows ${magnitude}°C above zero. Write the temperature as a signed number.`,
    'temperature-below-zero': `Auntie Amina checks a thermometer in a cold room. It shows ${magnitude}°C below zero. Write the temperature as a signed number.`,
  };
  return withAnswer({ id, kind: 'signed-integer', magnitude, situation, expectedAnswer: '0', prompt: prompts[situation] });
}

function moneyQuestion(id: string, seed: number, index: number): IntegerQuestion {
  const people = ['Mama Mary', 'Auntie Amina', 'Mr Kato', 'Mama Mary'];
  const person = people[Math.floor(index / 2) % people.length] ?? 'Mama Mary';
  const magnitude = (2 + seed) * 1000;
  const situation = index % 2 === 0 ? 'money-owed' : 'money-held';
  const prompt = situation === 'money-owed'
    ? `${person} owes a supplier ${magnitude} shillings for goods already bought. The money has not been paid yet. Write the amount owed as a signed number.`
    : `${person} has paid all the costs and has ${magnitude} shillings left. No money is owed. Write the money held as a signed number.`;
  return withAnswer({ id, kind: 'signed-integer', magnitude, situation, prompt, expectedAnswer: '0' });
}

function expressionQuestion(id: string, seed: number, index: number): IntegerQuestion {
  const common = { id, kind: 'integer-expression', expectedAnswer: '0' } as const;
  const template = Math.floor(index / 2) % 4;
  const cost = 1 + seed % 3;
  const count = 2 + index % 3;
  if (template === 0) {
    // Paying from cash needs enough money; this story does not introduce borrowing.
    const moneyHeld = Math.max(seed, cost * count + 2);
    return withAnswer({
      ...common, values: [moneyHeld, -cost, count], operations: ['addition', 'multiplication'], grouping: 'precedence', answerUnit: 'thousands-of-shillings',
      prompt: `Mama Mary has ${moneyHeld * 1000} shillings at Nakasero Market. She pays ${cost * 1000} shillings for each of ${count} basket deliveries. Use the expression below to find what is left. Write the answer in thousands of shillings.`,
    });
  }
  if (template === 1) {
    const total = cost + count * seed;
    return withAnswer({
      ...common, values: [total, -cost, count], operations: ['addition', 'division'], grouping: 'first-pair', answerUnit: 'thousands-of-shillings',
      prompt: `Mama Mary earns ${total * 1000} shillings from a sale. She pays ${cost * 1000} shillings in costs, then shares what is left equally among ${count} helpers. Use the expression below. How much does each helper get, in thousands of shillings?`,
    });
  }
  if (template === 2) return withAnswer({
    ...common, values: [-cost, count, 1 + seed % 5], operations: ['subtraction', 'addition'], grouping: 'precedence', answerUnit: 'degrees-celsius',
    prompt: `Auntie Amina's cold-room thermometer starts at -${cost}°C. The temperature falls by ${count}°C, then rises by ${1 + seed % 5}°C. Work out the new temperature using the expression below.`,
  });
  return withAnswer({
    ...common, values: [count, seed, -cost], operations: ['multiplication', 'addition'], grouping: 'last-pair', answerUnit: 'thousands-of-shillings',
    prompt: `Mr Kato sells ${count} packs of books. Each pack brings in ${seed * 1000} shillings and costs ${cost * 1000} shillings to buy. Find the money left from all the packs after these costs. Write the answer in thousands of shillings.`,
  });
}

export function buildIntegerGuide(objectiveId: string) {
  const common = { id: 'worked-example-q', expectedAnswer: '0' };
  if (objectiveId.endsWith('INT-E')) return {
    title: "Mama Mary's basket deliveries.",
    context: 'Mama Mary has 10,000 shillings at Nakasero Market. She pays 2,000 shillings for each of three basket deliveries. How much money will be left? We use thousands of shillings below, so 10 means 10,000 shillings.',
    explanation: 'Integers are numbers without a fraction part. Examples are -2, -1, 0, 1 and 2. We can use negative numbers to show money going out. A calculation can have more than one step. Brackets show what to do first. Next do multiplication and division, from left to right. Then do addition and subtraction, from left to right.',
    example: withAnswer({ ...common, kind: 'integer-expression', values: [10, -2, 3], operations: ['addition', 'multiplication'], grouping: 'precedence', answerUnit: 'thousands-of-shillings',
      prompt: 'Each delivery changes the money by -2 thousand shillings. Work out the cost of three deliveries first. Then add that change to the 10 thousand shillings she started with.' }),
  };
  if (objectiveId.endsWith('INT-D')) return {
    title: "Mama Mary's basket bill.",
    context: 'Mama Mary owes a basket seller 2,000 shillings at Nakasero Market. She has not paid yet. In this story, a plus sign shows money held and a minus sign shows money owed. Zero means no money held or owed.',
    explanation: 'A signed number tells us both an amount and which side of zero it belongs on. Positive numbers are above zero. Negative numbers are below zero. Here, +2000 means 2,000 shillings held. -2000 means 2,000 shillings owed. These are integers: numbers without a fraction part. Zero is also an integer.',
    example: withAnswer({ ...common, kind: 'signed-integer', magnitude: 2000, situation: 'money-owed', prompt: 'Mama Mary owes 2,000 shillings. Use a signed number to record the money owed.' }),
  };
  return {
    title: "Mr Kato's storeroom floor.",
    context: 'Mr Kato is taking books to a storeroom one floor below ground level. Call ground level 0. A plus sign shows a floor above ground. A minus sign shows a floor below ground. Which number shows the storeroom floor?',
    explanation: 'Integers are numbers without a fraction part. Examples are -2, -1, 0, 1 and 2. A plus or minus sign gives the number a direction from zero. For floors, +1 means one floor above ground. -1 means one floor below ground. On a number line, negative numbers go to the left of zero. Positive numbers go to the right.',
    example: withAnswer({ ...common, kind: 'signed-integer', magnitude: 1, situation: 'floors-below-ground', prompt: 'The storeroom is one floor below ground level. Ground level is 0. Write the storeroom floor as a signed number.' }),
  };
}

export function buildIntegersDraft(input: PracticeContext) {
  if (!isSupportedIntegerObjective(input.objectiveId)) throw new Error('Unsupported directed integer outcome.');
  const seed = input.difficulty === 'easy' ? 6 : input.difficulty === 'medium' ? 12 : 24;
  const titles = input.objectiveId.endsWith('INT-E')
    ? ['Paying for basket deliveries', 'Sharing money after costs', "Auntie Amina's cold room", "Mr Kato's book sales"]
    : input.objectiveId.endsWith('INT-D')
      ? ["Mama Mary's money record", "Auntie Amina's money record", "Mr Kato's money record", "Mama Mary's afternoon record"]
      : ['Above and below our starting point', 'Which sign tells the story?', 'Read the number and its direction', 'Think carefully about zero'];
  return {
    title: 'Positive and negative numbers, in everyday life', guide: buildIntegerGuide(input.objectiveId),
    activities: Array.from({ length: input.activityCount }, (_, activityIndex) => {
      const id = `activity-${activityIndex + 1}`;
      return {
        id, title: titles[activityIndex % titles.length] ?? 'Try another number story',
        instructions: input.objectiveId.endsWith('INT-D')
          ? 'Read the story. Use a plus sign for money held and a minus sign for money owed. Write zero if there is none. Show how you chose the sign.'
          : 'Read the story. Find the starting point or the first step. Check every sign and show your working.',
        questions: [0, 1].map((offset) => {
          const index = activityIndex * 2 + offset;
          const questionId = `${id}-q${offset + 1}`;
          const value = seed + index * 2 + (input.variation ?? 0);
          if (input.objectiveId.endsWith('INT-E')) return expressionQuestion(questionId, value, index);
          if (input.objectiveId.endsWith('INT-D')) return moneyQuestion(questionId, value, index);
          return directedQuestion(questionId, value, index);
        }),
      };
    }),
  };
}
