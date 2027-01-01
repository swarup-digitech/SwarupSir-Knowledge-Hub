# Swarup Sir's Knowledge Hub

Plain HTML/JS app (no build step). Hosted on Cloudflare Pages from this repository root, data and login on Supabase.

## Pages
| File | Purpose |
|---|---|
| `index.html` | Landing page: Student login / Teacher login |
| `student-login.html`, `student-course-selection.html`, `school-login.html` | Student sign-in and course choice |
| `teacher-login.html` | Teacher sign-in (JNVST or School portal) |
| `main.html` | Student app and JNVST teacher app (loads `teacher-app.js` and the other scripts on demand) |
| `school-dashboard.html` | School student dashboard |
| `teacher-dashboard.html` | School teacher dashboard (question bank, paper generator, previous papers) |

## Other files
- `*.js` — scripts loaded by `main.html` / `teacher-dashboard.html` (OMR, adaptive papers, progress, schedules …).
- `student-sw.js`, `student-app.webmanifest`, icons — installable student app (PWA) and offline cache.
- `*Template*.xlsx`, `*.pdf`, `*.docx` — upload templates linked from the teacher pages. Keep them in the root.
- `_headers` — Cloudflare cache rules.
- `supabase/functions/create-students/` — edge function that creates student accounts.
- `sql/` — database migrations, (see below).

## Deploying
1. Upload the repository contents to GitHub (`main` branch). Cloudflare Pages deploys automatically; no build command.
2. Edge function: `supabase login`, `supabase link --project-ref jupefjdquakqsizapzbv`, `supabase functions deploy create-students`.
3. Hard-refresh after a deploy. If an old version still shows, clear the site's service-worker data.
4. Never put a Supabase service-role key in browser code or in GitHub. The page code uses only the publishable key.

## Database (`sql/`)
All database scripts are in `sql/`. They record how the database was built. Run a file only if your database is missing that part; do not re-run everything.
`Previous_Knowledge_Test_database.sql` belongs to the Previous-knowledge Test (write your login email in its `v_email` line before running).

## Known gaps (not in this repository)
- Edge function `get-omr-result` is called by `main.html` but its source is not here. Add it to `supabase/functions/` if you maintain it.
- Scripts refer to migrations that are not in this repository: `V27_STUDENT_PROGRESS.sql` (progress.js), `V32_ANSWER_KEY_REMARK.sql` and `V34_REGENERATE_RESULTS.sql` (answer-key-remark.js), `V35_MOST_MISSED_QUESTIONS.sql` (most-missed.js). If those features are in use, the files exist elsewhere; add them to `sql/`.

## Libraries
Pinned versions: supabase-js 2.117.2, MathJax 3.2.2, SheetJS 0.20.3, jsPDF 2.5.1, jsPDF-AutoTable 3.8.2, MathLive 0.110.0, mammoth 1.8.0. Excel, PDF, Word and the math keyboard load just after the first screen appears (`skhLib()` in the page head).

## Change log
- Chapters/Subchapters and Bulk Chapters moved from Question Bank to School Course -> Subjects (per-subject buttons + bulk upload).
- Question Bank shows nothing until a Subject is selected.

## V60 — Paper sets, OMR results, descriptive grades, Error Bank
- Run `sql/V60_PAPER_SETS_PERFORMANCE_ERROR_BANK.sql` once in Supabase.
- `school-performance.js` (teacher) and `student-performance.js` (student) are new optional modules.
- Generated papers have 4 sets (A–D): MCQ order differs, descriptive questions are identical. Option order is not shuffled.
- Dashboard → Performance & Error Bank, or Previous Papers → Results & Report.

### AI explanations (Discussion PDF)
`supabase functions deploy generate-explanations` and `supabase secrets set ANTHROPIC_API_KEY=...`. Without it the tick-box shows an error and everything else works.

