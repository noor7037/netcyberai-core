# Class 11 Geography (branch claude/c11-geography)

## Done
- kegy2 ch01 Geography as a Discipline: 7 topics, 7 labs (1 sorting), 20 test items.

## New templates
- crossread: switch rows and columns of a fact table; a stated rule names the approach (systematic/regional) or counts differences.
- whatif: change one setting, a stated rule works out the result (reach by length; time = amount / rate; stock with renewal).

## Gaps vs CBSE 2026-27
- "Minerals and Rocks" (catalog u1.ch15) is not a numbered book chapter. CBSE says it is included, assessed only formatively
  (major rock types and characteristics). Not built; no key invented.
- CBSE: kegy2 ch11 and ch14, kegy1 ch06 are internal assessment only; map work must use the official Government of India map.

## For the lead
- reader/content/c11/geography/book.json: id ncert.kegy2, parts kegy1, kegy3 (chapters 1-14, 15-20, 21-26).
- author.mjs does not turn 'en || hi' strings inside a lab `config` into {en,hi}; the chapter source converts them itself.
- labs def u.c11.geography.kegy2.ch01: the old starter labs were replaced; image rows kept, topics remapped.

## Doubts
- Not from the chapter text: shape of the earth (exercise 2(ii)); the facts in the compare and crossread labs (West Rajasthan,
  Kerala, Ladakh, Bengal delta); the hand-pump depths; the travel speeds; the forest model numbers (marked as a model).
- Figure 1.1 could not be read from the text, so branch and partner-science pairs come from the chapter text and exercise.

## kegy2 ch02 (committed 00ed8565) and ch03
- ch01 diagram fixes and phone-layout line: ba75278c.
- New template `geoscene` (drawn scenes: expand, light, collapse, sink, history, probe; drift, india, fit, crack, slope are built for ch04/ch05 and not yet used by any lab).
- ch03: 4 topics, labs probe (new) + starter earthquake, layers, volcano (earth template, kept; not replayed by my script). Starter sorting labs dropped.
- Not checked: ch02 labs not played in English; ch03 lab only played in Hindi; diagrams viewed in Hindi only.
