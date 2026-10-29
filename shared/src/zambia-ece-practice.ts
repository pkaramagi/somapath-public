/**
 * Practice pages: the same task kinds and rules as a pack's picture sheet, with new pictures and numbers.
 * The studio makes them (no model call) from reviewed pictures and rules, then runs the pack checks, so a
 * teacher can ask for more practice as often as they like. Seeded, so the same seed gives the same page.
 */
import { checkZambiaEcePack } from './zambia-ece-checks.ts';
import {
  ZAMBIA_ECE_CIRCLE_RULES, ZAMBIA_ECE_COUNTABLE_ICON_KEYS, ZAMBIA_ECE_OBJECT_ICONS, isZambiaEceTraceNumeral,
  type ZambiaEceInitialSound, type ZambiaEceObjectIconKey,
} from './zambia-ece-icons.ts';
import {
  ZAMBIA_ECE_MAX_PRACTICE_PAGES, type ZambiaEceCatalogueRecord, type ZambiaEcePack, type ZambiaEcePracticePage, type ZambiaEceTask,
} from './zambia-ece.ts';

type Random = () => number;
/** mulberry32: a small, fast, seeded generator. */
function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = <T>(random: Random, items: readonly T[]): T => items[Math.floor(random() * items.length)]!;
function shuffle<T>(random: Random, items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other]!, copy[index]!];
  }
  return copy;
}
/** Up to `count` distinct items, preferring ones not in `avoid`. */
function choose<T>(random: Random, items: readonly T[], count: number, avoid: readonly T[] = []): T[] {
  const fresh = shuffle(random, items.filter((item) => !avoid.includes(item)));
  const rest = shuffle(random, items.filter((item) => avoid.includes(item)));
  return [...fresh, ...rest].slice(0, count);
}
const between = (random: Random, min: number, max: number) => min + Math.floor(random() * (max - min + 1));
/** `count` distinct numerals in range including `correct`, in shuffled order. */
function choicesFor(random: Random, correct: number, count: number, min: number, max: number): number[] {
  const others = shuffle(random, Array.from({ length: max - min + 1 }, (_, index) => min + index).filter((value) => value !== correct));
  return shuffle(random, [correct, ...others.slice(0, count - 1)]);
}

/** Pictures safe to show on a practice sheet: countable, reviewed, and not excluded from free choice. */
const PICTURES = ZAMBIA_ECE_COUNTABLE_ICON_KEYS;
const SOUNDED = (Object.keys(ZAMBIA_ECE_OBJECT_ICONS) as ZambiaEceObjectIconKey[])
  .filter((key) => (ZAMBIA_ECE_OBJECT_ICONS[key] as { initialSound?: ZambiaEceInitialSound }).initialSound !== undefined);
const soundOf = (key: ZambiaEceObjectIconKey) => (ZAMBIA_ECE_OBJECT_ICONS[key] as { initialSound?: ZambiaEceInitialSound }).initialSound;

