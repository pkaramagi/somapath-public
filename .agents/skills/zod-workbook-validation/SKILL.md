---
name: zod-workbook-validation
description: Define and enforce runtime schemas and deterministic quality checks for AI-generated workbook activities.
---

# Zod Workbook Validation Skill

## Purpose
Ensure model-generated workbook content is structurally safe, complete, and suitable for rendering before users edit or export it.

## Guidelines
- Define Zod schemas for generation requests, curriculum objectives, activities, workbook documents, answer keys, and API responses.
- Use discriminated unions when activity types have different answer fields.
- Set reasonable maximum lengths and array sizes to prevent huge or malformed payloads.
- Return validation issues in a stable, human-readable format suitable for the UI.
- Keep schema validation separate from semantic and mathematical validation.
- Treat all model output as untrusted, even if it appears to be valid JSON.
- Avoid accepting arbitrary HTML, scripts, URLs, or unknown properties unless specifically required.
- Preserve a stable link between each activity and its source curriculum objective.

## Deterministic checks
- Verify required instructions and answer fields exist.
- Verify the activity count matches the requested count or report the discrepancy.
- Check number ranges, operation constraints, and answer-key consistency where applicable.
- For arithmetic questions, calculate expected answers in code rather than asking another model to confirm them.
- Flag ambiguous questions, missing units, duplicated activities, or answer mismatches when reliable checks can be implemented.
- Separate hard errors from warnings; never silently change a mathematically incorrect answer.
- Do not pretend automated checks can prove educational quality or curriculum compliance.

## Tests
- Maintain fixtures for valid and invalid activity types.
- Test boundaries, missing fields, oversized text, incorrect answers, duplicate IDs, and objective mismatches.
- Include regression cases for every discovered failure.
