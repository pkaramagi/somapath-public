import { useModelProvider } from '../features/workbook/useModelProvider.ts';

export type Country = 'UG' | 'ZM';

const MUSE_CARDS = [
  {
    title: 'Muse writes the practice',
    text: 'New exam-style items with linked parts, stories set where your learners live, and early-years activities. SomaPath calculates every answer and checks every item before you see it.',
  },
  {
    title: 'Muse reads a past paper',
    text: 'Photograph an exam page. Muse matches each question to a syllabus outcome, and SomaPath builds fresh, checked practice for it.',
  },
  {
    title: 'Muse checks the wording',
    text: 'Muse reads a draft and suggests clearer English for learners still learning the language. You choose what to apply.',
  },
];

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
      <div className="context-brand"><img src="/favicon-64.png" alt="" width={28} height={28} /><span>SomaPath</span></div>
      <h1 id="step-title" tabIndex={-1}>Printable practice from the exact syllabus</h1>
      <p className="welcome-lead">Muse writes it. Code checks it. You review it, then print it.</p>
    </header>

    <section className="welcome-cards" aria-labelledby="welcome-muse-heading">
      <h2 id="welcome-muse-heading">What Muse does here</h2>
      <ul>{MUSE_CARDS.map((card) => <li key={card.title} className="welcome-card">
        <h3>{card.title}</h3>
        <p>{card.text}</p>
      </li>)}</ul>
      <p className="welcome-check">Muse never writes a mathematics answer, and nothing reaches a class without a teacher's review.</p>
    </section>

    <section aria-labelledby="welcome-country-heading">
      <h2 id="welcome-country-heading">Choose where you teach</h2>
      <div className="welcome-countries">
        <button type="button" className="welcome-country" aria-labelledby="welcome-ug-name" aria-describedby="welcome-ug-desc" onClick={() => onChoose('UG')}>
          <strong id="welcome-ug-name">Uganda</strong>
          <span id="welcome-ug-desc">Lower secondary, Senior 1 to 4. Mathematics and English. A student workbook and a separate answer key with full working.</span>
        </button>
        <button type="button" className="welcome-country" aria-labelledby="welcome-zm-name" aria-describedby="welcome-zm-desc" onClick={() => onChoose('ZM')}>
          <strong id="welcome-zm-name">Zambia</strong>
          <span id="welcome-zm-desc">Early childhood, ages 3 to 5. Nursery and Reception. Activity packs: a teacher card, a picture sheet, an observation checklist and a parent page.</span>
        </button>
      </div>
    </section>

    <section className="welcome-modes" aria-labelledby="welcome-modes-heading">
      <h2 id="welcome-modes-heading">Two modes</h2>
      <p><strong>Demo</strong> uses prepared content and needs no key. <strong>AI (Muse)</strong> sends each request to Muse through Meta's Model API. The switch is at the top of the studio.</p>
      {availability && <p role="status">{availability}</p>}
      <p className="field-help">For teachers only: no learner names or details are collected. SomaPath is independent; the curriculum bodies have not reviewed it. Syllabus wording is quoted exactly from the official documents.</p>
    </section>
  </main>;
}