function practiceTask(task: ZambiaEceTask, record: ZambiaEceCatalogueRecord, random: Random, pageId: string): ZambiaEceTask {
  const limits = record.limits;
  // Counts must fit both the pictures that can be drawn and the numerals that can be written.
  const low = Math.max(limits.picture.min, limits.written.min, 1);
  const high = Math.min(limits.picture.max, limits.written.max);
  switch (task.kind) {
    case 'count-and-circle': {
      const icons = choose(random, PICTURES, task.groups.length, task.groups.map((group) => group.iconKey));
      const counts = choose(random, Array.from({ length: Math.max(0, high - low + 1) }, (_, index) => low + index), task.groups.length, task.groups.map((group) => group.shownCount));
      return { ...task, groups: task.groups.map((group, index) => {
        const shownCount = counts[index] ?? group.shownCount;
        return { sceneGroupId: `${pageId}-${index + 1}`, iconKey: icons[index] ?? group.iconKey, shownCount, correctNumeral: shownCount,
          choices: choicesFor(random, shownCount, group.choices.length, Math.max(limits.written.min, 0), limits.written.max) };
      }) };
    }
    case 'match-left-to-right': {
      const pairs = task.pairs.length;
      const pictureMatch = task.pairs.every((pair) => 'iconKey' in pair.left);
      const ids = Array.from({ length: pairs }, (_, index) => `${pageId}-${index + 1}`);
      let rightOrder = shuffle(random, ids);
      if (rightOrder.every((id, index) => id === ids[index])) rightOrder = [...ids.slice(1), ids[0]!];
      if (pictureMatch) {
        const icons = choose(random, PICTURES, pairs, task.pairs.map((pair) => pair.right.iconKey));
        return { ...task, pairs: icons.map((iconKey, index) => ({ pairId: ids[index]!, left: { iconKey }, right: { iconKey, shownCount: 1 } })), rightOrder };
      }
      const icon = pick(random, PICTURES);
      const numerals = choose(random, Array.from({ length: Math.max(0, high - low + 1) }, (_, index) => low + index), pairs);
      return { ...task, pairs: numerals.map((numeral, index) => ({ pairId: ids[index]!, left: { numeral }, right: { iconKey: icon, shownCount: numeral } })), rightOrder };
    }
    case 'picture-operation': {
      const maxSum = limits.operations?.maxSum ?? limits.picture.max;
      const maxDifference = limits.operations?.maxDifference ?? limits.picture.max;
      return { ...task, rows: task.rows.map((row, index) => {
        const iconKey = pick(random, PICTURES);
        if (row.operation === 'add') {
          const total = between(random, 2, Math.min(maxSum, limits.written.max));
          const changeCount = between(random, 1, total - 1);
          return { ...row, id: `${pageId}-${index + 1}`, iconKey, startCount: total - changeCount, changeCount, correctNumeral: total,
            choices: choicesFor(random, total, row.choices.length, Math.max(limits.written.min, 0), limits.written.max) };
        }
        const left = between(random, 1, Math.min(maxDifference, limits.written.max));
        const changeCount = between(random, 1, Math.max(1, Math.min(limits.picture.max - left, 5)));
        return { ...row, id: `${pageId}-${index + 1}`, iconKey, startCount: left + changeCount, changeCount, correctNumeral: left,
          choices: choicesFor(random, left, row.choices.length, Math.max(limits.written.min, 0), limits.written.max) };
      }) };
    }
    case 'trace-number': return { ...task, numerals: shuffle(random, task.numerals).filter(isZambiaEceTraceNumeral) };
    case 'trace-shape': return { ...task, shapes: shuffle(random, task.shapes) };
    case 'trace-pattern': return { ...task, rows: task.rows.map((row) => row.fromIcon && row.toIcon
      ? { ...row, ...(([fromIcon, toIcon]) => ({ fromIcon: fromIcon!, toIcon: toIcon! }))(choose(random, PICTURES, 2, [row.fromIcon, row.toIcon])) } : row) };
    case 'initial-sound': return { ...task, rows: task.rows.map((row, index) => {
      const target = pick(random, choose(random, SOUNDED.filter((key) => soundOf(key) === row.letter), 3, row.pictures));
      const others = choose(random, SOUNDED.filter((key) => soundOf(key) !== row.letter), 2, row.pictures);
      return { ...row, id: `${pageId}-${index + 1}`, pictures: shuffle(random, [target, ...others]) };
    }) };
    case 'circle-pictures': return { ...task, rows: task.rows.map((row, index) => {
      const rule: { size?: 'big' | 'small'; yes?: readonly ZambiaEceObjectIconKey[]; no?: readonly ZambiaEceObjectIconKey[] } = ZAMBIA_ECE_CIRCLE_RULES[row.rule];
      const count = row.pictures.length;
      if (rule.size) {
        const iconKey = pick(random, PICTURES);
        const other = rule.size === 'big' ? 'small' : 'big';
        const target = between(random, 0, count - 1);
        return { ...row, id: `${pageId}-${index + 1}`, pictures: Array.from({ length: count }, (_, picture) => ({ iconKey, size: picture === target ? rule.size! : other })) };
      }
      const old = row.pictures.map((picture) => picture.iconKey);
      const yes = rule.yes ?? [], no = rule.no ?? [];
      const fits = Math.min(yes.length, Math.max(1, Math.min(count - 1, row.pictures.filter((picture) => yes.includes(picture.iconKey)).length)));
      const chosen = [...choose(random, yes, fits, old), ...choose(random, no, count - fits, old)];
      return { ...row, id: `${pageId}-${index + 1}`, pictures: shuffle(random, chosen).map((iconKey) => ({ iconKey })) };
    }) };
    default: { const exhaustive: never = task; return exhaustive; }
  }
}

/**
 * A new practice page for the pack, checked with the pack checks. Returns the pack with the page added, or
 * an error message (no picture sheet, the page limit reached, or a page that failed a check).
 */
export function addZambiaEcePracticePage(pack: ZambiaEcePack, record: ZambiaEceCatalogueRecord, use: ZambiaEcePracticePage['use'], seed: number):
  { pack: ZambiaEcePack } | { error: string } {
  const pages = pack.learnerSheet.practicePages ?? [];
  if (pack.learnerSheet.tasks.length === 0) return { error: 'This activity is done by speaking and doing, so it has no picture sheet to practise.' };
  if (pages.length >= ZAMBIA_ECE_MAX_PRACTICE_PAGES) return { error: `A pack can have up to ${ZAMBIA_ECE_MAX_PRACTICE_PAGES} practice pages. Remove one to add another.` };
  const random = seeded(seed);
  const id = `practice-${Math.max(0, ...pages.map((page) => Number(page.id.slice(9)))) + 1}`;
  const page: ZambiaEcePracticePage = { id, use, tasks: pack.learnerSheet.tasks.map((task) => ({ ...practiceTask(task, record, random, id), id: `${id}-${task.id}`.slice(0, 60) })) };
  const next: ZambiaEcePack = { ...pack, learnerSheet: { ...pack.learnerSheet, practicePages: [...pages, page] } };
  const problem = checkZambiaEcePack(next, record).find((item) => item.path.startsWith('pack.learnerSheet.practicePages'));
  return problem ? { error: `The new practice page failed a check (${problem.message}). Try again.` } : { pack: next };
}
