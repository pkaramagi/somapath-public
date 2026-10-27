# SomaPath interface and accessibility review

## Ten most important findings

1. **The fixed Review action bar hides keyboard focus on a 360 px screen — blocks a teacher.**
2. **Generate, edit, save, regenerate, wording review and step changes drop focus back to the page body — blocks a teacher.**
3. **Choosing a past-paper match scrolls away from the focused control without moving focus to the chosen outcome — blocks a teacher.**
4. **Repeated controls have indistinguishable accessible names — confusing.**
5. **The default mobile Review page is more than 12,000 px tall and becomes harder to navigate when answers are shown — confusing.**
6. **Keyboard users must pass every topic before reaching the learning outcomes — confusing.**
7. **Demo mode says that no AI is used while nearby controls say that Muse will read or check content — confusing.**
8. **The About dialog describes an S1-only product although the interface offers S1–S4 — confusing.**
9. **Disabled Review and Export steps do not expose their reason to keyboard users — confusing.**
10. **The embedded PDF preview is technically responsive but too small to read on a phone — polish.**

## Review method

I ran the existing app at `http://127.0.0.1:5173` and confirmed that `/api/health` reported `modelProvider: "mock"`. No paid model call was made. I walked the required journey with mouse input and again with keyboard input in Chromium at 360, 768 and 1280 px. The journey included class/topic/outcome selection, section choices, generation, both Edit controls, New version and Undo, answers and scoring, wording review, review confirmation, both PDF downloads, both previews, and a past-paper upload using `docs/demo/sample-test-page.jpg`.

I also inspected the browser accessibility tree, focus order and focus rectangles. Both PDFs downloaded successfully in mouse and keyboard passes. At all three widths, the document width equalled the viewport width: I found no page-level horizontal scrolling. A computed-colour pass found no text contrast failure, visible keyboard focus was a clear 3 px navy outline, ordinary control heights were about 40–48 px, and body text did not fall below 14 px.

## Detailed findings

### 1. The fixed action bar covers focused controls

- **Step:** Review and edit; keyboard-only navigation through section links, Copy controls and activity actions.
- **Width:** 360 px.
- **What happened:** The fixed “Maths checks passed / Continue to export” bar begins at about y=699 in an 800 px viewport. Focus landed behind it on four section links, several Copy disclosures, an Edit button, a New version button and the Continue button itself. For example, the focused Edit button occupied y=750–794 while the bar covered y=699–800. The outline and control were therefore hidden even though focus had moved.
- **Why it matters:** A keyboard user cannot see which action will run when they press Enter. This can lead to an unintended edit or regeneration and makes the Review journey effectively unusable on a phone.
- **Severity:** **blocks a teacher**.
- **Suggested fix:** Do not overlay document controls at the mobile breakpoint. Make the bar sticky in normal flow, collapse it to a smaller single-row control, or add scroll padding/margins and enough bottom clearance so every focused target is scrolled above it. Test every focusable element, not only the final page content.
- **Evidence:** [360 px Review](ui/review-responsive-360.png)

### 2. Dynamic actions lose the teacher's place

- **Step:** Generate; open editor; save; New version; wording check; Continue to export; PDF download.
- **Width:** Reproduced at 360 px; the same DOM behaviour applies at 768 and 1280 px.
- **What happened:** After each tested state change, `document.activeElement` became `body`. Opening the top editor did not focus its first field or heading. Saving did not return focus to the Edit button or section heading. Regeneration, wording review, navigation to Export and both completed downloads also left focus on `body`. In the keyboard pass this required 43 Tab presses to reach “Check wording with Muse” and, after its result appeared, another 38 to reach “Continue to export”.
- **Why it matters:** A keyboard or screen-reader user repeatedly starts the page again and must traverse a long workbook to continue. They also receive no reliable focus cue for what changed.
- **Severity:** **blocks a teacher**.
- **Suggested fix:** Deliberately restore or move focus after each action: first editor field after Edit, initiating control or section heading after Save/Cancel/Undo, result heading/status after wording review, the Export heading after navigation, and the relevant download status after export. Use a focusable heading with `tabindex="-1"` where appropriate.

### 3. Past-paper selection strands focus off-screen

