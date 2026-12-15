# Class 4: every subject, every chapter

**Who / for whom / what:** Claude Code (build lead), 15 Dec 2026, for the writer AI building Class 4 and for Noor. It
lists every Class 4 chapter the repository's syllabus holds, with its starting topics and labs, and says how a Class 4
child learns, so each chapter is pitched right.
**How to work:** read `00_UNIVERSAL.md` and `01_LANGUAGE_HINGLISH.md` first. The chapter list below is generated from
`data/content/universal/syllabus/chapters.csv` (scope `core`) and the lab files in `labs/defs/c04/`; it is complete:
59 chapters in 4 subjects. Build to the **Preparatory band** (`00_UNIVERSAL.md` §4).

---

## 1. The Class 4 child

- **Age and stage:** about 9 to 10 years old, the Preparatory stage (NCF-SE 2023, ages 8–11; `reader/CONTRACT.md`
  Preparatory section).
- **The real reader:** many children in Class 4 read and calculate one to three years below the label
  (`references/pedagogy.md`, ASER 2024). Write the English at a Class 2–3 reading level; everything is also heard
  (audio is required for this band).
- **What the books ask of them this year** (from the chapter titles in `chapters.csv`): Mathematics moves to numbers in
  the thousands, length, weight and capacity with standard units, equal groups (multiplying and sharing), symmetry,
  clocks and calendars, simple data; EVS moves from the family to the neighbourhood, nature, food and health, how
  things work and are made, different regions of India and the sky; English and Hindi read stories and poems and build
  words, sentences, speaking and short writing.
- **How they learn best:** concrete → pictorial → abstract. First a real object or scene (a market, a bus ticket, a
  tiffin), then a picture, then the number or the word. One idea per screen; a short story or a puzzle as the hook.
- **Feelings:** no exam talk, no ranks, no locks that shame. A wrong answer is "here is the idea again" with an unlimited
  calm retry (gate 3 of 5).

## 2. Vocabulary level

- English sentences of **8–12 words**, one idea each; everyday words; a new word is used in a sentence the moment it
  appears.
- **2–4 key terms per topic** (the Class 3 chapters use 2), each with a short gloss in both languages and each shown in
  the topic's diagram.
- Hindi mode: city Hinglish (`01_LANGUAGE_HINGLISH.md`). Subject terms that are new this year stay in English
  letters (thousands, symmetry, capacity, data: "इस shape में symmetry है"); words children already say in Hindi
  stay Hindi (जोड़, घटाना, गुणा, भाग, पौधा, पत्ती).

## 3. Labs and visuals that fit Class 4

| Subject | Lab templates that fit (`references/lab-library.md`) | Visuals that fit |
| --- | --- | --- |
| Mathematics | `place-value`, `number-line`, `fractions`, `measure`, `money`, `clock`, `shapes`, `solids`, `pattern`, `data`, `sort`, `match`, `sequence`, `scenario`, `art` (symmetry) | base-ten blocks and abacus rows, number lines with hops, measuring tapes and scales drawn true to size, clock faces, symmetric rangoli, pictographs and bar charts drawn from computed counts |
| EVS | `plant`, `eco`, `sky`, `map`, `optics`, `forces`, `society`, `scenario`, `sort`, `match`, `sequence`, `money`, `clock` | neighbourhood scenes, a plant's parts, food plate, life cycles as loops, a simple map with a north arrow, day and night with the Sun |
| English | `reader`, `grammar`, `words`, `writing`, `sequence`, `match`, `sort` | story maps (who, where, problem, events, end), word families, sentence builders, picture-word cards |
| Hindi | `reader`, `words`, `grammar`, `writing`, `sequence`, `match`, `sort` | story maps, कविता scenes, शब्द-परिवार (word families), picture-word cards |

Labs are **predict → observe → explain**: the child says what will happen, does it, then hears why. Animated diagrams
show what moves (a seed growing, coins adding up, a clock hand turning). 3D appears only through the `solids` and `sky`
templates (`00_UNIVERSAL.md` §5.5).

## 4. Build targets

| Per chapter | Target |
| --- | --- |
| Topics | the starting split below (3–10); add topics to reach 3 where a chapter has fewer |
| Per topic | the Preparatory steps (`00_UNIVERSAL.md` §4), 8 check items, 2–4 key terms, at least one animated full-topic diagram |
| Labs | a lab in at least 70% of topics (the lab files already hold 186 labs for 239 topics) |
| Chapter check | 8–10 MCQ, pass 0.6 |
| Subject order | Mathematics, EVS, English, Hindi (`src/lib/family/subjects.ts` order); one PR per subject |


### Summary

