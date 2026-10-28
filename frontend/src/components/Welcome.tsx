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

function HeroSheetIllustration() {
  return <svg className="welcome-hero-art" viewBox="0 0 280 200" aria-hidden="true" fill="none">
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

  return <main id="main" className="welcome">
    <header className="welcome-hero">
      <div className="welcome-hero-copy">
        <div className="context-brand">
          <img src="/favicon-64.png" alt="" width={32} height={32} />
          <span>SomaPath</span>
          <span className="hero-pill">For Teachers &amp; Parents</span>
        </div>
        <h1 id="step-title" tabIndex={-1}>Printable practice from the exact syllabus</h1>
        <p className="welcome-lead">Muse writes it. Code checks it. You review it, then print it.</p>
        <ul className="welcome-highlights" aria-label="Key studio guarantees">
          <li>Exact syllabus wording</li>
          <li>Every maths answer calculated by code</li>
          <li>Separate student &amp; teacher A4 PDFs</li>
        </ul>
      </div>
      <HeroSheetIllustration />
    </header>

    <section className="welcome-country-section" aria-labelledby="welcome-country-heading">
      <div className="section-header-row">
        <h2 id="welcome-country-heading">Choose where you teach</h2>
        <span className="field-help">Pick a curriculum studio to start building printable sheets</span>
      </div>
      <div className="welcome-countries">
        <button type="button" className="welcome-country" aria-labelledby="welcome-ug-name" aria-describedby="welcome-ug-desc" onClick={() => onChoose('UG')}>
          <div className="country-card-top">
            <div>
              <span className="country-eyebrow">Lower Secondary · Senior 1 to 4</span>
              <strong id="welcome-ug-name">Uganda</strong>
            </div>
            <span className="country-cta-badge" aria-hidden="true">Open studio →</span>
          </div>
          <span id="welcome-ug-desc" className="country-desc">Lower secondary, Senior 1 to 4. Mathematics and English. A student workbook and a separate answer key with full working.</span>
          <div className="country-preview-strip" aria-hidden="true">
            <span className="preview-chip">Page 1: Learn the idea</span>
            <span className="preview-chip">Guided &amp; Exam Items</span>
            <span className="preview-chip preview-chip-accent">Separate Answer Key</span>
          </div>
        </button>

        <button type="button" className="welcome-country" aria-labelledby="welcome-zm-name" aria-describedby="welcome-zm-desc" onClick={() => onChoose('ZM')}>
          <div className="country-card-top">
            <div>
              <span className="country-eyebrow">Early Childhood · Ages 3 to 5</span>
              <strong id="welcome-zm-name">Zambia</strong>
            </div>
            <span className="country-cta-badge" aria-hidden="true">Open studio →</span>
          </div>
          <span id="welcome-zm-desc" className="country-desc">Early childhood, ages 3 to 5. Nursery and Reception. Activity packs: a teacher card, a picture sheet, an observation checklist and a parent page.</span>
          <div className="country-preview-strip" aria-hidden="true">
            <span className="preview-chip">1. Teacher Card</span>
            <span className="preview-chip">2. Picture Sheet</span>
            <span className="preview-chip">3. Checklist</span>
            <span className="preview-chip preview-chip-accent">4. Parent Page</span>
          </div>
        </button>
      </div>
    </section>

    <section className="welcome-cards" aria-labelledby="welcome-muse-heading">
      <h2 id="welcome-muse-heading">What Muse does here</h2>
      <ul>{MUSE_CARDS.map((card) => <li key={card.title} className="welcome-card">
        <span className="welcome-card-step" aria-hidden="true">{card.step}</span>
        <h3>{card.title}</h3>
        <p>{card.text}</p>
      </li>)}</ul>
      <p className="welcome-check">Muse never writes a mathematics answer, and nothing reaches a class without a teacher&apos;s review.</p>
    </section>

    <section className="welcome-modes" aria-labelledby="welcome-modes-heading">
      <div className="welcome-modes-head">
        <h2 id="welcome-modes-heading">Two modes</h2>
        {availability && <p className="availability-pill" role="status">{availability}</p>}
      </div>
      <p><strong>Demo</strong> uses prepared content and needs no key. <strong>AI (Muse)</strong> sends each request to Muse through Meta&apos;s Model API. The switch is at the top of the studio.</p>
      <p className="field-help">For teachers only: no learner names or details are collected. SomaPath is independent; the curriculum bodies have not reviewed it. Syllabus wording is quoted exactly from the official documents.</p>
    </section>
  </main>;
}
