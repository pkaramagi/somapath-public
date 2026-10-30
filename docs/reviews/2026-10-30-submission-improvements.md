# Submission experience and branded printing - 30 October 2026

Approved scope: sample lesson entry, recorded checking example, teacher feedback facility, school-document functionality and refreshed submission/recording notes. Phillip will find teachers and record the video on Sunday. No outreach, paid model calls or live deployment were performed.

## Implemented

- Home opens a verified Senior 1 profit/loss-percentage outcome with standard settings. It does not generate automatically. The normal provider choice, edited-draft confirmation and review/export flow remain.
- Home/About show a dated development case: seven tomatoes requested, eight in the drawing, result refused. It is presented as historical evidence with explicit limitations, not a live check or general accuracy figure.
- `/feedback` asks about one preparation task and supports copy/download for manual sharing. Times are optional self-reports; anonymous quotation is opt-in. There are no accounts, online submissions, contact fields or saved responses.
- School print settings add an optional name/logo, heading, term/occasion, date and short instructions. Profiles stay on the current device and are sent only for document rendering. Learner identity fields are blank for handwriting. The same profile serves Uganda workbooks/keys, lesson plans, term tests, term-plan browser printing and Zambia pages.
- Raster logos are bounded and re-encoded on the server. Unknown identity fields, external image URLs, SVG, corrupt images and invalid dates are refused. Model inputs and picture signatures are unchanged.
- Long worked solutions and score tables now paginate at safe boundaries. Branded speaking sheets retain readable text by using up to four cards per page. Branded Zambia counting/tracing retains glyph sizes while reducing surplus padding and keeping the tracing section together.
- The write-up, README, architecture notes and Sunday video script describe current screens/features, the distinct model/code/teacher roles and remaining limitations. Absolute correctness promises and fictional-testimonial framing were removed.

## Verification

`npm run check` passed: dependency lock guard, all workspace typechecks/lints, **273 shared + 689 backend + 127 frontend tests (1,089 total)** and frontend production build. New coverage includes sample selection without generation, shared branding in preview/download, local profile persistence/reset, invalid-logo recovery, feedback export/quote permission/clipboard failure, raster sanitization, API review gates, learner identity rejection, branded A4 counting/tracing, readable branded speaking sheets and long-working footer clearance.

Six demo PDFs were produced without credentials: a learner workbook, teacher key, lesson plan, term-test learner paper, term-test scoring guide and Zambia picture sheet. All pages were rasterized with MuPDF and visually inspected; text was checked against page bounds. The reviewed Zambia example remains one A4 page with its heading, blank identity lines, all counting rows and tracing row. The sample lesson plan also remains one page. The PDFs use a clearly fictional sample-school heading and labelled mock content; they are QA examples, not live Muse results or classroom evidence. Outputs are local under `output/pdf/branded-sample-*.pdf`, not committed.

The production Fastify static server returned the expected HTML on all 12 page routes (including the sample and feedback) and the expected immutable-cached contents for all 21 JavaScript files. Its image policy permits the data URLs used for logo preparation and previews.

A fresh browser visual walkthrough is still unavailable: the browser tool reports that its access host is unavailable. Offline interaction tests and rendered PDF checks do not replace a live mobile/desktop release check. Redeployment and a public-site walkthrough remain before submission; teacher feedback and the Sunday recording remain Phillip's tasks.
