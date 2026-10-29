import { describe, expect, it } from 'vitest';
import { sessionReducer, type ReviewSession } from './session.ts';
import { makeWorkbook } from './workbook-fixture.test-data.ts';

function ready(reviewed = true): ReviewSession {
  const workbook = makeWorkbook();
  return { phase: 'reviewing', workbook, original: workbook, editedIds: [], checkedIds: [], reviewed, reviewCleared: false, dirty: false, undo: null };
}

describe('workbook session', () => {
  it('ticks a checked part, and clears the tick when that part changes', () => {
    const start = ready(false);
    const [first, second] = start.workbook.activities;
    if (!first || !second) throw new Error('Missing activities.');
    let state = sessionReducer(sessionReducer(start, { type: 'check', activityId: first.id, checked: true }), { type: 'check', activityId: second.id, checked: true });
    expect(state.phase === 'reviewing' && state.checkedIds).toEqual([first.id, second.id]);
    state = sessionReducer(state, { type: 'edit', activity: { ...first, title: `${first.title} (edited)` } });
    expect(state.phase === 'reviewing' && state.checkedIds).toEqual([second.id]);
    state = sessionReducer(state, { type: 'check', activityId: second.id, checked: false });
    expect(state.phase === 'reviewing' && state.checkedIds).toEqual([]);
  });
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

  it('swaps in Muse wording when it arrives, but keeps a card the teacher edited meanwhile', () => {
    const start: ReviewSession = { ...ready(false), muse: { status: 'writing' } };
    const guided = start.workbook.activities.find((activity) => activity.id === 'guided');
    if (!guided) throw new Error('Missing guided fixture.');
    const edited = sessionReducer(start, { type: 'edit', activity: { ...guided, instructions: 'My own instructions.' } });
    const fromMuse = { ...start.workbook, museItems: ['extended-1'], activities: start.workbook.activities.map((activity) =>
      activity.id === 'guided' ? { ...activity, instructions: 'Muse instructions.' } : activity.id === 'extended-1' ? { ...activity, title: 'A Muse situation' } : activity) };
    const upgraded = sessionReducer(edited, { type: 'upgraded', workbook: fromMuse });
    if (upgraded.phase !== 'reviewing') throw new Error('Expected a review.');
    expect(upgraded.workbook.activities.find((activity) => activity.id === 'guided')?.instructions).toBe('My own instructions.');
    expect(upgraded.workbook.activities.find((activity) => activity.id === 'extended-1')?.title).toBe('A Muse situation');
    expect(upgraded.workbook.museItems).toEqual(['extended-1']);
    expect(upgraded.editedIds).toEqual(['guided']);
    expect(upgraded.muse).toEqual({ status: 'done', kept: 0, authored: 1 });
    expect(upgraded.reviewed).toBe(false);
    // A late Muse result never touches a session that has moved on to a new generation.
    expect(sessionReducer({ phase: 'generating', kept: upgraded }, { type: 'museFailed', message: 'late' })).toEqual({ phase: 'generating', kept: upgraded });
  });

});

it('moves only within A/B, clears the section tick and review, and Undo restores order', () => {
  const start = ready();
  start.checkedIds = ['guided', 'short'];
  const activity = start.workbook.activities[1];
  if (!activity) throw new Error('Missing short section');
  const moved = sessionReducer(start, { type: 'moveQuestion', activityId: activity.id, questionId: activity.questions[1]?.id ?? '', direction: -1 });
  expect(moved).toMatchObject({ reviewed: false, checkedIds: ['guided'], dirty: true, editedIds: ['short'] });
  expect(moved.phase === 'reviewing' && moved.workbook.activities[1]?.questions.map((question) => question.id)).toEqual([...activity.questions].reverse().map((question) => question.id));
  expect(sessionReducer(moved, { type: 'undo' })).toMatchObject({ workbook: start.workbook, editedIds: [] });
  expect(sessionReducer(start, { type: 'moveQuestion', activityId: activity.id, questionId: activity.questions[0]?.id ?? '', direction: -1 })).toBe(start);
  expect(sessionReducer(start, { type: 'moveQuestion', activityId: 'extended-1', questionId: 'extended-1-b', direction: -1 })).toBe(start);
});

it('keeps mixed-host section provenance through replacement and Undo in both directions', () => {
  for (const [originalModel, replacementModel] of [['muse-spark-1.3', 'meta-models/muse-spark-open-1026'], ['meta-models/muse-spark-open-1026', 'muse-spark-1.3']]) {
    const start = ready();
    start.workbook = { ...start.workbook, model: originalModel, preparedPassages: ['short-q1'], activities: start.workbook.activities.map((activity) => ({ ...activity, model: originalModel })) };
    const short = start.workbook.activities[1];
    if (!short) throw new Error('Missing fixture section');
    const next = sessionReducer(start, { type: 'replace', activity: { ...short, model: replacementModel }, preparedPassages: ['short-q2'] });
    expect(next.phase === 'reviewing' && next.workbook.activities.map((activity) => activity.model)).toEqual([originalModel, replacementModel, originalModel]);
    const restored = sessionReducer(next, { type: 'undo' });
    expect(restored.phase === 'reviewing' && restored.workbook).toEqual(start.workbook);
  }
});

it('removes the Section A story picture when a move changes the first question, and Undo brings it back', () => {
  const start = ready();
  const guided = start.workbook.activities[0];
  if (!guided || guided.section !== 'guided' || guided.questions.length < 2) throw new Error('Expected a guided section with two questions');
  const picture = { marker: 'checked picture' } as unknown as NonNullable<typeof guided.picture>;
  start.workbook = { ...start.workbook, activities: start.workbook.activities.map((activity) => activity.id === guided.id ? { ...activity, picture } : activity) };
  const moved = sessionReducer(start, { type: 'moveQuestion', activityId: guided.id, questionId: guided.questions[1]?.id ?? '', direction: -1 });
  expect(moved.phase === 'reviewing' && moved.workbook.activities[0]?.picture).toBeUndefined();
  const undone = sessionReducer(moved, { type: 'undo' });
  expect(undone.phase === 'reviewing' && undone.workbook.activities[0]?.picture).toBe(picture);
});
