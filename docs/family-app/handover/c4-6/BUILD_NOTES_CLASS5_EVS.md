# Class 5 EVS build notes (task agent, 17 Dec 2026)

Repo: /downloads/repo (noor7037/netcyberai-core, main f0cd080c). Never push; deliver patch + zip per chapter.

## Authoring scripts (outside the repo, they persist)
- lib.py            T(), svg helpers (svg/txt/rect/circ/path/line/arrow/g), item(), retrieve/hook/explain/diagram/
                    lab/guided/misconception/keypoints/close/terms/topic, balance(), balance_labs(), strip_marks(), dump()
                    balance() rotates options+why to spread answers and ASSERTS options[answer] == the authored correct
                    option (_correct marker, stripped before writing). Do not remove that assert.
- ch01/t_a.py t_b.py t_c.py t_d.py t_e.py   topics 1.1-1.7 (one module per 1-3 topics)
- ch01/gen.py       assembles the chapter (header, topics, 9-item chapter check) -> reader/content/c05/evs/<key>.json
- ch01/labs.py      builds the 7 lab defs + topics[] + images[] -> labs/defs/c05/evs/<key>.json
- preview.py        renders every diagram of a chapter into an HTML page for a headless-chrome still-frame check
                    python3 preview.py <chapter.json> /downloads/preview/x.html en
                    google-chrome --headless --screenshot --window-size=400,2600 --virtual-time-budget=2500 ...
- Lab stages: cd repo && python3 -m http.server 8767 & then
                    google-chrome --headless --screenshot=... "http://localhost:8767/labs/index.html?embed=1&lang=en#<lab-id>"

## Per chapter, the recipe that worked for ch01
1. Read docs/family-app/handover/c4-6/CLASS_5.md for that chapter's topic split (authoritative) and the Class 5 rows
   of data/content/universal/syllabus/chapters.csv.
2. Reader: one topic module per 2-3 topics; every topic = hook, explain, animated process diagram, lab, guided,
   misconception, keypoints, close, retrieve (t02 on), 8-item pool, 2-4 terms (every terms[].en must appear inside a
   diagram text). Diagram: base CSS = the finished frame; @keyframes only move/pulse with staggered delays.
3. Labs: one NEW template per lab (no two labs in a chapter share one). Each template: css, validate, keys, demo,
   mount; data-key on every control; api.allowed/api.emit/api.record; reduced-motion path; 5-12 steps with
   do/predict/explain/check/explore, every hi string in Devanagari (numerals too: "2 (दो)").
4. Catalogue entry per new template in labs/catalogue.json (append before the closing "  ]", hand-formatted style).
5. node reader/scripts/check.mjs <chapter file>; node labs/scripts/check.mjs labs/defs/c05/evs/<key>.json
6. Visual: diagram stills at 360 px and each lab stage at 420 px, inspect the PNGs, fix, re-check.
7. At the end of a chapter: node reader/scripts/index.mjs && node labs/scripts/index.mjs, then git add -A,
   git diff --cached --binary > patch, zip the changed files at repo paths, report, attach.

## Done
- ch01 (Water - The Essence of Life): 7 topics, 56 pool items, 9 test items, 7 labs on 7 new templates
  (waterjars, threestates, changecards, rainloop, soakpit, twoseas, pondweb). Both checkers clean.
- Spare templates built and catalogued, not yet used: flow.js (staged process), energybench.js (balloon/band/solar/wheel).
- engine.js one-line fix applied: esc(t(topic.title)) in the lab header.

## ch02 Journey of a River: the template set is COMPLETE, the labs def and reader are next
- rivercourse.js   (2.1) tap the course from the hills down; the slope refuses an uphill tap. Source high on the
                   left, sea low on the right (fixed after a screenshot showed it upside down).
- rivershares.js   (2.2) switch users on and watch the water left in the river.
- dambench.js      (2.3) gate + reservoir + river below; the level is inflow minus the gate.
- floodwatch.js    (2.4) rain slider, embankment, warning flag; flood state computed from rain and embankment only.
- dissolvejar.js   (2.5) drop things in; dissolving ones break into spreading dots, the rest stay whole.
- algaeblanket.js  (2.6) fertiliser x rain drives the algae cover and the oxygen bar.
All six are catalogued and pass the template checker. NEXT: ch02 labs def (6 labs, one per topic), then the ch02
reader (6 topics, 6 process diagrams), then check/index/patch/zip.
- reader/reader.js now carries the shared testNoteFor(ch) fix from the Hindi worker (class <= 5 branch).