## V61 — Design a paper by blueprint
Run `sql/V61_BLUEPRINTS.sql` once. School Course → Subjects → **📐 Blueprints** (or dashboard **📐 Paper by Blueprint**):
download the subject's template (rows = chapters), enter the number of questions per objective × marks (Knowledge, Understanding/Comprehension, Application/Expression, Skill = HOTS), upload, check the totals preview, save.
Generate: picks questions per cell (chapter incl. sub-chapters, marks, cognitive level), avoids near-duplicates, follows the easy/average/hard split, prints internal **OR** options (2–5 marks), reports shortages, then continues into Review & Edit, 4 sets, OMR and reports. 1-mark = MCQ (tick VSA to also allow short 1-mark).

## V62 — Fill in the Blanks, True/False and One Word questions (HSLC 2026 pattern)
Run `V62_OBJECTIVE_QUESTION_TYPES.sql` once in Supabase. School Question Bank now has six types: MCQ, Short, Long, **FIB**, **TF**, **OneWord**.
- Bulk Excel: Question Type accepts `FIB` / `Fill in the blanks`, `TF` / `True/False`, `OneWord` / `One word`. TF answer = TRUE/FALSE (corrected statement in Explanation). FIB/OneWord answer = the word, or the letter A–D when four choices are given.
- Printed papers and the Model Answer Key follow the board order: MCQ → Fill in the Blanks → True/False → One Word → descriptive, each as its own section with a `1 × n = n` mark line (Assamese instructions for Assamese/Both medium).
- Online assignments: TF becomes a two-button True/False question; FIB/OneWord with choices become choose-the-word questions; FIB/OneWord without choices are left out (the teacher is told). The student quiz hides empty option buttons.
- Paper by Blueprint: 1-mark cells may use MCQ, FIB, TF or OneWord.


## V63 — Danger zone moved to the home page
- The "End Session / New Session" Danger zone no longer floats in the corner of every page.
- It now appears only on the teacher home pages (School Teacher Dashboard and JNVST Teacher Dashboard), as a separate red group on the right of the Teacher Tools section. On phones it drops below Teacher Tools.
- Files changed: end-session.js (v=2), teacher-dashboard.html, teacher-app.js (v=86), main.html.

## V65 - Discussion PDF: all question types
- The "Question type" list now also offers Fill in the Blanks, True / False and One Word (Computer Science).
- Fill in the Blanks and One Word questions show their A-D choices; their answer page shows the correct choice (or the typed answer).
- True / False questions get an answer page showing True or False plus the explanation.
- The optional answer-key page lists answers for all of these types, not only MCQ.

## V66 - Discussion PDF watermark
- The writing area of every Discussion PDF question page now carries a light watermark: "Swarup Sir's Knowledge Hub - Ph 9864390279".

## V67 - Discussion PDF branding
- Question and answer pages: brand name in the header band with a gold line, a light watermark ("Swarup Sir's Knowledge Hub" / "Learn Smart. Aim High.") in the writing area, and a footer advertisement strip (coaching details on line 1, "Call: <phone>" on line 2).
- New "Phone number(s) for footer" box on the Discussion PDF form; blank = 98643-90279.

## V68 - Discussion PDF footer layout
- Footer line 1: "We provide coaching for:" (left) and "Call: <phone>" (right); line 2: the list of courses, left aligned.

## V69 - Online assignments: question types, typed answers, True/False
- FIRST run `V69_TYPED_ANSWERS.sql` once in Supabase > SQL Editor, then upload the files.
- Assignment builder (School Course) has a "Question type" box: Auto-graded (MCQ, FIB, OneWord, True/False - default), MCQ only, or All types.
- "FIB / OneWord answered by": Typing (default) or Choosing A-D. Typed answers ignore capital/small letters, extra spaces and end punctuation; every correct option of the question bank (and any `a|b` typed answer) is accepted.
- True/False appears as A. True / B. False (as before).
- Student screen shows a text box for typed questions; review pages (student and teacher) show the typed answer and the accepted answers.
- Files changed: main.html, teacher-app.js (v=88), V69_TYPED_ANSWERS.sql.

