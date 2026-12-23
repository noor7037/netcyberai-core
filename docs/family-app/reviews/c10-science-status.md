# Class 10 Science — build status

Snapshot 2026-12-22. Thirteen chapters u.c10.science.jesc1.ch01-ch13.

## Clean on

- check.mjs gate: all 13 ok, no key term missing, no orphan texts key.
- Geometric fit, regular face (pill / canvas / neighbour / no-pill): 0 faults in all 13.
- Geometric fit, bold face, weight 600 and above: 1 of 5,004 bold label instances (ch12 t00 s11).
- pilfit v2026-12-22.4 horizontal overrun: worst in the book +1.9 units, nothing at or above 2
  (ch11-ch13 unmeasured: it refuses ch11's text element that has no x).
- altcheck2 count claims: 23 read, 0 findings, 0 ambiguous, 17 figures the tool cannot count.
- Duplicate scan with assertion-reason items included: 2 findings, listed below.

## CLOSED 2026-12-22 - assertion-reason items were guessable

Code 0 is "both A and R true, R explains A". At the start of this pass 69 per cent of the book's
163 AR items were code 0, so a pupil who marked every AR item code 0 scored 69 per cent without
reading one. All thirteen chapters have now been rekeyed. Final: 47/39/46/31, code 0 = 28.8 per
cent, and a pupil who answers code 0 throughout now scores 29 per cent, below the 25 per cent
chance line plus one item. ch13 still carries the heaviest code-3 load (6 of 21) because its
converted items came from true/false pairs that were already written that way.

Four items were corrected after a pupil read of the rewritten text, not by any instrument:
ch13 t01-q5 and t05-q6 had reasons that could be argued to explain the assertion (replaced with
unrelated true facts), ch13 t09-q7 kept a FALSE assertion under a code-1 key (now code 2 on a true
assertion), and ch03 t06-q5 had a molten-state reason under an assertion about solution in water.

| chapter | codes 0/1/2/3 | code 0 share |
| --- | --- | --- |
| ch01 | 4/3/3/3 | 31% |
| ch02 | 4/3/4/2 | 31% |
| ch03 | 4/3/3/2 | 33% |
| ch04 | 3/3/3/2 | 27% |
| ch05 | 3/3/3/2 | 27% |
| ch06 | 3/3/3/2 | 27% |
| ch07 | 4/2/4/2 | 33% |
| ch08 | 4/3/4/1 | 33% |
| ch09 | 4/2/4/2 | 33% |
| ch10 | 3/4/3/2 | 25% |
| ch11 | 3/3/3/3 | 25% |
| ch12 | 3/3/3/2 | 27% |
| ch13 | 5/4/6/6 | 24% |
| book | 47/39/46/31 | 28.8% |

All thirteen rows were rekeyed in this pass except ch11, which was written balanced from the start.
ch11 is the only balanced chapter and the only one whose AR items were written from scratch
rather than converted from an existing question. Converting produces code 0 because that is what
a well-formed explanation looks like; the conversion is the fault, not the labelling.

Fix method: change the REASON or the ASSERTION so the new code is true, never relabel. Then read
every distractor's why back as a pupil, because a rekey where a distractor's why argues the same
code as the key teaches the wrong thing.

Rekeyed so far, both languages, all four whys rewritten per item:
- ch01: t02-q7 and t06-q7 to code 1 (reason replaced with a true but unrelated fact), t03-q7 and
  t09-q7 to code 2 (reason made false), t04-q7 and t07-q6 to code 3 (assertion made false).
- ch02: t01-q6 and t04-q6 to code 1, t02-q4, t06-q5 and t09-q6 to code 2, t08-q6 to code 3.
- ch07: t01-q7 and t02-q7 to code 1, t03-q7, t05-q7 and t09-q7 to code 2, t07-q7 to code 3.
- ch08: t01-q6 and t05-q6 to code 1, t02-q6, t07-q6 and t09-q6 to code 2, t03-q6 to code 3.
- ch09: t01-q7 and t07-q7 to code 1, t02-q7, t05-q7 and t09-q7 to code 2, t03-q7 to code 3.
- ch04: t01-q6 and t05-q5 to code 1, t03-q5 and t07-q6 to code 2, t08-q6 to code 3; test-q1
  rewritten from a duplicate of t02-q4 into a diamond cutting-tools item at code 2.
- ch05: t01-c7 and t05-c7 to code 1, t02-c7 and t06-c7 to code 2, t03-c7 and t08-c7 to code 3.
- ch06: t01-q7 and t05-q7 to code 1, t02-q7 and t07-q7 to code 2, t03-q7 and t08-q7 to code 3.
- ch10: t01-q7 and t05-q7 to code 1, t03-q7 and t07-q7 to code 2, t06-q7 to code 3.
- ch12: t01-q7 and t04-q7 to code 1, t02-q7 and t06-q7 to code 2, t08-q7 to code 3.
- ch13: t01-q5, t03-q6, t05-q6 and t09-q7 to code 1, t02-q6 and t07-q6 to code 2, t05-q7 to
  code 2 after its assertion was made true and its reason made false.
- ch03: t03-q5 to code 1, t06-q5 to code 2, t08-q5 to code 3.
Done: all thirteen chapters. Book-wide code-0 share 77 of 163 (47 per cent) after six chapters,
47 of 163 (28.8 per cent) at the end.

## OPEN - two AR duplicates, topic check against test

- ch04 t02-q4 and test-q1: same assertion (graphite conducts, diamond does not), same reason one
  word apart, both code 0. One must be rewritten.
- ch04 t02-q4 and test-q1: RESOLVED - test-q1 rewritten as a diamond cutting-tools item.
- ch07 t08-q7 and test-q8: RESOLVED - test-q8 rewritten as a placenta item at code 2.
The scan now reports 0 AR near-duplicates over 163 items.

## OPEN - small, recorded, not fixed

- Three weak line breaks from wrapping: ch01 sub2 splits after "=", ch07 k5 and ch05 w1 leave a
  verb alone on the first line.
- ch11 t05 s09 k52 overlaps k6 by 159 units.
- Collision count 192 by my own rule, inflated by repeated captions across paired panels and by
  formula symbols drawn twice; 2 verified by reading, 1 fixed.
- Alt text: count claims checked; layout prose read in English on the 64 wrapped figures and clean.
  Hindi layout prose, and figures moved without wrapping, are unaudited.
