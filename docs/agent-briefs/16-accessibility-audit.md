# Job 16: Accessibility and phone audit of the new design

**Reader:** the lead agent, who fixes what you find.
**Worktree and branch:** `git worktree add ../somapath-job16 -b job16-a11y-audit s2-mathematics`, then `npm install`. Ports 3108 and 5280. Demo mode only.

## Goal

The interface was redesigned on 2026-10-28 (warm palette, Muse indigo, new landing page, fixed Generate bar). Check it against WCAG 2.2 AA and the project's own rules, and report every failure. **Do not change app code.**

## How

1. **Automated:** add `@axe-core/playwright` in your worktree only, and write `scripts/audit/axe.mjs` that walks the whole journey at 1280 and 390 px wide, in both studios:
   - welcome;
   - Choose (with the past paper open and "Fine-tune" open);
   - Review (answers off and on, one card in edit mode);
   - Export (with a preview open).
   Run axe on each state. Use Edge at `C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe`.
2. **Project rules**, checked by script on every state:
   - every interactive element at least 44 by 44 px;
   - no visible text under 14px (KaTeX internals excepted);
   - no horizontal scroll at 360, 390 and 768 px;
   - focus is visible on every control (tab through and screenshot the focus ring).
3. **Keyboard only:** complete Choose → Generate → Review (edit one item, save) → Export → download, using only Tab, Shift+Tab, Enter and Space. Note every trap, invisible focus or illogical order.
4. **Screen reader spot check** with Windows Narrator or NVDA if available: the step names, the Muse status, the "Muse writing…" badge changes, the download status. Note what is read and what is missing.
5. **Zoom** to 200% at 1280 px: nothing overlaps or is cut off; the fixed Generate and Continue bars do not cover content.
6. **Reduced motion:** with `prefers-reduced-motion: reduce`, nothing animates.

## Output

`docs/reviews/A11Y-AUDIT.md`:
- a summary;
- each issue with the WCAG criterion or project rule, the screen and state, the element (a short selector), a screenshot path, its severity, and a suggested fix in one line;
- what passed.

Commit the report and the audit scripts on your branch.

## Rules

Read `AGENTS.md` and `docs/agent-briefs/README.md`. No paid calls; never touch `backend/.env`; do not edit app code.
