# Class 5: every subject, every chapter

**Who / for whom / what:** Claude Code (build lead), 15 Dec 2026, for the writer AI building Class 5 and for Noor. It
lists every Class 5 chapter the repository's syllabus holds, with its starting topics and labs, and says how a Class 5
child learns, so each chapter is pitched right.
**How to work:** read `00_UNIVERSAL.md` and `01_LANGUAGE_HINGLISH.md` first. The chapter list below is generated from
`data/content/universal/syllabus/chapters.csv` (scope `core`) and the lab files in `labs/defs/c05/`; it is complete:
54 chapters in 4 subjects. Build to the **Preparatory band** (`00_UNIVERSAL.md` §4), at its upper end.

---

## 1. The Class 5 child

- **Age and stage:** about 10 to 11 years old, the last year of the Preparatory stage (NCF-SE 2023, ages 8–11). Next
  year the Middle stage starts (Class 6: subject books, a 4-of-5 gate, terms defined in place), so Class 5 prepares that
  step: a little more reasoning, a little more reading, still no exam talk.
- **The real reader:** about half of Std V children read a Std II text fluently (`references/pedagogy.md`, ASER 2024).
  Write the English at a Class 3 reading level; everything is also heard.
- **What the books ask of them this year** (from the chapter titles in `chapters.csv`): Mathematics works with large
  numbers through travel, fractions, angles as turns, distance, weight and capacity, area through quilts and patterns,
  time in seconds, maps and locations, data in pictures; EVS teaches water, a river's journey, food, school, the
  country's variety, unique places, energy, how clothes are made, rhythms of nature and the Earth as a shared home;
  English and Hindi read longer stories and poems, with grammar, speaking and writing.
