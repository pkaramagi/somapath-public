import { z } from 'zod';

/**
 * Senior 3 business mathematics and proportion: multipliers for percentage change, depreciation and
 * appreciation, hire purchase, income tax from stated bands, and direct and inverse proportion.
 * Every answer is calculated from the task data with exact integer arithmetic; a task whose result
 * is not a whole shilling (or a whole number of people or objects) is rejected, never rounded.
 */

const Int = (low: number, high: number) => z.int().min(low).max(high);
const fmt = (value: number) => value.toLocaleString('en-UG', { maximumFractionDigits: 6 });
const money = (value: number) => `${fmt(value)} shillings`;

export const PERCENT_CHANGE_UNITS = ['shillings', 'learners', 'litres', 'kilograms', 'bags', 'people', 'visitors', 'trees', 'chickens'] as const;
export const PROPORTION_UNITS = ['workers', 'builders', 'cooks', 'taps', 'members', 'learners', 'days', 'hours', 'minutes', 'kilograms', 'litres', 'shillings',
  'loaves', 'bags', 'cups', 'chapatis', 'pages', 'trips', 'plates', 'metres', 'km/h'] as const;
/** Units that count whole people or objects, plus whole days and minutes; money is always whole shillings. */
const WHOLE_UNITS: ReadonlySet<string> = new Set(['workers', 'builders', 'cooks', 'taps', 'members', 'learners', 'days', 'minutes', 'loaves', 'bags', 'cups', 'chapatis', 'pages', 'trips', 'plates', 'shillings', 'people', 'visitors', 'trees', 'chickens']);

const Change = z.strictObject({ percent: Int(1, 95), direction: z.enum(['increase', 'decrease']) });

export const S3B_TASK_SCHEMAS = [
  /** One or two percentage changes; the multiplier is the product of (100 ± p)/100. `amount` is ignored for 'multiplier' and 'overall'. */
  z.strictObject({ skill: z.literal('percent-change'), amount: Int(0, 100_000_000), unit: z.enum(PERCENT_CHANGE_UNITS), changes: z.array(Change).min(1).max(2), ask: z.enum(['multiplier', 'new-value', 'original', 'overall']) }),
  /** Reducing-balance depreciation or compound appreciation of a value, per year. */
  z.strictObject({ skill: z.literal('depreciation'), value: Int(1000, 2_000_000_000), rate: Int(1, 50), years: Int(1, 6), direction: z.enum(['depreciation', 'appreciation']), ask: z.enum(['value', 'change']) }),
  /**
   * Hire purchase. 'instalments': `count` payments of `instalment` after the deposit.
   * 'interest': the balance plus `interestRate`% of the balance is paid in `count` equal instalments.
   */
  z.strictObject({ skill: z.literal('hire-purchase'), cashPrice: Int(1000, 500_000_000), depositPercent: Int(0, 90), count: Int(1, 60), plan: z.enum(['instalments', 'interest']),
    instalment: Int(0, 100_000_000), interestRate: Int(0, 100), ask: z.enum(['total', 'extra', 'instalment']) }),
  /** Income tax on (income − allowances). Band i runs up to limits[i] at rates[i]; income above the last limit is taxed at the last rate. */
  z.strictObject({ skill: z.literal('income-tax'), income: Int(0, 100_000_000), allowances: Int(0, 10_000_000), limits: z.array(Int(1, 100_000_000)).min(1).max(5), rates: z.array(Int(0, 60)).min(2).max(6), ask: z.enum(['taxable', 'tax', 'net']) }),
  /** y is directly or inversely proportional to x; when x = x1, y = y1. Find y when x = x2. */
  z.strictObject({ skill: z.literal('proportion'), relation: z.enum(['direct', 'inverse']), x1: Int(1, 1_000_000), y1: Int(1, 100_000_000), x2: Int(1, 1_000_000), xUnit: z.enum(PROPORTION_UNITS), yUnit: z.enum(PROPORTION_UNITS) }),
] as const;

