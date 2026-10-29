import { describe, expect, it } from 'vitest';
import { copyQuestionContent, mathTextParts, mathTextLatex } from './math-notation.ts';
import type { Question } from './workbook.ts';

const fraction: Question = { id: 'milk', kind: 'math-task', prompt: 'Amina sells milk in Arua. Add the amounts and answer in litres.', task: { skill: 'rational-calculation', left: { numerator: 1, denominator: 2 }, right: { numerator: 1, denominator: 4 }, operation: 'addition', format: 'fraction', unit: 'litres' }, expectedAnswer: '3/4' };
describe('maths display and copy source', () => {
  it.each(['1/2 + 1/4 = 3/4 litres', '(1 + 2)/(3 + 4) = 3/7', '3x + (-2) = 10', '23 (base 5) = ____ (base ten)', 'Cost: 20,000 shillings. Rate: 12.5%.', ' x-axis; (x, y); -3; 1/0 ', '<img src=x> \\input{private}'])('preserves all source characters in %s', (text) => {
    expect(mathTextParts(text).map((part) => part.plain).join('')).toBe(text);
  });
  it('reads letter constants next to a maths sign as maths, and keeps the article "a" as a word', () => {
    const show = (text: string) => mathTextParts(text).map((part) => part.kind === 'math' ? `[${part.latex}]` : part.plain).join('');
    expect(show('A perfect square has the form x^2 + 2ax + a^2 = (x + a)^2.')).toBe('A perfect square has the form [x^{2} + 2 ax + a^{2} = \\left(x + a\\right)^{2}].');
    expect(show('Write x^2 + bx + c.')).toBe('Write [x^{2} + bx + c].');
    expect(show('If it is, write it as a perfect square.')).toBe('If it is, write it as a perfect square.');
    expect(show('There is a 3 × 4 grid.')).toBe('There is a [3 \\times  4] grid.');
  });

  it('typesets checked compound-interest formula letters without consuming English words', () => {
    const parts = mathTextParts('Use A = P x (1 + r/100)^n.'); 
    expect(parts.filter((part) => part.kind === 'text').map((part) => part.plain).join('')).not.toContain('^');
    expect(mathTextLatex('A = P (1 + r/100)^n')).toContain('^{n}');
    expect(mathTextParts('A rate is a number.').every((part) => part.kind === 'text')).toBe(true);
  });
  it('keeps grouped numerators and denominators, powers, signs and thousands separators', () => {
    expect(mathTextLatex('(1 + 2)/(3 + 4)')).toContain('\\frac{1 + 2}{3 + 4}');
    expect(mathTextLatex('1/x^2')).toContain('\\frac{1}{x^{2}}');
    expect(mathTextLatex('20,000 − 2,000 = 18,000')).toContain('20{,}000 - 2{,}000 = 18{,}000');
  });
  it('copies a question without its answer, and includes every step only when requested', () => {
    const student = copyQuestionContent(fraction, { format: 'plain', includeWorking: false });
    expect(student).toContain(fraction.prompt);
    expect(student).toContain('1/2 + 1/4');
    expect(student).not.toContain('3/4');
    expect(student).not.toContain('Answer:');
    const teacher = copyQuestionContent(fraction, { format: 'plain', includeWorking: true });
    expect(teacher).toContain('2/4 + 1/4 = (2 + 1)/4 = 3/4');
    expect(teacher).toContain('3/4 litres');
    expect(copyQuestionContent(fraction, { format: 'latex', includeWorking: true })).toContain('\\frac{2}{4} + \\frac{1}{4}');
  });
  it('labels every base explicitly and escapes editable prose instead of treating it as commands', () => {
    const base: Question = { id: 'base', kind: 'base-conversion', prompt: 'Peter counts stock in Nebbi. \\input{secret} costs $5 & 10%.', digits: '23', fromBase: 5, toBase: 10, expectedAnswer: '13' };
    expect(copyQuestionContent(base, { format: 'plain', includeWorking: true })).toContain('Answer: 13 (base 10)');
    const latex = copyQuestionContent(base, { format: 'latex', includeWorking: false });
    expect(latex).toContain('23_{5}');
    expect(latex).toContain('\\rule{2em}{0.04em}_{10}');
    expect(latex).not.toContain('\\input{secret}');
    expect(latex).toContain('\\textbackslash{}input\\{secret\\}');
  });
  it('keeps supplied table counts and explicitly identifies missing diagrams without exposing a plotted answer', () => {
    const chart: Question = { id: 'chart', kind: 'open', prompt: 'Draw a bar chart.', assessmentGuide: 'Teacher assessment guidance.', visual: { kind: 'data-chart', unit: 'bags', rows: [{ label: 'Monday', count: 4 }, { label: 'Tuesday', count: 6 }, { label: 'Wednesday', count: 3 }] } };
    const text = copyQuestionContent(chart, { format: 'plain', includeWorking: false });
    expect(text).toContain('Monday: 4 bags');
    expect(text).toContain('Text copy does not include the diagram');
    expect(text).not.toContain('Teacher assessment guidance');
    const grid: Question = { id: 'point', kind: 'math-task', prompt: 'Read point P.', task: { skill: 'coordinate-point', point: [3, -2], operation: 'read' }, expectedAnswer: '(3, -2)' };
    expect(copyQuestionContent(grid, { format: 'plain', includeWorking: false })).not.toContain('(3, -2)');
    expect(copyQuestionContent(grid, { format: 'plain', includeWorking: false })).toContain('student PDF');
  });
});
