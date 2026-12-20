# Class 5 EVS ch08-10: build notes (second builder, 17 Dec 2026)

This builder owns chapters 8, 9 and 10 only. The ch01-07 files, engine.js, styles.css, labs/scripts/index.mjs,
labs/catalogue.json, labs/index.json and BUILD_NOTES_CLASS5_EVS.md belong to other builders and are never touched here.

## Method (taken from ch05, the accepted model)
- One chapter-exclusive template per lab, six labs per chapter, no shared template anywhere in a chapter.
- Every new template file carries its chapter in the file name (`ch08loom.js`), so two builders cannot collide.
- Template ids equal file names (`ch08loom`), because labs/scripts/check.mjs requires the registered id to match the file.
- Every template registers a `meta` block (colour, tier, name, about, subjects, config shape, targets, events, notes).
- Domain truth lives in `validate()` and in the template's own tables, so a config can never show a wrong result.
- Tap controls commit state first and draw second; nothing waits on a tween.
- No row, stack or grid of identical cards as an answer choice: the choices are objects of different shapes
  (four different name plates, two different vessels, a watch / sundial / calendar page / milestone).
- A CSS animation never sits on an element that also carries a positioning `transform` attribute: the animated group is
  an inner group with no transform of its own (this broke the ch08stitch needle until it was wrapped).

## Drawing checks used on every sheet
- Each chapter's diagrams are rendered twice from one page: labelled, and with all text and leader lines removed, both
  with every animation paused at the same phase (`animation-delay:-1.4s`, `animation-play-state:paused`), so the two
  frames are the same frame. Tools: build/sheet.py.
- The label-free frame is read on its own: does each drawing read as the thing its label names? Then the labelled frame
  is read for leader placement: does each label name exactly what its leader's dot touches?
