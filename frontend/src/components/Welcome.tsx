import { useEffect, useState, type ReactNode } from 'react';
import { IconCamera, IconCheck, IconPhoto, IconChevronLeft, IconChevronRight, IconPencilStar, IconPlayerPause, IconPlayerPlay, IconSparkles, IconTextSpellcheck } from '@tabler/icons-react';
import museCountingRow from '../assets/muse-counting-row-4-oranges.png';
import { useModelProvider } from '../features/workbook/useModelProvider.ts';
import { SITE_SECTION } from './PublicLayout.tsx';
import { ChecksCaught } from './ChecksCaught.tsx';

export type Country = 'UG' | 'ZM';

const STEPS = [
  { title: 'Choose', text: 'Select your country, class and available practice. Read the curriculum reference, choose your settings and generate a draft.' },
  { title: 'Check', text: 'Read the learner material and teacher guidance. Check the questions, pictures and any worked answers, then edit the draft and read its notes.' },
  { title: 'Print', text: 'Preview the actual A4 pages, confirm your review and download the files you need. Uganda practice answers stay in the separate teacher’s copy.' },
];
const MUSE = [
  { icon: IconPencilStar, title: 'Drafts teaching material', text: 'Stories, linked maths items and English activities for supported outcomes.' },
  { icon: IconCamera, title: 'Reads a past paper', text: 'Matches questions on an uploaded page to outcomes in the verified catalogue.' },
  { icon: IconTextSpellcheck, title: 'Reviews the wording', text: 'Suggests clearer English. You decide which changes to apply.' },
  { icon: IconPhoto, title: 'Draws selected pictures', text: 'Muse Image draws. SAM 3.1 checks objects and counts before acceptance.' },
];

const RULED = 'h-10 bg-[repeating-linear-gradient(to_bottom,transparent_0_11px,var(--color-line-soft)_11px_12px)]';

/**
 * Three pages Muse wrote in live runs on 27–28 October 2026 and the studio accepted (docs/meta-api.md), quoted as
 * written; "…" marks text left out to fit. The Zambia slide shows a counting row Muse Image drew on 29 October and SAM 3.1 counted.
 */
const SLIDES: ReadonlyArray<{ name: string; muse: string; check: string; sheet: ReactNode }> = [
  { name: 'S1 Mathematics', muse: 'Written by Muse', check: 'Answers checked', sheet: <>
    <p className="mb-0 text-sm font-bold text-official">S1 · Mathematics · Extended item</p>
    <p className="mb-3 border-b-2 border-ink pb-1 text-lg font-bold">Market Trader Monthly Profit Plan</p>
    <p className="mb-2">Harriet Kyomugisha is a market trader in Hoima town. In January she made a profit of Shs 960,000 from selling beans and maize flour. … She will use 30% for family upkeep. … The family needs at least Shs 250,000 for upkeep in January.</p>
    <p className="mb-2">(d) Advise Harriet Kyomugisha whether the money for family upkeep is enough. Support your advice with calculations.</p>
    <div className={RULED} />
  </> },
  { name: 'S1 English', muse: 'Written by Muse', check: 'Wording checked', sheet: <>
    <p className="mb-0 text-sm font-bold text-official">S1 · English · Speaking card</p>
    <p className="mb-3 border-b-2 border-ink pb-1 text-lg font-bold">Head Cook</p>
    <p className="mb-2">You are leading the team to cook beans and posho. You give each step in clear order.</p>
    <ul className="mb-2 pl-5"><li>You tell the team how to sort and wash the beans.</li><li>You explain when to add salt and how long to boil.</li></ul>
    <p className="mb-0 text-sm"><strong>Useful phrases:</strong> First, sort the beans well · Next, boil for one hour</p>
  </> },
  { name: 'Zambia Nursery', muse: 'Drawn by Muse Image', check: 'SAM 3.1 counted 4', sheet: <>
    <p className="mb-0 text-sm font-bold text-official">Zambia · Nursery · Picture sheet</p>
    <p className="mb-3 border-b-2 border-ink pb-1 text-lg font-bold">Count and circle</p>
    <p className="mb-2">Bwalya and Bupe count oranges at a fruit stall in Chipata.</p>
    <div className="grid gap-3 rounded-control border border-line-soft p-3">
      <img src={museCountingRow} alt="Four oranges drawn by Muse Image" width={640} height={185} className="block h-auto w-full" />
      <span className="flex justify-center gap-6 border-t border-line-soft pt-3 text-2xl font-bold">3 4 5</span>
    </div>
  </> },
];
const SLIDE_SECONDS = 6;

