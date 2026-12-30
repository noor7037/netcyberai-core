> The split-book numbering problem below is fixed on this branch (book.json "sections").

# Class 11 Hindi builder notes (branch claude/c11-hindi)

## Done
- Aroh ch1 नमक का दारोगा: u.c11.hindi.khar1.ch01.s1 (8 topics, 8 labs, 20-item test).

## New templates
- textproof: claim scale; facts for/against a claim, verdict worked out by a stated rule (renamed from claimtest, Economics has one).

## Blocked on a lead-owned file (same as English)
- reader/scripts/books-lib.mjs matches only .chNN.json, so .s1/.s2 keys give 0 chapters in the index and check_books reports
  "not a chapter". The lead must decide the numbering of khar1 ch01.s1 (prose) and ch01.s2 (poetry) and across the four books
  (book.json: id ncert.khar1, parts khvt1, khat1, khan1; catalog maps only chapter 1 so far).

## Not in our list
- CBSE core unit 3, book अभिव्यक्ति और माध्यम (no keys made): ch01 जनसंचार माध्यम, ch02 पत्रकारिता के विविध आयाम, ch03 डायरी लिखने की कला,
  ch04 कथा-पटकथा, ch05 कार्यालयी लेखन और प्रक्रिया, ch06 स्ववृत्त लेखन और रोज़गार संबंधी आवेदन पत्र, ch07 कोश: एक परिचय.
  Text: https://ncert.nic.in/textbook/pdf/kham1ps.pdf
  Curriculum: https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Hindi_Core_SecP2_2026-27.pdf
- CBSE rows are in_review; the curriculum document was not opened by me.

## Doubts / left open
- Premchand's life facts come from the book's writer page; not checked elsewhere.
- Images: rows only, none made.
