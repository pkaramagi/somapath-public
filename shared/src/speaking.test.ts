import { describe, expect, it } from 'vitest';
import { SpeakingItemSchema, speakingProblem, type SpeakingItem } from './speaking.ts';
import { speakingFixture } from './speaking-fixture.test-data.ts';
import { ENGLISH_SPEAKING_OUTCOMES, REVIEWED_SPEAKING_OUTCOME_IDS } from './english-speaking-outcomes.ts';
import { isPracticeObjective } from './english.ts';
describe('speaking checks', () => {
  it.each([4, 5, 6])('accepts %i clearly fake cards', (count) => {
    expect(speakingProblem(speakingFixture(count))).toBeNull();
  });
  it('accepts command prompts whose verb is not in the verb list', () => {
    const item = speakingFixture(); item.cards[0]!.prompts = ['Greet the seller politely.', 'Offer a lower price for the beans.', 'Thank the seller before you leave.'];
    expect(speakingProblem(item)).toBeNull();
  });
  it('accepts situations whose verb follows a subject pronoun', () => {
    const item = speakingFixture(); item.cards[0]!.situation = 'You sell fruit at a busy stall. You instruct your partner in order.';
    expect(speakingProblem(item)).toBeNull();
  });
  it('accepts a single place name and English in a situation', () => {
    const item = speakingFixture(); item.cards[0]!.situation = 'You sell tomatoes at Gulu market. A visitor speaks only English.';
    expect(speakingProblem(item)).toBeNull();
  });
  it('offers only reviewed speaking outcomes', () => {
    expect(Object.keys(ENGLISH_SPEAKING_OUTCOMES)).toHaveLength(69);
    for (const id of REVIEWED_SPEAKING_OUTCOME_IDS) expect(ENGLISH_SPEAKING_OUTCOMES[id]).toBeDefined();
    for (const id of Object.keys(ENGLISH_SPEAKING_OUTCOMES)) expect(isPracticeObjective(id)).toBe(REVIEWED_SPEAKING_OUTCOME_IDS.includes(id));
  });
  it.each([
    ['duplicate roles', (x: SpeakingItem) => { x.cards[1]!.role = ' test role a '; }],
    ['sentence fragment', (x: SpeakingItem) => { x.cards[0]!.prompts[0] = 'At the test place.'; }],
    ['missing capital', (x: SpeakingItem) => { x.cards[0]!.prompts[0] = 'what is the test question?'; }],
    ['missing full stop', (x: SpeakingItem) => { x.cards[0]!.situation = 'This is a test situation'; }],
    ['three sentences', (x: SpeakingItem) => { x.cards[0]!.situation = 'This is a test. This is a test. This is a test.'; }],
    ['one-word phrase', (x: SpeakingItem) => { x.cards[0]!.phrases[0] = 'Test'; }],
    ['long phrase', (x: SpeakingItem) => { x.cards[0]!.phrases[0] = 'Test one two three four five six seven eight'; }],
    ['American spelling', (x: SpeakingItem) => { x.cards[0]!.prompts[0] = 'What is the test color?'; }],
    ['URL', (x: SpeakingItem) => { x.cards[0]!.phrases[0] = 'Test https://example.com'; }],
    ['real name', (x: SpeakingItem) => { x.cards[0]!.role = 'Barack Obama'; }],
    ['full name in a prompt', (x: SpeakingItem) => { x.cards[0]!.situation = 'You meet Barack Obama at the gate.'; }],
    ['personal question', (x: SpeakingItem) => { x.cards[0]!.prompts[0] = 'Where do you live?'; }],
    ['learner contact', (x: SpeakingItem) => { x.cards[0]!.prompts[0] = 'What is your phone number?'; }],
    ['teacher URL', (x: SpeakingItem) => { x.listenFor[0] = 'Test https://example.com'; }],
  ])('rejects %s', (_, change) => { const item = speakingFixture(); change(item); expect(speakingProblem(item)).not.toBeNull(); });
  it('permits the indirect non-personal partner prompt', () => {
    const item = speakingFixture(); item.cards[0]!.prompts[0] = 'Ask your partner about a place they like.';
    expect(speakingProblem(item)).toBeNull();
  });
  it('accepts two complete situation sentences and phrase word/count boundaries', () => {
    const item = speakingFixture();
    item.cards[0]!.situation = 'This is a test situation. This is another test situation.';
    item.cards[0]!.phrases = ['Test one', 'Test one two three four five six seven'];
    expect(speakingProblem(item)).toBeNull();
    item.cards[0]!.situation = 'This is a test.';
    item.cards[0]!.phrases = Array(5).fill('Test phrase');
    expect(speakingProblem(item)).toBeNull();
  });
  it('rejects excessive print density without shrinking the 12pt type', () => {
    const item = speakingFixture();
    item.cards[0]!.situation = 'This is a test situation with many test words and more test words and more test words and more test words and more test words.';
    item.cards[0]!.prompts = Array(3).fill('This is a test prompt with more test words and more test words and test words.');
    item.cards[0]!.phrases = Array(5).fill('Test one two three four five six seven');
    expect(speakingProblem(item)).toContain('too much text');
  });
  it('requires exact counts and a fixed 10-score rubric, rejecting extra fields', () => {
    const item = speakingFixture();
    for (const raw of [{ ...item, cards: item.cards.slice(0, 3) }, { ...item, cards: [...item.cards, item.cards[0]] },
      { ...item, listenFor: ['Test criterion'] }, { ...item, answers: ['Test answer'] },
      { ...item, rubric: item.rubric.map((c) => ({ ...c, marks: 10 })) },
      { ...item, cards: item.cards.map((c) => ({ ...c, role: '' })) },
      { ...item, cards: item.cards.map((c) => ({ ...c, prompts: c.prompts.slice(0, 2) })) },
      { ...item, cards: item.cards.map((c) => ({ ...c, prompts: [...c.prompts, c.prompts[0]] })) },
      { ...item, cards: item.cards.map((c) => ({ ...c, phrases: ['Test phrase'] })) },
      { ...item, cards: item.cards.map((c) => ({ ...c, phrases: Array(6).fill('Test phrase') })) }]) expect(SpeakingItemSchema.safeParse(raw).success).toBe(false);
  });
});