- **Step:** Start from a past paper → upload the demo image → choose the second “Practise this outcome” result.
- **Width:** 360 px.
- **What happened:** The page smoothly scrolled to the Learning outcome area, but focus remained on the result button about 2,176 px above the viewport. The outcome heading itself finished slightly above the visible viewport. Pressing Tab moved to the next “Practise this outcome” result and pulled the user back toward the upload results instead of into the selected outcome.
- **Why it matters:** The visual location, keyboard location and screen-reader location disagree. A keyboard user can easily think the action failed or be returned to the wrong part of a roughly 6,000 px page.
- **Severity:** **blocks a teacher**.
- **Suggested fix:** After applying a match, move focus to the selected outcome heading or selected radio control and account for the header with `scroll-margin-top`. Announce the class/topic/outcome change in a concise live region.
- **Evidence:** [Past-paper flow at 360 px](ui/past-paper-360.png), [past-paper flow at 1280 px](ui/past-paper-1280.png)

### 4. Repeated actions are indistinguishable in the accessibility tree

- **Step:** Review, past-paper results and Export.
- **Width:** All widths.
- **What happened:** Every top activity action is named “Edit this section”; every lower activity action is “Edit” or “New version”; question disclosures are repeatedly named “Copy”; all past-paper matches are “Practise this outcome”; and the two export rows reuse “Preview” and “Download”. The surrounding article/section provides visual context, but a screen reader's controls list does not.
- **Why it matters:** Teachers using shortcut navigation cannot tell which section, question, outcome or PDF a control will affect. The risk is highest for New version because it replaces content.
- **Severity:** **confusing**.
- **Suggested fix:** Give each action a contextual accessible name, for example “Edit Section B: Short-response items”, “New version of Situation of Integration”, “Copy question 2”, “Practise Find the domain and range”, and “Download answer key”. Keep the short visible label if space is limited.

### 5. Mobile Review is excessively long

- **Step:** Review and edit, especially after enabling answers and scoring.
- **Width:** 360 and 768 px.
- **What happened:** A default S2 Review measured about 12,272 px tall at 360 px, 9,659 px at 768 px and 8,796 px at 1280 px. Answers add worked steps and scoring tables to every question, producing a very long single column. Section navigation exists only near the top on mobile, while Edit/New version actions are repeated at the bottom of each large card.
- **Why it matters:** A phone user must scroll for a long time, can lose section context, and has difficulty comparing a question with its answer or finding the next item requiring review. The focus-reset problem makes this substantially worse.
- **Severity:** **confusing**.
- **Suggested fix:** Collapse activities by default on narrow screens, provide Previous/Next item controls, keep a compact section picker available, and let “Show answers” operate per section as well as globally. Preserve the teacher's expanded section and scroll position after edits.
- **Evidence:** [Review at 360 px](ui/review-responsive-360.png), [answers and scoring at 360 px](ui/answers-scoring-360.png)

### 6. Topic buttons dominate the keyboard order

- **Step:** Choose what to practise.
- **Width:** 360, 768 and 1280 px.
- **What happened:** After the topic search field, Tab visits every visible topic button before reaching Learning outcome. For S1 this is 14 large buttons. Search reduces the list, but teachers must discover and use it to avoid the long route; there is no “Skip to learning outcomes” control and topic selection does not move focus to the outcomes.
- **Why it matters:** Repeated Tab presses slow a core task, especially on mobile keyboards and switch devices. The visual two-column layout at 1280 px also suggests a shorter relationship than the DOM order provides.
- **Severity:** **confusing**.
- **Suggested fix:** Use a single-select listbox with arrow-key movement, add a skip link to Learning outcome, or move focus to the selected topic's first outcome after activation. Keep the current clear selected styling and `aria-pressed`/radio semantics.
- **Evidence:** [Choose at 360 px](ui/choose-360.png), [Choose at 1280 px](ui/choose-1280.png)

### 7. Demo and Muse wording contradict each other