const S3BSchema = z.discriminatedUnion('skill', S3B_TASK_SCHEMAS);
export type S3BTask = z.infer<typeof S3BSchema>;
type Of<S extends S3BTask['skill']> = Extract<S3BTask, { skill: S }>;
const S3B_SKILLS: readonly string[] = S3B_TASK_SCHEMAS.map((schema) => schema.shape.skill.value);
export function isS3BTask(task: { skill: string }): task is S3BTask { return S3B_SKILLS.includes(task.skill); }

type Calculation = { ok: true; answer: string; explanation: string } | { ok: false; error: string };
const done = (answer: string | number, lines: readonly string[]): Calculation => ({ ok: true, answer: String(answer), explanation: lines.filter(Boolean).join('\n') });
const invalid = (error: string): Calculation => ({ ok: false, error });

/* ---------- exact helpers ---------- */

/** The integer n divided by 10^places, written without rounding: (115, 2) → "1.15". */
function decimal(n: bigint | number, places: number): string {
  const value = BigInt(n); const negative = value < 0n;
  const digits = (negative ? -value : value).toString().padStart(places + 1, '0');
  const whole = BigInt(digits.slice(0, digits.length - places) || '0').toLocaleString('en-UG');
  const fraction = places ? digits.slice(-places).replace(/0+$/, '') : '';
  return `${negative ? '-' : ''}${whole}${fraction ? `.${fraction}` : ''}`;
}
/** Exact a ÷ b with at most two decimal places, or null. */
function exactQuotient(a: number, b: number): string | null {
  if (b === 0 || (a * 100) % b !== 0) return null;
  return decimal((a * 100) / b, 2);
}
const factorOf = (change: z.infer<typeof Change>) => 100 + (change.direction === 'increase' ? change.percent : -change.percent);
/** The overall multiplier as an exact fraction num / 100^k. */
function multiplier(task: Of<'percent-change'>): { num: number; places: number } {
  return { num: task.changes.reduce((product, change) => product * factorOf(change), 1), places: 2 * task.changes.length };
}
export function multiplierText(task: Pick<Of<'percent-change'>, 'changes'>): string {
  return decimal(task.changes.reduce((product, change) => product * factorOf(change), 1), 2 * task.changes.length).replace(/,/g, '');
}
const changeWords = (change: z.infer<typeof Change>) => `${change.direction === 'increase' ? 'an increase' : 'a decrease'} of ${change.percent}%`;
export function changesText(task: Pick<Of<'percent-change'>, 'changes'>): string { return task.changes.map(changeWords).join(' followed by '); }
/** "increases by 25% and then decreases by 10%" */
export function changeVerbs(task: Pick<Of<'percent-change'>, 'changes'>): string { return task.changes.map((change) => `${change.direction}s by ${change.percent}%`).join(' and then '); }
const PERCENT_NOUNS: Record<Of<'percent-change'>['unit'], string> = { shillings: 'price', learners: 'number of learners', litres: 'volume', kilograms: 'mass', bags: 'number of bags', people: 'number of people', visitors: 'number of visitors', trees: 'number of trees', chickens: 'number of chickens' };
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const subjectOf = (unit: Of<'percent-change'>['unit']) => (WHOLE_UNITS.has(unit) && unit !== 'shillings' ? 'the ' : 'a ') + PERCENT_NOUNS[unit];
/** Counts are written as bare numbers after "the number of …"; money and measures keep their unit. */
const amountOf = (task: Of<'percent-change'>) => (WHOLE_UNITS.has(task.unit) && task.unit !== 'shillings' ? fmt(task.amount) : `${fmt(task.amount)} ${task.unit}`);

