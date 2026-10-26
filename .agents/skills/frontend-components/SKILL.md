---
name: frontend-components
description: Create accessible, reusable React and TypeScript components for the AI Workbook Studio interface.
---

# Frontend Components Skill

## Use this skill when
Building or revising React components, forms, editor panels, progress states, previews, validation messages, navigation, or responsive layouts.

## Component principles
- Use React + TypeScript with clear prop interfaces and small, focused components.
- Keep presentation separate from API calls and domain validation.
- Prefer reusable components with explicit props over deeply coupled components.
- Avoid unnecessary global state. Keep state close to the component that owns it until sharing is genuinely needed.
- Handle loading, empty, success, validation-error, API-error, and disabled states where relevant.
- Make all interactive elements keyboard accessible, with visible focus indicators and useful labels.
- Use semantic HTML, accessible form labels, appropriate heading order, and ARIA only when native HTML is insufficient.
- Ensure layouts work on desktop and mobile, and that print/export workflows remain understandable.
- Do not use color as the only way to communicate a status.
- Avoid placeholder buttons or controls that appear functional but do nothing.

## Core components to build
- `WorkbookSetupForm`: grade/year, topic, objective, difficulty, number of activities, and worksheet preferences.
- `CurriculumObjectivePicker`: search and select from verified curriculum objectives.
- `GenerationProgress`: clear progress and retry/cancel affordances where supported.
- `ActivityCard`: display an activity, instructions, answer format, and validation status.
- `WorkbookEditor`: allow safe editing of generated activity text and ordering.
- `ValidationSummary`: explain validation failures and warnings in plain language.
- `WorkbookPreview`: show the workbook layout before export.
- `ExportPanel`: download printable workbook and answer key.
- `ApiErrorNotice`: actionable and non-technical error messages.

## Data and safety
- Treat model output as untrusted data. Render text as text; do not inject generated HTML.
- Use shared TypeScript types for API request and response shapes.
- Keep API secrets out of frontend environment variables and bundles.
- Preserve a visible distinction between curriculum-grounded content and user-edited content.
- Do not claim a worksheet is curriculum-aligned unless its selected objective is present in the verified curriculum dataset.

## Testing requirements
- Test key form validation and user interactions.
- Test empty, loading, error, and success states.
- Test keyboard operation for critical workflows.
- Prefer React Testing Library and Vitest if already configured.

## Definition of done
- Components have typed props and clear responsibilities.
- Important states are represented.
- Accessibility and responsive behavior are checked.
- No visible control is inert.
