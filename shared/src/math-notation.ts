import { describeQuestion, displayQuestionAnswer, explainAnswer } from './workbook-checks.ts';
import type { Question } from './workbook.ts';
import { mathTaskDiagram } from './math-diagrams.ts';
import { quantityText } from './math-tasks.ts';
import { scoringText } from './scoring.ts';
import { questionTable, tableText } from './data-tables.ts';
import type { Section } from './workbook.ts';

export type MathPart = { kind: 'text'; plain: string } | { kind: 'math'; plain: string; latex: string };
type Token = { latex: string; atom: boolean; fraction?: string };
const VARIABLES = new Set(['x', 'y', 'z', 'f', 'g', 'fg', 'gf', 'k', 'm', 'c', 'n', 'r', 't', 'd', 'h', 'l', 'v', 'P', 'A', 'B', 'C', 'K', 'OA', 'U', 'I', 'R', 'V']);
const NUMBER = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/;
/** Letter constants and products such as a, b, ax, bx and ab. They count as maths only next to a maths sign, so the article "a" stays a word. */
const LETTER_TERM = /^[abcxyklwh]{1,3}$/;
const FORMULA_WORDS = new Set(['side', 'base', 'index', 'Diagonal', 'hypotenuse']);
const OPERATOR = /^[+−×÷=/^()[\]-]$/;
const SYMBOLS: Readonly<Record<string, string>> = { '−': '-', '×': '\\times ', '÷': '\\div ', '°': '{}^\\circ ', '%': '\\%', '→': '\\to ', '∪': '\\cup ', '∩': '\\cap ', '≤': '\\le ', '≥': '\\ge ', '<': '\\lt ', '>': '\\gt ' };
/** Symbols that make a run of text a formula, beyond the arithmetic operators. */
const FORMULA_SYMBOLS = '\u0394√∪∩≤≥<>π′';

/** Escaping is for a LaTeX document, never HTML or executable model commands. */
export function escapeLatexText(text: string): string {
  const escaped: Readonly<Record<string, string>> = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', '$': '\\$', '&': '\\&', '#': '\\#', '%': '\\%', '_': '\\_', '^': '\\textasciicircum{}', '~': '\\textasciitilde{}' };
  return text.replace(/[\\{}$&#%_^~]/g, (character) => escaped[character] ?? character);
}

function formulaTokens(source: readonly string[]): Token[] | null {
  const tokens: Token[] = [];
  for (let index = 0; index < source.length; index++) {
    const value = source[index];
    if (value === undefined) return null;
    if (value === '(' || value === '[') {
      let depth = 1; let end = index + 1;
      const close = value === '(' ? ')' : ']';
      while (end < source.length && depth > 0) {
        if (source[end] === value) depth++;
        if (source[end] === close) depth--;
        if (depth > 0) end++;
      }
      if (depth !== 0) return null;
      const inside = formulaTokens(source.slice(index + 1, end));
      if (!inside) return null;
      const content = inside.map((token) => token.latex).join(' ');
      tokens.push({ atom: true, latex: `\\left${value}${content}\\right${close}`, fraction: content });
      index = end;
    } else if (NUMBER.test(value)) tokens.push({ atom: true, latex: value.replace(/,/g, '{,}') });
    else if (/^half of [abc]$/.test(value)) tokens.push({ atom: true, latex: '\\frac{' + value.at(-1) + '}{2}' });
    else if (value === '\u0394') tokens.push({ atom: false, latex: '\\Delta ' });
    else if (FORMULA_WORDS.has(value)) tokens.push({ atom: true, latex: '\\text{' + value + '}' });
    else if (VARIABLES.has(value) || LETTER_TERM.test(value)) tokens.push({ atom: true, latex: value });
    else if (value === 'π') tokens.push({ atom: true, latex: '\\pi ' });
    else if (value === '′') {
      const previous = tokens.at(-1);
      if (!previous?.atom) return null;
      previous.latex += "'"; delete previous.fraction;
    }
    else if (/^_{2,}$/.test(value)) tokens.push({ atom: true, latex: '\\rule{2em}{0.04em}' });
    else if ([')', ']'].includes(value)) return null;
    else tokens.push({ atom: false, latex: SYMBOLS[value] ?? value });
  }
  for (let index = tokens.length - 1; index >= 0; index--) {
    const right = tokens[index + 1];
    if (tokens[index]?.latex !== '√') continue;
    if (!right?.atom) return null;
    tokens.splice(index, 2, { atom: true, latex: `\\sqrt{${right.fraction ?? right.latex}}` });
  }
  // Negative powers (f^-1, x^-2) have one signed exponent, not a binary subtraction.
  for (let index = 0; index < tokens.length - 2; index++) {
    const exponent = tokens[index + 2];
    if (tokens[index]?.latex === '^' && tokens[index + 1]?.latex === '-' && exponent?.atom) {
      tokens.splice(index + 1, 2, { atom: true, latex: '-' + exponent.latex });
    }
  }
  for (const operator of ['^', '/']) for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]; const left = tokens[index - 1]; const right = tokens[index + 1];
    if (token?.latex !== operator) continue;
    if (!left?.atom || !right?.atom) return null;
    const latex = token.latex === '/' ? `\\frac{${left.fraction ?? left.latex}}{${right.fraction ?? right.latex}}` : `${left.latex}^{${right.fraction ?? right.latex}}`;
    tokens.splice(index - 1, 3, { atom: true, latex });
    index--;
  }
  return tokens;
}

