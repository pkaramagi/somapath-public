---
name: curriculum-grounding
description: Keep workbook generation tied to a verified curriculum objective dataset (current scope: Uganda lower secondary S1 mathematics; see AGENTS.md).
---

# Curriculum Grounding Skill

## Core principle
The curriculum dataset—not the language model—is the source of truth for curriculum objectives.

## Guidelines
- Use only curriculum objectives verified from reliable source material and record the source, document title, grade/year, subject, and page or section when available.
- Do not invent curriculum standards, official wording, source citations, or claims of approval.
- Store objectives as structured data with stable IDs, grade/year, topic, objective text, source metadata, and verification status.
- Make the user select an existing objective before generation; pass its ID and exact text to the backend.
- In prompts, instruct the model to create practice activities for the selected objective and not to create or rewrite official curriculum claims.
- Display the selected objective and source information in the interface.
- Distinguish source curriculum wording from generated examples and from user edits.
- If source information is incomplete or disputed, label it for review rather than presenting it as verified.
- Do not scrape or redistribute copyrighted curriculum materials beyond permitted use. Follow source terms and applicable licensing.
- Keep the initial objective dataset small and auditable for the hackathon.

## Definition of done
- Every selectable objective has traceable source metadata.
- The generation flow cannot silently substitute a model-invented objective.
- Unverified items are clearly marked and excluded from verified-only selection.