- The sheet is shot at 360 px width (the reader's phone width), not at desktop size.

## ch08 Clothes - How Things are Made (complete)
| topic | lab | template | motion it earns |
| --- | --- | --- | --- |
| 8.1 Patterns with threads | The handloom | `ch08loom` | a weft row is beaten in at each pass; four passes make a check |
| 8.2 Traditions of weaving in India | Four looms of India | `ch08handloom` | a cloth lifts off the table and hangs under its place |
| 8.3 Thread and spinning | From cotton to cloth | `ch08cotton` | the ginning box drops seeds, the charkha wheel turns |
| 8.4 Natural and synthetic fibres | Plant, animal or factory | `ch08fibres` | a fibre lifts and settles into the basket or the drum |
| 8.5 Silk and the silkworm | The silkworm cycle | `ch08silk` | the larva crawls, the moth's wings open |
| 8.6 Needle, thread and a leaf | Needle and leaf | `ch08stitch` | the needle sways at the last sewn point; the leaf prints |

- Reader: 6 topics, 48 formative items, 10 chapter check items, 6 animated diagrams, retrieve from t02, a misconception
  in every topic, every key term inside its diagram, answers spread 23/23/23 across the three option positions.
- Both checkers clean on the chapter. Whole-tree counts are in the delivery message.
- Drawing faults found on the first sheets and fixed: the peacock read as a spider (now a fanned tail with a body in
  front), the paisley read as a squiggle (now a teardrop with a bent tip), the four cloths were four identical
  rectangles (now different widths and angles), the wool read as a snail (now a skein), the silk moth read as a blob
  (now two wings, a furry body and antennae), the four place plates were four identical brass bars (now a brass plate,
  a carved wooden sign, a painted tile and a slate, each carrying its cloth's motif).

## ch09 Rhythms of Nature and ch10 Earth - not built yet
Topic splits from docs/family-app/handover/c4-6/CLASS_5.md section 6 (EVS): ch09 9.1 changes in minutes/day/year/years,
9.2 day and night, 9.3 torch and globe, 9.4 six seasons, 9.5 crops and festivals, 9.6 seasons journal; ch10 10.1 the blue
planet, 10.2 our address, 10.3 travelling birds, 10.4 foods that travelled, 10.5 yoga and India's gifts, 10.6 astronauts.

## ch08 r2 (after the parent's review of the first cut)
- t06: the needle was displaced by a CSS animation sitting on a group that also carried a positioning transform. The
  reader diagram now wraps it: outer group for the position, inner group for the animation. Needle, eye and thread sit
  in the hoop, and the label-free frame shows them.
- t03 caption shortened to "Seeds out, then spinning, then weaving." so it wraps inside 360 px.
- ch08handloom: the four name plates are no longer in the same left-to-right order as the cloths, and a cloth carries no
  caption until it has been matched (its border is the only clue).
- Known shared-layer fault, not in my files: the lab header prints "[object Object] · [object Object]" because
  engine.js line 170 does esc(chapter.title) and esc(topic.title) on objects; the ch01 engine fix esc(t(topic.title))
  is the repair, and BUILD_NOTES_CLASS5_EVS.md records it as applied in the shared layer. Every EVS lab on a tree
  without that fix shows the same string, ch01-05 included.

## Title fields: plain strings go back to {en, hi} (17 Dec 2026, parent's correction)
- The EVS reader is bilingual, so chapter.title and every topic.title in a def must be {en, hi} with a real Hindi
  translation, the shape the maths chapters use. ch08's def carried plain strings for one cut after a wrong
  instruction; r6 restores the object shape, and ch09 is built with objects from the start.
- The "[object Object] · [object Object]" header is a shared-layer fault (engine.js printing a title without t()),
  not a shape problem: a merged tree with the maths patch23 chain renders both shapes and prints no [object Object].
  My files never carried an engine fix.

## ch09: Rhythms of Nature
- Six topics, each with its own chapter-named template and one lab:
  9.1 ch09clocks (how long a change takes), 9.2 ch09daynight (one window, one day), 9.3 ch09torchglobe,
  9.4 ch09seasons (six seasons round one tree), 9.5 ch09harvest (two fields, six crops), 9.6 ch09journal.
- Reader: 6 topics, 48 formative items (8 a topic, draw 5, pass 3), 10 chapter-check items (pass 0.6), answers spread
  20/24/20/5 over four options, retrieval on every topic after the first, a misconception and 2-3 key points a topic.
- Diagrams are drawn twice (labelled and label-free) at 360 px and checked at that size. Three faults were found and
  fixed this way: two CSS animations sat on the groups that also carried a positioning transform (the shadow stick and
  the sun jumped to the origin), the season signs overlapped each other and the tree, and the harvest field labels were
  set in a pale tint on the page background where they could not be read.
- Lab stages were shot in Explore mode at 420 px. Three faults were found and fixed: ch09clocks drew its four time
  tellers off-canvas (TELL[id] used where TELL[id].at was meant, so the shelf was empty), the fourth teller fell outside
  its shelf, and ch09seasons' bottom row of signs sat behind the status strip.
- No animation sits on an element that also carries a transform attribute: the position lives on an outer group and the
  animation on an inner one, in both diagrams and labs.

## ch09 after the parent's review (four faults, all in the artefacts)
- t06 weather chart: the notebook's three entries now carry colour swatches that match the bars exactly (yellow sun,
  blue rain, grey cloud), so the words and the colours are one key instead of two.
- t05 two fields: each field now grows its crop. Rice and maize stand in the monsoon field's water, wheat and mustard
  stand in the winter field's dry soil, drawn at a size where a paddy and a wheat head are told apart.
- t04 autumn: the arch icon read as a hill. It is now a kite on its tail, which is what a clear, breezy autumn day
  looks like from the ground; the caption says the kites go up.
- The t04 title said "Six seasons round one tree" over a grid, so it now says "Six seasons, one tree".
- ch09clocks: the milestone had a rounded slab silhouette and read as a gravestone. It now has a wide plinth and a
  white band, so it reads as a stone marker by a road.
- ch09harvest: the gram was a plain circle. It is now a pod with a seed bump and a stem.

- ch10 lab stages, found by shooting each lab at 420 px:
  ch10yoga: the hint line ran past the panel and was cut mid-word, so it is now two lines inside the panel.
  ch10space hill view: one house had a red chevron roof and the other had none, so both now carry the same brown
  roof; the tree was a bare circle and now has a trunk; the caption named a road that stops at the next hill with no
  next hill drawn, so the road now runs behind a nearer hill at the right of the panel.
  ch10space plane view: a blue river squiggle the caption never named is gone, and the field rows now clear the
  panel edge instead of being clipped by it.
  ch10space space view: the cloud strokes poked outside the globe and now sit inside the ball.
