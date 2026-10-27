# Mathematics Drafts Review (Senior 1 – Senior 4)

**Reviewer:** Experienced Ugandan Secondary Mathematics Teacher  
**Reader:** Lead Developer, AI Workbook Studio / SomaPath  
**Scope:** Systematic review of prepared mathematics drafts across all 112 outcomes in `shared/src/practice-objectives.ts` (S1: 31, S2: 57, S3: 19, S4: 5), checking at least two variations each (offline, zero API calls).  
**Reference Standards:** NCDC Lower Secondary Mathematics Curriculum, UNEB UCE Mathematics Paper 1 (456/1) standards (2024 & 2025 papers), and `docs/curriculum/UGANDA-PAPER-STYLE.md`.

---

## 1. Executive Summary: The Ten Most Important Problems

1. **Unsolvable Situations of Integration Due to Missing Data (`PROB-G`, `INT-F`)**
   In several Situations of Integration (notably `UG-LS-MATH-2019-S3-T3-PROB-G` v0 on school project fundraising, and `UG-LS-MATH-2019-S1-T1-INT-F` on market stalls), the student-facing `scenario` and question prompt omit the essential numerical data (e.g. survey counts of parents, pairwise intersections, and decision thresholds), leaving them buried inside the backend `support` property. A learner sitting with the printed workbook or exam task has literally zero numbers to work with, making the task completely unsolvable.
   *Fix:* Ensure all required numerical facts, conditions, and decision criteria are integrated directly into the learner-facing scenario/support block.

2. **Nonsensical Real-World Fraction and Decimal Scenarios (`FPD-D`)**
   In `UG-LS-MATH-2019-S1-T1-FPD-D` (v0 Q1 and v1 Q1), stories ask: *"Mariam reads a story book in Mbale. She reads 1.75 of the book on Saturday and 1 of it on Sunday. What fraction of the book has she read? (Answer: 2.75)"* and *"Chebet plants beans on 4 of the garden and groundnuts on 3.5 of it... (Answer: 7.5)"*. A book or a garden is a single whole (1 unit); reading 2.75 of a book or planting 7.5 of a garden is nonsensical in English and mathematics. Moreover, the prompt asks *"What fraction..."* while the answer key gives a decimal (`2.75`).
   *Fix:* Frame stories around quantities that can naturally exceed 1 (e.g. kilograms of produce, litres of milk) or keep parts of a whole strictly $< 1$ and summing to at most 1. Match the requested format (fraction vs decimal).

3. **Inappropriate Working Method for Decimal Arithmetic (`FPD-D`)**
   For the objective *"Calculate with decimals"*, the worked solutions convert every decimal into a vulgar fraction (e.g., $10.25 = 41/4, 2 = 2/1$), find common denominators, subtract numerators, and divide back to a decimal. The S1 curriculum explicitly teaches vertical column addition and subtraction of decimals with aligned decimal points ($10.25 - 2.00 = 8.25$). Forcing fraction conversion is mathematically convoluted and pedagogical malpractice for lower secondary learners.
   *Fix:* Replace fraction conversion with vertical decimal alignment in the worked steps.

4. **Negative Dimensions in Real-World Geometry/Quadratic Word Problems (`ALG2-E`)**
   In `UG-LS-MATH-2019-S2-T2-ALG2-E` (v1 Q1), the story states: *"The design for a rectangular garden in Kanungu leads Kato to the equation $x^2 + 14x + 48 = 0$."* Solving yields $x = -6$ and $x = -8$. A physical garden cannot have negative lengths. Real-world modelling in UCE mathematics must produce positive physical dimensions.
   *Fix:* Ensure word problems generate quadratic equations with at least one positive root (e.g. $x^2 + 2x - 48 = 0 \implies (x+8)(x-6)=0 \implies x = 6\text{ m}$).

5. **Evaluating Fractional Vertices for Discrete Items in Linear Programming (`LP-C`)**
   In `UG-LS-MATH-2019-S4-T1-LP-C` (v1 Q1 and Q2), the worked solutions evaluate the profit objective function at non-integer vertices such as $(0, 7.33)$ for candles and $(8.2, 0)$ for batches of bread, calculating $4,500 \times 7.33 = 33,000\text{ shillings}$. In Ugandan UCE papers, candidates are penalized if they evaluate fractional quantities for indivisible physical goods.
   *Fix:* Adjust constraints so that the feasible polygon corners are integer lattice points, or explicitly instruct learners to test integer coordinates within the feasible region.

