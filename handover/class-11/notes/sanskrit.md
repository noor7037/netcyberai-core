# Class 11 Sanskrit (branch claude/c11-sanskrit)

Done: khsk1 ch01 (कुशलप्रशासनम्). Remaining: khsk1 other chapters, all of khsk2. Sources in content-inbox/c11-sanskrit/ of worktree agent-a828284d7b1e45700 (h.mjs helpers, ch01*.mjs, play.mjs player).

Book text: labs/.work/txt files use a legacy font and are unreadable. Read official NCERT khsk101.pdf as page images. Nothing blocked in ch01.

New templates (use in later chapters):
- sandhisutra: rule bench, config { items:[{a,b}] }; computes the join from the two sounds.
- rupayantra: form workbench, modes krt / tin / sup / samasa; word lists live in the template, add rows per chapter.

Existing template bug (not edited): labs/templates/sandhi.js yan sandhi prints a full vowel (इति+अपि gives इत्यअपि).

Gaps vs CBSE: no CBSE 2026-27 Class 11 Sanskrit rows in data/catalog, so no syllabus comparison and no catalog keys in book.json.

Doubts:
- Book's Hindi intro says Bharata questions Rama; the verses show Rama asking Bharata (lesson follows verses).
- Book derives परिष्वज्य from ष्वस्ज्; correct root is स्वञ्ज् (not printed in lesson).
- विजयमूलम्: book parses विजयः मूले यस्य; lesson teaches विजयस्य मूलम् and mentions the book's parse.
- जघन्य: book gloss "निंदनीय"; verse 11 means lowest grade.
- Existing image rows: farmers image does not match the verses; no image files in labs/assets/c11/sanskrit.
- Dropped the three old labs in the ch01 defs file (claims contradicting verse 7, words not in the extract).

ch02 done. New template shlokadrishya (drawn verse scenes: vaas, bandhu, sangati, tyaga, dosha). ch02 sources: t21-t26.mjs, scenes2.mjs, ch02.mjs. Books are in scratchpad ncert-c11/ (read-only, supplied by lead). Next: ch03.
ch02 doubts: book derives व्यवसायिन् with णिनि; verse 8 reaches six only by counting the wife as dear and as kind-speaking separately.
