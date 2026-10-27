import { placeValueSteps, readBaseNumber, writeBaseNumber, type NumberBaseQuestion } from '@somapath/shared';
import { capitalise, type Character } from '../characters.ts';
import { pickFrame } from '../frames.ts';
import type { Build, ExtendedItem, GuidedItem, QuestionBody, TopicBuilder } from '../types.ts';

type BaseKind = NumberBaseQuestion['kind'];
const based = (digits: string, base: number) => `${digits} (base ${base})`;
const BASE_WORDS: Record<number, string> = { 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine' };

function pickBase(build: Build): number {
  return build.rng.pick(build.level === 0 ? [5, 5, 2] : build.level === 1 ? [5, 8, 2, 4] : [3, 6, 7, 8, 9]);
}
/** Keeps every numeral within five digits, leaving room for answers in the six-digit limit. */
function pickValue(build: Build, base: number): number {
  if (base === 2) return build.rng.int(9, 31);
  const value = build.level === 0 ? build.rng.int(12, 60) : build.level === 1 ? build.rng.int(40, 300) : build.rng.int(150, 1500);
  return Math.min(value, base ** 5 - base * base - 1);
}
/** A round limit clearly above or below `value` (by a tenth of it, and at least 2), so a decision never rests on rounding. */
function clearTarget(value: number, above: boolean, step = 1): number {
  const gap = Math.max(2, Math.ceil(Math.abs(value) / 10));
  const below = Math.floor((value - gap) / step) * step;
  return above || below < Math.max(step, 2) ? Math.ceil((value + gap) / step) * step : below;
}
/** One sentence that explains the base the first time a story uses it. */
function baseMeaning(base: number): string {
  return `In base ${base}, a new group is made each time the count reaches ${base}.`;
}
/** A numeral of at least three digits, with the places (1 and up) that hold a non-zero digit. */
function placeValueNumber(build: Build, base: number): { value: number; digits: string; positions: number[] } {
  for (let attempt = 0; attempt < 40; attempt++) {
    const value = pickValue(build, base);
    const digits = writeBaseNumber(value, base);
    const positions = Array.from({ length: digits.length - 1 }, (_, index) => index + 1).filter((position) => digits.at(-position - 1) !== '0');
    if (digits.length >= 3 && positions.length >= 2) return { value, digits, positions };
  }
  const value = base * base + base + 1;
  return { value, digits: writeBaseNumber(value, base), positions: [1, 2] };
}
/** "the digit 3", or "the digit 1 in place 2" when that digit appears more than once. */
function digitName(digits: string, position: number): string {
  const digit = digits.at(-position - 1) ?? '';
  return digits.split(digit).length === 2 ? `the digit ${digit}` : `the digit ${digit} in place ${position} (counting the last digit as place 0)`;
}

function conversionBody(base: number, value: number, toTen: boolean): QuestionBody {
  return { kind: 'base-conversion', digits: writeBaseNumber(value, toTen ? base : 10), fromBase: toTen ? base : 10, toBase: toTen ? 10 : base };
}
function arithmeticBody(build: Build, base: number, operation: Extract<NumberBaseQuestion, { kind: 'base-arithmetic' }>['operation']): QuestionBody {
  const small = build.rng.int(2, Math.max(2, Math.min(base - 1, 4 + build.level)));
  const value = pickValue(build, base);
  const [left, right] = operation === 'addition' ? [value, build.rng.int(base + 1, base * base + 1)]
    : operation === 'subtraction' ? [value + base * 2, build.rng.int(base + 1, value)]
      : operation === 'multiplication' ? [build.rng.int(base + 1, Math.max(base + 2, Math.floor(value / 2))), small]
        : [small * build.rng.int(base + 1, base * base), small];
  return { kind: 'base-arithmetic', base, operation, left: writeBaseNumber(left, base), right: writeBaseNumber(right, base) };
}
function abacusBody(build: Build, base: number): QuestionBody {
  const rods = build.level === 0 ? 3 : 4;
  return { kind: 'base-abacus', base, columns: Array.from({ length: rods }, (_, index) => build.rng.int(index === 0 ? 1 : 0, base - 1)) };
}

/** Ten record books. `things` names what is counted and `short` is the counting word on its own. */
const RECORDS: readonly { intro: (p: Character, place: string) => string; things: string; short: string }[] = [
  { intro: (p, place) => `${p.name} keeps the egg record for a farmers' group in ${place}.`, things: 'trays of eggs', short: 'trays' },
  { intro: (p, place) => `${p.name} is the store keeper at a coffee cooperative in ${place}.`, things: 'bags of coffee', short: 'bags' },
  { intro: (p, place) => `${p.name} looks after the library at a secondary school in ${place}.`, things: 'books', short: 'books' },
  { intro: (p, place) => `${p.name} records the milk brought to a dairy cooperative in ${place}.`, things: 'cans of milk', short: 'cans' },
  { intro: (p, place) => `${p.name} counts the seedlings at a tree nursery near ${place}.`, things: 'seedlings', short: 'seedlings' },
  { intro: (p, place) => `${p.name} records the catch at a fish landing site near ${place}.`, things: 'fish', short: 'fish' },
  { intro: (p, place) => `${p.name} makes bricks near ${place} and keeps a record of each firing.`, things: 'bricks', short: 'bricks' },
  { intro: (p, place) => `${p.name} keeps the record for a poultry farm in ${place}.`, things: 'chickens', short: 'chickens' },
  { intro: (p, place) => `${p.name} manages the school kitchen store in ${place}.`, things: 'bags of maize flour', short: 'bags' },
  { intro: (p, place) => `${p.name} counts the harvest gifts brought to a church in ${place}.`, things: 'baskets of fruit', short: 'baskets' },
];
/** Ten people who use an abacus. */
const ABACUS_USERS: readonly ((p: Character, place: string) => string)[] = [
  (p, place) => `${p.name} is a mathematics teacher at a secondary school in ${place}. ${capitalise(p.he)} uses an abacus to show learners how numbers are built.`,
  (p, place) => `${p.name} leads the mathematics club at a school in ${place}. The club records its quiz scores on an abacus.`,
  (p, place) => `${p.name} runs a shop in ${place} and teaches a young relative to count stock with an abacus.`,
  (p, place) => `${p.name} is a learner in ${place} who makes an abacus from sticks and bottle tops for a class project.`,
  (p, place) => `${p.name} trains new cashiers at a supermarket in ${place}, starting with an abacus.`,
  (p, place) => `${p.name} counts the goats on a farm near ${place} and records the number on an abacus.`,
  (p, place) => `${p.name} shows a nursery class in ${place} how a counting frame works.`,
  (p, place) => `${p.name} keeps the attendance at a youth meeting in ${place} on an abacus.`,
  (p, place) => `${p.name} is preparing a display for a school open day in ${place} and sets up an abacus.`,
  (p, place) => `${p.name} records the number of boats at a landing site near ${place} on an abacus.`,
];
/** Ten trading settings for calculations in a base. */
const TRADES: readonly { intro: (p: Character, place: string) => string; things: string; holder: string; share: string }[] = [
  { intro: (p, place) => `${p.name} sells tomatoes at a market in ${place}.`, things: 'tomatoes', holder: 'crate', share: 'baskets' },
  { intro: (p, place) => `${p.name} sells mangoes at a roadside stall near ${place}.`, things: 'mangoes', holder: 'sack', share: 'buckets' },
  { intro: (p, place) => `${p.name} keeps chickens on a farm near ${place} and sells the eggs.`, things: 'eggs', holder: 'tray', share: 'boxes' },
  { intro: (p, place) => `${p.name} runs the bookshop at a school in ${place}.`, things: 'exercise books', holder: 'carton', share: 'classes' },
  { intro: (p, place) => `${p.name} makes bricks near ${place}.`, things: 'bricks', holder: 'stack', share: 'wheelbarrows' },
  { intro: (p, place) => `${p.name} supplies drinking water to shops in ${place}.`, things: 'bottles of water', holder: 'crate', share: 'shops' },
  { intro: (p, place) => `${p.name} sells oranges at a taxi park in ${place}.`, things: 'oranges', holder: 'bag', share: 'trays' },
  { intro: (p, place) => `${p.name} sells pencils in a stationery shop in ${place}.`, things: 'pencils', holder: 'packet', share: 'tins' },
  { intro: (p, place) => `${p.name} raises tree seedlings at a nursery near ${place}.`, things: 'seedlings', holder: 'tray', share: 'plots' },
  { intro: (p, place) => `${p.name} sells bananas at a market in ${place}.`, things: 'bananas', holder: 'bunch', share: 'stalls' },
];

function guided(build: Build, index: number): GuidedItem {
  const kind = build.definition.kind as BaseKind;
  const person = build.cast.person(); const place = build.cast.place();
  const he = capitalise(person.he);
  const base = pickBase(build);
  switch (kind) {
    case 'base-conversion': {
      const value = pickValue(build, base);
      const record = pickFrame(build, 'base-record', RECORDS);
      const intro = record.intro(person, place);
      if (build.level === 2 && index % 3 === 2) {
        // Ugandan papers also convert between two bases that are not ten, such as base two to base six.
        const target = build.rng.pick([3, 4, 6, 7, 8, 9].filter((candidate) => candidate !== base));
        const digits = writeBaseNumber(value, base);
        return { body: { kind: 'base-conversion', digits, fromBase: base, toBase: target },
          story: `${intro} For a mathematics club project, the old record book uses base ${base} and the new one uses base ${target}. One page shows ${based(digits, base)} ${record.things}. Write the same number in base ${target} for the new book.` };
      }
      const toTen = index % 2 === 0;
      const body = conversionBody(base, value, toTen);
      return { body, story: toTen
        ? `${intro} For a mathematics club project, the record is written in base ${base}. ${baseMeaning(base)} The record shows ${based(writeBaseNumber(value, base), base)} ${record.things}. ${he} needs the same number in base ten for a report. How many ${record.short} is that in base ten?`
        : `${intro} ${he} counts ${value} ${record.things}. This count is in base ten. For a mathematics club project, ${person.he} must record it in base ${base}. ${baseMeaning(base)} Write the number of ${record.short} in base ${base}. The number stays the same; only the way of writing it changes.` };
    }
    case 'base-place-value': {
      const { digits, positions } = placeValueNumber(build, base);
      const position = build.rng.pick(positions);
      const record = pickFrame(build, 'base-record', RECORDS);
      return { body: { kind: 'base-place-value', base, digits, position }, story: `${record.intro(person, place)} For a class project, ${person.he} writes the counts in base ${base}. ${baseMeaning(base)} One count of ${record.things} is ${based(digits, base)}. Each digit tells how many groups of one size there are. How many ${record.short} does ${digitName(digits, position)} stand for? Give the answer in base ten.` };
    }
    case 'base-abacus': {
      const body = abacusBody(build, base);
      return { body, story: `${pickFrame(build, 'abacus', ABACUS_USERS)(person, place)} An abacus is a frame with rods and beads used for counting. Each rod stands for one place value. This abacus is set for base ${base}, so a rod can hold at most ${base - 1} ${base === 2 ? 'bead' : 'beads'}. What number does the abacus below show in base ${base}?` };
    }
    case 'base-arithmetic': {
      const operation = (['addition', 'subtraction', 'multiplication', 'division'] as const)[index % 4] ?? 'addition';
      const body = arithmeticBody(build, base, operation);
      if (body.kind !== 'base-arithmetic') throw new Error('Unexpected base question.');
      const left = based(body.left, base); const right = based(body.right, base);
      const trade = pickFrame(build, 'base-trade', TRADES);
      const { things } = trade;
      const stories = {
        addition: `On Monday ${person.he} had ${left} ${things}. On Tuesday ${person.he} got ${right} more. How many ${things} did ${person.he} have on the two days?`,
        subtraction: `${he} had ${left} ${things} in the morning. ${he} sold ${right} during the day. How many ${things} were left in the evening?`,
        multiplication: `Each ${trade.holder} holds ${left} ${things}. ${he} has ${right} full ${trade.holder}s. How many ${things} are there altogether?`,
        division: `${he} has ${left} ${things}. ${he} shares them equally among ${right} ${trade.share}. How many ${things} go to each?`,
      };
      return { body, story: `${trade.intro(person, place)} For a mathematics club project, every count in this story is written in base ${base}. ${stories[operation]} Give your answer in base ${base}.` };
    }
  }
}

function extended(build: Build): ExtendedItem {
  const kind = build.definition.kind as BaseKind;
  const person = build.cast.person(); const place = build.cast.place();
  const base = pickBase(build);
  const word = BASE_WORDS[base] ?? String(base);
  switch (kind) {
    case 'base-abacus': {
      const first = abacusBody(build, base); let second = abacusBody(build, base);
      for (let attempt = 0; attempt < 10 && JSON.stringify(second) === JSON.stringify(first); attempt++) second = abacusBody(build, base);
      const value = (body: QuestionBody) => body.kind === 'base-abacus' ? readBaseNumber(body.columns.join(''), base) ?? 0 : 0;
      const [a, b] = [value(first), value(second)];
      const digits = (body: QuestionBody) => body.kind === 'base-abacus' ? body.columns.join('') : '';
      const target = clearTarget(a + b, build.rng.chance(0.5), 5);
      return { title: `Tree planting day in ${place}`, facts: [base, target],
        situation: `Two S1 groups at a school in ${place} plant trees on a tree planting day. Each group records the number of seedlings it planted on an abacus. Both abacuses are set for base ${base}, so a rod can hold at most ${base - 1} ${base === 2 ? 'bead' : 'beads'}. The abacus for Group A is shown in part (a). The abacus for Group B is shown in part (b). The school set a target of ${target} seedlings, in base ten, for the two groups together. ${person.name}, the club leader, wants to know whether the groups reached the target.`,
        parts: [
          { body: first, prompt: `Write down the number of seedlings planted by Group A, in base ${base}.` },
          { body: second, prompt: `Write down the number of seedlings planted by Group B, in base ${base}.` },
          { body: { kind: 'open', assessmentGuide: `Group A: ${based(digits(first), base)} = ${placeValueSteps(digits(first), base)} = ${a} seedlings.\nGroup B: ${based(digits(second), base)} = ${placeValueSteps(digits(second), base)} = ${b} seedlings.\nTogether: ${a} + ${b} = ${a + b} seedlings.\n${a + b >= target ? `${a + b} ≥ ${target}, so the groups reached the target, with ${a + b - target} seedlings to spare.` : `${a + b} < ${target}, so the groups did not reach the target. They were ${target - a - b} seedlings short.`}\nAward scores for changing each count to base ten, the total, the comparison with ${target} and the conclusion.` },
            prompt: `Did the two groups reach the school's target? Justify your answer with calculations.` },
        ] };
    }
    case 'base-conversion': {
      const march = pickValue(build, base); let april = pickValue(build, base);
      if (april === march) april += 3;
      const marchDigits = writeBaseNumber(march, base);
      const total = march + april; const store = clearTarget(total, build.rng.chance(0.5), 10);
      return { title: `A coffee cooperative's record in ${place}`, facts: [...(/^\d+$/.test(marchDigits) ? [Number(marchDigits)] : []), base, april, store],
        situation: `${person.name} is the secretary of a coffee farmers' cooperative in ${place}. For a mathematics club project, the cooperative writes its records in base ${base} (base ${word}). In March, the record shows that the cooperative collected ${based(marchDigits, base)} bags of coffee. In April, ${person.name} counted ${april} bags in base ten. None of the coffee has been sold yet. The cooperative store holds at most ${store} bags, counted in base ten. ${person.name} must decide whether to hire extra storage space.`,
        parts: [
          { body: conversionBody(base, march, true), prompt: 'How many bags were collected in March? Give your answer in base ten.' },
          { body: conversionBody(base, april, false), prompt: `Write the April count in base ${base} for the record.` },
          { body: { kind: 'open', assessmentGuide: `March: ${based(marchDigits, base)} = ${placeValueSteps(marchDigits, base)} = ${march} bags.\nApril: ${april} bags.\nTotal = ${march} + ${april} = ${total} bags.\n${total > store ? `${total} > ${store}, so the store is too small by ${total - store} bags. Extra space should be hired.` : `${total} ≤ ${store}, so the store has room for ${store - total} more bags. No extra space is needed.`}\nAward scores for adding only when both counts are in the same base, the total, the comparison with ${store} and the advice.` },
            prompt: `Should ${person.name} hire extra storage space for the March and April coffee? Give a reason based on your calculations.` },
        ] };
    }
    case 'base-arithmetic': {
      const start = pickValue(build, base) + base * base;
      const sold = build.rng.int(base + 1, Math.floor(start / 2));
      const delivered = build.rng.int(base + 1, base * base + base);
      const left = start - sold; const total = left + delivered;
      const [startDigits, soldDigits, deliveredDigits] = [start, sold, delivered].map((value) => writeBaseNumber(value, base));
      const needed = clearTarget(total, build.rng.chance(0.5), 5);
      return { title: `The school shop record in ${place}`, facts: [startDigits, soldDigits, deliveredDigits].flatMap((digits) => /^\d+$/.test(digits ?? '') ? [Number(digits)] : []).concat(base, needed),
        situation: `The school shop at a secondary school in ${place} keeps its stock record in base ${base} (base ${word}) for a mathematics project. On Monday morning there were ${based(startDigits ?? '', base)} exercise books in the shop. During the week, ${based(soldDigits ?? '', base)} books were sold. On Friday, a delivery of ${based(deliveredDigits ?? '', base)} books arrived. The head teacher says that the shop needs at least ${needed} books, counted in base ten, for the first week of next term. ${person.name}, the shop keeper, must decide whether to order more books.`,
        parts: [
          { body: { kind: 'base-arithmetic', base, operation: 'subtraction', left: startDigits ?? '', right: soldDigits ?? '' }, prompt: `How many books were left before the delivery? Give your answer in base ${base}.` },
          { body: { kind: 'base-arithmetic', base, operation: 'addition', left: writeBaseNumber(left, base), right: deliveredDigits ?? '' }, prompt: `How many books were in the shop after the delivery? Give your answer in base ${base}.` },
          { body: { kind: 'open', assessmentGuide: `In base ten: start ${start}, sold ${sold}, delivered ${delivered}.\nBefore the delivery: ${start} − ${sold} = ${left} = ${based(writeBaseNumber(left, base), base)}.\nAfter the delivery: ${left} + ${delivered} = ${total} = ${based(writeBaseNumber(total, base), base)}.\n${total >= needed ? `${total} ≥ ${needed}, so the shop has enough books, with ${total - needed} to spare. No order is needed.` : `${total} < ${needed}, so the shop is ${needed - total} books short. ${person.name} should order more books.`}\nAward scores for changing part (b) to base ten, the comparison with ${needed} and the advice.` },
            prompt: `Advise ${person.name} whether to order more books before next term. Support your advice with calculations.` },
        ] };
    }
    case 'base-place-value': {
      const { value, digits, positions: places } = placeValueNumber(build, base);
      const positions = [places.at(-1) ?? 2, places[0] ?? 1];
      const classmate = build.cast.person();
      const claim = clearTarget(value, build.rng.chance(0.5), 10);
      return { title: `Place value on the board in ${place}`, facts: [...(/^\d+$/.test(digits) ? [Number(digits)] : []), base, claim],
        situation: `${person.name}'s S1 class in ${place} is learning about place value in other bases. The teacher writes the number ${based(digits, base)} on the board. The class must explain what each digit is worth. ${classmate.name} says that the number is more than ${claim} in base ten. The class must decide whether ${classmate.name} is right.`,
        parts: [
          ...positions.map((position) => ({ body: { kind: 'base-place-value', base, digits, position } as QuestionBody,
            prompt: `What is the value, in base ten, of ${digitName(digits, position)} in this number?` })),
          { body: { kind: 'open', assessmentGuide: `${based(digits, base)} = ${placeValueSteps(digits, base)} = ${value} in base ten.\nThe expanded form must show each digit multiplied by a power of ${base}. Accept the powers written as ${base}^2 or as their values.` },
            prompt: 'Write the number in expanded form. Find the value of the whole number in base ten.' },
          { body: { kind: 'open', assessmentGuide: `The number is ${value} in base ten.\n${value > claim ? `${value} > ${claim}, so ${classmate.name} is right.` : `${value} < ${claim}, so ${classmate.name} is wrong. The number is ${claim - value} less than ${claim}.`}\nAward scores for using the base-ten value from part (c), the comparison with ${claim} and the conclusion.` },
            prompt: `Should the class agree with ${classmate.name}? Justify your answer.` },
        ] };
    }
  }
}

/** A second extended scenario per kind, so a workbook with two extended items never repeats a setting. */
function extendedAlt(build: Build): ExtendedItem {
  const kind = build.definition.kind as BaseKind;
  const person = build.cast.person(); const place = build.cast.place();
  const he = capitalise(person.he);
  const base = pickBase(build);
  const word = BASE_WORDS[base] ?? String(base);
  const numeric = (digits: string) => /^\d+$/.test(digits) ? [Number(digits)] : [];
  switch (kind) {
    case 'base-abacus': {
      const first = abacusBody(build, base); let second = abacusBody(build, base);
      for (let attempt = 0; attempt < 10 && JSON.stringify(second) === JSON.stringify(first); attempt++) second = abacusBody(build, base);
      const digits = (body: QuestionBody) => body.kind === 'base-abacus' ? body.columns.join('') : '';
      const [a, b] = [readBaseNumber(digits(first), base) ?? 0, readBaseNumber(digits(second), base) ?? 0];
      const busy = clearTarget(a + b, build.rng.chance(0.5), 5);
      return { title: `Boats at a landing site near ${place}`, facts: [base, busy],
        situation: `${person.name} is the chairperson of a fishing group at a landing site near ${place}. ${he} counts the fishing boats that come back to shore, once in the morning and once in the evening. For a mathematics club project, ${person.he} records each count on an abacus set for base ${base}, so a rod can hold at most ${base - 1} ${base === 2 ? 'bead' : 'beads'}. The morning abacus is shown in part (a). The evening abacus is shown in part (b). The group hires an extra guard for the night when there are more than ${busy} boat landings in one day, counted in base ten. ${person.name} must decide whether to hire the guard tonight.`,
        parts: [
          { body: first, prompt: `Write down the number of boats counted in the morning, in base ${base}.` },
          { body: second, prompt: `Write down the number of boats counted in the evening, in base ${base}.` },
          { body: { kind: 'open', assessmentGuide: `Morning: ${based(digits(first), base)} = ${placeValueSteps(digits(first), base)} = ${a} boats.\nEvening: ${based(digits(second), base)} = ${placeValueSteps(digits(second), base)} = ${b} boats.\nTotal = ${a} + ${b} = ${a + b} boat landings in base ten.\n${a + b > busy ? `${a + b} > ${busy}, so the extra guard should be hired tonight.` : `${a + b} < ${busy}, so the extra guard is not needed tonight.`}\nAward scores for changing each count to base ten, the total, the comparison with ${busy} and the decision.` },
            prompt: `Should ${person.name} hire the extra guard tonight? Give a reason based on your calculations.` },
        ] };
    }
    case 'base-conversion': {
      const first = pickValue(build, base); let second = pickValue(build, base);
      for (let attempt = 0; attempt < 30 && Math.abs(second - first) < Math.max(3, Math.ceil(first / 10)); attempt++) second = pickValue(build, base);
      if (Math.abs(second - first) < Math.max(3, Math.ceil(first / 10))) second = first + Math.max(3, Math.ceil(first / 10));
      const firstDigits = writeBaseNumber(first, base);
      return { title: `Boda boda trips in ${place}`, facts: [...numeric(firstDigits), base, second],
        situation: `Two boda boda riders belong to a riders' savings group in ${place}. For a mathematics club project, the group's treasurer, ${person.name}, keeps the trip book in base ${base} (base ${word}). The book shows that the first rider made ${based(firstDigits, base)} trips last month. The second rider's phone shows ${second} trips, counted in base ten. The group gives a fuel prize to the rider who made more trips, and ${person.name} must decide who gets it.`,
        parts: [
          { body: conversionBody(base, first, true), prompt: 'How many trips did the first rider make? Give your answer in base ten.' },
          { body: conversionBody(base, second, false), prompt: `Write the second rider's trips in base ${base} for the trip book.` },
          { body: { kind: 'open', assessmentGuide: `First rider: ${based(firstDigits, base)} = ${placeValueSteps(firstDigits, base)} = ${first} trips.\nSecond rider: ${second} trips.\n${first > second ? `${first} > ${second}, so the first rider should get the prize, by ${first - second} trips.` : `${second} > ${first}, so the second rider should get the prize, by ${second - first} trips.`}\nAward scores for comparing only when both counts are in the same base, the difference and the decision.` },
            prompt: 'Which rider should get the fuel prize? Justify your answer with calculations.' },
        ] };
    }
    case 'base-arithmetic': {
      const small = () => build.rng.int(2, Math.max(2, Math.min(base - 1, 4 + build.level)));
      const crates = small(); const schools = small();
      const cap = Math.min(base ** 5 - 1, Math.floor((base ** 6 - 1) / crates), [60, 300, 1500][build.level] ?? 300);
      const perShare = build.rng.int(base + 1, Math.max(base + 1, Math.floor(cap / schools)));
      const perCrate = perShare * schools; const total = perCrate * crates; const each = total / schools;
      const [crateDigits, cratesDigits, schoolsDigits, totalDigits] = [perCrate, crates, schools, total].map((value) => writeBaseNumber(value, base)) as [string, string, string, string];
      const need = clearTarget(each, build.rng.chance(0.5)); const needDigits = writeBaseNumber(need, base);
      return { title: `Liquid soap for schools in ${place}`, facts: [...numeric(crateDigits), ...numeric(cratesDigits), ...numeric(schoolsDigits), ...numeric(needDigits), base],
        situation: `A women's group in ${place} makes liquid soap and sells it to schools. For a mathematics club project, the group's record keeper, ${person.name}, writes every count in base ${base} (base ${word}). One carton holds ${based(crateDigits, base)} bottles of soap. On delivery day the group fills ${based(cratesDigits, base)} cartons. All the bottles are shared equally among ${based(schoolsDigits, base)} schools. Each school says it needs ${based(needDigits, base)} bottles for the term. ${person.name} must decide whether the group should fill more cartons.`,
        parts: [
          { body: { kind: 'base-arithmetic', base, operation: 'multiplication', left: crateDigits, right: cratesDigits }, prompt: `How many bottles of soap are packed altogether? Give your answer in base ${base}.` },
          { body: { kind: 'base-arithmetic', base, operation: 'division', left: totalDigits, right: schoolsDigits }, prompt: `How many bottles does each school receive? Give your answer in base ${base}.` },
          { body: { kind: 'open', assessmentGuide: `In base ten: one carton ${perCrate}, cartons ${crates}, schools ${schools}, each school needs ${based(needDigits, base)} = ${need}.\nTotal: ${perCrate} × ${crates} = ${total} = ${based(totalDigits, base)}.\nEach school: ${total} ÷ ${schools} = ${each} = ${based(writeBaseNumber(each, base), base)}.\n${each >= need ? `${each} ≥ ${need}, so every school gets enough soap, with ${each - need} bottles to spare. No more cartons are needed.` : `${each} < ${need}, so each school is ${need - each} bottles short. The group should fill more cartons.`}\nAward scores for comparing in one base, the difference and the advice.` },
            prompt: 'Advise the group whether to fill more cartons for the schools. Support your advice with calculations.' },
        ] };
    }
    case 'base-place-value': {
      const { value, digits, positions: places } = placeValueNumber(build, base);
      const positions = [places[0] ?? 1, places.at(-1) ?? 2];
      const next = base ** digits.length;
      const expected = clearTarget(next - value, build.rng.chance(0.5), 5);
      return { title: `A visitor counter at a science fair in ${place}`, facts: [...numeric(digits), base, expected],
        situation: `At a district science fair in ${place}, ${person.name}'s team builds an electronic counter for visitors. The counter shows numbers in base ${base} (base ${word}). At lunch time the display reads ${based(digits, base)}. The display has room for only ${digits.length} digits. The organisers expect about ${expected} more visitors, counted in base ten, in the afternoon. The team must decide whether to add one more digit to the display before the afternoon.`,
        parts: [
          ...positions.map((position) => ({ body: { kind: 'base-place-value', base, digits, position } as QuestionBody,
            prompt: `How many visitors, in base ten, does ${digitName(digits, position)} on the display stand for?` })),
          { body: { kind: 'open', assessmentGuide: `${based(digits, base)} = ${placeValueSteps(digits, base)} = ${value} visitors in base ten.\nThe smallest number with ${digits.length + 1} digits in base ${base} is ${based(`1${'0'.repeat(digits.length)}`, base)} = ${base}^${digits.length} = ${next}.\nMore visitors before the display needs another digit: ${next} − ${value} = ${next - value}.\nAward scores for the base-ten value of the display, the value of the next place and the correct difference.` },
            prompt: 'How many more visitors must come before the counter needs one more digit? Give your answer in base ten and show your working.' },
          { body: { kind: 'open', assessmentGuide: `The display can count ${next - value} more visitors before it needs another digit.\n${expected >= next - value ? `${expected} ≥ ${next - value}, so the display will run out of digits. The team should add a digit before the afternoon.` : `${expected} < ${next - value}, so the display has enough room. There is no need to add a digit.`}\nAward scores for using the answer to part (c), the comparison with ${expected} and the advice.` },
            prompt: 'Should the team add one more digit to the display before the afternoon? Give a reason based on your calculations.' },
        ] };
    }
  }
}

export const numberBasesBuilder: TopicBuilder = { guided, extended, extendedAlt };