/** Recognise only our small arithmetic vocabulary; ambiguous text stays literal. */
function formulaPart(plain: string): MathPart {
  // A checked matrix/vector can follow a multiplication sign in a separate part.
  const last = plain.at(-1);
  if (last && /[\u00d7\u00f7=]/u.test(last)) {
    const left = formulaPart(plain.slice(0, -1).trimEnd());
    if (left.kind === 'math') return { kind: 'math', plain, latex: left.latex + ' ' + SYMBOLS[last] };
  }
  const values = plain.match(/(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|half of [abc]|[A-Za-z]+|_{2,}|[^\s]/gu) ?? [];
  if (plain.length > 300 || !/[=×÷/^%°→+−√∪∩≤≥<>π′-]/.test(plain) || /[+−×÷/^=-]$/.test(plain) || (plain.match(/\^/g)?.length ?? 0) > 6) return { kind: 'text', plain };
  const tokens = formulaTokens(values);
  return tokens ? { kind: 'math', plain, latex: tokens.map((token) => token.latex).join(' ') } : { kind: 'text', plain };
}

function arithmeticParts(text: string): MathPart[] {
  const parts: MathPart[] = []; let candidate = ''; let literal = '';
  const flush = () => {
    if (!candidate) return;
    const trimmed = candidate.trim();
    const prefix = candidate.slice(0, candidate.length - candidate.trimStart().length);
    const suffix = candidate.slice(candidate.trimEnd().length);
    if (literal || prefix) parts.push({ kind: 'text', plain: literal + prefix });
    literal = '';
    if (trimmed) parts.push(formulaPart(trimmed));
    if (suffix && trimmed) literal = suffix;
    candidate = '';
  };
  const tokens = text.match(/(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?|half of [abc]|[A-Za-z]+|_{2,}|\s+|./gu) ?? [];
  const neighbour = (index: number, step: number) => { let at = index + step; while (/^\s+$/.test(tokens[at] ?? '')) at += step; return tokens[at]; };
  // "2ax" splits into 2 and ax, so a number just before a letter term counts as a maths neighbour too.
  const letterTerm = (token: string, index: number) => LETTER_TERM.test(token) && !VARIABLES.has(token)
    && [neighbour(index, -1), neighbour(index, 1)].some((next) => next !== undefined && (OPERATOR.test(next) || (NUMBER.test(next) && tokens[index - 1] === next)));
  for (const [index, token] of tokens.entries()) {
    if (NUMBER.test(token) || (/^half of [abc]$/.test(token) || (FORMULA_WORDS.has(token) && (neighbour(index, 1) === '^' || neighbour(index, -1) === '^'))) || VARIABLES.has(token) || letterTerm(token, index) || /^_{2,}$/.test(token) || (/^[+−×÷=/^%°→()[\],-]$/.test(token) || FORMULA_SYMBOLS.includes(token)) || /^\s+$/.test(token)) candidate += token;
    else { flush(); literal += token; }
  }
  flush();
  if (literal) parts.push({ kind: 'text', plain: literal });
  return parts;
}

export function mathTextParts(text: string): MathPart[] {
  const parts: MathPart[] = []; let start = 0;
  // Base numerals such as "121 (base 5)" and column vectors written "(3 over −2)".
  // Matrices use the same form with rows of entries: "(2 1 over 3 4)", entries may be fractions such as 1/2.
  const entry = '(?:[−-]?\\d+(?:/\\d+)?|____)';
  const pattern = new RegExp(`\\b([0-9A-F]+|____) \\(base (ten|\\d{1,2})\\)|\\((${entry}(?: ${entry})*) over (${entry}(?: ${entry})*)\\)`, 'g');
  for (const match of text.matchAll(pattern)) {
    parts.push(...arithmeticParts(text.slice(start, match.index)));
    const cell = (value: string) => {
      if (value === '____') return '\\rule{1em}{0.04em}';
      const [top, bottom] = value.replace('−', '-').split('/');
      return bottom === undefined ? (top ?? '') : `${top?.startsWith('-') ? '-' : ''}\\frac{${top?.replace('-', '')}}{${bottom}}`;
    };
    const row = (value: string) => value.split(' ').map(cell).join(' & ');
    if (match[3] !== undefined && match[4] !== undefined) parts.push({ kind: 'math', plain: match[0], latex: `\\begin{pmatrix} ${row(match[3])} \\\\ ${row(match[4])} \\end{pmatrix}` });
    else parts.push({ kind: 'math', plain: match[0], latex: `${match[1] === '____' ? '\\rule{2em}{0.04em}' : match[1]}_{${match[2] === 'ten' ? '10' : match[2]}}` });
    start = match.index + match[0].length;
  }
  parts.push(...arithmeticParts(text.slice(start)));
  return parts.reduce<MathPart[]>((merged, part) => {
    const previous = merged.at(-1);
    if (previous?.kind === 'text' && part.kind === 'text') previous.plain += part.plain;
    else merged.push({ ...part });
    return merged;
  }, []);
}

/** Extended parts carry their data in the shared situation, so no printed working line is shown. */
export function showsPrintedTask(section: Section): boolean {
  return section === 'guided' || section === 'short';
}

export function questionMathText(question: Question): string {
  if (question.kind !== 'base-arithmetic') return describeQuestion(question);
  const symbols = { addition: '+', subtraction: '−', multiplication: '×', division: '÷' };
  return `${question.left} (base ${question.base}) ${symbols[question.operation]} ${question.right} (base ${question.base}) = ____ (base ${question.base})`;
}

export function mathTextLatex(text: string): string {
  return text.split('\n').map((line) => mathTextParts(line).map((part) => part.kind === 'math' ? `\\(${part.latex}\\)` : escapeLatexText(part.plain)).join('')).join('\n\\par\n');
}

/** Copy always uses the original text, never DOM glyph order or hidden MathML. */
export function copyQuestionContent(question: Question, options: { format: 'plain' | 'latex'; includeWorking: boolean; context?: string; label?: string; section?: Section }): string {
  const hasDiagram = question.kind === 'base-abacus' || (question.kind === 'math-task' && mathTaskDiagram(question.task) !== null) || (question.kind === 'open' && !!question.visual);
  const table = question.kind === 'open' && question.visual?.kind === 'data-chart' ? `\nTable:\n${question.visual.rows.map((row) => `${row.label}: ${quantityText(row.count, question.visual?.kind === 'data-chart' ? question.visual.unit : 'number')}`).join('\n')}` : '';
  const data = questionTable(question);
  const dataTable = data ? `
${tableText(data)}` : '';
  const diagram = hasDiagram ? '\n[Text copy does not include the diagram. Keep the diagram from the student PDF with this question.]' : '';
  const printed = question.kind !== 'open' && options.section !== undefined && showsPrintedTask(options.section);
  const scoring = options.section ? scoringText(question, options.section) : '';
  const questionText = `${options.context ? `${options.context}\n\n` : ''}${options.label ? `${options.label} ` : ''}${printed || (!options.section && question.kind !== 'open') ? `${question.prompt}\n${questionMathText(question)}` : question.prompt}${dataTable}${table}${diagram}`;
  const content = options.includeWorking ? `${questionText}\n\n${question.kind === 'open' ? 'Assessment guidance' : `Answer: ${displayQuestionAnswer(question)}`}\n${explainAnswer(question)}${scoring ? `\n${scoring}` : ''}` : questionText;
  return options.format === 'plain' ? content : mathTextLatex(content);
}