/**
 * The hero carousel moves on every few seconds unless reduced motion is requested.
 * The Pause button stops it, and it waits while a keyboard user is inside it.
 */
function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [stopped, setStopped] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  const [keyboard, setKeyboard] = useState(false);
  // A new timer after every change, so a manual choice gets the full time before the next slide.
  useEffect(() => {
    if (stopped || keyboard) return;
    const timer = window.setTimeout(() => setIndex((current) => (current + 1) % SLIDES.length), SLIDE_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [index, stopped, keyboard]);
  const slide = SLIDES[index]!;
  return <section aria-roledescription="carousel" aria-label="Examples of printed pages" className="relative mx-auto w-full min-w-0 max-w-[460px] max-md:mt-2"
    onFocus={(event) => setKeyboard(event.target.matches(':focus-visible'))}
    onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setKeyboard(false); }}>
    <div className="relative grid select-none">
      {SLIDES.map((item, itemIndex) => <div key={item.name} role="group" aria-roledescription="slide" aria-label={`${itemIndex + 1} of ${SLIDES.length}: ${item.name}`}
        aria-hidden={itemIndex !== index} inert={itemIndex !== index}
        className={`col-start-1 row-start-1 min-w-0 -rotate-2 rounded-sheet bg-white p-6 font-sheet shadow-sheet transition-opacity duration-500 max-md:rotate-0 max-md:p-4 motion-reduce:transition-none ${itemIndex === index ? 'opacity-100' : 'pointer-events-none opacity-0'}`}>
        {item.sheet}
      </div>)}
      <span className="absolute -bottom-3 left-0 flex items-center gap-2 rounded-pill bg-surface px-3 py-1.5 font-display text-sm font-bold shadow-card" aria-hidden="true"><span className="grid h-5 w-5 place-items-center rounded-full bg-action text-on-action"><IconCheck size={14} stroke={3} /></span>{slide.check}</span>
      <span className="absolute right-0 -top-3 inline-flex items-center gap-1 rounded-pill bg-muse px-3 py-1.5 font-display text-sm font-bold text-on-action shadow-card" aria-hidden="true"><IconSparkles size={14} />{slide.muse}</span>
    </div>
    <div className="mt-6 flex items-center justify-center gap-2">
      <button type="button" className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-surface hover:text-ink" aria-label="Previous example"
        onClick={() => setIndex((index + SLIDES.length - 1) % SLIDES.length)}><IconChevronLeft size={20} aria-hidden="true" /></button>
      {SLIDES.map((item, itemIndex) => <button key={item.name} type="button" aria-label={`Show example ${itemIndex + 1}: ${item.name}`} aria-current={itemIndex === index ? 'true' : undefined}
        onClick={() => setIndex(itemIndex)} className="grid h-11 w-11 cursor-pointer place-items-center">
        <span className={`block h-2.5 rounded-pill transition-all ${itemIndex === index ? 'w-6 bg-action' : 'w-2.5 bg-line'}`} />
      </button>)}
      <button type="button" className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-surface hover:text-ink" aria-label="Next example"
        onClick={() => setIndex((index + 1) % SLIDES.length)}><IconChevronRight size={20} aria-hidden="true" /></button>
      <button type="button" className="ml-1 grid h-11 w-11 cursor-pointer place-items-center rounded-full text-ink-muted hover:bg-surface hover:text-ink"
        aria-label={stopped ? 'Play the examples' : 'Pause the examples'} onClick={() => setStopped(!stopped)}>
        {stopped ? <IconPlayerPlay size={18} aria-hidden="true" /> : <IconPlayerPause size={18} aria-hidden="true" />}</button>
    </div>
  </section>;
}

/**
 * Home explains both outputs. The studio button uses the teacher's remembered country.
 */
