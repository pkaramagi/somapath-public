import { ChecksCaught } from './ChecksCaught.tsx';
import { IconUser } from '@tabler/icons-react';
import { mathsCoverage } from '../lib/coverage.ts';
import { useCurriculum } from '../features/curriculum/useCurriculum.ts';
import { SITE_SECTION } from './PublicLayout.tsx';
import { navigate } from '../lib/router.ts';

const PROMISES = [
  { title: 'Start from the curriculum', text: 'The exact outcome and its source stay visible. Available practice is linked to the verified catalogue.' },
  { title: 'Make the checks visible', text: 'Maths answers come from checked question data. Generated content that fails a check is refused or keeps a labelled prepared version.' },
  { title: 'Keep the teacher in charge', text: 'Read, edit and review the draft before export. Proposed scores and rubrics support your assessment.' },
  { title: 'Prepare a printable resource', text: 'Preview the real A4 PDFs and download the learner and teacher materials your lesson needs.' },
];

export function AboutPage({ onOpenStudio }: { onOpenStudio: () => void }) {
  const { catalogue } = useCurriculum();
  const coverage = catalogue.status === 'ready' ? mathsCoverage(catalogue) : [];
  return <div className={`${SITE_SECTION} max-w-[880px] py-12 max-md:py-6 [&>p]:max-w-[75ch]`}>
    <p className="mb-1 text-sm font-bold text-action">About SomaPath</p>
    <h1 id="step-title" tabIndex={-1} className="text-2xl max-md:text-xl">From a curriculum outcome to practice your class can use.</h1>
    <p className="text-md text-ink-muted">SomaPath is a teaching preparation app for Uganda and Zambia. It brings curriculum references, AI-assisted drafting, content checks and printable resources into a workflow where the teacher makes the final decision.</p>

    <h2 className="mt-8 text-lg">Why this project exists</h2>
    <p>Turning a syllabus outcome into a lesson takes several kinds of work: choosing a meaningful situation, explaining a new idea, setting questions, checking the working and preparing pages learners can use. That preparation also needs language and examples that make sense in the classroom.</p>
    <p>SomaPath starts with a source-checked learning goal and helps build the material around it. A teacher can follow the same draft from its curriculum reference through editing and review to the printed page. Fictional stories use familiar places and practical tasks, with simple English and explicit numbers and units.</p>

    <div className="mt-6 grid gap-4 md:grid-cols-2">{PROMISES.map((item) => <div key={item.title} className="rounded-card border border-line-soft bg-surface p-5 shadow-panel">
      <h2 className="mb-1 text-md">{item.title}</h2><p className="m-0 text-sm text-ink-muted">{item.text}</p></div>)}</div>

    <h2 className="mt-8 text-lg">One draft, from source to print</h2>
    <ol className="space-y-3 pl-6">
      <li><strong>Choose the learning goal.</strong> Select a country, class and supported outcome or competence. Read its exact wording and source, then choose the size and settings for your resource.</li>
      <li><strong>Generate a labelled draft.</strong> Use prepared demo content or choose AI mode. Generated and prepared material are identified, and the studio runs its supported checks.</li>
      <li><strong>Check and edit.</strong> Read the learner tasks and teacher guidance, inspect the answers and pictures, and make changes. Fix blocking issues and read the notes. Failed requests keep existing edits.</li>
      <li><strong>Preview, review and download.</strong> Open the real A4 PDFs and confirm your review before export. Uganda workbooks have separate learner and teacher files; Zambia packs can be downloaded together or page by page.</li>
    </ol>
    <button type="button" className="button primary mt-6" onClick={onOpenStudio}>Open the studio</button>

    <h2 className="mt-10 text-lg">What you can make today</h2>
    <h3 className="mt-5 text-md">Uganda: lower-secondary practice</h3>
    <p>Mathematics covers selected learning outcomes from Senior 1 to Senior 4. Workbooks combine a learning guide, guided practice, short-response questions and extended items with linked parts. Mathematics can also include a Situation of Integration. Some broad outcomes are only partly exercised, even where every outcome in a class has practice.</p>
    {coverage.length > 0 ? <ul className="about-coverage mb-3 pl-6">{coverage.map((row) => <li key={row.grade}><strong>{row.grade}:</strong> practice for {row.outcomes === row.total ? `all ${row.total}` : `${row.outcomes} of ${row.total}`} learning outcomes, in {row.covered} of {row.topics} topics{row.outcomes === row.total ? '' : ' (partial)'}.</li>)}</ul>
      : <p>The studio lists the available outcomes for each class. Overall curriculum coverage is still partial.</p>}
    <p>English has workbooks for 32 outcomes, including punctuation, grammar rewriting, letters, composition, comprehension, summary and listening, plus reviewed speaking cards for 16 outcomes. Teachers assess writing, speaking and other open responses using proposed guidance and rubrics.</p>
    <p>For English speaking cards and listening scripts, teachers can play useful phrases or passages with Listen, Slow and Stop controls on Check. Audio uses an available browser/device English voice, identified separately from Muse. Teachers check the voice and guide listen-and-repeat practice; speaking is assessed by listening, with no recording or automated pronunciation score.</p>
    <p>The learners’ copy and teacher’s copy are separate PDFs. Maths keys show the full working. You can also prepare a term plan, build a mathematics term test and draft a separate 40-minute lesson plan from a workbook.</p>

    <h3 className="mt-5 text-md">Zambia: early-childhood activity packs</h3>
    <p>There are 30 implemented packs: 15 for Nursery and 15 for Reception. The learning areas are Pre-Mathematics and Science, and English Language. Each pack includes a teacher card, an observation checklist and a take-home assignment. Activities that need one also have a picture sheet, with optional extra practice pages.</p>
    <p>Adults guide the activity and observe the learner. These packs have no marks or answer key. Preview and download a whole pack or individual pages, in colour or black and white.</p>

    <h3 className="mt-5 text-md">School-ready print headings</h3>
    <p>Optional print settings add a school name, logo, document heading, date and instructions. They are saved on the current device and used for document rendering, never sent to Muse. Learner names and admission numbers remain blank for handwriting. The curriculum source, provider labels and review status stay visible.</p>

    <h2 className="mt-8 text-lg">How Muse and the checks work together</h2>
    <p>Muse by Meta drafts teaching stories, supported extended maths items and English activities. It can read an uploaded past paper to suggest matching catalogue outcomes, review wording for the teacher to accept, and draft term plans, test plans and lesson plans. Reviewed speaking-card sets are also available from material Muse wrote ahead of time.</p>
    <p>The curriculum catalogue supplies the learning goals and references. The studio calculates maths answers and full working from structured question data, then checks the draft’s structure, quantities, units and other supported rules. English checks cover supported structures and passage evidence; teachers judge the learner’s actual writing and speech. Drawing and construction tasks also need human assessment.</p>
    <p>Muse Image can draw selected Uganda story illustrations and Zambia counting pictures. SAM 3.1 checks specified objects, counts, people and text before acceptance. Teachers still review the picture. Mathematical diagrams are drawn by code from checked data; other sheets use reviewed OpenMoji and studio drawings.</p>
    <p>When generated content fails a check, the app makes that visible and retains labelled prepared content where supported. Failed requests keep existing edits. Demo mode uses prepared content with no live model call and is always labelled.</p>

    <ChecksCaught />
    <h2 className="mt-8 text-lg">Help improve the classroom workflow</h2>
    <p>Try preparing one resource and share what helped or needs to change. The teacher feedback form works without an account. You can copy or download your response and share it manually; it is not submitted online. Anonymous quotation is optional.</p>
    <a href="/feedback" className="button secondary" onClick={(event) => { event.preventDefault(); navigate('/feedback'); window.scrollTo({ top: 0 }); }}>Give teacher feedback</a>

    <h2 className="mt-8 text-lg">Current limits and next steps</h2>
    <p>This is a working prototype with partial curriculum coverage. Automated checks cover specific rules; teachers remain responsible for whether a resource suits their class. Scores and rubrics are proposals, not an official assessment scheme. Priorities include broader practice coverage, classroom feedback and further testing on phones and printers.</p>
    <p>Uganda source documents carry copyright 2019; we have not confirmed that they are the latest editions. SomaPath is independent: NCDC has not reviewed or approved it. It is not approved by Zambia’s Ministry of Education.</p>

    <h2 className="mt-8 text-lg">Your drafts and privacy</h2>
    <p>Teachers and caregivers use the app; learners use the printed resources. There are no learner accounts or class lists, and the app does not ask for learner names or personal details. Keep that information out of optional context and uploaded papers.</p>
    <p>No sign-in is needed for the current version. Current workbook drafts and activity packs are saved in this browser when storage is available; term tools use browser-session storage. In AI mode, requests are processed by the server and the configured model provider. Download PDFs to keep your own copies.</p>

    <h2 className="mt-8 text-lg">Sources and credits</h2>
    <ul className="text-sm">
      <li>Uganda: NCDC lower-secondary Mathematics and English syllabuses (copyright 2019).</li>
      <li>Zambia: Early Childhood Education syllabi (2024).</li>
      <li>Writing: Muse by Meta, hosted by Meta or the backup host, Baseten.</li>
      <li>Generated pictures: Muse Image by Meta, checked with SAM 3.1. Accepted drawings carry a credit on the printed page.</li>
      <li>Emoji pictures: OpenMoji, the open-source emoji and icon project, CC BY-SA 4.0. Other drawings are made by the studio. Fonts, icons and maths/PDF libraries: see <a href="/THIRD-PARTY-NOTICES.txt">third-party licence notices</a>.</li>
    </ul>
  </div>;
}