6. **Missing Learning Guide Topic Notes and Inline Paragraph Formatting for Tax Bands (`BUS3-G`)**
   In `UG-LS-MATH-2019-S3-T2-BUS3-G` (Income Tax from Stated Bands), the learning guide pulls `TOPIC_NOTES['business-3']`, which covers compound interest ($A = P(1+r/100)^n$) and forex exchange rates, providing zero teaching notes on taxable allowances, gross pay, or PAYE tax bands. In addition, the tax bands are written as a long run-on paragraph rather than a structured schedule table. In UNEB UCE exams (e.g. UNEB 2025 Paper 1 Item 6 Table 3), tax bands are *always* presented in a small table (`Taxable income (Shs)` vs `Rate of tax (%)`).
   *Fix:* Provide dedicated topic notes for PAYE/taxable income, and present tax bands as a clean schedule table.

7. **Prescribing Methods and Surrendering Modelling Equations in Assessment Items (`SIMEQ-B`, `ALG2-E`, `MAT-D`)**
   Assessment questions frequently dictate the solving method (e.g. *"Solve by elimination"*, *"Solve by factorising"*, *"using substitution"*). UNEB UCE assessments leave method selection to the student. Worse, in `SIMEQ-B` (v1 Q2), after introducing 54 heads and 158 legs, the prompt immediately surrenders the equations: *"so $x + y = 54$ and $2x + 4y = 158$. Solve by elimination..."*, depriving the learner of the vital modelling step.
   *Fix:* Omit method prescriptions in short and extended items (use standard UNEB command: *"Solve the simultaneous equations:"*), and require learners to form their own equations from word problems.

8. **Unrealistic Ugandan Quantities and Contexts (`FPD-C`, `INT-D`)**
   Quantities are frequently disconnected from Ugandan reality: in `FPD-C` (v1 Q1, Q2), fetching $3/5\text{ litre}$ ($600\text{ ml}$) of water in the morning and $1/12\text{ litre}$ ($83\text{ ml}$) in the afternoon for an entire secondary school in Kotido (where water is fetched in 20L jerrycans), or preparing $5/8\text{ litre}$ ($625\text{ ml}$) of juice for a *party* in Nwoya. In `INT-D` (v0), an 8-storey hotel with an underground kitchen, 7 floors above ground, and a service lift in rural Kyenjojo is culturally and economically implausible.
   *Fix:* Use realistic Ugandan quantities (e.g. 20L jerrycans, 10–50L for parties) and relocate multi-storey commercial buildings with lifts to Kampala, Jinja, or Entebbe.

9. **Raw Unformatted Monetary Numbers and Missing Units (`IND-A`, `FUNC-A`, `FUNC-B`)**
   Expected answers in `IND-A` output raw integers such as `1000000`, `800000`, and `17500` without the `Shs` currency prefix or comma grouping. In `FUNC-A` and `FUNC-B`, questions asking for price or fare in thousands of shillings give bare numbers like `48` or `24` with no units. In UNEB marking schemes, omitted units or improper currency formatting lose accuracy/units marks.
   *Fix:* Format all monetary answers as `Shs 1,000,000` with comma separators, and explicitly include units (`48 thousand shillings` or `Shs 48,000`) in function answer keys.

10. **Grouped Frequency Data Formatted as Text Strings Rather Than Tables (`DATA3-D`, `DATA3-E`)**
    In `DATA3-D` and `DATA3-E`, frequency distributions in short-response items are presented as inline sentences separated by semicolons (`Time (minutes): 5 – 14, 4 learners; 15 – 24, 11 learners; ...`). In Ugandan secondary mathematics, frequency distributions must always be presented as two-row or two-column frequency tables. Semicolon strings are hard for learners with limited English to parse and do not match UNEB exam presentation.
    *Fix:* Render all grouped frequency distributions as clean, standard frequency tables.

---

## 2. Senior 1 Review Findings

