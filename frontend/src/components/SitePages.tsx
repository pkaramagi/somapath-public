import { ChecksCaught } from './ChecksCaught.tsx';
import { IconBook2, IconBulb, IconMessage2, IconPrinter, IconRoute, IconShieldCheck, IconSparkles, IconUserCheck } from '@tabler/icons-react';
import phillipPhoto from '../assets/phillip-karamagi.webp';
import { mathsCoverage } from '../lib/coverage.ts';
import { useCurriculum } from '../features/curriculum/useCurriculum.ts';
import { SITE_SECTION } from './PublicLayout.tsx';
import { navigate } from '../lib/router.ts';

const PROMISES = [
  { icon: <IconBook2 size={22} aria-hidden="true" />, title: 'Start from the curriculum', text: 'The exact outcome and its source stay visible. Available practice is linked to the verified catalogue.' },
  { icon: <IconShieldCheck size={22} aria-hidden="true" />, title: 'Make the checks visible', text: 'Maths answers come from checked question data. Generated content that fails a check is refused or keeps a labelled prepared version.' },
  { icon: <IconUserCheck size={22} aria-hidden="true" />, title: 'Keep the teacher in charge', text: 'Read, edit and review the draft before export. Proposed scores and rubrics support your assessment.' },
  { icon: <IconPrinter size={22} aria-hidden="true" />, title: 'Prepare a printable resource', text: 'Preview the real A4 PDFs and download the learner and teacher materials your lesson needs.' },
];

const STEPS = [
  { title: 'Choose the learning goal', text: 'Select a country, class and supported outcome or competence. Read its exact wording and source, then choose the size and settings for your resource.' },
  { title: 'Generate a labelled draft', text: 'Use prepared demo content or choose AI mode. Generated and prepared material are identified, and the studio runs its supported checks.' },
  { title: 'Check and edit', text: 'Read the learner tasks and teacher guidance, inspect the answers and pictures, and make changes. Fix blocking issues and read the notes. Failed requests keep existing edits.' },
  { title: 'Preview, review and download', text: 'Open the real A4 PDFs and confirm your review before export. Uganda workbooks have separate learner and teacher files; Zambia packs can be downloaded together or page by page.' },
];

const SECTION = 'mt-12 max-md:mt-10';
const PANEL = 'rounded-card border border-line-soft bg-surface p-6 shadow-panel max-md:p-5';

