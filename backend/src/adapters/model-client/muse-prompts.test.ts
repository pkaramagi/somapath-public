import { describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../config.ts';
import { createMetaModelClient } from './meta-model-client.ts';
import { acceptPaperItems, acceptReviewIssues, paperMessages, type OutcomeCandidate } from './muse-prompts.ts';
import { ModelClientError } from './model-client.ts';

const candidates: OutcomeCandidate[] = [
  { id: 'UG-LS-MATH-2019-S2-T3-SET-E', grade: 'Senior 2', topic: 'Set theory', label: 'Solve problems with Venn diagrams', text: 'apply sets in practical situations using two and three sets. (u, s, v/a)' },
  { id: 'UG-LS-MATH-2019-S2-T3-LA-C', grade: 'Senior 2', topic: 'Length and area', label: 'Use Pythagoras’ theorem', text: 'apply Pythagoras’ theorem to right angled and isosceles triangles. (u s)' },
];
const config = loadConfig({ MODEL_PROVIDER: 'meta', MODEL_API_KEY: 'test-key-never-live' }).model;
const completion = (content: unknown) => new Response(JSON.stringify({ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(content) } }] }));

describe('Muse past-paper reading', () => {
  it('only accepts catalogue outcome IDs and turns "none" into no match', () => {
    const items = acceptPaperItems({ items: [
      { label: '1', summary: 'A survey of 40 learners and two clubs.', outcomeId: 'UG-LS-MATH-2019-S2-T3-SET-E', confidence: 'high', reason: 'Two-set Venn problem.' },
      { label: '2', summary: 'Find the volume of a cone.', outcomeId: 'none', confidence: 'low', reason: 'No candidate covers cones.' },
    ] }, candidates);
    expect(items.map((item) => item.outcomeId)).toEqual(['UG-LS-MATH-2019-S2-T3-SET-E', null]);
    expect(() => acceptPaperItems({ items: [{ label: '1', summary: 's', outcomeId: 'UG-INVENTED-001', confidence: 'high', reason: 'r' }] }, candidates)).toThrow();
  });

  it('sends the page as an image or PDF part with the candidate list, and keeps the key out of the body', async () => {
    const image = paperMessages({ file: { name: 'paper.jpg', mediaType: 'image/jpeg', data: 'aGVsbG8gd29ybGQh' }, candidates });
    expect(JSON.stringify(image)).toContain('"type":"image_url"');
    expect(JSON.stringify(image)).toContain('UG-LS-MATH-2019-S2-T3-LA-C');
    const pdf = paperMessages({ file: { name: 'mock exam.pdf', mediaType: 'application/pdf', data: 'aGVsbG8gd29ybGQh' }, candidates });
    expect(JSON.stringify(pdf)).toContain('"type":"file"');
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion({ items: [{ label: '1', summary: 'Venn problem.', outcomeId: 'UG-LS-MATH-2019-S2-T3-SET-E', confidence: 'high', reason: 'Two sets.' }] }));
    const result = await createMetaModelClient(config, { fetch }).analysePaper({ file: { name: 'p.png', mediaType: 'image/png', data: 'aGVsbG8gd29ybGQh' }, candidates });
    expect(result).toMatchObject({ provider: 'meta', demo: false, items: [{ outcomeId: 'UG-LS-MATH-2019-S2-T3-SET-E' }] });
    const body = String(fetch.mock.calls[0]?.[1]?.body);
    expect(body).not.toContain('test-key-never-live');
    expect(JSON.parse(body)).toMatchObject({ reasoning_effort: 'low', response_format: { type: 'json_schema', json_schema: { name: 'paper_outcomes' } } });
  });

  it('rejects a reply that names an outcome outside the list', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(completion({ items: [{ label: '1', summary: 's', outcomeId: 'UG-MADE-UP', confidence: 'high', reason: 'r' }] }));
    await expect(createMetaModelClient(config, { fetch }).analysePaper({ file: { name: 'p.png', mediaType: 'image/png', data: 'aGVsbG8gd29ybGQh' }, candidates })).rejects.toBeInstanceOf(ModelClientError);
  });
});

describe('Muse wording review', () => {
  const request = { grade: 'Senior 2', passages: [{ id: 'guided-q1', text: 'Akello buys 3 bags of maize for 45,000 shillings in Gulu. How much is one bag?' }] };
  it('keeps issues whose quote is in the passage and whose suggestion keeps its numbers', () => {
    const issues = acceptReviewIssues({ issues: [
      { passageId: 'guided-q1', type: 'unclear', quote: 'How much is one bag?', suggestion: 'What is the price of one bag?', explanation: 'Names the quantity.' },
      { passageId: 'guided-q1', type: 'grammar', quote: 'buys 4 bags', suggestion: 'bought 4 bags', explanation: 'Quote not in the text.' },
      { passageId: 'guided-q1', type: 'vocabulary', quote: '3 bags of maize', suggestion: 'three bags of maize', explanation: 'Changes the number to a word.' },
      { passageId: 'other', type: 'unclear', quote: 'Akello', suggestion: 'Akello', explanation: 'Unknown passage.' },
    ] }, request);
    expect(issues.map((issue) => issue.quote)).toEqual(['How much is one bag?']);
  });
});
