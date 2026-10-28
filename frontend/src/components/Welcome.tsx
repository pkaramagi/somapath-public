import { useModelProvider } from '../features/workbook/useModelProvider.ts';

export type Country = 'UG' | 'ZM';

const MUSE_CARDS = [
  {
    step: '01',
    title: 'Muse writes the practice',
    text: 'New exam-style items with linked parts, stories set where your learners live, and early-years activities. SomaPath calculates every answer and checks every item before you see it.',
  },
  {
    step: '02',
    title: 'Muse reads a past paper',
    text: 'Photograph an exam page. Muse matches each question to a syllabus outcome, and SomaPath builds fresh, checked practice for it.',
  },
  {
    step: '03',
    title: 'Muse checks the wording',
    text: 'Muse reads a draft and suggests clearer English for learners still learning the language. You choose what to apply.',
  },
];

const COUNTRY_CARD = 'group flex min-h-[168px] cursor-pointer flex-col justify-between gap-3 rounded-card border-2 border-t-[5px] border-line-soft border-t-action bg-surface p-6 text-left text-inherit shadow-card transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:border-action hover:shadow-lift focus-visible:-translate-y-0.5 focus-visible:border-action focus-visible:shadow-lift';
const CHIP = 'rounded-pill border border-line-soft bg-surface-subtle px-2.5 py-[3px] text-sm font-semibold text-ink-muted';
const CHIP_ACCENT = 'rounded-pill border border-success-border bg-success-bg px-2.5 py-[3px] text-sm font-semibold text-success';