- **Step:** Choose → Start from a past paper; Review → Check wording.
- **Width:** All widths.
- **What happened:** The page banner says “No AI service is used”, but the unopened upload panel says “Muse finds the matching syllabus outcomes” and says that the file “is sent to Muse”. The Review button says “Check wording with Muse”. Only after running these actions does the interface explain that the demo result is fixed or that only a simple local check ran.
- **Why it matters:** Before uploading an exam page, a teacher cannot tell whether the file leaves the device. The contradiction weakens trust in the privacy statement and makes demo behaviour look broken.
- **Severity:** **confusing**.
- **Suggested fix:** Branch the pre-action copy by provider. In demo mode use labels such as “Try a sample past-paper match” and “Run demo wording check”, and state before file selection that the chosen file will not be read or sent. Reserve Muse wording for live mode.
- **Evidence:** [Expanded demo upload](ui/past-paper-360.png), [demo wording result](ui/wording-review-768.png)

### 8. About gives the wrong scope

- **Step:** Open About from any screen.
- **Width:** All widths.
- **What happened:** About says that SomaPath prepares Senior 1 workbooks and that practice is ready for 31 outcomes across 14 S1 topics. The main chooser offers Senior 1, 2, 3 and 4; S2 is fully represented in the tested journey and S3/S4 have partial practice.
- **Why it matters:** Teachers may conclude that the additional class buttons are unsupported experiments or that the About text is unreliable. Scope and coverage are especially important when deciding whether a workbook is suitable for a class.
- **Severity:** **confusing**.
- **Suggested fix:** Describe coverage by class and clearly label full versus partial coverage. Generate these counts from the catalogue or one maintained data source so they do not drift. Update the page description metadata at the same time.

### 9. Disabled workflow steps hide their explanation

- **Step:** Initial Choose screen before a draft exists.
- **Width:** All widths.
- **What happened:** Review and Export are native disabled buttons. Their reason exists only in a `title` attribute (“Generate a draft first”). Disabled buttons cannot receive keyboard focus, and the reason is not visible or connected with `aria-describedby`.
- **Why it matters:** Mouse users may discover the tooltip, but keyboard and touch users cannot. A teacher who tries the step navigation gets no feedback about what is required.
- **Severity:** **confusing**.
- **Suggested fix:** Keep the steps focusable with `aria-disabled="true"` and show/announce the reason on activation, or add one visible instruction next to the step navigation and reference it programmatically.

### 10. Phone PDF preview is not practically readable

- **Step:** Export → Preview answer key or student workbook.
- **Width:** 360 px.
- **What happened:** The iframe fits the viewport and has a useful title, so it causes no horizontal page overflow. However, an entire A4 page is scaled into a roughly 292 px-wide viewer. Text is tiny, and the narrow Chromium toolbar exposes download, print and menu controls but no immediately visible zoom controls.
- **Why it matters:** A teacher cannot meaningfully proofread the workbook in the embedded phone preview even though the interface presents Preview as a review action.
- **Severity:** **polish**.
- **Suggested fix:** On narrow screens offer “Open full-screen preview” or open the PDF in a new tab/viewer with pinch zoom. A thumbnail plus explicit “Open to read” action would set a more accurate expectation than the current embedded page.
- **Evidence:** [Settled PDF preview at 360 px](ui/export-preview-360.png), [PDF preview at 1280 px](ui/export-1280.png)

## What worked well

- The responsive layouts did not introduce page-level horizontal scrolling at 360, 768 or 1280 px, including wide scoring tables.
- Labels, fieldsets, landmarks, table headings and preview iframe titles were generally strong in the accessibility tree.
- The skip link is the first keyboard stop, focus outlines are consistently visible, selected class/topic/outcome states are not communicated by colour alone, and the tested controls have usable touch heights.
- Blocking states usually include visible text: Generate explains why it is unavailable, and Export explains which confirmation is still required.
- Both separate PDFs downloaded successfully and the student/answer-key descriptions clearly distinguish their contents.

## Uncertainty and lead decisions

The embedded PDF viewer is supplied by Chromium, so its exact controls will differ on Android browsers and installed PDF apps. It should be checked once on a low-cost Android phone; the readability problem remains even where pinch zoom is available. I did not test with a specific screen reader, but I inspected the browser accessibility tree and completed the flow using only Tab, Shift+Tab, arrow keys, Space and Enter.

The lead developer should decide:

1. whether the mobile Review action should remain fixed at all, or become an in-flow/sticky control;
2. the focus destination for every dynamic action and route change;
3. whether mobile Review becomes collapsible or item-by-item;
4. whether demo mode gets provider-specific pre-action wording; and
5. whether narrow screens use an external/full-screen PDF preview instead of an embedded A4 page.

No application code was changed.
