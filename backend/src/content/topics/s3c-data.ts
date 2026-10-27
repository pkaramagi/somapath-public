import {
  groupedClassLabel, groupedClasses, lpConditionText, lpConstraintsText, lpCorners, lpLinearText, lpOptimum, roundTo, solveTriangle, vennEventWords, vennFacts, vennLetters,
  type S3CTask,
} from '@somapath/shared';
import type { Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import { answerOf, checked, fmt, he, open, task } from '../s2-kit.ts';
import type { SkillNote, TopicNote } from '../topic-notes.ts';
import type { Build, ExtendedItem, GuidedItem, IntegrationItem, QuestionBody, TopicBuilder } from '../types.ts';

/**
 * Senior 3 and Senior 4 outcomes DATA3-D, DATA3-E, TRIG2-C, PROB-G, LP-A and LP-C.
 * Every answer comes from the shared calculation. Extended items follow Ugandan papers: one
 * setting, a need at the end of the situation, linked parts and a final decision part
 * supported by calculation. Drawings (histograms, Venn diagrams, graphs of regions) are open
 * parts that a teacher assesses from the guidance; no automatic check assesses a drawing.
 */

type GroupedFrequency = Extract<S3CTask, { skill: 'grouped-frequency' }>;
type GroupedMeasure = Extract<S3CTask, { skill: 'grouped-measure' }>;
type Triangle = Extract<S3CTask, { skill: 'triangle-rule' }>;
type Venn = Extract<S3CTask, { skill: 'venn-probability' }>;
type Inequality = Extract<S3CTask, { skill: 'lp-inequality' }>;
type Optimum = Extract<S3CTask, { skill: 'lp-optimum' }>;
type DataUnit = GroupedMeasure['unit'];
type Range = readonly [number, number];

const outcome = (build: Build) => /-T\d-(.+)$/.exec(build.objectiveId)?.[1] ?? '';
const between = (build: Build, [low, high]: Range) => build.rng.int(low, high);
const shuffle = <T>(build: Build, items: readonly T[]): T[] => {
  const pool = [...items]; const out: T[] = [];
  while (pool.length) out.push(pool.splice(build.rng.int(0, pool.length - 1), 1)[0] as T);
  return out;
};
const dp1 = (value: number) => roundTo(value, 1).toFixed(1);
const facts = (values: readonly number[]) => [...new Set(values.map(Math.abs).filter((value) => value > 1))].slice(0, 20);
const join = (parts: readonly string[]) => parts.length < 2 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`;
/** Retries a builder whose random numbers must also meet clear decision margins. */
function retry<T>(make: () => T | null, what: string): T {
  for (let attempt = 0; attempt < 200; attempt++) { const item = make(); if (item) return item; }
  throw new Error(`Could not prepare ${what}.`);
}

/* ---------- grouped data (DATA3-D and DATA3-E) ---------- */

interface DataFrame {
  unit: DataUnit; start: number; width: number; classes: Range;
  /** The things counted in each class: singular and plural. */
  count: readonly [string, string];
  heading: string;
  /** "the mean …": what is averaged. */
  what: string;
  /** "the interquartile range of the …". */
  values: string;
  raw: (p: Character, place: string, n: number) => string;
  table: (p: Character, place: string, n: number) => string;
  /** Exam wording that introduces the data, ending before a colon. */
  exam: (n: number) => string;
  atMost: (v: number) => string;
  atLeast: (v: number) => string;
}
const DATA_FRAMES: readonly DataFrame[] = [
  { unit: 'cm', start: 15, width: 5, classes: [4, 5], count: ['fish', 'fish'], heading: 'Length (cm)', what: 'length of the fish', values: 'lengths',
    raw: (p, place, n) => `${p.name}, a fisheries officer at a landing site near ${place}, measures each of ${n} tilapia caught one morning. The lengths, in centimetres, are:`,
    table: (p, place, n) => `${p.name}, a fisheries officer at a landing site near ${place}, measures ${n} tilapia caught one morning and groups their lengths in a table.`,
    exam: (n) => `The lengths, in centimetres, of ${n} tilapia caught at a landing site were`,
    atMost: (v) => `were ${v} cm long or shorter`, atLeast: (v) => `were at least ${v} cm long` },
  { unit: 'marks', start: 20, width: 10, classes: [5, 6], count: ['learner', 'learners'], heading: 'Marks', what: 'mark', values: 'marks',
    raw: (p, place, n) => `${p.name}, a mathematics teacher at a school in ${place}, marks a test out of 100 for ${n} senior three learners. The marks are:`,
    table: (p, place, n) => `${p.name}, a mathematics teacher at a school in ${place}, groups the marks out of 100 that ${n} senior three learners scored in a test.`,
    exam: (n) => `The marks scored by ${n} learners in a mathematics test were`,
    atMost: (v) => `scored ${v} marks or less`, atLeast: (v) => `scored ${v} marks or more` },
  { unit: 'minutes', start: 10, width: 10, classes: [4, 5], count: ['patient', 'patients'], heading: 'Waiting time (minutes)', what: 'waiting time', values: 'waiting times',
    raw: (p, place, n) => `${p.name}, a nurse at a health centre in ${place}, records how long each of ${n} patients waits before seeing a clinical officer. The waiting times, in minutes, are:`,
    table: (p, place, n) => `${p.name}, a nurse at a health centre in ${place}, groups the times that ${n} patients waited before seeing a clinical officer.`,
    exam: (n) => `The times, in minutes, that ${n} patients waited at a health centre were`,
    atMost: (v) => `waited ${v} minutes or less`, atLeast: (v) => `waited ${v} minutes or more` },
  { unit: 'litres', start: 10, width: 10, classes: [4, 5], count: ['farmer', 'farmers'], heading: 'Milk delivered (litres)', what: 'amount of milk delivered', values: 'amounts of milk',
    raw: (p, place, n) => `At a milk collection centre in ${place}, ${p.name} records the milk delivered by each of ${n} farmers one morning. The amounts, in litres, are:`,
    table: (p, place, n) => `At a milk collection centre in ${place}, ${p.name} groups the amounts of milk delivered by ${n} farmers one morning.`,
    exam: (n) => `The amounts of milk, in litres, delivered by ${n} farmers to a collection centre were`,
    atMost: (v) => `delivered ${v} litres or less`, atLeast: (v) => `delivered ${v} litres or more` },
  { unit: 'years', start: 20, width: 10, classes: [4, 5], count: ['member', 'members'], heading: 'Age (years)', what: 'age of the members', values: 'ages',
    raw: (p, place, n) => `${p.name}, the secretary of a savings group in ${place}, lists the age of each of its ${n} members. The ages, in years, are:`,
    table: (p, place, n) => `${p.name}, the secretary of a savings group in ${place}, groups the ages of its ${n} members.`,
    exam: (n) => `The ages, in years, of ${n} members of a savings group were`,
    atMost: (v) => `were ${v} years old or younger`, atLeast: (v) => `were at least ${v} years old` },
  { unit: 'kg', start: 15, width: 5, classes: [5, 6], count: ['goat', 'goats'], heading: 'Mass (kg)', what: 'mass of the goats', values: 'masses',
    raw: (p, place, n) => `${p.name}, a livestock trader at a market near ${place}, weighs ${n} goats before selling them. The masses, in kilograms, are:`,
    table: (p, place, n) => `${p.name}, a livestock trader at a market near ${place}, weighs ${n} goats and groups their masses.`,
    exam: (n) => `The masses, in kilograms, of ${n} goats at a market were`,
    atMost: (v) => `weighed ${v} kg or less`, atLeast: (v) => `weighed ${v} kg or more` },
  { unit: 'minutes', start: 5, width: 10, classes: [4, 5], count: ['learner', 'learners'], heading: 'Time (minutes)', what: 'time taken to walk to school', values: 'times',
    raw: (p, place, n) => `${p.name}, a senior three learner at a day school in ${place}, asks ${n} classmates how many minutes they take to walk to school. The times are:`,
    table: (p, place, n) => `${p.name}, a senior three learner at a day school in ${place}, asks ${n} classmates how long they take to walk to school and groups the answers.`,
    exam: (n) => `The times, in minutes, that ${n} learners take to walk to school were`,
    atMost: (v) => `take ${v} minutes or less`, atLeast: (v) => `take ${v} minutes or more` },
  { unit: 'kg', start: 10, width: 5, classes: [4, 5], count: ['bunch', 'bunches'], heading: 'Mass (kg)', what: 'mass of the bunches', values: 'masses',
    raw: (p, place, n) => `${p.name} buys matooke from farmers near ${place} and weighs each of ${n} bunches. The masses, in kilograms, are:`,
    table: (p, place, n) => `${p.name} buys matooke from farmers near ${place}, weighs ${n} bunches and groups their masses.`,
    exam: (n) => `The masses, in kilograms, of ${n} bunches of matooke were`,
    atMost: (v) => `weighed ${v} kg or less`, atLeast: (v) => `weighed ${v} kg or more` },
];
const frameOf = (value: { unit: DataUnit; start: number; width: number }) => DATA_FRAMES.find((frame) => frame.unit === value.unit && frame.start === value.start && frame.width === value.width);

/** Frequencies that rise to one peak and fall again, add up to `total`, and have one modal class. */
function humpFrequencies(build: Build, classes: number, total: number): number[] {
  return retry(() => {
    const peak = build.rng.int(1, classes - 2);
    const weights = Array.from({ length: classes }, (_, i) => Math.max(1, (classes - Math.abs(i - peak)) * 3 + build.rng.int(-2, 2)));
    const sum = weights.reduce((s, w) => s + w, 0);
    const f = weights.map((w) => Math.max(1, Math.round((w * total) / sum)));
    f[peak] = (f[peak] ?? 0) + total - f.reduce((s, v) => s + v, 0);
    const top = Math.max(...f);
    return f.every((v) => v >= 1) && f.filter((v) => v === top).length === 1 && f.indexOf(top) === peak ? f : null;
  }, 'grouped frequencies');
}
/** Raw whole-number values that fall into the classes with the given frequencies. */
function rawValues(build: Build, start: number, width: number, frequencies: readonly number[]): number[] {
  return shuffle(build, frequencies.flatMap((f, i) => Array.from({ length: f }, () => build.rng.int(start + i * width, start + (i + 1) * width - 1))));
}
const classList = (start: number, width: number, classes: number) => `${groupedClasses(start, width, Array.from({ length: Math.min(3, classes) }, () => 0)).map((c) => groupedClassLabel(c.low, c.high)).join(', ')}, …`;
function tableSentence(frame: DataFrame, value: { start: number; width: number; frequencies: readonly number[] }): string {
  return `${frame.heading}: ${groupedClasses(value.start, value.width, value.frequencies).map((c) => `${groupedClassLabel(c.low, c.high)}, ${c.f} ${c.f === 1 ? frame.count[0] : frame.count[1]}`).join('; ')}.`;
}
const TALLY_HINT = (first: string) => `A class interval such as ${first} is a group of values. Make a tally mark for each value in its class; the number of tallies in a class is its frequency. Check that the frequencies add up to the number of values.`;

function rawTask(build: Build, frame: DataFrame, ask: GroupedFrequency['ask'], n: number, classes = between(build, frame.classes)): GroupedFrequency {
  return checked((): GroupedFrequency => {
    const frequencies = humpFrequencies(build, classes, n);
    const classIndex = ask === 'class' ? build.rng.int(0, classes - 1) : ask === 'at-most' || ask === 'at-least' ? build.rng.int(1, classes - 2) : 0;
    return { skill: 'grouped-frequency', raw: rawValues(build, frame.start, frame.width, frequencies), frequencies: [], start: frame.start, width: frame.width, classes, ask, classIndex, unit: frame.unit };
  });
}
function groupedAsk(frame: DataFrame, value: GroupedFrequency): string {
  const c = groupedClasses(value.start, value.width, Array.from({ length: value.classes }, () => 0))[value.classIndex];
  const target = c ? groupedClassLabel(c.low, c.high) : '';
  return { table: `make a frequency table for the ${frame.values}.`, class: `find the frequency of the class ${target}.`,
    'at-most': `find how many ${frame.count[1]} ${frame.atMost(c?.high ?? 0)}.`, 'at-least': `find how many ${frame.count[1]} ${frame.atLeast(c?.low ?? 0)}.`,
    'modal-class': `find the modal class (the class with the most ${frame.count[1]}).` }[value.ask];
}
function frequencyGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'data3-raw', DATA_FRAMES);
  const ask = build.rng.pick(([['table', 'table', 'class', 'modal-class'], ['table', 'at-most', 'modal-class', 'class'], ['at-least', 'at-most', 'table', 'modal-class']] as const)[build.level]);
  const n = between(build, ([[20, 24], [28, 32], [36, 40]] as const)[build.level]);
  const value = rawTask(build, frame, ask, n);
  return { body: task(value), story: `${frame.raw(build.cast.person(), build.cast.place(), n)} ${value.raw.join(', ')}. ${TALLY_HINT(groupedClassLabel(value.start, value.start + value.width - 1))} Using the class intervals ${classList(value.start, value.width, value.classes)}, ${groupedAsk(frame, value)}` };
}

const MEASURE_HINT = (boundary: string): Record<GroupedMeasure['ask'], string> => ({
  mean: 'We do not know each value, so the mid-point of each class (half-way between its limits) stands for the values in it. Multiply each mid-point by its frequency, add these products and divide by the total frequency.',
  median: `The median is the middle value when the values are in order. The cumulative frequency is a running total of the frequencies. A class boundary lies half-way between two classes, such as ${boundary}.`,
  mode: 'The modal class is the class with the highest frequency. The mode is estimated inside the modal class, closer to the side whose neighbouring class has the larger frequency.',
  iqr: 'Quartiles split the ordered values into four equal parts. The interquartile range, the upper quartile minus the lower quartile, shows how spread out the middle half of the values is.',
});
const MEASURE_WORD: Record<GroupedMeasure['ask'], string> = { mean: 'mean', median: 'median', mode: 'mode', iqr: 'interquartile range' };
function measureQuestion(frame: DataFrame, ask: GroupedMeasure['ask']): string {
  return ask === 'iqr' || ask === 'mode' ? `the ${MEASURE_WORD[ask]} of the ${frame.values}` : `the ${MEASURE_WORD[ask]} ${frame.what}`;
}
function measureTask(build: Build, frame: DataFrame, ask: GroupedMeasure['ask'], n: number, classes: number): GroupedMeasure {
  return checked((): GroupedMeasure => ({ skill: 'grouped-measure', start: frame.start, width: frame.width, frequencies: humpFrequencies(build, classes, n), ask, unit: frame.unit }));
}
function measureGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'data3-table', DATA_FRAMES);
  const ask = build.rng.pick(([['mean', 'mean', 'mode'], ['mean', 'median', 'mode', 'median'], ['median', 'iqr', 'mean', 'mode']] as const)[build.level]);
  const n = between(build, ([[20, 30], [30, 45], [40, 60]] as const)[build.level]);
  const value = measureTask(build, frame, ask, n, between(build, frame.classes));
  return { body: task(value), story: `${frame.table(build.cast.person(), build.cast.place(), n)} ${tableSentence(frame, value)} ${MEASURE_HINT(`${frame.start + frame.width - 0.5} between ${groupedClassLabel(frame.start, frame.start + frame.width - 1)} and ${groupedClassLabel(frame.start + frame.width, frame.start + 2 * frame.width - 1)}`)[ask]} Estimate ${measureQuestion(frame, ask)}, correct to 1 decimal place.` };
}

function frequencyExtended(build: Build): ExtendedItem {
  const head = build.cast.person(); const place = build.cast.place();
  const frame = DATA_FRAMES[2] as DataFrame;
  return retry(() => {
    const n = build.level === 0 ? 20 : 40; const target = build.rng.pick([60, 70, 75, 80]);
    const table = rawTask(build, frame, 'table', n, 5);
    const within = table.raw.filter((value) => value <= 39).length; const percent = (within / n) * 100;
    if (Math.abs(percent - target) < 5) return null;
    const make = (ask: GroupedFrequency['ask'], classIndex = 0): GroupedFrequency => ({ ...table, ask, classIndex });
    const met = percent >= target;
    return { title: `Waiting times at a health centre in ${place}`, facts: facts([n, target, 39, ...table.raw]),
      situation: `${head.name} is the in-charge of a health centre in ${place}. One busy Monday, the nurses recorded how long each of ${n} patients waited before seeing a clinical officer. The waiting times, in minutes, were: ${table.raw.join(', ')}. The district expects at least ${target}% of patients to be seen within 39 minutes. If the health centre has missed this target, ${head.name} will ask the district for another clinical officer, but ${head.he} is not sure whether the target was met.`,
      parts: [
        { body: task(make('table')), prompt: 'Using class intervals 10–19, 20–29, 30–39, …, construct a frequency distribution table for the waiting times.' },
        { body: task(make('modal-class')), prompt: 'State the modal class of the waiting times.' },
        { body: task(make('at-most', 2)), prompt: 'How many patients were seen within 39 minutes?' },
        { body: open(`Patients seen within 39 minutes: ${within} of ${n}.\nPercentage = ${within} ÷ ${n} × 100 = ${fmt(roundTo(percent, 1))}% (or compare ${within} with ${target}% of ${n} = ${(target * n) / 100}).\n${met ? `This meets the target of ${target}%, so ${head.name} does not need to ask for another clinical officer on these figures.` : `This is below the target of ${target}%, so ${head.name} should ask the district for another clinical officer.`}\nAward scores for the percentage or the comparison, and for a decision that follows from it.`),
          prompt: `Advise ${head.name} whether to ask the district for another clinical officer. Support your advice with calculations.` },
      ] };
  }, 'a waiting-time item');
}
function frequencyExtendedAlt(build: Build): ExtendedItem {
  const manager = build.cast.person(); const place = build.cast.place();
  const frame = DATA_FRAMES[3] as DataFrame;
  return retry(() => {
    const n = build.rng.pick(build.level === 0 ? [24, 30] : [36, 40, 44]);
    const table = rawTask(build, frame, 'table', n, 5);
    const big = table.raw.filter((value) => value >= 30).length;
    if (Math.abs(big - n / 2) < 3) return null;
    const make = (ask: GroupedFrequency['ask'], classIndex = 0): GroupedFrequency => ({ ...table, ask, classIndex });
    const frequencies = answerOf(make('table'));
    return { title: `Milk deliveries at a cooperative in ${place}`, facts: facts([n, 30, ...table.raw]),
      situation: `${manager.name} manages a dairy cooperative in ${place}. One morning, ${n} farmers delivered milk to the collection centre. The amounts, in litres, were: ${table.raw.join(', ')}. The cooperative has one small cooler. ${manager.name} will buy a bigger cooler only if more than half of the farmers deliver 30 litres or more each, and does not yet know whether this is so.`,
      parts: [
        { body: task(make('table')), prompt: 'Using class intervals 10–19, 20–29, 30–39, …, construct a frequency distribution table for the amounts of milk.' },
        { body: open(`Teacher-assessed drawing: automatic checks do not assess the histogram.\nHorizontal axis: milk delivered (litres), marked with the class boundaries 9.5, 19.5, 29.5, 39.5, 49.5 and 59.5. Vertical axis: number of farmers (frequency), with a uniform scale.\nBars touch and have heights ${frequencies}. Accept heights within half a small square.\nAward scores for a uniform scale, correct bars on the class boundaries, labelled axes and a title.`),
          prompt: 'Draw a histogram to represent the information.' },
        { body: task(make('at-least', 2)), prompt: 'How many farmers delivered 30 litres or more?' },
        { body: open(`Farmers delivering 30 litres or more: ${big} of ${n}. Half of the farmers is ${n} ÷ 2 = ${n / 2}.\n${big > n / 2 ? `${big} is more than ${n / 2}, so ${manager.name} should buy the bigger cooler.` : `${big} is not more than ${n / 2}, so the condition is not met and ${manager.name} should not buy the bigger cooler yet.`}\nAward scores for the comparison with half of ${n} and a decision that follows from it.`),
          prompt: `Advise ${manager.name} whether to buy the bigger cooler. Support your advice with calculations.` },
      ] };
  }, 'a milk-delivery item');
}

function measureExtended(build: Build): ExtendedItem {
  const head = build.cast.person(); const place = build.cast.place();
  const frame = DATA_FRAMES[1] as DataFrame;
  return retry(() => {
    const n = build.rng.pick([40, 45, 50]);
    const mean = measureTask(build, frame, 'mean', n, 6);
    const estimate = Number(answerOf(mean));
    const last = Math.round(estimate + build.rng.pick([-5, -4, -3, -2, 2, 3])) - 3;
    const gap = estimate - (last + 3);
    if (Math.abs(gap) < 1.5) return null;
    const median: GroupedMeasure = { ...mean, ask: 'median' };
    const pairs = groupedClasses(mean.start, mean.width, mean.frequencies).map((c) => `${groupedClassLabel(c.low, c.high)}: ${c.f}`).join('; ');
    return { title: `End-of-term marks at a school in ${place}`, facts: facts([n, last, ...mean.frequencies]),
      situation: `At a school in ${place}, ${n} senior three learners sat the same mathematics test at the end of term. ${head.name}, the head of the mathematics department, grouped their marks out of 100 (marks: number of learners): ${pairs}. Last term, the mean mark was ${last}. The department will report that the class has improved only if this term's mean mark is at least 3 marks higher than last term's. ${head.name} has not yet worked out this term's mean.`,
      parts: [
        { body: task(mean), prompt: 'Calculate an estimate of the mean mark, correct to 1 decimal place.' },
        { body: task(median), prompt: 'Estimate the median mark, correct to 1 decimal place.' },
        { body: open(`Mean ≈ ${dp1(estimate)}. Last term's mean + 3 = ${last} + 3 = ${last + 3}.\n${gap > 0 ? `${dp1(estimate)} is at least ${last + 3}, so the department can report that the class has improved.` : `${dp1(estimate)} is less than ${last + 3}, so the department cannot report an improvement of 3 marks.`}\nThe median (${answerOf(median)}) may be mentioned as further support.\nAward scores for the comparison with ${last + 3} and a decision that follows from it.`),
          prompt: `Advise ${head.name} whether the department can report that the class has improved. Support your advice with calculations.` },
      ] };
  }, 'a marks item');
}
function measureExtendedAlt(build: Build): ExtendedItem {
  const chair = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const n = build.rng.pick([40, 48, 50]);
    const frequencies = humpFrequencies(build, 5, n);
    const base = { skill: 'grouped-measure' as const, start: 10, width: 10, frequencies, unit: 'thousand shillings' as const };
    const mode: GroupedMeasure = { ...base, ask: 'mode' }; const median: GroupedMeasure = { ...base, ask: 'median' }; const iqr: GroupedMeasure = { ...base, ask: 'iqr' };
    if (![mode, median, iqr].every((value) => { try { answerOf(value); return true; } catch { return false; } })) return null;
    const m = Number(answerOf(median)); const spread = Number(answerOf(iqr));
    const minMedian = Math.round(m + build.rng.pick([-4, -3, -2, 2, 3])); const maxSpread = Math.round(spread + build.rng.pick([-4, -3, -2, 2, 3, 4]));
    if (Math.abs(m - minMedian) < 1.5 || Math.abs(spread - maxSpread) < 1.5 || maxSpread < 5) return null;
    const pairs = groupedClasses(10, 10, frequencies).map((c) => `${groupedClassLabel(c.low, c.high)}: ${c.f}`).join('; ');
    const ok = m >= minMedian && spread <= maxSpread;
    return { title: `Boda boda takings at a stage in ${place}`, facts: facts([n, minMedian, maxSpread, ...frequencies]),
      situation: `${chair.name} chairs the savings group of the boda boda riders at a stage in ${place}. One Saturday, ${n} riders recorded their takings, in thousands of shillings (takings: number of riders): ${pairs}. A lender will offer the group loans for new motorcycles only if the median daily takings are at least ${minMedian} thousand shillings and the interquartile range is at most ${maxSpread} thousand shillings. ${chair.name} must decide whether to apply.`,
      parts: [
        { body: task(mode), prompt: 'Estimate the modal daily takings, correct to 1 decimal place.' },
        { body: task(median), prompt: 'Estimate the median daily takings, correct to 1 decimal place.' },
        { body: task(iqr), prompt: 'Estimate the interquartile range of the daily takings, correct to 1 decimal place.' },
        { body: open(`Median ≈ ${dp1(m)} thousand shillings; the lender needs at least ${minMedian}: ${m >= minMedian ? 'met' : 'not met'}.\nInterquartile range ≈ ${dp1(spread)} thousand shillings; the lender allows at most ${maxSpread}: ${spread <= maxSpread ? 'met' : 'not met'}.\n${ok ? `Both conditions are met, so ${chair.name} should apply for the loans.` : `At least one condition is not met, so the group should not apply yet.`}\nAward scores for comparing each value with its condition and a decision that follows from both.`),
          prompt: `Advise ${chair.name} whether the group should apply for the loans. Support your advice with calculations.` },
      ] };
  }, 'a takings item');
}

