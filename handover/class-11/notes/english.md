> The split-book numbering problem below is fixed on this branch (book.json "sections").

# Class 11 English builder notes (branch claude/c11-english)

## Done
- Hornbill ch1 The Portrait of a Lady: u.c11.english.kehb1.ch01.s1 (8 topics, 8 labs, 20-item test).

## New templates
- wordworks: language bench (compose a paragraph, shared bonds, pin evidence, figures of speech, walking verbs, past perfect time line).

## BLOCKED on a lead-owned file
- reader/scripts/books-lib.mjs `pick()` matches only .chNN.json / .xNN.json. The syllabus keys English reading chapters as chNN.s1 and writing chapters as chNN.s2, so the book index lists 0 of them and check_books.mjs reports the s1 file as "not a chapter". index.json/search.json not committed.

## Gaps against CBSE rows
- The Ailing Planet (kehb1) has no CBSE row. Writing-skill chapters (chNN.s2) have no unit rows.
- book.json catalog map holds only chapter 1 until the numbering of .s1/.s2 keys is decided.
- CBSE rows are in_review; official document not opened by me.

## Commit
cd36237f (not pushed).

## Not checked
Images (none made); CBSE official document; /verify and ci_local (brief forbids); reader smoke ran with a temporary index, then removed.
