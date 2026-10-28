/**
 * Uganda syllabus outcomes end with letters for the kind of learning. The Mathematics syllabus: "The Learning
 * Outcomes ... are set out in terms of Knowledge, Understanding, Skills, and Attitudes. This is what is referred
 * to by the letters k, u, s & v/a." The English syllabus adds gs (Generic Skills). The wording itself is never
 * changed; this only splits the trailing letters off so they can be shown as words beside it.
 */
const KINDS: Readonly<Record<string, string>> = {
  k: 'Knowledge', u: 'Understanding', s: 'Skills', gs: 'Generic skills', 'v/a': 'Values and attitudes', v: 'Values', a: 'Attitudes',
};

export interface SyllabusKind { code: string; label: string }

/** The outcome text without its trailing letters, and the kinds those letters name (unknown letters are kept as they are). */
export function syllabusKinds(text: string): { text: string; kinds: SyllabusKind[] } {
  const match = /\s*\(([a-z/ ,]+)\)\s*\.?\s*$/i.exec(text);
  if (!match || match.index === undefined || !match[1]) return { text, kinds: [] };
  const codes = match[1].split(/[\s,]+/).filter(Boolean);
  if (!codes.length) return { text, kinds: [] };
  return { text: text.slice(0, match.index).trim(), kinds: codes.map((code) => ({ code, label: KINDS[code.toLowerCase()] ?? code })) };
}
