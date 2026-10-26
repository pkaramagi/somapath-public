# States and copy

Read this when building or changing any loading, error, empty, validation or status UI.

## Contents
1. Writing rules
2. Error kinds → user-facing messages
3. Validation: errors vs warnings
4. Loading and generation progress
5. Empty states
6. Status and provenance labels
7. Action vocabulary

## 1. Writing rules

- Say what happened, whether the user's work is safe, and what to do next, in that order.
- Never show provider message text, status codes, stack traces or request IDs as the message. A request ID may appear in a collapsed "Details for support" area.
- Errors do not apologise or blame. Sentence case. Active voice. No exclamation marks.
- Name actions by what the user sees: the button that says **Generate draft** leads to a status that says "Generating draft" and a result that says "Draft ready". One action, one name, through the whole flow.
- Write for a tired teacher on a phone: short sentences, common words. Translate or localise only after checking the language is supported by the model and the font.

## 2. Error kinds → user-facing messages

The backend maps provider failures to internal kinds and safe API errors. The UI receives a safe error with a `kind`; map it like this. Adjust wording to the audience but keep the structure.

| Kind | What the user sees | Primary action | Notes |
|---|---|---|---|
| `rate_limited` (429) | "Too many requests right now. Your work is saved. You can try again in {n} seconds." | **Try again** (disabled until `Retry-After` elapses) | Show a countdown. Never let users spam the button. |
| `unavailable` (502) | "The drafting service isn't responding. Your work is saved." | **Try again**, plus **Use demo content** (clearly labelled) | Don't auto-switch to mock. |
| `timeout` (504) | "This took too long. Try fewer activities for a quicker draft." | **Try with fewer activities** (pre-fills a lower count) | Do not offer a plain retry; the same request will likely time out again. |
| `truncated` / `malformed` (422 after repair) | "The draft came back incomplete. Nothing was lost." | **Try again** | One automatic repair has already happened; say nothing about it. |
| `refused` (422) | "The drafting service couldn't produce this content. Check the objective and audience, then try again." | **Change settings** | No provider reason shown. |
| `bad_request`, `auth`, `billing` (502) | "We couldn't generate a draft because of a setup problem on our side." | **Use demo content** or **Open saved work** | These are our misconfiguration. Don't tell the teacher to fix it. Details go to server logs. |
| Network offline (client) | "You're offline. You can still edit and print saved work." | **Open saved work** | Detect with `navigator.onLine` and failed fetch. |
| Input invalid (400 from our route) | Field-level message beside the field | Fix the field | Reuse the Zod message, rewritten in plain language. |

Layout: errors that block an action appear **inline near the action**, with `role="alert"`; page-level problems appear in a banner at the top of the main region. Don't use modal dialogs for errors.

## 3. Validation: errors vs warnings

The backend separates **hard errors** from **warnings**. Mirror that in the UI.

- **Error** (blocks export): wrong arithmetic answer, missing required field, activity not tied to the objective, answer-key mismatch. Mark the item with an "Needs fixing" badge and an icon, list it in a summary at the top of the editor (with links that jump to the item), and disable **Export** with a plain reason beside the button.
- **Warning** (allows export with acknowledgement): possible duplicate, vocabulary may be above the age band, ambiguous instruction. Mark with a "Check this" badge. Export shows a single "N warnings. Export anyway?" confirmation.
- Never auto-correct. Offer **Edit** and **Regenerate this activity** side by side.
- Do not say that the content "matches the curriculum". The checks cannot prove that. Say "Checks passed" and keep the teacher as the reviewer: "Checks found no problems. Please still review the draft."

## 4. Loading and generation progress

Generation can run up to the configured timeout (default 60 s). Plan for the wait.

- Immediately replace the Generate button with a status region (`aria-live="polite"`): "Generating draft for {objective short title}".
- After about 8 seconds add: "This can take up to a minute."
- Provide **Cancel**. Cancelling aborts the request and returns to the setup with settings intact.
- Keep the setup summary visible so the user can see what's being made.
- Use a skeleton of the editor layout rather than a full-page spinner. Motion is optional; the text must carry the meaning.
- When a single activity is regenerating, show the status inside that item only; the rest stays editable.

## 5. Empty states

An empty screen invites an action and says why it's empty.

- No objectives for a selection: "No verified objectives for {stage} {grade} yet. Verified objectives are added in small sets. Choose another grade or subject." Show how many exist in the selected country so the limit reads as honest, not broken.
- No saved work: "Nothing saved on this device yet. Choose a country and objective to start."
- Provider status unknown/not configured (visible only to an admin/dev build): "Live drafting is off. Demo content is showing."

## 6. Status and provenance labels

Use these exact labels everywhere so users learn them once. Always pair label + icon/pattern + colour.

| Label | Meaning | Treatment |
|---|---|---|
| Official | Verbatim curriculum wording, with source and "Verified {date}" | Inset block with source line; read-only; no edit controls |
| Draft | Generated, unreviewed | Plain surface, "Draft" badge |
| Edited | A person changed it | "Edited" badge; keep a "Show original draft" toggle if feasible |
| Reviewed | The user confirmed the workbook | Shown in the document footer; recorded as text, not colour alone |
| Demo content | `provider: "mock"` | Persistent marker on screen and in print |
| Unverified | Objective not yet checked against an authoritative source | Do not make selectable for generation; if listed at all, label clearly |

Required line wherever generated content appears or prints: "Generated draft. Not an official curriculum resource."

## 7. Action vocabulary

Keep these names stable.

- **Generate draft** (not "Submit", "Create", "Go")
- **Regenerate this activity**
- **Edit**, **Save changes**
- **Mark as reviewed**
- **Preview print**, **Export PDF**, **Print**
- **Include answer key** / **Leave out answer key**
- **Use demo content** (always labelled; never automatic)
- **Change country** (warns before discarding work)
