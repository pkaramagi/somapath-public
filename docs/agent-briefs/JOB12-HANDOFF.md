# Job 12 handoff

Branch: job12-common-mistakes. Worktree: D:/projects/somapath-job12.

## Covered skills
- percentage-amount: omit division by 100; divide the amount by the percentage.
- sequence-term: count one extra increase; omit the first term.
- missing-angle: use a full turn; return the sum of the given angles.
- algebra: when evaluating, add the coefficient or omit the constant; when solving, omit subtraction of the constant or use the wrong sign.
- common-factor: swap HCF and LCM; multiply the inputs without accounting for their common factor.

Patterns use task data only. Invalid, duplicate, non-finite, recurring-decimal and correct-answer candidates are excluded. Each skill has two tested patterns; not every task instance necessarily has two distinct wrong values. No learner diagnosis is claimed.

## Not covered
All base-number question kinds, signed integers, integer expressions and open questions are outside this first slice. Unsupported math-task skills return no notes:
- area
- bearing
- business
- business-case
- circle
- circle-part
- collinear
- compound-interest
- coordinate-point
- currency
- depreciation
- distance-3d
- divisibility
- elapsed-time
- enlargement
- estimate
- fraction-percent
- function-value
- graph-scale
- grouped-frequency
- grouped-measure
- hire-purchase
- income-tax
- index-form
- index-laws
- inequality-words
- line-equation
- line-gradient
- line-through
- linear-inequality
- lp-inequality
- lp-optimum
- mapping
- matrix-2x2
- number-line
- number-property
- number-words
- percent-change
- perimeter
- power-root
- prime-factors
- probability
- proportion
- pythagoras
- quadratic
- quantity-type
- rational-calculation
- region
- relation-pairs
- right-angle-check
- rotation
- rotation-property
- rotational-symmetry
- rounding
- set-count
- set-list
- set-operation
- similar-check
- similar-figures
- simultaneous
- solid
- solid-property
- standard-form
- surd
- table-of-values
- travel-graph
- triangle-rule
- turn
- two-sets
- unit-choice
- unit-conversion
- vector
- venn-probability
- venn-region

## Behaviour and checks
Only short-response math-task questions receive notes. Existing tasks, answers and working remain unchanged. The extra optional Muse call batches every note, uses minimal reasoning and zero retries, and never logs text. Per-note failures retain fixed prepared explanations. Unknown or duplicate reply IDs reject the batch; missing notes fall back individually.

The sentence checker enforces the computed wrong-answer token, exclusion of the correct-answer token, 200 characters, URL/HTML rejection and a British-spelling guard. These are deterministic checks, not a proof that a model explanation is pedagogically correct. Teachers still review notes. Fixed sentences are keyed by mistake code.

No workbook items were authored, no backend/.env was touched, and no paid calls were made. Existing authoring prompts and prompt version were not changed.

## Visual evidence
Actual demo exports: output/job12/answer-key.pdf and student.pdf. Rendered answer-key screenshot: output/job12/answer-key-page.png, visually inspected for wrapping and page layout. Common-mistake text appears on the answer-key pages and on no student pages.

The on-screen screenshot is blocked: the browser tool exposes no browsers and cannot create an in-app browser. Lead must capture it and perform the live Muse explanation check. Servers used only 3106 and 5278.

Final validation: npm run check exited 0: 177 shared, 518 backend and 48 frontend tests (743 total), with typecheck, lint and build passing. The existing registry lint and bundle-size warnings remain. Both job servers were stopped; no other servers were stopped.