| Subject | Book (code) | Chapters | Topics in lab files | Labs | Topics with no lab yet | Main lab templates |
| --- | --- | --- | --- | --- | --- | --- |
| Mathematics | Math-Mela (`demm1`) | 14 | 61 | 56 | 12 | `place-value`, `sort`, `clock`, `pattern`, `match`, `fractions`, `number-line`, `solids` |
| EVS (The World Around Us) | Our Wonderous World (`deev1`) | 10 | 65 | 49 | 19 | `match`, `sort`, `sequence`, `scenario`, `society`, `eco`, `sky`, `plant` |
| English | Santoor (`desa1`) | 12 | 50 | 36 | 20 | `grammar`, `sequence`, `reader`, `sort`, `match`, `writing` |
| Hindi | Veena (`dhve1`) | 23 | 63 | 45 | 18 | `match`, `sequence`, `sort`, `reader`, `grammar`, `writing` |
| **All** | | **59** | **239** | **186** | **69** | |

## 5. Notes and known gaps for Class 4

- **Hindi (Veena, `dhve1`) has 10 unnumbered items** (`.x01`, `.x03` …, printed in blue). The book tools do not show
  `.x` chapters yet (gap G3 in `README.md`) and the Class 3 Hindi book skipped its five. Build the 13 numbered lessons
  first; build the `.x` items only after Claude Code confirms G3 is fixed. Their starting topics are listed so nothing is
  lost.
- **The Hindi PDF's text layer is broken** (`data/content/universal/syllabus/README.md`): matras come out scrambled in
  `dhve1NN.txt`. Read the PDF pages for exact wording; never copy either.
- The EVS book's title is spelled "Our Wonderous World" in `books.csv`; NCERT's book is *Our Wondrous World*.
- No founder images exist for Class 4 (`labs/assets/c04/` is empty); use SVG scenes and open-licence photos.

---

## 6. Every chapter

### Mathematics — Math-Mela (`demm1`), 14 chapters

Lab templates already used in this subject's lab files: `place-value` (9), `sort` (7), `clock` (6), `pattern` (5), `match` (5), `fractions` (4), `number-line` (4), `solids` (3), `money` (3), `data` (3), `shapes` (2), `measure` (2), `scenario` (1), `sequence` (1), `art` (1).

