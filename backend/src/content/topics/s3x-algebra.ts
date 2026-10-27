import { CURRENCIES, functionText, generalLineText, matrixText, type S34Task } from '@somapath/shared';
import type { Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, he, open, task } from '../s2-kit.ts';
import type { SkillNote, TopicNote } from '../topic-notes.ts';
import type { Build, ExtendedItem, GuidedItem, IntegrationItem, QuestionBody, TopicBuilder } from '../types.ts';

/**
 * Senior 3 outcomes SLINE-D, SLINE-E, BUS3-B, BUS3-D, MAT-C, MAT-D, SIMEQ-A and SIMEQ-B.
 * Every answer comes from the shared calculation; stories only set the scene and ask the question.
 */

type Gradient = Extract<S34Task, { skill: 'line-gradient' }>;
type Through = Extract<S34Task, { skill: 'line-through' }>;
type Compound = Extract<S34Task, { skill: 'compound-interest' }>;
type Currency = Extract<S34Task, { skill: 'currency' }>;
type CurrencyName = Currency['currency'];
type Matrix = Extract<S34Task, { skill: 'matrix-2x2' }>;
type Entries = Matrix['entries'];
type Simultaneous = Extract<S34Task, { skill: 'simultaneous' }>;
type Method = Simultaneous['method'];
type Point = [number, number];

/* ---------- shared helpers ---------- */

const minus = (value: number) => (value < 0 ? `−${-value}` : String(value));
const pointText = ([x, y]: readonly number[]) => `(${minus(x ?? 0)}, ${minus(y ?? 0)})`;
const lineText = (m: number, k: number) => `y = ${functionText(m, k, false)}`;
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const outcomeCode = (build: Build) => build.objectiveId.split('-').slice(-2).join('-');
const nonZero = (build: Build, low: number, high: number) => { let value = 0; while (value === 0) value = build.rng.int(low, high); return value; };
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
/** A fraction in lowest terms, written with the printed minus sign. */
function fraction(n: number, d: number): string {
  const sign = (n < 0) !== (d < 0) && n !== 0 ? '−' : '';
  const g = gcd(n, d) || 1; const top = Math.abs(n) / g; const bottom = Math.abs(d) / g;
  return `${sign}${bottom === 1 ? top : `${top}/${bottom}`}`;
}
/** Numbers written in a·x + b·y = c: a coefficient of 1 is not printed. */
const lineFacts = (a: number, b: number, c: number) => [...[a, b].map(Math.abs).filter((v) => v > 1), Math.abs(c)];
const slopeFacts = (m: number, k: number) => [...(Math.abs(m) > 1 ? [Math.abs(m)] : []), ...(k !== 0 ? [Math.abs(k)] : [])];

/* ---------- SLINE-D: the gradient from an equation ---------- */

function gradientTask(build: Build, fractional: boolean): Gradient {
  return checked((): Gradient => {
    const sign = build.rng.pick([-1, 1]);
    let a: number; let b: number;
    if (!fractional) {
      b = build.rng.int(1, build.level === 0 ? 3 : 4);
      a = sign * b * build.rng.int(1, Math.floor(12 / b));
    } else {
      b = build.rng.int(2, build.level === 2 ? 6 : 5);
      a = build.rng.int(1, 9); while (a % b === 0) a = build.rng.int(1, 9);
      a *= sign;
    }
    if (build.level === 2 && build.rng.chance(0.4)) b = -b;
    return { skill: 'line-gradient', a, b, c: nonZero(build, -20, 30) };
  });
}
const GRADIENT_FRAMES: readonly ((p: Character, place: string, line: string) => string)[] = [
  (p, place, line) => `${p.name}, a road engineer in ${place}, draws a new straight road on a grid plan of the town. The edge of the road follows the line ${line}. The gradient tells us how steep a line is: how much y changes when x increases by 1. Make y the subject, so the equation has the form y = mx + c; the number m is the gradient. Find the gradient of the road on the plan.`,
  (p, place, line) => `${p.name}, a carpenter in ${place}, draws the side of a roof on squared paper. One rafter lies along the line ${line}. A steeper rafter has a gradient further from 0, so rain runs off faster. Rearrange the equation into the form y = mx + c and state the gradient of the rafter.`,
  (p, place, line) => `A builder in ${place}, ${p.name}, plans a wheelchair ramp at a health centre. On the drawing, the top edge of the ramp follows the line ${line}. Move the x term to the right-hand side, then divide every term by the number in front of y. Write the gradient of the ramp line.`,
  (p, place, line) => `${p.name}, a plumber in ${place}, lays a straight water pipe across a farm. On the farm plan, the pipe follows the line ${line}. Write the equation as y = mx + c. What is the gradient of the pipe on the plan?`,
  (p, place, line) => `At a revision session in ${place}, ${p.name} picks a card that says: "State the gradient of the line ${line}." In the form y = mx + c, the gradient is the number that multiplies x. Give the gradient as a whole number or as a fraction in its lowest terms.`,
  (p, place, line) => `${p.name}, a land surveyor in ${place}, records a straight boundary between two plots as the line ${line} on the survey grid. Find the gradient of the boundary by writing the equation in the form y = mx + c.`,
  (p, place, line) => `${p.name}, a teacher in ${place}, draws the line ${line} on the chalkboard and asks the class how steep it is. A line that rises from left to right has a positive gradient; a line that falls has a negative gradient. Rearrange the equation to y = mx + c and state the gradient.`,
];

/* ---------- SLINE-E: parallel and perpendicular lines ---------- */

function throughTask(build: Build, relation: Through['relation']): Through {
  return checked((): Through => {
    const k = build.rng.int(-9, 9);
    if (relation === 'perpendicular') {
      const m = build.rng.pick(build.level === 0 ? [1, 2, 3] : [-3, -2, -1, 1, 2, 3]);
      const reach = Math.floor(12 / Math.abs(m));
      const t = build.level === 0 ? build.rng.int(1, Math.min(3, reach)) : nonZero(build, -Math.min(4, reach), Math.min(4, reach));
      return { skill: 'line-through', m, k, point: [m * t, build.rng.int(build.level === 0 ? 0 : -8, 8)], relation };
    }
    const m = build.level === 0 ? build.rng.int(1, 4) : nonZero(build, -5, 5);
    let point: Point = [build.rng.int(-8, 8), build.rng.int(-8, 8)];
    while (point[1] === m * point[0] + k) point = [build.rng.int(-8, 8), build.rng.int(-8, 8)];
    if (build.level === 0) point = [Math.abs(point[0]), Math.abs(point[1])];
    if (point[1] === m * point[0] + k) point[1] += 1;
    return { skill: 'line-through', m, k, point, relation };
  });
}
const relationWords = (relation: Through['relation']) => (relation === 'parallel' ? 'parallel to' : 'perpendicular to (at right angles to)');
const relationTip = (relation: Through['relation']) => (relation === 'parallel' ? 'Parallel lines have the same gradient.' : 'When two lines are perpendicular, their gradients multiply to give −1.');
const THROUGH_FRAMES: readonly ((p: Character, place: string, v: Through) => string)[] = [
  (p, place, v) => `On a grid plan of ${place}, the main road follows the line ${lineText(v.m, v.k)}. ${p.name}, a road engineer, plans a feeder road that passes the school gate at ${pointText(v.point)} and is ${relationWords(v.relation)} the main road. ${relationTip(v.relation)} Find the equation of the feeder road in the form y = mx + c.`,
  (p, place, v) => `${p.name}, a farmer near ${place}, draws ${p.his} land on a grid. The river bank is the line ${lineText(v.m, v.k)}. ${he(p)} wants a straight fence through the corner post at ${pointText(v.point)}, ${relationWords(v.relation)} the river bank. ${relationTip(v.relation)} Find the equation of the fence line.`,
  (p, place, v) => `The games teacher at a school in ${place}, ${p.name}, marks a new pitch on a grid plan. The touchline follows ${lineText(v.m, v.k)}. A line of cones must pass through ${pointText(v.point)} and be ${relationWords(v.relation)} the touchline. ${relationTip(v.relation)} Find the equation of the line of cones.`,
  (p, place, v) => `${p.name}, an agricultural extension officer in ${place}, plans an irrigation channel on a rice scheme. On the scheme map, the main canal is the line ${lineText(v.m, v.k)}. The new channel starts at the pump at ${pointText(v.point)} and must be ${relationWords(v.relation)} the canal. Use the gradient of the canal and the point to find c. Write the equation of the new channel.`,
  (p, place, v) => `${p.name}, an electrician in ${place}, is putting up a new power line. On the site plan, the old power line follows ${lineText(v.m, v.k)}. The new line must pass through the transformer at ${pointText(v.point)} and be ${relationWords(v.relation)} the old line. ${relationTip(v.relation)} Find the equation of the new power line.`,
  (p, place, v) => `In a mathematics club in ${place}, ${p.name} is given the line ${lineText(v.m, v.k)} and the point ${pointText(v.point)}. Find the equation of the line through the point that is ${relationWords(v.relation)} the given line. Substitute the point into y = mx + c to find c, and check your answer.`,
  (p, place, v) => `The market manager in ${place}, ${p.name}, plans rows of stalls on a grid plan of the market. The first row runs along the line ${lineText(v.m, v.k)}. A walkway must pass the water tap at ${pointText(v.point)} and be ${relationWords(v.relation)} the first row. ${relationTip(v.relation)} Write the equation of the walkway.`,
];

/* ---------- BUS3-B: compound interest ---------- */

