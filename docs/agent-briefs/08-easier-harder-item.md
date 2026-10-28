# Job 8: "Easier" and "Harder" versions of an extended item

**Reader:** the lead agent, who reviews your branch and runs the live Muse check.
**Branch and worktree:** `git worktree add ../somapath-job8 -b job8-easier-harder s2-mathematics`. Work only there. Use ports 3101 (API) and 5273 (app): `PORT=3101 FRONTEND_ORIGIN=http://127.0.0.1:5273 MODEL_PROVIDER=mock npm run dev -w backend` and `VITE_PORT=5273 VITE_BACKEND_PORT=3101 npm run dev -w frontend`.

## What the teacher gets

On every **extended item** card in Review (Uganda mathematics), two buttons beside "New version": **Easier** and **Harder**. In AI mode Muse rewrites that one item: an easier version uses smaller, friendlier numbers and fewer parts; a harder one uses larger numbers or one more linked part. The studio then calculates and checks every answer exactly as it does for any Muse-written extended item. In demo mode the buttons produce the prepared item at the easier or harder difficulty (the existing `difficulty` setting), labelled as demo.

## How it fits the existing code (read these first)

- `backend/src/adapters/model-client/item-authoring.ts`: Muse writes extended items as task data; `acceptAuthoredItems` checks them.
- `backend/src/services/generate-workbook.ts`: `request.focus` already regenerates one activity.
- `frontend/src/features/workbook/useWorkbookStudio.ts` (`regenerate`) and `ActivityCard.tsx` ("New version").
- `shared/src/workbook.ts`: `GenerateWorkbookRequestSchema`.

## What to build

1. `GenerateWorkbookRequestSchema`: add optional `adjust: 'easier' | 'harder'`, valid only together with `focus` (refine: `adjust` without `focus` is a 400).
2. Service: when `adjust` is set, prepare the focused activity at the adjusted difficulty (easier → one step down, harder → one step up, clamped), and pass `adjust` to the model client.
3. Item authoring: when `adjust` is set, add one instruction to the authoring prompt (for example "Write an easier version: smaller numbers, at most two parts" / "Write a harder version: larger numbers or one more linked part"). **Do not loosen any existing check.** The existing checks (numbers in the story, 10% decision margin, no method hints, no gendered job titles, no directions between real towns) all still apply.
4. Frontend: Easier and Harder buttons on extended-item cards, next to New version, using the same undo as New version. Disabled while Muse is writing the draft, like New version. Each button at least 44px high, with an accessible name that includes the section ("Easier version of Section C: Item 1").
5. Label: the card badge stays "Written by Muse" when Muse's version is accepted; when it is refused, the prepared item is kept with the existing "Prepared wording" label and reason.

## Acceptance tests (all offline, no paid calls)

- Shared: `adjust` without `focus` fails to parse.
- Backend (`backend/src/app.test.ts`, fake meta client like the existing tests): an easier request passes `adjust: 'easier'` to the client; the returned workbook has one activity with the focused ID; a refused Muse item keeps the prepared item and labels it.
- Frontend (`App.test.tsx`): Easier on Section C calls `generateDraft` with `{ focus: 'extended-1', adjust: 'easier' }`, replaces the card, and Undo restores it.
- `npm run check` passes. Screenshot the Review card at 1280 and 390px.

## Rules

- Read `AGENTS.md` and `docs/agent-briefs/README.md` first. Never touch `backend/.env`. **No paid Muse calls**; the lead runs the live check.
- **You write code and prompt instructions, not content.** Do not hand-write maths items, stories or answers; Muse writes them and code checks them. Test fixtures may reuse the existing ones.
- Keep `PROMPT_VERSION` changes to a single bump and note it in `docs/meta-api.md`.
- Commit on your branch only; do not push. Finish with: what you built, what you are unsure of, and anything the lead must decide.