- **How they learn best:** still concrete → pictorial → abstract, now with two-step reasoning ("first find the half, then
  the quarter"), simple tables and caselets (a market bill, a rainfall chart) in the checks.
- **Feelings:** no exam talk, no ranks; gate 3 of 5 with unlimited calm retry.

## 2. Vocabulary level

- English sentences of **8–12 words**; a paragraph of 3–4 such sentences is fine in `explain.body`.
- **2–4 key terms per topic**, each with a gloss in both languages and shown in the topic's diagram.
- Hindi mode: city Hinglish. New subject terms stay in English letters (fraction, angle, degree, energy,
  capacity, evaporation: "हर fraction के दो हिस्से होते हैं"); words children say in Hindi stay Hindi (नदी, पहाड़,
  खेत, कपड़े).

## 3. Labs and visuals that fit Class 5

| Subject | Lab templates that fit (`references/lab-library.md`) | Visuals that fit |
| --- | --- | --- |
| Mathematics | `fractions`, `number-line`, `place-value`, `shapes` (angles, turns), `measure`, `clock` (seconds), `map`, `data`, `pattern`, `art` (symmetry), `money`, `sort`, `match`, `sequence`, `scenario` | fraction bars and pizzas cut true, a protractor turn animated, distance on a map scale, area by counting squares of a quilt, pictographs and bar charts from computed data |
| EVS | `map`, `earth`, `eco`, `sky`, `heat`, `particles` (water, dissolving), `waves`, `scope`, `body`, `plant`, `scenario`, `sort`, `match`, `sequence` | a river from source to sea, the water cycle as an animated loop, how food reaches our plate, a map of India's regions with a north arrow, how cloth is made from fibre to fabric |
| English | `reader`, `grammar`, `words`, `writing`, `sequence`, `match`, `sort`, `scenario` | story maps, character feelings over time, word families, sentence builders |
| Hindi | `reader`, `words`, `grammar`, `writing`, `sequence`, `match`, `sort` | story maps, कविता scenes, शब्द-परिवार, picture-word cards |

Labs stay **predict → observe → explain**; Class 5 may add one "change one thing and see" step (for example, more water
in the pot, a bigger angle). 3D only through `solids` and `sky`.

## 4. Build targets

| Per chapter | Target |
| --- | --- |
| Topics | the starting split below (3–10); add topics to reach 3 where a chapter has fewer |
| Per topic | the Preparatory steps, 8 check items, 2–4 key terms, at least one animated full-topic diagram |
| Labs | a lab in at least 70% of topics (the lab files already hold 229 labs for 253 topics) |
| Chapter check | 8–10 MCQ, pass 0.6, with one or two simple caselets written as MCQs |
| Subject order | Mathematics, EVS, English, Hindi; one PR per subject |


### Summary

| Subject | Book (code) | Chapters | Topics in lab files | Labs | Topics with no lab yet | Main lab templates |
| --- | --- | --- | --- | --- | --- | --- |
| Mathematics | Math-Mela (`eemm1`) | 15 | 64 | 75 | 6 | `sort`, `match`, `sequence`, `number-line`, `scenario`, `place-value`, `fractions`, `clock` |
| EVS (The World Around Us) | Our Wonderous World (`eeev1`) | 10 | 65 | 60 | 12 | `match`, `sort`, `sequence`, `map`, `eco`, `scenario`, `particles`, `earth` |
| English | Santoor (`eesa1`) | 10 | 64 | 41 | 25 | `grammar`, `reader`, `match`, `sequence`, `writing`, `words`, `sort`, `scenario` |
| Hindi | Veena (`ehve1`) | 19 | 60 | 53 | 7 | `sequence`, `match`, `sort`, `reader`, `grammar`, `writing`, `words` |
| **All** | | **54** | **253** | **229** | **50** | |

## 5. Notes and known gaps for Class 5

- **Hindi (Veena, `ehve1`) has 7 unnumbered items** (`.x02`, `.x05` …). The book tools do not show `.x` chapters yet
  (gap G3 in `README.md`). Build the 12 numbered lessons first; the `.x` items after G3 is fixed.
- **The Hindi PDF's text layer is broken**: read the PDF pages for exact wording; never copy.
- The EVS book's title is spelled "Our Wonderous World" in `books.csv`.
- No founder images exist for Class 5; use SVG scenes and open-licence photos.

---

## 6. Every chapter

### Mathematics — Math-Mela (`eemm1`), 15 chapters

Lab templates already used in this subject's lab files: `sort` (14), `match` (11), `sequence` (8), `number-line` (6), `scenario` (6), `place-value` (5), `fractions` (4), `clock` (4), `shapes` (4), `pattern` (4), `measure` (4), `data` (4), `money` (1).

**1. We the Travellers — I** — `u.c05.mathematics.eemm1.ch01`  
NCERT text: `eemm101.txt` · image rows planned: 5  
Starting topic split (6 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 1.1 Travelling, now and then — **no lab yet** (current reason: A photo story of carts, trains and boats teaches this better than a screen task; it sets up the large numbers of the chapter.)
- 1.2 Reading and writing large numbers: ten thousand and beyond — lab: `place-value`
- 1.3 Place value chart and comparing large numbers — lab: `place-value`
- 1.4 Finding large numbers around us — lab: `sort`
- 1.5 Nearest tens, hundreds and thousands — lab: `number-line`
- 1.6 Pastime mathematics: the river crossing puzzle — lab: `sequence`

**2. Fractions** — `u.c05.mathematics.eemm1.ch02`  
NCERT text: `eemm102.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 6 labs, 0 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 2.1 Tamanna's chocolates: comparing fractions of the same whole — lab: `fractions`
- 2.2 Playing with a grid and the fraction kit — lab: `fractions`
- 2.3 Making equivalent fractions — lab: `fractions`
- 2.4 Comparing fractions: same top number — lab: `fractions`
- 2.5 Comparing fractions with reference to a half — lab: `sort`
- 2.6 Fractions greater than 1 — lab: `number-line`

**3. Angles as Turns** — `u.c05.mathematics.eemm1.ch03`  
NCERT text: `eemm103.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 3.1 Turns around us: statue game, full, half and quarter turns — lab: `clock`, `match`
- 3.2 Measuring turns with eighths: the angle measuring tool — lab: `sequence`
- 3.3 Kinds of angles: acute, right and obtuse — lab: `shapes`, `sort`
- 3.4 Making a paper fan and finding angles in objects — **no lab yet** (current reason: Folding a paper fan and spotting angles in clips, scissors and tongs at home is hands-on work with real objects.)

**4. We the Travellers — II** — `u.c05.mathematics.eemm1.ch04`  
NCERT text: `eemm104.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 6 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 4.1 Making sums equal — lab: `scenario`
- 4.2 Fuel arithmetic: adding with regrouping — lab: `place-value`, `place-value`
- 4.3 Subtraction with regrouping and the link between adding and taking away — lab: `place-value`, `match`
- 4.4 Sums of consecutive numbers — lab: `pattern`
- 4.5 Distances between cities on a route — **no lab yet** (current reason: Reading a printed route table and adding the distances between stations is covered by the road-add lab; the map table itself is best seen in the reader.)

**5. Far and Near** — `u.c05.mathematics.eemm1.ch05`  
NCERT text: `eemm105.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 5.1 Units of length: centimetre, metre and kilometre — lab: `sort`
- 5.2 Different units but the same measure — lab: `measure`, `match`
- 5.3 Measuring long distances and the 3-kilometre race — lab: `number-line`
- 5.4 The longest train journey: reading a distance table — **no lab yet** (current reason: Reading a table of stations and comparing distances is best done in the reader with the printed route; the number-line lab already trains kilometres and metres.)
- 5.5 The world of small things: measuring with a centimetre scale — lab: `measure`

**6. The Dairy Farm** — `u.c05.mathematics.eemm1.ch06`  
NCERT text: `eemm106.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 6 labs, 0 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 6.1 Order of numbers in multiplication — lab: `number-line`
- 6.2 Patterns in multiplication by 10s and 100s — lab: `match`
- 6.3 Double and half method — lab: `sequence`
- 6.4 Nearest multiple and breaking numbers apart — lab: `sequence`, `sequence`
- 6.5 The doubling story (a chessboard of grains) — lab: `pattern`

**7. Shapes and Patterns** — `u.c05.mathematics.eemm1.ch07`  
NCERT text: `eemm107.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 5 labs, 0 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 7.1 Weaving mats: patterns on a grid — lab: `pattern`
- 7.2 Tiling and tessellation — lab: `sort`
- 7.3 Triangles by their sides — lab: `sort`
- 7.4 Quadrilaterals and their properties — lab: `match`
- 7.5 Tangram — lab: `shapes`

**8. Weight and Capacity** — `u.c05.mathematics.eemm1.ch08`  
NCERT text: `eemm108.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 5 labs, 0 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 8.1 Weighing and reading scales — lab: `measure`
- 8.2 Kilograms and grams: different units, same measure — lab: `match`
- 8.3 Comparing weights — lab: `sequence`
- 8.4 Measuring capacity: litres and millilitres — lab: `measure`
- 8.5 The grocery store: weights and prices — lab: `money`

**9. Coconut Farm** — `u.c05.mathematics.eemm1.ch09`  
NCERT text: `eemm109.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 9.1 Arrays of coconuts: multiplication and division facts — lab: `match`, `sort`
- 9.2 Division with tens and hundreds, and place value patterns — lab: `match`
- 9.3 Word problems on sharing and grouping — lab: `scenario`

**10. Symmetrical Designs** — `u.c05.mathematics.eemm1.ch10`  
NCERT text: `eemm110.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 10.1 Alphabet cutouts and lines of symmetry — lab: `shapes`, `sort`, `sequence`
- 10.2 Rotational symmetry: the windmill firki and letters — lab: `shapes`, `sort`
- 10.3 Making symmetric designs and a windmill firki — **no lab yet** (current reason: Folding, cutting and decorating real paper designs and making the firki is the hands-on activity itself.)

**11. Grandmother’s Quilt** — `u.c05.mathematics.eemm1.ch11`  
NCERT text: `eemm111.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 11.1 Perimeter: lace around the quilt border — lab: `scenario`
- 11.2 Tiling a region: the idea of area — lab: `sort`
- 11.3 Comparing areas on a square grid — lab: `scenario`, `pattern`

**12. Racing Seconds** — `u.c05.mathematics.eemm1.ch12`  
NCERT text: `eemm112.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 5 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 12.1 Minutes and seconds: timing races — lab: `sort`, `sequence`
- 12.2 Time elapsed between two times — lab: `clock`, `clock`
- 12.3 12-hour and 24-hour time — lab: `clock`

**13. Animal Jumps** — `u.c05.mathematics.eemm1.ch13`  
NCERT text: `eemm113.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 5 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 13.1 Factors and multiples: the hidden multiplier and arrays — lab: `sort`, `match`
- 13.2 Animal jumps: multiples and common multiples — lab: `number-line`, `number-line`
- 13.3 Prime numbers — lab: `sort`

**14. Maps and Locations** — `u.c05.mathematics.eemm1.ch14`  
NCERT text: `eemm114.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 14.1 Finding directions: facing the rising Sun — lab: `scenario`, `match`
- 14.2 Reading a map: the bird-watching camp — lab: `scenario`
- 14.3 Map of a room: directions around you — lab: `sort`
- 14.4 A street map and the bus route to the zoo — **no lab yet** (current reason: A printed street map with roads and stops is best read on the page, tracing the route with a finger; the labs build the direction words it needs.)

**15. Data Through Pictures** — `u.c05.mathematics.eemm1.ch15`  
NCERT text: `eemm115.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 5 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 15.1 Collecting data by asking: the child TV reporter — lab: `data`
- 15.2 Pictographs with a scale — lab: `data`, `match`
- 15.3 Reading pictographs: two-wheelers on the road — lab: `data`
- 15.4 Recording a day with bars — lab: `data`

### EVS (The World Around Us) — Our Wonderous World (`eeev1`), 10 chapters

Lab templates already used in this subject's lab files: `match` (14), `sort` (12), `sequence` (9), `map` (7), `eco` (3), `scenario` (3), `particles` (2), `earth` (2), `heat` (2), `sky` (2), `scope` (1), `body` (1), `waves` (1), `pattern` (1).

**1. Water — The Essence of Life** — `u.c05.evs.eeev1.ch01`  
Unit 1: Life Around Us · NCERT text: `eeev101.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 8 labs, 0 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 1.1 Sources of water: freshwater and salty water — lab: `sort`
- 1.2 Water has different forms: solid, liquid and vapour — lab: `particles`
- 1.3 Observing changes: ice melting, water boiling, water in sunlight — lab: `match`
- 1.4 The water cycle — lab: `earth`
- 1.5 Groundwater and how it is recharged — lab: `earth`
- 1.6 Surface water: rivers flowing to the Bay of Bengal and the Arabian Sea — lab: `sort`, `map`
- 1.7 Life in water and the river food chain — lab: `eco`

**2. Journey of a River** — `u.c05.evs.eeev1.ch02`  
Unit 1: Life Around Us · NCERT text: `eeev102.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 7 labs, 0 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 2.1 Where I begin, where I flow: the Godavari's journey — lab: `sequence`, `map`
- 2.2 The many ways a river supports life — lab: `match`
- 2.3 Dams: storing water and changing the flow — lab: `sort`
- 2.4 Floods and flood safety — lab: `scenario`
- 2.5 What pollutes a river: things that dissolve and things that do not — lab: `particles`
- 2.6 Fertilisers and the green blanket — lab: `sequence`

**3. The Mystery of Food** — `u.c05.evs.eeev1.ch03`  
Unit 2: Health and Well-being · NCERT text: `eeev103.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 6 labs, 1 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 3.1 Food spoilage and microbes: Disha's investigation — lab: `scope`, `sort`
- 3.2 Food preservation: drying, pickling, cold and sealing — lab: `match`
- 3.3 Good microbes: curd, idli and digestion — lab: `sort`
- 3.4 Seasonal and local fruits and vegetables — **no lab yet** (current reason: The fruits of each season and region are best learnt by a market visit and a family list, not by a lab.)
- 3.5 Chewing and the different teeth — lab: `body`
- 3.6 Healthy eating, oral hygiene and choking — lab: `sort`

**4. Our School — A Happy Place** — `u.c05.evs.eeev1.ch04`  
Unit 2: Health and Well-being · NCERT text: `eeev104.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 5 labs, 3 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 4.1 A green school: exploring electricity, water, waste, greenery and traffic — lab: `match`
- 4.2 Map of the school — **no lab yet** (current reason: Drawing a school map needs a real walk round your own school, with a notebook and your own steps.)
- 4.3 Waste management: wet, dry and recyclable waste — lab: `sort`, `sequence`
- 4.4 Let us be cool: black and white surfaces in the Sun — lab: `heat`
- 4.5 Dripping water and saving water — **no lab yet** (current reason: Measuring a real dripping tap with a glass and a watch is more convincing than any screen.)
- 4.6 Greenery around us and waste warriors — **no lab yet** (current reason: These are stories (the forest planted in Assam, the ice stupas of Ladakh); the reader and class talk teach them best.)
- 4.7 Safety and feeling good at school — lab: `scenario`

**5. Our Vibrant Country** — `u.c05.evs.eeev1.ch05`  
Unit 3: Incredible India · NCERT text: `eeev105.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 5 labs, 2 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 5.1 Symbols of the national flag — lab: `match`
- 5.2 Republic Day, Independence Day and the Constitution — lab: `match`
- 5.3 Rivers and mountain ranges of the National Anthem — lab: `map`
- 5.4 National symbols and the emblem — lab: `match`
- 5.5 Finding India in currency notes — **no lab yet** (current reason: Reading a real currency note in your hand, with a magnifier and held to the light, teaches this better than any screen.)
- 5.6 Languages and headgear: diversity everywhere — **no lab yet** (current reason: Languages and headgear are best learnt from classmates and elders; the class table and the dupatta activity do this.)
- 5.7 Dances and music of India — lab: `match`

**6. Some Unique Places** — `u.c05.evs.eeev1.ch06`  
Unit 3: Incredible India · NCERT text: `eeev106.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 6 labs, 1 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 6.1 Islands of India: Andaman and Nicobar — lab: `map`
- 6.2 Island forests, roots that support trees and marine life — lab: `eco`
- 6.3 Sundarbans: home of the mangroves — lab: `eco`
- 6.4 Northeast India: green hills and great traditions — lab: `map`
- 6.5 Ferry safety and life jackets — lab: `scenario`
- 6.6 Local fruits and vegetables of your state — lab: `match`
- 6.7 Making models: an island and a bird's nest — **no lab yet** (current reason: Models of an island and a nest are made by hand with paper, twigs and cotton; the making is the learning.)

**7. Energy — How Things Work** — `u.c05.evs.eeev1.ch07`  
Unit 4: Things Around Us · NCERT text: `eeev107.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 6 labs, 1 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 7.1 What is energy? Sources of energy in daily life — lab: `sort`
- 7.2 Balloon air rocket — lab: `sequence`
- 7.3 Rubber band guitar: vibration makes sound — lab: `waves`
- 7.4 Sun-powered water warmer — lab: `heat`
- 7.5 Energy from fuel — lab: `match`
- 7.6 Electricity at home — lab: `sort`
- 7.7 Pinwheel, water wheel and focusing sunlight — **no lab yet** (current reason: Making a real pinwheel and water wheel teaches by building; focusing sunlight with a magnifier needs an adult and is not shown on screen.)

**8. Clothes — How Things are Made** — `u.c05.evs.eeev1.ch08`  
Unit 4: Things Around Us · NCERT text: `eeev108.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 8.1 Patterns with threads: weaving — lab: `pattern`
- 8.2 Traditions of weaving in India — lab: `match`
- 8.3 Thread and spinning: from cotton to cloth — lab: `sequence`
- 8.4 Natural and synthetic fibres — lab: `sort`
- 8.5 Silk and the life cycle of the silkworm — lab: `sequence`
- 8.6 Crafting with needle and thread: the running stitch and leaf prints — **no lab yet** (current reason: Learning to stitch and print with leaves is done with needle, thread and real leaves in hand, not on a screen.)

**9. Rhythms of Nature** — `u.c05.evs.eeev1.ch09`  
Unit 5: Our Amazing Planet · NCERT text: `eeev109.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 6 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 9.1 Changes around us: in minutes, a day, a year and over years — lab: `sort`
- 9.2 Changes around us in a day: day and night — lab: `sky`, `sequence`
- 9.3 Torch and globe demonstration — **no lab yet** (current reason: The torch and globe demonstration is best done with a real globe and torch, and the day and night lab shows the same idea.)
- 9.4 Seasons: the six seasons of India — lab: `sequence`, `sky`
- 9.5 Celebrating seasons: crops and festivals — lab: `match`
- 9.6 Seasons' journal and classroom chart — **no lab yet** (current reason: The journal and the wall chart are made by the class from its own observations, in the notebook and on paper.)

**10. Earth — Our Shared Home** — `u.c05.evs.eeev1.ch10`  
Unit 5: Our Amazing Planet · NCERT text: `eeev110.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 6 labs, 1 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 10.1 The blue planet and the globe — lab: `match`
- 10.2 Our address and where we live — lab: `sequence`
- 10.3 Story 1: The travelling birds — lab: `map`
- 10.4 Story 3: Chilli and the foods that travelled — lab: `map`, `sort`
- 10.5 Story 2: Yoga and India's gifts to the world — lab: `match`
- 10.6 Indian astronauts and looking at Earth from space — **no lab yet** (current reason: Stories of astronauts are told best through the reader, photos and a talk with a teacher.)

### English — Santoor (`eesa1`), 10 chapters

Lab templates already used in this subject's lab files: `grammar` (12), `reader` (6), `match` (6), `sequence` (6), `writing` (4), `words` (3), `sort` (3), `scenario` (1).

**1. Papa’s Spectacles** — `u.c05.english.eesa1.ch01`  
Unit 1: Let’s Have Fun · NCERT text: `eesa101.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 1.1 The poem and its new words — lab: `reader`
- 1.2 Words in groups, 'a pair of' and prepositions in a story — lab: `grammar`
- 1.3 Spelling correctly and the crossword — **no lab yet** (current reason: Spelling and crossword clues are short written practice that the page and the teacher give better than a lab.)
- 1.4 Let us Listen: words that sound alike — lab: `match`
- 1.5 Let us Write: turn the poem into a story — lab: `sequence`
- 1.6 Let us Do: matchstick and picture puzzles — **no lab yet** (current reason: These are paper-and-pencil visual puzzles done best with real matchsticks and the printed page.)

**2. Gone with the Scooter** — `u.c05.english.eesa1.ch02`  
Unit 1: Let’s Have Fun · NCERT text: `eesa102.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 2.1 The story: finding the ball and losing it again — lab: `sequence`
- 2.2 New words: dribble, boast, rustle, grab — lab: `match`
- 2.3 Adverbs of frequency and time — lab: `grammar`
- 2.4 Let us Write: a conversation and sentences — lab: `writing`
- 2.5 Word clues and puzzle — **no lab yet** (current reason: A clue puzzle is solved on the printed page; the clues are short and need no simulation.)
- 2.6 Road safety and helmets — **no lab yet** (current reason: A class discussion on road safety works better with the photo and the teacher than with a lab.)

**3. The Rainbow** — `u.c05.english.eesa1.ch03`  
Unit 2: My Colourful World · NCERT text: `eesa103.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 4 labs, 3 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 3.1 The poem 'The Rainbow': boats, bridges and the rainbow bridge — **no lab yet** (current reason: Reading the poem with the photos and reader gives the picture of the rainbow bridge better than a hands-on lab.)
- 3.2 Jumbled letters from the poem — **no lab yet** (current reason: A letter-jumble is a pencil puzzle with nine words; it is best kept as pencil practice.)
- 3.3 Rhyming words and rhythm — lab: `reader`
- 3.4 Reciting in a happy, an angry and a surprised voice — **no lab yet** (current reason: Voice and feeling are practised by speaking aloud with a partner, which a screen cannot judge.)
- 3.5 Compound words — lab: `words`
- 3.6 Words that are both nouns and verbs — lab: `grammar`
- 3.7 Let us Write: a paragraph about a journey — lab: `writing`

**4. The Wise Parrot** — `u.c05.english.eesa1.ch04`  
Unit 2: My Colourful World · NCERT text: `eesa104.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 4 labs, 3 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 4.1 The story 'The Wise Parrot' — lab: `sequence`
- 4.2 Characters and what they are like — lab: `reader`
- 4.3 Let us Listen and Let us Do: materials and drawings — **no lab yet** (current reason: Listening to the teacher and drawing ten objects is done on paper with real materials.)
- 4.4 Phrases in a paragraph (stepped out, came across, look after) — **no lab yet** (current reason: Filling phrases into a paragraph is a short written exercise; the phrases are best discussed with the teacher.)
- 4.5 Collective nouns: flight, swarm, pack, army — lab: `match`
- 4.6 Writing a paragraph with the materials — **no lab yet** (current reason: The paragraph is free writing about the child's own drawings, which the writing frames cannot predict.)
- 4.7 Present perfect tense — lab: `grammar`

**5. The Frog** — `u.c05.english.eesa1.ch05`  
Unit 3: Water · NCERT text: `eesa105.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 3 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 5.1 The poem: the frog's pond life, body and words — lab: `reader`, `sequence`
- 5.2 Words in the right order; and, but, because — lab: `grammar`
- 5.3 Tongue twisters and sound pairs (bet-bat, set-sat) — **no lab yet** (current reason: Tongue twisters and sound pairs are trained by speaking and listening aloud with a teacher, where a screen cannot judge the sound.)
- 5.4 Creating a Frog's World (draw, decorate with words, colour) — **no lab yet** (current reason: This is a drawing activity on paper in the child's own colours.)
- 5.5 Let us Write: a reply to Hopper the frog — lab: `writing`
- 5.6 Let us Do: hidden pictures and drawing a duck — **no lab yet** (current reason: Finding hidden pictures and following drawing steps are done on the printed page.)

**6. What a Tank!** — `u.c05.english.eesa1.ch06`  
Unit 3: Water · NCERT text: `eesa106.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 6.1 Water stores of India, from Ooranis to Punjab's overhead tanks — lab: `match`
- 6.2 Short forms (contractions) with an apostrophe — lab: `grammar`
- 6.3 Exclamatory sentences and feelings — lab: `grammar`
- 6.4 Animal families (lion, lioness, cub) — **no lab yet** (current reason: Pairs of animals and their young are learnt best from the pictures and the teacher's examples.)
- 6.5 Let us Speak: saving water — lab: `sort`
- 6.6 Let us Explore: designs of water tanks in your area — **no lab yet** (current reason: This is a field activity of looking at real tanks in the child's own area.)

**7. Gilli Danda** — `u.c05.english.eesa1.ch07`  
Unit 4: Ups and Downs · NCERT text: `eesa107.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 7.1 The poem and prefixes un- and re- — lab: `words`
- 7.2 Concrete and abstract nouns — lab: `sort`
- 7.3 Possessive pronouns — lab: `grammar`
- 7.4 Let us Speak: telling about a group game — **no lab yet** (current reason: Describing a game with rules is practised aloud in groups, where a screen cannot listen.)
- 7.5 Questions and word order — lab: `grammar`
- 7.6 Dictionary meanings and sentences — **no lab yet** (current reason: Dictionary work needs a real dictionary in the child's hand.)

**8. The Decision of the Panchayat** — `u.c05.english.eesa1.ch08`  
Unit 4: Ups and Downs · NCERT text: `eesa108.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 5 labs, 3 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 8.1 The story: the well, the water and the decision — lab: `sequence`, `reader`
- 8.2 New words: prospered, cunning, adamant, summon, apologise, wisdom — lab: `match`
- 8.3 Prepositions and arranging events in a story — **no lab yet** (current reason: Filling prepositions and ordering the events of Sam's walk are short worksheet items; the story order lab already practises sequencing.)
- 8.4 Let us Speak and discuss: a fair decision — lab: `scenario`
- 8.5 What happens next? Picture talk — **no lab yet** (current reason: Guessing a picture's next scene is a spoken group activity.)
- 8.6 Let us Write: a letter to a friend — lab: `writing`
- 8.7 The suffix -less (priceless) — **no lab yet** (current reason: One suffix with a few examples is explained well in the reader and on the page.)

**9. Vocation** — `u.c05.english.eesa1.ch09`  
Unit 5: Work is Worship · NCERT text: `eesa109.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 4 labs, 3 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 9.1 The poem 'Vocation' and its people — lab: `reader`
- 9.2 Words for tools and the people who use them — lab: `match`
- 9.3 Finding and fixing mistakes in sentences — lab: `grammar`
- 9.4 Let us Listen: making questions with the WH family — **no lab yet** (current reason: Group question-making is an oral class activity that works when books are closed.)
- 9.5 Let us Speak: the -tion sound — lab: `words`
- 9.6 Let us Speak: when I wanted to do many things — **no lab yet** (current reason: Telling a personal story is practised with a partner.)
- 9.7 Let us Explore: people on the way to school — **no lab yet** (current reason: This is an observation task on the child's own route, which a lab cannot replace.)

**10. Glass Bangles** — `u.c05.english.eesa1.ch10`  
Unit 5: Work is Worship · NCERT text: `eesa110.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 10.1 The story of Ravi and Ananya, and how bangles are made — lab: `sequence`
- 10.2 Traditional and modern designs — lab: `sort`
- 10.3 Words we link to a word (festivals, bangle, school) — **no lab yet** (current reason: Free word-association is open-ended and is best done in conversation.)
- 10.4 Capital letters and punctuation — lab: `grammar`
- 10.5 Past perfect tense: had + verb — lab: `grammar`
- 10.6 Let us Speak: a craft of your area — **no lab yet** (current reason: Describing a craft or product from one's own area needs the child's own knowledge and voice.)

### Hindi — Veena (`ehve1`), 19 chapters

Lab templates already used in this subject's lab files: `sequence` (13), `match` (12), `sort` (12), `reader` (10), `grammar` (4), `writing` (1), `words` (1).

**1. किरन** — `u.c05.hindi.ehve1.ch01`  
notes: Hosted count (12) = numbered lessons; blue unnumbered items are extra rows · NCERT text: `ehve101.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Poem: the sunbeam and the girl talk at dawn — lab: `reader`
- 2 Words with the same meaning (synonyms) — lab: `match`
- 3 Words with the opposite meaning (antonyms) — lab: `match`
- 4 Know more: how day and night happen — **no lab yet** (current reason: A torch and a ball in a dark room show day and night far better than a screen; the photo sequence and the reader carry it.)

**Unnumbered: पेड़ का जादू** — `u.c05.hindi.ehve1.x02`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 1 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 What a tree brings by itself — lab: `sort`
- 2 Think and talk: what can we do for trees — **no lab yet** (current reason: This is a talking-and-doing task for class and home; a photo scene and the reader give it better than a game.)
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**2. न्याय की कुर्सी** — `u.c05.hindi.ehve1.ch02`  
NCERT text: `ehve102.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Story: from a stone mound to the throne of Vikramaditya — lab: `sequence`
- 2 Language: punctuation marks (विराम चिह्न) — lab: `grammar`
- 3 Language: noun and adjective (संज्ञा और विशेषण) — lab: `grammar`
- 4 Honesty and fair judgement — **no lab yet** (current reason: Values are best discussed in class with the story and a photo scene; no game adds to it.)

**3. चाँद का कुरता** — `u.c05.hindi.ehve1.ch03`  
NCERT text: `ehve103.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Poem: why the Moon cannot get a fitting kurta — lab: `reader`
- 2 Know more: the Moon's changing shape — lab: `sequence`
- 3 Language: the word भर and its uses — lab: `match`
- 4 Language: words said twice (द्विरुक्त शब्द) — lab: `grammar`

**Unnumbered: जागो प्यारे** — `u.c05.hindi.ehve1.x05`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Poem: the morning wakes up the world — lab: `sequence`
- 2 New words of the poem — lab: `reader`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**4. साङ्केन** — `u.c05.hindi.ehve1.ch04`  
NCERT text: `ehve104.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Story: Vallari at the Sangken festival in Chaukham — lab: `sequence`
- 2 Festivals compared: Sangken and Holi — lab: `sort`
- 3 Language: one and many (वचन) — lab: `match`
- 4 Living in a new place and meeting new customs — **no lab yet** (current reason: A talking topic best carried by the story, photos and class sharing.)

**Unnumbered: होली आई, होली आई** — `u.c05.hindi.ehve1.x07`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Poem: what Holi brings to fields and lanes — lab: `sort`
- 2 Words of the poem — lab: `reader`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**5. सुंदरिया** — `u.c05.hindi.ehve1.ch05`  
NCERT text: `ehve105.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Story: Hirasingh, Sundariya and the seth — lab: `sequence`
- 2 Language: idioms (मुहावरे) — lab: `match`
- 3 Love between a farmer and his cow — **no lab yet** (current reason: A feeling best discussed after reading the story, with the photo scenes.)

**Unnumbered: हाथी और चींटी** — `u.c05.hindi.ehve1.x09`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Road habits: safe and unsafe — lab: `sort`
- 2 How to cross the road — lab: `sequence`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**6. चतुर चित्रकार** — `u.c05.hindi.ehve1.ch06`  
NCERT text: `ehve106.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Poem: how the painter outwitted the tiger — lab: `sequence`
- 2 Characters: the painter and the tiger — lab: `reader`
- 3 Language: idioms of the poem — lab: `match`
- 4 Language: coming and going verbs — lab: `sort`

**Unnumbered: दो मेंढकों की यात्रा** — `u.c05.hindi.ehve1.x11`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Japanese folk tale: the story in order — lab: `sequence`
- 2 The lesson of the tale — lab: `reader`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**7. मेरा बचपन** — `u.c05.hindi.ehve1.ch07`  
NCERT text: `ehve107.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Childhood memories: words from the piece — lab: `reader`
- 2 Language: noun and adjective — lab: `grammar`
- 3 First-aid box: what goes in — lab: `sort`
- 4 Ramlila, gulli-danda and the writer's village — **no lab yet** (current reason: A memory piece is enjoyed best through reading aloud, a photo scene and talking about our own childhood games.)

**8. काजीरंगा राष्ट्रीय उद्यान की यात्रा** — `u.c05.hindi.ehve1.ch08`  
NCERT text: `ehve108.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Writing a letter to friends from a trip — lab: `writing`
- 2 Who lives where in Kaziranga — lab: `sort`
- 3 Language: group words (समूह के नाम) — lab: `match`
- 4 Why the one-horned rhino needs our care — **no lab yet** (current reason: Conservation is best shown by photos and talk; a game would only repeat the facts.)

**Unnumbered: घूमो-देखो** — `u.c05.hindi.ehve1.x14`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Loktak Lake in Manipur and Coorg in Karnataka — lab: `sort`
- 2 Facts to match — lab: `match`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**9. न्याय** — `u.c05.hindi.ehve1.ch09`  
NCERT text: `ehve109.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 The play: scenes in order — lab: `sequence`
- 2 The characters of the play — lab: `reader`
- 3 Language: anusvar and chandrabindu — lab: `sort`
- 4 Language: idioms and sayings — lab: `match`

**10. तीन मछलियाँ** — `u.c05.hindi.ehve1.ch10`  
NCERT text: `ehve110.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 The three fish and their ways — lab: `reader`
- 2 The tale in order — lab: `sequence`
- 3 Which fish's way is it? — lab: `sort`
- 4 New words of the tale — lab: `reader`

**11. हमारे ये कलामंदिर** — `u.c05.hindi.ehve1.ch11`  
NCERT text: `ehve111.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Nisha's trip to Ajanta and Ellora — lab: `sequence`
- 2 Ajanta and Ellora compared — lab: `sort`
- 3 Language: words made of two words — lab: `words`
- 4 Language: meanings of lesson words — lab: `match`

**12. गंगा की कहानी** — `u.c05.hindi.ehve1.ch12`  
NCERT text: `ehve112.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 3 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 The Ganga's journey in order — lab: `sequence`
- 2 Places on the way and what happens there — lab: `match`
- 3 Keeping the Ganga clean — lab: `sort`

**Unnumbered: गगनयान** — `u.c05.hindi.ehve1.x19`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 What Gaganyaan is and what it will do — lab: `sequence`
- 2 Facts about Gaganyaan — lab: `match`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*