interface CompoundFrame { kind: 'save' | 'loan'; rates: [number, number]; principal: [number, number]; story: (p: Character, place: string, v: Compound) => string }
const years = (n: number) => count(n, 'year');
function compoundQuestion(p: Character, v: Compound, kind: CompoundFrame['kind']): string {
  if (kind === 'save') return v.ask === 'amount' ? `How much will be in the account after ${years(v.years)}? Give your answer to the nearest shilling.` : `How much compound interest will the money earn in ${years(v.years)}? Give your answer to the nearest shilling.`;
  return v.ask === 'amount' ? `If nothing is paid back, how much will ${p.he} owe after ${years(v.years)}? Give your answer to the nearest shilling.` : `If nothing is paid back, how much compound interest will be charged in ${years(v.years)}? Give your answer to the nearest shilling.`;
}
const COMPOUND_FRAMES: readonly CompoundFrame[] = [
  { kind: 'save', rates: [8, 12], principal: [5, 60], story: (p, place, v) => `${p.name}, the treasurer of a SACCO in ${place}, explains the savings account to a new member. The member deposits ${fmt(v.principal)} shillings, and the SACCO pays ${v.rate}% per annum compound interest. Each year the interest is added to the savings, so the next year's interest is worked out on a bigger amount. ${compoundQuestion(p, v, 'save')}` },
  { kind: 'save', rates: [6, 11], principal: [10, 80], story: (p, place, v) => `${p.name}, a parent in ${place}, puts ${fmt(v.principal)} shillings on a fixed deposit at a bank to pay school fees later. The bank pays ${v.rate}% per annum, compounded yearly. The amount after n years is P × (1 + r/100)^n, where P is the money deposited and r is the rate. ${compoundQuestion(p, v, 'save')}` },
  { kind: 'loan', rates: [18, 28], principal: [10, 50], story: (p, place, v) => `${p.name}, a hairdresser in ${place}, borrows ${fmt(v.principal)} shillings from a microfinance company to buy new hair dryers. The company charges ${v.rate}% per annum compound interest. Interest is added to the loan at the end of each year, and the next year's interest is charged on the new total. ${compoundQuestion(p, v, 'loan')}` },
  { kind: 'loan', rates: [12, 18], principal: [30, 90], story: (p, place, v) => `${p.name}, a primary school teacher in ${place}, takes a loan of ${fmt(v.principal)} shillings from a teachers' SACCO to buy a motorcycle. The SACCO charges ${v.rate}% per annum compound interest. Multiply by (1 + ${v.rate}/100) once for each year. ${compoundQuestion(p, v, 'loan')}` },
  { kind: 'loan', rates: [15, 25], principal: [15, 40], story: (p, place, v) => `${p.name}, a dairy farmer near ${place}, borrows ${fmt(v.principal)} shillings from a microfinance institution to buy a heifer. The interest rate is ${v.rate}% per annum, compounded every year. ${compoundQuestion(p, v, 'loan')}` },
  { kind: 'save', rates: [9, 14], principal: [2, 30], story: (p, place, v) => `The members of a youth group in ${place} raised ${fmt(v.principal)} shillings at a fundraising. ${p.name}, the chairperson, saves the money in a SACCO account that pays ${v.rate}% per annum compound interest, so the interest also earns interest. ${compoundQuestion(p, v, 'save')}` },
  { kind: 'save', rates: [7, 13], principal: [10, 100], story: (p, place, v) => `${p.name}, a coffee farmer near ${place}, invests ${fmt(v.principal)} shillings from the coffee harvest in an investment club. The club pays ${v.rate}% per annum compound interest. Find the growth factor 1 + ${v.rate}/100 and raise it to the power of the number of years. ${compoundQuestion(p, v, 'save')}` },
];
function compoundTask(build: Build, frame: Pick<CompoundFrame, 'rates' | 'principal'> & { kind?: CompoundFrame['kind'] }, ask: Compound['ask']): Compound {
  const [low, high] = frame.principal;
  const top = build.level === 0 ? low + Math.ceil((high - low) / 3) : high;
  const n = build.level === 0 ? 2 : build.level === 1 ? build.rng.int(2, 3) : build.rng.int(3, frame.kind === 'loan' ? 4 : 5);
  return checked((): Compound => ({ skill: 'compound-interest', principal: build.rng.int(low, top) * 100_000, rate: build.rng.int(...frame.rates), years: n, ask }));
}

/* ---------- BUS3-D: converting currencies ---------- */

const SINGULAR: Record<CurrencyName, string> = { 'US dollars': 'US dollar', euros: 'euro', 'pounds sterling': 'pound sterling', 'Kenya shillings': 'Kenya shilling' };
const rateText = (currency: CurrencyName) => `1 ${SINGULAR[currency]} = ${fmt(CURRENCIES[currency])} Uganda shillings`;
/** A realistic amount of the foreign currency, in whole units. */
function foreignAmount(build: Build, currency: CurrencyName): number {
  const ranges: Record<'kes' | 'usd' | 'other', [number, number][]> = { kes: [[10, 100], [20, 300], [50, 900]], usd: [[2, 30], [5, 80], [10, 150]], other: [[2, 20], [4, 60], [10, 200]] };
  const kind = currency === 'Kenya shillings' ? 'kes' : currency === 'US dollars' ? 'usd' : 'other';
  const [low, high] = ranges[kind][build.level] ?? [5, 50];
  return build.rng.int(low, high) * { kes: 100, usd: 10, other: 5 }[kind];
}
function currencyTask(build: Build, currency: CurrencyName, direction: Currency['direction']): Currency {
  const units = foreignAmount(build, currency);
  return checked((): Currency => ({ skill: 'currency', amount: direction === 'to-ugx' ? units : units * CURRENCIES[currency], currency, direction }));
}
const changeTip = (v: Currency) => (v.direction === 'to-ugx' ? 'To change into Uganda shillings, multiply by the rate.' : `Each ${SINGULAR[v.currency]} costs ${fmt(CURRENCIES[v.currency])} Uganda shillings, so divide by the rate.`);
const CURRENCY_FRAMES: readonly { currencies: CurrencyName[]; story: (p: Character, place: string, v: Currency) => string }[] = [
  { currencies: ['Kenya shillings'], story: (p, _place, v) => (v.direction === 'to-ugx'
    ? `${p.name} sells tomatoes at the market in Busia, and many customers come from the Kenyan side of the border. Today ${p.he} was paid ${fmt(v.amount)} Kenya shillings. A money changer gives ${rateText(v.currency)}. ${changeTip(v)} How many Uganda shillings does ${p.he} get?`
    : `${p.name}, a trader in Busia, crosses the border to buy cooking pans on the Kenyan side. ${he(p)} changes ${fmt(v.amount)} Uganda shillings into Kenya shillings at a rate of ${rateText(v.currency)}. ${changeTip(v)} How many Kenya shillings does ${p.he} receive?`) },
  { currencies: ['Kenya shillings'], story: (p, _place, v) => (v.direction === 'to-ugx'
    ? `${p.name} drives a lorry of sugar from Jinja to Nairobi through the Malaba border post near Tororo. On the way back, ${p.he} has ${fmt(v.amount)} Kenya shillings left from ${p.his} travel allowance. The bureau at the border uses ${rateText(v.currency)}. How many Uganda shillings is this money worth?`
    : `${p.name} drives a fuel tanker from Tororo into Kenya through the Malaba border post. Before crossing, ${p.he} changes ${fmt(v.amount)} Uganda shillings to pay for meals and parking in Kenya. The rate is ${rateText(v.currency)}. How many Kenya shillings does ${p.he} get?`) },
  { currencies: ['US dollars', 'euros'], story: (p, _place, v) => (v.direction === 'to-ugx'
    ? `${p.name} is a tour guide in Kasese who leads visitors on walks in the Rwenzori Mountains. A group of tourists pays ${fmt(v.amount)} ${v.currency} for a three-day walk. The bank in Kasese uses ${rateText(v.currency)}. ${changeTip(v)} How much is the payment in Uganda shillings?`
    : `${p.name}, a tour guide in Kasese, helps a visitor who is flying home. The visitor has ${fmt(v.amount)} Uganda shillings left and wants ${v.currency}. The forex bureau uses ${rateText(v.currency)}. How many ${v.currency} will the visitor receive?`) },
  { currencies: ['US dollars'], story: (p, place, v) => (v.direction === 'to-ugx'
    ? `${p.name} runs a phone repair shop in ${place} and orders spare parts from a website that shows prices in US dollars. The order costs ${fmt(v.amount)} US dollars. The bank charges ${p.his} card at ${rateText(v.currency)}. How much does the order cost in Uganda shillings?`
    : `${p.name} runs a phone repair shop in ${place}. ${he(p)} has ${fmt(v.amount)} Uganda shillings to spend on spare parts from a website that sells in US dollars. The bank uses ${rateText(v.currency)}. ${changeTip(v)} How many US dollars can ${p.he} spend?`) },
  { currencies: ['pounds sterling'], story: (p, place, v) => (v.direction === 'to-ugx'
    ? `${p.name}'s older sibling works as a nurse in Britain and sends ${fmt(v.amount)} pounds sterling to the family in ${place} for school fees. The money transfer company uses ${rateText(v.currency)}. ${changeTip(v)} How many Uganda shillings does the family receive?`
    : `${p.name}, a laboratory assistant in ${place}, registers for an online course run by a college in Britain. ${he(p)} pays ${fmt(v.amount)} Uganda shillings, and the bank uses ${rateText(v.currency)}. What is the course fee in pounds sterling?`) },
  { currencies: ['euros', 'pounds sterling', 'US dollars'], story: (p, _place, v) => (v.direction === 'to-ugx'
    ? `${p.name}, an accounts assistant at a district office, comes back to Entebbe airport from a workshop abroad with ${fmt(v.amount)} ${v.currency}. The forex bureau at the airport uses ${rateText(v.currency)}. How many Uganda shillings will ${p.he} receive?`
    : `Before flying from Entebbe to a workshop abroad, ${p.name}, an accounts assistant at a district office, changes ${fmt(v.amount)} Uganda shillings into ${v.currency} at the airport forex bureau. The rate is ${rateText(v.currency)}. ${changeTip(v)} How many ${v.currency} does ${p.he} get?`) },
  { currencies: ['US dollars', 'euros'], story: (p, _place, v) => (v.direction === 'to-ugx'
    ? `${p.name} manages a lodge near Kisoro where visitors stay before they trek to see mountain gorillas. A family pays ${fmt(v.amount)} ${v.currency} for their rooms. The lodge's bank uses ${rateText(v.currency)}. How much is the payment in Uganda shillings?`
    : `${p.name} manages a lodge near Kisoro. A visitor pays a bill of ${fmt(v.amount)} Uganda shillings and asks how much that is in ${v.currency}. The rate is ${rateText(v.currency)}. Find the bill in ${v.currency}.`) },
];

