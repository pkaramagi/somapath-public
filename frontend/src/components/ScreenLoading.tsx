import { PAGE } from './layout.ts';

const PULSE = 'animate-pulse motion-reduce:animate-none';
const BAR = `rounded-pill bg-line-soft ${PULSE}`;
const CARD = `rounded-card border border-line-soft bg-surface ${PULSE}`;

/** A heading, two lines of text and a few cards: the shape most screens open with. */
function ContentShape({ cards = 4 }: { cards?: number }) {
  return <div className="grid gap-3" aria-hidden="true">
    <div className={`${BAR} h-8 w-2/3 max-w-[520px]`} />
    <div className={`${BAR} h-3 w-full max-w-[640px]`} />
    <div className={`${BAR} h-3 w-5/6 max-w-[560px]`} />
    <div className="mt-4 grid gap-3 sm:grid-cols-2">{Array.from({ length: cards }, (_, index) => <div key={index} className={`${CARD} h-28`} />)}</div>
  </div>;
}

/**
 * What shows while a screen's code downloads: the outline of what is coming instead of a line of text.
 * Screen readers hear the label once; the grey shapes are hidden from them, and they stop pulsing for reduced motion.
 * `page` sits in a website page, `studio` stands in for a whole studio (sidebar and step bar), `screen` sits inside a studio.
 */
export function ScreenLoading({ label, layout = 'screen' }: { label: string; layout?: 'page' | 'studio' | 'screen' }) {
  const status = <p role="status" className="sr-only">{label}</p>;
  if (layout === 'page') return <div className="mx-auto max-w-[1040px] px-8 py-12 max-md:px-4 max-md:py-6">{status}<ContentShape cards={2} /></div>;
  if (layout === 'studio') return <div className="min-h-screen bg-paper xl:grid xl:grid-cols-[248px_minmax(0,1fr)]">
    {status}
    <div className="flex h-15 items-center gap-3 border-b border-line-soft bg-surface px-3 xl:hidden" aria-hidden="true"><div className={`${BAR} h-6 w-6`} /><div className={`${BAR} h-6 w-32`} /></div>
    <div className="hidden flex-col gap-3 border-r border-line-soft bg-surface p-4 xl:flex" aria-hidden="true">
      <div className={`${BAR} h-7 w-36`} />
      <div className={`${CARD} h-24`} />
      {[0, 1, 2, 3].map((index) => <div key={index} className={`${BAR} h-5 w-40`} />)}
    </div>
    <main id="main" className={`${PAGE} w-full`}>
      <div className="mb-6 flex items-center gap-3" aria-hidden="true">{[0, 1, 2].map((index) => <div key={index} className={`${BAR} h-10 flex-1 max-w-36`} />)}</div>
      <ContentShape />
    </main>
  </div>;
  return <div className="py-2">{status}<ContentShape /></div>;
}
