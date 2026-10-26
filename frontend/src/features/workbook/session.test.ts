import { describe, expect, it } from 'vitest';
import { sessionReducer, type ReviewSession } from './session.ts';
import { makeWorkbook } from './workbook-fixture.test-data.ts';

describe('workbook session', () => {
  it('replaces one activity, keeps other edits, and can undo the replacement', () => {
    const workbook = makeWorkbook();
    const original = workbook.activities[0];
    const second = workbook.activities[1];
    if (!original || !second) throw new Error('The fixture needs two activities.');
    const edited = { ...original, title: 'My careful wording' };
    const ready: ReviewSession = { phase: 'reviewing', workbook, editedIds: [], reviewed: true, dirty: false, undo: null };
    const afterEdit = sessionReducer(ready, { type: 'edit', activity: edited });
    const afterReplace = sessionReducer(afterEdit, { type: 'replace', targetId: second.id, activity: { ...second, title: 'A new story' } });
    expect(afterReplace).toMatchObject({ reviewed: false, workbook: { activities: [edited, expect.objectContaining({ title: 'A new story' })] } });
    const afterUndo = sessionReducer(afterReplace, { type: 'undo' });
    expect(afterUndo).toMatchObject({ workbook: { activities: [edited, second] }, editedIds: [edited.id] });
  });
  it('retains the last reviewed draft when a generation fails or is cancelled', () => {
    const ready: ReviewSession = { phase: 'reviewing', workbook: makeWorkbook(), editedIds: [], reviewed: true, dirty: false, undo: null };
    const generating = sessionReducer(ready, { type: 'generate' });
    expect(sessionReducer(generating, { type: 'failed', message: 'Offline' })).toMatchObject({ phase: 'failed', kept: ready });
    expect(sessionReducer(generating, { type: 'cancel' })).toEqual(ready);
  });
});
