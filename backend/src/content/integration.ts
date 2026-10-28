import { greatestCommonFactor, linearEquationText, numberWords, writeBaseNumber, type TopicId } from '@somapath/shared';
import { capitalise } from './characters.ts';
import type { Build, IntegrationItem } from './types.ts';
import { S2_INTEGRATION } from './s2-integration.ts';
import { s3xAlgebraIntegration } from './topics/s3x-algebra.ts';
import { s34xMixedIntegration } from './topics/s34x-mixed.ts';
import { s3bSkillIntegration, s3bTopicIntegration } from './topics/s3b-business.ts';
import { s3cDataIntegration, s3cOutcomeIntegration } from './topics/s3c-data.ts';
import type { S2TopicKey } from './s2-notes.ts';

/**
 * Situations of Integration follow the structure in the NCDC S1 prototype teacher guide:
 * a scenario, Support, Resources and a Task, assessed against C1–C4. The scenarios here are
 * original teaching stories, not copies of NCDC items, and the indicators are authored proposals.
 */

const fmt = (value: number) => value.toLocaleString('en-UG');
const clock = (minutes: number) => `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const COMMON = {
  interpretation: ['Identifies what the task asks for and who the plan is for.', 'Picks out the correct information from the scenario.'],
  coherence: ['Ideas and steps follow a logical order.', 'Gives a complete answer to the task, with a clear conclusion or advice.'],
  excellence: ['Work is neat, organised and easy to follow, with units and labels.'],
};
function indicators(resources: string[]): IntegrationItem['indicators'] {
  return { interpretation: COMMON.interpretation, resources, coherence: COMMON.coherence, excellence: COMMON.excellence };
}

type Builder = (build: Build) => IntegrationItem;
/** Topics with several skills get one scenario per skill, so each scenario serves its outcome. */
type IntegrationKey = TopicId | 'number-words' | 'number-sets' | 'number-kinds' | 'factors' | 'divisibility' | 'fraction-percent' | 'percentage-amount' | 'simple-interest' | keyof typeof s3bSkillIntegration;

function integrationKey(build: Build): IntegrationKey {
  switch (build.definition.skill) {
    case 'number-words': return 'number-words';
    case 'number-property': return build.objectiveId.endsWith('INT-B') ? 'number-sets' : 'number-kinds';
    case 'prime-factors': case 'common-factor': return 'factors';
    case 'divisibility': return 'divisibility';
    case 'fraction-percent': return 'fraction-percent';
    case 'percentage-amount': return 'percentage-amount';
    case 'percent-change': case 'depreciation': case 'hire-purchase': case 'income-tax': return build.definition.skill;
    default: return build.objectiveId.endsWith('BUS-C') ? 'simple-interest' : build.definition.topicId;
  }
}

const SKILL_BUILDERS: Record<Exclude<IntegrationKey, TopicId>, Builder> = {
  ...s3bSkillIntegration,
  'number-words': (build) => {
    const place = build.cast.place(); const officer = build.cast.person();
    const items = ['road repairs', 'a new classroom block', 'clean water', 'health workers'];
    const amounts = items.map(() => build.rng.int(10, 900) * 1_000_000 + build.rng.int(1, 999) * 1000);
    const largest = items[amounts.indexOf(Math.max(...amounts))] ?? items[0];
    return { title: `A district budget for ${place}`,
      scenario: `The district council in ${place} must display its budget on the notice board, so that every resident can read it. ${officer.name}, the finance officer, has the amounts, but some are written in figures and some in words. Road repairs: ${fmt(amounts[0] ?? 0)} shillings. A new classroom block: ${numberWords(amounts[1] ?? 0)} shillings. Clean water: ${fmt(amounts[2] ?? 0)} shillings. Health workers: ${numberWords(amounts[3] ?? 0)} shillings.`,
      support: 'Group the digits in threes from the right before you read or write a large number.',
      resources: 'Knowledge of place value, reading and writing large numbers in figures and in words.',
      task: `Prepare the budget table for the notice board. Write every amount both in figures and in words. Find the total budget. Explain which item receives the most money.`,
      guide: `Amounts in figures: ${items.map((item, index) => `${item}: ${fmt(amounts[index] ?? 0)}`).join('; ')} shillings.\nTotal = ${fmt(amounts.reduce((sum, value) => sum + value, 0))} shillings.\nThe largest amount is for ${largest}.\nCheck that each amount in words is grouped correctly into millions and thousands.`,
      indicators: indicators(['Reads and writes large numbers correctly in figures and in words.', 'Adds the amounts and compares them using place value.']) };
  },
  'number-sets': (build) => {
    const place = build.cast.place(); const keeper = build.cast.person();
    const readings = Array.from({ length: 6 }, () => build.rng.int(-8, 12));
    const natural = readings.filter((value) => value >= 1); const whole = readings.filter((value) => value >= 0);
    return { title: `A cold store record in ${place}`,
      scenario: `A fish cold store in ${place} records its temperature every four hours. ${keeper.name}, the store keeper, must sort the readings for a report to the manager. The readings for one day are ${readings.map((value) => `${value}°C`).join(', ')}.`,
      support: 'Natural numbers are the counting numbers. Whole numbers are the natural numbers and zero. Integers also include the negative numbers.',
      resources: 'Knowledge of natural numbers, whole numbers, integers and the number line.',
      task: `Sort the readings into natural numbers, whole numbers and integers. Show them on a number line. Explain why some readings belong to more than one group.`,
      guide: `Natural numbers: ${natural.join(', ') || 'none'}.\nWhole numbers: ${whole.join(', ') || 'none'}.\nIntegers: all six readings.\nEvery natural number is also a whole number and an integer, so groups overlap. Check that the number line places negative readings to the left of zero.`,
      indicators: indicators(['Classifies each reading correctly.', 'Places the readings in order on a number line.']) };
  },
  'number-kinds': (build) => {
    const place = build.cast.place(); const chair = build.cast.person();
    const stalls = build.rng.int(24, 40);
    const isPrime = (value: number) => value > 1 && Array.from({ length: value - 2 }, (_, index) => index + 2).every((divisor) => value % divisor !== 0);
    const primes = Array.from({ length: stalls }, (_, index) => index + 1).filter(isPrime);
    return { title: `Numbering market stalls in ${place}`,
      scenario: `A new market in ${place} has ${stalls} stalls, numbered 1 to ${stalls}. The market committee, led by ${chair.name}, wants to group the stalls so that buyers can find goods easily. Fruit sellers will use stalls with prime numbers. Clothes sellers will use the even-numbered stalls that are not prime. Stall 1 will be the market office. The remaining stalls are for other goods.`,
      support: 'A prime number is a whole number greater than 1 whose only factors are 1 and itself.',
      resources: 'Knowledge of even, odd, prime and composite numbers and of factors.',
      task: `Prepare a plan for ${chair.name}. List the stalls for each group of sellers. Explain why stall 1 is neither prime nor composite.`,
      guide: `Prime stalls (fruit): ${primes.join(', ')}.\nEven stalls that are not prime (clothes): ${Array.from({ length: stalls }, (_, index) => index + 1).filter((value) => value % 2 === 0 && value !== 2).join(', ')}.\nOther goods (odd numbers that are not prime): ${Array.from({ length: stalls }, (_, index) => index + 1).filter((value) => value > 1 && value % 2 === 1 && !isPrime(value)).join(', ')}.\n1 has only one factor, so it is neither prime nor composite. Note that 2 is the only even prime.`,
      indicators: indicators(['Identifies prime, even and composite numbers correctly.', 'Explains the special case of 1 using factors.']) };
  },
  factors: (build) => {
    const place = build.cast.place(); const head = build.cast.person();
    const pairs = [[30, 40], [30, 45], [40, 60], [35, 40]] as const;
    const [lower, upper] = build.rng.pick(pairs);
    const meet = lower * upper / greatestCommonFactor(lower, upper);
    const start = 8 * 60;
    return { title: `A timetable for two sections in ${place}`,
      scenario: `A secondary school in ${place} has two sections, S1–S2 and S3–S4. ${head.name}, the head teacher, wants both sections to start lessons at the same time and to go for break at the same time, so that the bell rings for everyone together. Lessons start at 08:00 for both sections. A lesson in S1–S2 lasts ${lower} minutes. A lesson in S3–S4 lasts ${upper} minutes. Break must start at the first time when both sections finish a lesson together.`,
      support: 'List the multiples of each lesson length until you find a number that is in both lists.',
      resources: 'Knowledge of factors, multiples, the lowest common multiple (LCM) and time.',
      task: `Help ${head.name} draw the timetable for both sections up to break. When does break start? How many lessons does each section have before break?`,
      guide: `Multiples of ${lower}: ${[1, 2, 3, 4, 5, 6].map((n) => n * lower).join(', ')}, …\nMultiples of ${upper}: ${[1, 2, 3, 4, 5].map((n) => n * upper).join(', ')}, …\nLCM = ${meet} minutes, so break starts at ${clock(start + meet)}.\nS1–S2 has ${meet / lower} lessons and S3–S4 has ${meet / upper} lessons before break.\nThis follows the structure of the NCDC teacher guide timetable situation; the numbers here are new.`,
      indicators: indicators(['Lists multiples and finds the LCM correctly.', 'Changes minutes into clock times on the timetable.']) };
  },
  divisibility: (build) => {
    const place = build.cast.place(); const farmer = build.cast.person();
    const eggs = build.rng.int(40, 120) * 6 + build.rng.pick([0, 3]);
    const sizes = [6, 9, 12, 30];
    return { title: `Packing eggs in ${place}`,
      scenario: `${farmer.name} keeps poultry near ${place}. This week the hens laid ${fmt(eggs)} eggs. ${capitalise(farmer.he)} wants to pack all of them for sale without any eggs left over. Buyers want eggs in packs of 6, 9, 12 or in trays of 30.`,
      support: 'Use a divisibility test for each pack size before you divide.',
      resources: 'Knowledge of divisibility tests for 2, 3, 4, 5, 6, 9 and 10.',
      task: `Use divisibility tests to decide which pack sizes use all the eggs with none left over. Advise ${farmer.name} which pack size to use, and how many packs that makes.`,
      guide: `${sizes.map((size) => `${size}: ${eggs % size === 0 ? `yes, ${fmt(eggs / size)} packs` : `no, remainder ${eggs % size}`}`).join('; ')}.\nTests: 6 needs both the 2 and 3 tests; 9 uses the digit sum; 12 needs the 3 and 4 tests; 30 needs the 3 and 10 tests.\nAccept any recommended size that divides exactly, with a reason.`,
      indicators: indicators(['Applies the correct divisibility tests.', 'Finds the number of packs for the chosen size.']) };
  },
  'fraction-percent': (build) => {
    const place = build.cast.place(); const teacher = build.cast.person();
    const classes = ['S1 Blue', 'S1 Green', 'S1 Red'];
    const sizes = classes.map(() => build.rng.pick([20, 25, 40, 50]));
    const passed = sizes.map((size) => build.rng.int(Math.ceil(size / 2), size));
    const percents = passed.map((count, index) => count * 100 / (sizes[index] ?? 1));
    const best = classes[percents.indexOf(Math.max(...percents))] ?? classes[0];
    return { title: `Comparing test results in ${place}`,
      scenario: `${teacher.name}, the director of studies at a school in ${place}, must report which S1 class did best in a mathematics test. The classes have different numbers of learners, so counts alone are not fair. ${classes.map((name, index) => `${name}: ${passed[index]} out of ${sizes[index]} learners passed.`).join(' ')}`,
      support: 'Write each pass rate out of one hundred, so that classes of different sizes can be compared.',
      resources: 'Knowledge of fractions, decimals and percentages.',
      task: `Write each class's pass rate as a fraction, a decimal and a percentage. Decide which class did best and explain why percentages make the comparison fair.`,
      guide: `${classes.map((name, index) => `${name}: ${passed[index]}/${sizes[index]} = ${((passed[index] ?? 0) / (sizes[index] ?? 1)).toFixed(2)} = ${percents[index]}%`).join('\n')}\nBest: ${best}.\nPercentages compare every class out of 100, so classes of different sizes can be compared.`,
      indicators: indicators(['Converts between fractions, decimals and percentages correctly.', 'Uses percentages to compare groups of different sizes.']) };
  },
  'percentage-amount': (build) => {
    const place = build.cast.place(); const chair = build.cast.person();
    const savings = build.rng.int(20, 60) * 50_000; const loan = build.rng.pick([40, 50, 60]); const welfare = build.rng.pick([5, 10]);
    return { title: `A savings group share-out in ${place}`,
      scenario: `A village savings and loan association (VSLA) in ${place} meets at the end of the year. ${chair.name}, the chairperson, must explain how the group's savings will be used. The group has saved ${fmt(savings)} shillings. The members agree to lend ${loan}% as loans to members, keep ${welfare}% in a welfare fund for emergencies, and share the rest equally among 25 members.`,
      support: 'Find each percentage of the total, then check that the parts add up to the whole saving.',
      resources: 'Knowledge of percentages of amounts and of division.',
      task: `Prepare a statement for the meeting. Show the amount for loans, the welfare fund and the amount shared. Find how much each member receives.`,
      guide: `Loans: ${loan}% of ${fmt(savings)} = ${fmt(savings * loan / 100)} shillings.\nWelfare: ${welfare}% of ${fmt(savings)} = ${fmt(savings * welfare / 100)} shillings.\nShared: ${100 - loan - welfare}% = ${fmt(savings * (100 - loan - welfare) / 100)} shillings.\nEach member: ${fmt(savings * (100 - loan - welfare) / 100)} ÷ 25 = ${fmt(savings * (100 - loan - welfare) / 2500)} shillings.`,
      indicators: indicators(['Finds a percentage of an amount correctly.', 'Checks that the parts add up to the whole saving.']) };
  },
  'simple-interest': (build) => {
    const place = build.cast.place(); const farmer = build.cast.person();
    const loan = build.rng.int(4, 20) * 100_000; const rate = build.rng.pick([10, 12, 15, 18]); const years = build.rng.int(1, 3);
    const interest = loan * rate * years / 100;
    return { title: `A loan for a farm in ${place}`,
      scenario: `${farmer.name} grows coffee near ${place} and wants to buy a pulping machine. A SACCO offers a loan, and ${farmer.he} must decide whether the coffee sales will cover the repayment. The loan is ${fmt(loan)} shillings at ${rate}% simple interest per year for ${years} ${years === 1 ? 'year' : 'years'}. The machine is expected to add ${fmt(Math.round(interest * 1.5 / years / 1000) * 1000)} shillings to the coffee income each year.`,
      support: 'Simple interest depends on the principal, the rate per year and the time in years.',
      resources: 'Knowledge of simple interest, principal, rate and time.',
      task: `Work out the interest and the total amount to repay. Compare it with the extra income from the machine over the same time. Advise ${farmer.name} whether to take the loan.`,
      guide: `Interest = ${fmt(loan)} × ${rate} × ${years} ÷ 100 = ${fmt(interest)} shillings.\nTotal to repay = ${fmt(loan + interest)} shillings.\nExtra income over ${years} ${years === 1 ? 'year' : 'years'} ≈ ${fmt(Math.round(interest * 1.5 / years / 1000) * 1000 * years)} shillings, which covers the interest but not the whole loan, so the machine must also be paid for from other income.\nAccept reasoned advice supported by these amounts.`,
      indicators: indicators(['Uses the simple interest formula correctly.', 'Compares costs with income to support the advice.']) };
  },
};

