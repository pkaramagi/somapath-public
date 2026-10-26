# O-Level Mathematics Content Plan (Zambia, Forms 1 to 4)

Written 2026-10-22. Source: Zambia Ordinary Mathematics I Syllabus, Forms 1 to 4, Curriculum Development Centre, Lusaka. The converted syllabus is in `../Final-O-LEVEL-MATH-1-4-final.pdf-...`. Every competence is listed in `COMPETENCE-MAP.md`. Maths is the first O-level subject we build; the other four syllabi in `../` wait until this one is done.

## What we are making

Maths lessons that a Form 1 to Form 4 student can read alone and understand. No tutor needed, no teacher needed. If a student in a village school with one textbook for the class can open a page and get it, the lesson has done its job.

The lessons go on a web app where any student can open them and use them straight away. That is the main product. Printed books on KDP, one per form, come second and are built from the same lesson files.

What the web app needs from the content:

- One lesson is one file with a short header (code, form, topic, sub-topic, lesson number, title). The app reads the headers to build its menus, so nothing has to be rewritten later.
- Browse by form, then topic, then lesson. Also a plain search, because a student will type "simultaneous equations" or "bearings", not a syllabus code.
- Each lesson stands alone on one screen: idea, worked examples, Watch out, Try it, Answers. Answers sit under a "Show answers" control so the student tries first.
- Written for a phone. Most students will be on a cheap Android phone with little data. Maths is written in a form the app can render cleanly (plain text where possible, simple notation where not). Diagrams are small, simple and labelled.
- Topic checks are separate files, so the app can offer them as a quiz at the end of each topic.
- Nothing in a lesson depends on book layout. A lesson points to an earlier lesson by its title, and the app turns that into a link.

## What a Form is

Forms are the years of senior school, the school a child goes to after finishing primary school. Form 1 is the first year after primary. In the older Zambian grade naming it is Grade 8. So:

| Form | Senior school year | Older grade name | Usual age |
|---|---|---|---|
| Form 1 | First year after primary | Grade 8 | 13 to 14 |
| Form 2 | Second year | Grade 9 | 14 to 15 |
| Form 3 | Third year | Grade 10 | 15 to 16 |
| Form 4 | Fourth year | Grade 11 | 16 to 17 |

The web app shows both names on every menu, for example "Form 1 (first year of senior school)", so a student, a parent or someone outside Zambia can find the right level without knowing the system.

## Who it is for

- Senior school students in Forms 1 to 4 working towards the Zambian School Certificate exam, most of them without extra help at home.
- Parents who want to help but who found maths hard themselves.
- Teachers who want ready worked examples in a Zambian setting.

## Scope

| Form | Topics | Specific competences | Lessons (estimate) |
|---|---|---|---|
| Form 1 | Numbers, Integers, Approximation and Estimation, Sets, Algebra, Matrices, Angles, Pythagoras, Statistics | 12 | about 70 |
| Form 2 | Coordinate Geometry, Relations and Functions, Algebra, Polygons, Simultaneous Equations, Travel Graphs, Financial Arithmetic | 11 | about 70 |
| Form 3 | Indices, Circles and 3D Shapes, Symmetry, Construction, Locus, Similarity and Congruence, Cumulative Frequency, Bearings, Variation, 2x2 Matrices | 13 | about 80 |
| Form 4 | Quadratics, Inequations and Linear Programming, Vectors, Trigonometry, Transformations, Probability | 8 | about 70 |
| **Total** | 32 topics | **44** | **about 290** |

The syllabus competences are wide. "Apply the concept of Investment in everyday life" alone covers income tax, VAT, shares and investment bonds. So one competence becomes several lessons, one idea each. The lesson count above is an estimate. It gets fixed in step 1 below, when each competence is broken into its ideas.

## The plain language rule

This is the rule everything else serves. Students fail maths because the explanation was written for someone who already understood it. So:

- One idea per lesson. If a lesson needs the word "and" in its title, split it.
- Say what the idea is for before saying what it is. "You use this when you want to know how much a loan will really cost you" comes before "compound interest is".
- Short sentences. Everyday words. "Take away" is allowed next to "subtract". A hard word gets explained the first time it appears, in one line, and is then used normally.
- Every worked example is from life in Zambia: kwacha prices at Soweto market, mealie meal bags, ZESCO units, bus fares from Lusaka to Kitwe, football league tables, rainfall in the wet season, a plot in a compound. No apples and no dollars.
- Show every step. Never write "simplifying gives" and skip three lines. If a step uses something from an earlier lesson, name that lesson.
- The common mistake is shown and named, so the student recognises it in their own work.
- British spelling. Metric units. Kwacha and ngwee.

## One lesson, one idea

Every lesson follows the same shape, in this order.

```
---
code: 2.7.1.1
form: 2
topic: Financial Arithmetic
subtopic: Financial Interest
lesson: 3 of 5
title: Compound Interest
syllabus_competence: Apply the Financial Interest in everyday life
---

# Compound Interest

**What this is for.** One or two sentences. Where a person meets this in real life.

**The idea in plain words.** The explanation. No formula yet. A picture or table if it helps.

**The formula** (if there is one), with every letter explained in words.

## Worked example 1
A Zambian situation. Every step shown. Short note beside any step that is easy to get wrong.

## Worked example 2
A slightly harder one, same idea.

## Watch out
The one or two mistakes most students make here.

## Try it
Six to ten questions, easy to harder. Last one or two in exam style.

## Answers
Full answers, not just the final number.
```

Each topic ends with a one-page **Topic check**: ten mixed questions in exam style with answers, so the student knows if they are ready to move on.

## Products

**First: the web app library.** All four forms as single-idea lessons with topic checks, browsable by form and topic, open to any student.

**Second: four books,** one per form, built from the same lesson files, plus a fifth later.

| Book | Form | Lessons | Note |
|---|---|---|---|
| Maths Made Clear: Form 1 | 1 | about 70 | Numbers through Statistics |
| Maths Made Clear: Form 2 | 2 | about 70 | Coordinate Geometry through Financial Arithmetic |
| Maths Made Clear: Form 3 | 3 | about 80 | Indices through 2x2 Matrices |
| Maths Made Clear: Form 4 | 4 | about 70 | Quadratics through Probability |
| Maths Made Clear: Exam Practice | 1 to 4 | later | Past-paper style questions by topic, with full answers |

Working titles only. Author: Phillip Karamagi. Black and white interior, paperback, KDP. Diagrams drawn clean and simple so they print well in black and white.

## Folder layout

```
math/
  PLAN.md
  COMPETENCE-MAP.md
  form-1/
    TOPIC-BREAKDOWN.md        (each competence split into its lessons, with titles)
    lessons/1.1.1.1-01-kinds-of-numbers.md ...
  form-2/ ... form-3/ ... form-4/
  production/   (book.css, build script, covers)
```

File names carry the syllabus code, the lesson number within that competence, and the plain title.

## Build order

1. **Topic breakdown, all four forms.** Read each competence's learning activities and split it into single-idea lessons with plain titles. This fixes the real lesson count and the order. One file per form.
2. **Template and samples.** Write three sample lessons from Form 1 (one number lesson, one algebra lesson, one geometry lesson with a diagram). Give them to someone who struggled with maths at school. If they cannot follow, fix the template before writing more.
3. **Form 1, start to finish.** Lessons, topic checks, answers. Load it onto the web app as soon as it is complete, then build the book. Form 1 first because it is the biggest market, students buy it at the start of secondary school, and its topics are the foundation for the other three forms.
4. **Form 2, then Form 3, then Form 4.** Same shape. Each later lesson names the earlier lesson it builds on.
5. **Exam Practice book.** Once all four forms exist, pull the exam-style questions together by topic and add more.
6. **Books.** Each form's book is built once that form is live on the app.

## Checks before any lesson is called done

- Reads as a person wrote it. No AI markers.
- One idea only. A student who knows nothing about the topic could follow it in one read.
- Every example is Zambian and realistic in its numbers.
- Every step is shown. Every answer is worked, not just stated.
- The "Watch out" section names a real, common mistake.
- Correct code, form, topic and competence in the header.