export function Welcome({ onChoose, onSample }: { onChoose: (country: Country) => void; onSample: () => void }) {
  const { state } = useModelProvider();
  const aiReady = state.status === 'ready' && state.available.includes('meta');
  const availability = state.status === 'ready'
    ? (aiReady ? 'AI (Muse) is available here.' : 'Demo mode is available here. Try prepared content without a live AI call.')
    : state.status === 'error' ? 'The drafting service could not be reached yet.' : null;

  return <>
    <section className="bg-[radial-gradient(900px_380px_at_85%_-10%,var(--color-sun-tint),transparent),radial-gradient(700px_380px_at_0%_0%,var(--color-official-bg),transparent)]">
      <div className={`${SITE_SECTION} grid items-center gap-10 py-14 lg:grid-cols-[1.1fr_1fr] max-md:py-8`}>
        <div>
          <span className="badge badge-muse mb-4"><IconSparkles size={14} />Built with Muse by Meta</span>
          <h1 id="step-title" tabIndex={-1} className="mb-4 text-3xl max-md:text-2xl">Find the path.<br /><span className="text-brand-logo">Unlock the learning.</span></h1>
          <p className="max-w-[46ch] text-md text-ink-muted">Turn a verified curriculum outcome into practice you can edit, check and print. For lower-secondary teachers in Uganda and early-childhood educators and caregivers in Zambia.</p>
          <button type="button" className="button primary button-lg mt-2" onClick={onSample}>Try a sample lesson<IconChevronRight size={20} aria-hidden="true" /></button>
          <p className="mt-2 text-sm text-ink-muted">Start with Senior 1 Mathematics: profit and loss. Check the source and settings, then generate your own draft.</p>
          <h2 id="countries" className="mb-2 mt-6 text-base" tabIndex={-1}>Where do you teach?</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" aria-label="Uganda" aria-describedby="welcome-ug-desc" onClick={() => onChoose('UG')}
              className="flex cursor-pointer flex-col gap-1 rounded-card border-[1.5px] border-line-soft bg-surface p-4 text-left shadow-card transition hover:-translate-y-0.5 hover:border-action">
              <span className="text-sm font-bold uppercase tracking-wide text-action">Uganda</span>
              <strong className="font-display text-lg">Lower secondary</strong>
              <span id="welcome-ug-desc" className="text-sm text-ink-muted">Selected S1 to S4 outcomes · Mathematics and English</span>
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

    <section className={`${SITE_SECTION} py-10 max-md:py-8`} aria-labelledby="purpose-heading">
      <h2 id="purpose-heading" className="mb-3 text-xl">Built for the printed classroom</h2>
      <p className="mb-0 max-w-[75ch] text-md text-ink-muted">A syllabus sets the learning goal. Preparing a lesson also means finding a useful context, writing clear questions, working through the answers and leaving room for learners to respond. SomaPath brings that preparation into one workflow, with familiar settings, visible checks and a teacher’s final review.</p>
      <ChecksCaught />
    </section>

    <section id="how-it-works" tabIndex={-1} className={`${SITE_SECTION} scroll-mt-24 py-12 max-md:py-8`} aria-labelledby="how-heading">
      <h2 id="how-heading" className="mb-6 text-center text-xl">How it works</h2>
      <ol className="m-0 grid list-none gap-4 p-0 lg:grid-cols-3">{STEPS.map((step, index) => <li key={step.title} className="rounded-card border border-line-soft bg-surface p-5 shadow-panel">
        <span className="step-dot">{index + 1}</span>
        <h3 className="mb-1 mt-3">{step.title}</h3><p className="m-0 text-ink-muted">{step.text}</p>
      </li>)}</ol>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-card border border-line-soft p-5"><h3>Uganda: workbooks and speaking cards</h3><p className="mb-0 text-ink-muted">Build practice for supported Mathematics and English outcomes. The learners’ copy and teacher’s copy are separate PDFs, with full maths working or assessment guidance in the teacher’s file. Term plans, mathematics term tests and 40-minute lesson plans support preparation around the workbook.</p></div>
        <div className="rounded-card border border-line-soft p-5"><h3>Zambia: early-childhood activity packs</h3><p className="mb-0 text-ink-muted">Prepare a Nursery or Reception activity with a teacher card, an observation checklist, a take-home assignment and, where needed, a picture sheet. Add practice pages and print the whole pack or one page at a time. Adults observe learning; these packs use no marks or answer key.</p></div>
      </div>
    </section>

    <section className="bg-ink py-12 text-on-action" aria-labelledby="welcome-muse-heading">
      <div className={SITE_SECTION}>
        <span className="mb-3 inline-flex items-center gap-2 rounded-pill bg-muse px-3 py-1 text-sm font-bold"><IconSparkles size={16} aria-hidden="true" />Muse by Meta</span>
        <h2 id="welcome-muse-heading" className="mb-6 text-xl">What Muse does here</h2>
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">{MUSE.map((item) => <li key={item.title} className="rounded-card bg-white/10 p-5">
          <item.icon size={26} className="mb-2 text-sun" aria-hidden="true" />
          <h3 className="mb-1">{item.title}</h3><p className="m-0 opacity-90">{item.text}</p>
        </li>)}</ul>
        <p className="mb-0 mt-6 text-md font-semibold">SomaPath calculates maths answers from checked question data. You review the wording, working and pictures before export.</p>
        {availability && <p className="mb-0 mt-4"><span className={`badge ${aiReady ? 'badge-muse' : 'badge-demo'}`} role="status">{availability}</span></p>}
      </div>
    </section>
  </>;
}