function depreciationSteps(task: Of<'depreciation'>): bigint[] {
  const factor = BigInt(100 + (task.direction === 'appreciation' ? task.rate : -task.rate));
  return Array.from({ length: task.years + 1 }, (_, year) => BigInt(task.value) * factor ** BigInt(year));
}
/** Value after `year` years as an exact decimal string, and as a number when it is whole. */
function depreciationValue(task: Of<'depreciation'>, year: number): { text: string; whole: number | null } {
  const scaled = depreciationSteps(task)[year] ?? 0n; const unit = 100n ** BigInt(year);
  return { text: decimal(scaled, 2 * year), whole: scaled % unit === 0n ? Number(scaled / unit) : null };
}
/** A plausible item for a short hire purchase question, from its price. */
const hireItem = (price: number) => (price >= 5_000_000 ? 'a motorcycle' : price >= 2_000_000 ? 'a solar home system' : price >= 1_200_000 ? 'a fridge' : price >= 800_000 ? 'a television' : 'a smartphone');
const yearsText = (years: number) => `${years} year${years === 1 ? '' : 's'}`;

function hirePurchase(task: Of<'hire-purchase'>): { deposit: number; balance: number; interest: number; instalment: number; total: number } | string {
  if ((task.cashPrice * task.depositPercent) % 100 !== 0) return 'The deposit must be a whole number of shillings.';
  const deposit = (task.cashPrice * task.depositPercent) / 100; const balance = task.cashPrice - deposit;
  if (balance <= 0) return 'Something must be left to pay after the deposit.';
  if (task.plan === 'instalments') {
    if (task.instalment <= 0) return 'Give the size of each instalment.';
    const total = deposit + task.count * task.instalment;
    if (total <= task.cashPrice) return 'A hire purchase price is more than the cash price.';
    return { deposit, balance, interest: total - task.cashPrice, instalment: task.instalment, total };
  }
  if (task.interestRate <= 0 || (balance * task.interestRate) % 100 !== 0) return 'The interest must be a whole number of shillings.';
  const interest = (balance * task.interestRate) / 100;
  if ((balance + interest) % task.count !== 0) return 'Each instalment must be a whole number of shillings.';
  return { deposit, balance, interest, instalment: (balance + interest) / task.count, total: task.cashPrice + interest };
}

function taxParts(task: Of<'income-tax'>): { taxable: number; parts: { lower: number; chunk: number; rate: number; tax: number; top: boolean }[]; tax: number } | string {
  if (task.rates.length !== task.limits.length + 1) return 'Each band needs a rate, plus one rate above the last limit.';
  if (task.limits.some((limit, i) => i > 0 && limit <= (task.limits[i - 1] ?? 0))) return 'Band limits must increase.';
  if (task.allowances > task.income) return 'Allowances cannot be more than the income.';
  const taxable = task.income - task.allowances;
  const parts = task.rates.map((rate, i) => {
    const lower = i === 0 ? 0 : task.limits[i - 1] ?? 0; const upper = task.limits[i] ?? Infinity;
    const chunk = Math.max(0, Math.min(taxable, upper) - lower);
    return { lower, chunk, rate, tax: (chunk * rate) / 100, top: i === task.limits.length };
  }).filter((part) => part.chunk > 0);
  if (parts.some((part) => !Number.isInteger(part.tax))) return 'The tax in each band must be a whole number of shillings.';
  return { taxable, parts, tax: parts.reduce((sum, part) => sum + part.tax, 0) };
}
/** Used where the bands are printed as a table built from the task data (see data-tables.ts). */
export const TAX_TABLE_SENTENCE = 'For this question, monthly income tax is charged using the tax bands in the table.';

/** The bands as one sentence each, labelled as the bands for this question only (where no table is printed). */
export function taxBandsText(limits: readonly number[], rates: readonly number[], period = 'monthly'): string {
  const lines = [`For this question, ${period} income tax is charged in bands: the first ${money(limits[0] ?? 0)} of taxable income is taxed at ${rates[0] ?? 0}%.`];
  for (let i = 1; i < limits.length; i++) lines.push(`The next ${money((limits[i] ?? 0) - (limits[i - 1] ?? 0))} is taxed at ${rates[i] ?? 0}%.`);
  lines.push(`Taxable income above ${money(limits.at(-1) ?? 0)} is taxed at ${rates.at(-1) ?? 0}%.`);
  return lines.join(' ');
}