/* ---------- MAT-C and MAT-D: determinant and inverse of a 2 × 2 matrix ---------- */

const det = ([a, b, c, d]: Entries) => a * d - b * c;
function entrySize(build: Build): [number, number] { return ([[1, 6], [-6, 9], [-9, 12]] as const)[build.level] as [number, number]; }
function randomMatrix(build: Build, accept: (entries: Entries) => boolean, size = entrySize(build)): Entries {
  for (let attempt = 0; attempt < 2000; attempt++) {
    const entries: Entries = [nonZero(build, ...size), build.rng.int(...size), build.rng.int(...size), nonZero(build, ...size)];
    if (accept(entries)) return entries;
  }
  throw new Error('Could not prepare a matrix.');
}
/** An invertible matrix with a small determinant, so the inverse has simple fractions (whole numbers at the easy level). */
const invertible = (build: Build, size = entrySize(build)) => randomMatrix(build, (e) => { const d = Math.abs(det(e)); return d !== 0 && d <= ([1, 5, 8][build.level] ?? 5); }, size);
/** A singular matrix: the second row is a multiple of the first. */
function singular(build: Build): Entries {
  for (let attempt = 0; attempt < 200; attempt++) {
    const a = nonZero(build, 1, 5) * build.rng.pick(build.level === 0 ? [1] : [-1, 1]); const b = nonZero(build, -5, 5);
    const k = build.rng.pick(build.level === 0 ? [2, 3] : [-2, 2, 3]);
    if (Math.abs(a * k) <= 12 && Math.abs(b * k) <= 12) return build.rng.chance(0.5) ? [a, b, a * k, b * k] : [a * k, b * k, a, b];
  }
  return [2, 4, 1, 2];
}
const matrixTask = (entries: Entries, operation: Matrix['operation']): Matrix => checked((): Matrix => ({ skill: 'matrix-2x2', entries, operation }));
const DETERMINANT_FRAMES: readonly ((p: Character, place: string, m: string) => string)[] = [
  (p, place, m) => `${p.name} runs a coding club at a school in ${place}. The club codes messages with the key matrix ${m}. A key can be used only if its determinant is not 0. For a matrix (a b over c d), the determinant is ad − bc. Find the determinant of the key.`,
  (p, place, m) => `${p.name}, a fashion designer in ${place}, changes a kitenge pattern on a computer with the matrix ${m}. The determinant tells how many times bigger the area of the pattern becomes (ignore a minus sign). Find the determinant of the matrix.`,
  (p, place, m) => `At a market in ${place}, ${p.name} writes two price equations and puts their numbers into the matrix ${m}. If the determinant of this matrix is 0, the equations do not have one clear answer. Multiply the numbers on the leading diagonal (top left and bottom right) and take away the product of the other two numbers. Find the determinant.`,
  (p, place, m) => `${p.name}, a game designer in ${place}, moves shapes on a phone screen using the matrix ${m}. Before using it, ${p.he} checks its determinant: ad − bc for a matrix (a b over c d). Work out the determinant, taking care with negative numbers.`,
  (p, place, m) => `At a revision camp in ${place}, ${p.name} picks a quiz card that shows the matrix ${m}. The card asks for its determinant. Find it, and say whether the matrix is singular (determinant 0).`,
  (p, place, m) => `${p.name}, an architect in ${place}, stretches a floor plan on a computer with the matrix ${m}. The area of the new plan equals the old area multiplied by the size of the determinant. Find the determinant of the matrix.`,
  (p, place, m) => `${p.name} checks a classmate's homework in a library in ${place}. The question was to find the determinant of ${m}. Work it out yourself: ad − bc, where a, b, c and d are the entries in reading order.`,
];
const INVERSE_FRAMES: readonly ((p: Character, place: string, m: string) => string)[] = [
  (p, place, m) => `${p.name} runs a coding club in ${place}. A message was coded with the key matrix ${m}. To decode it, the club needs the inverse of the key. A matrix has an inverse only when its determinant is not 0. Find the inverse, or explain why the key cannot be undone.`,
  (p, place, m) => `${p.name}, a graphic designer in ${place}, changes a logo on a computer with the matrix ${m}. To undo the change, the inverse matrix is needed. For (a b over c d), the inverse is 1/(ad − bc) × (d −b over −c a). Find the inverse of ${m}, or explain why it has none.`,
  (p, place, m) => `At a revision camp in ${place}, ${p.name} is asked for the inverse of ${m}. Find the determinant. If it is 0, the matrix is singular and has no inverse. If not, swap the leading diagonal, change the signs of the other two entries and divide by the determinant.`,
  (p, place, m) => `${p.name}, a game designer in ${place}, moves a character with the matrix ${m}. A "back" button must move the character to where it started, so it uses the inverse matrix. Find the inverse of ${m}, or explain why the move cannot be undone.`,
  (p, place, m) => `${p.name} is a laboratory assistant in ${place} who programs a robot arm. Each move of the arm is given by the matrix ${m}. To return the arm to its start, the program needs the inverse. Find the inverse matrix, or explain why it does not exist.`,
  (p, place, m) => `In a mathematics club in ${place}, ${p.name} writes the numbers from two equations as the matrix ${m}. The inverse matrix can be used to solve the equations. Find the inverse of the matrix, or explain why it has no inverse. Check: the matrix times its inverse gives (1 0 over 0 1).`,
  (p, place, m) => `${p.name}, a teacher in ${place}, writes ${m} on the chalkboard and asks whether this matrix can be undone. Find its inverse, or explain why it has none.`,
];

/* ---------- SIMEQ-A and SIMEQ-B: simultaneous equations ---------- */

interface SimFrame { x: [number, number]; y: [number, number]; max: number; fixed?: [number, number, number, number]; signed?: boolean; story: (p: Character, place: string, v: Simultaneous) => string }
const methodTip = (method: Method) => (method === 'substitution'
  ? 'In substitution, make y the subject of one equation and put that expression into the other equation.'
  : 'In elimination, multiply the equations so that one letter has the same number in front of it in both, and subtract to remove it.');
const equations = (v: Simultaneous) => `${generalLineText(...v.first)} and ${generalLineText(...v.second)}`;
const SIM_FRAMES: readonly SimFrame[] = [
  { x: [3, 7], y: [3, 8], max: 8, story: (p, place, v) => `At a market in ${place}, ${p.name} buys beans and rice. Let x be the price of 1 kg of beans and y the price of 1 kg of rice, both in thousands of shillings. ${v.first[0]} kg of beans and ${v.first[1]} kg of rice cost ${v.first[2]} thousand shillings. ${v.second[0]} kg of beans and ${v.second[1]} kg of rice cost ${v.second[2]} thousand shillings. So ${equations(v)}. ${methodTip(v.method)} Solve the equations by ${v.method} to find the price of 1 kg of each.` },
  { x: [5, 10], y: [2, 5], max: 12, story: (p, place, v) => `${p.name} sells tickets for a music, dance and drama show at a school in ${place}. On Friday, ${count(v.first[0], 'adult ticket')} and ${count(v.first[1], 'student ticket')} were sold for ${v.first[2]} thousand shillings. On Saturday, ${count(v.second[0], 'adult ticket')} and ${count(v.second[1], 'student ticket')} were sold for ${v.second[2]} thousand shillings. With x and y as the ticket prices in thousands of shillings, ${equations(v)}. Solve by ${v.method} to find the price of each ticket.` },
  { x: [8, 40], y: [5, 30], max: 4, fixed: [1, 1, 2, 4], story: (p, place, v) => `${p.name}, a poultry farmer near ${place}, also keeps goats in the same compound. ${he(p)} counts ${v.first[2]} heads and ${v.second[2]} legs. A chicken has 2 legs and a goat has 4 legs. Let x be the number of chickens and y the number of goats, so ${equations(v)}. ${methodTip(v.method)} Solve by ${v.method} to find how many chickens and how many goats ${p.he} keeps.` },
  { x: [1, 3], y: [4, 8], max: 12, story: (p, place, v) => `${p.name}, a boda boda rider in ${place}, charges one fare for a short trip and another fare for a long trip. On Monday, ${count(v.first[0], 'short trip')} and ${count(v.first[1], 'long trip')} earned ${v.first[2]} thousand shillings. On Tuesday, ${count(v.second[0], 'short trip')} and ${count(v.second[1], 'long trip')} earned ${v.second[2]} thousand shillings. With x and y as the fares in thousands of shillings, ${equations(v)}. Solve by ${v.method} to find both fares.` },
  { x: [12, 18], y: [6, 12], max: 6, story: (p, place, v) => `${p.name} delivers drinks from a depot in ${place} in a pickup. A crate of soda weighs x kg and a carton of water weighs y kg. One load of ${count(v.first[0], 'crate')} and ${count(v.first[1], 'carton')} weighs ${v.first[2]} kg. Another load of ${count(v.second[0], 'crate')} and ${count(v.second[1], 'carton')} weighs ${v.second[2]} kg. So ${equations(v)}. ${methodTip(v.method)} Solve by ${v.method} to find the mass of one crate and one carton.` },
  { x: [-6, 9], y: [-6, 9], max: 7, signed: true, story: (p, place, v) => `In a mathematics contest in ${place}, ${p.name}'s team is given the pair of equations ${equations(v)}. Find the values of x and y that make both equations true, using ${v.method}. Check your answer in both equations.` },
  { x: [12, 18], y: [10, 15], max: 6, story: (p, place, v) => `${p.name}, a tailor in ${place}, makes school shirts and pairs of shorts. One school pays ${v.first[2]} thousand shillings for ${count(v.first[0], 'shirt')} and ${count(v.first[1], 'pair', 'pairs')} of shorts. Another school pays ${v.second[2]} thousand shillings for ${count(v.second[0], 'shirt')} and ${count(v.second[1], 'pair', 'pairs')} of shorts. With x and y as the prices of one shirt and one pair of shorts, in thousands of shillings, ${equations(v)}. Solve by ${v.method} to find each price.` },
];
function simTask(build: Build, frame: Pick<SimFrame, 'x' | 'y' | 'max' | 'fixed' | 'signed'>, method: Method): Simultaneous {
  const top = Math.min(frame.max, [4, 6, 12][build.level] ?? 6);
  for (let attempt = 0; attempt < 500; attempt++) {
    const positive = frame.signed && build.level === 0;
    const x = build.rng.int(positive ? 1 : frame.x[0], frame.x[1]); const y = build.rng.int(positive ? 1 : frame.y[0], frame.y[1]);
    const coefficient = () => (frame.signed && build.level > 0 ? nonZero(build, -top, top) : build.rng.int(1, top));
    const [a1, b1, a2, b2] = frame.fixed ?? [coefficient(), method === 'substitution' ? (frame.signed && build.level === 2 ? build.rng.pick([-1, 1]) : 1) : coefficient(), coefficient(), coefficient()];
    if (a1 * b2 - a2 * b1 === 0 || (!frame.signed && (x === 0 || y === 0 || x === y))) continue;
    const c1 = a1 * x + b1 * y; const c2 = a2 * x + b2 * y;
    if (Math.abs(c1) > 200 || Math.abs(c2) > 200) continue;
    return checked((): Simultaneous => ({ skill: 'simultaneous', first: [a1, b1, c1], second: [a2, b2, c2], method }));
  }
  throw new Error('Could not prepare simultaneous equations.');
}
const methodOf = (build: Build): Method => (outcomeCode(build) === 'SIMEQ-A' ? 'substitution' : 'elimination');

