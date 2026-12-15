# Class 6: every subject, every chapter

**Who / for whom / what:** Claude Code (build lead), 15 Dec 2026, for the writer AI building Class 6 and for Noor. It
lists every Class 6 chapter the repository's syllabus holds, with its starting topics and labs, and says how a Class 6
child learns, so each chapter is pitched right.
**How to work:** read `00_UNIVERSAL.md` and `01_LANGUAGE_HINGLISH.md` first. The chapter list below is generated from
`data/content/universal/syllabus/chapters.csv` (scope `core`) and the lab files in `labs/defs/c06/`; it is complete:
84 chapters in 6 subjects. Build to the **Middle band** (`00_UNIVERSAL.md` §4).

---

## 1. The Class 6 child

- **Age and stage:** about 11 to 12 years old, the first year of the Middle stage (NCF-SE 2023, Classes 6–8). For the
  first time the child has separate Science and Social Science books (Curiosity, Exploring Society) instead of EVS, and
  Sanskrit as a third language (Deepakam).
- **The real reader:** many still read below the label (`references/pedagogy.md`). Explain in plain words first
  (`explain.plain`), then give the exact book wording (`explain.board`), and define every term where it first appears.
- **What the books ask of them this year** (from the chapter titles in `chapters.csv`): Mathematics — patterns, lines
  and angles, number play, data, primes, perimeter and area, fractions, constructions, symmetry and negative numbers
  ("The Other Side of Zero"); Science — the living world, healthy eating, magnets, measuring length and motion,
  materials, temperature, states of water, separating mixtures, living creatures, nature's resources and space; Social
  Science — locating places, oceans and continents, landforms, timelines and sources, India's early civilisation and
  cultural roots, unity in diversity, family and community, grassroots democracy, the value of work and economic
  activities.
- **How they learn best:** pictorial → symbolic, returning to a picture for each new idea; a worked example with every
  step, then a faded "your turn"; inquiry labs with a scaffold (question, plan, data, claim).
- **Feelings:** a 4-of-5 gate with kind explanations and retry; no board exam talk (there is none in Class 6); a
  "thinking question" instead of exam tips.

## 2. Vocabulary level

- English: clear short paragraphs; one idea per sentence in `plain`; the exact term in `board`.
- **3–5 key terms per topic**, each with a gloss in both languages and shown in a diagram.
- Hindi mode: city Hinglish. Subject terms stay in English letters: angle, integer, prime number, perimeter,
  magnet, temperature, evaporation, latitude, democracy ("हर integer या तो positive है, negative या zero"); पंचायत
  stays पंचायत. Sanskrit being taught stays Sanskrit.

## 3. Labs and visuals that fit Class 6

| Subject | Lab templates that fit (`references/lab-library.md`) | Visuals that fit |
| --- | --- | --- |
| Mathematics | `shapes` (lines, angles, constructions, symmetry), `number-line` (integers), `fractions`, `pattern`, `data`, `code` (number play), `measure`, `art`, `solids` | angle arcs drawn true, a number line with negative jumps animated, perimeter traced around a plot, area by unit squares, constructions step by step with animated arcs, bar graphs to scale |
| Science | `particles` (states, separation), `beaker` (simple tests), `field` (magnets), `measure`, `motion`, `heat` (temperature), `plant`, `scope`, `eco`, `sky`, `earth`, `sort`, `sequence`, `scenario`, `data` | magnet field lines N → S, the water cycle and changes of state as particles, a thermometer scale, separation set-ups (sieving, filtering, evaporation) drawn as apparatus, the Sun, Moon and stars in the night sky |
| Social Science | `map`, `globe`, `earth`, `timeline`, `govern`, `society`, `economy`, `scenario`, `sort`, `match`, `sequence`, `data` | maps with a north arrow and scale bar (not a traced real map), latitude and longitude on a globe, landform cross-sections, a timeline, how a gram panchayat works as a flow, sectors of work |
| English | `reader`, `grammar`, `words`, `writing`, `sequence`, `match`, `sort` | story maps, character arcs, grammar trees, poem rhythm |
| Hindi | `reader`, `words`, `grammar`, `writing`, `sequence`, `match`, `sort`, `map` | story maps, कविता scenes, शब्द-परिवार, grammar trees |
| Sanskrit | `words`, `grammar`, `match`, `sort`, `sequence`, `reader`, `money` (त्वम् आपणं गच्छ) | वर्णमाला charts, word builders (धातु + प्रत्यय), picture-word cards |

Every NCERT activity of Science and Mathematics appears as an `activity` step (original words, safety note) or as a
lab (`reader/CONTRACT.md` §3). 3D only through `solids` and `sky`.

## 4. Build targets

| Per chapter | Target |
| --- | --- |
| Topics | the starting split below (4–10) |
| Per topic | the Middle steps (`00_UNIVERSAL.md` §4): retrieve first, worked + faded, misconception; 8 auto-marked items; 3–5 key terms; at least one animated full-topic diagram |
| Labs | a lab in at least 70% of topics (the lab files hold 317 labs for 418 topics; English has the most topics without one) |
| Chapter check | 20 items (decision D2), pass 0.7: about 12 `mcq`, 3–4 `case`, 3 `short`, 2 thinking questions (`00_UNIVERSAL.md` §4) |
| Subject order | Mathematics, Science, Social Science, English, Hindi, then Sanskrit (gap G4); one PR per subject |


### Summary

| Subject | Book (code) | Chapters | Topics in lab files | Labs | Topics with no lab yet | Main lab templates |
| --- | --- | --- | --- | --- | --- | --- |
| Mathematics | Ganita Prakash (`fegp1`) | 10 | 65 | 51 | 20 | `shapes`, `number-line`, `pattern`, `fractions`, `code`, `data`, `clock`, `art` |
| Science | Curiosity (`fecu1`) | 12 | 76 | 55 | 24 | `sort`, `particles`, `sequence`, `scenario`, `measure`, `plant`, `beaker`, `field` |
| Social Science | Exploring Society India and Beyond (`fees1`) | 14 | 57 | 53 | 11 | `sort`, `map`, `match`, `scenario`, `sequence`, `govern`, `globe`, `earth` |
| English | Poorvi (`fepr1`) | 16 | 87 | 48 | 39 | `reader`, `match`, `sort`, `grammar`, `writing`, `sequence` |
| Hindi | Malhar (`fhml1`) | 16 | 66 | 54 | 24 | `reader`, `match`, `sequence`, `sort`, `words`, `map`, `plant`, `writing` |
| Sanskrit | Deepakam (`fsde1`) | 16 | 67 | 56 | 15 | `match`, `sort`, `sequence`, `grammar`, `words`, `reader`, `money` |
| **All** | | **84** | **418** | **317** | **133** | |

## 5. Notes and known gaps for Class 6

- **Sanskrit is not yet a Class 6 subject in the Family app.** `src/lib/family/subjects.ts` gives Class 6 Mathematics,
  Science, Social Science, English and Hindi, and the catalog files hold no Class 6 Sanskrit rows, so a Sanskrit book
  would not appear (gap G4 in `README.md`). Build it last, after Claude Code confirms G4.
- **English (Poorvi, `fepr1`)**: NCERT hosts one file per unit, so the text of chapters 1–16 is in `fepr101.txt` to
  `fepr105.txt` by unit, not one file per chapter (`syllabus/README.md`). The work queue prints `fepr1NN.txt` paths
  that do not exist for chapters 6–16; use the unit file named below.
- **Hindi (Malhar, `fhml1`) has 3 reading-only items** (`.x02`, `.x04`, `.x16`, "पढ़ने के लिए"). The book tools do not
  show `.x` chapters yet (gap G3); build the 13 numbered lessons first. The Hindi PDF's text layer is broken: read the
  PDF pages.
- **Social Science** is one book with Geography, History, Political Science and Economics themes; keep neutral,
  constitutional language on religion and politics (`references/subject-playbooks.md`), and never one festival or
  one food as "Indian culture".
- No founder images exist for Class 6; use SVG scenes and open-licence photos.

---

## 6. Every chapter

### Mathematics — Ganita Prakash (`fegp1`), 10 chapters

Lab templates already used in this subject's lab files: `shapes` (17), `number-line` (11), `pattern` (7), `fractions` (6), `code` (4), `data` (4), `clock` (1), `art` (1).