export function AboutPage({ onOpenStudio }: { onOpenStudio: () => void }) {
  const { catalogue } = useCurriculum();
  const coverage = catalogue.status === 'ready' ? mathsCoverage(catalogue) : [];
  return <div className={`${SITE_SECTION} max-w-[1040px] py-12 max-md:py-6 [&_p]:max-w-[75ch]`}>
    <div className="grid items-center gap-8 lg:grid-cols-[1.5fr_1fr]">
      <div>
        <p className="mb-1 text-sm font-bold text-action">About SomaPath</p>
        <h1 id="step-title" tabIndex={-1} className="text-2xl max-md:text-xl">From a curriculum outcome to practice your class can use.</h1>
        <p className="mb-0 text-md text-ink-muted">SomaPath is a teaching preparation app for Uganda and Zambia. It brings curriculum references, AI-assisted drafting, content checks and printable resources into a workflow where the teacher makes the final decision.</p>
      </div>
      <section aria-labelledby="name-heading" className="rounded-card border border-warn-border bg-sun-tint p-6 max-md:p-5">
        <h2 id="name-heading" className="mb-3 text-md">Where the name comes from</h2>
        <dl className="m-0 grid gap-3">
          <div><dt className="font-display text-xl font-extrabold"><span lang="sw">soma</span> <span className="text-sm font-bold text-ink-muted">Swahili</span></dt><dd className="m-0">read, study</dd></div>
          <div><dt className="font-display text-xl font-extrabold"><span lang="lg">okusoma</span> <span className="text-sm font-bold text-ink-muted">Luganda</span></dt><dd className="m-0">to read, to study</dd></div>
        </dl>
        <p className="mb-0 mt-4 border-t border-warn-border pt-4 text-sm">A path is the way from one place to the next. SomaPath is a path for learning: from a syllabus outcome to a lesson that a class can read and study.</p>
      </section>
    </div>

    <section className={SECTION} aria-labelledby="why-heading">
      <h2 id="why-heading" className="text-xl">Why this project exists</h2>
      <p>Turning a syllabus outcome into a lesson takes several kinds of work: choosing a meaningful situation, explaining a new idea, setting questions, checking the working and preparing pages learners can use. That preparation also needs language and examples that make sense in the classroom.</p>
      <p>SomaPath starts with a source-checked learning goal and helps build the material around it. A teacher can follow the same draft from its curriculum reference through editing and review to the printed page. Fictional stories use familiar places and practical tasks, with simple English and explicit numbers and units.</p>
      <ul className="m-0 mt-6 grid list-none gap-4 p-0 md:grid-cols-2">{PROMISES.map((item) => <li key={item.title} className={`${PANEL} flex gap-4`}>
        <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-action-tint text-action">{item.icon}</span>
        <div><h3 className="mb-1 text-md">{item.title}</h3><p className="m-0 text-sm text-ink-muted">{item.text}</p></div></li>)}</ul>
    </section>

    <section className={SECTION} aria-labelledby="draft-heading">
      <h2 id="draft-heading" className="text-xl">One draft, from source to print</h2>
      <ol className="m-0 mt-5 grid list-none gap-x-8 gap-y-5 p-0 md:grid-cols-2">{STEPS.map((step, index) => <li key={step.title} className="flex gap-4">
        <span className="step-dot">{index + 1}</span>
        <div><h3 className="mb-1 text-md">{step.title}</h3><p className="m-0 text-ink-muted">{step.text}</p></div></li>)}</ol>
      <button type="button" className="button primary mt-6" onClick={onOpenStudio}>Open the studio</button>
    </section>

    <section className={SECTION} aria-labelledby="make-heading">
      <h2 id="make-heading" className="text-xl">What you can make today</h2>
      <div className={`${PANEL} mt-5 border-t-4 border-t-action`}>
        <h3 className="text-lg">Uganda: lower-secondary practice</h3>
        <div className="grid gap-x-8 md:grid-cols-2">
          <div>
            <h4 className="mb-1 mt-3 font-display text-base font-bold">Mathematics</h4>
            <p>Mathematics covers selected learning outcomes from Senior 1 to Senior 4. Workbooks combine a learning guide, guided practice, short-response questions and extended items with linked parts. Mathematics can also include a Situation of Integration. Some broad outcomes are only partly exercised, even where every outcome in a class has practice.</p>
            {coverage.length > 0 ? <ul className="about-coverage mb-3 pl-6">{coverage.map((row) => <li key={row.grade}><strong>{row.grade}:</strong> practice for {row.outcomes === row.total ? `all ${row.total}` : `${row.outcomes} of ${row.total}`} learning outcomes, in {row.covered} of {row.topics} topics{row.outcomes === row.total ? '' : ' (partial)'}.</li>)}</ul>
              : <p>The studio lists the available outcomes for each class. Overall curriculum coverage is still partial.</p>}
          </div>
          <div>
            <h4 className="mb-1 mt-3 font-display text-base font-bold">English</h4>
            <p>English has workbooks for 32 outcomes, including punctuation, grammar rewriting, letters, composition, comprehension, summary and listening, plus reviewed speaking cards for 16 outcomes. Teachers assess writing, speaking and other open responses using proposed guidance and rubrics.</p>
            <p>For English speaking cards and listening scripts, teachers can play useful phrases or passages with Listen, Slow and Stop controls on Check. Audio uses an available browser/device English voice, identified separately from Muse. Teachers check the voice and guide listen-and-repeat practice; speaking is assessed by listening, with no recording or automated pronunciation score.</p>
          </div>
        </div>
        <p className="mb-0 border-t border-line-soft pt-4">The learners’ copy and teacher’s copy are separate PDFs. Maths keys show the full working. You can also prepare a term plan, build a mathematics term test and draft a separate 40-minute lesson plan from a workbook.</p>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <div className={`${PANEL} border-t-4 border-t-sun`}>
          <h3 className="text-lg">Zambia: early-childhood activity packs</h3>
          <p>There are 30 implemented packs: 15 for Nursery and 15 for Reception. The learning areas are Pre-Mathematics and Science, and English Language. Each pack includes a teacher card, an observation checklist and a take-home assignment. Activities that need one also have a picture sheet, with optional extra practice pages.</p>
          <p className="mb-0">Adults guide the activity and observe the learner. These packs have no marks or answer key. Preview and download a whole pack or individual pages, in colour or black and white.</p>
        </div>
        <div className={`${PANEL} border-t-4 border-t-official`}>
          <h3 className="text-lg">School-ready print headings</h3>
          <p className="mb-0">Optional print settings add a school name, logo, document heading, date and instructions. They are saved on the current device and used for document rendering, never sent to Muse. Learner names and admission numbers remain blank for handwriting. The curriculum source, provider labels and review status stay visible.</p>
        </div>
      </div>
    </section>

    <section className={SECTION} aria-labelledby="muse-heading">
      <h2 id="muse-heading" className="text-xl">How Muse and the checks work together</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-card border border-muse-border bg-muse-tint p-6 max-md:p-5">
          <h3 className="mb-2 flex items-center gap-2 text-md text-muse"><IconSparkles size={20} aria-hidden="true" />Muse writes</h3>
          <p>Muse by Meta drafts teaching stories, supported extended maths items and English activities. It can read an uploaded past paper to suggest matching catalogue outcomes, review wording for the teacher to accept, and draft term plans, test plans and lesson plans. Reviewed speaking-card sets are also available from material Muse wrote ahead of time.</p>
          <p className="mb-0">Muse Image can draw selected Uganda story illustrations and Zambia counting pictures.</p>
        </div>
        <div className="rounded-card border border-action-border bg-action-tint p-6 max-md:p-5">
          <h3 className="mb-2 flex items-center gap-2 text-md text-action"><IconShieldCheck size={20} aria-hidden="true" />The studio checks</h3>
          <p>The curriculum catalogue supplies the learning goals and references. The studio calculates maths answers and full working from structured question data, then checks the draft’s structure, quantities, units and other supported rules. English checks cover supported structures and passage evidence; teachers judge the learner’s actual writing and speech. Drawing and construction tasks also need human assessment.</p>
          <p className="mb-0">SAM 3.1 checks specified objects, counts, people and text before a picture is accepted. Teachers still review the picture. Mathematical diagrams are drawn by code from checked data; other sheets use reviewed OpenMoji and studio drawings.</p>
        </div>
      </div>
      <p className="mt-4 text-ink-muted">When generated content fails a check, the app makes that visible and retains labelled prepared content where supported. Failed requests keep existing edits. Demo mode uses prepared content with no live model call and is always labelled.</p>
      <ChecksCaught />
    </section>

    <section className={`${SECTION} flex items-center gap-6 rounded-card border border-line-soft bg-paper-warm p-6 max-md:flex-col max-md:items-start max-md:p-5`} aria-labelledby="feedback-heading">
      <div className="flex-1">
        <h2 id="feedback-heading" className="mb-1 text-lg">Help improve the classroom workflow</h2>
        <p className="mb-0 text-ink-muted">Try preparing one resource and share what helped or needs to change. The teacher feedback form works without an account. You can copy or download your response and share it manually; it is not submitted online. Anonymous quotation is optional.</p>
      </div>
      <a href="/feedback" className="button secondary flex-none" onClick={(event) => { event.preventDefault(); navigate('/feedback'); window.scrollTo({ top: 0 }); }}><IconMessage2 size={18} aria-hidden="true" />Give teacher feedback</a>
    </section>

    <div className={`${SECTION} grid gap-8 md:grid-cols-2`}>
      <section aria-labelledby="limits-heading">
        <h2 id="limits-heading" className="text-lg">Current limits and next steps</h2>
        <p>This is a working prototype with partial curriculum coverage. Automated checks cover specific rules; teachers remain responsible for whether a resource suits their class. Scores and rubrics are proposals, not an official assessment scheme. Priorities include broader practice coverage, classroom feedback and further testing on phones and printers.</p>
        <p className="mb-0">Uganda source documents carry copyright 2019; we have not confirmed that they are the latest editions. SomaPath is independent: NCDC has not reviewed or approved it. Neither CDC Zambia nor Zambia’s Ministry of Education has approved it.</p>
      </section>
      <section aria-labelledby="privacy-heading">
        <h2 id="privacy-heading" className="text-lg">Your drafts and privacy</h2>
        <p>Teachers and caregivers use the app; learners use the printed resources. There are no learner accounts or class lists, and the app does not ask for learner names or personal details. Keep that information out of optional context and uploaded papers.</p>
        <p className="mb-0">No sign-in is needed for the current version. Current workbook drafts and activity packs are saved in this browser when storage is available; term tools use browser-session storage. In AI mode, requests are processed by the server and the configured model provider. Download PDFs to keep your own copies.</p>
      </section>
    </div>

    <section className={`${SECTION} border-t border-line-soft pt-8`} aria-labelledby="credits-heading">
      <h2 id="credits-heading" className="text-lg">Sources and credits</h2>
      <dl className="m-0 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-[11rem_1fr]">
        <dt className="font-bold">Uganda curriculum</dt><dd className="m-0">National Curriculum Development Centre (NCDC), <em>Mathematics Syllabus</em> and <em>English Language Syllabus</em>, Lower Secondary Curriculum (2019).</dd>
        <dt className="font-bold">Zambia curriculum</dt><dd className="m-0">Curriculum Development Centre (CDC), <em>Early Childhood Education Syllabi, 3 to 5 Years</em>. Zambia Educational Publishing House, 2024.</dd>
        <dt className="font-bold">Writing</dt><dd className="m-0">Muse Spark by Meta, hosted by Meta or the backup host, Baseten.</dd>
        <dt className="font-bold">Generated pictures</dt><dd className="m-0">Muse Image by Meta, checked with SAM 3.1 by Meta. Accepted drawings carry a credit on the printed page.</dd>
        <dt className="font-bold">Emoji pictures</dt><dd className="m-0">All emojis designed by OpenMoji – the open-source emoji and icon project. License: <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>. Other drawings are made by the studio.</dd>
        <dt className="font-bold">Software and fonts</dt><dd className="m-0">Fonts, icons and maths/PDF libraries: see <a href="/THIRD-PARTY-NOTICES.txt">third-party licence notices</a>.</dd>
      </dl>
    </section>
  </div>;
}

