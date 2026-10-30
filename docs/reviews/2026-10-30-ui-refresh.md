# UI, page content and navigation refresh — 30 October 2026

Phillip should review the Creator page and add his photograph later. The implementation and offline interaction checks are complete. A fresh desktop/phone visual walkthrough remains outstanding: the browser tool stopped because it could not verify the current Windows browser URL. No new screenshots or claim of a completed visual audit accompany this work.

## Changes

| Area | Finding | Result |
|---|---|---|
| Creator (`/team`) | The public page contained unfinished names, biography, contact, school and reviewer placeholders. | Phillip Karamagi is the sole founder and developer. A neutral portrait is ready to replace with his photo. No school affiliations or personal history are invented. Navigation calls the page Creator; the old address still works. |
| Home | The generic process described Uganda's output as if Zambia produced the same files. | The shared Choose/Check/Print journey leads into separate explanations of Uganda workbooks and Zambia packs. |
| About | The Muse description and picture credits lagged behind the app. | Copy describes current outputs, speaking cards, term/lesson tools, reviewed prepared content, Muse Image, SAM 3.1, OpenMoji and teacher assessment. Mathematics coverage still comes from the catalogue. |
| Home navigation | Loading Home with a saved country redirected to a studio. | Home remains Home on initial load, internal navigation and reload. Open the studio uses the remembered country, or opens the country choice. |
| How it works | The link opened the top of Home. | It opens and focuses the named section, including when already on Home. |
| Sidebar | Support contained website information. | Explore contains Home, About SomaPath and Creator in both studios. |
| Choice screens | No explicit previous-stage control; browser history omitted the inner stages. | Back buttons name their destination. Selecting an option continues forward. History entries retain the choices as well as the stage, including the selected outcome used for generation. |
| Zambia Check | Browser Back/Forward did not follow pack-page tabs. | Each pack page has a fragment address and a page count. Next remains the primary action before the last page. Back to Choose and Back to Check are explicit. |
| Workbook Check/Print | Return controls depended on the stepper. | Check has Back to Choose; Print has Back to Check. Part checks and saved drafts survive the tested navigation/reload paths. |
| Term test | Labels differed from workbooks; four internal stages were absent from browser history. | Choose/Plan/Check/Print, named previous/next controls, consistent learners'/teacher's copy labels, visible disabled reasons, history and reload support. A missing or unbuilt draft opens a usable earlier stage. Downloads still require teacher review. |
| Term plan | Setup, editing and printing competed on one long page. | Choose/Check/Print now show separate screens. Setup groups timetable controls beside a coverage summary; Check shows one week with visible field labels and week navigation; Print has one sign-off and a whole-term/week selector. Copied plans no longer contain a stray code expression. |
| Slow requests | An earlier response could navigate to Check after the teacher had moved elsewhere. | Workbook completion no longer redirects from another tool. Zambia creation aborts on leaving, ignores late replies and offers Cancel. |
| Catalogue failure | Term tools could render an empty main area during loading or failure. | Both show loading, retry and return controls. |
| Responsive layout | The landing examples disappeared on phones; the full website header could become cramped at tablet widths. | Examples remain visible; website navigation collapses below 820px. All three main step labels remain visible. Touch targets on choice chips, mode buttons and carousel dots are at least 44px. |
| Keyboard navigation | The open studio drawer could let keyboard focus leave it. | Focus moves into the drawer, cycles inside it and returns to the menu button on Escape. Background content is inert while it is open. |

## Verification

- Offline component tests cover website/studio returns, anchor focus, creator content, browser Back/Forward through choices and pack pages, choice restoration on reload, correct outcome generation after Back, part-check retention, term-plan copying/navigation, term-test navigation/review gating, catalogue failures and late requests.
- `npm run check` passes after the term-plan changes: typecheck, lint, 268 shared tests, 679 backend tests, 108 frontend tests (1,055 total) and production build. Term-plan checks cover separate stages, week navigation/edit retention, timetable reset, print/copy selection and review gating. The earlier isolated demo served HTTP 200 with only the mock provider; the owner's normal app uses its configured provider.
- No live model calls or credentials were used. Curriculum content, answer calculation and PDF layouts were not changed.
- The production build retains Vite's large-chunk warning. Bundle splitting remains a separate performance task.

