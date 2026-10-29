import { describe, expect, it } from 'vitest';
import { buildPreparedZambiaEcePack } from './builder.ts';
import { checkZambiaEceTeacherText } from './teacher-text-checks.ts';

describe('Zambia ECE teacher-text checks', () => {
  const withStep = (step: string) => {
    const pack = buildPreparedZambiaEcePack();
    return checkZambiaEceTeacherText({ ...pack, parentTakeHome: { ...pack.parentTakeHome, steps: [step] } });
  };
  it('refuses requests for personal details', () => {
    for (const step of ["Write your child's name here.", 'Add the child name and address.', 'Give the parent phone number.']) expect(withStep(step)).not.toEqual([]);
  });
  it('allows "name" as a verb', () => {
    for (const step of ['Make one animal sound. Let the child name it.', 'Ask your child to name the colours.']) expect(withStep(step)).toEqual([]);
  });
});
