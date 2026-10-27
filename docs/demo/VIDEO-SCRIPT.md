# SomaPath Video Demo Script (3 Minutes)

**Track:** Indie Developer — Meta Global AI Developer Hackathon 2026  
**Persona:** Grace Atuhaire, Mathematics Teacher at a lower-secondary school near Kabale, Southwestern Uganda  
**Subject & Topic:** Senior 2 Mathematics — *Mappings and relations* (Outcome: *Find the domain and range*)  
**Core Design Principle:** *Muse writes, code checks.*  

---

## Overview and Timing

| Time | Scene | Focus | Live Muse Moment |
|---|---|---|---|
| **0:00 – 0:25** | Scene 1: The Problem & Studio Setup | Context in Uganda, syllabus grounding, choosing Senior 2 | Prepared / Studio UI |
| **0:25 – 0:55** | Scene 2: Past Paper to Syllabus Outcome | Uploading an exam page photo; Muse vision mapping | **Live Muse Moment 1** |
| **0:55 – 1:50** | Scene 3: Local Context & Extended Items | Lake Bunyonyi context, "Written by Muse" items, "Advise …" decision, code calculation & scoring | **Live Muse Moments 2 & 3** |
| **1:50 – 2:25** | Scene 4: Wording Review | Muse auditing English clarity, deterministic check of quotes and numbers | **Live Muse Moment 4** |
| **2:25 – 3:00** | Scene 5: Separate A4 PDF Export | Verification checklist, separate Student Workbook (no answers) & Answer Key (full working) | Prepared / Real PDF Engine |

---

## Detailed Script

### Scene 1: The Problem & Studio Setup (0:00 – 0:25)

**Visual:**
- Camera opens on SomaPath studio at `http://127.0.0.1:5173`.
- Clear, uncluttered interface. The Context Bar at the top shows: *Uganda · Senior 2 Mathematics · Mappings and relations · Find the domain and range*.
- Mouse clicks **Senior 2** in the class selector, then clicks **Mappings and relations** (Term 1, 15 periods).

**Action:**
1. Point cursor to the step banner (Choose → Review and edit → Export).
2. Highlight the syllabus citation: *NCDC Mathematics Syllabus (2019), p. 29 (PDF p. 31), Term 1, Outcome b*.

**Voiceover (Grace):**
> "In Uganda, secondary schools are transitioning to the new competency-based curriculum from the National Curriculum Development Centre (NCDC). But our textbooks are outdated, printed worksheets are scarce, and classes often have sixty learners who are still mastering English.
> 
> As a teacher in Kabale, I need practice grounded in our exact syllabus, set in places my students recognise, with full worked solutions. This is SomaPath."

---

### Scene 2: Past Paper to Syllabus Outcome (0:25 – 0:55)

> 🎬 **LIVE MUSE MOMENT 1 (Recorded Live with Muse Spark Vision):**  
> *The lead records this segment live with `MODEL_PROVIDER=meta` using the sample paper page at `docs/demo/sample-test-page.jpg`.*

**Visual:**
- Grace scrolls to the panel titled **"Start from a past paper"**.
- Drag and drop `docs/demo/sample-test-page.jpg` (an NCDC sample page featuring an arrow diagram and a number bases question).
- A brief processing indicator appears: *"Muse is reading the questions and matching them to the verified syllabus catalogue…"*.
- Within seconds, Muse displays cards for the identified questions:
  1. *Question 1: Abacus count in base 5 → S1 Number Bases*
  2. *Question 2: Arrow diagram showing relation pairs → S2 Mappings and relations (Find the domain and range)*
- Mouse hovers over Question 2 and clicks the primary button: **"Practise this outcome"**.
- The page scrolls down smoothly; Senior 2 is selected, and *Outcome b: "identify domain and range of a mapping (k u)"* is highlighted.

**Voiceover (Grace):**
> "Often, we start from an old exam page or national sample paper. I upload a photo of our test paper. 
> 
> Muse reads the page and maps the questions directly to our verified syllabus catalogue. It cannot invent an outcome because our backend constrains the response format to verified syllabus enum IDs. 
> 
> I click 'Practise this outcome' on the domain and range mapping question, and SomaPath instantly sets up the exact curriculum unit."

---

### Scene 3: Local Context & Extended Items (0:55 – 1:50)

> 🎬 **LIVE MUSE MOMENT 2 (Local Context Rewording) & LIVE MUSE MOMENT 3 (Extended Item Authoring):**  
> *The lead records this segment live with `MODEL_PROVIDER=meta`.*

**Visual:**
- In the Choose step, Grace types in the Local Context field:  
  `near Lake Bunyonyi; most families grow Irish potatoes and catch crayfish`
- She confirms the section breakdown: **2 Guided practice**, **4 Short-response**, **1 Extended item**, **1 Situation of Integration**.
- Click **"Generate draft"**.
- Generating status shows: *"Writing the stories around checked maths…"*
- Screen transitions to **Step 2: Review and edit**.
- Point to the banner: **"Written by Muse"** badge on Section C (Item 1).
- Show the situation box:
  > *"Ssekandi is the store keeper of a farmers' cooperative in Butaleja / near Lake Bunyonyi. He pairs each farmer's number with the number of bags of Irish potatoes delivered: {(2, 20), (3, 27), (4, 22), (6, 23), (7, 24)}. A buyer will take the harvest only if every farmer delivered at least 18 bags. Ssekandi wants to know whether the buyer will take the produce."*