function groupedShortPrompt(body: QuestionBody): string | undefined {
  if (body.kind !== 'math-task') return undefined;
  const value = body.task;
  if (value.skill === 'grouped-frequency' && value.raw.length) {
    const frame = frameOf(value); if (!frame) return undefined;
    const c = groupedClasses(value.start, value.width, Array.from({ length: value.classes }, () => 0))[value.classIndex];
    const ask = { table: 'construct a frequency distribution table', class: `find the frequency of the class ${c ? groupedClassLabel(c.low, c.high) : ''}`,
      'at-most': `find how many ${frame.count[1]} ${frame.atMost(c?.high ?? 0)}`, 'at-least': `find how many ${frame.count[1]} ${frame.atLeast(c?.low ?? 0)}`, 'modal-class': 'state the modal class' }[value.ask];
    return `${frame.exam(value.raw.length)}: ${value.raw.join(', ')}. Using class intervals ${classList(value.start, value.width, value.classes)}, ${ask}.`;
  }
  if (value.skill === 'grouped-measure') {
    const frame = frameOf(value); if (!frame) return undefined;
    const n = value.frequencies.reduce((sum, f) => sum + f, 0);
    const pairs = groupedClasses(value.start, value.width, value.frequencies).map((c) => `${groupedClassLabel(c.low, c.high)}: ${c.f}`).join('; ');
    return `${frame.exam(n)} grouped as follows (class: frequency): ${pairs}. Calculate an estimate of ${measureQuestion(frame, value.ask)}, correct to 1 decimal place.`;
  }
  return undefined;
}