## V69c - School Course "Manage Assignments": schedule / Publish Results bar
- Each School Course assignment card now shows the V30 bar (Set schedule, Publish Results, Discussion PDF, Re-generate results). Needs V30_ASSIGNMENT_SCHEDULE.sql.
- Files: main.html (script versions), teacher-app.js (v=89), assignment-schedule.js (v=4).

## V69d - Review pages: empty options hidden (True/False shows only A and B)

## V69e - Teacher results: typed answers show accepted answers (results query now loads question_type, accepted_answers)

## V69f - Chapters & Subchapters screen loads only chapters (not the whole question bank); shows an error with Try again if loading fails.

## V70 - Assignment builder (School Course): loads the WHOLE question bank and all chapters (was cut at 1000 rows), chapter list shows every chapter/subchapter with question counts, selecting a chapter ticks its subchapters, options/blocks fetched in chunks.

## V71 - Assignment builder (School Course): by question type, by chapter, by source
- New 'Question source' (All / PYQ only / Similar PYQ only / PYQ + Similar PYQ), same rule as Generate Paper: PYQ = has PYQ year; Similar PYQ = no PYQ year and Textbook Reference starts with 'Similar PYQ'.
- New box '1b. How many questions of each type': MCQ, True/False, One word, Fill in the blanks, with available counts; modes: spread evenly, random, numbers per chapter (advanced).
- teacher-dashboard.html is based on the uploaded teacher-dashboard (8) (Question Source in Generate Paper) plus the V69f chapters fix.
- Files: teacher-app.js (v=93), main.html, teacher-dashboard.html.

## V72 - Student exam screen: sections by question type, timer in the top bar
- Run V72_QUESTION_KIND.sql once (adds questions.q_kind). Without it, assignments still save (the kind is skipped) and the screen detects the type itself.
- Top bar: back arrow, 'Q n / N' (opens the question list on phones), timer pill (blue / amber under 5 min / red under 1 min). Replaces the floating bottom timer and the separate mock timer bar. No timer: shows answered count.
- Sections: A MCQ, B True/False, C One word, D Fill in the blanks, with a banner and a type chip on every question; the question list is grouped the same way. Older assignments are sorted by type when they open.
- Files: main.html, teacher-app.js (v=94), V72_QUESTION_KIND.sql.