| Outcome ID | Var | Section | Quoted Text | Problem | Severity | Suggested Fix |
|---|---|---|---|---|---|---|
| `UG-LS-MATH-2019-S1-T1-NB-001` | 0 | Guided practice | *"This abacus is set for base 2, so a rod can hold at most 1 beads."* | Singular noun disagreement ("1 beads"). | awkward | Change to "at most 1 bead". |
| `UG-LS-MATH-2019-S1-T1-NB-001` | 0, 1 | Short-response | *"The abacus below shows a number in base 4. Write down the number it shows."* (repeated ×4) | Mechanical repetition: all four items repeat the identical sentence template with only base/digits swapped. | minor | Vary phrasing: "State the number represented...", "Read the value on the abacus...". |
| `UG-LS-MATH-2019-S1-T1-NB-002` | 0, 1 | Short-response | *"Convert 342 (base 8) to base 10."* / *"Answer: 226 (base 10)"* | Uses parenthetical software notation rather than standard Ugandan subscript notation. | awkward | Use subscript notation ($342_{\text{eight}}$ or $342_8$). |
| `UG-LS-MATH-2019-S1-T1-NB-003` | 0, 1 | Guided / Short | *"Step 1: change each number to base ten... Step 2: calculate in base ten. Step 3: change back..."* | Fails to teach direct column addition/subtraction in the specified base with carries/borrows, which is the syllabus requirement. | misleading | Show direct column addition/subtraction in the given base, using base 10 conversion only as a check. |
| `UG-LS-MATH-2019-S1-T1-INT-D` | 0 | Extended item | *"A hotel in Kyenjojo has floors above and below the ground... The conference hall is 7 floors above ground level..."* | Setting an 8-storey luxury hotel with underground basements and service lifts in rural Kyenjojo is unrealistic for Uganda. | awkward | Relocate setting to Kampala, Jinja, or Entebbe. |
| `UG-LS-MATH-2019-S1-T1-INT-D` | 0 | Situation of Integration | *"Working: Temperatures: 5 + 3 = 8; − 5 = 3; − 1 = 2; + 4 = 6 (°C)."* | Broken arithmetic syntax with dropped operands (`− 5 = 3`, `− 1 = 2`). | wrong answer | Write complete equations: $8 - 5 = 3$, $3 - 1 = 2$, $2 + 4 = 6$. |
| `UG-LS-MATH-2019-S1-T1-INT-F` | 0, 1 | Situation of Integration | *"A new market in Kampala has 33 stalls... prepare a plan for Ismail. List the stalls for each group of sellers."* | The prompt never defines what the groups of sellers are (fruit, clothes, other) or which stall types they should receive. Unsolvable by learners. | misleading | Explicitly state the stall criteria in the prompt (e.g. fruit vendors get prime-numbered stalls). |
| `UG-LS-MATH-2019-S1-T1-FPD-C` | 1 | Guided practice | *"Mugisha fetches water for a school in Kotido. He pours in 3/5 litres in the morning and 1/12 litres in the afternoon."* | Unrealistic quantities: fetching $600\text{ ml}$ and $83\text{ ml}$ of water for a school. Water is carried in 20L jerrycans. | awkward | Use realistic units (jerrycans) or larger whole litres. |
| `UG-LS-MATH-2019-S1-T1-FPD-C` | 1 | Guided practice | *"Apio makes 5/8 litres of juice for a party in Nwoya. The guests drink 3/5 litres."* | $625\text{ ml}$ of juice for a party is absurdly small. | awkward | Use realistic volumes: 5, 10, or 20 litres. |
| `UG-LS-MATH-2019-S1-T1-FPD-C` | 1 | Short-response | *"Without using a calculator, work out1/5 + 3/5."* | Missing space between "out" and fraction ("workout1/5"). | minor | Insert space: "work out 1/5 + 3/5". |
| `UG-LS-MATH-2019-S1-T1-FPD-C` | 1 | Short-response | *"1/5 = (1 x 5)/(5 x 5) = 5/25. 3/5 = (3 x 5)/(5 x 5) = 15/25."* | Unnecessary scaling when denominators are already identical (5). Confuses learners. | misleading | Add numerators directly over the existing common denominator: $(1+3)/5 = 4/5$. |
| `UG-LS-MATH-2019-S1-T1-FPD-D` | 0 | Guided practice | *"Mariam reads a story book in Mbale. She reads 1.75 of the book on Saturday and 1 of it on Sunday. What fraction... Answer: 2.75"* | A single book is 1 whole. Cannot read 2.75 of a book. Question asks for fraction, answer gives decimal. | wrong answer | Frame around page counts or whole collections, and ensure asked format matches answer. |
| `UG-LS-MATH-2019-S1-T1-FPD-D` | 1 | Guided practice | *"Chebet plants beans on 4 of the garden and groundnuts on 3.5 of it... Answer: 7.5"* | A garden is 1 whole. Cannot plant 7.5 of a garden. | wrong answer | Use land area in acres/hectares or valid fractions summing to $\le 1$. |
| `UG-LS-MATH-2019-S1-T1-FPD-D` | 1 | Guided practice | *"The guests drink 1 litres. How much juice is left?"* | Singular noun disagreement ("1 litres"). | awkward | Change to "1 litre". |
| `UG-LS-MATH-2019-S1-T1-FPD-D` | 0, 1 | Guided / Short | *"First write the decimals as fractions: 10.25 = 41/4; 2 = 2/1..."* | Convoluted working: converting decimals to fractions to teach decimal addition/subtraction. | misleading | Show standard vertical decimal addition/subtraction with aligned decimal points. |
| `UG-LS-MATH-2019-S1-T2-BEAR-C` | 0, 1 | Guided practice | *"Ainembabazi cycles from home in Jinja to visit a friend who lives to the north. It is always written with three figures, such as 045°. What is the bearing...?"* | Pronoun "It" has no antecedent because definition of bearing was omitted from prompt. | awkward | Restore definition: "A bearing is an angle measured clockwise from north. It is always written...". |
| `UG-LS-MATH-2019-S1-T2-CONST-A` | 0, 1 | Extended / Short | *"Teacher-assessed drawing: automatic checks do not assess the drawing."* | No marking tolerance or specific criteria given to teacher (e.g. angle within $\pm 1^\circ$, line within $\pm 2$ mm). | minor | Provide explicit geometric measurement tolerances in assessment guide. |
| `UG-LS-MATH-2019-S1-T3-ALG-E` | 0, 1 | Short-response | *"Solve 3x + 4 = 19."* (repeated template) | Lacks variety: all short items use $ax + b = c$ with no negative coefficients or brackets. | minor | Include varied linear structures: $ax - b = c$, $ax + b = cx + d$, and simple brackets. |