function HeroSheetIllustration() {
  return <svg className="h-auto w-full max-w-[280px] justify-self-center" viewBox="0 0 280 200" aria-hidden="true" fill="none">
    {/* Back sheet: Answer Key */}
    <rect x="64" y="14" width="176" height="164" rx="4" fill="#EBF0FA" stroke="#1B3664" strokeWidth="2" transform="rotate(4 152 96)" />
    <rect x="86" y="28" width="68" height="14" rx="3" fill="#1B5E34" transform="rotate(4 152 96)" />
    {/* Front sheet: Student A4 Workbook */}
    <rect x="34" y="18" width="184" height="168" rx="3" fill="#FFFFFF" stroke="#16202E" strokeWidth="2" />
    <rect x="34" y="18" width="184" height="28" rx="2" fill="#1B3664" />
    <rect x="46" y="28" width="84" height="8" rx="2" fill="#FFFFFF" opacity="0.9" />
    <rect x="166" y="26" width="40" height="12" rx="6" fill="#0A6B6B" />
    {/* Story / Diagram Box */}
    <rect x="46" y="56" width="160" height="44" rx="4" fill="#F8FAFC" stroke="#D1D8E2" strokeWidth="1.5" />
    <circle cx="64" cy="78" r="10" fill="#E4F3F3" stroke="#0A6B6B" strokeWidth="1.8" />
    <path d="M60 78l3 3 6-6" stroke="#0A6B6B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="82" y="66" width="110" height="7" rx="2" fill="#16202E" opacity="0.8" />
    <rect x="82" y="79" width="88" height="6" rx="2" fill="#465365" opacity="0.6" />
    {/* Question & writing lines */}
    <rect x="46" y="112" width="18" height="8" rx="2" fill="#0A6B6B" />
    <rect x="70" y="112" width="124" height="8" rx="2" fill="#16202E" opacity="0.85" />
    <line x1="46" y1="134" x2="206" y2="134" stroke="#D1D8E2" strokeWidth="1.5" strokeDasharray="4 3" />
    <line x1="46" y1="150" x2="206" y2="150" stroke="#D1D8E2" strokeWidth="1.5" strokeDasharray="4 3" />
    {/* Verified Check Stamp */}
    <circle cx="212" cy="154" r="22" fill="#E6F4EC" stroke="#1B5E34" strokeWidth="2" />
    <path d="M203 154l6 6 12-12" stroke="#1B5E34" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

/**
 * The first screen: what SomaPath does, what Muse does in it, and where the teacher teaches.
 * The country choice is remembered, so this screen appears again only when the teacher asks for it.
 */
export function Welcome({ onChoose }: { onChoose: (country: Country) => void }) {
  const { state } = useModelProvider();
  const availability = state.status === 'ready'
    ? (state.available.includes('meta') ? 'AI (Muse) is available on this server.' : 'This server runs in demo mode: no Meta API key is set.')
    : state.status === 'error' ? 'The drafting service could not be reached yet.' : null;

  return <main id="main" className="mx-auto grid max-w-content gap-8 px-4 pb-12 pt-6">
    <header className="grid items-center gap-6 rounded-card border-b-4 border-action bg-official p-6 text-on-action shadow-card lg:grid-cols-[minmax(0,1fr)_260px] lg:p-8">
      <div>
        <div className="flex flex-wrap items-center gap-2 text-md font-bold">
          <img src="/favicon-64.png" alt="" width={32} height={32} className="rounded-control bg-surface p-0.5" />
          <span>SomaPath</span>
          <span className="ml-1 rounded-pill border border-white/35 bg-white/15 px-2.5 py-0.5 text-sm font-semibold">For Teachers &amp; Parents</span>
        </div>
        <h1 id="step-title" tabIndex={-1} className="mb-2 mt-3 text-2xl tracking-[-0.02em] text-inherit">Printable practice from the exact syllabus</h1>
        <p className="mb-4 max-w-[54ch] text-md opacity-95">Muse writes it. Code checks it. You review it, then print it.</p>
        <ul className="m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0 text-sm font-semibold" aria-label="Key studio guarantees">
          {['Exact syllabus wording', 'Every maths answer calculated by code', 'Separate student & teacher A4 PDFs'].map((point) =>
            <li key={point} className="inline-flex items-center gap-1.5 rounded-pill bg-white/10 px-3 py-1 before:font-bold before:text-success-tick before:content-['✓']">{point}</li>)}
        </ul>
      </div>
      <HeroSheetIllustration />
    </header>

    <section aria-labelledby="welcome-country-heading">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="welcome-country-heading" className="mb-0">Choose where you teach</h2>
        <span className="field-help">Pick a curriculum studio to start building printable sheets</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <button type="button" className={COUNTRY_CARD} aria-labelledby="welcome-ug-name" aria-describedby="welcome-ug-desc" onClick={() => onChoose('UG')}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="mb-0.5 block text-sm font-bold text-official">Lower Secondary · Senior 1 to 4</span>
              <strong id="welcome-ug-name" className="block text-xl text-ink">Uganda</strong>
            </div>
            <span className="inline-flex items-center whitespace-nowrap rounded-pill bg-action-tint px-3.5 py-1.5 text-sm font-bold text-action group-hover:bg-action group-hover:text-on-action" aria-hidden="true">Open studio →</span>
          </div>
          <span id="welcome-ug-desc" className="leading-[1.55] text-ink-muted">Lower secondary, Senior 1 to 4. Mathematics and English. A student workbook and a separate answer key with full working.</span>
          <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line-soft pt-3" aria-hidden="true">
            <span className={CHIP}>Page 1: Learn the idea</span>
            <span className={CHIP}>Guided &amp; Exam Items</span>
            <span className={CHIP_ACCENT}>Separate Answer Key</span>
          </div>
        </button>

        <button type="button" className={COUNTRY_CARD} aria-labelledby="welcome-zm-name" aria-describedby="welcome-zm-desc" onClick={() => onChoose('ZM')}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="mb-0.5 block text-sm font-bold text-official">Early Childhood · Ages 3 to 5</span>
              <strong id="welcome-zm-name" className="block text-xl text-ink">Zambia</strong>
            </div>
            <span className="inline-flex items-center whitespace-nowrap rounded-pill bg-action-tint px-3.5 py-1.5 text-sm font-bold text-action group-hover:bg-action group-hover:text-on-action" aria-hidden="true">Open studio →</span>
          </div>
          <span id="welcome-zm-desc" className="leading-[1.55] text-ink-muted">Early childhood, ages 3 to 5. Nursery and Reception. Activity packs: a teacher card, a picture sheet, an observation checklist and a parent page.</span>
          <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line-soft pt-3" aria-hidden="true">
            <span className={CHIP}>1. Teacher Card</span>
            <span className={CHIP}>2. Picture Sheet</span>
            <span className={CHIP}>3. Checklist</span>
            <span className={CHIP_ACCENT}>4. Parent Page</span>
          </div>
        </button>
      </div>
    </section>

    <section aria-labelledby="welcome-muse-heading">
      <h2 id="welcome-muse-heading">What Muse does here</h2>
      <ul className="m-0 grid list-none gap-3 p-0 lg:grid-cols-3">{MUSE_CARDS.map((card) => <li key={card.title} className="flex flex-col gap-2 rounded-card border border-line-soft bg-surface p-4 shadow-panel">
        <span className="inline-flex h-6 w-8 items-center justify-center rounded-md bg-official-bg text-sm font-bold text-official" aria-hidden="true">{card.step}</span>
        <h3 className="m-0 text-base text-ink">{card.title}</h3>
        <p className="m-0 text-sm leading-[1.55] text-ink-muted">{card.text}</p>
      </li>)}</ul>
      <p className="mb-0 mt-3 rounded-control border-l-4 border-action bg-action-tint px-4 py-3 font-semibold text-ink">Muse never writes a mathematics answer, and nothing reaches a class without a teacher&apos;s review.</p>
    </section>

    <section className="rounded-card border border-line-soft bg-surface px-5 py-4 shadow-panel" aria-labelledby="welcome-modes-heading">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 id="welcome-modes-heading" className="m-0 text-md">Two modes</h2>
        {availability && <p className="m-0 rounded-pill bg-official-bg px-3 py-1 text-sm font-semibold text-official" role="status">{availability}</p>}
      </div>
      <p className="max-w-[75ch]"><strong>Demo</strong> uses prepared content and needs no key. <strong>AI (Muse)</strong> sends each request to Muse through Meta&apos;s Model API. The switch is at the top of the studio.</p>
      <p className="field-help mb-0 max-w-[75ch]">For teachers only: no learner names or details are collected. SomaPath is independent; the curriculum bodies have not reviewed it. Syllabus wording is quoted exactly from the official documents.</p>
    </section>
  </main>;
}