## V73 - Textbook Solutions (School Course)
- FIRST run `sql/V73_TEXTBOOK_SOLUTIONS.sql` once in Supabase > SQL Editor, then upload the files.
- Teachers write solutions in Word. The first line of each file is `<book>-<section>-<question>-<EN or AS>  AID: <author> | <dd/mm/yyyy>` (e.g. `5131-1.9-108SS-EN  AID: 1269 | 12/7/2012` for the English solution and `5131-1.9-108SS-AS  AID: 1301 | 15/8/2013` for the Assamese one), then the rule line, **Strategy**, **Why**, a rule line, and the worked solution.
- On your computer (needs Python 3, LibreOffice, `pip install beautifulsoup4 pillow`): `python3 tools/solution_importer.py *.doc --bundle solutions.json`. It reads the ID line, splits Strategy / Why / Solution, turns the MathType equations into small pictures and lists warnings.
- Teacher Dashboard > **Textbook Solutions**: Add Book, **Import Solutions** (choose solutions.json), Browse / Search (by section, question or author), Authors (add names for author codes), **Student Access** (give a book to ticked students, with an optional end date).
- Student School Dashboard > **Textbook Solutions**: books in the student's subscription -> choose a section or search a question -> Strategy is shown first, **Show Why**, then **Show solution**.
- **Question text:** each solution shows its question first, in English and Assamese. The question comes from the School Question Bank: give the question the **Textbook Reference** `5131-1.9-108SS` (same as the solution ID; the Bulk Upload Excel already has the Textbook / Textbook Reference columns). Students see the question in their own medium (sub-division AS = Assamese) with an English / অসমীয়া button, remembered per student, same as the assignments. Pictures and A-D choices of the bank question are shown too; the answer key never is. Teacher > Textbook Solutions > Browse shows which solutions still have no question (`missing`). Strategy, Why and Solution stay in English.
- **English and Assamese solutions:** a question can have one solution in each language. The language is the `-EN` / `-AS` at the end of the ID line. Without it the importer detects the language from the text (Assamese script = Assamese; or force it with `--lang EN` / `--lang AS`), and it warns when the ID and the text disagree. The solution ID itself stays `5131-1.9-108SS`, which is also what goes in the Question Bank's Textbook Reference. The Import screen shows the language of every file. Each language keeps its own author and date. In the Assamese file the Strategy and Why blocks work the same way: the first block after the rule is Strategy, the second is Why; their label words can be in Assamese. Students get the solution in their medium (same button and remembered choice as the question); if only one language exists they see that one, marked with its language. The Assamese headings কৌশল / কিয় / সমাধান / প্ৰশ্ন are in `LBL` at the top of the card code in `textbook-solutions.js`.
- The author code and written date are never sent to students: students have no direct table access and read only through the functions `textbook_student_books / _index / _solution`, which check the student's access (and end date) on the server.
- Files: `textbook-solutions.js` (new), `teacher-dashboard.html`, `school-dashboard.html`, `sql/V73_TEXTBOOK_SOLUTIONS.sql` (new), `tools/solution_importer.py` (new).
- Equations are pictures (the MathType objects in old .doc files cannot be read as text), so equation text is not searchable. Strategy/Why/solution text is stored as text.


## V74 - Previous-knowledge Test, version 3
- FIRST run `sql/Previous_Knowledge_Test_upgrade_v3.sql` once in Supabase > SQL Editor, then upload the program files. It only adds columns; old papers and results are kept.
- Question bank Excel has new optional columns: Question ID, Use In (Pre-test / Post-test / Practice), Level (Easy / Medium / Hard), Skill, Solution, and the likely mistake behind options A-D. A question with the same Question ID is updated, not added again. A column missing from the Excel keeps its saved value.
- Generate paper: choose the type of paper; levels are balanced 2 : 2 : 1 in each topic. For a post-test, "Use matching questions" takes one question on the same skill for every pre-test question and links the two papers. Any saved paper can also be linked by hand under "Saved papers".
- Report cards show the result before and now for each topic, and up to five likely mistakes. "Weak" is now "Needs more practice".
- Practice sheets: for one student, for all students, or for one topic (Class analysis), with an answer key for the teacher.
- The bank loads one class at a time, without pictures; a picture is loaded when it is needed.
- Files: school-previous-knowledge.js (v=10), dashboard-speed.js (v=4), teacher-dashboard.html (version number only), sql/Previous_Knowledge_Test_upgrade_v3.sql (new).

## V75 - Previous-knowledge Test, version 4 (Student analysis and remedial tests)
- FIRST run `sql/Previous_Knowledge_Test_upgrade_v4.sql` once in Supabase > SQL Editor, then upload the program files. It includes version 3, only adds columns and the table `pk_remedial`, and is safe to run again.
- New tab "6. Student analysis": every skill of the test for one student (test result, likely mistake, each remedial round, status), and "Remedial groups by skill" for forming classes.
- "Make remedial tests": a personal paper for each student from the skill groups (same class + topic + skill) in which he or she made a mistake. Default 2 questions for each skill, up to 10 skills. A question that is in a saved paper of the class, or was in an earlier remedial test of the student, is never used. Post-test questions are never used.
- Question bank: new value "Remedial" for Use In. Remedial questions are not used in ordinary papers or practice sheets.
- Remedial OMR results are matched by Roll No and marked with the student's own key. Answers can also be typed.
- Files: school-previous-knowledge.js (v=11), dashboard-speed.js (v=5), teacher-dashboard.html (version number only), sql/Previous_Knowledge_Test_upgrade_v4.sql (new; replaces v3).