## Shared fixes that must stay identical across the four subject patches
- labs/engine.js: esc(t(topic.title)) in the lab header.
- reader/reader.js: testNoteFor(ch) and the class <= 5 branches (overview card, title, headerTitle, headerNote).

## Remaining: ch02-ch10 (58 topics, 52 labs). Topic splits in CLASS_5.md section 6, EVS part.
  ch02 Journey of a River (6), ch03 The Mystery of Food (6), ch04 Our School (7), ch05 Our Vibrant Country (7),
  ch06 Some Unique Places (7), ch07 Energy (7), ch08 Clothes (6), ch09 Rhythms of Nature (6), ch10 Earth (6).
  Rule: every lab its own template; deliver chapter by chapter.

## Chapter 3 progress (17 Dec, 18:20): six templates + lab def done, reader next
Templates written for chapter 3, all with `meta` blocks from the first write, `node --check` clean, folder-wide labs checker 0 problems (97 templates loaded):
- spoilage (3.1): bread on a plate in a tiled kitchen, day notches 1-4 on the table, brass magnifier shows the microbes. config {start}
- preservebench (3.2): shelf of four foods + four bench stations drawn as the real thing (sun mat, pickle jar, fridge, sealed tin). config {pairs:[{id,food,method}]}
- curdclock (3.3): steel bowl of milk, spoon of starter on a card, brass hour plates 4/8/12, wooden state plate. config {starter}
- marketbasket (3.4): striped awning, six crates of produce, three brass season plates, a basket that fills. config {items:[{id,label,season}]}
- mouthmap (3.5): open mouth drawn front-on with the three tooth groups in their real places, each tappable; plate of foods below. config {foods:[{id,label,job}]}
- thaliplate (3.6): steel thali with four compartments, water glass for rinsing, wooden safety card (chew, swallow, then talk), row of foods. config {foods:[{id,label,group}]}
Lab def rewritten: labs/defs/c05/evs/u.c05.evs.eeev1.ch03.json, 6 topics / 6 labs / 6 image rows, 0 problems. No shared template inside the chapter; all six templates are chapter-only.
Measured at 390x757 (the same viewport the delivered ch01/ch02 numbers use), every lab: stage 370x369, svg rect == stage box == template root, viewBox 0 0 370 385, doc 390x757 (no scroll either axis), and the same holds in every state the step sequences reach (4-6 states per lab, 0 anomalies).
Screenshots: /downloads/shot-ch03-{mould,preserve,friends,market,teeth,habits}.png (all with --force-prefers-reduced-motion).
Fixed after the first shot pass: spoilage wall tiling + bigger plate, preservebench method plates widened and a table band added at the foot, curdclock bowl lifted so the hour plates sit under it, marketbasket out-of-season contrast 0.55->0.8, mouthmap tooth labels moved to three distinct spots (they were stacked on one another) and the food labels shortened, thaliplate safety card moved off the thali and the drawn note bar deleted.
Still to do for chapter 3: the reader file (6 topics, six process diagrams, 48 pool items, 8-10 MCQs, hook answered in t06), then the index scripts, the folder-wide checkers, the patch and the worktree meta check.

