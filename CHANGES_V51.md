# V51: pictures on the generated question paper
Changed file: teacher-dashboard.html (replace the old one). No SQL needed.
- Both-language paper: only the English picture is printed (if a question has no English picture: the common picture, else the Assamese one). No more duplicates.
- English or Assamese paper: only that language's picture (if missing: the common picture, else the other language's).
- Picture is small (4.2 cm wide, max 5.2 cm high), right-aligned, text and options wrap around it (square wrap). Several pictures of one question are stacked on the right. A question with its picture is never split across pages.
- The Model Answer Key has no pictures (unchanged).
Not tested in the real app / real printing: please generate one paper in both languages and one in a single language.