---

## 3. Senior 2 Review Findings

| Outcome ID | Var | Section | Quoted Text | Problem | Severity | Suggested Fix |
|---|---|---|---|---|---|---|
| `UG-LS-MATH-2019-S2-T1-IND-A` | 0, 1 | Guided / Extended | *"Answer: 1000000"*, *"Answer: 800000"*, *"Answer: 17500"* | Raw unformatted integers without currency symbol or comma grouping. Violates paper style. | minor | Format as `Shs 1,000,000`, `Shs 800,000`, `Shs 17,500`. |
| `UG-LS-MATH-2019-S2-T1-VEC-C` | 0, 1 | Working | *"up -5 - -6 = 1"*, *"across -5 - -7 = 2"* | Missing brackets around negative subtrahends (`- -6`). Poor mathematical presentation. | awkward | Write with proper parentheses: $-5 - (-6) = -5 + 6 = 1$. |
| `UG-LS-MATH-2019-S2-T2-ALG2-E` | 1 | Guided practice | *"The design for a rectangular garden in Kanungu leads Kato to the equation x^2 + 14x + 48 = 0."* | Roots are $x = -6$ and $x = -8$. A physical garden cannot have negative dimensions. | misleading | Use an equation with a positive real-world dimension: $x^2 + 2x - 48 = 0 \implies x = 6\text{ m}$. |
| `UG-LS-MATH-2019-S2-T2-ALG2-E` | 1 | Guided practice | *"Factorise, then use the fact that if two factors multiply to 0, one of them is 0. Solve the equation."* | Prompt gives away the entire solving methodology and theorem. | misleading | State the problem cleanly: "Solve the equation $x^2 + 11x + 30 = 0$." |
| `UG-LS-MATH-2019-S2-T3-SET-D` | 0, 1 | All sections | *"Answer: Regions 1"* | Displays plural "Regions" when referring to a single region. | awkward | Change to singular "Region 1". |
| `UG-LS-MATH-2019-S2-T2-SIM-E` | 0, 1 | Extended item | Similar containers: area ratio to volume ratio. | Omission of standard conversion fact: $1\text{ litre} = 1000\text{ cm}^3$. | minor | Add conversion hint in situation, as done in UNEB 2025 Paper 1 Item 6. |
| `UG-LS-MATH-2019-S2-T3-SURD-A` | 1 | Extended item | *"Should Nangobi buy a longer ladder for the second job? Justify your answer."* | Ladder reach calculation: difference between required length and ladder length is over 1.5m; decision is trivial. | minor | Tighten margin to $0.2 - 0.4$ m to provide genuine critical evaluation. |
| `UG-LS-MATH-2019-S2-T3-NETS-D` | 0, 1 | Short-response | Unit conversions between litres and cubic centimetres. | Questions are purely abstract numbers without practical context. | minor | Anchor conversions in everyday containers (jerrycans, water tanks). |