**1. Shapes Around Us** — `u.c04.mathematics.demm1.ch01`  
NCERT text: `demm101.txt` · image rows planned: 7  
Starting topic split (4 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1.1 Prisms and pyramids: models of buildings from 3D shapes — lab: `solids`, `solids`
- 1.2 Sorting shapes — lab: `sort`
- 1.3 Acute and obtuse angles — lab: `shapes`
- 1.4 Making shapes with straws and clay — **no lab yet** (current reason: Building a straw-and-clay triangle and rectangle with your own hands, and feeling which one stays firm, teaches more than any screen can.)

**2. Hide and Seek** — `u.c04.mathematics.demm1.ch02`  
NCERT text: `demm102.txt` · image rows planned: 7  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 2.1 Where are you hiding? Top view, front view and side view — lab: `solids`
- 2.2 Bholu's grid and the treasure hunt — lab: `scenario`
- 2.3 Directions and steps: left, right, up and down — lab: `sequence`
- 2.4 A sight map of the school — **no lab yet** (current reason: A sight map is best drawn by walking the route in your own school and sketching it; a screen cannot replace what you see on the way.)

**3. Pattern Around Us** — `u.c04.mathematics.demm1.ch03`  
NCERT text: `demm103.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 3.1 Let us count: coconut trees, laddoos and trays — lab: `pattern`
- 3.2 Patterns with money — lab: `money`
- 3.3 Odd and even numbers — lab: `sort`, `pattern`

**4. Thousands Around Us** — `u.c04.mathematics.demm1.ch04`  
NCERT text: `demm104.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 4.1 Organising numbers: ones, tens and hundreds — lab: `place-value`
- 4.2 Reading and writing numbers up to 1000 and beyond — lab: `place-value`
- 4.3 Place value and the thousands: face value, zero as a place holder, comparing — lab: `place-value`, `place-value`, `place-value`
- 4.4 Facts about large structures: the Thousand Pillars Temple and the bronze bell — **no lab yet** (current reason: These facts are best read with the photos and the reader; they give numbers a meaning but there is nothing to move or test.)

**5. Sharing and Measuring** — `u.c04.mathematics.demm1.ch05`  
NCERT text: `demm105.txt` · image rows planned: 7  
Starting topic split (5 in `labs/defs`; 5 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 5.1 Parts and wholes: halves — lab: `fractions`
- 5.2 Quarters: cutting a whole into four equal parts — lab: `fractions`
- 5.3 Many ways to make halves and quarters — **no lab yet** (current reason: Folding paper in different ways and seeing that every half covers the same amount is learnt best with real paper and scissors in your hands.)
- 5.4 Equal sharing: dhokla and dosa — lab: `sort`
- 5.5 Comparing halves and quarters — lab: `fractions`, `fractions`

**6. Measuring Length** — `u.c04.mathematics.demm1.ch06`  
NCERT text: `demm106.txt` · image rows planned: 7  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 6.1 Walk, jump and crawl on 1 m, 5 m and 10 m lines — **no lab yet** (current reason: This is a playground activity: marking the lines, then walking, jumping and crawling along them, cannot be done on a screen.)
- 6.2 Estimating lengths and why we need a standard unit — lab: `measure`
- 6.3 Centimetre and metre: 1 metre is 100 centimetres — lab: `number-line`
- 6.4 Measuring small things with a ruler — lab: `number-line`
- 6.5 Length of a jump — **no lab yet** (current reason: A jump is measured on the ground after your own jump with a real tape; there is nothing to move on the screen.)

**7. The Cleanest Village** — `u.c04.mathematics.demm1.ch07`  
NCERT text: `demm107.txt` · image rows planned: 7  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 7.1 A school trip: departure 7 am, arrival 4 pm — lab: `clock`
- 7.2 Sapan Dada's cart: cost for 1 kg and the bill — lab: `money`
- 7.3 Money and change in the shop — lab: `money`
- 7.4 A clean village: talking about waste at home — **no lab yet** (current reason: Talking about waste and cleanliness at home and school builds good habits through discussion; it needs no lab.)

**8. Weigh it, Pour it** — `u.c04.mathematics.demm1.ch08`  
NCERT text: `demm108.txt` · image rows planned: 7  
Starting topic split (4 in `labs/defs`; 5 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 8.1 Estimating and weighing fruits and vegetables — lab: `measure`
- 8.2 Kilograms and grams: packets of 500 g, 250 g and 100 g — lab: `match`
- 8.3 Litres and millilitres: how much does a container hold? — lab: `number-line`, `match`
- 8.4 Which things do we weigh and which do we pour? — lab: `sort`

**9. Equal Groups** — `u.c04.mathematics.demm1.ch09`  
NCERT text: `demm109.txt` · image rows planned: 7  
Starting topic split (4 in `labs/defs`; 4 labs, 0 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 9.1 Animal jumps: multiples of 3, 4, 6 and 8 — lab: `number-line`
- 9.2 Equal groups: cupcake boxes and tempo wheels — lab: `match`
- 9.3 Common multiples: where two animals meet — lab: `sort`
- 9.4 The doubling magic — lab: `pattern`

**10. Elephants,Tigers, and Leopards** — `u.c04.mathematics.demm1.ch10`  
NCERT text: `demm110.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 10.1 The NIM game for two players — **no lab yet** (current reason: NIM is a two-player game played with real counters or stones; the thinking grows from playing against a friend face to face.)
- 10.2 The addition chart and reverse-and-add — lab: `pattern`
- 10.3 Place value in thousands: 10 tens make 1 hundred — lab: `place-value`
- 10.4 Counting animals in a park: adding with regrouping — lab: `place-value`
- 10.5 Taking away with regrouping — lab: `place-value`

**11. Fun with Symmetry** — `u.c04.mathematics.demm1.ch11`  
NCERT text: `demm111.txt` · image rows planned: 7  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 11.1 Ink design: blot and fold, the line of symmetry — lab: `shapes`
- 11.2 Symmetry in letters and shapes — lab: `sort`
- 11.3 Folding paper and the mirror line — lab: `art`
- 11.4 Tiling: no gaps and no overlaps — **no lab yet** (current reason: Tiling is understood best by cutting paper tiles and fitting them on a table or a wall; a screen cannot give the feel of gaps and overlaps.)
- 11.5 Symmetric four-digit numbers — **no lab yet** (current reason: Finding numbers whose mirror image is the same is a pencil, paper and small mirror puzzle that children enjoy more on paper.)

**12. Ticking Clocks and Turning Calendar** — `u.c04.mathematics.demm1.ch12`  
NCERT text: `demm112.txt` · image rows planned: 7  
Starting topic split (5 in `labs/defs`; 6 labs, 0 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 12.1 Leap years: the extra day on 29 February — lab: `clock`
- 12.2 Chotu's birthday: days in the months — lab: `sort`
- 12.3 Which day of the week is a date? — lab: `clock`
- 12.4 Reading clocks: 12-hour and 24-hour time — lab: `clock`, `clock`
- 12.5 A daily routine in clock times — lab: `clock`

**13. The Transport Museum** — `u.c04.mathematics.demm1.ch13`  
NCERT text: `demm113.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 13.1 Mystery matrix: multiplication facts — lab: `match`
- 13.2 Times-10: multiplying by 10 — lab: `place-value`
- 13.3 Constructing tables: the table of 6 — lab: `pattern`
- 13.4 Splitting an arrangement into 10 and a few more — lab: `match`
- 13.5 People in tempo travellers — **no lab yet** (current reason: This is a word problem set in a museum story; the splitting idea is practised in the split-the-tens lab and the rest is solved on paper.)

**14. Data Handling** — `u.c04.mathematics.demm1.ch14`  
NCERT text: `demm114.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 14.1 Which subject do we like the most? Asking a good question — **no lab yet** (current reason: Choosing a good survey question is a talk with your class and your teacher; it is done by asking real friends, not on a screen.)
- 14.2 Recording answers: from a list of letters to tally marks and a graph — lab: `data`
- 14.3 Reading a bar graph: Anjali and the golas — lab: `data`
- 14.4 Pictographs: chess and cricket — lab: `data`

### EVS (The World Around Us) — Our Wonderous World (`deev1`), 10 chapters

Lab templates already used in this subject's lab files: `match` (13), `sort` (8), `sequence` (6), `scenario` (5), `society` (3), `eco` (3), `sky` (3), `plant` (2), `money` (1), `art` (1), `clock` (1), `forces` (1), `map` (1), `optics` (1).

**1. Living Together** — `u.c04.evs.deev1.ch01`  
Unit 1: Our Community · NCERT text: `deev101.txt` · image rows planned: 7  
Starting topic split (5 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 1.1 A tour around my village: people and places that depend on each other — lab: `society`
- 1.2 Van Mahotsav: planning and planting together — lab: `sequence`
- 1.3 Helping hands and the community bridge — lab: `scenario`
- 1.4 Our school, our team — lab: `match`
- 1.5 Sharing a meal and festivals of togetherness (Magh Bihu, Khetala) — **no lab yet** (current reason: A shared feast and a festival are best met through photographs and the reader; the bridge and Van Mahotsav labs already practise sharing work.)

**2. Exploring Our Neighbourhood** — `u.c04.evs.deev1.ch02`  
Unit 1: Our Community · NCERT text: `deev102.txt` · image rows planned: 6  
Starting topic split (6 in `labs/defs`; 5 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 2.1 Communication then and now: letters, telegram, telephone, mobile and internet — lab: `society`, `sequence`
- 2.2 Transport on the way: bus, e-rickshaw, metro and flyovers — **no lab yet** (current reason: Best seen in photographs of the bus, e-rickshaw, metro and flyover and discussed with elders; the trade-off with trees and animals is a conversation.)
- 2.3 Interview with elders: travel and communication in earlier times — **no lab yet** (current reason: An interview with a real family member teaches this better than any lab.)
- 2.4 Public places that serve us: hospital, bank, post office, police, library — lab: `society`
- 2.5 Saving money, banks and ATMs — lab: `money`
- 2.6 Directions and drawing a simple map — lab: `match`

**3. Nature Trail** — `u.c04.evs.deev1.ch03`  
Unit 2: Life Around Us · NCERT text: `deev103.txt` · image rows planned: 7  
Starting topic split (7 in `labs/defs`; 5 labs, 2 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 3.1 Safety rules for a nature trail: do's and don'ts — lab: `sort`
- 3.2 Animals in the forest, in water and tiny animals (insects) — lab: `sort`
- 3.3 Footprints of animals at a pond — **no lab yet** (current reason: Footprints are best understood from real photographs and by pressing a hand or a toy in soft mud.)
- 3.4 Birds: beaks, claws and food — lab: `match`
- 3.5 Leaves and plants — lab: `plant`
- 3.6 Bird diary — **no lab yet** (current reason: A diary is a personal outdoor activity with a real bird; no screen can replace watching one.)
- 3.7 The web of life: how living things depend on each other — lab: `eco`

**4. Growing up with Nature** — `u.c04.evs.deev1.ch04`  
Unit 2: Life Around Us · NCERT text: `deev104.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 4 labs, 3 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 4.1 A journey through the forest and local names of flowers (Palash, Kesuda) — **no lab yet** (current reason: Local names change from place to place. The reader and the child's own list of flowers teach this better than a lab.)
- 4.2 Gond art and natural colours — lab: `art`
- 4.3 Preparing a natural dye — lab: `sequence`
- 4.4 Traditional houses and storing grains — lab: `match`
- 4.5 Herbal plants and the first-aid box — **no lab yet** (current reason: Tulsi, ajwain and neem are best learnt from real plants and from stories told by elders at home.)
- 4.6 Sacred groves, festivals and respect for plants and animals — **no lab yet** (current reason: Festivals and sacred groves are best met through photographs, songs and the reader.)
- 4.7 Caring for nature and using it wisely — lab: `sort`

**5. Food for Health** — `u.c04.evs.deev1.ch05`  
Unit 3: Health and Well-being · NCERT text: `deev105.txt` · image rows planned: 6  
Starting topic split (7 in `labs/defs`; 5 labs, 2 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 5.1 Mystery Masala: the six tastes — lab: `match`
- 5.2 A stall of super food: millets — **no lab yet** (current reason: Millets are best met by seeing, touching and tasting real jowar, bajra and ragi; the reader and a home activity do this.)
- 5.3 How food helps us: food groups — lab: `sort`
- 5.4 A balanced food plate and water for health — lab: `scenario`
- 5.5 Say no to junk food — lab: `sort`
- 5.6 Different methods of cooking — lab: `match`
- 5.7 Food diary, food labels and regional thalis — **no lab yet** (current reason: A diary, a real food label and a regional thali are personal and best done with real things at home.)

**6. Happy and Healthy Living** — `u.c04.evs.deev1.ch06`  
Unit 3: Health and Well-being · NCERT text: `deev106.txt` · image rows planned: 7  
Starting topic split (7 in `labs/defs`; 6 labs, 2 topic(s) with no lab yet) → build **7 topics, 56 check items**:
- 6.1 The journey of a grain from farm to plate — lab: `sequence`, `plant`
- 6.2 Festivals of gratitude for food (Makar Sankranti, Akshay Tritiya, Onam, Lohri) — **no lab yet** (current reason: Festivals are best met through photographs, songs and the reader; the grain journey already builds the same gratitude.)
- 6.3 Mindful eating — lab: `sequence`
- 6.4 Valuing food — lab: `scenario`
- 6.5 Games, exercise and yoga — **no lab yet** (current reason: Games and yoga are for the playground and the mat; pictures and a teacher teach them best.)
- 6.6 Sleeping well — lab: `clock`
- 6.7 Feeling safe: safe and unsafe touch — lab: `scenario`

**7. How Things Work** — `u.c04.evs.deev1.ch07`  
Unit 4: Things Around Us · NCERT text: `deev107.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 4 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 7.1 Spinning things: coin, bangle, spinners and why they wobble — lab: `match`
- 7.2 Spinning in daily life: charkha, potter's wheel, fan and lattu — lab: `match`
- 7.3 Floating and sinking: material, weight and shape — lab: `forces`, `sort`
- 7.4 Making and testing boats — **no lab yet** (current reason: Building a boat from sticks, clay and card is a hands-on craft with real materials at home or school, and the strengths and weaknesses are judged in a group.)

**8. How Things are Made** — `u.c04.evs.deev1.ch08`  
Unit 4: Things Around Us · NCERT text: `deev108.txt` · image rows planned: 7  
Starting topic split (6 in `labs/defs`; 4 labs, 2 topic(s) with no lab yet) → build **6 topics, 48 check items**:
- 8.1 How paper is made, and making recycled paper — lab: `sequence`
- 8.2 Natural colour experiment — lab: `match`
- 8.3 A special gift: greeting cards and paper masks — **no lab yet** (current reason: Making a card or mask is a craft done with real paper, scissors and glue; there is nothing to simulate.)
- 8.4 Different types of paper and their uses (including Braille paper) — lab: `match`
- 8.5 Making responsible choices: the 5Rs — lab: `sort`
- 8.6 Let us get creative with paper — **no lab yet** (current reason: Creative paper toys are made by hand with old newspapers and are best learned from a short video or a teacher's demonstration.)

**9. Different Lands, Different Lives** — `u.c04.evs.deev1.ch09`  
Unit 5: Our Environment · NCERT text: `deev109.txt` · image rows planned: 7  
Starting topic split (8 in `labs/defs`; 6 labs, 2 topic(s) with no lab yet) → build **8 topics, 64 check items**:
- 9.1 Four kinds of land: desert, seashore, plains and mountains — lab: `sort`
- 9.2 In the land of endless sand: desert life — lab: `eco`
- 9.3 On the seashore with Chandni — lab: `eco`
- 9.4 Where these places are on the map — lab: `map`
- 9.5 Food, festivals and dances of different regions — lab: `match`
- 9.6 Living with challenges: cyclones on the coast — lab: `scenario`
- 9.7 The Golden Temple and langar sewa — **no lab yet** (current reason: Langar is a community meal best understood through photographs and the reader; the sharing idea is already practised in Chapter 1.)
- 9.8 Masks, folk music and crafts — **no lab yet** (current reason: Making a mask or decorating items is a craft done by hand, and folk music is best heard rather than simulated.)

**10. Our Sky** — `u.c04.evs.deev1.ch10`  
Unit 5: Our Environment · NCERT text: `deev110.txt` · image rows planned: 7  
Starting topic split (8 in `labs/defs`; 6 labs, 2 topic(s) with no lab yet) → build **8 topics, 64 check items**:
- 10.1 Pictures of the sky: morning, afternoon and night, and the changing Sun — lab: `sky`
- 10.2 Shadows: how a torch and a stick make a shadow — lab: `optics`
- 10.3 Shadows through the day: morning, noon and evening — lab: `match`
- 10.4 Ancient sundials: Jantar Mantar and the Samrat Yantra — **no lab yet** (current reason: The Samrat Yantra is best appreciated through photographs and the reader; the shadow labs explain its idea.)
- 10.5 Night sky: stars and patterns — lab: `sky`
- 10.6 The Moon's changing shapes — lab: `sky`
- 10.7 The Moon and Sun in our festivals — lab: `match`
- 10.8 India's Chandrayaan mission — **no lab yet** (current reason: A mission to the Moon is best told through the story and photographs in the reader.)

### English — Santoor (`desa1`), 12 chapters

Lab templates already used in this subject's lab files: `grammar` (9), `sequence` (7), `reader` (7), `sort` (7), `match` (4), `writing` (2).

**1. Together We Can** — `u.c04.english.desa1.ch01`  
Unit 1: My Land · NCERT text: `desa101.txt` · image rows planned: 6  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 1.1 Poem on togetherness — **no lab yet** (current reason: A poem is best recited aloud together; the app reads it on the lesson page.)
- 1.2 Group words (collective nouns) — lab: `match`
- 1.3 Place words: near, behind, between, in front of — lab: `grammar`
- 1.4 Talking about the future with 'will' — lab: `grammar`
- 1.5 Make a symbol of togetherness — **no lab yet** (current reason: A paper-cutting craft; doing it with scissors and paper teaches best.)

**2. The Tinkling Bells** — `u.c04.english.desa1.ch02`  
Unit 1: My Land · NCERT text: `desa102.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 2.1 Story: Chinna and the tinkling bells — lab: `sequence`, `reader`
- 2.2 Comparing: -er and -est — lab: `grammar`
- 2.3 Values words and word search — **no lab yet** (current reason: A word-search puzzle is best done on paper with a pencil.)

**3. Be Smart, Be Safe** — `u.c04.english.desa1.ch03`  
Unit 1: My Land · NCERT text: `desa103.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 3.1 Road safety rules — lab: `sort`, `sequence`
- 3.2 New words and road signs — **no lab yet** (current reason: Road signs are best learned from clear photos of real signs.)
- 3.3 Countable and uncountable nouns — lab: `sort`
- 3.4 Letter to the traffic police — **no lab yet** (current reason: A letter is written in the notebook and checked with the teacher.)

**4. One Thing at a Time** — `u.c04.english.desa1.ch04`  
Unit 2: My Beautiful World · NCERT text: `desa104.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 4.1 Poem: work while you work — lab: `reader`
- 4.2 Present actions with is/are + -ing — lab: `grammar`
- 4.3 Silent l and listening — **no lab yet** (current reason: Sounds are best learned by listening to the teacher read aloud.)
- 4.4 My routine and a.m./p.m. — lab: `writing`
- 4.5 Riddles and holiday drawings — **no lab yet** (current reason: Riddles and drawing are best done with friends in class.)

**5. The Old Stag** — `u.c04.english.desa1.ch05`  
Unit 2: My Beautiful World · NCERT text: `desa105.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 5.1 Story: the old stag — lab: `reader`
- 5.2 New words and describing phrases — **no lab yet** (current reason: Descriptive phrases are best drawn as pictures in the notebook.)
- 5.3 Adverbs of manner — lab: `sort`
- 5.4 Thank-you card — lab: `writing`

**6. Braille** — `u.c04.english.desa1.ch06`  
Unit 2: My Beautiful World · NCERT text: `desa106.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 6.1 Story of Louis Braille — lab: `sequence`
- 6.2 How Braille works — **no lab yet** (current reason: Braille is best felt with real raised dots; the photo and the reader teach it.)
- 6.3 Protecting our eyes — lab: `sort`
- 6.4 Past actions with was/were + -ing — lab: `grammar`
- 6.5 Listening: the spl sound — **no lab yet** (current reason: Sounds are best learned by listening to the teacher.)

**7. Fit Body, Fit Mind, Fit Nation** — `u.c04.english.desa1.ch07`  
Unit 3: Fun with Games · NCERT text: `desa107.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 7.1 Poem and new words about games — lab: `reader`
- 7.2 Rhyming words and double letters — **no lab yet** (current reason: Rhymes and spelling are practised aloud and in the notebook.)
- 7.3 Naming words and describing words — lab: `match`, `grammar`
- 7.4 Paralympic Games — **no lab yet** (current reason: Research task: finding out and sharing in class.)

**8. The Lagori Champions** — `u.c04.english.desa1.ch08`  
Unit 3: Fun with Games · NCERT text: `desa108.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 8.1 Play: the Lagori match — lab: `sequence`, `reader`
- 8.2 New words of the game — lab: `match`
- 8.3 Traditional games and the playground — **no lab yet** (current reason: A class discussion about local games works best face to face.)

**9. Hekko** — `u.c04.english.desa1.ch09`  
Unit 3: Fun with Games · NCERT text: `desa109.txt` · image rows planned: 5  
Starting topic split (4 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 9.1 Hekko, a folk game from Nagaland — lab: `sequence`
- 9.2 New words and pictures — **no lab yet** (current reason: Word meanings are learned from the reader and photos.)
- 9.3 Words that sound alike and the past with -ed — lab: `grammar`, `grammar`
- 9.4 Inventing a new game — **no lab yet** (current reason: A creative speaking task for pairs in class.)

**10. The Swing** — `u.c04.english.desa1.ch10`  
Unit 4: Up High · NCERT text: `desa110.txt` · image rows planned: 5  
Starting topic split (5 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **5 topics, 40 check items**:
- 10.1 Poem: The Swing — lab: `reader`
- 10.2 Words that are nouns and verbs — lab: `sort`
- 10.3 Stringing sentences together — lab: `grammar`
- 10.4 Tongue twisters, w and v sounds — **no lab yet** (current reason: Pronunciation is practised by speaking aloud with the teacher.)
- 10.5 Free time, prepositions and swings of imagination — **no lab yet** (current reason: A writing and drawing task for the notebook.)

**11. A Journey to the Magical Mountains** — `u.c04.english.desa1.ch11`  
Unit 4: Up High · NCERT text: `desa111.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 11.1 Story: Minam's journey — lab: `sequence`
- 11.2 Mountain animals and people — lab: `match`
- 11.3 New words and the crossword — lab: `reader`
- 11.4 Sentence completion game and women mountaineers — **no lab yet** (current reason: A speaking game and a research task done with friends.)

**12. Maheshwar** — `u.c04.english.desa1.ch12`  
Unit 4: Up High · NCERT text: `desa112.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 2 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 12.1 Dialogue: the Maheshwar Fort and Queen Ahilya Bai — **no lab yet** (current reason: The fort and the queen are best taught by the photographs and the reader.)
- 12.2 Words: same meaning and silent letters — lab: `sort`, `sort`
- 12.3 Maheshwari sarees and putting events in order — lab: `sequence`
- 12.4 Presenting a historical place — **no lab yet** (current reason: A speaking project done by visiting a place with elders.)

### Hindi — Veena (`dhve1`), 23 chapters

Lab templates already used in this subject's lab files: `match` (16), `sequence` (14), `sort` (8), `reader` (5), `grammar` (1), `writing` (1).

**Unnumbered: ऐसा वर दो** — `u.c04.hindi.dhve1.x01`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents; Hosted count (13) = numbered lessons; blue unnumbered items are extra rows · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Prayer poem: what the children ask for — lab: `match`
- 2 Words of the prayer: गुण, सुगंध, परहित — lab: `reader`
- 3 Say the prayer aloud together — **no lab yet** (current reason: Reciting a prayer together is best done aloud, in the assembly or with the reader's audio, not in a lab.)

**1. चिड़िया का गीत** — `u.c04.hindi.dhve1.ch01`  
NCERT text: `dhve101.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Poem: from the egg-shaped home to the open sky — lab: `sequence`
- 2 Poem words: तिनके, शाखें, संसार — lab: `reader`
- 3 Think and write: how I have changed as I grew — **no lab yet** (current reason: Writing about our own changes and experiences is a personal activity for the notebook and a talk with family.)

**Unnumbered: मति की उड़ान** — `u.c04.hindi.dhve1.x03`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 1 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Facts about Sarla Thakral, the first Indian woman pilot — lab: `match`
- 2 Talk: women who dared to dream — **no lab yet** (current reason: Talking about brave people we admire is a conversation with the teacher and family, best done together, not in a lab.)
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**2. बगीचे का घोंघा** — `u.c04.hindi.dhve1.ch02`  
NCERT text: `dhve102.txt` · image rows planned: 7  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Story: the snail leaves the garden and sees the world — lab: `sequence`
- 2 What the snail felt about the things he saw — lab: `match`
- 3 Talk: how I go to school and where I want to travel — **no lab yet** (current reason: Describing our own journeys and wishes is a personal conversation with friends and family, not a lab.)

**3. नीम** — `u.c04.hindi.dhve1.ch03`  
NCERT text: `dhve103.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Poem: what the neem tree gives us — lab: `match`
- 2 Language: gender (ling) of nouns — lab: `sort`
- 3 Talk about trees we know and our experiences with them — **no lab yet** (current reason: Sharing our own tree stories and planting a plant is best done in real life with the family and teacher.)

**Unnumbered: भाँति-भाँति की पत्तियाँ** — `u.c04.hindi.dhve1.x06`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 6  
Starting topic split (2 in `labs/defs`; 1 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Shapes and sizes of leaves — lab: `match`
- 2 Look at the plants around us — **no lab yet** (current reason: Going outside and looking at real leaves is a walk with the teacher or family, not a lab.)
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**4. हमारा आहार** — `u.c04.hindi.dhve1.ch04`  
NCERT text: `dhve104.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Poem: fruits, vegetables and milk foods — lab: `sort`
- 2 Poem: good eating habits — lab: `match`
- 3 Talk about our favourite food and what keeps us healthy — **no lab yet** (current reason: Sharing food likes and healthy routines is a conversation with the family and teacher.)

**5. आसमान गिरा** — `u.c04.hindi.dhve1.ch05`  
NCERT text: `dhve105.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Story: the animals who ran in fear — lab: `sequence`
- 2 Story characters and what each did — lab: `reader`
- 3 Language: punctuation marks — lab: `grammar`
- 4 Talk: what I would do in place of the lion — **no lab yet** (current reason: Imagining what we would do is a talk in class; the characters lab already shows the lion's way.)

**Unnumbered: चेरापूँजी के मेहमान** — `u.c04.hindi.dhve1.x09`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 1 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Story: what filled the house with water — lab: `sequence`
- 2 Talk: rain where I live — **no lab yet** (current reason: Talking about the rain and weather where we live is a conversation with friends and family.)
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**6. जयपुर से पत्र** — `u.c04.hindi.dhve1.ch06`  
NCERT text: `dhve106.txt` · image rows planned: 7  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Letter writing: the parts of a letter — lab: `writing`
- 2 Places in the letter: Hawa Mahal, Jantar Mantar, Amer — lab: `match`
- 3 The PIN code — lab: `match`
- 4 Talk: places I like to visit — **no lab yet** (current reason: Talking about our own trips is a conversation with friends and family, not a lab.)

**Unnumbered: गोलगप्पा** — `u.c04.hindi.dhve1.x11`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Poem: how to eat a golgappa — lab: `sequence`
- 2 Poem words: बताशा, चटपटा, पिचकू — lab: `reader`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**7. नकली हीरे** — `u.c04.hindi.dhve1.ch07`  
NCERT text: `dhve107.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Story: the king, the courtiers and the diamonds — lab: `sequence`
- 2 Honesty and flattery — lab: `sort`
- 3 Talk and write: why the king chose the young man — **no lab yet** (current reason: Writing our own opinion about the king's choice is a thinking and writing task in the notebook with the teacher.)

**Unnumbered: हवा और धूल** — `u.c04.hindi.dhve1.x13`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Poem: the order of the wind and dust game — lab: `sequence`
- 2 Poem: which action belongs to which player — lab: `sort`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**8. ओणम के रंग** — `u.c04.hindi.dhve1.ch08`  
NCERT text: `dhve108.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 The legend of Mahabali and Vamana — lab: `sequence`
- 2 Customs of Onam: pookalam, boat race, dance and feast — lab: `match`
- 3 Talk about the festivals we celebrate — **no lab yet** (current reason: Sharing the festivals we celebrate is a class conversation about our own homes.)

**9. मिठाइयों का सम्मेलन** — `u.c04.hindi.dhve1.ch09`  
NCERT text: `dhve109.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Story: the sweets hold a conference — lab: `sequence`
- 2 Tastes: sweet, sour, salty, bitter — lab: `sort`
- 3 Sweets of different states — lab: `match`
- 4 Talk: eating healthy and staying active — **no lab yet** (current reason: Our own daily health habits are a conversation with family and a class talk.)

**Unnumbered: जलेबी** — `u.c04.hindi.dhve1.x16`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (1 in `labs/defs`; 1 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Maze: following number names in order — lab: `sequence`
- *Add 2 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**10. कैमरा** — `u.c04.hindi.dhve1.ch10`  
NCERT text: `dhve110.txt` · image rows planned: 6  
Starting topic split (4 in `labs/defs`; 3 labs, 1 topic(s) with no lab yet) → build **4 topics, 32 check items**:
- 1 Poem: how the new camera works and what it shows — lab: `match`
- 2 Language: nouns and adjectives (संज्ञा और विशेषण) — lab: `sort`
- 3 Language: opposite words — lab: `match`
- 4 Talk: our photos and cameras at home and school — **no lab yet** (current reason: Telling about our own photographs and camera moments is a conversation with friends and family.)

**Unnumbered: सुन, इमली के दाने सुन!** — `u.c04.hindi.dhve1.x18`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Poem: the boy, the seed and the squirrel — lab: `sequence`
- 2 Idea behind the poem: how a seed becomes a tree — lab: `sequence`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**Unnumbered: ठहाके** — `u.c04.hindi.dhve1.x19`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 1 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Jokes: finding why each one is funny — lab: `match`
- 2 Make up our own jokes and riddles — **no lab yet** (current reason: Making up and telling jokes is best done aloud with friends and family, not alone in a lab.)
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*

**11. कविता का कमाल** — `u.c04.hindi.dhve1.ch11`  
NCERT text: `dhve111.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Folk tale: Madan and the poem — lab: `sequence`
- 2 Sound words in Madan's poem — lab: `match`
- 3 Think and talk: what I like in the story and my own title — **no lab yet** (current reason: Choosing our own title and saying why is a thinking and speaking task with the teacher.)

**12. शतरंज में मात** — `u.c04.hindi.dhve1.ch12`  
NCERT text: `dhve112.txt` · image rows planned: 5  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Play: the three scenes in order — lab: `sequence`
- 2 Play: the characters and what each does — lab: `reader`
- 3 Act the play and write about Tenali's wisdom — **no lab yet** (current reason: Acting the scenes with friends and writing our own thoughts are class activities best done with a teacher.)

**13. हमारा आदित्य** — `u.c04.hindi.dhve1.ch13`  
NCERT text: `dhve113.txt` · image rows planned: 6  
Starting topic split (3 in `labs/defs`; 2 labs, 1 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 The Sun and Aditya-L1: what is right and what is not — lab: `sort`
- 2 Words of the mission: Aditya, L1, hydrogen and helium — lab: `match`
- 3 Talk: what else I want to know about the Sun — **no lab yet** (current reason: Asking our own questions about space is a class conversation and a research task with the teacher.)

**Unnumbered: हम सब सुमन एक उपवन के** — `u.c04.hindi.dhve1.x23`  
notes: Unnumbered item (printed in blue, no number); unnumbered in contents · NCERT text: `inside a numbered file of the book (unnumbered item); else the PDF` · image rows planned: 5  
Starting topic split (2 in `labs/defs`; 2 labs, 0 topic(s) with no lab yet) → build **3 topics, 24 check items**:
- 1 Poem: what we share and how we differ — lab: `sort`
- 2 Poem: the garden as our country — lab: `match`
- *Add 1 more topic(s) (minimum 3 for the band): for a poem or story, for example its words, its meaning in your own words, and a speaking or writing skill.*