/* ---------- TRIG2-C: the sine and cosine rules ---------- */

const LAKE_PLACES = ['Kalangala', 'Entebbe', 'Jinja', 'Pakwach', 'Nebbi', 'Kasese', 'Masaka', 'Busia', 'Namayingo', 'Buikwe', 'Mukono', 'Rakai'] as const;
const RULE_HINT: Record<Triangle['rule'], string> = {
  'cosine-side': 'When two sides and the angle between them (the included angle) are known, the third side comes from the cosine rule: a² = b² + c² − 2bc cos A.',
  'cosine-angle': 'When all three sides are known, an angle comes from the cosine rule: cos A = (b² + c² − a²) ÷ 2bc, where a is the side opposite angle A.',
  'sine-side': 'The sine rule says that each side divided by the sine of the angle opposite it gives the same number: a ÷ sin A = b ÷ sin B = c ÷ sin C. The angles of a triangle add up to 180°.',
  'sine-angle': 'The sine rule also works for angles: sin B ÷ b = sin A ÷ a, where each angle is opposite the side with the same letter.',
};
const half = (build: Build, low: number, high: number) => build.rng.int(Math.ceil(low * 2), Math.floor(high * 2)) / 2;
const tri = (rule: Triangle['rule'], vertices: [string, string, string], sides: [number, number, number], angles: [number, number, number], find: number, unit: Triangle['unit']): Triangle =>
  ({ skill: 'triangle-rule', rule, vertices, sides, angles, find, unit });
type TriangleFrame = (build: Build, p: Character) => { value: Triangle; story: string };
const TRIANGLE_FRAMES: readonly TriangleFrame[] = [
  (build, p) => {
    const hour = build.rng.pick([1, 2, 4, 5, 7, 8, 10, 11]); const angle = 30 * Math.min(hour, 12 - hour);
    const h = build.rng.int(6, 9); const m = h + build.rng.int(2, 5);
    const value = tri('cosine-side', ['O', 'H', 'M'], [0, m, h], [angle, 0, 0], 0, 'cm');
    return { value, story: `${p.name} hangs a new wall clock in the staff room of a school in ${build.cast.place()}. The hour hand is ${h} cm long and the minute hand is ${m} cm long. Each hour mark is 360° ÷ 12 = 30° from the next, so at ${hour} o’clock the angle between the hands is ${angle}°. ${RULE_HINT['cosine-side']} How far apart are the tips of the two hands at ${hour} o’clock, correct to 1 decimal place?` };
  },
  (build, p) => {
    const a = build.level === 2 ? half(build, 4, 15) : build.rng.int(4, 15); const b = build.rng.int(4, 15); let angle = 90;
    while (angle === 90) angle = build.rng.int(35, 145);
    const value = tri('cosine-side', ['L', 'A', 'B'], [0, b, a], [angle, 0, 0], 0, 'km');
    return { value, story: `${p.name} watches two fishing boats leave a landing site L near ${build.rng.pick(LAKE_PLACES)} at the same time. Boat A sails ${a} km in a straight line and boat B sails ${b} km in another straight line. The angle between their paths at L is ${angle}°. ${RULE_HINT['cosine-side']} How far apart are the two boats now, correct to 1 decimal place?` };
  },
  (build, p) => {
    const [x, y, z] = retry(() => { const s = [build.rng.int(20, 80), build.rng.int(20, 80), build.rng.int(20, 80)].sort((m, n) => m - n) as [number, number, number]; return s[0] + s[1] > s[2] + 5 ? s : null; }, 'a plot');
    const sides = shuffle(build, [x, y, z]) as [number, number, number]; const find = build.rng.int(0, 2);
    const value = tri('cosine-angle', ['P', 'Q', 'R'], sides, [0, 0, 0], find, 'm');
    return { value, story: `${p.name} owns a triangular plot of land PQR near ${build.cast.place()}. The sides are QR = ${sides[0]} m, PR = ${sides[1]} m and PQ = ${sides[2]} m. ${he(p)} wants to plant a hedge along two sides and needs the size of the angle at corner ${value.vertices[find]}. ${RULE_HINT['cosine-angle']} Find angle ${value.vertices[find]}, correct to 1 decimal place.` };
  },
  (build, p) => {
    const d = build.rng.int(4, 12) * 10; const a = build.rng.int(40, 75); const b = build.rng.int(40, 75);
    const value = tri('sine-side', ['A', 'B', 'C'], [0, 0, d], [a, b, 0], 1, 'm');
    return { value, story: `To find the width of a river near ${build.cast.place()} without crossing it, ${p.name}, a surveyor, marks two points A and B, ${d} m apart, on one bank. A tree C stands on the far bank. ${he(p)} measures angle CAB = ${a}° and angle CBA = ${b}°. ${RULE_HINT['sine-side']} How far is the tree from A (the length AC), correct to 1 decimal place?` };
  },
  (build, p) => {
    const r = build.rng.pick([3.5, 4, 4.5, 5]); const s = retry(() => { const v = half(build, r * 1.2, r * 1.9); return v > r && v < 2 * r ? v : null; }, 'a roof');
    const value = tri('cosine-angle', ['T', 'L', 'R'], [s, r, r], [0, 0, 0], 0, 'm');
    return { value, story: `${p.name}, a carpenter in ${build.cast.place()}, builds a roof truss in the shape of a triangle TLR. The two sloping rafters TL and TR are each ${r} m long and the tie beam LR at the bottom is ${s} m long. ${RULE_HINT['cosine-angle']} Find the angle LTR between the two rafters at the top, correct to 1 decimal place.` };
  },
  (build, p) => {
    const [d1, d2] = retry(() => { const one = build.rng.int(10, 25); const two = build.rng.int(10, 25); return Math.abs(one - two) < 6 && one !== two ? [one, two] as const : null; }, 'a shot');
    const value = tri('cosine-angle', ['P', 'A', 'B'], [7.3, d2, d1], [0, 0, 0], 0, 'm');
    return { value, story: `During football practice at a school in ${build.cast.place()}, ${p.name} stands at point P, ${d1} m from goalpost A and ${d2} m from goalpost B. The goalposts are 7.3 m apart. ${RULE_HINT['cosine-angle']} Find angle APB, the angle within which ${p.he} must aim to score, correct to 1 decimal place.` };
  },
  (build, p) => {
    const a = build.rng.int(6, 12) * 10; const b = Math.round(a * (build.rng.int(50, 90) / 100)); const angle = build.rng.int(40, 80);
    const value = tri('sine-angle', ['A', 'B', 'C'], [a, b, 0], [angle, 0, 0], 1, 'm');
    return { value, story: `${p.name}, a land surveyor in ${build.cast.place()}, measures a triangular field ABC. BC = ${a} m, AC = ${b} m and angle BAC = ${angle}°. ${RULE_HINT['sine-angle']} Find angle ABC, correct to 1 decimal place.` };
  },
];
function triangleGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'triangle-story', TRIANGLE_FRAMES);
  const made = retry(() => { const item = frame(build, build.cast.person()); try { answerOf(item.value); return item; } catch { return null; } }, 'a triangle');
  return { body: task(made.value), story: made.story };
}
/** A length correct to 1 decimal place, as a learner carries it into the next part. */
const carried = (value: Triangle) => Number(answerOf(value));
function triangleExtended(build: Build): ExtendedItem {
  const owner = build.cast.person(); const place = build.rng.pick(LAKE_PLACES);
  return retry(() => {
    const a = build.rng.int(6, 18); const b = build.rng.int(6, 18); const angle = build.rng.int(40, 130);
    if (angle === 90 || a === b) return null;
    const distance = tri('cosine-side', ['L', 'A', 'B'], [0, b, a], [angle, 0, 0], 0, 'km');
    const ab = carried(distance);
    const range = Math.round(ab + build.rng.pick([-4, -3, -2, 2, 3, 4]));
    if (Math.abs(ab - range) < 1.5 || range < 3) return null;
    const turn = tri('cosine-angle', ['L', 'A', 'B'], [ab, b, a], [0, 0, 0], 2, 'km');
    if (!solveTriangle(turn)) return null;
    return { title: `Two fishing boats near ${place}`, facts: facts([a, b, angle, range]),
      situation: `${owner.name} owns two fishing boats at a landing site L near ${place}. One morning, boat A sails ${a} km from L in a straight line and boat B sails ${b} km from L in another straight line. The angle between their paths at L is ${angle}°. The radios on the boats work over distances of up to ${range} km. Boat B will later sail straight to boat A with fuel. ${owner.name} is not sure whether the two crews can still talk to each other by radio.`,
      parts: [
        { body: task(distance), prompt: 'Find the distance between the two boats, correct to 1 decimal place.' },
        { body: task(turn), prompt: 'Using your answer to (a), find angle LBA, the angle between the path of boat B from L and its course to boat A, correct to 1 decimal place.' },
        { body: open(`AB ≈ ${dp1(ab)} km and the radios work up to ${range} km.\n${ab <= range ? `${dp1(ab)} km is within ${range} km, so the crews can talk by radio.` : `${dp1(ab)} km is more than ${range} km, so the crews cannot talk by radio; ${owner.name} should arrange another way to keep in touch, such as phones or a closer route.`}\nAward scores for comparing the distance with the radio range and a decision that follows from it.`),
          prompt: `Advise ${owner.name} whether the two crews can talk to each other by radio. Support your advice with calculations.` },
      ] };
  }, 'a boats item');
}
function triangleExtendedAlt(build: Build): ExtendedItem {
  const owner = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const c = build.rng.int(3, 8) * 10; const b = build.rng.int(3, 8) * 10; const angle = build.rng.int(50, 120);
    const strands = build.rng.pick([3, 4]); const price = build.rng.pick([85_000, 90_000, 95_000, 110_000]);
    const side = tri('cosine-side', ['A', 'B', 'C'], [0, b, c], [angle, 0, 0], 0, 'm');
    const bc = carried(side);
    const perimeter = roundTo(b + c + bc, 1); const wire = roundTo(strands * perimeter, 1); const rolls = Math.ceil(wire / 100);
    if (wire % 100 < 5 || wire % 100 > 95) return null;
    const enough = build.rng.chance(0.5);
    const budget = (enough ? rolls * price + build.rng.int(2, 8) * 5000 : (rolls - 1) * price + build.rng.int(2, 8) * 5000);
    const corner = tri('cosine-angle', ['A', 'B', 'C'], [bc, b, c], [0, 0, 0], 1, 'm');
    if (!solveTriangle(corner)) return null;
    return { title: `Fencing a plot near ${place}`, facts: facts([c, b, angle, strands, price, budget]),
      situation: `${owner.name} has bought a triangular plot ABC near ${place} to plant oranges. AB = ${c} m, AC = ${b} m and angle BAC = ${angle}°. ${he(owner)} will put up a fence of ${strands} strands of barbed wire all round the plot. Barbed wire is sold in rolls of 100 m at ${fmt(price)} shillings per roll, and ${owner.name} has ${fmt(budget)} shillings for the wire. ${he(owner)} also needs the angle at corner B to set out the first row of trees, and does not know whether the money is enough.`,
      parts: [
        { body: task(side), prompt: 'Find the length of side BC, correct to 1 decimal place.' },
        { body: task(corner), prompt: 'Using your answer to (a), find angle ABC, correct to 1 decimal place.' },
        { body: open(`Perimeter = ${c} + ${b} + ${dp1(bc)} = ${dp1(perimeter)} m. Wire = ${strands} × ${dp1(perimeter)} = ${dp1(wire)} m, so ${rolls} rolls are needed (${rolls - 1} rolls give only ${(rolls - 1) * 100} m).\nCost = ${rolls} × ${fmt(price)} = ${fmt(rolls * price)} shillings.\n${budget >= rolls * price ? `${fmt(budget)} shillings is enough, with ${fmt(budget - rolls * price)} shillings left.` : `${fmt(budget)} shillings is not enough: ${owner.name} needs ${fmt(rolls * price - budget)} shillings more.`}\nAward scores for the perimeter, the number of whole rolls, the cost and a decision that follows from them.`),
          prompt: `Advise ${owner.name} whether the money is enough to buy the wire. Support your advice with calculations.` },
      ] };
  }, 'a fencing item');
}