/* ---------- guided practice ---------- */

function guided(build: Build, index: number): GuidedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (outcomeCode(build)) {
    case 'SLINE-D': {
      const frame = pickFrame(build, 'line-gradient', GRADIENT_FRAMES);
      const value = gradientTask(build, build.level > 0 && index % 2 === 1);
      return { body: task(value), story: frame(person, place, generalLineText(value.a, value.b, value.c)) };
    }
    case 'SLINE-E': {
      const frame = pickFrame(build, 'line-through', THROUGH_FRAMES);
      const value = throughTask(build, index % 2 === 0 ? 'parallel' : 'perpendicular');
      return { body: task(value), story: frame(person, place, value) };
    }
    case 'BUS3-B': {
      const frame = pickFrame(build, 'compound-interest', COMPOUND_FRAMES);
      const value = compoundTask(build, frame, index % 2 === 0 ? 'amount' : 'interest');
      return { body: task(value), story: frame.story(person, place, value) };
    }
    case 'BUS3-D': {
      const frame = pickFrame(build, 'currency', CURRENCY_FRAMES);
      const value = currencyTask(build, build.rng.pick(frame.currencies), index % 2 === 0 ? 'to-ugx' : 'from-ugx');
      return { body: task(value), story: frame.story(person, place, value) };
    }
    case 'MAT-C': {
      const frame = pickFrame(build, 'matrix-determinant', DETERMINANT_FRAMES);
      const value = matrixTask(randomMatrix(build, () => true), 'determinant');
      return { body: task(value), story: frame(person, place, matrixText(value.entries)) };
    }
    case 'MAT-D': {
      const frame = pickFrame(build, 'matrix-inverse', INVERSE_FRAMES);
      const value = matrixTask(index % 3 === 2 ? singular(build) : invertible(build), 'inverse');
      return { body: task(value), story: frame(person, place, matrixText(value.entries)) };
    }
    case 'SIMEQ-A': case 'SIMEQ-B': {
      const frame = pickFrame(build, 'simultaneous', SIM_FRAMES);
      const value = simTask(build, frame, methodOf(build));
      return { body: task(value), story: frame.story(person, place, value) };
    }
    default: throw new Error(`No Senior 3 builder for ${build.objectiveId}.`);
  }
}

/* ---------- extended items ---------- */

const pointOnLine = (m: number, k: number, x: number): Point => [x, m * x + k];
function parallelPoint(build: Build, m: number, k: number): Point {
  let point: Point = [build.rng.int(-6, 8), build.rng.int(-6, 9)];
  while (point[1] === m * point[0] + k) point = [build.rng.int(-6, 8), build.rng.int(-6, 9)];
  return point;
}
const perpendicularPoint = (build: Build, m: number): Point => [m * nonZero(build, -Math.floor(8 / Math.abs(m)), Math.floor(8 / Math.abs(m))), build.rng.int(-6, 9)];
const slope = (value: Through) => answerOf(value).replace(/-/g, '−');

