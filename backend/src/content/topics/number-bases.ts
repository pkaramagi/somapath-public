import {
  calculateBaseAnswer, isSupportedNumberBaseObjective, NUMBER_BASE_OBJECTIVES,
  writeBaseNumber, type NumberBaseQuestion,
} from '@somapath/shared';
import type { PracticeContext } from '../types.ts';
import { scenario } from '../scenarios.ts';

function withAnswer(question: NumberBaseQuestion): NumberBaseQuestion {
  const result = calculateBaseAnswer(question);
  if (!result.ok) throw new Error('The prepared Number Bases question could not be calculated.');
  return { ...question, expectedAnswer: result.answer };
}

function buildQuestion(kind: NumberBaseQuestion['kind'], id: string, value: number, index: number): NumberBaseQuestion {
  const base = [5, 8, 2, 5][Math.floor(index / 2) % 4] ?? 5;
  if (base === 2) value = 7 + value % 12;
  const common = { id, expectedAnswer: '0' };
  const location = scenario(value, Math.floor(index / 2));
  const scene = { person: location.person, setting: `checks stock at a shop in ${location.place}`, item: index % 4 < 2 ? 'exercise books' : 'mangoes' };
  const opening = `${scene.person} ${scene.setting}. The stock record helps show how many items are in the shop.`;
  switch (kind) {
    case 'base-conversion': {
      const fromBase = index % 2 === 0 ? base : 10;
      const toBase = index % 2 === 0 ? 10 : base;
      return withAnswer({ ...common, kind, digits: writeBaseNumber(value, fromBase), fromBase, toBase,
        prompt: index % 2 === 0
          ? `${opening} The number below shows how many ${scene.item} there are. For this exercise, the record uses base ${base}. This base tells you the size of the groups being counted. Write the same count in base ten, which is the way we usually write numbers. Show the place value of each digit and how you add the values.`
          : `${opening} There are ${value} ${scene.item}, counted in base ten. For this exercise, ${scene.person} wants to record the count in base ${base}. Make groups of ${base}, or use division and keep the remainders. Write the same count in base ${base}. Show your steps; the number of items stays the same.` });
    }
    case 'base-place-value': {
      const digits = writeBaseNumber(base === 2 ? value : value + 25, base);
      const position = index % Math.min(2, digits.length);
      return withAnswer({ ...common, kind, base, digits, position,
        prompt: `${opening} The number below is in base ${base}. Look at the underlined digit. How many ${scene.item} does it count? Write your answer in base ten.` });
    }
    case 'base-abacus': {
      const columns = [...writeBaseNumber(value, base)].map(Number);
      return withAnswer({ ...common, kind, base, columns,
        prompt: `${opening} Use the beads below to count the ${scene.item}. Write the number shown in base ${base}.` });
    }
    case 'base-arithmetic': {
      const operation = (['addition', 'subtraction', 'multiplication', 'division'] as const)[index % 4] ?? 'addition';
      const rightValue = 2 + index % 4;
      const leftValue = operation === 'division' ? rightValue * (3 + index) : value;
      const left = writeBaseNumber(leftValue, base);
      const right = writeBaseNumber(rightValue, base);
      const stories = {
        addition: `Two boxes arrive. One has ${left} ${scene.item}. The other has ${right}. How many ${scene.item} are there altogether?`,
        subtraction: `There are ${left} ${scene.item}. ${right} are sold. How many are left?`,
        multiplication: `Each pack has ${left} ${scene.item}. There are ${right} packs. How many ${scene.item} are there altogether?`,
        division: `Share ${left} ${scene.item} equally into ${right} packs. How many go in each pack?`,
      };
      return withAnswer({ ...common, kind, base, operation,
        left, right,
        prompt: `${opening} For this exercise, every count in the question is written in base ${base}. ${stories[operation]} Show how you work out the answer. If you change the counts to base ten to calculate, change the result back to the given base at the end.` });
    }
  }
}

export function buildNumberBasesGuide(kind: NumberBaseQuestion['kind']) {
  const common = { id: 'worked-example-q', expectedAnswer: '0' };
  const examples: Record<NumberBaseQuestion['kind'], NumberBaseQuestion> = {
    'base-conversion': { ...common, kind: 'base-conversion', digits: '23', fromBase: 5, toBase: 10,
      prompt: 'Mama Mary has two bundles of five mangoes and three single mangoes at Nakasero Market. She writes this as 23 in base five. How many mangoes does she have altogether?' },
    'base-place-value': { ...common, kind: 'base-place-value', digits: '23', base: 5, position: 1,
      prompt: 'Mama Mary writes her mango count as 23 in base five. The 2 counts bundles of five. How many mangoes are in those two bundles?' },
    'base-abacus': { ...common, kind: 'base-abacus', base: 5, columns: [2, 3],
      prompt: 'Mama Mary uses an abacus, a tool for counting with beads. She puts two beads on the fives rod and three on the ones rod. What number does it show in base five?' },
    'base-arithmetic': { ...common, kind: 'base-arithmetic', base: 5, left: '12', right: '11', operation: 'addition',
      prompt: 'Mama Mary brings two baskets to Nakasero Market. One has 12 mangoes in base five (7 in base ten). The other has 11 in base five (6 in base ten). How many mangoes does she have altogether? Write the answer in base five.' },
  };
  return {
    title: "Mama Mary's mango stall.",
    explanation: 'A base tells us when to make a new group. In base five, five single mangoes make one group. Five of these groups make a bigger group of 25 mangoes. In base ten, we make a new group when we reach ten. We can write the same mango count in different bases. We still have the same number of mangoes. A digit is one symbol in a number. In 23, the digits are 2 and 3.',
    context: 'Mama Mary sells mangoes at Nakasero Market. It is the busy mango season. She puts five mangoes together to make one bundle. She has two bundles and three single mangoes. Help her count how many mangoes she has.',
    example: withAnswer(examples[kind]),
  };
}

export function buildNumberBasesDraft(input: PracticeContext) {
  if (!isSupportedNumberBaseObjective(input.objectiveId)) throw new Error('Unsupported Number Bases outcome.');
  const kind = NUMBER_BASE_OBJECTIVES[input.objectiveId];
  const start = input.difficulty === 'easy' ? 7 : input.difficulty === 'medium' ? 18 : 43;
  const variation = input.variation ?? 0;
  return {
    title: 'Number bases, in everyday life', guide: buildNumberBasesGuide(kind),
    activities: Array.from({ length: input.activityCount }, (_, activityIndex) => {
      const activityId = `activity-${activityIndex + 1}`;
      return {
        id: activityId, title: 'Read and calculate stock records',
        instructions: 'Read the story. Check which base to use. Work one step at a time and show how you got your answer. You can draw groups of objects to help.',
        questions: [0, 1].map((questionIndex) => buildQuestion(kind, `${activityId}-q${questionIndex + 1}`,
          start + activityIndex * 7 + questionIndex * 3 + variation, activityIndex * 2 + questionIndex)),
      };
    }),
  };
}