/* ---------- PROB-G: probabilities from Venn diagrams ---------- */

interface Survey {
  labels: readonly [string, string, string];
  people: readonly [string, string];
  verb: readonly [string, string];
  category: string;
  story: (p: Character, place: string) => string;
  /** What happens to the person picked at random. */
  pick: string;
}
const SURVEYS: readonly Survey[] = [
  { labels: ['football', 'netball', 'volleyball'], people: ['learners', 'learner'], verb: ['play', 'plays'], category: 'games', pick: 'is picked at random to lead the sports day parade',
    story: (p, place) => `${p.name}, the games captain at a school in ${place}, asks senior three learners which games they play.` },
  { labels: ['maize', 'beans', 'cassava'], people: ['farmers', 'farmer'], verb: ['grow', 'grows'], category: 'crops', pick: 'is chosen at random to host a field day',
    story: (p, place) => `${p.name}, an agricultural extension officer near ${place}, asks farmers in a parish which crops they grow.` },
  { labels: ['tea', 'juice', 'soda'], people: ['guests', 'guest'], verb: ['took', 'took'], category: 'drinks', pick: 'is chosen at random to win a door prize',
    story: (p, place) => `At a wedding reception in ${place}, ${p.name} keeps a record of the drinks the guests took.` },
  { labels: ['goats', 'cows', 'chickens'], people: ['households', 'household'], verb: ['keep', 'keeps'], category: 'animals', pick: 'is visited at random by a veterinary officer',
    story: (p, place) => `${p.name}, a village health team member in ${place}, records which animals the households in a village keep.` },
  { labels: ['Agriculture', 'Physics', 'Art'], people: ['learners', 'learner'], verb: ['take', 'takes'], category: 'subjects', pick: 'is picked at random to show visitors round the school',
    story: (p, place) => `${p.name}, the director of studies at a school in ${place}, checks which elective subjects the senior three learners take.` },
  { labels: ['tomatoes', 'onions', 'cabbages'], people: ['traders', 'trader'], verb: ['sell', 'sells'], category: 'vegetables', pick: 'is chosen at random to attend a market meeting',
    story: (p, place) => `${p.name}, the market master at a market in ${place}, records which vegetables the traders sell.` },
  { labels: ['Debate', 'Drama', 'Scouts'], people: ['learners', 'learner'], verb: ['belong to', 'belongs to'], category: 'clubs', pick: 'is picked at random to speak at assembly',
    story: (p, place) => `${p.name}, a teacher on duty at a school in ${place}, counts the senior three learners who belong to three clubs.` },
];
const venn = (survey: Survey, k: 2 | 3, regions: number[], hide: Venn['hide'], event: Venn['event']): Venn => ({
  skill: 'venn-probability', labels: survey.labels.slice(0, k), regions, people: [survey.people[0], survey.people[1]],
  verb: [survey.verb[0], survey.verb[1]], category: survey.category, hide, event,
});
function vennRegions(build: Build, k: 2 | 3): number[] {
  const top = ([[4, 15], [3, 18], [2, 20]] as const)[build.level];
  return Array.from({ length: 1 << k }, (_, mask) => (k === 3 && mask === 7 ? build.rng.int(1, 6) : build.rng.int(mask === 0 ? 2 : top[0], top[1])));
}
const VENN_HINT = 'A Venn diagram shows each group as a circle inside a rectangle for everyone asked. Where circles overlap, the people belong to both groups. Fill in the overlap first, then subtract to find each "only" region. The probability is the number in the event divided by the total number asked.';
function vennGuided(build: Build): GuidedItem {
  const survey = pickFrame(build, 'venn-story', SURVEYS);
  const k: 2 | 3 = build.level === 0 ? 2 : build.level === 2 ? 3 : build.rng.chance(0.5) ? 3 : 2;
  const events = k === 2 ? ['only-first', 'all', 'none', 'exactly-one', 'at-least-one'] as const : ['exactly-one', 'exactly-two', 'at-least-two', 'all', 'none', 'only-first'] as const;
  const value = checked((): Venn => venn(survey, k, vennRegions(build, k), build.level === 0 ? 'centre' : build.rng.pick(['centre', 'outside'] as const), build.rng.pick(events)));
  return { body: task(value), story: `${survey.story(build.cast.person(), build.cast.place())} ${surveyText(value)} ${VENN_HINT} One ${value.people[1]} ${survey.pick}. What is the probability that the ${value.people[1]} ${vennEventWords(value)}?` };
}
/** The survey counts in a story: every count except the one the learner works out. */
function surveyText(value: Venn, f = vennFacts(value)): string {
  const verb = (count: number) => value.verb[count === 1 ? 1 : 0];
  const sets = value.labels.map((label, i) => `${f.sets[i]} ${verb(f.sets[i] ?? 0)} ${label}`);
  const pairs = f.pairs.map((pair) => `${pair.count} ${verb(pair.count)} both ${value.labels[pair.i]} and ${value.labels[pair.j]}`);
  const last = value.hide === 'outside' ? `${f.centre} ${verb(f.centre)} ${value.labels.length === 3 ? 'all three' : 'both'}` : `${f.outside} ${verb(f.outside)} ${value.labels.length === 3 ? 'none of them' : 'neither'}`;
  return `Of the ${f.total} ${value.people[0]} asked, ${join([...sets, ...pairs, last])}.`;
}
function regionGuide(value: Venn): string {
  const L = vennLetters(value.labels); const r = value.regions;
  return value.labels.length === 2
    ? `Regions: ${L[0]} only ${r[1]}, both ${r[3]}, ${L[1]} only ${r[2]}, neither ${r[0]} (total ${r.reduce((s, v) => s + v, 0)}).`
    : `Regions: ${L[0]} only ${r[1]}, ${L[1]} only ${r[2]}, ${L[2]} only ${r[4]}, ${L[0]} and ${L[1]} only ${r[3]}, ${L[0]} and ${L[2]} only ${r[5]}, ${L[1]} and ${L[2]} only ${r[6]}, all three ${r[7]}, none ${r[0]} (total ${r.reduce((s, v) => s + v, 0)}).`;
}
const probabilityOf = (value: Venn) => { const [n = 0, d = 1] = answerOf(value).split('/').map(Number); return n / d; };
function vennExtended(build: Build): ExtendedItem {
  const patron = build.cast.person(); const place = build.cast.place();
  const survey = SURVEYS[6] as Survey;
  return retry(() => {
    const regions = vennRegions(build, 3);
    const one = venn(survey, 3, regions, 'centre', 'exactly-one'); const two = venn(survey, 3, regions, 'centre', 'at-least-two');
    try { answerOf(one); answerOf(two); } catch { return null; }
    const p = probabilityOf(two); const threshold = build.rng.pick([0.2, 0.25, 0.3, 0.35, 0.4]);
    if (Math.abs(p - threshold) < 0.05) return null;
    const f = vennFacts(one);
    return { title: `Club members at a school in ${place}`, facts: facts([f.total, ...f.sets, ...f.pairs.map((pair) => pair.count), f.outside]),
      situation: `${patron.name} is the patron of three clubs at a school in ${place}: Debate, Drama and Scouts. ${surveyText(one, f)} Members of two or more clubs often miss meetings because the clubs meet at the same time. If the probability that a learner chosen at random belongs to at least two of the clubs is more than ${threshold}, ${patron.name} will give each club its own meeting day. ${he(patron)} has not yet worked out this probability.`,
      parts: [
        { body: open(`Teacher-assessed drawing: automatic checks do not assess the Venn diagram.\nThree overlapping circles ${one.labels.map((label, i) => `${vennLetters(one.labels)[i]} (${label})`).join(', ')} inside a rectangle U with n(U) = ${f.total}. Let x be the number in all three clubs: ${f.pairs.map((pair) => pair.count).join(' − x, ')} − x for the pairs only, and x = ${f.centre}.\n${regionGuide(one)}\nAward scores for the labelled diagram, the equation for x and the correct region counts.`),
          prompt: 'Represent the information on a Venn diagram, and find the number of learners who belong to all three clubs.' },
        { body: task(one), prompt: 'Find the probability that a learner chosen at random belongs to exactly one club.' },
        { body: task(two), prompt: 'Find the probability that a learner chosen at random belongs to at least two of the clubs.' },
        { body: open(`P(at least two clubs) = ${answerOf(two)} ≈ ${roundTo(p, 3)}, and the condition is more than ${threshold}.\n${p > threshold ? `${roundTo(p, 3)} is more than ${threshold}, so ${patron.name} should give each club its own meeting day.` : `${roundTo(p, 3)} is not more than ${threshold}, so the clubs can keep meeting at the same time.`}\nAward scores for the comparison and a decision that follows from it.`),
          prompt: `Advise ${patron.name} whether to give each club its own meeting day. Support your advice with calculations.` },
      ] };
  }, 'a clubs item');
}
function vennExtendedAlt(build: Build): ExtendedItem {
  const chair = build.cast.person(); const place = build.cast.place();
  const water: Survey = { labels: ['rain-water tanks', 'the borehole', ''], people: ['households', 'household'], verb: ['use', 'uses'], category: 'sources', pick: '', story: () => '' };
  return retry(() => {
    const regions = vennRegions(build, 2);
    const only = venn(water, 2, regions, 'outside', 'only-first'); const none = venn(water, 2, regions, 'outside', 'none');
    try { answerOf(only); answerOf(none); } catch { return null; }
    const p = probabilityOf(none); const threshold = build.rng.pick([0.1, 0.15, 0.2, 0.25]);
    if (Math.abs(p - threshold) < 0.05) return null;
    const f = vennFacts(only);
    return { title: `Water sources in a village near ${place}`, facts: facts([f.total, ...f.sets, f.centre]),
      situation: `${chair.name}, the LC1 chairperson of a village near ${place}, surveys ${f.total} households about their water. ${f.sets[0]} households use rain-water tanks, ${f.sets[1]} use the borehole and ${f.centre} use both. The other households fetch water from a stream. If the probability that a household chosen at random uses neither the tanks nor the borehole is more than ${threshold}, ${chair.name} will ask the sub-county for a second borehole. ${he(chair)} is not sure whether to make the request.`,
      parts: [
        { body: open(`Teacher-assessed drawing: automatic checks do not assess the Venn diagram.\nTwo overlapping circles T (tanks) and B (borehole) inside U, n(U) = ${f.total}.\n${regionGuide(only)}\nAward scores for the labelled diagram and the four region counts.`),
          prompt: 'Represent the information on a Venn diagram.' },
        { body: task(only), prompt: 'Find the probability that a household chosen at random uses rain-water tanks only.' },
        { body: task(none), prompt: 'Find the probability that a household chosen at random uses neither the tanks nor the borehole.' },
        { body: open(`P(neither) = ${answerOf(none)} ≈ ${roundTo(p, 3)}; the condition is more than ${threshold}.\n${p > threshold ? `${roundTo(p, 3)} is more than ${threshold}, so ${chair.name} should ask for a second borehole.` : `${roundTo(p, 3)} is not more than ${threshold}, so the request is not needed on these figures.`}\nAward scores for the comparison and a decision that follows from it.`),
          prompt: `Advise ${chair.name} whether to ask the sub-county for a second borehole. Support your advice with calculations.` },
      ] };
  }, 'a water-source item');
}

