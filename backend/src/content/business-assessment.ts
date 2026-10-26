import { businessCasePrompt, calculateMathTask, type Activity, type BusinessCaseStudy, type MathTaskQuestion } from '@somapath/shared';
import { scenario } from './scenarios.ts';

export function buildBusinessAssessment(seed: number, index: number, id: string): Activity {
  const { person, place } = scenario(seed, index);
  const bags = [15, 20, 25][seed % 3] ?? 20;
  const buyingPrice = 30_000 + seed % 5 * 5000;
  const transport = bags * 5000; const cost = bags * buyingPrice + transport;
  const minimumPercent = [10, 15, 20][(seed + index) % 3] ?? 15;
  const caseStudy: BusinessCaseStudy = { person, place, values: { bags, buyingPrice, transport,
    plannedPrice: (buyingPrice + 5000) * 6 / 5, minimumPercent,
    offer: cost + cost * minimumPercent / 100 + (seed % 2 === 0 ? -1 : 1) * bags * 500,
  } };
  const parts = ['total-cost', 'planned-profit', 'decision'] as const;
  return { id, format: 'assessment', caseStudy, title: `A bean trader’s decision in ${place}`,
    instructions: 'Read the situation. Answer parts (a), (b) and (c). Show your working and use it to explain your advice. Proposed total: 10 marks; teacher review required.',
    questions: parts.map((part, offset): MathTaskQuestion => {
      const task = { skill: 'business-case', part, values: caseStudy.values } as const;
      const result = calculateMathTask(task);
      if (!result.ok) throw new Error(result.error);
      return { id: `${id}-q${offset + 1}`, kind: 'math-task', task, prompt: businessCasePrompt(part), expectedAnswer: result.answer };
    }),
  };
}