function proportion(task: Of<'proportion'>): string | null {
  const value = task.relation === 'direct' ? exactQuotient(task.y1 * task.x2, task.x1) : exactQuotient(task.y1 * task.x1, task.x2);
  if (value === null || (WHOLE_UNITS.has(task.yUnit) && value.includes('.'))) return null;
  return value.replace(/,/g, '');
}
const unitText = (value: string | number, unit: string) => `${typeof value === 'number' ? fmt(value) : value} ${unit}`;

/* ---------- text ---------- */

export function describeS3BTask(task: S3BTask): string {
  switch (task.skill) {
    case 'percent-change': {
      const noun = PERCENT_NOUNS[task.unit];
      switch (task.ask) {
        case 'multiplier': return task.changes.length === 1 ? `Write down the multiplier for ${changeWords(task.changes[0] ?? { percent: 1, direction: 'increase' })}.` : `A price ${changeVerbs(task)}. Find the single multiplier for the overall change.`;
        case 'overall': return `A price ${changeVerbs(task)}. Find the overall percentage change.`;
        case 'new-value': return `${capital(subjectOf(task.unit))} is ${amountOf(task)}. It ${changeVerbs(task)}. Find the new ${noun}.`;
        case 'original': return `After ${changesText(task)}, ${subjectOf(task.unit)} is ${amountOf(task)}. Find the ${noun} before the change${task.changes.length > 1 ? 's' : ''}.`;
      }
      break;
    }
    case 'depreciation': {
      const thing = task.direction === 'depreciation' ? 'A machine bought for' : 'A plot of land bought for';
      const verb = task.direction === 'depreciation' ? 'depreciates' : 'appreciates';
      const ask = task.ask === 'value' ? `Find its value after ${yearsText(task.years)}.` : `Find the total ${task.direction} in ${yearsText(task.years)}.`;
      return `${thing} ${money(task.value)} ${verb} at ${task.rate}% per annum. ${ask}`;
    }
    case 'hire-purchase': {
      const deposit = task.depositPercent ? `a deposit of ${task.depositPercent}% of the cash price` : 'no deposit';
      const terms = task.plan === 'instalments'
        ? `${deposit} and ${task.count} monthly instalments of ${money(task.instalment)}`
        : `${deposit}. The balance plus interest of ${task.interestRate}% of the balance is paid in ${task.count} equal monthly instalments`;
      const ask = { total: 'Find the hire purchase price.', extra: 'How much more than the cash price is paid on hire purchase?', instalment: 'Find each monthly instalment.' }[task.ask];
      return `The cash price of ${hireItem(task.cashPrice)} is ${money(task.cashPrice)}. On hire purchase, the terms are ${terms}. ${ask}`;
    }
    case 'income-tax': {
      const earns = task.allowances ? `A worker's gross monthly income is ${money(task.income)}, of which ${money(task.allowances)} is tax-free allowances.` : `A worker's monthly taxable income is ${money(task.income)}.`;
      const ask = { taxable: "Find the worker's monthly taxable income.", tax: "Find the worker's monthly income tax.", net: "Find the worker's monthly income after tax." }[task.ask];
      return `${TAX_TABLE_SENTENCE} ${earns} ${ask}`;
    }
    case 'proportion': return `y is ${task.relation === 'direct' ? 'directly' : 'inversely'} proportional to x. When x = ${fmt(task.x1)}, y = ${fmt(task.y1)}. Find y when x = ${fmt(task.x2)}.`;
  }
}
export function s3bItemText(task: S3BTask): string { return describeS3BTask(task); }
export function s3bKeyNumbers(task: S3BTask): number[] {
  const big = (values: readonly number[]) => values.filter((value) => value > 1);
  switch (task.skill) {
    case 'percent-change': return big([...(['new-value', 'original'].includes(task.ask) ? [task.amount] : []), ...task.changes.map((change) => change.percent)]);
    case 'depreciation': return big([task.value, task.rate, task.years]);
    case 'hire-purchase': return big([task.cashPrice, task.depositPercent, task.count, task.plan === 'instalments' ? task.instalment : task.interestRate]);
    // The tax-band table states each band's upper limit (see data-tables.ts).
    case 'income-tax': return big([task.income, task.allowances, ...task.limits, ...task.rates]);
    case 'proportion': return big([task.x1, task.y1, task.x2]);
  }
}