/* ---------- LP-A: forming linear inequalities ---------- */

type Condition = (build: Build) => Pick<Inequality, 'kind' | 'a' | 'b' | 'c' | 'relation' | 'resource' | 'target'>;
interface LpFrame { items: readonly [string, string]; single: readonly [string, string]; setup: (p: Character, place: string) => string; conditions: readonly Condition[] }
const resource = (resource: Inequality['resource'], a: number, b: number, c: number, relation: Inequality['relation']) => ({ kind: 'resource' as const, a, b, c, relation, resource, target: 'x' as const });
const total = (c: number, relation: Inequality['relation']) => ({ kind: 'total' as const, a: 0, b: 0, c, relation, resource: 'shillings' as const, target: 'x' as const });
const single = (target: 'x' | 'y', c: number, relation: Inequality['relation']) => ({ kind: 'single' as const, a: 0, b: 0, c, relation, resource: 'shillings' as const, target });
const compare = (a: number, relation: Inequality['relation']) => ({ kind: 'compare' as const, a, b: 0, c: 0, relation, resource: 'shillings' as const, target: 'x' as const });
const LP_FRAMES: readonly LpFrame[] = [
  { items: ['chairs', 'tables'], single: ['chair', 'table'], setup: (p, place) => `${p.name}, a carpenter in ${place}, makes chairs and tables to sell.`,
    conditions: [(b) => resource('shillings', b.rng.pick([30, 35, 40, 45]) * 1000, b.rng.pick([80, 90, 100, 120]) * 1000, b.rng.int(10, 20) * 100_000, 'at-most'),
      (b) => total(b.rng.int(12, 30), 'at-most'), (b) => compare(b.rng.int(2, 4), 'at-least'), (b) => resource('hours', b.rng.int(2, 4), b.rng.int(6, 10), b.rng.int(10, 16) * 10, 'at-most')] },
  { items: ['shirts', 'dresses'], single: ['shirt', 'dress'], setup: (p, place) => `${p.name}, a tailor in ${place}, sews shirts and dresses for a school.`,
    conditions: [(b) => resource('metres', b.rng.int(1, 2), b.rng.int(3, 4), b.rng.int(6, 12) * 10, 'at-most'), (b) => resource('hours', b.rng.int(1, 3), b.rng.int(4, 6), b.rng.int(4, 9) * 10, 'at-most'),
      (b) => single('x', b.rng.int(5, 20), 'at-least'), (b) => total(b.rng.int(15, 40), 'more-than')] },
  { items: ['acres of maize', 'acres of beans'], single: ['acre of maize', 'acre of beans'], setup: (p, place) => `${p.name}, a farmer near ${place}, plans to plant maize and beans this season.`,
    conditions: [(b) => total(b.rng.int(8, 20), 'at-most'), (b) => resource('shillings', b.rng.int(25, 40) * 10_000, b.rng.int(15, 24) * 10_000, b.rng.int(20, 50) * 100_000, 'at-most'),
      (b) => single('y', b.rng.int(2, 5), 'at-least'), () => compare(1, 'more-than')] },
  { items: ['buses', 'minibuses'], single: ['bus', 'minibus'], setup: (p, place) => `A school in ${place} is planning a trip, and ${p.name}, the teacher in charge, will hire buses and minibuses.`,
    conditions: [(b) => resource('seats', 60, 14, b.rng.int(15, 40) * 10, 'at-least'), (b) => resource('shillings', b.rng.pick([800, 900, 1000]) * 1000, b.rng.pick([250, 300, 350]) * 1000, b.rng.int(30, 60) * 100_000, 'at-most'),
      (b) => total(b.rng.int(5, 10), 'at-most'), (b) => single('x', b.rng.int(1, 3), 'at-least')] },
  { items: ['batches of bread', 'batches of cakes'], single: ['batch of bread', 'batch of cakes'], setup: (p, place) => `${p.name} runs a bakery in ${place} and bakes bread and cakes in batches.`,
    conditions: [(b) => resource('kilograms', b.rng.int(8, 12), b.rng.int(4, 6), b.rng.int(10, 20) * 10, 'at-most'), (b) => resource('hours', 2, 1, b.rng.int(14, 24), 'at-most'),
      (b) => single('y', b.rng.int(3, 8), 'at-least'), () => compare(2, 'at-most')] },
  { items: ['bags of cement', 'bags of maize'], single: ['bag of cement', 'bag of maize'], setup: (p, place) => `${p.name} drives a lorry for a business in ${place}. On each trip the lorry carries bags of cement and bags of maize.`,
    conditions: [(b) => resource('kilograms', 50, 100, b.rng.pick([5000, 7000, 8000, 10_000]), 'at-most'), (b) => total(b.rng.int(10, 15) * 10, 'at-most'), (b) => single('y', b.rng.int(2, 5) * 10, 'at-least'), () => compare(1, 'more-than')] },
  { items: ['crates of soda', 'cartons of water'], single: ['crate of soda', 'carton of water'], setup: (p, place) => `${p.name} runs the canteen at a school in ${place} and buys crates of soda and cartons of water every week.`,
    conditions: [(b) => resource('shillings', b.rng.pick([18, 20, 22, 24]) * 1000, b.rng.pick([10, 12, 14]) * 1000, b.rng.int(30, 70) * 10_000, 'at-most'), (b) => total(b.rng.int(20, 40), 'at-most'),
      (b) => single('y', b.rng.int(5, 12), 'at-least'), () => compare(1, 'at-least')] },
];
const INEQUALITY_HINT = 'An inequality compares two amounts with a sign: ≤ means "at most" or "not more than", ≥ means "at least", < means "less than" and > means "more than". Write what x items and y items use or cost, add them, and choose the sign from the key words in the condition.';
const inequality = (frame: LpFrame, condition: ReturnType<Condition>): Inequality => ({ skill: 'lp-inequality', items: [frame.items[0], frame.items[1]], single: [frame.single[0], frame.single[1]], ...condition });
function inequalityGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'lp-story', LP_FRAMES);
  const conditions = build.level === 0 ? frame.conditions.filter((_, i) => i !== 2 || frame.conditions.length < 3) : frame.conditions;
  const value = checked(() => inequality(frame, build.rng.pick(conditions)(build)));
  return { body: task(value), story: `${frame.setup(build.cast.person(), build.cast.place())} ${INEQUALITY_HINT} ${lpConditionText(value)} Let x be the number of ${frame.items[0]} and y the number of ${frame.items[1]}. Write an inequality for this condition.` };
}
/** Whether a plan meets every condition, and the guide lines that show it. */
function planCheck(lines: readonly { text: string; ok: boolean }[]): { ok: boolean; guide: string } {
  return { ok: lines.every((line) => line.ok), guide: lines.map((line) => `${line.text} ${line.ok ? '✓' : '✗'}`).join('\n') };
}
function inequalityExtended(build: Build): ExtendedItem {
  const teacher = build.cast.person(); const place = build.cast.place();
  const frame = LP_FRAMES[3] as LpFrame;
  return retry(() => {
    const busCost = build.rng.pick([800, 900, 1000]) * 1000; const miniCost = build.rng.pick([250, 300, 350]) * 1000;
    const a0 = build.rng.int(2, 4); const b0 = build.rng.int(2, 6);
    const people = 60 * a0 + 14 * b0 - build.rng.int(5, 20); const budget = busCost * a0 + miniCost * b0 + build.rng.int(1, 3) * 50_000; const vehicles = a0 + b0 + build.rng.int(0, 2);
    const plan = build.rng.pick([[a0, b0], [a0 - 1, b0 + 1], [a0 + 1, b0], [a0, b0 + 2]] as const);
    const [x, y] = plan;
    const check = planCheck([
      { text: `Seats: 60 × ${x} + 14 × ${y} = ${60 * x + 14 * y}; needed at least ${people}.`, ok: 60 * x + 14 * y >= people },
      { text: `Cost: ${fmt(busCost)} × ${x} + ${fmt(miniCost)} × ${y} = ${fmt(busCost * x + miniCost * y)} shillings; at most ${fmt(budget)}.`, ok: busCost * x + miniCost * y <= budget },
      { text: `Vehicles: ${x} + ${y} = ${x + y}; at most ${vehicles}.`, ok: x + y <= vehicles },
    ]);
    const seats = inequality(frame, resource('seats', 60, 14, people, 'at-least'));
    const cost = inequality(frame, resource('shillings', busCost, miniCost, budget, 'at-most'));
    const count = inequality(frame, total(vehicles, 'at-most'));
    return { title: `Hiring transport for a school trip from ${place}`, facts: facts([people, 60, 14, busCost, miniCost, budget, vehicles]),
      situation: `A school in ${place} is planning a trip to a national park for ${people} senior four learners and teachers. ${teacher.name}, the teacher in charge, can hire buses and minibuses. Each bus has 60 seats and costs ${fmt(busCost)} shillings to hire for the day; each minibus has 14 seats and costs ${fmt(miniCost)} shillings. The school has at most ${fmt(budget)} shillings for transport, and its compound has parking space for at most ${vehicles} vehicles. Let x be the number of buses and y the number of minibuses. Everyone needs a seat, and ${teacher.name} must check the trip committee's plan before booking.`,
      parts: [
        { body: task(seats), prompt: 'Write down an inequality for the number of seats needed.' },
        { body: task(cost), prompt: 'Write down an inequality for the cost of hiring the vehicles.' },
        { body: task(count), prompt: 'Write down an inequality for the number of vehicles.' },
        { body: open(`${check.guide}\n${check.ok ? 'The plan meets every condition, so the committee can book it.' : 'The plan fails at least one condition (marked ✗), so the committee should change it.'}\nAward scores for testing the plan in each inequality and a decision that follows from the results.`),
          prompt: `The trip committee proposes to hire ${x} bus${x === 1 ? '' : 'es'} and ${y} minibus${y === 1 ? '' : 'es'}. Advise the committee whether this plan meets all the conditions. Support your advice with calculations.` },
      ] };
  }, 'a transport item');
}
function inequalityExtendedAlt(build: Build): ExtendedItem {
  const farmer = build.cast.person(); const place = build.cast.place();
  const frame = LP_FRAMES[2] as LpFrame;
  return retry(() => {
    const maizeCost = build.rng.int(25, 40) * 10_000; const beanCost = build.rng.int(15, 24) * 10_000;
    const x0 = build.rng.int(3, 8); const y0 = build.rng.int(3, 6);
    const land = x0 + y0 + build.rng.int(0, 3); const budget = maizeCost * x0 + beanCost * y0 + build.rng.int(1, 4) * 50_000; const beans = build.rng.int(2, y0);
    const [x, y] = build.rng.pick([[x0, y0], [x0 + 2, y0], [x0 + 1, beans - 1], [x0, y0 + 3]] as const);
    if (y < 0) return null;
    const check = planCheck([
      { text: `Land: ${x} + ${y} = ${x + y} acres; at most ${land}.`, ok: x + y <= land },
      { text: `Cost: ${fmt(maizeCost)} × ${x} + ${fmt(beanCost)} × ${y} = ${fmt(maizeCost * x + beanCost * y)} shillings; at most ${fmt(budget)}.`, ok: maizeCost * x + beanCost * y <= budget },
      { text: `Beans: ${y} acres; at least ${beans}.`, ok: y >= beans },
    ]);
    return { title: `Planning a season's crops near ${place}`, facts: facts([land, maizeCost, beanCost, budget, beans]),
      situation: `${farmer.name}, a farmer near ${place}, has at most ${land} acres of land for maize and beans this season. Seed, fertiliser and labour cost ${fmt(maizeCost)} shillings for each acre of maize and ${fmt(beanCost)} shillings for each acre of beans, and ${farmer.name} has at most ${fmt(budget)} shillings to spend. The family needs at least ${beans} acres of beans for food. Let x be the number of acres of maize and y the number of acres of beans. ${farmer.name} has a plan but does not know whether it meets every condition.`,
      parts: [
        { body: task(inequality(frame, total(land, 'at-most'))), prompt: 'Write down an inequality for the land available.' },
        { body: task(inequality(frame, resource('shillings', maizeCost, beanCost, budget, 'at-most'))), prompt: 'Write down an inequality for the money available.' },
        { body: task(inequality(frame, single('y', beans, 'at-least'))), prompt: 'Write down an inequality for the beans the family needs.' },
        { body: open(`${check.guide}\n${check.ok ? `The plan meets every condition, so ${farmer.name} can go ahead.` : `The plan fails at least one condition (marked ✗), so ${farmer.name} should change it.`}\nAward scores for testing the plan in each inequality and a decision that follows from the results.`),
          prompt: `${farmer.name} plans to plant ${x} acres of maize and ${y} acres of beans. Advise ${farmer.he === 'she' ? 'her' : 'him'} whether this plan meets all the conditions. Support your advice with calculations.` },
      ] };
  }, 'a crop-planning item');
}

