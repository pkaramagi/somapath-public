// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { workbookCheckReceipt, zambiaCheckReceipt, keptRuleCode } from '@somapath/shared';
import { makeWorkbook } from '../features/workbook/workbook-fixture.test-data.ts';
import { zambiaPackFixture } from '../features/zambia-ece/zambia-ece-fixture.test-data.ts';
import { CheckReceipt } from './CheckReceipt.tsx';
afterEach(cleanup);

describe('teacher check receipt', () => {
  it('labels prepared demo checks without claiming live model work', () => {
    render(<CheckReceipt lines={workbookCheckReceipt(makeWorkbook())} />);
    expect(screen.getByText('Prepared content checked. Muse did not write this demo.')).toBeTruthy();
    const details = screen.getByText('Show details').closest('details');
    expect(details?.open).toBe(false);
    fireEvent.click(screen.getByText('Show details'));
    expect(screen.getByText(/answers calculated by SomaPath/)).toBeTruthy();
    expect(screen.queryByText(/SAM 3.1/)).toBeNull();
  });
  it('shows only recorded Muse checks and mapped refusal reasons, with an edit caveat', () => {
    const workbook = makeWorkbook('meta');
    const first = workbook.activities[0]; if (!first) throw new Error('Missing fixture');
    first.wordingChecks = 1;
    first.preparedReasons = [{ id: first.questions[0]?.id ?? 'guided-q1', code: 'answer_leak' }];
    render(<CheckReceipt lines={workbookCheckReceipt(workbook, true)} />);
    expect(screen.getByText(/1 Muse passages checked/)).toBeTruthy();
    expect(screen.getByText(/story gave away an answer/)).toBeTruthy();
    expect(screen.getByText(/Your changes need a fresh check/)).toBeTruthy();
    expect(screen.queryByText(/SAM 3.1/)).toBeNull();
  });
  it('shows Zambia count checks and only adds a SAM line when Job 23 evidence is present', () => {
    const pack = zambiaPackFixture();
    expect(zambiaCheckReceipt(pack).join(' ')).toContain('Counts, choices and pictures checked against the syllabus limits.');
    expect(zambiaCheckReceipt(pack).join(' ')).not.toContain('SAM 3.1');
    const picture = { origin: 'muse' as const, promptVersion: 'zambia_ece_picture_v1' as const, imageModel: 'muse-image-1.0' as const, segmentModel: 'sam-3.1' as const,
      requiredCount: 5, samCount: 5, confidences: [0.9, 0.9, 0.9, 0.9, 0.9], attempts: 1, durationMs: 15000, mime: 'image/png' as const,
      data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', width: 1, height: 1, signature: 'a'.repeat(64) };
    const withPicture = { ...pack, parentTakeHome: { ...pack.parentTakeHome, colouring: { iconKey: 'mango-outline' as const, count: 5 }, picture } };
    expect(zambiaCheckReceipt(withPicture).join(' ')).toContain("SAM 3.1 counted 5 mangoes in Muse Image's picture.");
    expect(zambiaCheckReceipt({ ...withPicture, parentTakeHome: { ...withPicture.parentTakeHome, picture: { ...picture, samCount: 4 } } }).join(' ')).not.toContain('SAM 3.1');
  });
  it('maps known rules and keeps an honest generic explanation for unfamiliar rules', () => {
    expect(keptRuleCode('the situation states the answer to a part')).toBe('answer_leak');
    expect(keptRuleCode('added or lost a number')).toBe('quantity');
    expect(keptRuleCode('FAKE unknown rule')).toBe('wording_rule');
  });
});