function extended(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (outcomeCode(build)) {
    case 'SLINE-D': {
      for (let attempt = 0; attempt < 200; attempt++) {
        const p = gradientTask(build, build.rng.chance(0.5));
        const k = build.rng.pick([2, 3, -1].filter((f) => Math.abs(p.a * f) <= 12 && Math.abs(p.b * f) <= 12));
        const cq = nonZero(build, -30, 40); const cr = nonZero(build, -20, 30);
        if (cq === p.c * k || Math.abs(p.a) > 12) continue;
        const q: Gradient = { skill: 'line-gradient', a: p.a * k, b: p.b * k, c: cq };
        const r: Gradient = { skill: 'line-gradient', a: p.b, b: -p.a, c: cr };
        const [mp, mq, mr] = [p, q, r].map((line) => fraction(-line.a, line.b));
        return { title: `Roads on a town plan of ${place}`, facts: [p, q, r].flatMap((line) => lineFacts(line.a, line.b, line.c)),
          situation: `${person.name}, a town planner in ${place}, draws three straight roads on a grid plan of the town. Road P follows the line ${generalLineText(p.a, p.b, p.c)}. Road Q follows the line ${generalLineText(q.a, q.b, q.c)}. Road R follows the line ${generalLineText(r.a, r.b, r.c)}.`,
          parts: [
            { body: task(p), prompt: 'State the gradient of road P.' },
            { body: task(q), prompt: 'State the gradient of road Q.' },
            { body: task(r), prompt: 'State the gradient of road R.' },
            { body: open(`Gradients: P = ${mp}, Q = ${mq}, R = ${mr}. P and Q have the same gradient (and different equations), so they are parallel and never meet. ${mp} × ${mr} = −1, so road R crosses road P at right angles.\nAward scores for comparing the gradients and a reason for each conclusion.`), prompt: 'Which two roads are parallel? Which road crosses road P at right angles? Give reasons.' },
          ] };
      }
      throw new Error('Could not prepare the road plan.');
    }
    case 'SLINE-E': {
      const m = build.rng.pick(build.level === 0 ? [1, 2, 3] : [-3, -2, -1, 1, 2, 3]); const k = build.rng.int(-6, 6);
      const school = parallelPoint(build, m, k); const clinic = perpendicularPoint(build, m);
      const road = checked((): Through => ({ skill: 'line-through', m, k, point: school, relation: 'parallel' }));
      const path = checked((): Through => ({ skill: 'line-through', m, k, point: clinic, relation: 'perpendicular' }));
      return { title: `New roads in ${place}`, facts: [...slopeFacts(m, k), ...school.map(Math.abs), ...clinic.map(Math.abs)],
        situation: `On a grid plan of ${place}, the main road follows the line ${lineText(m, k)}. ${person.name}, the district engineer, plans a new road through the school gate at S ${pointText(school)} that runs parallel to the main road. A footpath from the clinic at C ${pointText(clinic)} must meet the main road at right angles.`,
        parts: [
          { body: task(road), prompt: 'Find the equation of the new road through S.' },
          { body: task(path), prompt: 'Find the equation of the footpath through C.' },
          { body: open(`The new road has gradient ${minus(m)} (the same as the main road). The footpath has gradient ${fraction(-1, m)}. ${minus(m)} × ${fraction(-1, m)} = −1, so the footpath also crosses the new road at right angles.\nAward scores for both gradients, the product −1 and a conclusion.`), prompt: 'Does the footpath also cross the new road at right angles? Give a reason.' },
        ] };
    }
    case 'BUS3-B': {
      const value = compoundTask(build, { rates: [8, 13], principal: [10, 80] }, 'amount');
      const interest: Compound = { ...value, ask: 'interest' };
      const amount = Number(answerOf(value)); const simple = value.principal * value.rate * value.years / 100;
      return { title: `Saving with a SACCO in ${place}`, facts: [value.principal, value.rate, value.years],
        situation: `${person.name}, a mobile money agent in ${place}, saves ${fmt(value.principal)} shillings in a SACCO. The SACCO pays ${value.rate}% per annum compound interest. ${he(person)} plans to leave the money for ${years(value.years)} without taking any out.`,
        parts: [
          { body: task(value), prompt: `How much will be in the account after ${years(value.years)}? Give your answer to the nearest shilling.` },
          { body: task(interest), prompt: 'How much compound interest will the savings earn? Give your answer to the nearest shilling.' },
          { body: open(`Simple interest = ${fmt(value.principal)} × ${value.rate} × ${value.years} ÷ 100 = ${fmt(simple)} shillings. Compound interest = ${fmt(amount - value.principal)} shillings. The SACCO pays ${fmt(amount - value.principal - simple)} shillings more, because each year's interest also earns interest.\nAward scores for the simple interest, the difference and the reason.`), prompt: `A bank offers simple interest at ${value.rate}% per annum for the same time. How much more does the SACCO pay than the bank? Explain why.` },
        ] };
    }
    case 'BUS3-D': {
      const kes = currencyTask(build, 'Kenya shillings', 'to-ugx');
      const received = kes.amount * CURRENCIES['Kenya shillings'];
      const dollars = Math.max(10, Math.floor(received * build.rng.int(40, 80) / 1000 / CURRENCIES['US dollars']) * 10);
      const usd = currencyTask(build, 'US dollars', 'from-ugx'); usd.amount = dollars * CURRENCIES['US dollars'];
      return { title: 'A cross-border trader in Busia', facts: [kes.amount, CURRENCIES['Kenya shillings'], usd.amount, CURRENCIES['US dollars']],
        situation: `${person.name} trades in second-hand shoes at the market in Busia. This week ${person.he} sold shoes to customers from Kenya for ${fmt(kes.amount)} Kenya shillings. The money changer uses ${rateText('Kenya shillings')} and ${rateText('US dollars')}. ${he(person)} then spends ${fmt(usd.amount)} Uganda shillings on US dollars to order new stock from a supplier abroad.`,
        parts: [
          { body: task(kes), prompt: 'How many Uganda shillings did the shoes sell for?' },
          { body: task(usd), prompt: 'How many US dollars does the trader buy?' },
          { body: open(`${fmt(kes.amount)} × 28 = ${fmt(received)} Uganda shillings received. ${fmt(received)} − ${fmt(usd.amount)} = ${fmt(received - usd.amount)} Uganda shillings left.\nAward scores for using the answer to part (a) and a correct subtraction with units.`), prompt: 'How many Uganda shillings are left after buying the dollars?' },
        ] };
    }
    case 'MAT-C': {
      const m = randomMatrix(build, (e) => det(e) !== 0 && Math.abs(det(e)) <= 12, [1, 6]);
      const n = singular(build);
      const area = build.rng.int(3, 12) * 5; const d = det(m);
      return { title: `Changing a logo in ${place}`, facts: [...m, ...n].map(Math.abs).concat(area),
        situation: `${person.name}, a graphic designer in ${place}, draws a logo with an area of ${area} cm² on a computer. The drawing program can change the logo with matrix M = ${matrixText(m)} or with matrix N = ${matrixText(n)}. The area of a changed logo equals the old area multiplied by the size of the determinant.`,
        parts: [
          { body: task(matrixTask(m, 'determinant')), prompt: 'Find the determinant of M.' },
          { body: task(matrixTask(n, 'determinant')), prompt: 'Find the determinant of N.' },
          { body: open(`With M: ${area} × ${Math.abs(d)} = ${area * Math.abs(d)} cm². With N: the determinant is 0, so the area becomes 0 cm²: the logo is squashed onto a straight line and cannot be seen as a shape.\nAward scores for the new area and a reason linked to the determinant 0.`), prompt: 'Find the area of the logo after it is changed by M. What happens to the logo if N is used? Explain.' },
        ] };
    }
    case 'MAT-D': {
      const unit = randomMatrix(build, (e) => Math.abs(det(e)) === 1, [1, 5]);
      const bad = singular(build);
      const pair = build.rng.pick(['GO', 'UP', 'WE', 'IN', 'ON', 'AT', 'NO', 'US', 'IT', 'MY', 'TO', 'DO']);
      const letters = [pair.charCodeAt(0) - 64, pair.charCodeAt(1) - 64] as const;
      const coded = [unit[0] * letters[0] + unit[1] * letters[1], unit[2] * letters[0] + unit[3] * letters[1]] as const;
      const word = letters.map((n) => String.fromCharCode(64 + n)).join('');
      const friend = build.cast.person();
      return { title: `Secret messages in ${place}`, facts: [...unit, ...bad, ...coded].map(Math.abs),
        situation: `${person.name} runs a coding club at a school in ${place}. Letters are numbered A = 1, B = 2 and so on up to Z = 26. Two letters are written as a column (first over second) and multiplied by the key K = ${matrixText(unit)}. ${friend.name} receives the coded column (${coded[0]} over ${coded[1]}). A member suggests a new key L = ${matrixText(bad)}.`,
        parts: [
          { body: task(matrixTask(unit, 'inverse')), prompt: 'Find the inverse of K.' },
          { body: open(`K^-1 × (${coded[0]} over ${coded[1]}) = (${letters[0]} over ${letters[1]}). The letters are ${letters[0]} = ${word[0]} and ${letters[1]} = ${word[1]}, so the message is "${word}".\nAward scores for multiplying by the inverse correctly and reading the letters.`), prompt: `Decode the column (${coded[0]} over ${coded[1]}) to find the two-letter word.` },
          { body: task(matrixTask(bad, 'inverse')), prompt: 'Find the inverse of L, or explain why L cannot be used as a key.' },
        ] };
    }
    case 'SIMEQ-A': case 'SIMEQ-B': {
      const method = methodOf(build); const value = simTask(build, { x: [3, 7], y: [3, 8], max: 6 }, method);
      const [a1, b1, c1] = value.first; const [a2, b2, c2] = value.second;
      const x = (c1 * b2 - c2 * b1) / (a1 * b2 - a2 * b1); const y = (c1 - a1 * x) / b1;
      const [p, q] = [build.rng.int(2, 5), build.rng.int(2, 5)]; const budget = (p * x + q * y) + build.rng.pick([-3, -2, 2, 4, 5]);
      const other = build.cast.person();
      return { title: `Shopping at the market in ${place}`, facts: [a1, b1, c1, a2, b2, c2],
        situation: `${person.name} and ${other.name} buy beans and rice from the same seller at the market in ${place}. ${person.name} pays ${c1} thousand shillings for ${a1} kg of beans and ${b1} kg of rice. ${other.name} pays ${c2} thousand shillings for ${a2} kg of beans and ${b2} kg of rice.`,
        parts: [
          { body: open(`Let x be the price of 1 kg of beans and y the price of 1 kg of rice, in thousands of shillings. ${generalLineText(a1, b1, c1)} and ${generalLineText(a2, b2, c2)}.\nAward scores for defining both letters and writing both equations.`), prompt: 'Using x for the price of 1 kg of beans and y for the price of 1 kg of rice, in thousands of shillings, write two equations for the information.' },
          { body: task(value), prompt: `Solve your equations by ${method} to find the price of 1 kg of beans and 1 kg of rice.` },
          { body: open(`${p} kg of beans and ${q} kg of rice cost ${p} × ${x} + ${q} × ${y} = ${p * x + q * y} thousand shillings. ${budget >= p * x + q * y ? `${budget} thousand is enough, with ${budget - (p * x + q * y)} thousand left.` : `${budget} thousand is not enough: ${p * x + q * y - budget} thousand more is needed.`}\nAward scores for using both prices and a clear conclusion.`), prompt: `A third customer has ${budget} thousand shillings. Is this enough to buy ${p} kg of beans and ${q} kg of rice from the same seller? Explain.` },
        ] };
    }
    default: throw new Error(`No Senior 3 builder for ${build.objectiveId}.`);
  }
}