/* ---------- calculation ---------- */

function percentChange(task: Of<'percent-change'>): Calculation {
  const { num, places } = multiplier(task); const den = 10 ** places;
  const m = decimal(num, places).replace(/,/g, '');
  const each = task.changes.map((change) => change.direction === 'increase'
    ? `An increase of ${change.percent}% gives 100% + ${change.percent}% = ${factorOf(change)}% of the amount, so the multiplier is ${factorOf(change)} ÷ 100 = ${decimal(factorOf(change), 2)}.`
    : `A decrease of ${change.percent}% leaves 100% − ${change.percent}% = ${factorOf(change)}% of the amount, so the multiplier is ${factorOf(change)} ÷ 100 = ${decimal(factorOf(change), 2)}.`);
  const lines = ['A multiplier is the number you multiply by to make a percentage change in one step.', ...each,
    ...(task.changes.length > 1 ? [`For one change after another, multiply the multipliers: ${task.changes.map((change) => decimal(factorOf(change), 2)).join(' × ')} = ${m}.`] : [])];
  const noun = PERCENT_NOUNS[task.unit];
  if (num === den) return invalid('The changes cancel out, so there is no overall change.');
  switch (task.ask) {
    case 'multiplier': return done(m, [...lines, `Multiplier = ${m}.`]);
    case 'overall': {
      const percent = decimal(Math.abs(num - den), places - 2).replace(/,/g, '');
      const word = num > den ? 'increase' : 'decrease';
      return done(`${percent}% ${word}`, [...lines, `The multiplier ${m} is ${num > den ? 'more' : 'less'} than 1, so there is an overall ${word}.`,
        `Overall change = (${m} − 1) × 100% = ${num > den ? '' : '−'}${percent}%.`, `Answer: ${percent}% ${word}.`]);
    }
    case 'new-value': {
      if (task.amount <= 0 || (task.amount * num) % den !== 0) return invalid(`The new ${noun} must be a whole number of ${task.unit}.`);
      const result = (task.amount * num) / den;
      return done(result, [...lines, `New ${noun} = original × multiplier = ${fmt(task.amount)} × ${m} = ${unitText(result, task.unit)}.`]);
    }
    case 'original': {
      if (task.amount <= 0 || (task.amount * den) % num !== 0) return invalid(`The original ${noun} must be a whole number of ${task.unit}.`);
      const result = (task.amount * den) / num;
      return done(result, [...lines, `Original × ${m} = ${fmt(task.amount)}, so divide by the multiplier.`, `Original ${noun} = ${fmt(task.amount)} ÷ ${m} = ${unitText(result, task.unit)}.`,
        `Check: ${fmt(result)} × ${m} = ${fmt(task.amount)}.`]);
    }
  }
}

