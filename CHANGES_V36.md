# V36: Pictures / diagrams with the School Question Bank Excel upload — separate English and Assamese pictures

## What you see
*Question Bank → Bulk Question Update / Upload → Method 1 (Excel)* has a **🖼 Pictures / diagrams** box:
**📁 Picture folder** (select the whole folder, sub-folders included) — or **many pictures / one .zip**.
Select the Excel, select the folder, press **Import Questions**.

## Folder
```
Ch4_images/
   English/    45.png   46_a.png   46_b.png   ch4_ranikhet_journey_en.png
   Assamese/   45.png   46_a.png   46_b.png   ch4_ranikhet_journey_as.png
   common.png              <- outside both folders = used for both mediums
```
`Ch4_images_folder_template.zip` is this empty folder with a README.

## Template columns (new, after *Image Description*)
| Column | Meaning |
|---|---|
| Image Required | YES if the question needs a diagram |
| Image Description | **where** the diagram goes and **what** it shows |
| **Image Position** | Above question / Below question (blank = below) |
| **Image File English** | picture for English medium (e.g. English labels) |
| **Image File Assamese** | picture for Assamese medium |
| **Image File** | one picture for both mediums |
Several pictures in a cell: `a.png;b.png`.

**No file-name column needed:** name the picture after the **Excel row number**: `English/45.png` + `Assamese/45.png` (row 45), `46_a.png`, `46_b.png` (two pictures, in order). `45_en.png` / `45_as.png` also work.

## Before you press Import you see
pictures loaded (English / Assamese / both), questions that will get a picture, names written in the Excel but missing in the folder,
questions that have a picture in **only one medium**, rows with *Image Required = YES* but no picture, pictures that matched no row.

## Medium-wise display (needs the SQL)
Pictures are stored with `image_lang` = ALL / EN / AS. The question paper, the preview and the "assignment from Question Bank" show only the picture of their own medium (a bilingual paper shows both). In **Edit Question** every picture has **Shown for: Both mediums / English only / Assamese only**.

## Download for editing now includes the pictures
**⬇ Download Questions (Excel + pictures)**: if any downloaded question has a picture, you get **one ZIP**:
```
School_Question_Bank_2026-12-02/
   School_Question_Bank_2026-12-02.xlsx   <- has Image Position / Image File / Image File English / Image File Assamese filled
   Pictures/English/   a1b2c3d4_1_en.png
   Pictures/Assamese/  a1b2c3d4_2_as.png
   Pictures/           e5f6a7b8_1.png     <- both mediums
   README.txt
```
(no pictures in the selection → the Excel alone, as before). A picture that cannot be downloaded is listed in `Pictures_NOT_downloaded.txt`.
**Edit and upload again:** unzip, edit the Excel, then select the Excel **and** the `Pictures` folder in Bulk Upload. Questions whose pictures you did not touch keep them (nothing is duplicated). If you **replaced a picture file** (same name or a new name in the Excel), tick **Replace the pictures of existing questions** — the old picture of that medium is removed and the new one is saved.

## Adding pictures later
Select the **same Excel** and the folder again. Nothing is duplicated; the pictures are added to the existing questions. A medium that already has a picture is left unchanged.

## Also fixed
The duplicate check now also compares *Variation Group, Image Required, Image Description* (rows having them could be imported twice before).

## Install
| File | What to do |
|---|---|
| `V36_IMAGE_LANGUAGE.sql` | **Run once** in Supabase → SQL Editor (safe to run again). Do this **before** using the new files. |
| `bulk-images.js` (new) | Upload next to `teacher-dashboard.html`. |
| `teacher-dashboard.html`, `teacher-app.js` | Upload (replace). `teacher-dashboard.html` is built on your latest copy **with PYQ Year + Download/Edit/Re-upload** (SCHOOL_PYQ); `teacher-app.js` is V35 + the picture-by-medium change only. Needs `SCHOOL_PYQ_YEAR.sql` already run. |
| `Question_Bank_Bulk_Excel_Template.xlsx` | Replace (new columns, comments on the headers, updated Instructions sheet). |

Then Ctrl+Shift+R. Reading a ZIP loads the JSZip library from the internet (jsdelivr); if blocked, select the folder instead. Folder selection works in Chrome/Edge/Safari on a computer, not on most phones.

## Tested
`bulk-images.js` was run in Node with a mock database and a mock folder: English/Assamese pictures by column and by row number (`45.png`, `46_a.png`, `47_en.png`), common picture, missing file, one-medium warning, unused picture, one upload shared by two rows, adding to an existing question (only the missing medium), replace mode, medium filter, and the **download ZIP** (JSZip + SheetJS in Node: pictures per medium, above/below position, a failed picture, no-picture question). The dashboard and `teacher-app.js` scripts were syntax-checked.
**Not tested:** the Download button and the re-upload in the real app; in the real app, real Supabase, a real folder / ZIP in the browser, the paper / assignment screens. Try 2–3 questions first.

## V36 fix (import error "null value in column image_lang")
When one insert mixed blocks with and without image_lang (a TEXT block plus an EN/AS picture), the blocks without it were sent as NULL. All three insert places (Excel import, picture attach, question editor) now fill image_lang = 'ALL' on the other blocks. Replace teacher-dashboard.html and bulk-images.js.
