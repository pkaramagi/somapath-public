/**
 * Deterministic wording checks shared by the generator, the model adapter and the editor.
 * They detect changes; they never rewrite text.
 */

const NUMBER_TOKEN = /[+\-−]?\d[\d,]*(?:\.\d+)?/g;

/** Numbers as written in a passage: "12,000" → 12000, "−3" → -3. Subscript base digits are ignored. */
export function numbersInText(text: string): number[] {
  return (text.match(NUMBER_TOKEN) ?? [])
    .map((token) => Number(token.replace(/,/g, '').replace('−', '-')))
    .filter((value) => Number.isFinite(value));
}

/** Multiset key used to prove that rewording kept every quantity. */
export function quantityKey(text: string): string {
  return (text.match(NUMBER_TOKEN) ?? []).map((token) => token.replace(/,/g, '').replace('−', '-')).sort().join('|');
}

/** A fact is kept if the number still appears, with or without its sign. */
export function missingFacts(text: string, facts: readonly number[]): number[] {
  const present = new Set(numbersInText(text).map((value) => Math.abs(value)));
  return facts.filter((fact) => !present.has(Math.abs(fact)));
}

/**
 * Phrases that tell the learner which method to use. Guided practice may teach a method;
 * short-response and extended items must leave the choice to the learner (NCDC sample items).
 */
const METHOD_HINT = /\b(?:first (?:find|add|work out|multiply|divide|subtract|change|write|convert)|then (?:find|add|subtract|multiply|divide|convert)|use the (?:rule|formula|expression)|formula|make groups of|keep the remainders)\b/i;
export function hasMethodHint(text: string): boolean {
  return METHOD_HINT.test(text);
}