/** A second, clearly different scenario for each outcome. */
function extendedAlt(build: Build): ExtendedItem {
  const person = build.cast.person(); const place = build.cast.place();
  switch (outcomeCode(build)) {
    case 'SLINE-D': {
      for (let attempt = 0; attempt < 200; attempt++) {
        const kitchen = gradientTask(build, build.rng.chance(0.5)); const store = gradientTask(build, build.rng.chance(0.5));
        const steep = [kitchen, store].map((line) => Math.abs(line.a / line.b));
        if (steep[0] === steep[1]) continue;
        const steeper = (steep[0] ?? 0) > (steep[1] ?? 0) ? 'kitchen' : 'store';
        return { title: `Two roofs in ${place}`, facts: [kitchen, store].flatMap((line) => lineFacts(line.a, line.b, line.c)),
          situation: `${person.name}, a carpenter in ${place}, draws the side views of two roofs on squared paper. On the drawing, the kitchen rafter lies along the line ${generalLineText(kitchen.a, kitchen.b, kitchen.c)} and the store rafter lies along the line ${generalLineText(store.a, store.b, store.c)}.`,
          parts: [
            { body: task(kitchen), prompt: 'State the gradient of the kitchen rafter.' },
            { body: task(store), prompt: 'State the gradient of the store rafter.' },
            { body: open(`Kitchen: ${fraction(-kitchen.a, kitchen.b)}; store: ${fraction(-store.a, store.b)}. Compare the sizes of the gradients (ignore the sign): the ${steeper} rafter has the larger size, so it is steeper and rain runs off it faster. The kitchen line crosses the y-axis at y = ${fraction(kitchen.c, kitchen.b)}.\nAward scores for comparing the sizes of the gradients and the y-intercept.`), prompt: 'Which rafter is steeper? Explain. Where does the kitchen rafter line cross the y-axis?' },
          ] };
      }
      throw new Error('Could not prepare two roofs.');
    }
    case 'SLINE-E': {
      const m = build.rng.pick(build.level === 0 ? [1, 2, 3] : [-3, -2, -1, 1, 2, 3]); const k = build.rng.int(-6, 6);
      const pump = perpendicularPoint(build, m); const gate = parallelPoint(build, m, k);
      const pipe = checked((): Through => ({ skill: 'line-through', m, k, point: pump, relation: 'perpendicular' }));
      const hedge = checked((): Through => ({ skill: 'line-through', m, k, point: gate, relation: 'parallel' }));
      const hedgeC = gate[1] - m * gate[0];
      const onHedge = build.rng.chance(0.5);
      const tankX = gate[0] + build.rng.pick([-2, 2, 3]); const tank: Point = [tankX, m * tankX + hedgeC + (onHedge ? 0 : build.rng.pick([-1, 1]))];
      return { title: `Irrigating a farm near ${place}`, facts: [...slopeFacts(m, k), ...pump.map(Math.abs), ...gate.map(Math.abs), ...tank.map(Math.abs)],
        situation: `${person.name}, a vegetable farmer near ${place}, plans water pipes on a grid map of the farm. The main canal follows the line ${lineText(m, k)}. A pipe from the pump at P ${pointText(pump)} must cross the canal at right angles. A hedge through the gate at G ${pointText(gate)} must run alongside the canal and never meet it. The water tank stands at T ${pointText(tank)}.`,
        parts: [
          { body: task(pipe), prompt: 'Find the equation of the pipe through P.' },
          { body: task(hedge), prompt: 'Find the equation of the hedge through G.' },
          { body: open(`Hedge: ${slope(hedge)}. At x = ${minus(tank[0])}: y = ${minus(m)} × ${minus(tank[0])} ${hedgeC < 0 ? '−' : '+'} ${Math.abs(hedgeC)} = ${minus(m * tank[0] + hedgeC)}. ${onHedge ? `This equals ${minus(tank[1])}, so T is on the hedge line.` : `T has y = ${minus(tank[1])}, so T is not on the hedge line.`}\nAward scores for substituting x into the hedge equation and a correct conclusion.`), prompt: 'Does the water tank T lie on the hedge line? Show your working.' },
        ] };
    }
    case 'BUS3-B': {
      for (let attempt = 0; attempt < 50; attempt++) {
        const a = compoundTask(build, { kind: 'loan', rates: [20, 28], principal: [10, 40] }, 'interest');
        const b: Compound = { ...a, rate: build.rng.int(12, 18) };
        if (b.rate === a.rate) continue;
        const [ia, ib] = [Number(answerOf(a)), Number(answerOf(b))];
        return { title: `A loan for a salon in ${place}`, facts: [a.principal, a.rate, b.rate, a.years],
          situation: `${person.name}, a hairdresser in ${place}, needs ${fmt(a.principal)} shillings to buy new hair dryers. Lender A, a microfinance company, charges ${a.rate}% per annum compound interest. Lender B, a SACCO, charges ${b.rate}% per annum compound interest. Either loan is paid back in one sum after ${years(a.years)}.`,
          parts: [
            { body: task(a), prompt: 'Find the compound interest charged by lender A, to the nearest shilling.' },
            { body: task(b), prompt: 'Find the compound interest charged by lender B, to the nearest shilling.' },
            { body: open(`Lender A: ${fmt(ia)} shillings. Lender B: ${fmt(ib)} shillings. Borrowing from lender ${ia < ib ? 'A' : 'B'} saves ${fmt(Math.abs(ia - ib))} shillings.\nAward scores for comparing both interests and clear advice with the saving.`), prompt: 'Which lender should the hairdresser choose? How much money does this choice save?' },
          ] };
      }
      throw new Error('Could not prepare two loans.');
    }
    case 'BUS3-D': {
      const usd = currencyTask(build, 'US dollars', 'to-ugx');
      const received = usd.amount * CURRENCIES['US dollars'];
      const left = Math.max(1, Math.floor(received * build.rng.int(10, 40) / 100 / CURRENCIES.euros));
      const eur: Currency = { skill: 'currency', amount: left * CURRENCIES.euros, currency: 'euros', direction: 'from-ugx' };
      return { title: 'A visit to Kasese', facts: [usd.amount, CURRENCIES['US dollars'], eur.amount, CURRENCIES.euros],
        situation: `${person.name} visits Kasese to see Queen Elizabeth National Park. On arrival, ${person.he} changes ${fmt(usd.amount)} US dollars into Uganda shillings. The forex bureau uses ${rateText('US dollars')} and ${rateText('euros')}. At the end of the visit, ${person.he} changes the ${fmt(eur.amount)} Uganda shillings that are left into euros.`,
        parts: [
          { body: task(usd), prompt: 'How many Uganda shillings does the visitor get on arrival?' },
          { body: task(eur), prompt: 'How many euros does the visitor get at the end of the visit?' },
          { body: open(`Received ${fmt(received)} Uganda shillings; left ${fmt(eur.amount)}. Spent ${fmt(received)} − ${fmt(eur.amount)} = ${fmt(received - eur.amount)} Uganda shillings.\nAward scores for using part (a) and a correct subtraction with units.`), prompt: 'How many Uganda shillings did the visitor spend in Kasese?' },
        ] };
    }
    case 'MAT-C': {
      for (let attempt = 0; attempt < 50; attempt++) {
        const keys: Entries[] = [randomMatrix(build, (e) => det(e) !== 0), randomMatrix(build, (e) => det(e) !== 0), singular(build)];
        for (let i = keys.length - 1; i > 0; i--) { const j = build.rng.int(0, i); [keys[i], keys[j]] = [keys[j] as Entries, keys[i] as Entries]; }
        if (new Set(keys.map((e) => e.join())).size < 3) continue;
        const good = keys.map((e, i) => (det(e) !== 0 ? `K${i + 1}` : '')).filter(Boolean);
        const zero = keys.findIndex((e) => det(e) === 0) + 1;
        return { title: `Choosing a code key in ${place}`, facts: keys.flat().map(Math.abs),
          situation: `${person.name} leads a coding club at a school in ${place}. Members suggest three key matrices: K1 = ${matrixText(keys[0] as Entries)}, K2 = ${matrixText(keys[1] as Entries)} and K3 = ${matrixText(keys[2] as Entries)}. The club only uses a key whose determinant is not 0, because only then can a coded message be decoded.`,
          parts: [
            ...keys.map((e, i) => ({ body: task(matrixTask(e, 'determinant')), prompt: `Find the determinant of K${i + 1}.` })),
            { body: open(`Determinants: ${keys.map((e, i) => `K${i + 1} = ${minus(det(e))}`).join(', ')}. The club can use ${good.join(' and ')}. K${zero} has determinant 0, so a message coded with it cannot be decoded.\nAward scores for using the three determinants and a reason.`), prompt: 'Which keys can the club use? Explain.' },
          ] };
      }
      throw new Error('Could not prepare three keys.');
    }
    case 'MAT-D': {
      const t = invertible(build, [1, 5]);
      const corner: Point = [build.rng.int(1, 6), build.rng.int(1, 6)];
      const image: Point = [t[0] * corner[0] + t[1] * corner[1], t[2] * corner[0] + t[3] * corner[1]];
      const s = singular(build);
      return { title: `Undoing a move in a phone game`, facts: [...t, ...image, ...s].map(Math.abs),
        situation: `${person.name}, a game designer in ${place}, moves a character on the screen with the matrix T = ${matrixText(t)}. After the move, a corner of the character is at the point ${pointText(image)}. A second effect in the game uses the matrix S = ${matrixText(s)}.`,
        parts: [
          { body: task(matrixTask(t, 'inverse')), prompt: 'Find the inverse of T.' },
          { body: open(`T^-1 × (${minus(image[0])} over ${minus(image[1])}) = (${corner[0]} over ${corner[1]}). The corner started at ${pointText(corner)}. Check: T × (${corner[0]} over ${corner[1]}) = (${minus(image[0])} over ${minus(image[1])}).\nAward scores for multiplying by the inverse and checking.`), prompt: 'Where was the corner before the move?' },
          { body: task(matrixTask(s, 'inverse')), prompt: 'Can the effect of S be undone? Find the inverse of S, or explain why it has none.' },
        ] };
    }
    case 'SIMEQ-A': case 'SIMEQ-B': {
      const method = methodOf(build);
      const value = simTask(build, { x: [10, 40], y: [5, 25], max: 4, fixed: [1, 1, 2, 4] }, method);
      const heads = value.first[2]; const legs = value.second[2];
      const goats = (legs - 2 * heads) / 2; const chickens = heads - goats;
      const [hen, goat] = [build.rng.int(20, 35), build.rng.int(150, 250)];
      return { title: `Counting animals near ${place}`, facts: [heads, legs, 2, 4],
        situation: `${person.name}, a poultry farmer near ${place}, keeps chickens and goats in one compound. At the evening count, ${person.he} finds ${heads} heads and ${legs} legs. A chicken has 2 legs and a goat has 4 legs.`,
        parts: [
          { body: task(value), prompt: `Form two equations, with x chickens and y goats, and solve them by ${method}.` },
          { body: open(`${chickens} chickens × ${hen} thousand = ${chickens * hen} thousand; ${goats} goats × ${goat} thousand = ${goats * goat} thousand. Total = ${chickens * hen + goats * goat} thousand shillings.\nAward scores for using both numbers of animals and a correct total.`), prompt: `A chicken sells for ${hen} thousand shillings and a goat for ${goat} thousand shillings. What are all the animals worth?` },
          { body: open(`Heads: ${chickens} + ${goats} = ${heads}. Legs: 2 × ${chickens} + 4 × ${goats} = ${legs}. Both totals match, so the answer is correct.\nAward scores for checking both totals.`), prompt: 'Show that your answer gives the correct number of heads and legs.' },
        ] };
    }
    default: throw new Error(`No Senior 3 builder for ${build.objectiveId}.`);
  }
}

/** Exam wording for money items, built only from the checked data; other items use the shared wording. */
function shortPrompt(body: QuestionBody, build: Build): string | undefined {
  if (body.kind !== 'math-task') return undefined;
  const value = body.task;
  if (value.skill === 'currency') {
    const where = build.rng.pick(value.currency === 'Kenya shillings'
      ? ['The money changer at the Busia border uses', 'A forex bureau at Malaba uses', 'A bank in Tororo uses']
      : ['A forex bureau in Kampala uses', 'A bank in Mbarara uses', 'The forex bureau at Entebbe airport uses', 'A bank in Kasese uses']);
    return value.direction === 'to-ugx'
      ? `${where} the rate ${rateText(value.currency)}. Change ${fmt(value.amount)} ${value.currency} to Uganda shillings.`
      : `${where} the rate ${rateText(value.currency)}. Change ${fmt(value.amount)} Uganda shillings to ${value.currency}.`;
  }
  if (value.skill === 'compound-interest') {
    const person = build.cast.person();
    const amount = value.ask === 'amount';
    return value.rate >= 15
      ? `${person.name} borrows ${fmt(value.principal)} shillings at ${value.rate}% per annum compound interest and pays nothing back for ${years(value.years)}. Find ${amount ? 'the amount owed' : 'the compound interest charged'}, to the nearest shilling.`
      : `${person.name} saves ${fmt(value.principal)} shillings in a SACCO that pays ${value.rate}% per annum compound interest. Find ${amount ? 'the amount in the account' : 'the compound interest earned'} after ${years(value.years)}, to the nearest shilling.`;
  }
  return undefined;
}