## Visual checks still needed

### Deployed Print follow-up

Removed the decorative page thumbnails and card borders from the two workbook files. File rows open their actual PDFs inline on request, with visible loading/errors and a retry button. Download labels name the file; the nearby review notice focuses the sign-off checkbox. No PDF requests run silently when Print opens.

The deployed learner preview returned HTTP 500 while the teacher key returned a valid PDF. A local Node/tsx process starting from the repository root reproduced `React is not defined` in `ExampleDiagram`; explicitly selecting `backend/tsconfig.json` fixes both PDFs. Modal and Docker now set that configuration. The new runtime regression generates a demo workbook and exercises both previews and both exports in a separate process.

Typechecks, lint, 268 shared tests and 680 backend tests pass. The first full frontend run had one failure in the existing Zambia Reception navigation test; the unchanged frontend suite passed on rerun (110 tests). The production build passes with the existing large-chunk warning. No paid model calls were made. The public deployment still needs the updated files; browser visual inspection remains unavailable.

At 360px, 768px and 1280px, inspect Home, About, Creator, both studios' Choose/Check/Print pages and both term tools. Check for clipped text, horizontal scrolling, fixed-bar overlap and focus visibility at 200% zoom. Rendered layout and console/page errors in a fresh browser session were not verified because of the browser-tool block.

## Counting-picture alignment

Reproduced the owner's Nursery coin-sheet screenshot with the prepared money pack. Its counting group inherited horizontal flex growth inside a column, so icons overflowed below the row. The counting group now retains its measured height without growing or shrinking. MuPDF renders of the Nursery money, Reception money and count-and-trace sheets show centred pictures and clear dividers; all three remain one A4 page. Nursery coin-label baseline offsets from the middle choice dropped from 39.38pt to 2.62pt. New PDF geometry tests cover two/four coins and four/seven coins, including the two-line group. `npm run check` passes typechecks, lint, 268 shared + 682 backend + 110 frontend tests (1,060 total), and the production build. A corrected Nursery sample is saved at `output/pdf/zambia-coins-layout.pdf`; deployment is left to the owner as requested.

## Pop-up confirmations

The owner selected temporary pop-ups for confirmations. A shared stack now handles successful copies/downloads, completed picture actions and new saved workbook drafts/activity packs, with duplicate inline completion text removed. Required review, progress, clipboard fallbacks, refused pictures and partial-row failures stay on the page. Save messages follow successful storage writes and do not repeat for each edit. Messages are bounded, deduplicated, announced politely, dismissible and paused on hover/focus; they survive route changes and are hidden from print.

`npm run check` passes typechecks, lint, 268 shared + 682 backend + 118 frontend tests (1,068 total) and the production build. New tests cover timing/focus, duplicate/bounded messages, confirmation after screen changes, saved-draft failure and partial picture refusal. Browser access remains unavailable, so desktop/mobile rendered placement still needs a visual check. Deployment remains with the owner.

## Public project write-up and workflow

Home now explains the classroom preparation problem, available outputs and the source-to-PDF workflow. About gives the project purpose, catalogue-derived maths coverage, the current English/Zambia scope, the roles of Muse/code/teacher, recorded review examples, limits and the actual browser/server draft flow. Creator describes Phillip Karamagi's independent role and aims without inventing biography, adoption or partners. Page metadata includes both countries. Login remains deferred.

The main journey retains Choose/Check/Print. A selected outcome/activity is clearly distinguished from a generated draft. One workbook readiness reason prevents Print navigation and downloads during Muse writing or blocking draft errors; direct Print links return to Check. The existing sign-off still gates downloads, and valid drafts remain previewable before it. Learner-file copy distinguishes practice answers from the guide's worked examples. Existing tests now exercise blocked step navigation, direct-link recovery and progression after an explicit restore.

Frontend typecheck and lint pass. The 118 frontend tests passed across the full suite and the final 72 app/navigation tests after updating the readiness assertions; the production build passes with the existing large-chunk warning. No backend, curriculum data, provider protocol or PDF layout changes are included in this write-up round. Rendered browser review remains pending because browser access is unavailable.
