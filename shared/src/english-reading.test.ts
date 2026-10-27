import { describe, expect, it } from 'vitest';
import { miniPassageProblem, passageQuestionProblem, quotedFrom, readingProblem, sentenceProblem, summaryProblem, wordCount } from './english.ts';

const passage = 'Every Saturday, Akello sells tomatoes at Lira market. She wakes up at five o\'clock and walks to the market with her basket. By noon, most of her tomatoes are sold, and she buys salt and soap before going home.';

describe('English reading checks', () => {
  it('finds evidence quoted word for word, ignoring case, spacing and curly quotes', () => {
    expect(quotedFrom(passage, 'she wakes up at five o’clock')).toBe(true);
    expect(quotedFrom(passage, '“most of her tomatoes are sold,”')).toBe(true);
    expect(quotedFrom(passage, 'she wakes up at six o\'clock')).toBe(false);
  });

  it('accepts a literal question answered from the passage, with its evidence', () => {
    expect(passageQuestionProblem(passage, { question: 'What time does Akello wake up?', type: 'literal', answer: 'Akello wakes up at five o\'clock in the morning.', evidence: 'She wakes up at five o\'clock' })).toBeNull();
  });

  it.each([
    ['evidence that is not in the passage', { question: 'Where does Akello sell?', type: 'literal' as const, answer: 'At Lira market.', evidence: 'she sells at Gulu market' }, 'the evidence is not quoted word for word from the passage'],
    ['a vocabulary word that is not in the passage', { question: 'What does "bargain" mean in the passage?', type: 'vocabulary' as const, answer: 'To agree a price.', evidence: 'sells tomatoes at Lira market' }, 'a vocabulary question must quote a word or phrase that is in the passage'],
    ['a literal answer not taken from the passage', { question: 'What does Akello buy?', type: 'literal' as const, answer: 'Sugar, rice and paraffin.', evidence: 'she buys salt and soap' }, 'a literal answer is not found in the passage'],
  ])('refuses %s', (_name, item, rule) => {
    expect(passageQuestionProblem(passage, item)).toBe(rule);
  });

  it('checks the length of a short passage and of a full passage for the class', () => {
    expect(wordCount(passage)).toBeGreaterThanOrEqual(25);
    expect(miniPassageProblem({ passage, question: { question: 'What does Akello buy before going home?', type: 'literal', answer: 'Akello buys salt and soap before going home.', evidence: 'she buys salt and soap' } })).toBeNull();
    expect(readingProblem('Senior 1', { title: 'Market day', passage, questions: [] })).toMatch(/^the passage must be 150–320 words/);
  });

  it('requires summary points to be quoted from the source and a sensible word target', () => {
    const source = Array.from({ length: 8 }, (_, i) => `Point number ${i + 1} explains why clean water matters to families in the village and the school.`).join(' ').repeat(2);
    const points = Array.from({ length: 6 }, (_, i) => ({ point: `Reason ${i + 1}`, evidence: `Point number ${i + 1} explains why clean water` }));
    const task = { situation: 'You are the health prefect. You will brief the parents at the meeting.', source, task: 'Summarise why clean water matters.', words: 100, points };
    expect(summaryProblem('Senior 2', task)).toBeNull();
    expect(summaryProblem('Senior 2', { ...task, points: [...points.slice(0, 5), { point: 'Made up', evidence: 'water is sold in bottles' }] })).toBe('a key point is not supported by words quoted from the source');
    expect(summaryProblem('Senior 2', { ...task, words: 200 })).toBe('the summary target must be 60–160 words');
  });

  it('accepts only full, correctly punctuated sentences as answers', () => {
    expect(sentenceProblem('Every rider must have a helmet and water.')).toBeNull();
    expect(sentenceProblem('It can leave a person tired, with nothing to be proud of.')).toBeNull();
    expect(sentenceProblem('A helmet and water.')).toBe('an answer has no verb, so it is not a full sentence');
    expect(sentenceProblem('Every Friday.')).toBe('an answer is too short to be a full sentence');
    expect(sentenceProblem('A basket of new millet from the farm.')).toBe('an answer has no verb, so it is not a full sentence');
    expect(sentenceProblem('every rider must have a helmet.')).toBe('an answer does not start with a capital letter');
    expect(sentenceProblem('Every rider must have a helmet')).toBe('an answer does not end with a full stop, question mark or exclamation mark');
    expect(sentenceProblem('The rider stopped at the stage because.')).toBe('an answer is an unfinished sentence');
  });
});
