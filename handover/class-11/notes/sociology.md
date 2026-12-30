# Class 11 Sociology (branch claude/c11-sociology)
Commit: ce14d82e. Done: kesy1 ch01 (9 topics, 9 labs, 20-item test). Not started: the other 9 chapters.

## New templates
- open-doors: switch conditions on/off; a door opens only when all it needs is on; missions judged by the same rule.
- evidence-board: judge each piece of evidence for one of 2-3 explanations, or "cannot decide".
Reuse note: author.mjs does not turn 'en || hi' strings inside lab config into {en,hi}; convert before calling chapter() (see content-inbox/c11-sociology/ch01.mjs, function two).
sort template: a do step must be card:x -> correct:x (tapped:card:x never fires, though the template lists it).

## Against CBSE XI 2026-27 (code 039)
- In the syllabus: kesy1 ch01-ch04; kesy2 ch02, ch04, ch05. Build these first.
- Not in the syllabus: kesy1 ch05 (research methods), kesy2 ch01 and ch03.
- Catalog has no sociology rows. Keys needed, e.g. cbse.c11.sociology.u1.ch01-ch04 (Introducing Sociology) and u2.ch01-ch03 (Understanding Society). book.json has an empty chapter map until they exist.

## Doubts / not done
- kesy1 ch01 topic 9 is numbered 1.9 and covers NCERT section 1.10 (topic 8 covers 1.8 and 1.9).
- No images made. Old image rows remapped to topics 1.5, 1.7, 1.9.
- Most diagrams are boxes and arrows; only topic 3 has a Venn.

## Update: ch02 and ch03 done (24 Dec)
- Commits: 6dad8c55 (ch01 redrawn diagrams), 3555bbdb (ch02 + labs/templates/scene-rules.js), and the ch03 commit after it.
- scene-rules: a drawn scene that changes with switches; template name added to _templates.txt.
- Checked: reader + labs checkers, diagrams en/hi viewed, labs played en/hi, reader browser smoke for ch2 and ch3, questions re-solved against key.
- Not checked: Hindi by a person; ci_local / verify (brief says not to); no images made.
- Still to do: kesy1 ch04, then kesy2; out-of-syllabus kesy1 ch05, kesy2 ch01 and ch03 last.