---

## 4. Senior 3 Review Findings

| Outcome ID | Var | Section | Quoted Text | Problem | Severity | Suggested Fix |
|---|---|---|---|---|---|---|
| `UG-LS-MATH-2019-S3-T2-BUS3-G` | 0, 1 | Learning Guide | Learning guide pulls `TOPIC_NOTES['business-3']` covering compound interest ($A = P(1+r/100)^n$) and forex. | Complete mismatch: teacher notes and summary discuss compound interest for an income tax outcome. | misleading | Create a dedicated topic note for income tax covering gross income, allowances, and tax bands. |
| `UG-LS-MATH-2019-S3-T2-BUS3-G` | 0, 1 | All sections | *"For this question, monthly income tax is charged in bands: the first 250,000 shillings of taxable income is taxed at 0%. The next 150,000 shillings..."* | Tax bands are presented as an unbroken text paragraph. In UNEB exams, tax bands are always presented as a clean schedule table. | awkward | Format tax bands in a clear two-column table: `Taxable Income (Shs)` vs `Tax Rate (%)`. |
| `UG-LS-MATH-2019-S3-T1-DATA3-D` | 0, 1 | Short-response | *"The times, in minutes, that 42 learners take to walk to school were grouped as follows: Time (minutes): 5 – 14, 4 learners; 15 – 24, 11 learners..."* | Frequency distributions printed as inline sentences with semicolons rather than standard tables. | awkward | Present frequency distributions as standard two-row or two-column tables. |
| `UG-LS-MATH-2019-S3-T1-DATA3-E` | 0, 1 | Short-response | *"Answer: 20.1 minutes"*, *"Answer: 34.1 litres"* | Code triggered plural agreement alert on decimal values with "1" in the tenths place ("1 minutes", "1 litres"). | minor | Ensure plural applies to all decimals $> 1.0$. |
| `UG-LS-MATH-2019-S3-T2-MAT-D` | 0, 1 | Short-response | *"Answer: (-1/5 2/5 over 1 -1)"* | Plain text representation of matrices is difficult to read. | minor | Ensure math copy and UI display render matrices in standard 2D bracketed format. |
| `UG-LS-MATH-2019-S3-T3-SIMEQ-B` | 0, 1 | Short-response | *"Solve the simultaneous equations 4x + 5y = -12 and -5x + 4y = 15 by elimination."* | Assessment item prescribes the method. UNEB questions leave method selection to the learner. | misleading | Remove "by elimination"; ask "Solve the simultaneous equations:". |
| `UG-LS-MATH-2019-S3-T3-SIMEQ-B` | 1 | Guided practice | *"He counts 54 heads and 158 legs... so x + y = 54 and 2x + 4y = 158. Solve by elimination..."* | Prompt gives the simultaneous equations away directly instead of requiring the student to form them. | misleading | Ask the student to formulate the equations first, then solve. |
| `UG-LS-MATH-2019-S3-T3-PROB-G` | 0 | Situation of Integration | Scenario omits parent counts for each project, pairwise intersections, and decision threshold (all trapped in `support`). | Student worksheet is completely unsolvable because the numerical data is missing from the situation/task. | wrong answer | Move all survey numbers and the probability threshold into the learner-facing text. |
| `UG-LS-MATH-2019-S3-T3-PROB-G` | 1 | Guided practice | *"7 play both netball and volleyball and 1 play all three."* | Singular agreement error ("1 play all three"). | awkward | Change to "and 1 plays all three". |
| `UG-LS-MATH-2019-S3-T2-TRIG2-C` | 0, 1 | Guided practice | *"Use the sine rule to find..."* / *"Use the cosine rule to find..."* | In assessment parts, naming the rule reduces the task to mechanical substitution. | misleading | In assessment items, state the target side/angle without naming the rule. |

