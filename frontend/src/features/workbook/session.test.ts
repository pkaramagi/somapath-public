import { describe, expect, it } from 'vitest';
import { sessionReducer, type ReviewSession } from './session.ts';
import { makeWorkbook } from './workbook-fixture.test-data.ts';

function ready(reviewed = true): ReviewSession {
  const workbook = makeWorkbook();
  return { phase: 'reviewing', workbook, original: workbook, editedIds: [], reviewed, reviewCleared: false, dirty: false, undo: null };
}

describe('workbook session', () => {
  it('replaces one activity, keeps other edits, and can undo the replacement', () => {
    const start = ready();
    const [guided, short] = start.workbook.activities;
    if (!guided || !short) throw new Error('The fixture needs two activities.');
    const edited = { ...guided, instructions: 'My careful wording' };
    const afterEdit = sessionReducer(start, { type: 'edit', activity: edited });
    const afterReplace = sessionReducer(afterEdit, { type: 'replace', activity: { ...short, instructions: 'A new version' } });
    expect(afterReplace).toMatchObject({ reviewed: false, editedIds: ['guided'], workbook: { activities: [edited, expect.objectContaining({ instructions: 'A new version' }), expect.anything()] } });
    const afterUndo = sessionReducer(afterReplace, { type: 'undo' });
    expect(afterUndo).toMatchObject({ workbook: { activities: [edited, short, expect.anything()] }, editedIds: ['guided'], undo: null });
  });

  it('says when an edit clears an earlier review, and restores the original activity on request', () => {
    const start = ready(true);
    const guided = start.workbook.activities[0];
    if (!guided) throw new Error('Missing activity.');
    const edited = sessionReducer(start, { type: 'edit', activity: { ...guided, instructions: 'Changed' } });
    expect(edited).toMatchObject({ reviewed: false, reviewCleared: true, editedIds: ['guided'] });
    const restored = sessionReducer(edited, { type: 'revert', activityId: 'guided' });
    expect(restored).toMatchObject({ editedIds: [], workbook: { activities: [guided, expect.anything(), expect.anything()] } });
    expect(sessionReducer(restored, { type: 'review', reviewed: true })).toMatchObject({ reviewed: true, reviewCleared: false });
  });

  it('retains the last draft when a generation fails or is cancelled', () => {
    const start = ready();
    const generating = sessionReducer(start, { type: 'generate' });
    expect(sessionReducer(generating, { type: 'failed', error: new Error('Offline') })).toMatchObject({ phase: 'failed', kept: start });
    expect(sessionReducer(generating, { type: 'cancel' })).toEqual(start);
  });
});