**1. Patterns in Mathematics** — `u.c06.mathematics.fegp1.ch01`  
NCERT text: `fegp101.txt` · image rows planned: 7  
Starting topic split (6 in `labs/defs`; 7 labs, 1 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 1.1 What is Mathematics? Finding and explaining patterns — **no lab yet** (current reason: An opening idea about what mathematics is; a short reading with photos of patterns around us teaches it better than a lab.)
- 1.2 Patterns in numbers: key number sequences — lab: `pattern`, `pattern`
- 1.3 Visualising number sequences with dots and pictures — lab: `pattern`, `pattern`
- 1.4 Relations among number sequences — lab: `pattern`
- 1.5 Patterns in shapes: shape sequences — lab: `pattern`
- 1.6 Relation of shape sequences to number sequences — lab: `shapes`

**2. Lines and Angles** — `u.c06.mathematics.fegp1.ch02`  
NCERT text: `fegp102.txt` · image rows planned: 7  
Starting topic split (11 in `labs/defs`; 5 labs, 6 topic(s) with no lab yet) → build **11 topics, 88 check items**:
- 2.1 Point — **no lab yet** (current reason: A point is an exact position with no size; a close photo of a pencil dot and the reader teach it better than a lab.)
- 2.2 Line segment — **no lab yet** (current reason: Joining two points with a ruler is best practised on real paper; the reader shows how, and the angle labs use segments as arms.)
- 2.3 Line — **no lab yet** (current reason: That a line goes on for ever in both directions is shown best by the folded-paper crease photo and the reader.)
- 2.4 Ray — **no lab yet** (current reason: A ray (one starting point, going on for ever) is shown best by the torch-beam photo; the labs then use rays as the arms of angles.)
- 2.5 Angle: vertex and arms — **no lab yet** (current reason: Naming the vertex and arms is learnt from the reader’s photos of scissors and a clock; the rotating-arms lab of 2.7 then lets the child turn them.)
- 2.6 Comparing angles — **no lab yet** (current reason: Comparing by laying one angle over another is a tracing-paper activity shown by the photo sequence; comparing by measure is done in the 2.9 lab.)
- 2.7 Making rotating arms — lab: `shapes`
- 2.8 Special types of angles: right and straight — lab: `shapes`
- 2.9 Measuring angles with a protractor — lab: `shapes`
- 2.10 Drawing angles — lab: `shapes`
- 2.11 Types of angles and their measures — lab: `shapes`

**3. Number Play** — `u.c06.mathematics.fegp1.ch03`  
NCERT text: `fegp103.txt` · image rows planned: 6  
Starting topic split (12 in `labs/defs`; 5 labs, 7 topic(s) with no lab yet) → build **12 topics, 96 check items**:
- 3.1 Numbers can tell us things — **no lab yet** (current reason: A reasoning puzzle about children standing in a line; it is solved by thinking with the reader’s picture, not by moving anything.)
- 3.2 Supercells — **no lab yet** (current reason: Supercells are a table puzzle (a number bigger than its neighbours); the reader’s coloured grid teaches it and no template draws neighbour tables yet.)
- 3.3 Patterns of numbers on the number line — lab: `number-line`
- 3.4 Playing with digits — **no lab yet** (current reason: Digit-sum puzzles are pencil-and-paper reasoning, taught by the reader and its questions.)
- 3.5 Pretty palindromic patterns — **no lab yet** (current reason: Reverse-and-add needs digit reversal on paper; the reader’s worked examples teach it, and the clock lab of 3.7 shows palindromes.)
- 3.6 The magic number of Kaprekar — **no lab yet** (current reason: The Kaprekar routine rearranges digits and subtracts; it is done on paper with the reader, as no template rearranges digits yet.)
- 3.7 Clock and calendar numbers — lab: `clock`
- 3.8 Mental math — lab: `number-line`
- 3.9 Playing with number patterns — lab: `pattern`
- 3.10 An unsolved mystery: the Collatz conjecture — lab: `code`
- 3.11 Simple estimation — **no lab yet** (current reason: Estimating real counts (people in a ground, steps to school) is taught best with real photos and the reader’s questions.)
- 3.12 Games and winning strategies — **no lab yet** (current reason: Game 21 is played with a partner; no template plays the game yet, so the reader explains it for playing at home.)

**4. Data Handling and Presentation** — `u.c06.mathematics.fegp1.ch04`  
NCERT text: `fegp104.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 4.1 Collecting and organising data — lab: `data`
- 4.2 Pictographs — lab: `data`
- 4.3 Bar graphs — lab: `data`
- 4.4 Drawing a bar graph — lab: `data`
- 4.5 Artistic and aesthetic considerations — **no lab yet** (current reason: Judging how clear and attractive a chart is comes from comparing real infographic photos in the reader, not from a lab.)

**5. Prime Time** — `u.c06.mathematics.fegp1.ch05`  
NCERT text: `fegp105.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 5.1 Common multiples and common factors — lab: `number-line`
- 5.2 Prime numbers — lab: `code`
- 5.3 Co-prime numbers for safekeeping treasures — lab: `code`
- 5.4 Prime factorisation — lab: `code`
- 5.5 Divisibility tests — lab: `number-line`
- 5.6 Fun with numbers — **no lab yet** (current reason: Number puzzles to think about with a partner; the reader poses them and no lab adds to the reasoning.)

**6. Perimeter and Area** — `u.c06.mathematics.fegp1.ch06`  
NCERT text: `fegp106.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 6.1 Perimeter of rectangles, squares and other shapes — lab: `shapes`, `shapes`
- 6.2 Area: comparing and measuring with unit squares and tangram pieces — lab: `shapes`
- 6.3 Area of a triangle — lab: `shapes`
- *Add 1 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**7. Fractions** — `u.c06.mathematics.fegp1.ch07`  
NCERT text: `fegp107.txt` · image rows planned: 7  
Starting topic split (9 in `labs/defs`; 9 labs, 1 topic(s) with no lab yet) → build **9 topics, 72 check items**:
- 7.1 Fractional units and equal shares — lab: `fractions`
- 7.2 Fractional units as parts of a whole — lab: `fractions`
- 7.3 Measuring using fractional units — lab: `number-line`
- 7.4 Marking fraction lengths on the number line — lab: `number-line`
- 7.5 Mixed fractions — lab: `number-line`
- 7.6 Equivalent fractions and simplest form — lab: `fractions`
- 7.7 Comparing fractions — lab: `fractions`
- 7.8 Addition and subtraction of fractions — lab: `fractions`, `fractions`
- 7.9 A pinch of history — **no lab yet** (current reason: The story of how fractions were written in India is a reading with pictures; there is nothing to build or move.)

**8. Playing with Constructions** — `u.c06.mathematics.fegp1.ch08`  
NCERT text: `fegp108.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 8.1 Artwork with circles and a compass — lab: `shapes`
- 8.2 Squares and rectangles: their properties — lab: `shapes`
- 8.3 Constructing squares and rectangles — lab: `shapes`
- 8.4 An exploration in rectangles — **no lab yet** (current reason: An open puzzle about points inside a rectangle that needs paper, compass and trial; the reader guides it and no template sets up the puzzle yet.)
- 8.5 Exploring diagonals of rectangles and squares — lab: `shapes`
- 8.6 Points equidistant from two given points — lab: `shapes`

**9. Symmetry** — `u.c06.mathematics.fegp1.ch09`  
NCERT text: `fegp109.txt` · image rows planned: 6  
Starting topic split (2 in `labs/defs`; 3 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 9.1 Line of symmetry — lab: `shapes`, `art`
- 9.2 Rotational symmetry — lab: `shapes`
- *Add 2 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**10. The Other Side of Zero** — `u.c06.mathematics.fegp1.ch10`  
NCERT text: `fegp110.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 10.1 Bela’s building of fun: positive and negative numbers — lab: `number-line`, `number-line`
- 10.2 The token model: adding and subtracting integers — lab: `number-line`
- 10.3 Integers in other places: temperature, money, sea level — lab: `number-line`
- 10.4 Explorations with integers — **no lab yet** (current reason: Integer grid puzzles are solved by trial on paper; the reader sets them out and no template builds such grids yet.)
- 10.5 A pinch of history — **no lab yet** (current reason: How Indian mathematicians such as Brahmagupta gave rules for negative numbers is a story best told in the reader.)

### Science — Curiosity (`fecu1`), 12 chapters

Lab templates already used in this subject's lab files: `sort` (13), `particles` (7), `sequence` (5), `scenario` (5), `measure` (4), `plant` (3), `beaker` (3), `field` (3), `sky` (3), `eco` (2), `data` (2), `earth` (2), `match` (1), `motion` (1), `heat` (1).

**1. The Wonderful World of Science** — `u.c06.science.fecu1.ch01`  
NCERT text: `fecu101.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 2 labs, 3 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- what What is science: a way of thinking, observing and doing to understand the world — **no lab yet** (current reason: An opening idea best felt through the photo journey (mountains, ocean, sky) and the reader, not through a task.)
- journey What this book will explore: living world, food, water, materials, the sky — **no lab yet** (current reason: A map of the year ahead; each later chapter has its own labs.)
- sm The scientific method: observe, ask, guess, test, analyse — lab: `sequence`
- everyday Everyone can work like a scientist (cook, mechanic, electrician) — lab: `scenario`
- together Asking "why?" and working together with friends — **no lab yet** (current reason: A habit to build through the child's own questions and talk, not a single experiment.)

**2. Diversity in the Living World** — `u.c06.science.fecu1.ch02`  
NCERT text: `fecu102.txt` · image rows planned: 7  
Starting topic split (4 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 2.1 Diversity in plants and animals around us — **no lab yet** (current reason: A nature-walk photo set and the child's own record of plants and animals near home teach this best.)
- 2.2.1 How to group plants: herbs, shrubs, trees; leaf veins and roots — lab: `sort`, `plant`
- 2.2.2 How to group animals by their features — lab: `sort`
- 2.3 Plants and animals in different habitats; adaptations — lab: `eco`, `eco`

**3. Mindful Eating: A Path to a Healthy Body** — `u.c06.science.fecu1.ch03`  
NCERT text: `fecu103.txt` · image rows planned: 7  
Starting topic split (6 in `labs/defs`; 4 labs, 3 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 3.1 What do we eat: food in different regions, how cooking has changed — **no lab yet** (current reason: Best taught by a photo set of regional Indian meals and a family interview, not a single experiment.)
- 3.2 Components of food: nutrients, fibre, water; deficiency diseases — lab: `sort`
- 3.3 Testing food for starch, fats and proteins — lab: `beaker`, `beaker`
- 3.4 Balanced diet and mindful eating — lab: `scenario`
- 3.5 Millets: nutrition-rich cereals — **no lab yet** (current reason: Learnt by seeing and tasting real millets; the photo set of jowar, bajra and ragi with dishes does this better than a lab.)
- 3.6 Food miles: from farm to our plate — **no lab yet** (current reason: An idea about distance and local food best shown by a photo journey of one vegetable and talk at home.)

**4. Exploring Magnets** — `u.c06.science.fecu1.ch04`  
NCERT text: `fecu104.txt` · image rows planned: 7  
Starting topic split (5 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 4.1 Magnetic and non-magnetic materials — lab: `sort`
- 4.2 Poles of a magnet — lab: `field`
- 4.3 Finding directions: a freely suspended magnet and the compass — lab: `field`
- 4.4 Attraction and repulsion between magnets — lab: `field`
- 4.5 Fun with magnets: making a magnet, keeping magnets safe — **no lab yet** (current reason: Making a magnet by stroking an iron nail is best done for real; the photo sequence of the steps shows it.)

**5. Measurement of Length and Motion** — `u.c06.science.fecu1.ch05`  
NCERT text: `fecu105.txt` · image rows planned: 7  
Starting topic split (7 in `labs/defs`; 5 labs, 2 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 5.1 How do we measure? Body units such as hand-span, cubit and angul — lab: `measure`
- 5.2 Standard units: metre, centimetre, millimetre, kilometre — lab: `match`
- 5.3 Correct way of measuring length — lab: `measure`
- 5.4 Measuring the length of a curved line — **no lab yet** (current reason: Best done for real with a thread and a ruler on a curved line; the photo sequence shows how.)
- 5.5 Describing position from a reference point — **no lab yet** (current reason: Taught with the milestone photo and in the motion lab of 5.6, which uses a reference point.)
- 5.6 Moving things: motion is a change of position with time — lab: `motion`
- 5.7 Types of motion: linear, circular, periodic — lab: `sort`

**6. Materials Around Us** — `u.c06.science.fecu1.ch06`  
NCERT text: `fecu106.txt` · image rows planned: 7  
Starting topic split (9 in `labs/defs`; 5 labs, 4 topic(s) with no lab yet) → build **9 topics, 72 check items**:
- 6.1 Observing objects around us and what they are made of — **no lab yet** (current reason: Taught by a photo of an Indian kitchen full of objects and a hunt at home; the sorting lab of 6.2 then does the grouping.)
- 6.2 How to group materials — lab: `sort`
- 6.3.1 Appearance: lustrous and non-lustrous — lab: `sort`
- 6.3.2 Hard and soft materials — **no lab yet** (current reason: Hardness is felt by scratching and pressing real things; a screen cannot let a child feel it.)
- 6.3.3 Transparent, translucent and opaque materials — lab: `sort`
- 6.3.4 Soluble and insoluble materials — lab: `beaker`
- 6.3.5 How heavy or light: same space, different mass — **no lab yet** (current reason: Best done for real by lifting three cups of water, sand and pebbles; the photo sequence shows it.)
- 6.3.6 Space and volume — **no lab yet** (current reason: Pouring and measuring real water in a measuring cylinder teaches volume best; the photo shows the reading.)
- 6.4 What is matter? — lab: `sort`

**7. Temperature and its Measurement** — `u.c06.science.fecu1.ch07`  
NCERT text: `fecu107.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 5 labs, 0 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 7.1 Hot or cold? Our sense of touch is not reliable — lab: `scenario`
- 7.2 Temperature and the Celsius scale — lab: `heat`
- 7.3.1 Clinical thermometer and normal body temperature — lab: `measure`
- 7.3.2 Laboratory thermometer and how to use it — lab: `measure`
- 7.3.3 Air temperature: maximum and minimum of a day — lab: `data`

**8. A Journey through States of Water** — `u.c06.science.fecu1.ch08`  
NCERT text: `fecu108.txt` · image rows planned: 7  
Starting topic split (7 in `labs/defs`; 5 labs, 2 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 8.1 Water's disappearing act: evaporation — **no lab yet** (current reason: A puddle or wet cloth drying over hours is shown best by a real photo sequence and a home observation.)
- 8.2 Another mystery: drops on a cold glass (condensation) — lab: `scenario`
- 8.3 The three states of water — lab: `particles`
- 8.4 Changing the states of water — lab: `particles`
- 8.5 What makes water evaporate faster or slower — lab: `sort`
- 8.6 Cooling effect of evaporation — **no lab yet** (current reason: The cooling of a wet hand or a matka is felt on the skin; a real try with water does it better than a screen.)
- 8.7 How clouds give us rain: the water cycle — lab: `earth`

**9. Methods of Separation in Everyday Life** — `u.c06.science.fecu1.ch09`  
NCERT text: `fecu109.txt` · image rows planned: 7  
Starting topic split (9 in `labs/defs`; 6 labs, 3 topic(s) with no lab yet) → build **9 topics, 72 check items**:
- hand Handpicking — **no lab yet** (current reason: Picking stones from dal is done for real at home; the handpicking card in the "choose a method" lab covers the idea.)
- thresh Threshing and winnowing — **no lab yet** (current reason: A farm photo sequence shows threshing and winnowing better than a screen; winnowing is also in the "choose a method" lab.)
- sieve Sieving — lab: `particles`
- evap Evaporation: salt from sea water — lab: `particles`
- decant Sedimentation and decantation — lab: `particles`
- filter Filtration — lab: `particles`
- churn Churning: butter from curd — **no lab yet** (current reason: Churning is best seen in a short photo sequence of a mathni; it also appears in the "choose a method" lab.)
- magnet Magnetic separation — lab: `particles`
- choose Choosing the right method for a mixture — lab: `sort`

**10. Living Creatures: Exploring their Characteristics** — `u.c06.science.fecu1.ch10`  
NCERT text: `fecu110.txt` · image rows planned: 7  
Starting topic split (6 in `labs/defs`; 6 labs, 0 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 10.1 What sets the living apart from the non-living — lab: `sort`
- 10.2 Essential conditions for germination — lab: `plant`
- 10.3 Growth and movement in plants — lab: `plant`
- 10.4 Life cycle of a plant — lab: `sequence`
- 10.5.1 Life cycle of a mosquito — lab: `sequence`
- 10.5.2 Life cycle of a frog — lab: `sequence`

**11. Nature’s Treasures** — `u.c06.science.fecu1.ch11`  
NCERT text: `fecu111.txt` · image rows planned: 7  
Starting topic split (8 in `labs/defs`; 5 labs, 3 topic(s) with no lab yet) → build **8 topics, 64 check items**:
- 11.1 Air: a mixture of gases we cannot live without — lab: `data`
- 11.2 Water: a precious resource — lab: `scenario`
- 11.3 Energy from the Sun — **no lab yet** (current reason: Best shown by photos of solar cookers, solar panels and drying crops in the sun, and by feeling the warmth outdoors.)
- 11.4 Forests and what they give us — **no lab yet** (current reason: A forest is best experienced through a photo walk and a visit; a screen lab would not add to it.)
- 11.5 Soil, rocks and minerals — lab: `earth`
- 11.6 Fossil fuels: coal, petroleum, natural gas — lab: `sequence`
- 11.7 Renewable and non-renewable resources — lab: `sort`
- 11.8 Using resources wisely — **no lab yet** (current reason: A family survey of how resources are used at home, from the reader's checklist, teaches this best.)

**12. Beyond Earth** — `u.c06.science.fecu1.ch12`  
NCERT text: `fecu112.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 12.1 Stars and constellations — lab: `sky`
- 12.2 Night sky watching and light pollution — lab: `sky`
- 12.3 Our Solar System — lab: `sky`
- 12.4 The Milky Way galaxy — **no lab yet** (current reason: Best felt from a real photo of the Milky Way over a dark Indian sky; a lab would add little.)
- 12.5 The universe and India in space — **no lab yet** (current reason: A story of scale and space missions, told best by photos and the reader.)

### Social Science — Exploring Society India and Beyond (`fees1`), 14 chapters

Lab templates already used in this subject's lab files: `sort` (14), `map` (10), `match` (7), `scenario` (6), `sequence` (4), `govern` (3), `globe` (2), `earth` (2), `society` (2), `data` (1), `timeline` (1), `eco` (1).

**1. Locating Places on the Earth** — `u.c06.social_science.fees1.ch01`  
Theme A — India and the World: Land and the People · NCERT text: `fees101.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 0 Why Social Science? (introduction) — **no lab yet** (current reason: A talk about the five themes of the book; the class discussion and the reader teach it better than a lab.)
- 1.1 Globe, latitudes and longitudes — lab: `globe`
- 1.2 Map reading: parts of a map and scale — lab: `match`
- 1.3 Locating places and directions — lab: `globe`
- 1.4 Maps of the school playground and the locality — lab: `sequence`

**2. Oceans and Continents** — `u.c06.social_science.fees1.ch02`  
Theme A — India and the World: Land and the People · NCERT text: `fees102.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 2.1 Land and water on the Earth: the oceans — lab: `map`, `match`
- 2.2 Continents — lab: `map`
- 2.3 Water: salty and fresh, and the water crisis — lab: `sort`
- 2.4 Life in the oceans — **no lab yet** (current reason: Colourful sea life is best seen through the photographs and the reader; a lab would add nothing to them.)

**3. Landforms and Life** — `u.c06.social_science.fees1.ch03`  
Theme A — India and the World: Land and the People · NCERT text: `fees103.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 3.1 Mountains: how they form — lab: `earth`
- 3.2 Heights of mountains around the world — lab: `map`, `data`
- 3.3 Land and life: plains and mountains — lab: `sort`
- 3.4 Rivers, forests and the Ganga — lab: `map`
- 3.5 Mountain environments and people — **no lab yet** (current reason: The stories of climbers and mountain families are best read with photographs.)

**4. Timeline and Sources of History** — `u.c06.social_science.fees1.ch04`  
Theme B — Tapestry of the Past · NCERT text: `fees104.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 4.1 Measuring time: BCE and CE, and timelines — lab: `sequence`, `timeline`
- 4.2 Decades, centuries and millennia — lab: `sort`
- 4.3 Sources of history — lab: `sort`
- 4.4 Tapestry of the past: life on Earth over time — **no lab yet** (current reason: A long chart over millions of years is best read as a poster with photographs of fossils and early tools.)

**5. India, That Is Bharat** — `u.c06.social_science.fees1.ch05`  
Theme B — Tapestry of the Past · NCERT text: `fees105.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 5.1 The Indian subcontinent and its natural boundaries — lab: `map`
- 5.2 Rivers of India — lab: `map`, `map`
- 5.3 How the land was named: India and Bharat — lab: `match`
- 5.4 Regions of the map — **no lab yet** (current reason: The regional names are met best by exploring the map with the teacher; the map labelling labs above already cover the place names.)

**6. The Beginnings of Indian Civilisation** — `u.c06.social_science.fees1.ch06`  
Theme B — Tapestry of the Past · NCERT text: `fees106.txt` · image rows planned: 7  
Starting topic split (4 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 6.1 Characteristics of early civilisations — lab: `sort`
- 6.2 The Harappan Civilisation: where and when — lab: `map`
- 6.3 Harappan towns, trade and daily life — lab: `match`
- 6.4 Ways of knowing the past: interpretations and debate — lab: `scenario`

**7. India's Cultural Roots** — `u.c06.social_science.fees1.ch07`  
Theme C — Our Cultural Heritage and Knowledge Traditions · NCERT text: `fees107.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 7.1 The Vedas and the oral tradition — lab: `sequence`
- 7.2 Vedic society and choosing leaders — lab: `scenario`
- 7.3 Folk and classical traditions — lab: `sort`
- 7.4 Buddhism and Jainism; the Upanishads — lab: `match`
- 7.5 Stories that carry values — **no lab yet** (current reason: Stories are best heard and told; the reader and a class story-circle teach them better than a lab.)

**8. Unity in Diversity, or 'Many in the One'** — `u.c06.social_science.fees1.ch08`  
Theme C — Our Cultural Heritage and Knowledge Traditions · NCERT text: `fees108.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 8.1 Diversity of languages, food and clothes; unity — lab: `sort`
- 8.2 Land and weather shape how people live — lab: `map`
- 8.3 The sari as unity in diversity — lab: `sort`
- 8.4 Birthplaces of classmates and parents; ingredients at home — **no lab yet** (current reason: These are class surveys with real children and homes; they work best as a live class activity.)

**9. Family and Community** — `u.c06.social_science.fees1.ch09`  
Theme D — Governance and Democracy · NCERT text: `fees109.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 9.1 Types of families — lab: `sort`
- 9.2 Relationships and family members: the family tree — lab: `society`
- 9.3 Roles and responsibilities in the family — lab: `scenario`
- 9.4 Family and community — lab: `society`

**10. Grassroots Democracy — Part 1: Governance** — `u.c06.social_science.fees1.ch10`  
Theme D — Governance and Democracy · NCERT text: `fees110.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 10.1 What is governance? Rules and laws in communities — **no lab yet** (current reason: The idea of rules in a community is best met through the class discussion on Fig. 10.1 and the school's own rules.)
- 10.2 The three organs of government — lab: `govern`
- 10.3 Levels of government: Union, State and local — lab: `govern`
- 10.4 Digital crime and how government responds — lab: `scenario`
- 10.5 The motto of the Government of India — **no lab yet** (current reason: A single motto is understood by reading and talking about its meaning.)

**11. Grassroots Democracy — Part 2: Local Government in Rural Areas** — `u.c06.social_science.fees1.ch11`  
Theme D — Governance and Democracy · NCERT text: `fees111.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 11.1 Panchayati Raj: Gram Sabha, Gram Panchayat, Panchayat Samiti, Zila Parishad — lab: `govern`, `sort`
- 11.2 A visit to a village: leadership and fair decisions — lab: `scenario`
- 11.3 Women and transgender persons in local government — **no lab yet** (current reason: This is about fairness and reservation of seats; it is best discussed in class with the reader's stories.)
- 11.4 Villages working together for water — lab: `earth`

**12. Grassroots Democracy — Part 3: Local Government in Urban Areas** — `u.c06.social_science.fees1.ch12`  
Theme D — Governance and Democracy · NCERT text: `fees112.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 12.1 Urban local bodies: Council and Corporation — lab: `sort`, `sort`
- 12.2 Responsible citizens and city waste — lab: `eco`
- 12.3 Governance in cities: Kolkata, Chennai, Mumbai — lab: `map`
- *Add 1 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**13. The Value of Work** — `u.c06.social_science.fees1.ch13`  
Theme E — Economic Life Around Us · NCERT text: `fees113.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 13.1 Types of work; economic and non-economic activities — lab: `sort`
- 13.2 Payment in cash, in kind, and voluntary work — lab: `match`
- 13.3 Dignity of work — lab: `scenario`
- 13.4 Anu and Kabir's story — **no lab yet** (current reason: A story with a table is read and discussed; the sorting lab already uses its ideas.)

**14. Economic Activities Around Us** — `u.c06.social_science.fees1.ch14`  
Theme E — Economic Life Around Us · NCERT text: `fees114.txt` · image rows planned: 6  
Starting topic split (2 in `labs/defs`; 3 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 14.1 Classification of economic activities into sectors — lab: `sort`, `match`
- 14.2 Milk cooperatives: Amul and others — lab: `sequence`
- *Add 2 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

### English — Poorvi (`fepr1`), 16 chapters

Lab templates already used in this subject's lab files: `reader` (13), `match` (13), `sort` (9), `grammar` (6), `writing` (4), `sequence` (3).

**1. A Bottle of Dew** — `u.c06.english.fepr1.ch01`  
Unit 1: Fables and Folk Tales · notes: Unnumbered in contents; Hosted count (5) matches units; 16 unnumbered lessons listed in contents · NCERT text: `fepr101.txt (the whole of Unit 1)` · image rows planned: 7  
Starting topic split (6 in `labs/defs`; 3 labs, 3 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 1.1 Story words: potion, sage, dew, plantation, precious, wisdom — lab: `reader`
- 1.2 Order of events in the story — lab: `sequence`
- 1.3 Homophones: dew/due, son/sun, ate/eight, see/sea — lab: `match`
- 1.4 Connecting words (because, before, as soon as) — **no lab yet** (current reason: Sentence linking is best taught by speaking and writing about the child's own day, which the reader exercises already do)
- 1.5 Speaking: sounds of s (/s/ and /z/), tongue twister — **no lab yet** (current reason: Needs a teacher or recording to hear the sounds; the audio in the reader teaches it better than a game)
- 1.6 Writing: describe a banana, script of the story — **no lab yet** (current reason: Free writing and role play are done on paper and in class)

**2. The Raven and the Fox** — `u.c06.english.fepr1.ch02`  
Unit 1: Fables and Folk Tales · notes: Unnumbered in contents · NCERT text: `fepr101.txt (the whole of Unit 1)` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 2.1 The poem as a story with a beat: fox, raven and pride — lab: `reader`
- 2.2 Words and meanings: perched, morsel, seek, pride, eyed, limb, woods — lab: `match`
- 2.3 Rhyming words from each stanza — lab: `match`
- 2.4 Alliteration and opposites (perched/flew, foolish/wise) — **no lab yet** (current reason: Best met through reading aloud and the reader's own exercise on opposites and sounds)
- 2.5 Retell with a new ending; write as a conversation; stick puppets — **no lab yet** (current reason: Creative retelling, writing a dialogue and making puppets are done on paper and in class)

**3. Rama to the Rescue** — `u.c06.english.fepr1.ch03`  
Unit 1: Fables and Folk Tales · notes: Unnumbered in contents · NCERT text: `fepr101.txt (the whole of Unit 1)` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 3.1 The story in order: the thief, the plan and the kotwal — lab: `reader`
- 3.2 Contractions: I'm, it's, they're, we'll, don't — lab: `grammar`
- 3.3 Adverbs that tell how an action is done — lab: `grammar`
- 3.4 Interrogative and exclamatory sentences — lab: `grammar`
- 3.5 Present progressive tense (am/is/are + verb-ing) — **no lab yet** (current reason: Filling blanks from a picture works best on paper with the book's scene; the grammar lab on contractions already uses the same verb forms)
- 3.6 Listening to a safety announcement; speaking about home safety — **no lab yet** (current reason: Needs audio and pair talk with a partner)

**4. The Unlikely Best Friends** — `u.c06.english.fepr1.ch04`  
Unit 2: Friendship · notes: Unnumbered in contents · NCERT text: `fepr102.txt (the whole of Unit 2)` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 3 labs, 3 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 4.1 The story of the elephant and the dog, in order — lab: `sequence`
- 4.2 Opposites with un-, dis-, in-, mis- (word puzzle) — lab: `match`
- 4.3 Three forms of the past: simple, progressive, perfect — lab: `sort`
- 4.4 Neither...nor and either...or — **no lab yet** (current reason: Needs sentence writing about two real friends; the Let us write task in the book does it best)
- 4.5 Listening to the cow and leopard story; speaking about a friend — **no lab yet** (current reason: Needs audio and pair talk)
- 4.6 Jataka tales and elephants in Indian culture — **no lab yet** (current reason: A reading and class discussion topic)

**5. A Friend’s Prayer** — `u.c06.english.fepr1.ch05`  
Unit 2: Friendship · notes: Unnumbered in contents · NCERT text: `fepr102.txt (the whole of Unit 2)` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 2 labs, 3 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 5.1 The poem as a prayer for friends: words and meaning — lab: `reader`
- 5.2 Qualities of a good friend: loyal, helpful, kind, caring, honest — lab: `match`
- 5.3 Listening to two friends outdoors; role play of a walk and sharing tiffin — **no lab yet** (current reason: Needs audio and talking with a partner)
- 5.4 Write how your friendship began — **no lab yet** (current reason: A personal writing task, done on paper)
- 5.5 Quotations about friendship — **no lab yet** (current reason: A class discussion and poster task)

**6. The Chair** — `u.c06.english.fepr1.ch06`  
Unit 2: Friendship · notes: Unnumbered in contents · NCERT text: `fepr102.txt (the whole of Unit 2)` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 6.1 Characters of the story: Mario, his grandfather and the friends — lab: `reader`
- 6.2 Root words and suffixes (-ful, -ly, -ship, -ous) — lab: `match`
- 6.3 Adjectives that describe nouns — lab: `grammar`
- 6.4 Writing a letter or message to a friend — lab: `writing`
- 6.5 Friendship word search; words that mean friend — **no lab yet** (current reason: A word-grid is best done on the printed page)
- 6.6 Listening to Manu's talk; speaking about qualities of a friend; acrostic poem — **no lab yet** (current reason: Needs audio, talking in pairs and free writing)

**7. Neem Baba** — `u.c06.english.fepr1.ch07`  
Unit 3: Nurturing Nature · notes: Unnumbered in contents · NCERT text: `fepr103.txt (the whole of Unit 3)` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 3 labs, 3 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 7.1 What neem is and how its parts are used — lab: `match`
- 7.2 Compound words: open, closed and hyphenated — lab: `sort`
- 7.3 Personification: when a tree or the wind talks — lab: `sort`
- 7.4 Present and past forms of verbs (become/became, find/found) — **no lab yet** (current reason: Pairing verbs works as a quick reader exercise; the grammar of past forms is practised in the labs of the next chapters)
- 7.5 Listening to Peepal Baba; making a leaf card and speaking — **no lab yet** (current reason: Needs audio, real leaves and talking to the class)
- 7.6 Write a paragraph about a tree near you; names of neem in Indian languages — **no lab yet** (current reason: A personal writing and research task)

**8. What a Bird Thought** — `u.c06.english.fepr1.ch08`  
Unit 3: Nurturing Nature · notes: Unnumbered in contents · NCERT text: `fepr103.txt (the whole of Unit 3)` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 2 labs, 3 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 8.1 The bird's world grows: shell, nest, leaves and sky — lab: `reader`
- 8.2 Describing words (adjectives) for colour, shape, size and material — lab: `sort`
- 8.3 Rhyming words from the poem; completing a stanza — **no lab yet** (current reason: Making new rhymes is a free writing task, practised in the rhyme lab of A Bottle of Dew and The Raven and the Fox)
- 8.4 Listening to Paro the parrot; speaking as a bird — **no lab yet** (current reason: Needs audio and a speaking turn in class)
- 8.5 The world through a baby's or a fish's eyes (writing); homes made of different materials — **no lab yet** (current reason: Free writing and a home survey are done in the notebook)

**9. Spices that Heal Us** — `u.c06.english.fepr1.ch09`  
Unit 3: Nurturing Nature · notes: Unnumbered in contents · NCERT text: `fepr103.txt (the whole of Unit 3)` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 3 labs, 3 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 9.1 Spices in our kitchen and what they do for us — lab: `match`
- 9.2 Helping verbs (modals): may, should, can, must, need to, used to — lab: `match`
- 9.3 Writing a thank-you letter — lab: `writing`
- 9.4 Table of spices: part of the plant, colour, texture, taste — **no lab yet** (current reason: Smelling and feeling real spices at home works better than a screen)
- 9.5 Tulsi, the wonder herb: listening and fact sheet — **no lab yet** (current reason: Needs audio and a fact-sheet worksheet)
- 9.6 Riddles about spices; making a spicy headband and speaking — **no lab yet** (current reason: A craft and speaking task done in class)

**10. Change of Heart** — `u.c06.english.fepr1.ch10`  
Unit 4: Sports and Wellness · notes: Unnumbered in contents · NCERT text: `fepr104.txt (the whole of Unit 4)` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 3 labs, 3 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 10.1 How Prabhat's feelings change through the story — lab: `reader`
- 10.2 Past perfect tense: had plus the third form — lab: `grammar`
- 10.3 Writing a diary entry — lab: `writing`
- 10.4 Words hidden inside words (badminton, basketball) — **no lab yet** (current reason: A letter-puzzle best done on paper)
- 10.5 Listening to a sports announcement; saying please, thank you and sorry — **no lab yet** (current reason: Needs audio and role play with a partner)
- 10.6 Indian sportspersons: Deepika Kumari and Neeraj Chopra — **no lab yet** (current reason: A reading and research topic)

**11. The Winner** — `u.c06.english.fepr1.ch11`  
Unit 4: Sports and Wellness · notes: Unnumbered in contents · NCERT text: `fepr104.txt (the whole of Unit 4)` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 11.1 The poem's evening scene and who wins — lab: `reader`
- 11.2 Poet's tools: personification and repetition — lab: `sort`
- 11.3 Sports riddles — lab: `match`
- 11.4 Water bodies word web — **no lab yet** (current reason: A word web is best made on paper with the teacher)
- 11.5 Talk about after-school play — **no lab yet** (current reason: Speaking practice with a partner)

**12. Yoga—A Way of Life** — `u.c06.english.fepr1.ch12`  
Unit 4: Sports and Wellness · notes: Unnumbered in contents · NCERT text: `fepr104.txt (the whole of Unit 4)` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 3 labs, 3 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 12.1 What yoga is and how it helps body and mind — lab: `match`
- 12.2 Practice or practise; advice or advise — lab: `grammar`
- 12.3 Writing an article on yoga — lab: `writing`
- 12.4 Antakshari with yoga words; words from a letter grid — **no lab yet** (current reason: A group game played aloud in class)
- 12.5 Listening to a girl talk about yoga; sharing yoga thoughts — **no lab yet** (current reason: Needs audio and group talk)
- 12.6 International Yoga Day and the history of yoga — **no lab yet** (current reason: A reading and research topic)

**13. Hamara Bharat—Incredible India!** — `u.c06.english.fepr1.ch13`  
Unit 5: Culture and Tradition · notes: Unnumbered in contents · NCERT text: `fepr105.txt (the whole of Unit 5)` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 13.1 Key words of the passage: unity, diversity, inhabitants — lab: `reader`
- 13.2 Land, water and living things of Bharat — lab: `sort`
- 13.3 Answering questions on a short passage — **no lab yet** (current reason: Reading comprehension is built by reading the passage and answering in the notebook)
- *Add 1 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**14. The Kites** — `u.c06.english.fepr1.ch14`  
Unit 5: Culture and Tradition · notes: Unnumbered in contents · NCERT text: `fepr105.txt (the whole of Unit 5)` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 14.1 The poem: a child dreaming of riding a kite — lab: `reader`
- 14.2 Simile: comparing with like and as — lab: `sort`
- 14.3 Parts of a kite — lab: `match`
- 14.4 Words for how a kite moves — lab: `sort`
- 14.5 Alliteration, rhyme and the cinquain poem — **no lab yet** (current reason: Writing your own cinquain poem is a free writing task done on paper)
- 14.6 Listening to the kite festival talk; speaking and writing about a kite — **no lab yet** (current reason: Needs audio, speaking turns and free writing)

**15. Ila Sachani: Embroidering Dreams with her Feet** — `u.c06.english.fepr1.ch15`  
Unit 5: Culture and Tradition · notes: Unnumbered in contents · NCERT text: `fepr105.txt (the whole of Unit 5)` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 3 labs, 3 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 15.1 Ila Sachani's journey in order — lab: `sequence`
- 15.2 Words from the profile: challenge, determination, awestruck — lab: `reader`
- 15.3 Words of quantity (many, much, few, little, some) — lab: `sort`
- 15.4 Synonyms and antonyms (tiny/huge, quiet/noisy) — **no lab yet** (current reason: Unscrambling letters and finding opposites is best done in the notebook)
- 15.5 Listening to a talk on Kathiawar embroidery; asking yes/no questions — **no lab yet** (current reason: Needs audio and speaking with the right rising tone)
- 15.6 Making artwork from waste; embroidery in your area — **no lab yet** (current reason: A craft and home exploration task)

**16. National War Memorial** — `u.c06.english.fepr1.ch16`  
Unit 5: Culture and Tradition · notes: Unnumbered in contents · NCERT text: `fepr105.txt (the whole of Unit 5)` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 16.1 Words of respect: memorial, eternal, homage, sacrifice — lab: `reader`
- 16.2 Reciting a short verse in memory of soldiers — lab: `reader`
- 16.3 Army, Air Force, Navy and the eternal flame — lab: `match`
- 16.4 Visiting the memorial or its website — **no lab yet** (current reason: A real visit with family or school is the best way; a screen cannot match it)

### Hindi — Malhar (`fhml1`), 16 chapters

Lab templates already used in this subject's lab files: `reader` (15), `match` (13), `sequence` (10), `sort` (5), `words` (3), `map` (3), `plant` (3), `writing` (2), `grammar` (1).

**1. मातृभूमि (कविता)** — `u.c06.hindi.fhml1.ch01`  
notes: Author/source printed: सोहनलाल द्विवेदी; Hosted count (13) = numbered lessons; reading-only items are extra rows · NCERT text: `fhml101.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 1 Poem: the beauty and glory of the motherland — lab: `reader`, `match`
- 2 Words and meanings from the poem (मिलकर करें मिलान) — lab: `reader`
- 3 Making new words with भूमि (नए शब्द बनाइए) — lab: `words`
- 4 Joined sounds: हिमालय, विद्यालय (संधि) — lab: `words`
- 5 Discussing lines of the poem (पंक्तियों पर चर्चा) — **no lab yet** (current reason: Talking about what a line means is best done aloud with friends and the teacher.)
- 6 वंदे मातरम् and what it means (झरोखे से, साझी समझ) — **no lab yet** (current reason: This is best heard and sung together; a song needs voices, not a screen.)

**Unnumbered: पुष्प की अभिलाषा (पढ़ने के लिए)** — `u.c06.hindi.fhml1.x02`  
notes: Reading-only item (पढ़ने के लिए); unnumbered in contents; Author/source printed: माखनलाल चतुर्वेदी · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Poem (for reading): the flower's wish to serve the motherland — lab: `sort`
- 2 Hard words of the poem (अभिलाषा, वनमाली, पथ, वीर, शीश) — lab: `match`
- 3 Talking about quiet service to the country — **no lab yet** (current reason: A values talk is best held in a class or family circle, with each child's own examples.)
- *Add 1 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**2. गोल (संस्मरण)** — `u.c06.hindi.fhml1.ch02`  
notes: Author/source printed: मेजर ध्यानचंद · NCERT text: `fhml102.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 1 Memoir: the 1933 match and fair play — lab: `sequence`
- 2 Words from the memoir (मिलकर करें मिलान) — lab: `match`
- 3 Word pairs, शब्द-युग्म, and the योजक चिह्न — lab: `grammar`
- 4 Writing a sports news item (खेल-समाचार) — lab: `writing`
- 5 Discussing lines: fear of wrongdoers; team spirit — **no lab yet** (current reason: Talking about what the lines mean is best done aloud, with each child's own example.)
- 6 Features of a memoir (संस्मरण की रचना) — **no lab yet** (current reason: Making the list is a group discussion drawn from the text itself.)

**Unnumbered: एक दौड़ ऐसी भी (पढ़ने के लिए)** — `u.c06.hindi.fhml1.x04`  
notes: Reading-only item (पढ़ने के लिए); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Story (for reading): the race where everyone won — lab: `reader`, `sequence`
- 2 What does it mean to win? — **no lab yet** (current reason: This is a thought for the class to talk about; there is no single right answer to practise.)
- *Add 2 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**3. पहली बूँद (कविता)** — `u.c06.hindi.fhml1.ch03`  
notes: Author/source printed: गोपालकृष्ण कौल · NCERT text: `fhml103.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Poem: the first raindrop wakes the earth — lab: `reader`, `sequence`
- 2 The poet's comparisons (भावार्थ of underlined words) — lab: `match`
- 3 Let us make a rainbow (आइए इंद्रधनुष बनाएँ) — **no lab yet** (current reason: Painting a rainbow with real colours on paper is the activity itself.)
- 4 Discussing the lines of the poem — **no lab yet** (current reason: Talking about what the lines mean is best done aloud with friends and the teacher.)

**4. हार की जीत (कहानी)** — `u.c06.hindi.fhml1.ch04`  
notes: Author/source printed: सुदर्शन · NCERT text: `fhml104.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 1 Story events: Baba Bharti and Sultan — lab: `sequence`
- 2 Characters: Baba Bharti, Khadag Singh, Sultan — lab: `reader`
- 3 Reasons behind actions (चर्चा और लिखना) — lab: `match`
- 4 Baba Bharti's daily routine (लेखन पुस्तिका) — **no lab yet** (current reason: Writing the routine in the notebook is a personal writing task from the story.)
- 5 Discussing the lines and the title of the story — **no lab yet** (current reason: Talking about what the lines and the title mean is best done aloud in class.)

**5. रहीम के दोहे (दोहा)** — `u.c06.hindi.fhml1.ch05`  
notes: Author/source printed: अब्दुर्रहीम खानखाना · NCERT text: `fhml105.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Meaning of the couplets (मिलकर करें मिलान) — lab: `match`
- 2 Advice for living: what to do and not to do — lab: `sort`
- 3 Old words (तरुवर, सरवर, जिह्वा, कसौटी) — lab: `reader`
- 4 Discussing two couplets and writing their meaning (पंक्तियों पर चर्चा) — **no lab yet** (current reason: Writing the meaning in one's own words in the notebook is the exercise itself.)

**6. मेरी माँ (आत्मकथा)** — `u.c06.hindi.fhml1.ch06`  
notes: Author/source printed: रामप्रसाद ‘बिस्मिल’ · NCERT text: `fhml106.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Autobiography: the mother who learned and taught — lab: `sequence`, `match`
- 2 Writing a letter of thanks to a parent — lab: `writing`
- 3 Mother's order that no life should be harmed; discussing the lines — **no lab yet** (current reason: A values talk about the mother's advice is best held in class, with each child's own thoughts.)
- 4 What is an autobiography (आत्मकथा)? — **no lab yet** (current reason: The introduction to the writer and the form is for reading and discussion.)

**7. जलाते चलो (कविता)** — `u.c06.hindi.fhml1.ch07`  
notes: Author/source printed: द्वारिका प्रसाद ‘माहेश्वरी’ · NCERT text: `fhml107.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Poem: lamps against darkness (मेरी समझ से) — lab: `match`, `reader`
- 2 Words that join: दीपावली, सूर्योदय, सूर्यास्त (शब्दों से जुड़ी गतिविधि) — lab: `words`
- 3 Discussing lines of the poem; the electric lamp and स्नेह — **no lab yet** (current reason: Talking about what the lines mean is best done aloud with friends and the teacher.)
- *Add 1 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**8. सत्रिया और बिहु नृत्य (निबंध)** — `u.c06.hindi.fhml1.ch08`  
notes: Author/source printed: जया मेहता · NCERT text: `fhml108.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Essay: Angela's trip to Assam, Bihu and Sattriya — lab: `sort`, `sequence`, `map`
- 2 Words of the lesson (मिलकर करें मिलान) — lab: `reader`
- 3 Discussion: dances, festivals and our own state's culture — **no lab yet** (current reason: A discussion about our own region's dances and festivals is best held in class, with children sharing real examples.)
- 4 Writing about a dance or festival of one's area (लेखन) — **no lab yet** (current reason: Writing a personal description in the notebook is the exercise; a lab cannot know the child's own region.)

**9. मैया मैं नहिं माखन खायो (पद)** — `u.c06.hindi.fhml1.ch09`  
notes: Author/source printed: सूरदास · NCERT text: `fhml109.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Pad: Krishna's reasons and Yashoda's love (मेरी समझ से) — lab: `match`, `sequence`, `reader`
- 2 Braj words and meanings (मिलकर करें मिलान) — lab: `match`
- 3 Discussing two lines of the pad — **no lab yet** (current reason: Talking about what the lines mean is best done aloud, with the pad sung or recited.)
- 4 The end rhyme of lines in the pad (कविता की रचना) — **no lab yet** (current reason: Noticing end sounds works best by reading the lines aloud with a teacher.)

**10. परीक्षा (कहानी)** — `u.c06.hindi.fhml1.ch10`  
notes: Author/source printed: प्रेमचंद · NCERT text: `fhml110.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 1 Story: the test for the new Diwan — lab: `sequence`
- 2 Characters: Sujan Singh, Janakinath, the farmer — lab: `reader`
- 3 True worth and show (चर्चा और लिखना) — lab: `sort`
- 4 Sayings and phrases used by Premchand — lab: `match`
- 5 Discussing the lines on character and compassion (पंक्तियों पर चर्चा) — **no lab yet** (current reason: Talking about what the lines mean is best done aloud, with each child's own examples.)

**11. चेतक की वीरता (कविता)** — `u.c06.hindi.fhml1.ch11`  
notes: Author/source printed: श्यामनारायण पांडेय · NCERT text: `fhml111.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Poem: Chetak's bravery at the battle (मेरी समझ से) — lab: `reader`, `reader`
- 2 The poet's comparisons for Chetak — lab: `match`
- 3 Discussing two lines of the poem (पंक्तियों पर चर्चा) — **no lab yet** (current reason: Talking about what the lines mean is best done aloud, with the poem recited with force.)
- *Add 1 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**12. हिंद महासागर में छोटा-सा हिंदुस्तान (यात्रा वृत्तांत)** — `u.c06.hindi.fhml1.ch12`  
notes: Author/source printed: रामधारी सिंह ‘दिनकर’ · NCERT text: `fhml112.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 1 Travelogue: from Nairobi's park to Mauritius — lab: `sequence`, `map`
- 2 Mauritius, a little India: what is the same, what is different — lab: `sort`
- 3 Travel words (शब्दों से जुड़ी गतिविधि) — lab: `reader`
- 4 Why deer stand together; discussing the lines (पंक्तियों पर चर्चा) — **no lab yet** (current reason: Talking about the animals' instinct and the writer's feelings is best done aloud in class.)
- 5 Writing about a trip of one's own (लेखन) — **no lab yet** (current reason: Writing about a real trip of one's own is the exercise itself.)

**13. पेड़ की बात (निबंध)** — `u.c06.hindi.fhml1.ch13`  
notes: Author/source printed: जगदीशचंद्र बसु · NCERT text: `fhml113.txt` · image rows planned: 7  
Starting topic split (5 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 1 Seed to sprout; roots down and stems up; bending towards light — lab: `plant`, `sequence`
- 2 How plants eat: roots, leaves, air and light — lab: `plant`
- 3 Flowers, bees and seeds — lab: `plant`
- 4 Words of the essay (शब्दों से जुड़ी गतिविधि) — lab: `reader`
- 5 Dr Bose's idea that plants feel and live like us; discussing the lines — **no lab yet** (current reason: Talking about what a scientist's thoughts mean is best done aloud, with each child's own observation of plants.)

**Unnumbered: आओ बच्चो तुम्हें दिखाएँ झाँकी हिंदुस्तान की (पढ़ने के लिए)** — `u.c06.hindi.fhml1.x16`  
notes: Reading-only item (पढ़ने के लिए); unnumbered in contents; Author/source printed: कवि प्रदीप · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Song (for reading): a tour of India's places and heroes — lab: `map`, `match`
- 2 Words of the song (झाँकी, तिलक, बलिदान, हाट, ठाठ) — lab: `reader`
- 3 Singing the song together — **no lab yet** (current reason: A song is learnt by singing with the class and teacher; a screen cannot replace that.)
- *Add 1 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

### Sanskrit — Deepakam (`fsde1`), 16 chapters

Lab templates already used in this subject's lab files: `match` (23), `sort` (10), `sequence` (10), `grammar` (7), `words` (4), `reader` (1), `money` (1).

**1. वयं वर्णमालां पठामः** — `u.c06.sanskrit.fsde1.ch01`  
notes: Number and lesson label printed in Devanagari: १. प्रथमः पाठः · NCERT text: `fsde101.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 1.1 Vowels (स्वराः): short, long and joined — lab: `sort`
- 1.2 How the joined vowels (सन्ध्यक्षर) are made — lab: `match`
- 1.3 Consonants and the five groups (वर्ग) — lab: `sort`
- 1.4 Vowel signs on consonants (गुणिताक्षर) — lab: `words`
- 1.5 Semi-vowels in the place of vowels — lab: `words`
- 1.6 Naming pictures and family members — **no lab yet** (current reason: Saying the names of pictures, family members and teachers is spoken practice with the book and the class.)

**2. संयुक्त-व्यञ्जनानि** — `u.c06.sanskrit.fsde1.ch02`  
notes: Number and lesson label printed in Devanagari: २. द्वितीयः पाठः · NCERT text: `fsde102.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 2.1 How conjunct consonants are formed — lab: `match`
- 2.2 Reading words with conjuncts — lab: `words`
- 2.3 Splitting words into letters (वर्ण-वियोग) — lab: `sequence`
- 2.4 Project: letters of conjuncts from the lessons — **no lab yet** (current reason: The project is a paper chart the child makes from the book; a lab cannot replace the handwork.)

**3. एषः कः ? एषा का ? एतत् किम् ?** — `u.c06.sanskrit.fsde1.ch03`  
notes: Number and lesson label printed in Devanagari: ३. तृतीयः पाठः · NCERT text: `fsde103.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 3.1 Three genders — lab: `sort`
- 3.2 Singular, dual and plural — lab: `sort`
- 3.3 Verbs पठति, पठतः, पठन्ति in sentences — lab: `grammar`
- 3.4 Question and answer on who reads or writes — **no lab yet** (current reason: This is pair speaking practice with the dialogues in the book.)

**4. अहं च त्वं च** — `u.c06.sanskrit.fsde1.ch04`  
notes: Number and lesson label printed in Devanagari: ४. चतुर्थः पाठः · NCERT text: `fsde104.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 4.1 Self-introduction and jobs for him and her — lab: `grammar`, `match`
- 4.2 Pronouns for I, we, you — lab: `match`
- 4.3 The verb "to be" with each pronoun — lab: `grammar`
- 4.4 Writing म् as ं — lab: `sort`
- 4.5 The song अहं पठामि and the chart project — **no lab yet** (current reason: Singing the song and making the chart of pronoun forms are performance and handwork tasks.)

**5. संख्यागणना ननु सरला** — `u.c06.sanskrit.fsde1.ch05`  
notes: Number and lesson label printed in Devanagari: ५. पञ्चमः पाठः · NCERT text: `fsde105.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 5.1 Counting words 1 to 10 — lab: `match`, `sequence`
- 5.2 Counting things around us in the song — lab: `match`
- 5.3 Reading the attendance sheet — **no lab yet** (current reason: Counting the real class register aloud works better with classmates than on a screen.)
- *Add 1 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**6. अहं प्रातः उत्तिष्ठामि** — `u.c06.sanskrit.fsde1.ch06`  
notes: Number and lesson label printed in Devanagari: ६. षष्ठः पाठः · NCERT text: `fsde106.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 6.1 Daily routine in order — lab: `sequence`
- 6.2 Telling the time — lab: `match`
- 6.3 Verbs for what I do — lab: `match`
- 6.4 Writing my own routine and the clock chart — **no lab yet** (current reason: The routine chart with clock pictures is drawn on paper by the child.)

**7. शूराः वयं धीराः वयम्** — `u.c06.sanskrit.fsde1.ch07`  
notes: Number and lesson label printed in Devanagari: ७. सप्तमः पाठः · NCERT text: `fsde107.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 7.1 The song and who "we" are — lab: `reader`
- 7.2 Words of courage in the song — lab: `match`
- 7.3 Singing the song and answering in full sentences — **no lab yet** (current reason: Singing with the group and speaking full sentences is done aloud with the class.)
- *Add 1 more topic(s) (minimum 4 for the Middle band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill; for a subject chapter, split the longest topic by its NCERT sub-sections.*

**8. सः एव महान् चित्रकारः** — `u.c06.sanskrit.fsde1.ch08`  
notes: Number and lesson label printed in Devanagari: ८. अष्टमः पाठः · NCERT text: `fsde108.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 8.1 Names of colours (वर्णाः) — lab: `match`
- 8.2 Colours of birds, leaves and flowers — lab: `sort`
- 8.3 Saying the colour in a sentence — lab: `grammar`
- 8.4 Describing a garden picture — **no lab yet** (current reason: Describing a picture in spoken Sanskrit is best done with the class and the book picture.)

**9. अतिथिदेवो भव** — `u.c06.sanskrit.fsde1.ch09`  
notes: Number and lesson label printed in Devanagari: ९. नवमः पाठः · NCERT text: `fsde109.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 9.1 Radhika's story — lab: `sequence`
- 9.2 The kittens and their names — lab: `match`
- 9.3 The value: welcoming a guest — lab: `sort`
- 9.4 Role play of the dialogue — **no lab yet** (current reason: Role play of the grandmother-Radhika dialogue is done aloud in pairs.)

**10. बुद्धिः सर्वार्थसाधिका** — `u.c06.sanskrit.fsde1.ch10`  
notes: Number and lesson label printed in Devanagari: १०. दशमः पाठः · NCERT text: `fsde110.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 10.1 The story of the elephants and the hares — lab: `sequence`
- 10.2 Words of the story — lab: `match`
- 10.3 Verb forms in full sentences — lab: `grammar`
- 10.4 Answering questions in complete sentences — **no lab yet** (current reason: Answering orally and in notebooks in full sentences is the exercise itself.)

**11. यः जानाति सः पण्डितः** — `u.c06.sanskrit.fsde1.ch11`  
notes: Number and lesson label printed in Devanagari: ११. एकादशः पाठः · NCERT text: `fsde111.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 5 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 11.1 Riddles (प्रहेलिकाः) — lab: `match`, `words`
- 11.2 Teachers and students — lab: `match`
- 11.3 Authors and their works — lab: `match`
- 11.4 Saying "of" in sentences — lab: `grammar`

**12. त्वम् आपणं गच्छ** — `u.c06.sanskrit.fsde1.ch12`  
notes: Number and lesson label printed in Devanagari: १२. द्वादशः पाठः · NCERT text: `fsde112.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 12.1 Things we buy — lab: `match`
- 12.2 The market dialogue — lab: `sequence`, `match`
- 12.3 The bill and the change — lab: `money`
- 12.4 Orders and requests (लोट्) — lab: `sort`
- 12.5 Subhashitas in the lesson — **no lab yet** (current reason: Subhashitas are recited aloud with meaning, which a screen cannot replace.)

**13. पृथिव्यां त्रीणि रत्नानि** — `u.c06.sanskrit.fsde1.ch13`  
notes: Number and lesson label printed in Devanagari: १३. त्रयोदशः पाठः · NCERT text: `fsde113.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 13.1 Three gems of the earth — lab: `match`
- 13.2 What the subhashitas teach — lab: `match`
- 13.3 Six qualities for success — lab: `match`
- 13.4 Knowledge leads to happiness — lab: `sequence`
- 13.5 Reciting subhashitas and the project — **no lab yet** (current reason: Reciting with the right tone and doing the project are spoken and handwork tasks.)

**14. आलस्यं हि मनुष्याणां शरीरस्थः महान् रिपुः** — `u.c06.sanskrit.fsde1.ch14`  
notes: Number and lesson label printed in Devanagari: १४. चतुर्दशः पाठः · NCERT text: `fsde114.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 14.1 The story of the beggar and the rich man — lab: `sequence`
- 14.2 Words of the story — lab: `match`
- 14.3 Laziness and hard work — lab: `sort`
- 14.4 Acting out the dialogue and writing the moral — **no lab yet** (current reason: Acting out and writing the moral in one's own words is expressive work for the class.)

**15. माधवस्य प्रियम् अङ्गम्** — `u.c06.sanskrit.fsde1.ch15`  
notes: Number and lesson label printed in Devanagari: १५. पञ्चदशः पाठः · NCERT text: `fsde115.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 15.1 Body parts and what they do — lab: `match`
- 15.2 Saying "with the eyes, with the ears" — lab: `grammar`
- 15.3 Madhav's dream — lab: `sequence`
- 15.4 Home and school words — **no lab yet** (current reason: These everyday words are learned while reading the dialogue aloud; the body-part words are practised in the match lab.)

**16. वृक्षाः सत्पुरुषाः इव** — `u.c06.sanskrit.fsde1.ch16`  
notes: Number and lesson label printed in Devanagari: १६. षोडशः पाठः · NCERT text: `fsde116.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 16.1 What trees give and how we protect them — lab: `sort`
- 16.2 The worth of a tree — lab: `sequence`
- 16.3 Words of the lesson — lab: `match`
- 16.4 Reciting the subhashitas and the exhibition — **no lab yet** (current reason: Reciting with the right tone and putting up an exhibition are performance and group tasks.)