- Show parts (a), (b), (c), and especially part (d):
  > *"(d) Advise Ssekandi whether the buyer will take the potatoes. Support your advice using your answer to part (c)."*
- Toggle the switch: **"Show answers and scoring"** on the left panel.
- The card expands to reveal:
  - The calculated range: `{20, 22, 23, 24, 27}`.
  - The advice decision derived deterministically by SomaPath (every value is $\ge 18$, so advice is positive).
  - The **Proposed scoring** table: *Score 3 for explanation matching assessment guidance, Score 2 for correct values from situation, Note: Accept any other correct method*.
- Point out the vector-rendered arrow diagram, drawn deterministically from task data.

**Voiceover (Grace):**
> "Our core architecture is: **Muse writes, code checks.** 
> 
> I enter our local context: families farming Irish potatoes and catching crayfish near Lake Bunyonyi. 
> 
> Muse invents a realistic Ugandan story with linked calculation parts and a closing 'Advise …' decision in the authentic UNEB style. But Muse never writes the maths answer. 
> 
> SomaPath calculates every answer, checks that all required numbers exist in the story, determines the decision, and builds the proposed scoring guide. If Muse hallucinates a number or adds a method hint, the studio refuses it and keeps the prepared version. Maths diagrams are drawn by code from checked data, never generated as hallucinated images."

---

### Scene 4: Wording Review (1:50 – 2:25)

> 🎬 **LIVE MUSE MOMENT 4 (Wording Reviewer):**  
> *The lead records this segment live with `MODEL_PROVIDER=meta`.*

**Visual:**
- Grace focuses on the left sidebar under **"Check the wording"**.
- Click **"Check wording with Muse"**.
- A panel opens showing Muse's review:
  - *Identified phrase:* "pairs members of one set with members of another"
  - *Suggestion:* "joins each number in the first group to a number in the second group"
  - *Reasoning:* Simpler English for lower-secondary learners who speak Rukiga at home.
- Grace clicks **"Apply suggestion"**.
- The text in the card updates in place.
- The sticky footer updates: *"Maths checks passed"*. Edits were re-checked deterministically to guarantee that no numbers or units were altered.

**Voiceover (Grace):**
> "Next, I use Muse as an English reviewer. In Ugandan classrooms, complex vocabulary often trips up learners before they can even try the maths.
> 
> Muse scans our draft for idioms, over-complicated sentences, or cultural mismatch. Here, it suggests simpler wording for our relation definition. 
> 
> The server verifies that the suggested replacement actually appears in the text and hasn't changed any numbers. I click 'Apply', and my draft is instantly tailored for my learners."

---

### Scene 5: Separate A4 PDF Export (2:25 – 3:00)

**Visual:**
- Click **"Continue to export"** (navigates to Step 3).
- Display the pre-print checklist:
  - ✓ *Maths checks passed.*
  - ✓ *Notes for the teacher: A teacher must check drawings against assessment guidance.* (Checkbox: *I have read these notes* [checked])
  - ✓ *I have reviewed this workbook.* (Checkbox [checked])
- Two download cards appear:
  1. **Student workbook:** *"Learning guide, questions and writing space. No answers."*
  2. **Answer key:** *"Full working, proposed scores and the integration rubric."*
- Click **"Preview"** on Student Workbook: iframe opens showing A4 Page 1 (*Learn the idea: key words, what you already know, worked example, no answers*).
- Click **"Preview"** on Answer Key: iframe opens showing worked solutions, scoring criteria, and the Situation of Integration C1–C4 rubric.
- Click **"Download"** for each. Show the downloaded PDF files in the browser tray.

**Voiceover (Grace):**
> "Finally, we export. A non-negotiable rule of SomaPath: the student workbook and the answer key are **strictly separate PDFs**. Student sheets never contain answers or spoilers.
> 
> As a teacher, I confirm my review. The student workbook prints with 'Learn the idea' on page one, structured questions, and ample workspace for sixty learners. 
> 
> The answer key gives me complete working, proposed marks, and an NCDC integration rubric. No internet needed in the classroom, zero student data collected, and completely grounded in the curriculum. 
> 
> That is SomaPath: empowering teachers with AI they can trust."

---

## Instructions for Live Recording

When the lead records the final video with a live Meta Model API key:
1. Ensure `MODEL_PROVIDER=meta` and `MODEL_API_KEY` are configured in `backend/.env`.
2. Keep the video under 3 minutes (target 2m 45s to leave headroom).
3. Use 1080p resolution (1920×1080) in the browser, 100% zoom.
4. Record mouse cursor clearly.
5. In the export step, zoom briefly on the PDF footer to highlight: *"UG-LS-MATH-2019-S2-T1-MAP-B · NCDC Mathematics Syllabus · copyright 2019 · Reviewed by the teacher"*.
