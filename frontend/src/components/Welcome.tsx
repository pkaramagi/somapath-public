import { useEffect, useState, type ReactNode } from 'react';
import { IconCamera, IconCheck, IconChevronLeft, IconChevronRight, IconPencilStar, IconSparkles, IconTextSpellcheck } from '@tabler/icons-react';
import { ObjectPicture } from '../features/zambia-ece/ObjectPicture.tsx';
import { useModelProvider } from '../features/workbook/useModelProvider.ts';
import { SITE_SECTION } from './PublicLayout.tsx';

export type Country = 'UG' | 'ZM';

const STEPS = [
  { title: 'Choose', text: 'Class, term, topic and the exact syllabus outcome.' },
  { title: 'Check', text: 'Read every part as it will print. Change any sentence.' },
  { title: 'Print', text: "A learners' copy without answers, and a teacher's copy with full working." },
];
const MUSE = [
  { icon: IconPencilStar, title: 'Writes the practice', text: 'Stories set where your learners live.' },
  { icon: IconCamera, title: 'Reads a past paper', text: 'Snap an exam page; get matching practice.' },
  { icon: IconTextSpellcheck, title: 'Checks the wording', text: 'Clearer English, only if you accept it.' },
];

const RULED = 'h-10 bg-[repeating-linear-gradient(to_bottom,transparent_0_11px,var(--color-line-soft)_11px_12px)]';

/** Three printed sheets in the hero, one per kind of page. Illustrative content only. */
const SLIDES: ReadonlyArray<{ name: string; check: string; sheet: ReactNode }> = [
  { name: 'S1 Mathematics', check: 'Answers checked', sheet: <>
    <p className="mb-0 text-sm font-bold text-official">S1 · Mathematics</p>
    <p className="mb-3 border-b-2 border-ink pb-1 text-lg font-bold">Convert between bases</p>
    <p className="mb-2">1. Lydia makes bricks near Isingiro. Her record shows 1222₄ bricks. How many bricks is that in base ten?</p>
    <div className={`mb-3 ${RULED}`} />
    <p className="mb-2">2. Bwambale counts 19 chickens on a farm in Nwoya…</p>
    <div className={RULED} />
  </> },
  { name: 'S1 English', check: 'Wording checked', sheet: <>
    <p className="mb-0 text-sm font-bold text-official">S1 · English · Speaking card</p>
    <p className="mb-3 border-b-2 border-ink pb-1 text-lg font-bold">At the market</p>
    <p className="mb-2">You are buying tomatoes at Akello’s stall in Gulu market. Greet her politely. Then ask the price of one kilogram.</p>
    <p className="mb-2">1. What do you say first? Answer in a full sentence.</p>
    <div className={RULED} />
  </> },
  { name: 'Zambia Reception', check: 'Counts checked', sheet: <>
    <p className="mb-0 text-sm font-bold text-official">Zambia · Reception · Picture sheet</p>
    <p className="mb-3 border-b-2 border-ink pb-1 text-lg font-bold">Count and circle</p>
    <p className="mb-2">Chanda helps her grandmother at the market in Chipata. How many mangoes are on the table?</p>
    <div className="flex items-center justify-between gap-3 rounded-control border border-line-soft p-2">
      <span className="flex gap-1"><ObjectPicture iconKey="mango-outline" size={56} colour /><ObjectPicture iconKey="mango-outline" size={56} colour /><ObjectPicture iconKey="mango-outline" size={56} colour /></span>
      <span className="flex gap-3 border-l border-line pl-3 text-2xl font-bold">2 3 4</span>
    </div>
  </> },
];
const SLIDE_SECONDS = 6;

