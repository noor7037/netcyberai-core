# Class 11 Business Studies (branch claude/c11-business-studies)

Chapters done: kebs1 ch01 (9 topics, 20-item test, 10 labs: 9 on the new template, 1 kept sort lab "industry").

New template: `decision` (labs/templates/decision.js) - the child picks choices and world events, and stated formulas work out the result (money, percent, ratios).

Gaps against CBSE 2026-27 (in_review rows):
- u1.ch01.t01 lists "Rise of Intermediaries, Transport, Trading Communities: Merchant Corporations". The current kebs101 text has no section on intermediaries or merchant corporations, so nothing was written on them.
- u1.ch01.t07 wholesale/retail and internal/external: defined using the wording of kebs110/111.
- book.json: NCERT ch7 (formation of a company) has no CBSE chapter of its own (CBSE puts it in u1.ch02, already used by NCERT ch2), so ch7 has no catalog key. check_books refuses a key named twice. Lead to decide.

Doubts:
- All numbers in the labs are made-up practice numbers, labelled so in the rules panel.
- labs/scripts/play.mjs skips unknown templates; a copy in content-inbox/c11-business_studies/play.mjs plays `decision`. Its first run on a busy machine stuck at step 1 on every lab; the later runs in en and hi finished all 9.
- reader check prints 1 printed-term advisory (not a problem).
