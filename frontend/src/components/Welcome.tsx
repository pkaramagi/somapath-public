import type { ReactNode } from 'react';
import { IconArrowRight, IconCamera, IconCheck, IconListCheck, IconPencilStar, IconPrinter, IconSparkles, IconTextSpellcheck } from '@tabler/icons-react';
import { useModelProvider } from '../features/workbook/useModelProvider.ts';
import { ObjectPicture } from '../features/zambia-ece/ObjectPicture.tsx';
import { Logo } from './Logo.tsx';

export type Country = 'UG' | 'ZM';

const STEPS = [
  { icon: IconListCheck, title: 'Pick an outcome', text: 'Straight from the official syllabus.' },
  { icon: IconSparkles, title: 'Muse writes it', text: 'Local stories and exam-style items.' },
  { icon: IconPrinter, title: 'Check and print', text: 'Every answer checked. Separate answer key.' },
];

const MUSE = [
  { icon: IconPencilStar, title: 'Writes the practice', text: 'Stories set where your learners live.' },
  { icon: IconCamera, title: 'Reads a past paper', text: 'Snap an exam page; get matching practice.' },
  { icon: IconTextSpellcheck, title: 'Checks the wording', text: 'Clearer English, only if you accept it.' },
];

const SECTION = 'mx-auto max-w-content px-4 xl:px-6';

/** A white card standing in for a printed sheet in the hero. Illustrative content only. */
function HeroSheet() {
  return <div className="relative mx-auto w-full max-w-[420px] select-none" aria-hidden="true">
    <div className="absolute -right-2 top-6 h-full w-full rotate-3 rounded-card bg-sun-tint shadow-card" />
    <div className="relative rounded-card bg-surface p-6 shadow-sheet">
      <div className="mb-4 flex items-center justify-between">
        <span className="rounded-pill bg-ink px-3 py-1 font-display text-sm font-bold text-on-action">S1 · Mathematics</span>
        <span className="badge badge-muse"><IconSparkles size={14} />Written by Muse</span>
      </div>
      <p className="mb-1 font-sheet text-lg font-bold">Convert between bases</p>
      <p className="mb-4 rounded-control bg-paper-warm p-3 text-sm leading-normal">Namirembe&apos;s coffee cooperative in Zombo records <strong>423₈</strong> bags. How many bags is that in base ten?</p>
      <div className="space-y-3">
        <div className="h-2 w-11/12 rounded-full bg-line-soft" />
        <div className="h-2 w-3/4 rounded-full bg-line-soft" />
      </div>
      <div className="absolute -bottom-5 -left-4 flex items-center gap-2 rounded-pill bg-surface px-4 py-2 font-display font-bold text-success shadow-card">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-success text-on-action"><IconCheck size={16} stroke={3} /></span>275 · checked by code
      </div>
    </div>
    <div className="absolute -bottom-8 -right-3 grid h-20 w-20 place-items-center rounded-card bg-terracotta-tint text-terracotta shadow-card max-xs:hidden"><ObjectPicture iconKey="mango-outline" size={52} /></div>
  </div>;
}

function CountryCard({ id, name, eyebrow, blurb, tags, art, accent, onChoose }: {
  id: string; name: string; eyebrow: string; blurb: string; tags: string[]; art: ReactNode; accent: string; onChoose: () => void;
}) {
  return <button type="button" aria-labelledby={`${id}-name`} aria-describedby={`${id}-desc`} onClick={onChoose}
    className="group relative flex cursor-pointer flex-col overflow-hidden rounded-card border border-line-soft bg-surface text-left shadow-card transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift focus-visible:-translate-y-1">
    <div className={`flex h-32 items-center justify-center gap-3 ${accent}`}>{art}</div>
    <div className="flex flex-1 flex-col gap-3 p-6">
      <span className="text-sm font-bold uppercase tracking-wide text-ink-muted">{eyebrow}</span>
      <strong id={`${id}-name`} className="font-display text-2xl font-extrabold">{name}</strong>
      <span id={`${id}-desc`} className="text-ink-muted">{blurb}</span>
      <span className="flex flex-wrap gap-2">{tags.map((tag) => <span key={tag} className="rounded-pill bg-paper px-3 py-1 text-sm font-semibold">{tag}</span>)}</span>
      <span className="mt-auto inline-flex items-center gap-1 pt-2 font-display font-bold text-action group-hover:gap-2">Open studio <IconArrowRight size={18} aria-hidden="true" /></span>
    </div>
  </button>;
}

/**
 * The first screen: what SomaPath does, how Muse helps, and where the teacher teaches.
 * The country choice is remembered, so this screen appears again only when the teacher asks for it.
 */