export const s3xAlgebraBuilder: TopicBuilder = { guided, extended, extendedAlt, shortPrompt };

/** Steps and common mistakes for each outcome, keyed by outcome code such as 'SLINE-D'. */
export const s3xAlgebraNotes: Record<string, SkillNote> = {
  'SLINE-D': {
    steps: ['Keep the y term on the left and move the x term to the right, changing its sign.', 'Divide every term by the number in front of y.', 'Read the equation as y = mx + c.', 'State m, the number in front of x, as the gradient; give a fraction in its lowest terms.'],
    mistakes: ['Giving the number in front of x in the original equation as the gradient, without making y the subject.', 'Forgetting to change the sign when moving the x term across the equals sign.', 'Dividing only the x term, and not the constant, by the number in front of y.'],
  },
  'SLINE-E': {
    steps: ['Read the gradient m of the given line.', 'For a parallel line, use the same gradient. For a perpendicular line, use −1 ÷ m.', 'Substitute the given point into y = mx + c and solve for c.', 'Write the equation y = mx + c and check that the point fits.'],
    mistakes: ['Using −m or 1/m instead of −1/m for a perpendicular line.', 'Keeping the c of the given line instead of finding a new c from the point.', 'Swapping x and y when substituting the point.'],
  },
  'BUS3-B': {
    steps: ['Write down the principal P, the rate r% per annum and the number of years n.', 'Find the growth factor 1 + r/100.', 'Amount A = P × (1 + r/100)^n; round to the nearest shilling.', 'Compound interest = A − P.'],
    mistakes: ['Working out simple interest (the same interest every year) instead of compound interest.', 'Giving the amount when the question asks for the interest, or the other way round.', 'Rounding the growth factor too early, so the answer is many shillings out.'],
  },
  'BUS3-D': {
    steps: ['Read the rate: 1 unit of the foreign currency = so many Uganda shillings.', 'To change foreign money into Uganda shillings, multiply by the rate.', 'To change Uganda shillings into foreign money, divide by the rate.', 'Write the currency name with the answer.'],
    mistakes: ['Multiplying when you should divide, which gives a huge number of dollars.', 'Writing the answer without its currency.', 'Mixing up the rates of two different currencies.'],
  },
  'MAT-C': {
    steps: ['Name the entries of the matrix (a b over c d).', 'Multiply the leading diagonal: a × d.', 'Multiply the other diagonal: b × c.', 'Determinant = ad − bc; take care with negative signs.'],
    mistakes: ['Working out ad + bc instead of ad − bc.', 'Multiplying across the rows (a × b) instead of along the diagonals.', 'Losing a sign when b × c is negative: ad − (−6) means ad + 6.'],
  },
  'MAT-D': {
    steps: ['Find the determinant ad − bc.', 'If the determinant is 0, the matrix is singular and has no inverse.', 'Otherwise swap a and d, and change the signs of b and c.', 'Divide every entry by the determinant, then check that the matrix times its inverse gives (1 0 over 0 1).'],
    mistakes: ['Swapping b and c instead of a and d.', 'Forgetting to divide by the determinant.', 'Trying to find an inverse when the determinant is 0.'],
  },
  'SIMEQ-A': {
    steps: ['Choose the equation where one letter is easiest to make the subject, such as y = 17 − 3x.', 'Substitute that expression into the other equation.', 'Solve the new equation, which has one letter only.', 'Substitute back to find the other letter, and check both equations.'],
    mistakes: ['Substituting the expression back into the same equation it came from, which gives 0 = 0.', 'Forgetting brackets, so a minus sign is not applied to every term.', 'Finding one letter and stopping before finding the other.'],
  },
  'SIMEQ-B': {
    steps: ['Multiply one or both equations so that one letter has the same number in front of it.', 'Subtract (or add) the equations to remove that letter.', 'Solve for the remaining letter.', 'Substitute back into one equation to find the other letter, and check in both.'],
    mistakes: ['Multiplying only one side of an equation.', 'Subtracting when the signs mean you should add, so the letter is not removed.', 'Making a sign slip when subtracting a negative term.'],
  },
};

const SYLLABUS = (topic: string) => `NCDC Mathematics syllabus (2019), Senior 3 ${topic}, suggested learning activities`;
/** Topic explanations in the textbook-specification order (see topic-notes.ts). */
export const s3xAlgebraTopicNotes: Record<'straight-lines' | 'business-3' | 'matrices' | 'simultaneous', TopicNote> = {
  'straight-lines': {
    keyWords: [
      { term: 'Gradient (m)', meaning: 'How steep a line is: how much y changes when x increases by 1.' },
      { term: 'y-intercept (c)', meaning: 'The value of y where the line crosses the y-axis.' },
      { term: 'y = mx + c', meaning: 'The form of a straight-line equation that shows the gradient m and the y-intercept c.' },
      { term: 'Parallel lines', meaning: 'Lines that never meet. They have the same gradient.' },
      { term: 'Perpendicular lines', meaning: 'Lines that cross at right angles. Their gradients multiply to give −1.' },
    ],
    startingPoint: 'You already know how to plot a straight line from a table of values, and that a steep road is harder to climb than a gentle one. The gradient measures that steepness. In this topic you read the gradient straight from an equation, and use it to find lines that run alongside a given line or cross it at right angles.',
    summary: ['Write the equation as y = mx + c: m is the gradient and c is where the line crosses the y-axis.', 'For ax + by = c, make y the subject; the gradient is −a ÷ b.', 'Parallel lines have equal gradients.', 'Perpendicular gradients multiply to −1, so the new gradient is −1 ÷ m.', 'Substitute the given point into y = mx + c to find c, then check.'],
    teacher: { opening: 'Let groups find paths, ramps and roof edges around the school, compare how steep they are, and draw them on a grid plan of the compound. Ask which lines on the plan would never meet and which cross at right angles.', source: SYLLABUS('Topic 1') },
  },
  'business-3': {
    keyWords: [
      { term: 'Principal (P)', meaning: 'The money first saved or borrowed.' },
      { term: 'Rate per annum (r%)', meaning: 'The percentage of interest added each year.' },
      { term: 'Compound interest', meaning: 'Interest that is added to the money each year, so the next year’s interest is worked out on a bigger amount.' },
      { term: 'Amount (A)', meaning: 'The principal plus all the interest: A = P × (1 + r/100)^n.' },
      { term: 'Exchange rate', meaning: 'How many Uganda shillings one unit of another currency is worth, such as 1 US dollar = 3,700 Uganda shillings.' },
    ],
    startingPoint: 'In Senior 1 you found simple interest, where the interest is the same every year. Many SACCOs, banks and microfinance lenders add the interest to the money each year, so the next year’s interest is bigger. Traders at the border and visitors to national parks also change money from one currency to another every day using an exchange rate.',
    summary: ['Compound interest grows each year because interest is added to the principal.', 'Amount A = P × (1 + r/100)^n, rounded to the nearest shilling; compound interest = A − P.', 'For the same rate and time, compound interest is more than simple interest after the first year.', 'Multiply by the rate to change foreign money into Uganda shillings; divide to change Uganda shillings into foreign money.'],
    teacher: { opening: 'Invite learners to collect savings and loan rates from a local SACCO, bank or mobile money advert, and exchange rates from a forex board. Groups build a year-by-year table for a loan before meeting the shortcut A = P × (1 + r/100)^n.', source: SYLLABUS('Topic 6') },
  },
  matrices: {
    keyWords: [
      { term: 'Matrix', meaning: 'A table of numbers in brackets, such as (2 1 over 3 4), which has 2 rows and 2 columns.' },
      { term: 'Determinant', meaning: 'For the matrix (a b over c d), the number ad − bc.' },
      { term: 'Singular matrix', meaning: 'A matrix whose determinant is 0. It has no inverse.' },
      { term: 'Identity matrix', meaning: 'The matrix (1 0 over 0 1). Multiplying by it changes nothing.' },
      { term: 'Inverse', meaning: 'The matrix that undoes another: the matrix times its inverse gives the identity matrix.' },
    ],
    startingPoint: 'You already arrange information in tables, such as the crates sold by two shops on two days. A matrix is a table of numbers written in brackets. For a 2 × 2 matrix, one special number, the determinant, tells you whether the matrix can be undone. If it can, the matrix that undoes it is called the inverse.',
    summary: ['The determinant of (a b over c d) is ad − bc.', 'A matrix with determinant 0 is singular and has no inverse.', 'Inverse = 1/(ad − bc) × (d −b over −c a): swap a and d, change the signs of b and c, divide by the determinant.', 'Check an inverse by multiplying: the answer should be (1 0 over 0 1).'],
    teacher: { opening: 'Start with a coding game: groups code a short word with a 2 × 2 key and swap messages. Ask how the receiving group can decode, and let learners discover that some keys cannot be undone.', source: SYLLABUS('Topic 8') },
  },
  simultaneous: {
    keyWords: [
      { term: 'Simultaneous equations', meaning: 'Two equations with the same two unknowns, which must both be true at the same time.' },
      { term: 'Coefficient', meaning: 'The number in front of a letter, such as 3 in 3x.' },
      { term: 'Substitution', meaning: 'Making one letter the subject of one equation and putting that expression into the other equation.' },
      { term: 'Elimination', meaning: 'Making the coefficients of one letter equal, then adding or subtracting the equations to remove it.' },
      { term: 'Solution', meaning: 'The pair of values of x and y that makes both equations true.' },
    ],
    startingPoint: 'You can already solve one equation with one unknown, such as 3x + 2 = 14. At a market, a receipt such as “3 kg of beans and 2 kg of rice cost 22 thousand shillings” has two unknown prices, and one equation is not enough to find them. A second receipt gives a second equation, and together they fix both prices.',
    summary: ['Define the letters clearly, with units, before forming the equations.', 'Substitution: make one letter the subject, substitute, solve, then substitute back.', 'Elimination: match the coefficients of one letter, add or subtract, solve, then substitute back.', 'Always check the answer in both original equations.'],
    teacher: { opening: 'Give groups two shopping receipts from the same stall and ask them to find the price of each item. Compare the methods groups invent before naming substitution and elimination.', source: SYLLABUS('Topic 10') },
  },
};