function depreciation(task: Of<'depreciation'>): Calculation {
  const final = depreciationValue(task, task.years);
  if (final.whole === null) return invalid('Choose a value that gives a whole number of shillings.');
  const down = task.direction === 'depreciation';
  const factor = decimal(100 + (down ? -task.rate : task.rate), 2);
  const lines = [down ? `Depreciation is a fall in value over time. Each year the value falls by ${task.rate}% of its value at the start of that year.` : `Appreciation is a rise in value over time. Each year the value rises by ${task.rate}% of its value at the start of that year.`,
    `Multiplier for one year = 1 ${down ? '−' : '+'} ${task.rate}/100 = ${factor}.`,
    `Value after ${yearsText(task.years)} = ${fmt(task.value)} × ${factor}^${task.years}.`,
    ...(task.years > 1 && task.years <= 4 ? Array.from({ length: task.years }, (_, i) => `After year ${i + 1}: ${depreciationValue(task, i).text} × ${factor} = ${depreciationValue(task, i + 1).text}.`) : []),
    `Value after ${yearsText(task.years)} = ${money(final.whole)}.`];
  if (task.ask === 'value') return done(final.whole, lines);
  const change = Math.abs(final.whole - task.value);
  return done(change, [...lines, `Total ${task.direction} = ${down ? `${fmt(task.value)} − ${fmt(final.whole)}` : `${fmt(final.whole)} − ${fmt(task.value)}`} = ${money(change)}.`]);
}

function hirePurchaseCalculation(task: Of<'hire-purchase'>): Calculation {
  const result = hirePurchase(task);
  if (typeof result === 'string') return invalid(result);
  if (task.ask === 'instalment' && task.plan !== 'interest') return invalid('The instalment is already given.');
  const { deposit, balance, interest, instalment, total } = result;
  const lines = ['Hire purchase means paying a deposit, taking the item home, and paying the rest in instalments (equal regular payments).',
    task.depositPercent ? `Deposit = ${task.depositPercent}% of ${fmt(task.cashPrice)} = ${fmt(task.cashPrice)} × ${task.depositPercent} ÷ 100 = ${money(deposit)}.` : 'There is no deposit.',
    ...(task.plan === 'instalments'
      ? [`Instalments = ${task.count} × ${fmt(instalment)} = ${money(task.count * instalment)}.`, `Hire purchase price = deposit + instalments = ${fmt(deposit)} + ${fmt(task.count * instalment)} = ${money(total)}.`]
      : [`Balance = cash price − deposit = ${fmt(task.cashPrice)} − ${fmt(deposit)} = ${money(balance)}.`, `Interest = ${task.interestRate}% of ${fmt(balance)} = ${fmt(balance)} × ${task.interestRate} ÷ 100 = ${money(interest)}.`,
        `Amount paid in instalments = ${fmt(balance)} + ${fmt(interest)} = ${money(balance + interest)}.`, `Each instalment = ${fmt(balance + interest)} ÷ ${task.count} = ${money(instalment)}.`,
        ...(task.ask === 'instalment' ? [] : [`Hire purchase price = deposit + instalments = ${fmt(deposit)} + ${fmt(balance + interest)} = ${money(total)}.`])])];
  if (task.ask === 'instalment') return done(instalment, lines);
  if (task.ask === 'total') return done(total, lines);
  return done(interest, [...lines, `Extra paid (the cost of buying on credit) = hire purchase price − cash price = ${fmt(total)} − ${fmt(task.cashPrice)} = ${money(interest)}.`]);
}

function incomeTax(task: Of<'income-tax'>): Calculation {
  const result = taxParts(task);
  if (typeof result === 'string') return invalid(result);
  const { taxable, parts, tax } = result;
  const taxableLine = task.allowances
    ? `Taxable income = gross income − tax-free allowances = ${fmt(task.income)} − ${fmt(task.allowances)} = ${money(taxable)}.`
    : `Taxable income = ${money(taxable)} (there are no tax-free allowances).`;
  if (task.ask === 'taxable') return done(taxable, ['Tax-free allowances are not taxed, so take them away from the gross income.', taxableLine]);
  if (tax === 0 && task.ask === 'tax') return invalid('Choose an income that pays some tax.');
  const bandLines = parts.map((part, i) => {
    const label = i === 0 ? `First ${fmt(part.chunk)}` : part.top || i === parts.length - 1 ? `Remaining ${fmt(part.chunk)}` : `Next ${fmt(part.chunk)}`;
    return `${label} at ${part.rate}%: ${fmt(part.chunk)} × ${part.rate} ÷ 100 = ${money(part.tax)}.`;
  });
  const lines = [taxableLine, 'Split the taxable income into the bands, and tax each part at the rate for its band.', ...bandLines,
    `Income tax = ${parts.map((part) => fmt(part.tax)).join(' + ')} = ${money(tax)}.`];
  if (task.ask === 'tax') return done(tax, lines);
  return done(task.income - tax, [...lines, `Income after tax = gross income − income tax = ${fmt(task.income)} − ${fmt(tax)} = ${money(task.income - tax)}.`]);
}