## V76 - Calculation Skills Test (timed), kept separate
- FIRST run `sql/Previous_Knowledge_Test_upgrade_v5.sql` once in Supabase > SQL Editor, then upload the program files. It includes versions 3 and 4 and is safe to run again.
- The Previous-knowledge Test screen has two buttons at the top: "Previous knowledge" and "Calculation skills (timed)". Each has its own question bank, papers, OMR upload, report cards, class analysis and student analysis.
- Question bank Excel has a new optional column "Test Type" (Previous knowledge / Calculation skills). Empty means Previous knowledge. Old papers stay under Previous knowledge.
- Calculation skills: report cards and analysis also show Attempted and Accuracy; the remedial test prints a time at the same speed as the first test.
- Files: school-previous-knowledge.js (v=12), dashboard-speed.js (v=6), teacher-dashboard.html (version number only), sql/Previous_Knowledge_Test_upgrade_v5.sql (new; replaces v4).

## V77 - Previous-knowledge Test: download, edit and upload the question bank
- No new SQL. `sql/Previous_Knowledge_Test_upgrade_v5.sql` must have been run once.
- 1. Question bank > "Download ... questions with pictures (.zip)" or "Excel only". The Excel is in the upload format, with "Topics" and "How to edit" sheets. The Class, Use and test type chosen on the screen are downloaded.
- The last column "Bank ID" finds the saved question, so any text (also the Question ID) can be changed. A row without a Bank ID is a new question, unless its Question ID or text is already saved.
- Pictures already saved need not be uploaded again; the picture name in the Excel is enough. The downloaded .zip can also be chosen in the Excel box.
- Before saving, the screen shows how many questions are new, changed and unchanged. Only new and changed questions are saved. A row deleted in the Excel is not deleted from the bank.
- "Skip questions used in earlier papers" now also recognises an edited question by its Question ID.
- Files: school-previous-knowledge.js (v=13), dashboard-speed.js (v=7), teacher-dashboard.html (version number only).

## V78 - Previous-knowledge Test: checking copy (PDF)
- No new SQL.
- 1. Question bank > "Checking copy (PDF)": every question with options, correct answer, topic, skill, use, level, solution, likely mistakes and a line for notes; English and Assamese side by side. Choose the Class and Use on the screen, and a topic in the window.
- The list of saved questions is now in the order of topic and Question ID, with a search box.
- Files: school-previous-knowledge.js (v=14), dashboard-speed.js (v=8), teacher-dashboard.html (version number only).

## V79 - Previous-knowledge Test: correction copy in MS Word
- No new SQL.
- 1. Question bank > "Correction copy (Word)": the questions in a .docx file with a yellow box for corrections, a list for a new correct answer, and a list to remove a question. Choose the Class, Use, topic and language.
- "Corrected Word file": upload the same file after typing the corrections. The program compares it with the bank and shows every change (before and after) with a tick. Nothing is saved until "Save the ticked corrections" is pressed. Direct changes in the text, lines such as "Option B: 28 cm2", a new answer, a pasted picture and a removal are read. Other notes are shown beside an edit form.
- If a question was changed in the bank after the Word file was made, its tick is off and a warning is shown.
- Every question in the list now has an edit button.
- Files: school-previous-knowledge.js (v=15), dashboard-speed.js (v=9), teacher-dashboard.html (version number only).

## V80 - School Course assignments: time limit and publishing are the teacher's choice
- No new SQL (V30_ASSIGNMENT_SCHEDULE.sql must have been run once, as before). JNVST assignments are not changed.
- When a School Course assignment is created there are two ticks, both off at first: "Time bound" and "Show answers only after I publish the results".
- Both off: as before the schedule was added. The student sees the answers after submitting, and below 80% the assignment opens again after 3 hours.
- "Time & results" on the assignment card changes the two choices later.
- "Publish only" (no time limit) is stored as end_at = 2099-12-31, which the pages show as "no end time".
- Files: main.html, assignment-schedule.js (v=5).