/* ---------- LP-C: the optimum solution ---------- */

/** Two boundary lines through a whole-number corner, with the objective between their slopes, so that corner is the unique optimum. */
function optimumTask(build: Build, goal: Optimum['goal'], ask: Optimum['ask'], scale: number, ranges: { first: Range; second: Range; corner: Range; profit?: Range } = { first: [1, 6], second: [1, 6], corner: [2, 10] }): Optimum {
  // Goods are made in whole numbers, so prefer regions whose corners are all whole-number points:
  // then no profit is ever worked out for part of a chair. The working still handles a fractional corner.
  for (let attempt = 0; attempt < 400; attempt++) {
    const value = optimumCandidate(build, goal, ask, scale, ranges, true);
    if (value) return value;
  }
  return retry(() => optimumCandidate(build, goal, ask, scale, ranges, false), 'a linear programming task');
}
function optimumCandidate(build: Build, goal: Optimum['goal'], ask: Optimum['ask'], scale: number, ranges: { first: Range; second: Range; corner: Range; profit?: Range }, wholeCorners: boolean): Optimum | null {
  const x0 = between(build, ranges.corner); const y0 = between(build, ranges.corner);
  const a1 = between(build, ranges.first); const b1 = between(build, ranges.first); const a2 = between(build, ranges.second); const b2 = between(build, ranges.second);
  if (a1 * b2 <= a2 * b1) return null;
  const p = between(build, ranges.profit ?? [1, 9]); const q = between(build, ranges.profit ?? [1, 9]);
  if (!(a2 * q < p * b2 && p * b1 < a1 * q)) return null;
  const relation = goal === 'max' ? '<=' as const : '>=' as const;
  const value: Optimum = { skill: 'lp-optimum', constraints: [{ a: a1, b: b1, c: a1 * x0 + b1 * y0, relation }, { a: a2, b: b2, c: a2 * x0 + b2 * y0, relation }],
    p: p * scale, q: q * scale, goal, ask, money: scale > 1 };
  if (wholeCorners && !lpCorners(value).every((corner) => Number.isInteger(corner.x) && Number.isInteger(corner.y))) return null;
  const best = lpOptimum(value);
  return best && best.x === x0 && best.y === y0 ? value : null;
}
interface OptimumFrame { goal: Optimum['goal']; items: readonly [string, string]; setup: (p: Character, place: string) => string; quantity: string; scale: number }
const OPTIMUM_FRAMES: readonly OptimumFrame[] = [
  { goal: 'max', items: ['chairs', 'tables'], scale: 1000, quantity: 'profit', setup: (p, place) => `${p.name}, a carpenter in ${place}, makes x chairs and y tables each week.` },
  { goal: 'max', items: ['shirts', 'dresses'], scale: 1000, quantity: 'profit', setup: (p, place) => `${p.name}, a tailor in ${place}, sews x shirts and y dresses for a school order.` },
  { goal: 'max', items: ['acres of maize', 'acres of beans'], scale: 50_000, quantity: 'profit', setup: (p, place) => `${p.name}, a farmer near ${place}, plants x acres of maize and y acres of beans.` },
  { goal: 'max', items: ['batches of bread', 'batches of cakes'], scale: 5000, quantity: 'profit', setup: (p, place) => `${p.name} runs a bakery in ${place} and bakes x batches of bread and y batches of cakes a day.` },
  { goal: 'max', items: ['bars of soap', 'candles'], scale: 500, quantity: 'profit', setup: (p, place) => `A youth group in ${place}, led by ${p.name}, makes x bars of soap and y candles for sale each day.` },
  { goal: 'min', items: ['bags of Feed A', 'bags of Feed B'], scale: 10_000, quantity: 'cost', setup: (p, place) => `${p.name} keeps layers on a farm near ${place} and buys x bags of Feed A and y bags of Feed B each month.` },
  { goal: 'min', items: ['small lorries', 'big lorries'], scale: 50_000, quantity: 'cost', setup: (p, place) => `${p.name}, a produce trader in ${place}, hires x small lorries and y big lorries to carry the harvest to market.` },
];
const OPTIMUM_HINT = 'The conditions are the constraints, and the region that satisfies all of them is the feasible region. The quantity to make as large or as small as possible is the objective. Draw each boundary line, shade the side that is not wanted, and test the corner points of the feasible region.';
function optimumGuided(build: Build): GuidedItem {
  const frame = pickFrame(build, 'optimum-story', OPTIMUM_FRAMES);
  const ask = build.rng.chance(0.7) ? 'point' : 'value';
  const value = optimumTask(build, frame.goal, ask, frame.scale, { first: [1, 6], second: [1, 6], corner: ([[2, 6], [2, 9], [3, 12]] as const)[build.level] });
  const best = frame.goal === 'max' ? 'greatest' : 'least';
  const question = ask === 'point' ? `How many ${frame.items[0]} and ${frame.items[1]} give the ${best} ${frame.quantity}?` : `What is the ${best} ${frame.quantity}?`;
  return { body: task(value), story: `${frame.setup(build.cast.person(), build.cast.place())} The conditions are ${lpConstraintsText(value)}. The ${frame.quantity} is P = ${lpLinearText(value.p, value.q)} shillings. ${OPTIMUM_HINT} ${question}` };
}
function optimumExtended(build: Build): ExtendedItem {
  const tailor = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const value = optimumTask(build, 'max', 'point', 1000, { first: [1, 3], second: [1, 4], corner: build.level === 0 ? [3, 8] : [4, 12], profit: [3, 9] });
    const [cloth, time] = value.constraints as [Optimum['constraints'][number], Optimum['constraints'][number]];
    if (cloth.b <= cloth.a || time.b <= time.a || value.q <= value.p) return null;
    const best = lpOptimum(value); if (!best) return null;
    const onlyDresses = Math.min(Math.floor(cloth.c / cloth.b), Math.floor(time.c / time.b));
    const planProfit = onlyDresses * value.q;
    return { title: `Planning a tailor's week in ${place}`, facts: facts([cloth.a, cloth.b, cloth.c, time.a, time.b, time.c, value.p, value.q]),
      situation: `${tailor.name}, a tailor in ${place}, makes shirts and dresses. A shirt needs ${cloth.a} m of cloth and a dress needs ${cloth.b} m; ${tailor.name} has ${cloth.c} m of cloth this week. A shirt takes ${time.a} hour${time.a === 1 ? '' : 's'} to sew and a dress takes ${time.b} hours; there are ${time.c} working hours in the week. The profit is ${fmt(value.p)} shillings on a shirt and ${fmt(value.q)} shillings on a dress. Let x be the number of shirts and y the number of dresses. ${tailor.name} plans to make only dresses, because a dress earns more profit, but is not sure that this is the best plan.`,
      parts: [
        { body: open(`x ≥ 0, y ≥ 0, ${lpConstraintsText(value).split(', ').slice(2).join(', ')} (cloth and time), with x and y whole numbers.\nProfit P = ${lpLinearText(value.p, value.q)} shillings.\nAward scores for each correct inequality and the profit expression.`),
          prompt: 'Write down the inequalities that represent these conditions.' },
        { body: open(`Teacher-assessed drawing: automatic checks do not assess the graph.\nBoundary lines ${value.constraints.map(({ a, b, c }) => `${lpLinearText(a, b)} = ${c}`).join(' and ')}, drawn with a suitable uniform scale on both axes; the unwanted side of each line and of the axes shaded; the feasible region labelled R. Accept lines within half a small square.\nAward scores for the scale, each correct line and the correct region.`),
          prompt: 'On the same axes, draw the graphs of the inequalities and show the feasible region.' },
        { body: task(value), prompt: `Find the number of shirts and dresses ${tailor.name} should make to get the maximum profit.` },
        { body: open(`Only dresses: at most ${onlyDresses} dresses (limited by ${Math.floor(cloth.c / cloth.b) <= Math.floor(time.c / time.b) ? 'cloth' : 'time'}), profit = ${onlyDresses} × ${fmt(value.q)} = ${fmt(planProfit)} shillings.\nBest plan: ${best.x} shirts and ${best.y} dresses, profit = ${fmt(best.value)} shillings, which is ${fmt(best.value - planProfit)} shillings more.\n${tailor.name} should make ${best.x} shirts and ${best.y} dresses instead of only dresses.\nAward scores for both profits and advice that follows from comparing them.`),
          prompt: `Advise ${tailor.name} whether making only dresses is the best plan. Support your advice with calculations.` },
      ] };
  }, 'a tailor item');
}
function optimumExtendedAlt(build: Build): ExtendedItem {
  const farmer = build.cast.person(); const place = build.cast.place();
  return retry(() => {
    const value = optimumTask(build, 'min', 'point', 1000, { first: [2, 6], second: [1, 5], corner: [3, 9], profit: [40, 90] });
    const [protein, energy] = value.constraints as [Optimum['constraints'][number], Optimum['constraints'][number]];
    const best = lpOptimum(value); if (!best) return null;
    const budget = best.value + build.rng.pick([-1, 1]) * build.rng.int(2, 6) * 10_000;
    return { title: `Feeding layers near ${place}`, facts: facts([protein.a, protein.b, protein.c, energy.a, energy.b, energy.c, value.p, value.q, budget]),
      situation: `${farmer.name} keeps layers on a farm near ${place} and mixes two feeds for them. Each bag of Feed A gives ${protein.a} units of protein and ${energy.a} units of energy. Each bag of Feed B gives ${protein.b} units of protein and ${energy.b} units of energy. Each month the birds need at least ${protein.c} units of protein and at least ${energy.c} units of energy. A bag of Feed A costs ${fmt(value.p)} shillings and a bag of Feed B costs ${fmt(value.q)} shillings. Let x be the number of bags of Feed A and y the number of bags of Feed B. ${farmer.name} has ${fmt(budget)} shillings for feed this month and does not know whether it is enough.`,
      parts: [
        { body: open(`x ≥ 0, y ≥ 0, ${lpConstraintsText(value).split(', ').slice(2).join(', ')} (protein and energy), with x and y whole numbers.\nCost C = ${lpLinearText(value.p, value.q)} shillings.\nAward scores for each correct inequality and the cost expression.`),
          prompt: 'Write down the inequalities that represent these conditions.' },
        { body: open(`Teacher-assessed drawing: automatic checks do not assess the graph.\nBoundary lines ${value.constraints.map(({ a, b, c }) => `${lpLinearText(a, b)} = ${c}`).join(' and ')} with a uniform scale; the unwanted side (below each line, and outside the axes) shaded; the feasible region, which is open upwards, labelled R. Accept lines within half a small square.\nAward scores for the scale, each correct line and the correct region.`),
          prompt: 'On the same axes, draw the graphs of the inequalities and show the feasible region.' },
        { body: task(value), prompt: 'Find the number of bags of each feed that meets the birds’ needs at the least cost.' },
        { body: open(`Least cost: ${best.x} bags of Feed A and ${best.y} bags of Feed B, costing ${fmt(value.p)} × ${best.x} + ${fmt(value.q)} × ${best.y} = ${fmt(best.value)} shillings.\n${budget >= best.value ? `${fmt(budget)} shillings is enough, with ${fmt(budget - best.value)} shillings left.` : `${fmt(budget)} shillings is ${fmt(best.value - budget)} shillings short, even with the cheapest mix.`}\nAward scores for the least cost and a decision that follows from comparing it with the money available.`),
          prompt: `Advise ${farmer.name} whether ${fmt(budget)} shillings is enough to feed the birds this month. Support your advice with calculations.` },
      ] };
  }, 'a feed item');
}

