# Job 6: Interface and accessibility review

**Goal.** Find usability and accessibility problems a teacher would meet, on a phone and on a laptop. Run the app in demo mode (see Job 5 for how).

**Walk the whole journey** at 360 px, 768 px and 1280 px wide: choose a class, topic and outcome; set the sections; generate; edit a section (top and bottom Edit buttons); New version and Undo; Show answers and scoring; Check wording; mark as reviewed; export both PDFs; "Start from a past paper" with an image from `docs/demo/`.

**Check:** keyboard-only use and visible focus; accessible names for buttons and regions (use the browser's accessibility tree); colour contrast; text size; horizontal scrolling; broken layouts; confusing wording or jargon; disabled buttons that do not say why; messages that appear off-screen; anything slow.

**Write `docs/reviews/UI-REVIEW.md`:** start with the ten most important findings, then each finding with the step, screen width, what happened, why it matters, severity (blocks a teacher / confusing / polish) and a suggested fix. Add screenshots in `docs/reviews/ui/` where they help.

**Files you may change:** `docs/reviews/UI-REVIEW.md`, `docs/reviews/ui/**`.

**Reader:** the lead developer.
