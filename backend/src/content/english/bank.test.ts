import { describe, expect, it } from 'vitest';
import {
  commonProblems, ENGLISH_PRACTICE, miniPassageProblem, punctuationProblem, readingProblem, summaryProblem, transformProblem, writingProblem,
} from '@somapath/shared';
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
    expect(bank.kind).toBe(definition.kind);
    expect(bank.notes.keyWords.length).toBeGreaterThanOrEqual(4);
    expect(bank.notes.steps.length).toBeGreaterThanOrEqual(3);
    const keys = bank.items.map((item) => JSON.stringify(item));
    expect(new Set(keys).size).toBe(keys.length);
    switch (bank.kind) {
      case 'punctuation':
        expect(bank.items.length).toBeGreaterThanOrEqual(14);
        for (const item of bank.items) expect(punctuationProblem(item.source, item.answers) ?? commonProblems(JSON.stringify(item)), item.source).toBeNull();
        break;
      case 'transform':
        expect(bank.items.length).toBeGreaterThanOrEqual(14);
        for (const item of bank.items) {
          expect(definition.focus, item.structure).toContain(item.structure);
          expect(transformProblem(item.sources, item.structure, item.answers) ?? commonProblems(JSON.stringify(item)), item.sources.join(' / ')).toBeNull();
        }
        break;
      case 'functional': case 'creative':
        expect(bank.items.length).toBeGreaterThanOrEqual(8);
        for (const item of bank.items) expect(commonProblems(JSON.stringify(item)), item.prompt).toBeNull();
        break;
      case 'comprehension': case 'summary':
        expect(bank.items.length).toBeGreaterThanOrEqual(10);
        for (const item of bank.items) expect(miniPassageProblem(item), item.passage.slice(0, 60)).toBeNull();
        break;
    }
    if (bank.kind === 'comprehension') {
      expect(bank.passages.length).toBeGreaterThanOrEqual(3);
      for (const reading of bank.passages) expect(readingProblem(definition.className, reading), reading.title).toBeNull();
    } else if (bank.kind === 'summary') {
      expect(bank.tasks.length).toBeGreaterThanOrEqual(3);
      for (const task of bank.tasks) expect(summaryProblem(definition.className, task), task.title).toBeNull();
    } else {
      expect(bank.writing.length).toBeGreaterThanOrEqual(3);
      for (const task of bank.writing) expect(writingProblem(definition.className, task), task.title).toBeNull();
    }
  });
});
