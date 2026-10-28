import { describe, expect, it } from 'vitest';
import { syllabusKinds } from './syllabus-kinds.ts';

describe('syllabus kinds', () => {
  it('names the letters the syllabus puts after each outcome', () => {
    expect(syllabusKinds('convert numbers from one base to another. (u)')).toEqual({ text: 'convert numbers from one base to another.', kinds: [{ code: 'u', label: 'Understanding' }] });
    expect(syllabusKinds('manipulate numbers in different bases with respect to all four operations. (u s)').kinds.map((kind) => kind.label)).toEqual(['Understanding', 'Skills']);
    expect(syllabusKinds('work out and use divisibility tests of some numbers. (k, u, s, v/a)').kinds.map((kind) => kind.label)).toEqual(['Knowledge', 'Understanding', 'Skills', 'Values and attitudes']);
    expect(syllabusKinds('debate a topic arising from their reading (s, v, gs)').kinds.map((kind) => kind.code)).toEqual(['s', 'v', 'gs']);
  });
  it('leaves text without letters unchanged', () => {
    expect(syllabusKinds('Recognise numbers.')).toEqual({ text: 'Recognise numbers.', kinds: [] });
  });
});