## V81 - School Course: Planned Assignment
- No SQL. New file `assignment-plan.js` (loaded by main.html after assignment-schedule.js).
- New Assignment > Assignment Personalization > "Planned Assignment". Step 1: write the number of questions for each chapter (rows) and cognitive level, difficulty, question type or marks (columns). Step 2: check the selected questions; change, choose, add, remove, keep or move them. "Save & Assign" saves exactly that list.
- Uses the same School Question Bank rules as the old builder: medium, question source, OLD questions left out, only one question from a variation group, and only questions that can be marked online.
- "Avoid questions already given to these students" uses given questions only when nothing else is left, and marks them "Given before".
- Saved plans are kept in the teacher's browser only.
- Files: assignment-plan.js (v=1, new), main.html.
- V81.1: corrected "column assignment_students.id does not exist" when selecting questions. assignment-plan.js is now v=2 in main.html.

## V82 - Edit Assignment Questions: English and Assamese
- `teacher-app.js` v100: Edit Questions shows and saves both languages (question, options, picture). An empty Assamese box means "same as English". Needs `TWO_LANGUAGE_ASSIGNMENTS.sql` (already run if two-language assignments work).
- "Bring Assamese" fills empty Assamese boxes from the School Question Bank; nothing is saved until Save is pressed.
- Warning if numbers are changed in English only.
- Saving sends only the changed fields. True / False, typed-answer and text-with-picture questions are no longer damaged by "Save All Changes".
- View Assignment shows both languages.

## V83 - Model Sets
- A question belongs to a model set when its Textbook_Reference starts with `Model MCQ Set 3 - Q17` (any subject, any number of sets). No SQL needed.
- Generate Question Paper has a third tab, **Model Sets**: one click makes the paper of a set in its fixed question order and saves it to Previous Papers (`paper_config.modelSet`). "Make all" makes every paper that is not made yet.
- Questions with the same passage (case study) are printed under it; the passage and its picture are printed once. Sets B-D shuffle the other questions and keep the case study together at the end.
- New Assignment -> Planned Assignment -> **Model Set** gives a complete set online. Every question shows its own passage there, because students see one question at a time.
- Model Set questions are left out of Generate Paper, Class Test, Paper by Blueprint, Error Bank replacements, normal / adaptive / custom adaptive assignments. In printed papers, "Model Set questions only" in Question Source shows them.
- Files: model-sets.js (v=1, new), teacher-dashboard.html, class-test.js v7, school-performance.js v7, school-blueprint.js v5, dashboard-speed.js v10, main.html, teacher-app.js v101, assignment-plan.js v3, custom-adaptive.js v10, _headers.

## V84 - All model sets with one button
- New Assignment -> Planned Assignment -> Model Set: **Build and assign all sets** makes one assignment per set for the selected students. Title = the Title box + set number; `#` in the description becomes the set number.
- Every set goes through the normal `saveAssignment()`, so Time and results, language and recipients work as for one assignment. All sets get the same start and end time.
- Students who already have an assignment with the same title are left out; after an error, pressing the button again makes only the ones that are left.
- Files: assignment-plan.js v4, main.html. No SQL.

## V85 - Open assignments one by one
- Run `sql/V85_OPEN_ONE_BY_ONE.sql` once in Supabase (new column `assignments.unlock_after`; `v30_assert_assignment_open` checks it when a student opens and submits).
- "Build and assign all sets" has a tick **Open one by one**: each student gets the next set after submitting the one before it, whatever the score. For sets that are already given, pressing the button again sets the order without making new assignments.
- Student list: locked sets are shown under "Next" and are not counted as new.
- Files: assignment-plan.js v5, main.html, sql/V85_OPEN_ONE_BY_ONE.sql (new).
