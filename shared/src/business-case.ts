import { z } from 'zod';

export const BLENDED_BUSINESS_OBJECTIVE = 'UG-LS-MATH-2019-S1-T3-BUS-B';
export const BusinessCaseValuesSchema = z.strictObject({
  bags: z.int().min(1).max(100), buyingPrice: z.int().min(1000).max(1_000_000),
  transport: z.int().min(0).max(1_000_000), plannedPrice: z.int().min(1000).max(2_000_000),
  offer: z.int().min(0).max(200_000_000), minimumPercent: z.int().min(1).max(100),
}).refine((v) => {
  const cost = v.bags * v.buyingPrice + v.transport;
  const profit = v.bags * v.plannedPrice - cost;
  return profit >= 0 && profit * 100 % cost === 0 && cost * v.minimumPercent % 100 === 0;
}, 'This first case study needs a non-negative planned profit, a whole-number profit percentage and whole-shilling target amounts.');
export const BusinessCaseTaskSchema = z.strictObject({
  skill: z.literal('business-case'), part: z.enum(['total-cost', 'planned-profit', 'decision']), values: BusinessCaseValuesSchema,
});
export const BusinessCaseStudySchema = z.strictObject({
  person: z.string().trim().min(1).max(80), place: z.string().trim().min(1).max(80), values: BusinessCaseValuesSchema,
});
export type BusinessCaseTask = z.infer<typeof BusinessCaseTaskSchema>;
export type BusinessCaseStudy = z.infer<typeof BusinessCaseStudySchema>;
const money = (value: number) => `${value.toLocaleString('en-UG')} shillings`;

export function businessCaseStory(study: BusinessCaseStudy): string {
  const v = study.values;
  return `${study.person} sells beans at a shop in ${study.place}. The trader buys ${v.bags} bags of beans at ${money(v.buyingPrice)} per bag. Transport for all the bags costs ${money(v.transport)}. The trader plans to sell every bag at ${money(v.plannedPrice)}. A buyer offers ${money(v.offer)} for all the bags. The trader wants a profit of at least ${v.minimumPercent}% of the total cost.`;
}

export function businessCasePrompt(part: BusinessCaseTask['part']): string {
  return { 'total-cost': 'Work out the total cost of buying and transporting all the beans.',
    'planned-profit': 'Find the profit from selling all the bags at the planned price. Express this profit as a percentage of the total cost.',
    decision: 'Does the buyer’s offer meet the trader’s profit target? Advise the trader and support your advice with calculations.' }[part];
}
export function businessCasePartLabel(part: BusinessCaseTask['part']): string {
  return { 'total-cost': '(a)', 'planned-profit': '(b)', decision: '(c)' }[part];
}

export function calculateBusinessCase(task: BusinessCaseTask) {
  const v = task.values; const buyingCost = v.bags * v.buyingPrice; const totalCost = buyingCost + v.transport;
  const sales = v.bags * v.plannedPrice; const profit = sales - totalCost;
  const requiredProfit = totalCost * v.minimumPercent / 100; const minimumSales = totalCost + requiredProfit;
  const meetsTarget = v.offer * 100 >= totalCost * (100 + v.minimumPercent);
  const costSteps = `Buying cost = bags × price per bag\n= ${v.bags} × ${v.buyingPrice}\n= ${money(buyingCost)}.\nTotal cost = buying cost + transport\n= ${buyingCost} + ${v.transport}\n= ${money(totalCost)}.`;
  if (task.part === 'total-cost') return { ok: true as const, answer: String(totalCost), explanation: costSteps };
  if (task.part === 'planned-profit') return { ok: true as const, answer: String(profit * 100 / totalCost), explanation: `${costSteps}\nPlanned sales = ${v.bags} × ${v.plannedPrice} = ${money(sales)}.\nProfit = sales − total cost\n= ${sales} − ${totalCost}\n= ${money(profit)}.\nProfit percentage = profit ÷ total cost × 100\n= ${profit} ÷ ${totalCost} × 100\n= ${profit * 100 / totalCost}% profit.` };
  return { ok: true as const, answer: meetsTarget ? 'meets target' : 'does not meet target',
    explanation: `${costSteps}\nMinimum profit needed = ${v.minimumPercent}/100 × ${totalCost}\n= ${money(requiredProfit)}.\nMinimum sales needed = ${totalCost} + ${requiredProfit} = ${money(minimumSales)}.\nThe offer is ${money(v.offer)}. It is ${meetsTarget ? 'at least' : 'less than'} the minimum needed.\nThe offer ${meetsTarget ? 'meets' : 'does not meet'} the target. ${meetsTarget ? 'The trader can accept it if this profit target is the condition.' : 'The trader should not accept it if this profit target is the condition.'}\nAlternative method: offered profit = ${v.offer} − ${totalCost} = ${money(v.offer - totalCost)}. Compare this with the required profit of ${money(requiredProfit)}.` };
}

/** Authored classroom proposal, not an official national marking policy. */
export function businessCaseCriteria(task: BusinessCaseTask): { marks: number; evidence: string }[] {
  const result = calculateBusinessCase(task);
  if (task.part === 'total-cost') return [
    { marks: 1, evidence: 'Uses bags × buying price to find the buying cost.' },
    { marks: 1, evidence: 'Includes transport in the total cost.' },
    { marks: 1, evidence: `Obtains ${money(Number(result.answer))}, with units.` },
  ];
  if (task.part === 'planned-profit') return [
    { marks: 1, evidence: 'Uses bags × planned selling price to find sales.' },
    { marks: 1, evidence: 'Subtracts the full cost from sales.' },
    { marks: 1, evidence: `Uses profit ÷ total cost × 100 and obtains ${result.answer}% profit.` },
  ];
  return [
    { marks: 1, evidence: 'Finds the required minimum profit using the stated percentage and total cost.' },
    { marks: 1, evidence: 'Finds minimum sales needed OR the profit from the offer.' },
    { marks: 1, evidence: 'Makes a valid comparison using consistent amounts and units.' },
    { marks: 1, evidence: `Gives the supported conclusion: ${result.answer}. Accept a valid alternative method.` },
  ];
}
export function businessCaseMarks(task: BusinessCaseTask): number { return businessCaseCriteria(task).reduce((total, criterion) => total + criterion.marks, 0); }
export function businessCaseScoringText(task: BusinessCaseTask): string {
  return `Draft scoring guide (${businessCaseMarks(task)} marks):\n${businessCaseCriteria(task).map((criterion) => `${criterion.marks} mark: ${criterion.evidence}`).join('\n')}\nTeacher review required. Consider later method credit when a learner correctly uses an earlier arithmetic error; confirm the marking policy before use.`;
}