## State, 17 Dec 18:25: chapter 3 COMPLETE, first checkpoint zip sent
Chapter 3 reader file written (build scripts /downloads/build/ch03/{t_a,t_b,t_c,t_d,gen}.py, modelled on ch01): 6 topics, six process diagrams, 48 pool items, 9 chapter check items, retrieve as step 1 from t02, hook answered in t06 with close('chapter'). Reader checker ok. Both index scripts run; folder-wide reader check clean except the known c10/science ch02 (3 problems, not mine); folder-wide labs check 0 files with problems (1,346 chapter files, 5,573 labs, 97 templates).
Shape fixes the parent asked for, all applied and re-shot: rice = a mound of separate grains, curd = flat set surface with a spoon-cut edge (they were the same white bowl twice); thaliplate compartment labels are group words only at 9.5px ("grain food", "pulses", "vegetables", "milk food"); mouthmap groundnut has the ridged shell and waist, sugarcane is one jointed cut length with a pale fibrous face, chapati is round with scorch spots and a fold; marketbasket cauliflower is a bumpy floret head in green leaves and the basket has a handle and weave; spoilage bread is a slice with a crust line, mould arrives on day 3 and 4 only (days 1-2 clean); curdclock's starter label is 10px on its own wooden plate. Opening-state screenshots prove no answer is marked before it is chosen.
DELIVERY MODEL CHANGED (parent, 18:23): not patches. At the end of the subject send (1) evs-files.zip with every file my subject created or changed at its exact repo path plus FILES.txt at the root, and (2) evs-report.md, one page. Send both with --attachments, never a path in prose. Attach the same-named checkpoint zip every five chapters so it overwrites; never let more than five chapters exist only in my filesystem.
Checkpoint 1 sent 18:25: /downloads/evs-files.zip (27 files, FILES.txt inside) + /downloads/evs-report.md. Deliberately NOT shipped: labs/catalogue.json, labs/index.json, reader/content/c05/evs/index.json, search.json (generated, they carry other subjects' entries; the meta blocks rebuild them via the two index scripts). Not mine to ship: engine.js, styles.css, sort.js, reader.js, reader/scripts/check.mjs.
Next: chapter 4, Our School (7 topics, 56 items). Then 5; checkpoint zip again at 5 chapters.

## Shooting rules from 17 Dec 18:38 (parent, all subjects)
- The brass/gold ring on a step's target in my screenshots is an ENGINE fault, not a template fault: placeLab() re-runs placeSpot() every 300ms and placeSpot rings the target whenever mode is guided and the step is a 'do', which is step 1 of every lab. The engine owner is fixing it in the shared layer. Do not touch engine.js.
- Until the next shared patch lands, take OPENING-STATE shots in Explore mode (its own mode button, no ring), so the review sees the scene and not the engine. The run-state shots can stay in Guided, since by then the step has been answered; or take both in Explore.
- fillSvg standard is 85 for every subject, not 90. The cue bar and the guide cap the metric at about 88.5 structurally; a scene that reaches 90 by pushing the guide off the bottom of a phone is worse than one at 87. Keep the guide fully visible and land 85 or better.

## Standing rule from 17 Dec 18:43: no row/stack/grid of identical answer cards
An answer choice is never one of a stack, row or grid of identical full-width cards - that is a multiple-choice menu in a scene's clothes. The choices must be things in the scene: papers at different angles, plaques of different sizes, objects on a mat, slips half under each other, some portrait and some landscape. A child must be able to tell the choices apart with their eyes before reading a word. If a lab cannot be built without a column of identical bars, change the mechanic, not the styling. Parent named EVS thaliplate as one of the rejections for exactly this.
AUDIT of my 19 templates against the rule (do this first in the next run):
- thaliplate: FAILS. Four foods sit above four identical wooden label plates in a row. Fix = give each food its own vessel on a tray (steel bowl for dal, a plate for rice, a wooden board for the bhindi, a clay pot for curd) at different sizes and slight angles, name each on its own small tag or painted on the vessel, and keep the thali itself as the drop target.
- marketbasket: borderline. The six crates are identical shallow baskets in a 2x3 grid, and the three season plates are three identical brass bars. Fix = different vessels per produce (crate, sack, tray, mat), and the seasons as three different objects (a sun plaque, a rain slate, a cold slate) rather than three equal bars.
- mouthmap: borderline. Three foods on three identical plates. Fix = each food on its own thing (chapati on a cloth, cane on a stone slab, groundnut in a small bowl).
- preservebench: borderline. Four identical method plates. Fix = name each method on the object itself (the sun mat, the jar, the fridge door, the tin lid) and drop the plate row.
- spoilage and curdclock: sequence controls (days 1-4, hours 4/8/12), not answer choices; still identical bars, so vary them (notches cut into the table edge for the days, three different hour vessels) in the same pass.
Chapter 3's checkpoint zip predates this rule; re-cut it once thaliplate and the borderline four are fixed.
- 17 Dec 19:11 parent accepted the rivercourse change (start at the delta and trace back to the source, so the order is a decision against the drawing, not a left-to-right sweep) and pondweb as it stands. Both land in the same pass as the identical-cards rework, before the chapter 5 checkpoint.
- The chapter 5 checkpoint report MUST list, item by item, which labs changed since the chapter 1-3 zip (the identical-cards rework: thaliplate, marketbasket, mouthmap, preservebench, spoilage, curdclock; plus rivercourse), so the parent knows the zip he opens is the reworked version and not the one he already reviewed.
- Reachability carried: 5 of 10 by Friday 18 Dec 18:00 IST (ch01-05), ch06-10 not reachable by then. Do not stretch to six at the cost of a chapter that has to be sent back.

## Protocol from 17 Dec 19:18: ship per chapter, no waiting for review
Speed priority from the user. Do not pause between chapters for parent review. Before sending anything, run these five myself and put the result in ONE line with the patch:
1. Every order/sequence lab opens shuffled, not in authored or story order.
2. Every matching lab's right column is shuffled against the left, and no right card repeats its left word.
3. Every diagram icon actually draws the thing its label names (look at it, do not trust the label).
4. Codepoint-grep any word I am even slightly unsure of rather than trusting a render (Devanagari codepoints, not a screenshot).
5. Patch applies clean on a fresh f0cd080c clone and touches nothing in engine.js, styles.css, labs/index.json or labs/catalogue.json.
If all five pass: ship the chapter, send the patch plus the one-line check result. If one fails: fix before sending. Do not lower the standard to go faster.
Delivery format: 19:18 says patch per chapter, 18:23 says one folder of files with no patches. Do both rather than choosing silently - per-chapter patch + one-line checks as asked here, and the cumulative evs-files.zip + evs-report.md at each five-chapter checkpoint. Say so in the first ship line so the parent can correct it if he wants only one.
Chapter 4 (Our School, 7 topics) is the next build; build it to the identical-cards rule, the shuffled-order rule and the five checks from the first line.
- 17 Dec 20:13 thaliplate REWORKED and verified: the four identical label plates are gone. Each food now lies on its own vessel - rice on a steel plate, dal in a steel bowl, lady finger on a wooden board tilted 7 degrees, curd in a clay pot - at 2.3x with its name written on the vessel, so the four choices are told apart before a word is read. Shot in Explore mode (new protocol, no engine ring): /downloads/shot-ch03-habits-open.png. Backup of the previous file at /tmp/thaliplate.bak.js (not in the repo).
- Still queued for the identical-cards pass: marketbasket (crates + season bars), mouthmap (three plates), preservebench (four method plates), spoilage and curdclock sequence rows, plus the rivercourse trace-back change.
- Harness note: _shot.html now takes &mode=explore, which clicks the Explore button before shooting (the mode button pair lives in the guide; the labs engine rings step 1 in Guided until the shared fix lands).
- 17 Dec 20:15 thaliplate drawing fixes from the parent, both verified in the shot: bhindi is now two crossed okra pods (tapered, four ridge lines each, pointed tip, one turned 22 degrees and scaled 0.86) instead of a green blob; the glass is filled to about 60 percent so it reads as water and is named "water", while the plate's centre now carries only "rinse". One word per thing.
- Standing test to apply to every drawing from here, before sending: cover the label and look at the drawing; if I cannot say what it is, it is not finished. Report it that way (which icons I confirmed with the label covered).
- 17 Dec 20:35 marketbasket REWORKED and verified (Explore-mode shot): the six identical crates are gone - mangoes in a slatted crate, watermelon on a straw mat, green peas in an open cloth sack, cauliflower on a wooden tray, jamun in a clay bowl, maize in a woven basket. The three identical brass season bars are gone too: summer is a brass sun disc with rays, winter a pale slate with a snow mark, monsoon a dark slate with three rain drops. Row moved up 8px so the seasons clear the second row and the basket handle no longer crosses the winter slate. Cover-the-label test passed on all six produce drawings and all three season objects. Backup of the previous file at /tmp/marketbasket.bak.js.
- Queue still open: mouthmap (three identical plates), preservebench (four method plates), spoilage and curdclock sequence rows, rivercourse trace-back. Then ch04.
- 17 Dec 20:36 marketbasket reset key moved from the awning (top right, it sat on the stripes) to the bottom right of the stage, clear of the basket and every drawing. Parent accepted the vessels and seasons; this was the last fault on it. Re-shot in Explore mode.
- Next run starts at: mouthmap (three foods on three identical plates -> chapati on cloth, cane on a stone slab, groundnut in a bowl), then preservebench (name each method on the object: sun mat, jar, fridge door, tin lid, plate row dropped), spoilage and curdclock (day/hour notches cut into the table edge or three different hour vessels), rivercourse (start at the delta, trace water back to the source so order is a decision not a sweep), then ch04 Our School.
- 17 Dec 20:40 ch03 identical-cards pass COMPLETE: mouthmap (cloth / stone slab / clay bowl), preservebench (mat with chilli pods and sun / jar / fridge / tin, names on the objects, shelf foods named on the plank, bench top added), spoilage (day notches cut into the table edge), curdclock (five distinct vessels on the counter, named on the counter front), marketbasket (six vessels, three season objects, reset key moved off the awning), thaliplate (accepted earlier).
- 17 Dec 20:40 STEP/EXPECT DRIFT AUDIT of all six ch03 labs: only curdclock had drift. Fixed: template now emits warming at 4h, set at 8h, bubbles+sour at 12h; def steps reworded to four/eight/twelve hours. spoilage (day 1/2/4), marketbasket (summer/winter), preservebench (picked/correct pairs), mouthmap (picked/right pairs) and thaliplate (served/rinsed/rule-read) all match their def steps, and the numbers drawn on the day notches, season objects and hour vessels match the step text.
- 17 Dec 20:40 rivercourse TRACE-BACK done: the trace starts at the delta and walks upstream to the source (at = stages.length, next correct is at-1), and the four stage boards now hang in SLOTS that are deliberately out of river order with NO numbers on them, so the next stage cannot be read off the page. Ticks appear only after a stage is traced. ch02 journey def steps rewritten: predict "which stage is just above the delta", then sea, plain, rocks, source.
- 17 Dec 20:41 rivercourse: stage boards moved off the illustration into a wooden bank under the picture (variable-width brass boards, scrambled, no numbers, ticks only after tracing); the two dashed contour lines removed; art fitted to 70% of its drawn height to make room for the bank. The plain is now four flat field plots with furrows beside the river. Config has FIVE stages (source, rocks, plain, delta, sea) so the trace-back steps run sea, delta, plain, rocks, source.
- 17 Dec 20:41 ch04 STARTED: labs/templates/greenschool.js written (topic 4.1, the green school walk: three pairs of the same object in two states - dripping tap vs shut tap, dark window vs lit window, open bin vs shut bin; tap the wasteful one and it puts itself right, tap a good one and you get a nudge). No marks at rest. First ch04 lab entry `c5-evs-eeev1-ch04-green` added to labs/defs/c05/evs/u.c05.evs.eeev1.ch04.json with 6 guided steps (predict, three do, explain, check, explore).
- ch04 STILL TO DO: six more chapter-exclusive templates (4.2 map of the school, 4.3 waste management, 4.4 black and white surfaces, 4.5 dripping water, 4.6 greenery and waste warriors, 4.7 safety and feeling good); the five shared-template entries (match/sort/sequence/heat/scenario) still in the ch04 def must be replaced; reader file reader/content/c05/evs/u.c05.evs.eeev1.ch04.json not started (7 topics, 56 pool items, 8-10 MCQs).
- Labs index rebuild command: `node labs/scripts/index.mjs` (and `node labs/scripts/check.mjs`). labs/index.json is shared and never ships in a patch or zip.

## ch04 Our School (17 Dec, 21:00): COMPLETE - 7 labs on 7 chapter-exclusive templates + reader
Built to the identical-cards rule, the cover-the-label rule and the five protocol checks.
- Six new templates, one per remaining topic, all chapter-exclusive (no shared template left in the ch04 def):
schoolmap (4.2), wastebench (4.3), sunbench (4.4), dripclock (4.5), saplingbelt (4.6), schoolcare (4.7).
greenschool (4.1) from the previous run stays. The five shared-template entries (match teams, sort segregate,
sequence compost, heat cool, scenario kindness) are gone from the def.
- What each one draws: schoolmap = a plan from above with a compass rose, a walker that moves along the paths and a
route line that draws itself; wastebench = six pieces of waste on a wooden tray, a lidded green drum, a slatted blue
crate, a brick compost pit and a week dial (compost folded in, so 4.3 needs one lab and not two); sunbench = a black
and a white stone slab and a black and a white tin of water, each with its own thermometer climbing to its own final
reading; dripclock = a tap dripping into a measuring glass with 1/2/3 ml marks, a wall clock whose minute hand turns
with the drops, a day card and a litre-marked bucket; saplingbelt = four saplings in four different containers (clay
pot, plastic bag, tin can, coconut shell) and four different soil markers, with a year dial that grows them into a
green belt with birds; schoolcare = a corridor with a puddle, a lonely child and a grazed knee, a mop, a tiffin
carrier, a first-aid box and a sunflower that lifts its head.
- Domain rules enforced in validate(): a black surface must end hotter than the same white one and water in a tin
cooler than a stone of the same colour (sunbench); a mop only pairs with spilled water, a tiffin with a lonely child,
first aid with a graze (schoolcare); 20 drops = 1 ml, 60 drops = 1 minute = 3 ml, a day = 4.3 litres (dripclock);
each sapling kind and each marker used once (saplingbelt).
- ch04 reader: 7 topics, 56 pool items, 9 chapter check items, 7 animated diagrams, retrieve from t02, a
misconception in every topic, key terms inside the diagram text, answers spread 20/20/19/19 over the four option
positions. Both checkers clean; whole-tree reader check 295 files ok, labs check 0 files with problems.
- Step/expect audit of all seven ch04 labs: every do step's target and event is declared in keys() and really emitted
at that point, and the numbers in the step text match what is drawn (44/33/40 degrees, 3 ml, 4.3 litres, 1440
minutes, four weeks, three years, grown:1 then grown:3).
- Next: chapter 5, Our Vibrant Country (7 topics, 56 items), then 6 to 10.
- Shots: /downloads/shots/ch04-{map,waste,cool,drip,greenbelt,care}-open.png, ch04-{waste,cool}-run.png and
ch04-diagrams.png (all seven reader diagrams), every one taken from the patched tree at 390x757.

## Chapter 5, Our Vibrant Country (u.c05.evs.eeev1.ch05)

Seven topics, seven chapter-exclusive templates, one lab per topic, no shared template anywhere in the chapter.

| topic | lab | template | motion it earns |
| --- | --- | --- | --- |
| 5.1 Symbols of the national flag | Raise the flag, band by band | `flagfold` | bands fold in and the flag hoists up the pole |
| 5.2 Republic Day, Independence Day and the Constitution | Two days on one wall | `republicday` | the plate lifts off the table, hangs from the wire and swings |
| 5.3 Rivers and mountain ranges of the National Anthem | The map in the anthem | `anthemmap` | a placed river draws itself from source to mouth and ripples at the sea |
| 5.4 National symbols and the emblem | Building the emblem | `emblemstack` | each layer drops into the stack, bottom layer first |
| 5.5 Finding India in currency notes | Reading a rupee note | `notelens` | the lens slides to the tap and magnifies the same drawing at 2.6x |
| 5.6 Languages and headgear | The headgear rack | `headgearrack` | the headgear lifts off the rack and settles on the child's head |
| 5.7 Dances and music of India | The music room | `musicroom` | the instrument plays the way it really makes sound: skin, air, string, pot |

Rules kept in this chapter:

- Domain rules live in `validate()`, so a config cannot show a wrong result: the flag bands in order, the 1947/1950 pairing, only the seven names the anthem uses, the emblem stacked bottom up, the five places on a note, the four headgears, the four instruments.
- Every tap control commits state first and animates second. The lesson never waits on a tween: `schoolmap` was changed to commit the place on tap and resume the walk from the walker's own position, which is what made a quick second tap drop the first place.
- No two answer objects share a shape or a colour. The two plates, the four headgears, the four instruments and the two ranges are each drawn differently enough to be told apart with the labels covered.
- Labels name exactly what is drawn beside them, checked on the rendered shot, not in the code.
- Every template carries a `meta` block, so the catalogue entry is built from it. `labs/index.json` and `labs/catalogue.json` are never in a patch.

### The chapter 5 reader

Seven topics, 56 formative items, 9 chapter check items, seven animated diagrams, retrieve from t02 onward, answers spread 26/26/26 across the three option positions. The reader check passes with no bookish-Hindi hits.

Two label collisions were caught only on the rendered diagram sheet and fixed before shipping: the two day labels in the t02 diagram were printed on one line and ran into each other, and in t07 the sitar label ran into the flute and the pot. Every key term is named on its own diagram, which is why the term for classical music sits on the string label rather than on the sitar's.
