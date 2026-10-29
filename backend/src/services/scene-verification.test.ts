import { describe, expect, it } from 'vitest';
import { sceneRefusal } from './scene-verification.ts';
import { fixtureBoxes } from '../adapters/image-client/scene-fixture.test-data.ts';
describe('scene acceptance', () => {
  it('accepts only the exact count with confident separated objects and no people/text', () => {
    expect(sceneRefusal(5, fixtureBoxes(5), [], [])).toBeNull();
  });
  it.each([4, 6])('refuses a count of %s when five are required', (n) => { expect(sceneRefusal(5, fixtureBoxes(n), [], [])).toContain('required'); });
  it('refuses low confidence, including just below the threshold', () => {
    expect(sceneRefusal(1, [{ ...fixtureBoxes(1)[0]!, confidence: 0.4999 }], [], [])).toContain('confident');
    expect(sceneRefusal(1, [{ ...fixtureBoxes(1)[0]!, confidence: 0.5 }], [], [])).toBeNull();
  });
  it('refuses overlaps measured against the smaller box', () => {
    const boxes = fixtureBoxes(2);
    expect(sceneRefusal(2, [boxes[0]!, { ...boxes[0]!, x2: 45 }], [], [])).toContain('overlap');
  });
  it('allows exactly 20 percent overlap but refuses more', () => {
    const base = { ...fixtureBoxes(1)[0]!, x1: 0, y1: 0, x2: 9, y2: 9 };
    expect(sceneRefusal(2, [base, { ...base, x1: 8, x2: 17 }], [], [])).toBeNull();
    expect(sceneRefusal(2, [base, { ...base, x1: 7, x2: 16 }], [], [])).toContain('overlap');
  });
  it('refuses even low-confidence people or text', () => {
    expect(sceneRefusal(1, fixtureBoxes(1), [{ ...fixtureBoxes(1)[0]!, confidence: 0.1 }], [])).toContain('person');
    expect(sceneRefusal(1, fixtureBoxes(1), [], fixtureBoxes(1))).toContain('text');
  });
});