const S1_BUILDERS: Record<Exclude<TopicId, S2TopicKey | keyof typeof s3xAlgebraIntegration | keyof typeof s34xMixedIntegration | keyof typeof s3bTopicIntegration | keyof typeof s3cDataIntegration>, Builder> = {
  'number-bases': (build) => {
    const place = build.cast.place(); const officer = build.cast.person();
    const sizes = Array.from({ length: 6 }, () => build.rng.int(3, 12));
    const total = sizes.reduce((sum, size) => sum + size, 0);
    const boxes = Math.floor(total / 5); const left = total % 5;
    return { title: `Sharing relief food in ${place}`,
      scenario: `A long dry season has left many families in a village near ${place} without enough food. The district decides to give each person in every household one packet of beans. ${officer.name}, the parish chief, must plan how the packets will be shared. The packets come in boxes, and each box holds five packets. The six households in the village have ${sizes.join(', ')} members.`,
      support: 'Grouping in fives is the same as writing a number in base five.',
      resources: 'Knowledge of number bases, grouping in fives, addition and division.',
      task: `Prepare a distribution plan for ${officer.name}. Find the total number of packets needed and write it in base five. Find how many full boxes must be delivered. If some packets are left over in an opened box, suggest what the parish should do with them.`,
      guide: `Total people = ${sizes.join(' + ')} = ${total}.\nIn base five: ${total} = ${writeBaseNumber(total, 5)} (base 5).\nFull boxes = ${boxes}, with ${left} packets still needed${left ? `, so ${boxes + 1} boxes must be delivered and ${5 - left} ${5 - left === 1 ? 'packet' : 'packets'} will be left over` : ', so no packets are left over'}.\nAccept any sensible use of left-over packets that is fair and explained, such as keeping them for a family that arrives later.`,
      indicators: indicators(['Groups the packets in fives and uses base five correctly.', 'Adds the household sizes and divides by five accurately.']) };
  },
  integers: (build) => {
    const place = build.cast.place(); const nurse = build.cast.person();
    const start = build.rng.int(4, 6);
    const changes = [build.rng.int(1, 3), -build.rng.int(3, 6), -build.rng.int(1, 3), build.rng.int(4, 7)];
    const readings = changes.reduce<number[]>((list, change) => [...list, (list.at(-1) ?? start) + change], []);
    const unsafe = readings.map((value, index) => ({ value, index })).filter(({ value }) => value < 2 || value > 8);
    return { title: `Keeping vaccines safe in ${place}`,
      scenario: `A health centre in ${place} keeps vaccines in a fridge. The vaccines stay safe only between 2°C and 8°C. The power was unstable yesterday, so ${nurse.name}, the nurse in charge, recorded how the temperature changed. At 8 a.m. the fridge was at ${start}°C. The changes recorded after that were: ${changes.map((change) => `${change > 0 ? '+' : '−'}${Math.abs(change)}°C`).join(', ')}, one after the other.`,
      support: 'Use a number line: an increase moves to the right and a decrease moves to the left.',
      resources: 'Knowledge of integers, adding positive and negative numbers, and comparing numbers on a number line.',
      task: `Write a short report for ${nurse.name}. Find the temperature after each change. State when the fridge was outside the safe range and by how much. Advise what the health centre should do.`,
      guide: `Temperatures (°C): ${changes.map((change, index) => `${index ? readings[index - 1] : start} ${change > 0 ? '+' : '−'} ${Math.abs(change)} = ${readings[index]}`).join('; ')}.\n${unsafe.length ? `Outside the safe range after change ${unsafe.map(({ index }) => index + 1).join(' and ')}: ${unsafe.map(({ value }) => `${value}°C`).join(', ')}.` : 'The fridge stayed within the safe range.'}\nGood advice links the readings to action, such as checking the vaccines and getting a backup power source.`,
      indicators: indicators(['Adds positive and negative changes correctly.', 'Compares each reading with 2°C and 8°C using a number line or inequality.']) };
  },
  fractions: (build) => {
    const place = build.cast.place(); const cook = build.cast.person();
    const learners = build.rng.int(4, 12) * 20;
    const flourPerTwenty = build.rng.pick([1, 2]) + build.rng.pick([0, 0.5]);
    const flour = learners / 20 * flourPerTwenty; const sugar = learners / 20 * 0.25;
    const flourBags = Math.ceil(flour / 2); const sugarPackets = Math.ceil(sugar / 0.5);
    const flourPrice = build.rng.pick([5000, 6000, 7000]); const sugarPrice = build.rng.pick([2000, 2500, 3000]);
    return { title: `Porridge for the school in ${place}`,
      scenario: `A secondary school in ${place} gives every learner a cup of porridge at break time. ${cook.name}, the school cook, must plan the shopping for one day. There are ${learners} learners. For every 20 learners, the cook uses ${flourPerTwenty} ${flourPerTwenty === 1 ? 'kilogram' : 'kilograms'} of maize flour and 1/4 kilogram of sugar. Maize flour is sold in 2 kilogram bags at ${fmt(flourPrice)} shillings a bag. Sugar is sold in 1/2 kilogram packets at ${fmt(sugarPrice)} shillings a packet.`,
      support: 'Shops do not sell part of a bag or packet, so round up to whole bags and packets.',
      resources: 'Knowledge of fractions and decimals, multiplication and division, and money.',
      task: `Prepare a shopping list for ${cook.name}. Show how much flour and sugar are needed, how many bags and packets to buy, and the total cost. Say how much flour and sugar will be left over.`,
      guide: `Groups of 20 learners: ${learners} ÷ 20 = ${learners / 20}.\nFlour: ${learners / 20} × ${flourPerTwenty} = ${flour} kg, so ${flourBags} bags (${flourBags * 2 - flour} kg left over).\nSugar: ${learners / 20} × 1/4 = ${sugar} kg, so ${sugarPackets} packets (${sugarPackets * 0.5 - sugar} kg left over).\nCost: ${flourBags} × ${fmt(flourPrice)} + ${sugarPackets} × ${fmt(sugarPrice)} = ${fmt(flourBags * flourPrice + sugarPackets * sugarPrice)} shillings.`,
      indicators: indicators(['Multiplies fractions or decimals by a whole number correctly.', 'Rounds up to whole bags and packets, and works out the cost.']) };
  },
  coordinates: (build) => {
    const place = build.cast.place(); const planner = build.cast.person();
    const stalls: [number, number][] = [[-build.rng.int(2, 6), build.rng.int(2, 6)], [build.rng.int(2, 6), build.rng.int(2, 6)], [build.rng.int(2, 6), -build.rng.int(2, 6)], [-build.rng.int(2, 6), -build.rng.int(2, 6)]];
    return { title: `A new market plan for ${place}`,
      scenario: `The town council in ${place} is building a new market. ${planner.name}, the town planner, draws the plan on a grid. Each square on the grid is 5 metres. Four stalls are already planned, and a water tap must be added where all traders can reach it easily. The stalls are at A (${stalls[0]?.join(', ')}), B (${stalls[1]?.join(', ')}), C (${stalls[2]?.join(', ')}) and D (${stalls[3]?.join(', ')}). The entrance gate is at the origin (0, 0).`,
      support: 'Count the squares along the grid lines, then change them to metres.',
      resources: 'Knowledge of coordinates, plotting points on a grid and counting distances along grid lines.',
      task: `Draw the market plan on a grid and plot the four stalls and the gate. Choose a position for the water tap and give its coordinates. Explain why your position is fair for all four stalls.`,
      guide: `Check that A, B, C, D and the gate are plotted correctly in all four quadrants.\nA central position near the origin, such as (0, 0) or (0, 1), keeps the tap close to all stalls. Accept any position supported by distances counted along the grid lines and changed to metres (5 metres per square).`,
      indicators: indicators(['Plots points in all four quadrants correctly.', 'Uses coordinates and grid distances to justify the choice.']) };
  },
  constructions: (build) => {
    const place = build.cast.place(); const teacher = build.cast.person();
    const length = build.rng.int(8, 12); const width = build.rng.int(5, 7); const gap = build.rng.pick([1, 1.5, 2]);
    return { title: `A school garden in ${place}`,
      scenario: `The agriculture club at a school in ${place} is starting a vegetable garden. ${teacher.name}, the club patron, asks the learners to draw an accurate plan before digging begins. On the plan, the garden is a rectangle ${length} cm long and ${width} cm wide. The beds must run parallel to the long side, with straight paths ${gap} cm wide between them. One cross path must be perpendicular to the beds.`,
      support: 'Slide a set square along a ruler to draw parallel lines. Use the right-angle edge for perpendicular lines.',
      resources: 'A ruler, a set square, a pencil and knowledge of parallel and perpendicular lines.',
      task: `Draw the plan of the garden using a ruler and set square. Show the beds, the paths and the cross path. Explain how you made sure that the lines are parallel and perpendicular.`,
      guide: `Look for a ${length} cm by ${width} cm rectangle with right-angled corners, beds drawn parallel to the long side, paths ${gap} cm wide and one cross path at 90° to the beds.\nThe explanation should mention sliding the set square along a ruler for parallel lines and using its right-angle edge for perpendicular lines. Accept any accurate method.`,
      indicators: indicators(['Uses a ruler and set square to draw parallel and perpendicular lines accurately.', 'Keeps to the measurements given in the scenario.']) };
  },
  sequences: (build) => {
    const place = build.cast.place(); const leader = build.cast.person();
    const first = build.rng.int(2, 5) * 1000; const step = build.rng.int(1, 3) * 500;
    const target = build.rng.int(8, 14) * 10_000;
    let weeks = 0; let saved = 0;
    while (saved < target) { saved += first + weeks * step; weeks++; }
    return { title: `Saving for a water tank in ${place}`,
      scenario: `A youth group in ${place} wants to buy a water tank for their village. ${leader.name}, the group leader, suggests a savings plan in which the group saves a little more each week. In week 1 the group saves ${fmt(first)} shillings. Each week after that, it saves ${fmt(step)} shillings more than the week before. The tank costs ${fmt(target)} shillings.`,
      support: 'Keep a running total in your table, week by week.',
      resources: 'Knowledge of number sequences, finding the next terms and adding terms.',
      task: `Prepare a savings table for ${leader.name}. Show the amount saved each week and the total so far. Find the week in which the group will have enough money for the tank. Advise the group on whether the plan is realistic.`,
      guide: `Weekly amounts form a sequence: ${fmt(first)}, ${fmt(first + step)}, ${fmt(first + 2 * step)}, … (add ${fmt(step)} each week).\nRunning totals reach ${fmt(target)} shillings in week ${weeks}, when the total is ${fmt(saved)} shillings.\nAccept a well-reasoned view on whether the later weekly amounts are realistic for the group.`,
      indicators: indicators(['Continues the sequence correctly.', 'Keeps a running total and identifies the week the target is reached.']) };
  },
  bearings: (build) => {
    const place = build.cast.place(); const worker = build.cast.person();
    const legs = [build.rng.pick(['north-east', 'east', 'south-east'] as const), build.rng.pick(['south', 'south-west'] as const), build.rng.pick(['west', 'north-west'] as const)];
    const degrees = { north: 0, 'north-east': 45, east: 90, 'south-east': 135, south: 180, 'south-west': 225, west: 270, 'north-west': 315 } as const;
    return { title: `A health worker's route near ${place}`,
      scenario: `${worker.name} is a village health worker based at a health centre near ${place}. ${capitalise(worker.he)} rides a motorcycle to visit three villages in one day and must leave a route plan at the health centre. From the health centre, ${worker.he} rides ${legs[0]} to village A, then ${legs[1]} to village B, then ${legs[2]} to village C.`,
      support: 'A bearing is measured clockwise from north and written with three figures.',
      resources: 'Knowledge of compass directions, three-figure bearings and sketch maps.',
      task: `Draw a sketch map of the route. Write the bearing of each part of the journey. Explain how the health centre staff could use the bearings if ${worker.name} needs help on the way.`,
      guide: `Bearings: ${legs.map((leg) => `${leg} = ${String(degrees[leg]).padStart(3, '0')}°`).join('; ')}.\nThe sketch should show north lines at each point and each leg in the right direction.\nA good explanation says that the bearings let others follow the same route or find the rider.`,
      indicators: indicators(['Changes compass directions to three-figure bearings.', 'Draws a clear sketch map with north lines.']) };
  },
  angles: (build) => {
    const place = build.cast.place(); const builder = build.cast.person();
    const apex = build.rng.int(8, 14) * 10; const base = (180 - apex) / 2;
    return { title: `A roof for a classroom in ${place}`,
      scenario: `A community in ${place} is building a new classroom. ${builder.name}, the builder, is making triangular roof trusses. The two sloping sides of each truss are the same length, so the truss is an isosceles triangle. The angle at the top of each truss must be ${apex}°. The three angles inside any triangle add up to 180°.`,
      support: 'Use the angle sum of a triangle. The two angles at the bottom of an isosceles triangle are equal.',
      resources: 'Knowledge of angles in a triangle, isosceles triangles and a protractor.',
      task: `Find the size of each angle at the bottom of the truss. Draw a sketch of the truss and label all three angles. Explain to ${builder.name} why the two bottom angles must be equal.`,
      guide: `Bottom angles together = 180° − ${apex}° = ${180 - apex}°.\nEach bottom angle = ${180 - apex}° ÷ 2 = ${base}°.\nCheck: ${apex}° + ${base}° + ${base}° = 180°.\nThe explanation should say that equal sides in an isosceles triangle face equal angles.`,
      indicators: indicators(['Uses the angle sum of a triangle correctly.', 'Uses the equal angles of an isosceles triangle.']) };
  },
  data: (build) => {
    const place = build.cast.place(); const secretary = build.cast.person();
    const types = ['Plastic bags', 'Bottles', 'Paper', 'Food waste'];
    const counts = types.map(() => build.rng.int(4, 20));
    const most = types[counts.indexOf(Math.max(...counts))] ?? 'Plastic bags';
    return { title: `Litter in the school compound in ${place}`,
      scenario: `The environment club at a school in ${place} wants to reduce litter in the compound. ${secretary.name}, the club secretary, wants evidence to share at the school assembly. In one week, the club picked up and counted these items: ${types.map((type, index) => `${type.toLowerCase()} ${counts[index]}`).join(', ')}.`,
      support: 'Draw the tallies in groups of five. Do not collect any information about people.',
      resources: 'Knowledge of tally charts, frequency tables and bar charts.',
      task: `Organise the data in a tally chart. Draw a bar chart. Use your chart to write a short message for the assembly, saying which type of litter is most common and what learners should do about it.`,
      guide: `Counts: ${types.map((type, index) => `${type}: ${counts[index]}`).join('; ')}. Total = ${counts.reduce((sum, count) => sum + count, 0)}.\nThe most common item is ${most.toLowerCase()}.\nCheck tallies in groups of five, labelled axes, equal scale steps and correct bar heights. The message should use the data to support one clear action.`,
      indicators: indicators(['Records the data in a correct tally chart.', 'Draws an accurate, labelled bar chart.']) };
  },
  reflection: (build) => {
    const place = build.cast.place(); const designer = build.cast.person();
    const points: [number, number][] = [[build.rng.int(1, 3), build.rng.int(4, 6)], [build.rng.int(3, 6), build.rng.int(1, 3)], [build.rng.int(1, 4), -build.rng.int(2, 5)]];
    return { title: `A symmetrical kitenge pattern in ${place}`,
      scenario: `${designer.name} is a tailor in ${place}. ${capitalise(designer.he)} is designing a symmetrical pattern for a kitenge fabric. ${capitalise(designer.he)} has drawn half of the pattern on a grid, and the other half must be a mirror image in the y-axis. The corners of the half pattern are at P (${points[0]?.join(', ')}), Q (${points[1]?.join(', ')}) and R (${points[2]?.join(', ')}). They are joined in that order and back to P.`,
      support: 'A reflection keeps each point the same distance from the mirror line.',
      resources: 'Knowledge of coordinates and reflection in a mirror line.',
      task: `Draw the half pattern on a grid. Reflect it in the y-axis to complete the design. List the coordinates of the image points. Explain how you know your design is symmetrical.`,
      guide: `Images after reflection in the y-axis: ${points.map(([x, y], index) => `${'PQR'[index]}' (${-x}, ${y})`).join(', ')}.\nReflection in the y-axis changes the sign of the x-coordinate and keeps the y-coordinate.\nEach image point is the same distance from the y-axis as its original point.`,
      indicators: indicators(['Plots the points and reflects each one in the y-axis.', 'Gives the image coordinates correctly.']) };
  },
  lines: (build) => {
    const place = build.cast.place(); const engineer = build.cast.person();
    const slope = build.rng.pick([1, 2, -1]); const intercept = build.rng.int(-2, 3);
    const homes = [1, 2, 3].map((x) => [x, slope * x + intercept + (x === 2 ? 1 : 0)] as [number, number]);
    return { title: `A water pipe in ${place}`,
      scenario: `A new borehole will supply water to homes near ${place}. ${engineer.name}, the water engineer, plans a straight pipe on a grid map. Homes that lie exactly on the pipe line can be connected cheaply. The pipe passes through the borehole at (0, ${intercept}) and the tank at (-1, ${-slope + intercept}). Three homes are at H1 (${homes[0]?.join(', ')}), H2 (${homes[1]?.join(', ')}) and H3 (${homes[2]?.join(', ')}).`,
      support: 'Find the gradient first. Then test each home by substituting its coordinates.',
      resources: 'Knowledge of the gradient, the equation of a straight line and substitution.',
      task: `Find the equation of the pipe line. Decide which homes lie on the line. Advise ${engineer.name} which homes can be connected cheaply.`,
      guide: `Gradient = change in y ÷ change in x = ${slope}. The line crosses the y-axis at ${intercept}.\nEquation: ${linearEquationText(slope, intercept)}.\nSubstitute each x: H1 and H3 fit the equation; H2 does not, because its y-coordinate is 1 more than the line gives.\nAdvice: connect H1 and H3 directly.`,
      indicators: indicators(['Finds the gradient and the equation of the line.', 'Substitutes each point to test whether it lies on the line.']) };
  },
  algebra: (build) => {
    const place = build.cast.place(); const chair = build.cast.person();
    const perTent = build.rng.int(3, 6) * 10_000; const transport = build.rng.int(2, 5) * 10_000;
    const budget = perTent * build.rng.int(5, 9) + transport + build.rng.int(1, 4) * 5000;
    const tents = Math.floor((budget - transport) / perTent);
    return { title: `Tents for a fundraising day in ${place}`,
      scenario: `A church in ${place} is organising a fundraising day. ${chair.name}, the chairperson of the organising committee, must hire tents for the guests and stay within the budget. Each tent costs ${fmt(perTent)} shillings to hire. The company also charges ${fmt(transport)} shillings to deliver all the tents. The committee has ${fmt(budget)} shillings for tents.`,
      support: 'Let n stand for the number of tents.',
      resources: 'Knowledge of algebraic expressions, substitution and solving simple equations.',
      task: `Write an expression for the cost of hiring n tents. Use it to find the greatest number of tents the committee can hire. Advise ${chair.name} how much money will be left over.`,
      guide: `Cost = ${fmt(perTent)}n + ${fmt(transport)}.\n${fmt(perTent)}n + ${fmt(transport)} ≤ ${fmt(budget)} gives n ≤ ${fmt(budget - transport)} ÷ ${fmt(perTent)} = ${((budget - transport) / perTent).toFixed(2)}.\nGreatest number of tents = ${tents}. Cost = ${fmt(perTent * tents + transport)} shillings. Left over = ${fmt(budget - perTent * tents - transport)} shillings.\nAccept trial and improvement supported by substitution.`,
      indicators: indicators(['Forms a correct expression from the information.', 'Substitutes or solves to find the greatest number of tents.']) };
  },
  business: (build) => {
    const place = build.cast.place(); const leader = build.cast.person();
    const flour = build.rng.int(6, 12) * 5000; const oil = build.rng.int(3, 6) * 5000; const charcoal = build.rng.int(2, 5) * 2000;
    const chapatis = build.rng.int(8, 15) * 10; const price = build.rng.pick([500, 700, 1000]);
    const cost = flour + oil + charcoal; const sales = chapatis * price; const profit = sales - cost;
    return { title: `A chapati business in ${place}`,
      scenario: `A youth group in ${place} wants to start a chapati stall to earn money. ${leader.name}, the group leader, asks the members to check whether the business would make a profit before they start. Each day the stall needs flour costing ${fmt(flour)} shillings, cooking oil costing ${fmt(oil)} shillings and charcoal costing ${fmt(charcoal)} shillings. The group expects to sell ${chapatis} chapatis a day at ${fmt(price)} shillings each.`,
      support: 'Write the profit or loss as a percentage of the total cost.',
      resources: 'Knowledge of cost, sales, profit or loss and percentages.',
      task: 'Prepare a one-day business plan. Show the total cost, the expected sales and the profit or loss. Express the profit or loss as a percentage of the cost. Advise the group whether to start the business.',
      guide: `Total cost = ${fmt(flour)} + ${fmt(oil)} + ${fmt(charcoal)} = ${fmt(cost)} shillings.\nSales = ${chapatis} × ${fmt(price)} = ${fmt(sales)} shillings.\n${profit >= 0 ? 'Profit' : 'Loss'} = ${fmt(Math.abs(profit))} shillings, which is ${(Math.abs(profit) * 100 / cost).toFixed(1)}% of the cost.\nGood advice uses these results and mentions risks such as unsold chapatis.`,
      indicators: indicators(['Finds total cost, sales and profit or loss correctly.', 'Expresses the profit or loss as a percentage of the cost.']) };
  },
  time: (build) => {
    const place = build.cast.place(); const teacher = build.cast.person();
    const leave = build.rng.int(26, 32) * 15; const travel = build.rng.int(10, 16) * 15;
    const visit = build.rng.int(8, 12) * 15; const lunch = 45; const deadline = 19 * 60;
    const back = leave + travel + visit + lunch + travel;
    return { title: `A school trip from ${place}`,
      scenario: `S1 learners at a school in ${place} are going on a trip to the Source of the Nile in Jinja. ${teacher.name}, the class teacher, must prepare a timetable and make sure the bus returns before the school gate closes. The bus leaves school at ${clock(leave)}. The journey each way takes ${travel} minutes. The visit lasts ${visit} minutes, and lunch takes ${lunch} minutes after the visit. The school gate closes at ${clock(deadline)}.`,
      support: 'Add the times one step at a time, and change minutes into hours and minutes.',
      resources: 'Knowledge of the 24-hour clock and adding hours and minutes.',
      task: `Prepare a timetable for the day using the 24-hour clock. Find the time the bus will arrive back at school. Advise ${teacher.name} whether the plan works, and suggest a change if it does not.`,
      guide: `Arrive at the Source of the Nile: ${clock(leave)} + ${travel} min = ${clock(leave + travel)}.\nVisit ends: ${clock(leave + travel + visit)}. Lunch ends: ${clock(leave + travel + visit + lunch)}.\nBack at school: ${clock(back)}.\n${back <= deadline ? `This is before ${clock(deadline)}, so the plan works.` : `This is after ${clock(deadline)}, so the bus must leave earlier or the visit must be shorter by at least ${back - deadline} minutes.`}`,
      indicators: indicators(['Adds times correctly using the 24-hour clock.', 'Compares the return time with the closing time.']) };
  },
};

const BUILDERS: Record<TopicId, Builder> = { ...S1_BUILDERS, ...S2_INTEGRATION, ...s3xAlgebraIntegration, ...s34xMixedIntegration, ...s3bTopicIntegration, ...s3cDataIntegration };

export function buildIntegration(build: Build): IntegrationItem {
  const outcome = s3cOutcomeIntegration[/-T\d-(.+)$/.exec(build.objectiveId)?.[1] ?? ''];
  if (outcome) return outcome(build);
  const key = integrationKey(build);
  return key in SKILL_BUILDERS ? SKILL_BUILDERS[key as keyof typeof SKILL_BUILDERS](build) : BUILDERS[build.definition.topicId](build);
}