/* ---------- builder ---------- */

const BUILDERS: Record<string, { guided(build: Build): GuidedItem; extended(build: Build): ExtendedItem; extendedAlt(build: Build): ExtendedItem }> = {
  'DATA3-D': { guided: frequencyGuided, extended: frequencyExtended, extendedAlt: frequencyExtendedAlt },
  'DATA3-E': { guided: measureGuided, extended: measureExtended, extendedAlt: measureExtendedAlt },
  'TRIG2-C': { guided: triangleGuided, extended: triangleExtended, extendedAlt: triangleExtendedAlt },
  'PROB-G': { guided: vennGuided, extended: vennExtended, extendedAlt: vennExtendedAlt },
  'LP-A': { guided: inequalityGuided, extended: inequalityExtended, extendedAlt: inequalityExtendedAlt },
  'LP-C': { guided: optimumGuided, extended: optimumExtended, extendedAlt: optimumExtendedAlt },
};
function builderFor(build: Build) {
  const builder = BUILDERS[outcome(build)];
  if (!builder) throw new Error(`No builder for ${build.objectiveId}.`);
  return builder;
}
export const s3cDataBuilder: TopicBuilder = {
  guided: (build) => builderFor(build).guided(build),
  extended: (build) => builderFor(build).extended(build),
  extendedAlt: (build) => builderFor(build).extendedAlt(build),
  shortPrompt: groupedShortPrompt,
};

/* ---------- notes ---------- */

/** Steps and common mistakes for each outcome, keyed by outcome code such as 'DATA3-D'. */
export const s3cDataNotes: Record<string, SkillNote> = {
  'DATA3-D': {
    steps: ['Find the smallest and largest values, and write the class intervals in order (for example 10–19, 20–29, …).', 'Go through the data once, making a tally mark in the class of each value.', 'Count the tallies in each class to get its frequency.', 'Check that the frequencies add up to the number of values, then use the table to answer the question.'],
    mistakes: ['Putting a value such as 20 in the class 10–19: check the class limits.', 'Missing or counting a value twice: tick each value as you tally it.', 'Leaving gaps between the bars of a histogram: the bars stand on the class boundaries and touch.'],
  },
  'DATA3-E': {
    steps: ['Write the mid-point x of each class and multiply by its frequency f to get fx.', 'Mean = Σfx ÷ Σf.', 'For the median, add a cumulative frequency column and find the class that holds position n ÷ 2.', 'Use L + ((position − F) ÷ f) × c, with the lower class boundary L, then round as asked.'],
    mistakes: ['Dividing by the number of classes instead of the total frequency.', 'Using the class limit (20) instead of the class boundary (19.5) as L.', 'Calling the modal class "the mode": the mode is a single value estimated inside the modal class.'],
  },
  'TRIG2-C': {
    steps: ['Sketch the triangle and label the sides opposite each angle with the same letter (a opposite A).', 'Two sides and the included angle, or three sides: use the cosine rule.', 'Two angles and a side, or two sides and an angle opposite one of them: use the sine rule.', 'Substitute, work out carefully with four-figure tables or a calculator, and give the answer with its unit, correct to 1 decimal place.'],
    mistakes: ['Pairing a side with an angle that is not opposite it.', 'Forgetting to take the square root at the end of the cosine rule.', 'Subtracting 2bc before multiplying by cos A: work out 2bc cos A first.'],
  },
  'PROB-G': {
    steps: ['Draw a rectangle for everyone surveyed and one circle for each set.', 'Fill in the centre first (both, or all three), then the regions for two sets only, then each set only.', 'Find the number outside the circles from the total; check that all the regions add up to the total.', 'Probability = the number in the event ÷ the total number surveyed; simplify the fraction.'],
    mistakes: ['Writing n(A) in the "A only" region without subtracting the overlap.', 'Dividing by the number in one set instead of the total surveyed.'],
  },
  'LP-A': {
    steps: ['Choose letters: x for one item and y for the other.', 'Write what x items and y items use or cost, and add them.', 'Choose the sign from the key words: at most ≤, at least ≥, less than <, more than >.', 'Simplify by dividing every term by a common factor.'],
    mistakes: ['Reversing the sign: "at least 200" means ≥ 200, not ≤ 200.', 'Mixing units, such as thousands of shillings on one side and shillings on the other.', 'Forgetting x ≥ 0 and y ≥ 0, because the numbers of items cannot be negative.'],
  },
  'LP-C': {
    steps: ['Draw each boundary line by finding where it cuts the axes.', 'Shade the side of each line that is not wanted; the clear region is the feasible region.', 'Find the corner points of the feasible region and work out the objective (profit or cost) at each.', 'Choose the greatest (or least) value, check that x and y are whole numbers, and answer in words.'],
    mistakes: ['Shading the wanted region instead of the unwanted one, as the method in these lessons does.', 'Giving a corner with fractions of an item: test the nearest whole-number points inside the region.'],
  },
};

const SYLLABUS = (label: string) => `NCDC Mathematics syllabus (2019), ${label}, suggested learning activities`;
/** Topic explanations in the textbook-specification order (see topic-notes.ts). */
export const s3cDataTopicNotes: Record<'statistics' | 'trigonometry-2' | 'linear-programming', TopicNote> = {
  statistics: {
    keyWords: [
      { term: 'Class interval', meaning: 'A group of values in a table, such as 20–29. Its smallest and largest values are the class limits.' },
      { term: 'Frequency', meaning: 'How many values fall in a class.' },
      { term: 'Mid-point', meaning: 'The value half-way between the class limits, such as 24.5 for 20–29. It stands for every value in the class.' },
      { term: 'Class boundary', meaning: 'The value half-way between two classes, such as 19.5 between 10–19 and 20–29.' },
      { term: 'Cumulative frequency', meaning: 'A running total of the frequencies, used to find the median and the quartiles.' },
      { term: 'Modal class', meaning: 'The class with the highest frequency.' },
      { term: 'Interquartile range', meaning: 'Upper quartile minus lower quartile: the spread of the middle half of the values.' },
    ],
    startingPoint: 'In Senior 1 you made tally charts and bar charts for a few values. When there are many values, such as the masses of 40 goats at a market, a list is hard to read. Grouping the values into classes, such as 15–19 kg and 20–24 kg, gives a short table that shows the pattern. From that table we can estimate the mean, the median, the mode and the spread.',
    summary: [
      'Group the values in equal class intervals, tally them and check that the frequencies add up to the total.',
      'Estimated mean = Σfx ÷ Σf, using the class mid-points.',
      'Median ≈ L + ((n ÷ 2 − F) ÷ f) × c, from the cumulative frequency.',
      'Mode ≈ L + (d₁ ÷ (d₁ + d₂)) × c, inside the modal class.',
      'Interquartile range = Q₃ − Q₁; a histogram shows the table with touching bars on the class boundaries.',
    ],
    teacher: { opening: 'Let learners measure something real, such as the time each one takes to walk to school, and agree on class intervals before grouping the class results in a frequency table.', source: SYLLABUS('Senior 3 Topic 1 (Data collection/display)') },
  },
  'trigonometry-2': {
    keyWords: [
      { term: 'Sine rule', meaning: 'a ÷ sin A = b ÷ sin B = c ÷ sin C, where each side is opposite the angle with the same letter.' },
      { term: 'Cosine rule', meaning: 'a² = b² + c² − 2bc cos A, or cos A = (b² + c² − a²) ÷ 2bc.' },
      { term: 'Included angle', meaning: 'The angle between two given sides, where they meet.' },
      { term: 'Opposite side', meaning: 'The side that does not touch a given angle.' },
      { term: 'Obtuse angle', meaning: 'An angle between 90° and 180°; its cosine is negative.' },
    ],
    startingPoint: 'In Trigonometry 1 you used sine, cosine and tangent in right-angled triangles. Many real triangles have no right angle: the tips of a clock’s hands, two boats leaving one landing site, or a triangular plot of land. The sine rule and the cosine rule find unknown sides and angles in any triangle.',
    summary: [
      'Two sides and the included angle, or three sides: use the cosine rule.',
      'Two angles and one side, or two sides and an angle opposite one of them: use the sine rule.',
      'The angles of a triangle add up to 180°.',
      'Give lengths with units and angles in degrees, correct to 1 decimal place unless told otherwise.',
    ],
    teacher: { opening: 'Peg out a large triangle on the school compound, measure two sides and the angle between them, and let learners predict the third side with the cosine rule before measuring it.', source: SYLLABUS('Senior 3 Topic 2 (Trigonometry 2)') },
  },
  'linear-programming': {
    keyWords: [
      { term: 'Constraint', meaning: 'A condition written as an inequality, such as 2x + 3y ≤ 60.' },
      { term: 'Feasible region', meaning: 'The part of the graph that satisfies every constraint; it is left unshaded.' },
      { term: 'Objective', meaning: 'The quantity to make as large as possible (profit) or as small as possible (cost).' },
      { term: 'Optimum solution', meaning: 'The values of x and y in the feasible region that give the best value of the objective.' },
      { term: 'Corner point', meaning: 'A point where two boundary lines of the feasible region meet.' },
    ],
    startingPoint: 'In Senior 2 you solved inequalities and shaded regions on a graph. Businesses face limits every day: a tailor has only so much cloth and time, and a farmer has only so much land and money. Linear programming writes these limits as inequalities, shows them on a graph and finds the best choice inside them.',
    summary: [
      'Let x and y stand for the numbers of the two items, with x ≥ 0 and y ≥ 0.',
      'Write each condition as an inequality, using the key words for the sign.',
      'Draw the boundary lines and shade the unwanted side of each; the clear part is the feasible region.',
      'The optimum is at a corner of the feasible region: test each corner, using whole numbers when the items must be whole.',
    ],
    teacher: { opening: 'Give groups a small business problem with two limits (for example cloth and time for a tailor) and let them list possible combinations in a table before they draw the graph.', source: SYLLABUS('Senior 4 Topic 1 (Linear programming)') },
  },
};

