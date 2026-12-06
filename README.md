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
- `sql/` — database migrations, grouped by area (see below).

## Deploying
1. Upload the repository contents to GitHub (`main` branch). Cloudflare Pages deploys automatically; no build command.
2. Edge function: `supabase login`, `supabase link --project-ref jupefjdquakqsizapzbv`, `supabase functions deploy create-students`.
3. Hard-refresh after a deploy. If an old version still shows, clear the site's service-worker data.
4. Never put a Supabase service-role key in browser code or in GitHub. The page code uses only the publishable key.

## Database (`sql/`)
Run only the migrations your database is missing — do not blindly re-run everything. Files are safe to re-run unless noted.
- `sql/core/` — accounts, teachers, students, fees, base policies, `V22_SPEED_INDEXES.sql`.
- `sql/assignments-omr/` — assignments, scoring, OMR, mistakes, schedules.
- `sql/school/` — School course question bank, paper generator, subjects. After the question-bank tables exist, run `SCHOOL_QUESTION_BANK_SPEED_INDEXES.sql` once.
- `sql/jnvst-mock/` — JNVST and mock-test question banks and tests.

## Known gaps (not in this repository)
- Edge function `get-omr-result` is called by `main.html` but its source is not here. Add it to `supabase/functions/` if you maintain it.
- Scripts refer to migrations that are not in this repository: `V27_STUDENT_PROGRESS.sql` (progress.js), `V32_ANSWER_KEY_REMARK.sql` and `V34_REGENERATE_RESULTS.sql` (answer-key-remark.js), `V35_MOST_MISSED_QUESTIONS.sql` (most-missed.js). If those features are in use, the files exist elsewhere; add them to `sql/assignments-omr/`.

## Libraries
Pinned versions: supabase-js 2.117.2, MathJax 3.2.2, SheetJS 0.20.3, jsPDF 2.5.1, jsPDF-AutoTable 3.8.2, MathLive 0.110.0, mammoth 1.8.0. Excel, PDF, Word and the math keyboard load just after the first screen appears (`skhLib()` in the page head).

## Change log
- Chapters/Subchapters and Bulk Chapters moved from Question Bank to School Course -> Subjects (per-subject buttons + bulk upload).
- Question Bank shows nothing until a Subject is selected.

## V60 — Paper sets, OMR results, descriptive grades, Error Bank
- Run `sql/school/V60_PAPER_SETS_PERFORMANCE_ERROR_BANK.sql` once in Supabase.
- `school-performance.js` (teacher) and `student-performance.js` (student) are new optional modules.
- Generated papers have 4 sets (A–D): MCQ order differs, descriptive questions are identical. Option order is not shuffled.
- Dashboard → Performance & Error Bank, or Previous Papers → Results & Report.

### AI explanations (Discussion PDF)
`supabase functions deploy generate-explanations` and `supabase secrets set ANTHROPIC_API_KEY=...`. Without it the tick-box shows an error and everything else works.

## V61 — Design a paper by blueprint
Run `sql/school/V61_BLUEPRINTS.sql` once. School Course → Subjects → **📐 Blueprints** (or dashboard **📐 Paper by Blueprint**):
download the subject's template (rows = chapters), enter the number of questions per objective × marks (Knowledge, Understanding/Comprehension, Application/Expression, Skill = HOTS), upload, check the totals preview, save.
Generate: picks questions per cell (chapter incl. sub-chapters, marks, cognitive level), avoids near-duplicates, follows the easy/average/hard split, prints internal **OR** options (2–5 marks), reports shortages, then continues into Review & Edit, 4 sets, OMR and reports. 1-mark = MCQ (tick VSA to also allow short 1-mark).
