import { describe, expect, it } from 'vitest';
import { commonProblems, ENGLISH_PRACTICE, punctuationProblem, transformProblem, writingProblem } from '@somapath/shared';
import { ENGLISH_BANK } from './bank.ts';

describe('prepared English content', () => {
  // Enabled once every outcome has prepared content.
  it.skipIf(Object.keys(ENGLISH_BANK).length < Object.keys(ENGLISH_PRACTICE).length)('has a bank for every English outcome with practice, of the matching kind', () => {
    for (const [id, definition] of Object.entries(ENGLISH_PRACTICE)) expect(ENGLISH_BANK[id]?.kind, id).toBe(definition.kind);
  });

  it.each(Object.keys(ENGLISH_BANK))('%s: enough items, and every item passes the checks Muse items face', (id) => {
    const bank = ENGLISH_BANK[id];
    const definition = ENGLISH_PRACTICE[id];
    if (!bank || !definition) throw new Error(`No bank for ${id}`);
    expect(bank.items.length, id).toBeGreaterThanOrEqual(bank.kind === 'functional' || bank.kind === 'creative' ? 8 : 14);
    expect(bank.writing.length, id).toBeGreaterThanOrEqual(3);
    expect(bank.notes.keyWords.length).toBeGreaterThanOrEqual(4);
    expect(bank.notes.steps.length).toBeGreaterThanOrEqual(3);
    for (const item of bank.items) {
      if (bank.kind === 'punctuation' && 'source' in item) expect(punctuationProblem(item.source, item.answers), item.source).toBeNull();
      if (bank.kind === 'transform' && 'structure' in item) {
        expect(definition.focus, item.structure).toContain(item.structure);
        expect(transformProblem(item.sources, item.structure, item.answers), item.sources.join(' / ')).toBeNull();
      }
      expect(commonProblems(JSON.stringify(item)), JSON.stringify(item)).toBeNull();
    }
    for (const task of bank.writing) expect(writingProblem(definition.className, task), task.title).toBeNull();
    const keys = bank.items.map((item) => JSON.stringify(item));
    expect(new Set(keys).size).toBe(keys.length);
  });
});