const CRAFT = ['Curriculum source review', 'Question design', 'Software development', 'Print layout'];
const TOOLS = ['Muse Spark', 'Muse Image', 'SAM 3.1', 'React', 'TypeScript', 'Fastify', 'Tailwind CSS', 'OpenMoji'];

export function TeamPage() {
  return <div className={`${SITE_SECTION} max-w-[1040px] py-12 max-md:py-6`}>
    <p className="mb-1 text-sm font-bold text-action">Creator</p>
    <h1 id="step-title" tabIndex={-1} className="text-2xl max-md:text-xl">Making curriculum goals usable in the classroom.</h1>

    <section aria-labelledby="creator-name" className="mt-8 overflow-hidden rounded-card border border-line-soft bg-surface shadow-panel">
      <div className="h-24 bg-[radial-gradient(600px_200px_at_85%_0%,var(--color-sun-tint),transparent),radial-gradient(500px_200px_at_0%_100%,var(--color-action-tint),transparent)] max-md:h-16" aria-hidden="true" />
      <div className="grid gap-8 px-8 pb-8 md:grid-cols-[176px_1fr] max-md:gap-4 max-md:px-5 max-md:pb-6">
        <img src={phillipPhoto} alt="Phillip Karamagi" width={176} height={176} className="-mt-16 h-44 w-44 rounded-full border-[6px] border-surface object-cover shadow-panel max-md:-mt-12 max-md:h-32 max-md:w-32" />
        <div className="min-w-0 md:pt-4">
          <h2 id="creator-name" className="mb-1 text-2xl max-md:text-xl">Phillip Karamagi</h2>
          <p className="mb-4 font-bold text-action">Creator and developer · Uganda and Zambia</p>
          <p className="max-w-[62ch]">I am building SomaPath as an independent project to help teachers prepare learning materials for Uganda and Zambia. My focus is practical: a clear learning goal, a useful explanation, well-checked questions and a page that works in print.</p>
          <p className="max-w-[62ch]">I design and develop the app. Muse by Meta helps draft the material, the studio runs its checks, and the teacher reviews the result.</p>
          <h3 className="mb-2 mt-5 text-sm text-ink-muted">The work brings together</h3>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">{CRAFT.map((item) => <li key={item} className="rounded-pill border border-action-border bg-action-tint px-3 py-1 text-sm font-bold text-action">{item}</li>)}</ul>
        </div>
      </div>
    </section>

    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <section aria-labelledby="idea-heading" className="flex gap-4 rounded-card border border-line-soft bg-surface p-6 shadow-panel max-md:p-5">
        <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-sun-tint text-ink"><IconBulb size={22} aria-hidden="true" /></span>
        <div><h2 id="idea-heading" className="mb-1 text-md">The idea behind the work</h2>
          <p className="m-0 text-ink-muted">A classroom resource needs clear language, consistent numbers, space to work and guidance for the adult using it. I want teachers to be able to trace a draft back to its learning goal, see what was checked, change what needs changing and print it with confidence in their own review.</p></div>
      </section>
      <section aria-labelledby="next-heading" className="flex gap-4 rounded-card border border-line-soft bg-surface p-6 shadow-panel max-md:p-5">
        <span className="grid h-10 w-10 flex-none place-items-center rounded-full bg-official-bg text-official"><IconRoute size={22} aria-hidden="true" /></span>
        <div><h2 id="next-heading" className="mb-1 text-md">What comes next</h2>
          <p className="m-0 text-ink-muted">My priorities are classroom feedback, broader coverage of the verified curriculum and a reliable experience on phones and everyday printers. Each addition should keep the teacher’s review central to the workflow.</p></div>
      </section>
    </div>

    <section aria-labelledby="built-heading" className="mt-10 border-t border-line-soft pt-8">
      <h2 id="built-heading" className="text-lg">Built with Meta models and open-source tools</h2>
      <p className="max-w-[65ch]">SomaPath uses Muse Spark, Muse Image and SAM 3.1 by Meta, with React, TypeScript, Fastify, Tailwind CSS, OpenMoji and other open-source libraries. It is created and maintained by Phillip Karamagi.</p>
      <ul className="m-0 mb-4 flex list-none flex-wrap gap-2 p-0">{TOOLS.map((tool, index) => <li key={tool} className={`rounded-pill border px-3 py-1 text-sm font-bold ${index < 3 ? 'border-muse-border bg-muse-tint text-muse' : 'border-line-soft bg-surface text-ink-muted'}`}>{tool}</li>)}</ul>
      <a href="/THIRD-PARTY-NOTICES.txt" className="inline-flex min-h-11 items-center font-bold">Read the software and picture credits</a>
    </section>
  </div>;
}