---

## 5. Senior 4 Review Findings

| Outcome ID | Var | Section | Quoted Text | Problem | Severity | Suggested Fix |
|---|---|---|---|---|---|---|
| `UG-LS-MATH-2019-S4-T1-LP-C` | 1 | Guided practice | *"Corner (0, 7.33): P = 2,000 x 0 + 4,500 x 7.33 = 33,000 shillings."* | Evaluates objective function at fractional vertices for discrete physical items (candles). Mathematically unsound. | wrong answer | For discrete physical goods, test only integer lattice coordinates within the feasible region. |
| `UG-LS-MATH-2019-S4-T1-LP-C` | 1 | Guided practice | *"Corner (8.2, 0): P = 30,000 x 8.2 + 25,000 x 0 = 246,000 shillings."* | Evaluates objective function at $8.2$ batches of bread. Unrealistic and mathematically misleading. | wrong answer | Choose constraint lines that intersect at integer coordinates or evaluate integer neighbours. |
| `UG-LS-MATH-2019-S4-T1-FUNC-A` | 0, 1 | Extended item | *"Find f(9), the fare in thousands of shillings for the trader. Answer: 24"* | Bare integer answer `24` lacks currency unit or qualifier. | minor | Answer should read `24 thousand shillings` or `Shs 24,000`. |
| `UG-LS-MATH-2019-S4-T1-FUNC-B` | 0 | Guided practice | *"Find fg(8), its selling price in thousands of shillings. Answer: 48"* | Answer key provides bare integer `48` without units. | minor | Answer should read `48 thousand shillings` or `Shs 48,000`. |
| `UG-LS-MATH-2019-S4-T2-PLANE-A` | 1 | Guided practice | *"She stands at (-5, -5, 0) and the drone hovers at (-11, -7, 3)..."* | Negative ground coordinates on a football pitch are awkward without an explicit origin description. | awkward | Clarify that the origin $(0,0,0)$ is at the centre mark of the pitch, or use positive coordinates. |

---

## 6. Summary for the Lead Developer

### What Was Done
- Conducted a comprehensive offline teacher review across all 112 outcomes in `PRACTICE_DEFINITIONS` across S1, S2, S3, and S4, checking at least two variations per outcome.
- Dumped and audited all draft texts, questions, answers, and worked solutions without making paid API calls.
- Verified mathematical calculations independently (simple interest, compound interest, surds, matrices, coordinates, 3D distances, simultaneous equations, grouped data measures, linear programming vertices).
- Scrutinized drafts for pedagogical validity, language clarity for ESL learners, Ugandan realism, and alignment with UNEB UCE Paper 1 (2024–2025) standards.

### What Remains Uncertain / Requires Educational Policy Decision
1. **Presentation of Situations of Integration:**
   In UNEB UCE papers, tasks never print separate "Support" or "Resources" headings, nor the "C1–C4 Rubric" on student papers; all context is in the scenario itself. Does the studio intend the "Support" and "Rubric" blocks to be teacher-only guidance, or should all data be consolidated into the main situation text?
2. **Formula Interpolation vs Ogive for S3 Grouped Data:**
   In S3, UNEB heavily emphasizes drawing the cumulative frequency curve (ogive) to read the median and quartiles graphically. The current system calculates these purely via linear interpolation formulas ($L + \frac{n/2 - cf}{f} \times c$). Should we explicitly guide teachers that students may estimate these from an ogive, and include graphic assessment guidance?
3. **Format of Base Subscripts:**
   Whether to enforce full LaTeX subscripting ($1101_{\text{two}}$) across all plain-text UI views, or accept `(base 2)` as an acceptable plain-text fallback.