function proportionCalculation(task: Of<'proportion'>): Calculation {
  if (task.x1 === task.x2) return invalid('Choose a different second value.');
  const value = proportion(task);
  if (value === null) return invalid(WHOLE_UNITS.has(task.yUnit) ? `The answer must be a whole number of ${task.yUnit}.` : 'Choose values that give an exact answer.');
  const [x1, y1, x2] = [fmt(task.x1), fmt(task.y1), fmt(task.x2)];
  const answer = `${Number(value).toLocaleString('en-UG', { maximumFractionDigits: 2 })} ${task.yUnit}`;
  if (task.relation === 'direct') {
    return done(value, ['In direct proportion, both quantities change by the same factor: when one doubles, the other doubles, so y ÷ x stays the same.',
      `${task.x2 > task.x1 ? 'More' : 'Fewer'} ${task.xUnit} means ${task.x2 > task.x1 ? 'more' : 'fewer'} ${task.yUnit}.`,
      `y = ${y1} × ${x2} ÷ ${x1} = ${fmt(task.y1 * task.x2)} ÷ ${x1} = ${answer}.`]);
  }
  return done(value, ['In inverse proportion, when one quantity is multiplied by a number, the other is divided by the same number, so x × y stays the same.',
    `${task.x2 > task.x1 ? 'More' : 'Fewer'} ${task.xUnit} means ${task.x2 > task.x1 ? 'fewer' : 'more'} ${task.yUnit}.`,
    `x × y = ${x1} × ${y1} = ${fmt(task.x1 * task.y1)}.`, `y = ${fmt(task.x1 * task.y1)} ÷ ${x2} = ${answer}.`,
    `Check: ${x2} × ${value} = ${fmt(task.x1 * task.y1)}.`]);
}

export function calculateS3BTask(task: S3BTask): Calculation {
  switch (task.skill) {
    case 'percent-change': return percentChange(task);
    case 'depreciation': return depreciation(task);
    case 'hire-purchase': return hirePurchaseCalculation(task);
    case 'income-tax': return incomeTax(task);
    case 'proportion': return proportionCalculation(task);
  }
}

/* ---------- answers ---------- */

export function s3bAnswerText(task: S3BTask, answer: string): string {
  const number = Number(answer);
  switch (task.skill) {
    case 'percent-change': return task.ask === 'new-value' || task.ask === 'original' ? unitText(number, task.unit) : answer;
    case 'proportion': return unitText(number, task.yUnit);
    default: return money(number);
  }
}
const numberIn = (text: string) => { const match = /-?\d[\d,]*(?:\.\d+)?/.exec(text.replace(/[−–]/g, '-')); return match ? Number(match[0].replace(/,/g, '')) : null; };
export function s3bAnswerMatches(task: S3BTask, expected: string, actual: string): boolean {
  const left = numberIn(expected); const right = numberIn(actual);
  if (left === null || right === null) return false;
  if (task.skill === 'percent-change' && task.ask === 'overall') {
    const falls = (text: string) => /decrease|reduc|fall|loss|-|−/.test(text.toLowerCase());
    return Math.abs(left) === Math.abs(right) && falls(expected) === falls(actual);
  }
  return left === right;
}