/** What leaves the device, where it goes and what is kept. Written from what the app does; keep it current when that changes. */
export function PrivacyPage() {
  const section = 'mt-8 text-lg';
  const text = 'max-w-[65ch]';
  return <div className={`${SITE_SECTION} max-w-[920px] py-12 max-md:py-6`}>
    <p className="mb-1 text-sm font-bold text-action">Privacy</p>
    <h1 id="step-title" tabIndex={-1} className="text-2xl max-md:text-xl">What SomaPath keeps, and where your work goes.</h1>
    <p className={`${text} mt-4`}>SomaPath is for teachers and other adults preparing lessons. It has no accounts and does not ask for learner names or details. Name and class lines on printed pages are left blank for handwriting.</p>

    <h2 className={section}>On your device</h2>
    <p className={text}>Your current workbook or activity pack, your country, your choice of Demo or AI mode, your school print settings (name, logo and heading) and a list of the last 10 past papers you checked (file name, date and Muse&apos;s matches, not the page itself) are saved in this browser&apos;s storage, so your work is still there next time. They stay until you clear your browser data. The term tools keep their work only until you close the tab. SomaPath uses no cookies and no advertising or analytics trackers. Fonts are served by SomaPath itself.</p>

    <h2 className={section}>Sent to the SomaPath server</h2>
    <p className={text}>When you create, check, preview or print, your choices and the draft are sent to the SomaPath server to run the checks and make the PDFs. School print settings are sent only to make the PDF. The server does not keep your drafts or PDFs after it replies. Like most websites, the hosting service (Modal) records technical details of each request, such as the IP address and time, for security and troubleshooting, and the server uses the address briefly to limit repeated requests. Prompts and generated content are not written to the logs.</p>

    <h2 className={section}>Sent to Muse by Meta (AI mode only)</h2>
    <p className={text}>In AI mode, the selected curriculum outcome, the prepared task data and the draft text are sent to Meta&apos;s Muse models to write, reword or review wording. Pictures are drawn from object names and numbers only. For past-paper matching, the exam page you upload is sent to Muse, so leave out learner names and learners&apos; work. If Meta&apos;s service is unavailable, the open Muse model hosted by Baseten may answer instead. These services handle requests under their own terms. Demo mode sends nothing to an AI model. School print settings and feedback are never sent to a model.</p>

    <h2 className={section}>Teacher feedback</h2>
    <p className={text}>If you press Send on the feedback form, your answers are saved privately for Phillip Karamagi, with a random ID and the date. Your name, email address and school are not collected. Answers are quoted only when you tick the permission box, and without your name. You can download or copy your feedback instead of sending it.</p>

    <h2 className={section}>Listening practice</h2>
    <p className={text}>English Listen and Slow use a voice on your device. If you choose an online voice, your browser sends the phrase to that voice&apos;s provider; the voice list says which voices are online.</p>
  </div>;
}