export function Welcome({ onChoose }: { onChoose: (country: Country) => void }) {
  const { state } = useModelProvider();
  const aiReady = state.status === 'ready' && state.available.includes('meta');
  const availability = state.status === 'ready'
    ? (aiReady ? 'AI (Muse) is available on this server.' : 'This server runs in demo mode: no Meta API key is set.')
    : state.status === 'error' ? 'The drafting service could not be reached yet.' : null;

  return <div className="min-h-screen overflow-x-hidden">
    <div className="kitenge h-2" aria-hidden="true" />
    <header className={`${SECTION} flex items-center justify-between py-4`}>
      <Logo size={36} className="text-lg" />
      <span className="badge badge-muse max-xs:hidden"><IconSparkles size={14} />Built with Muse by Meta</span>
    </header>

    <main id="main">
      <section className={`${SECTION} grid items-center gap-12 pb-16 pt-8 lg:grid-cols-[1.1fr_1fr] lg:pt-14`}>
        <div>
          <span className="mb-5 inline-flex items-center gap-2 rounded-pill bg-sun-tint px-3 py-1 text-sm font-bold">For teachers in Uganda and Zambia</span>
          <h1 id="step-title" tabIndex={-1} className="mb-5 text-3xl max-md:text-2xl">
            Exam-ready practice, <span className="relative whitespace-nowrap"><span className="relative z-1">in minutes.</span><span className="absolute inset-x-0 bottom-1 -z-0 h-3 rounded-full bg-sun" aria-hidden="true" /></span>
          </h1>
          <p className="mb-8 max-w-[46ch] text-md text-ink-muted">Pick a syllabus outcome. Muse writes the practice, SomaPath checks every answer, and you print.</p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="button primary button-lg" onClick={() => onChoose('UG')}>Start in Uganda <IconArrowRight size={20} aria-hidden="true" /></button>
            <button type="button" className="button secondary button-lg" onClick={() => onChoose('ZM')}>Start in Zambia</button>
          </div>
          <ul className="mt-8 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-sm font-semibold" aria-label="Key studio guarantees">
            {['Exact syllabus wording', 'Answers checked by code', 'Separate answer key'].map((point) =>
              <li key={point} className="inline-flex items-center gap-1.5"><span className="grid h-5 w-5 place-items-center rounded-full bg-action text-on-action"><IconCheck size={13} stroke={3} aria-hidden="true" /></span>{point}</li>)}
          </ul>
        </div>
        <HeroSheet />
      </section>

      <section className="bg-surface py-16" aria-labelledby="how-heading">
        <div className={SECTION}>
          <h2 id="how-heading" className="mb-10 text-center text-xl">How it works</h2>
          <ol className="m-0 grid list-none gap-6 p-0 lg:grid-cols-3">{STEPS.map((step, index) => <li key={step.title} className="flex items-start gap-4 rounded-card bg-paper p-6">
            <span className="step-dot">{index + 1}</span>
            <div><h3 className="mb-1 flex items-center gap-2"><step.icon size={20} className="text-action" aria-hidden="true" />{step.title}</h3><p className="m-0 text-ink-muted">{step.text}</p></div>
          </li>)}</ol>
        </div>
      </section>

      <section className={`${SECTION} py-16`} aria-labelledby="welcome-country-heading">
        <h2 id="welcome-country-heading" className="mb-2 text-center text-xl">Where do you teach?</h2>
        <p className="mb-10 text-center text-ink-muted">Pick a studio. You can switch at any time.</p>
        <div className="grid gap-6 lg:grid-cols-2">
          <CountryCard id="welcome-ug" name="Uganda" eyebrow="Lower secondary · S1 to S4" blurb="Mathematics and English workbooks with a separate answer key."
            tags={['Mathematics', 'English', 'NCDC syllabus']} accent="bg-action text-on-action" onChoose={() => onChoose('UG')}
            art={<span className="font-display text-3xl font-extrabold tracking-widest opacity-95" aria-hidden="true">÷ % x² π</span>} />
          <CountryCard id="welcome-zm" name="Zambia" eyebrow="Early childhood · ages 3 to 5" blurb="Activity packs: teacher card, picture sheet, checklist and parent page."
            tags={['Nursery', 'Reception', 'ECE syllabus']} accent="bg-sun text-ink" onChoose={() => onChoose('ZM')}
            art={<span className="flex gap-2" aria-hidden="true">{(['mango-outline', 'ball-outline', 'sun-outline'] as const).map((key) => <span key={key} className="grid h-16 w-16 place-items-center rounded-full bg-surface/80"><ObjectPicture iconKey={key} size={42} /></span>)}</span>} />
        </div>
      </section>

      <section className="bg-ink py-16 text-on-action" aria-labelledby="welcome-muse-heading">
        <div className={SECTION}>
          <span className="mb-3 inline-flex items-center gap-2 rounded-pill bg-muse px-3 py-1 text-sm font-bold"><IconSparkles size={16} aria-hidden="true" />Muse by Meta</span>
          <h2 id="welcome-muse-heading" className="mb-10 text-xl">What Muse does here</h2>
          <ul className="m-0 grid list-none gap-6 p-0 lg:grid-cols-3">{MUSE.map((item) => <li key={item.title} className="rounded-card bg-white/10 p-6">
            <item.icon size={28} className="mb-3 text-sun" aria-hidden="true" />
            <h3 className="mb-1">{item.title}</h3>
            <p className="m-0 opacity-90">{item.text}</p>
          </li>)}</ul>
          <p className="mb-0 mt-8 text-md font-semibold">Muse never writes a maths answer. Nothing reaches a class without your review.</p>
        </div>
      </section>
    </main>

    <footer className={`${SECTION} flex flex-wrap items-center justify-between gap-3 py-8 text-sm text-ink-muted`}>
      <span>For teachers only. No learner names or details are collected.</span>
      {availability && <span className={`badge ${aiReady ? 'badge-muse' : 'badge-demo'}`} role="status">{availability}</span>}
    </footer>
  </div>;
}
