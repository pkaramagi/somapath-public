import { ChecksCaught } from './ChecksCaught.tsx';
import { IconSparkles } from '@tabler/icons-react';
import { mathsCoverage } from '../lib/coverage.ts';
import { useCurriculum } from '../features/curriculum/useCurriculum.ts';
import { SITE_SECTION } from './PublicLayout.tsx';

const PROMISES = [
  { title: 'Grounded in the syllabus', text: 'Every outcome is shown in its exact words, with the page it comes from. Muse never invents one.' },
  { title: 'Checked, not guessed', text: 'The studio works out every maths answer. If Muse changes a number, its story is not used.' },
  { title: 'The teacher decides', text: 'Nothing prints until a teacher has reviewed it. Marks and rubrics are proposals, not an official scheme.' },
  { title: 'No learner data', text: "SomaPath never asks for learners' names or details. Drafts stay in your browser." },
];

export function AboutPage({ onOpenStudio }: { onOpenStudio: () => void }) {
  const { catalogue } = useCurriculum();
  const coverage = catalogue.status === 'ready' ? mathsCoverage(catalogue) : [];
  return <div className={`${SITE_SECTION} max-w-[880px] py-12 max-md:py-6`}>
    <p className="mb-1 text-sm font-bold uppercase tracking-wide text-action">About SomaPath</p>
    <h1 id="step-title" tabIndex={-1} className="text-2xl max-md:text-xl">Good practice should not take a whole evening to write.</h1>
    <p className="text-md text-ink-muted">Teachers in Uganda and Zambia often have large classes, few textbooks and little time. SomaPath turns a few choices into printed practice that follows the syllabus, uses places learners know, and has answers you can trust.</p>
    <div className="mt-6 grid gap-4 md:grid-cols-2">{PROMISES.map((item) => <div key={item.title} className="rounded-card border border-line-soft bg-surface p-5 shadow-panel">
      <h2 className="mb-1 text-md">{item.title}</h2><p className="m-0 text-sm text-ink-muted">{item.text}</p></div>)}</div>
    <button type="button" className="button primary mt-6" onClick={onOpenStudio}>Open the studio</button>

    <h2 className="mt-10 text-lg">What is ready</h2>
    <p>SomaPath prepares Uganda lower-secondary mathematics workbooks, Senior 1 to Senior 4, from the NCDC syllabus (copyright 2019; we have not confirmed it is the latest edition). SomaPath is independent: NCDC has not reviewed or approved it.</p>
    {coverage.length > 0 ? <ul className="about-coverage mb-3 pl-6">{coverage.map((row) => <li key={row.grade}><strong>{row.grade}:</strong> practice for {row.outcomes === row.total ? `all ${row.total}` : `${row.outcomes} of ${row.total}`} learning outcomes, in {row.covered} of {row.topics} topics{row.outcomes === row.total ? '' : ' (partial)'}.</li>)}</ul>
      : <p>Practice is ready for some learning outcomes in each class. Other outcomes are not available yet.</p>}
    <p>English has workbooks for 32 outcomes (punctuation, grammar rewriting, letters, composition, comprehension, summary and listening) and speaking cards for 16 more. English answer keys are proposals; writing is marked by the teacher with a rubric. In Zambia, 30 early-childhood activity packs cover Nursery and Reception (15 Nursery, 15 Reception).</p>
    <p>Each Uganda workbook follows the NCDC sample papers and teacher guide: guided practice, short-response items, extended items with linked parts, and an optional Situation of Integration.</p>

    <h2 className="mt-8 text-lg">What Muse does</h2>
    <p>In AI mode, Muse (a Meta AI model) rewords the stories, writes extended items, English items and speaking cards, reads past papers and suggests clearer wording. Muse never writes a mathematics answer: the studio calculates and checks every one. In demo mode, every story is prepared in advance. All people in the stories are fictional.</p>

    <ChecksCaught />
    <h2 className="mt-8 text-lg">Sources and credits</h2>
    <ul className="text-sm">
      <li>Uganda: NCDC lower-secondary Mathematics and English syllabuses (copyright 2019).</li>
      <li>Zambia: Early Childhood Education syllabi (2024).</li>
      <li>Writing: Muse by Meta, through the Meta API.</li>
      <li>Pictures: all emojis designed by OpenMoji, the open-source emoji and icon project. License: CC BY-SA 4.0. Fonts, icons and maths/PDF libraries: see <a href="/THIRD-PARTY-NOTICES.txt">third-party licence notices</a>.</li>
    </ul>
  </div>;
}

export function TeamPage() {
  return <div className={`${SITE_SECTION} max-w-[920px] py-12 max-md:py-6`}>
    <p className="mb-1 text-sm font-bold uppercase tracking-wide text-action">Team</p>
    <h1 id="step-title" tabIndex={-1} className="text-2xl max-md:text-xl">Built for the classrooms we know.</h1>
    <div className="mt-6 grid gap-4 md:grid-cols-[1.3fr_1fr]">
      {/* Placeholders in square brackets: the owner fills these in. Nothing about real people is invented. */}
      <div className="flex gap-4 rounded-card border border-line-soft bg-surface p-5 shadow-panel max-md:flex-col">
        <div className="grid h-24 w-24 flex-none place-items-center rounded-card border-2 border-dashed border-line text-center text-sm text-ink-muted">Photo<br />(to add)</div>
        <div><h2 className="mb-0 text-lg">[Your name]</h2><p className="mb-2 font-bold text-action">Founder and developer</p>
          <p className="mb-2 text-sm text-ink-muted">[Two or three sentences in your own words: where you are from, why you built SomaPath, and your link to teaching in Uganda and Zambia.]</p>
          <p className="m-0 text-sm font-bold">[Contact or profile link]</p></div>
      </div>
      <div className="rounded-card bg-ink p-5 text-on-action shadow-panel">
        <p className="mb-1 inline-flex items-center gap-2 font-bold text-muse-border"><IconSparkles size={18} aria-hidden="true" />AI partner</p>
        <h2 className="mb-1 text-lg">Muse by Meta</h2>
        <p className="m-0 text-sm opacity-90">Writes stories, questions, speaking cards and plans. The studio checks every answer; a teacher checks every page.</p>
      </div>
    </div>
    <h2 className="mt-8 text-lg">With thanks</h2>
    <div className="grid gap-3 md:grid-cols-3">
      <div className="rounded-card border-2 border-dashed border-line-soft p-4 text-sm text-ink-muted"><strong className="block text-ink">[Teacher reviewers]</strong>Add the teachers who tried SomaPath, with their permission.</div>
      <div className="rounded-card border-2 border-dashed border-line-soft p-4 text-sm text-ink-muted"><strong className="block text-ink">[Schools]</strong>Only with their permission.</div>
      <div className="rounded-card border border-line-soft bg-surface p-4 text-sm"><strong className="block">Open source</strong>OpenMoji, Tailwind CSS, React, Fastify and the open-source community.</div>
    </div>
  </div>;
}