/* ---------- Situations of Integration ---------- */

const COMMON = {
  interpretation: ['Identifies what the task asks for and who the work is for.', 'Picks out the correct facts from the scenario and support.'],
  coherence: ['Steps follow a logical order with clear working.', 'Gives a complete answer with a conclusion or advice.'],
  excellence: ['Work is neat and organised, with units, labels and a clear final answer.'],
};
const indicators = (resources: string[]): IntegrationItem['indicators'] => ({ interpretation: COMMON.interpretation, resources, coherence: COMMON.coherence, excellence: COMMON.excellence });

/** Situations of Integration for these topics (see s2-integration.ts for the shape). */
export const s3xAlgebraIntegration: Record<'straight-lines' | 'business-3' | 'matrices' | 'simultaneous', (build: Build) => IntegrationItem> = {
  'straight-lines': (build) => {
    const place = build.cast.place(); const engineer = build.cast.person();
    const m = build.rng.pick([-2, -1, 1, 2, 3]); const k = build.rng.int(-4, 6);
    const school = parallelPoint(build, m, k); const clinic = perpendicularPoint(build, m);
    const road: Through = { skill: 'line-through', m, k, point: school, relation: 'parallel' };
    const path: Through = { skill: 'line-through', m, k, point: clinic, relation: 'perpendicular' };
    const step = build.rng.pick([2, 3]); const borehole = pointOnLine(m, school[1] - m * school[0], school[0] + step);
    return { title: `Planning roads in ${place}`,
      scenario: `${engineer.name}, the district engineer in ${place}, is planning two new murram roads beside the tarmac road. The council wants the plans drawn and checked before any digging starts.`,
      support: `On the grid plan, 1 unit stands for 100 m. The tarmac road follows y = ${functionText(m, k, false)}. The road to the school must pass the school gate at ${pointText(school)} and must never meet the tarmac road. The road to the clinic must pass the clinic at ${pointText(clinic)} and cross the tarmac road at right angles. A borehole is at ${pointText(borehole)}.`,
      resources: 'Knowledge of gradients, parallel and perpendicular lines, and the equation y = mx + c.',
      task: `Find the equations of the two new roads. Decide whether either new road passes the borehole, and write a short report for ${engineer.name}.`,
      guide: `School road (parallel, gradient ${minus(m)}): ${slope(road)}.\nClinic road (perpendicular, gradient ${fraction(-1, m)}): ${slope(path)}.\nBorehole ${pointText(borehole)}: substituting x = ${minus(borehole[0])} into the school road gives y = ${minus(borehole[1])}, so the school road passes the borehole.\nAccept a correct check of the clinic road as well.`,
      indicators: indicators(['Uses equal gradients for parallel lines and −1/m for perpendicular lines.', 'Substitutes points correctly to find c and to test the borehole.']) };
  },
  'business-3': (build) => {
    const place = build.cast.place(); const saver = build.cast.person();
    const saving: Compound = { skill: 'compound-interest', principal: build.rng.int(10, 20) * 100_000, rate: build.rng.int(9, 13), years: 2, ask: 'amount' };
    const price = build.rng.int(40, 70) * 10; const cost = price * CURRENCIES['US dollars'];
    const amount = Number(answerOf(saving));
    return { title: `Saving for a solar system in ${place}`,
      scenario: `${saver.name}, a shopkeeper in ${place}, wants to buy a solar system for the shop so that it can stay open in the evening. The best system is sold online in US dollars. ${he(saver)} plans to save in a SACCO and buy in two years.`,
      support: `${saver.name} deposits ${fmt(saving.principal)} shillings in a SACCO that pays ${saving.rate}% per annum compound interest. The solar system costs ${price} US dollars. The bank rate is 1 US dollar = ${fmt(CURRENCIES['US dollars'])} Uganda shillings. Assume the price and the rate stay the same.`,
      resources: 'Knowledge of compound interest and currency conversion.',
      task: `Find how much ${saver.name} will have after two years, find the cost of the solar system in Uganda shillings, and advise whether the savings will be enough.`,
      guide: `Amount = ${fmt(saving.principal)} × ${1 + saving.rate / 100}^2 ≈ ${fmt(amount)} shillings.\nCost = ${price} × ${fmt(CURRENCIES['US dollars'])} = ${fmt(cost)} shillings.\n${amount >= cost ? `The savings are enough, with ${fmt(amount - cost)} shillings left.` : `The savings are ${fmt(cost - amount)} shillings short, so ${saver.name} should save more or wait longer.`}`,
      indicators: indicators(['Calculates compound interest correctly over two years.', 'Converts US dollars to Uganda shillings with the given rate.']) };
  },
  matrices: (build) => {
    const place = build.cast.place(); const patron = build.cast.person();
    const key = build.rng.pick<Entries>([[2, 1, 1, 1], [3, 2, 1, 1], [2, 3, 1, 2], [3, 1, 2, 1], [5, 2, 2, 1], [3, 5, 1, 2]]);
    const word = build.rng.pick(['GOAL', 'FARM', 'MILK', 'RAIN', 'SEED', 'BOOK', 'LAKE', 'DRUM']);
    const numbers = [...word].map((letter) => letter.charCodeAt(0) - 64);
    const pairs = [numbers.slice(0, 2), numbers.slice(2, 4)].map(([p = 0, q = 0]) => [key[0] * p + key[1] * q, key[2] * p + key[3] * q]);
    const inverse = answerOf({ skill: 'matrix-2x2', entries: key, operation: 'inverse' }).replace(/-/g, '−');
    return { title: `A coded message in ${place}`,
      scenario: `${patron.name}, the patron of a school coding club in ${place}, sends the club a coded word. The members must decode it before the club meeting.`,
      support: `Letters are numbered A = 1, B = 2 and so on up to Z = 26. Each pair of letters is written as a column and multiplied by the key ${matrixText(key)}. The coded columns are (${pairs[0]?.join(' over ')}) and (${pairs[1]?.join(' over ')}). A member suggests changing the key to (2 4 over 1 2).`,
      resources: 'Knowledge of the determinant, the inverse of a 2 × 2 matrix and matrix multiplication.',
      task: 'Find the inverse of the key and decode the word. Explain to the club whether the suggested new key could be used.',
      guide: `Determinant = ${det(key)}. Inverse = ${inverse}.\nMultiplying each coded column by the inverse gives ${numbers.join(', ')}, which spells "${word}".\nThe key (2 4 over 1 2) has determinant 2 × 2 − 4 × 1 = 0, so it has no inverse: messages coded with it could not be decoded.`,
      indicators: indicators(['Finds the determinant and the inverse correctly.', 'Multiplies matrices correctly to decode, and links determinant 0 to no inverse.']) };
  },
  simultaneous: (build) => {
    const place = build.cast.place(); const chair = build.cast.person();
    const npk = build.rng.int(16, 20) * 10_000; const urea = build.rng.int(11, 15) * 10_000;
    const [a1, b1, a2, b2] = [build.rng.int(2, 4), build.rng.int(1, 3), build.rng.int(1, 3), build.rng.int(3, 5)];
    if (a1 * b2 === a2 * b1) return s3xAlgebraIntegration.simultaneous(build);
    const [n, u] = [build.rng.int(4, 8), build.rng.int(3, 6)]; const need = n * npk + u * urea;
    const budget = Math.round((need + build.rng.pick([-1, 1]) * build.rng.int(1, 4) * 50_000) / 50_000) * 50_000;
    return { title: `Buying fertiliser in ${place}`,
      scenario: `${chair.name}, the chairperson of a farmers’ cooperative in ${place}, is ordering fertiliser for the planting season. The receipts from last season do not show the price of each bag.`,
      support: `Receipt 1: ${a1} bags of NPK and ${b1} bags of urea cost ${fmt(a1 * npk + b1 * urea)} shillings. Receipt 2: ${a2} bags of NPK and ${b2} bags of urea cost ${fmt(a2 * npk + b2 * urea)} shillings. This season the cooperative needs ${n} bags of NPK and ${u} bags of urea, and it has ${fmt(budget)} shillings. The prices have not changed.`,
      resources: 'Knowledge of forming and solving simultaneous equations by substitution or elimination.',
      task: `Find the price of one bag of each fertiliser. Advise ${chair.name} whether the cooperative has enough money for this season’s order.`,
      guide: `Let x = price of a bag of NPK and y = price of a bag of urea.\n${a1}x + ${b1}y = ${fmt(a1 * npk + b1 * urea)} and ${a2}x + ${b2}y = ${fmt(a2 * npk + b2 * urea)}.\nx = ${fmt(npk)} shillings and y = ${fmt(urea)} shillings.\nOrder: ${n} × ${fmt(npk)} + ${u} × ${fmt(urea)} = ${fmt(need)} shillings. ${budget >= need ? `The budget is enough, with ${fmt(budget - need)} shillings left.` : `The budget is ${fmt(need - budget)} shillings short.`}\nAccept either method.`,
      indicators: indicators(['Forms two correct equations from the receipts.', 'Solves the equations correctly and uses the prices for the order.']) };
  },
};
