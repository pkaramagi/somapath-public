---
name: testing-and-demo-readiness
description: Keep AI Workbook Studio testable, reproducible, and ready for a reliable hackathon demo and submission.
---

# Testing and Demo Readiness Skill

## Test strategy
- Use the project's existing test stack; prefer Vitest for TypeScript modules and React components.
- Keep unit tests deterministic and independent of external APIs.
- Use a mock model client for routine development, CI, and the primary demo path.
- Add API integration tests with Fastify injection and frontend interaction tests for the main workflow.
- Cover the end-to-end path: select verified objective, generate activities, validate output, edit content, preview, export workbook, export answer key.
- Include negative paths: invalid request, malformed model output, provider timeout, failed validation, and PDF export error.
- Test mathematical answers with deterministic assertions.
- Run typecheck, lint, tests, and production build before release.

## Demo readiness
- Provide sample curriculum objectives and deterministic mock responses so the demo works without credits or network access.
- Clearly label mock/demo mode; never imply mock output came from the live model.
- Keep setup instructions short and verify them from a clean checkout.
- Document required environment variables without including secrets.
- Prepare one known-good demo scenario and test it from start to finish.
- Ensure the app can recover from an API error without losing user edits where practical.
- Capture screenshots only from the actual working application.
- Do not add last-minute features that threaten the core flow unless required.

## Final checklist
- [ ] Fresh install and setup succeed.
- [ ] `.env.example` contains placeholders only.
- [ ] Mock mode works without provider credentials.
- [ ] Core workflow passes.
- [ ] Workbook and answer-key PDFs are correct.
- [ ] No visible broken controls or major console errors.
- [ ] README includes run, test, and demo instructions.