/** The hero carousel: it moves on by itself, pauses on hover or focus, and stays still for reduced motion. */
function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (paused || still) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % SLIDES.length), SLIDE_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, [paused]);
  const slide = SLIDES[index]!;
  return <section aria-roledescription="carousel" aria-label="Examples of printed pages" className="relative mx-auto w-full max-w-[380px] max-md:hidden"
    onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <div className="relative grid select-none">
      {SLIDES.map((item, itemIndex) => <div key={item.name} role="group" aria-roledescription="slide" aria-label={`${itemIndex + 1} of ${SLIDES.length}: ${item.name}`}
        aria-hidden={itemIndex !== index} inert={itemIndex !== index}
        className={`col-start-1 row-start-1 -rotate-2 rounded-sheet bg-white p-6 font-sheet shadow-sheet transition-opacity duration-500 motion-reduce:transition-none ${itemIndex === index ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        {item.sheet}
      </div>)}
      <span className="absolute -bottom-3 -left-3 flex items-center gap-2 rounded-pill bg-surface px-3 py-1.5 font-display text-sm font-bold shadow-card" aria-hidden="true"><span className="grid h-5 w-5 place-items-center rounded-full bg-action text-on-action"><IconCheck size={14} stroke={3} /></span>{slide.check}</span>
      <span className="absolute -right-2 -top-3 inline-flex items-center gap-1 rounded-pill bg-muse px-3 py-1.5 font-display text-sm font-bold text-on-action shadow-card" aria-hidden="true"><IconSparkles size={14} />Story by Muse</span>
    </div>
    <div className="mt-6 flex items-center justify-center gap-2">
      <button type="button" className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-surface hover:text-ink" aria-label="Previous example"
        onClick={() => setIndex((index + SLIDES.length - 1) % SLIDES.length)}><IconChevronLeft size={20} aria-hidden="true" /></button>
      {SLIDES.map((item, itemIndex) => <button key={item.name} type="button" aria-label={`Show example ${itemIndex + 1}: ${item.name}`} aria-current={itemIndex === index ? 'true' : undefined}
        onClick={() => setIndex(itemIndex)} className="grid h-11 w-8 cursor-pointer place-items-center">
        <span className={`block h-2.5 rounded-pill transition-all ${itemIndex === index ? 'w-6 bg-action' : 'w-2.5 bg-line'}`} />
      </button>)}
      <button type="button" className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-surface hover:text-ink" aria-label="Next example"
        onClick={() => setIndex((index + 1) % SLIDES.length)}><IconChevronRight size={20} aria-hidden="true" /></button>
    </div>
  </section>;
}

/**
 * Home: what SomaPath does and where the teacher teaches. The country choice is remembered, so a returning
 * teacher goes straight to their studio.
 */
export function Welcome({ onChoose }: { onChoose: (country: Country) => void }) {
  const { state } = useModelProvider();
  const aiReady = state.status === 'ready' && state.available.includes('meta');
  const availability = state.status === 'ready'
    ? (aiReady ? 'AI (Muse) is available on this server.' : 'This server runs in demo mode: no Meta API key is set.')
    : state.status === 'error' ? 'The drafting service could not be reached yet.' : null;

  return <>
    <section className="bg-[radial-gradient(900px_380px_at_85%_-10%,var(--color-sun-tint),transparent),radial-gradient(700px_380px_at_0%_0%,var(--color-official-bg),transparent)]">
      <div className={`${SITE_SECTION} grid items-center gap-10 py-14 lg:grid-cols-[1.1fr_1fr] max-md:py-8`}>
        <div>
          <span className="badge badge-muse mb-4"><IconSparkles size={14} />Built with Muse by Meta</span>
          <h1 id="step-title" tabIndex={-1} className="mb-4 text-3xl max-md:text-2xl">Find the path.<br /><span className="text-brand-logo">Unlock the learning.</span></h1>
          <p className="max-w-[46ch] text-md text-ink-muted">Printed practice from the syllabus, set in places your learners know. Muse writes it; SomaPath checks every answer; you check the page and print.</p>
          <h2 id="countries" className="mb-2 mt-6 text-base" tabIndex={-1}>Where do you teach?</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" aria-label="Uganda" aria-describedby="welcome-ug-desc" onClick={() => onChoose('UG')}
              className="flex cursor-pointer flex-col gap-1 rounded-card border-[1.5px] border-line-soft bg-surface p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-action">
              <span className="text-sm font-bold uppercase tracking-wide text-action">Uganda</span>
              <strong className="font-display text-lg">Lower secondary</strong>
              <span id="welcome-ug-desc" className="text-sm text-ink-muted">S1 to S4 · Mathematics and English</span>
            </button>
            <button type="button" aria-label="Zambia" aria-describedby="welcome-zm-desc" onClick={() => onChoose('ZM')}
              className="flex cursor-pointer flex-col gap-1 rounded-card border-[1.5px] border-line-soft bg-surface p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-action">
              <span className="text-sm font-bold uppercase tracking-wide text-warn">Zambia</span>
              <strong className="font-display text-lg">Early childhood</strong>
              <span id="welcome-zm-desc" className="text-sm text-ink-muted">Nursery and Reception · activity packs</span>
            </button>
          </div>
        </div>
        <HeroSlider />
      </div>
    </section>

    <section className={`${SITE_SECTION} py-12`} aria-labelledby="how-heading">
      <h2 id="how-heading" className="mb-6 text-center text-xl">How it works</h2>
      <ol className="m-0 grid list-none gap-4 p-0 lg:grid-cols-3">{STEPS.map((step, index) => <li key={step.title} className="rounded-card border border-line-soft bg-surface p-5 shadow-panel">
        <span className="step-dot">{index + 1}</span>
        <h3 className="mb-1 mt-3">{step.title}</h3><p className="m-0 text-ink-muted">{step.text}</p>
      </li>)}</ol>
    </section>

    <section className="bg-ink py-12 text-on-action" aria-labelledby="welcome-muse-heading">
      <div className={SITE_SECTION}>
        <span className="mb-3 inline-flex items-center gap-2 rounded-pill bg-muse px-3 py-1 text-sm font-bold"><IconSparkles size={16} aria-hidden="true" />Muse by Meta</span>
        <h2 id="welcome-muse-heading" className="mb-6 text-xl">What Muse does here</h2>
        <ul className="m-0 grid list-none gap-4 p-0 lg:grid-cols-3">{MUSE.map((item) => <li key={item.title} className="rounded-card bg-white/10 p-5">
          <item.icon size={26} className="mb-2 text-sun" aria-hidden="true" />
          <h3 className="mb-1">{item.title}</h3><p className="m-0 opacity-90">{item.text}</p>
        </li>)}</ul>
        <p className="mb-0 mt-6 text-md font-semibold">Muse never writes a maths answer. Nothing reaches a class without your review.</p>
        {availability && <p className="mb-0 mt-4"><span className={`badge ${aiReady ? 'badge-muse' : 'badge-demo'}`} role="status">{availability}</span></p>}
      </div>
    </section>
  </>;
}
