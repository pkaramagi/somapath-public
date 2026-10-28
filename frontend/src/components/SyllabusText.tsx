import { syllabusKinds } from '../lib/syllabus-kinds.ts';

/**
 * Each kind of learning has its own colour, and always its name and letter, so it reads in greyscale too:
 * knowledge blue, understanding green, skills sun, generic skills indigo, values and attitudes terracotta.
 */
const KIND_STYLE: Readonly<Record<string, string>> = {
  k: 'border-official-border bg-official-bg text-official',
  u: 'border-success-border bg-success-bg text-success',
  s: 'border-sun bg-sun-tint text-ink',
  gs: 'border-muse-border bg-muse-tint text-muse',
  'v/a': 'border-terracotta bg-terracotta-tint text-terracotta', v: 'border-terracotta bg-terracotta-tint text-terracotta', a: 'border-terracotta bg-terracotta-tint text-terracotta',
};

/** One tag: "Understanding (u)". The letter stays, so the syllabus code is never lost. */
export function KindTag({ code, label }: { code: string; label: string }) {
  return <span title={`(${code}) in the syllabus: ${label}`}
    className={`inline-flex items-center whitespace-nowrap rounded-pill border px-2 align-middle font-display text-sm font-bold ${KIND_STYLE[code.toLowerCase()] ?? 'border-line-soft bg-surface text-ink-muted'}`}>{label} ({code})</span>;
}

/**
 * Syllabus outcome wording with its trailing letters shown as tags. The words before the letters are the
 * exact syllabus wording; only the letters move into the tags.
 */
export function SyllabusText({ text, className = '' }: { text: string; className?: string }) {
  const { text: wording, kinds } = syllabusKinds(text);
  return <span className={className}>{wording}{kinds.length > 0 && <span className="ml-1.5 inline-flex flex-wrap gap-1 align-middle">
    {kinds.map((kind) => <KindTag key={kind.code} code={kind.code} label={kind.label} />)}</span>}</span>;
}