export function TeamPage() {
  return <div className={`${SITE_SECTION} max-w-[920px] py-12 max-md:py-6`}>
    <p className="mb-1 text-sm font-bold text-action">Creator</p>
    <h1 id="step-title" tabIndex={-1} className="text-2xl max-md:text-xl">Making curriculum goals usable in the classroom.</h1>
    <div className="mt-6 flex items-start gap-6 rounded-card border border-line-soft bg-surface p-6 shadow-panel max-md:flex-col">
      {/* Replace this neutral portrait with Phillip's photo when he supplies it. */}
      <div className="grid h-28 w-28 flex-none place-items-center rounded-full bg-action-tint text-action" role="img" aria-label="Portrait placeholder for Phillip Karamagi"><IconUser size={56} stroke={1.5} aria-hidden="true" /></div>
      <div className="min-w-0 max-w-[60ch]"><h2 className="mb-1 text-xl">Phillip Karamagi</h2><p className="mb-3 font-bold text-action">Creator and developer</p>
        <p>I am building SomaPath as an independent project to help teachers prepare learning materials for Uganda and Zambia. My focus is practical: a clear learning goal, a useful explanation, well-checked questions and a page that works in print.</p>
        <p className="mb-0">I design and develop the app. The work brings together curriculum source review, question design, software development and print layout. Muse by Meta helps draft the material, the studio runs its checks, and the teacher reviews the result.</p>
      </div>
    </div>
    <h2 className="mt-8 text-lg">The idea behind the work</h2>
    <p className="max-w-[65ch]">A classroom resource needs clear language, consistent numbers, space to work and guidance for the adult using it. I want teachers to be able to trace a draft back to its learning goal, see what was checked, change what needs changing and print it with confidence in their own review.</p>
    <h2 className="mt-8 text-lg">What comes next</h2>
    <p className="max-w-[65ch]">My priorities are classroom feedback, broader coverage of the verified curriculum and a reliable experience on phones and everyday printers. Each addition should keep the teacher’s review central to the workflow.</p>
    <h2 className="mt-8 text-lg">Built with open-source tools</h2>
    <p className="max-w-[65ch]">SomaPath uses React, TypeScript, Fastify, Tailwind CSS, OpenMoji and other open-source libraries. It is created and maintained by Phillip Karamagi. The software, picture and font credits are listed below.</p>
    <a href="/THIRD-PARTY-NOTICES.txt" className="inline-flex min-h-11 items-center font-bold">Read the software and picture credits</a>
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