/** Explanations for the shared learning guide, one per skill. */
export const S3C_EXPLANATIONS: Record<S3CTask['skill'], string> = {
  'grouped-frequency': 'When there are many values, group them in equal class intervals such as 10–19, 20–29 and 30–39. Make a tally mark for each value in its class; the number of tallies is the frequency. The frequencies must add up to the number of values. The class with the highest frequency is the modal class.',
  'grouped-measure': 'Grouped data hide the exact values, so measures are estimates. The mean uses the mid-point of each class: mean = Σfx ÷ Σf. The median and the quartiles come from the cumulative frequency and the class boundaries. The interquartile range, upper quartile minus lower quartile, measures how spread out the middle half of the data is.',
  'triangle-rule': 'In any triangle, name each side with the small letter of the angle opposite it. The cosine rule, a² = b² + c² − 2bc cos A, finds a side from two sides and the angle between them, or an angle from three sides. The sine rule, a ÷ sin A = b ÷ sin B, finds a side or an angle when a side and its opposite angle are known.',
  'venn-probability': 'A Venn diagram puts each set in a circle inside a rectangle for everyone surveyed. Fill in the overlap first, then the "only" regions, then the region outside every circle. Check that all the regions add up to the total. The probability of an event is the number in its regions divided by the total.',
  'lp-inequality': 'An inequality shows a limit. "At most" or "not more than" gives ≤; "at least" gives ≥; "less than" gives <; "more than" gives >. Let x and y stand for the numbers of the two items, write what they use or cost, and choose the sign from the key words.',
  'lp-optimum': 'The constraints mark out a feasible region on a graph. The objective, such as profit, is greatest or least at a corner of that region. Work out the objective at each corner and choose the best. When the items must be whole numbers, the answer must be a whole-number point inside the region.',
};

/* ---------- Situations of Integration ---------- */

const COMMON = {
  interpretation: ['Identifies what the task asks for and who the work is for.', 'Picks out the correct facts from the scenario.'],
  coherence: ['Steps follow a logical order with clear working.', 'Gives a complete answer with a conclusion or advice.'],
  excellence: ['Work is neat and organised, with units, labels and a clear final answer.'],
};
const indicators = (resources: string[]): IntegrationItem['indicators'] => ({ interpretation: COMMON.interpretation, resources, coherence: COMMON.coherence, excellence: COMMON.excellence });

/** Situations of Integration for the new topics (see s2-integration.ts for the shape). */
export const s3cDataIntegration: Record<'statistics' | 'trigonometry-2' | 'linear-programming', (build: Build) => IntegrationItem> = {
  statistics: (build) => retry(() => {
    const place = build.cast.place(); const secretary = build.cast.person();
    const households = 30; const frequencies = humpFrequencies(build, 5, households);
    const raw = rawValues(build, 20, 10, frequencies);
    const mean: GroupedMeasure = { skill: 'grouped-measure', start: 20, width: 10, frequencies, ask: 'mean', unit: 'litres' };
    const estimate = Number(answerOf(mean)); const weekly = Math.round(estimate * households * 7);
    const tank = Math.round((weekly + build.rng.pick([-1, 1]) * build.rng.int(15, 30) * 100) / 500) * 500;
    if (Math.abs(tank - weekly) < 1000) return null;
    return { title: `Planning a water tank in ${place}`,
      scenario: `The water committee of a village near ${place} plans to share one water tank among ${households} households. A water truck will fill the tank once a week. ${secretary.name}, the committee secretary, recorded how many litres each household used in one day, and the committee must decide whether the tank they have been offered is big enough. Litres used by each household in one day: ${raw.join(', ')}. The tank offered holds ${fmt(tank)} litres.`,
      support: 'Use the class mid-points to estimate the mean.',
      resources: 'Knowledge of grouped frequency tables, class mid-points and the estimated mean.',
      task: `Organise the data in a frequency table with classes 20–29, 30–39, …. Estimate the mean amount of water a household uses in a day. Estimate the water the ${households} households need in a week, and advise the committee whether the tank is big enough.`,
      guide: `Frequencies: ${groupedClasses(20, 10, frequencies).map((c) => `${groupedClassLabel(c.low, c.high)}: ${c.f}`).join('; ')}.\nEstimated mean ≈ ${dp1(estimate)} litres per household per day.\nWeekly need ≈ ${dp1(estimate)} × ${households} × 7 ≈ ${fmt(weekly)} litres.\n${tank >= weekly ? `The ${fmt(tank)}-litre tank is big enough, with about ${fmt(tank - weekly)} litres to spare.` : `The ${fmt(tank)}-litre tank is about ${fmt(weekly - tank)} litres too small; the committee needs a bigger tank or two fillings a week.`}`,
      indicators: indicators(['Builds a correct grouped frequency table.', 'Estimates the mean with mid-points and scales it to a week for all households.']) };
  }, 'a water-tank situation'),
  'trigonometry-2': (build) => retry(() => {
    const place = build.cast.place(); const officer = build.cast.person();
    const a = build.rng.int(12, 30) * 10; const b = build.rng.int(12, 30) * 10; const angle = build.rng.int(40, 130);
    if (angle === 90 || a === b) return null;
    const side = tri('cosine-side', ['S', 'A', 'B'], [0, b, a], [angle, 0, 0], 0, 'm');
    const ab = carried(side); const price = build.rng.pick([6000, 7500, 8000]);
    const cost = Math.round(ab) * price; const budget = Math.round((cost + build.rng.pick([-1, 1]) * build.rng.int(4, 12) * 50_000) / 50_000) * 50_000;
    if (Math.abs(budget - cost) < 100_000) return null;
    const longer = b > a ? 'B' : 'A';
    return { title: `Joining two water pipes near ${place}`,
      scenario: `A spring S near ${place} supplies water to a primary school A and a health centre B through two straight pipes. ${officer.name}, the parish water officer, wants to join the school and the health centre with a third straight pipe, so that each can still get water when one pipe breaks. The parish has set aside money for the work. Pipe SA is ${a} m long and pipe SB is ${b} m long. The angle between the two pipes at the spring is ${angle}°. New pipe costs ${fmt(price)} shillings per metre, including fitting. The parish has ${fmt(budget)} shillings.`,
      support: 'Sketch the triangle and mark the two known sides and the angle between them.',
      resources: 'Knowledge of the sine rule, the cosine rule and multiplication of money.',
      task: `Sketch the triangle SAB. Find the length of the new pipe AB and the size of angle SAB. Work out the cost of the new pipe and advise ${officer.name} whether the money is enough.`,
      guide: `AB² = ${a}² + ${b}² − 2 × ${a} × ${b} × cos ${angle}°, so AB ≈ ${dp1(ab)} m.\nAngle SAB ≈ ${answerOf(tri('cosine-angle', ['S', 'A', 'B'], [ab, b, a], [0, 0, 0], 1, 'm'))}° (cosine rule, or the sine rule${longer === 'A' ? ' with care, as the angle may be obtuse' : ''}).\nCost ≈ ${Math.round(ab)} × ${fmt(price)} = ${fmt(cost)} shillings.\n${budget >= cost ? `${fmt(budget)} shillings is enough.` : `${fmt(budget)} shillings is not enough; about ${fmt(cost - budget)} shillings more is needed.`}`,
      indicators: indicators(['Uses the cosine rule for the new pipe and a sine or cosine rule for the angle.', 'Converts the length into a cost and compares it with the money available.']) };
  }, 'a pipe situation'),
  'linear-programming': (build) => {
    const units = (count: number) => `${count} ${count === 1 ? 'unit' : 'units'}`;
    const place = build.cast.place(); const leader = build.cast.person();
    const value = optimumTask(build, 'max', 'point', 500, { first: [1, 4], second: [1, 4], corner: [10, 30], profit: [2, 9] });
    const best = lpOptimum(value) ?? { x: 0, y: 0, value: 0 };
    const [money, hours] = value.constraints as [Optimum['constraints'][number], Optimum['constraints'][number]];
    return { title: `A youth group business in ${place}`,
      scenario: `A youth group in ${place}, led by ${leader.name}, makes bars of soap and candles to sell at the weekly market. The group wants to know how many of each to make each week so that it earns the most profit. Materials: a bar of soap uses ${units(money.a)} of materials and a candle uses ${units(money.b)}; the group can afford ${money.c} units a week. Time: a bar of soap takes ${units(hours.a)} of time and a candle takes ${units(hours.b)}; the members can give ${hours.c} units a week. Profit: ${fmt(value.p)} shillings on a bar of soap and ${fmt(value.q)} shillings on a candle.`,
      support: 'Let x stand for the number of bars of soap and y for the number of candles.',
      resources: 'Knowledge of forming inequalities, drawing their graphs and finding the optimum point.',
      task: `Write the conditions as inequalities, draw their graphs and show the feasible region. Find how many bars of soap and candles the group should make each week, and the profit they would earn. Advise ${leader.name}.`,
      guide: `Let x be bars of soap and y candles: x ≥ 0, y ≥ 0, ${lpConstraintsText(value).split(', ').slice(2).join(', ')}.\nProfit P = ${lpLinearText(value.p, value.q)} shillings.\nThe best corner is (${best.x}, ${best.y}): ${best.x} bars of soap and ${best.y} candles give the greatest profit, ${fmt(best.value)} shillings a week.\nAccept another method only if it tests the corners with correct profits and chooses the greatest.`,
      indicators: indicators(['Forms correct inequalities and draws the feasible region.', 'Tests the corner points and chooses the combination with the greatest profit.']) };
  },
};

/** The Venn-diagram outcome gets its own scenario rather than the dice stall of its topic. */
export const s3cOutcomeIntegration: Record<string, (build: Build) => IntegrationItem> = {
  'PROB-G': (build) => retry(() => {
    const place = build.cast.place(); const chair = build.cast.person();
    const projects: Survey = { labels: ['the school farm', 'the library', 'the school bus'], people: ['parents', 'parent'], verb: ['support', 'supports'], category: 'projects', pick: '', story: () => '' };
    const regions = vennRegions(build, 3).map((value) => value * 2);
    const two = venn(projects, 3, regions, 'centre', 'at-least-two');
    try { answerOf(two); } catch { return null; }
    const f = vennFacts(two); const p = probabilityOf(two); const threshold = build.rng.pick([0.3, 0.35, 0.4]);
    if (Math.abs(p - threshold) < 0.05) return null;
    return { title: `Parents’ support for school projects in ${place}`,
      scenario: `The parents’ association of a secondary school in ${place} asked parents which of three projects they would support: the school farm, the library and the school bus. ${chair.name}, the chairperson, wants to hold one joint fundraising day for two or more projects, but only if enough parents support more than one project. ${surveyText(two, f)} The association will hold a joint fundraising day if the probability that a parent chosen at random supports at least two projects is more than ${threshold}.`,
      support: 'Start the Venn diagram from the centre region.',
      resources: 'Knowledge of three-set Venn diagrams, forming an equation for the centre region and probability.',
      task: `Represent the information on a Venn diagram and find the number of parents who support all three projects. Find the probability that a parent chosen at random supports at least two projects, and advise ${chair.name} whether to hold the joint fundraising day.`,
      guide: `With x in all three: ${f.sets.join(' + ')} − ${f.pairs.map((pair) => pair.count).join(' − ')} + x + ${f.outside} = ${f.total}, so x = ${f.centre}.\n${regionGuide(two)}\nP(at least two) = ${answerOf(two)} ≈ ${roundTo(p, 3)}.\n${p > threshold ? `This is more than ${threshold}, so the joint fundraising day should go ahead.` : `This is not more than ${threshold}, so separate fundraising is better.`}`,
      indicators: indicators(['Draws a correct three-set Venn diagram and solves for the centre region.', 'Calculates the probability and compares it with the condition.']) };
  }, 'a projects situation'),
};
