# Class 11 and 12 content plan: science, commerce and humanities

For Noor and for every session that builds a chapter. It says what is covered, in what order, how existing labs are
judged, and how each chapter reaches the app. Class 11 is finished first, all three streams, then Class 12.

## 1. What exists today (checked on main, 23 Dec 2026)

- Classes 1 to 10 have lessons. **Class 11 and 12 have none.** They have only a starting list of topics and labs.
- Class 11 has 289 chapters in the core NCERT books, 1,573 listed topics and 1,330 starting labs. 488 topics have no
  lab. The largest gaps are Physics (73 of 124 topics), Economics (51 of 107) and Accountancy (44 of 86).

| Stream | Subjects (chapters in the NCERT core books) |
| --- | --- |
| Science | Physics 14, Chemistry 9, Biology 19, Computer Science 11, Mathematics 14 |
| Commerce | Accountancy 9, Business Studies 11, Economics 16, Informatics Practices 8, Mathematics (shared) |
| Humanities | History 7, Geography 26, Political Science 18, Psychology 8, Sociology 10, Economics (shared) |
| Every stream | English 49, Hindi 38, Sanskrit 22 |

## 2. Where the book list and the CBSE syllabus differ

Following the NCERT book list alone would leave holes. These were found by comparing `chapters.csv` with the CBSE
2026-27 rows in `data/catalog/`. The catalog rows are still marked `in_review`, so each one is checked against the CBSE
document before its chapter is written.

| Subject | Difference | What we do |
| --- | --- | --- |
| Economics | CBSE Class 11 is Statistics and **Microeconomics**. NCERT prints Microeconomics as a Class 12 book, and our Class 11 list holds Indian Economic Development, which CBSE teaches in Class 12. | Build Statistics and Microeconomics for Class 11. Build Indian Economic Development once, and show it in Class 12 for CBSE. |
| Chemistry | The catalog lists "s and p Block Elements" and "The Gaseous State"; the current NCERT book has neither. | Confirm, then add two chapters. |
| Biology | The catalog lists "Digestion and Absorption"; the current book does not have it. | Confirm, then add one chapter. |
| Mathematics | The catalog lists "Principle of Mathematical Induction"; the current book does not have it. | Confirm, then add one chapter. |
| Geography | The catalog lists "Minerals and Rocks"; the current book does not have it. | Confirm, then add one chapter. |
| Hindi | The core course includes seven units of अभिव्यक्ति और माध्यम, a book that is not in our list. | Add the book, then its seven units. |
| English and Hindi | Woven Words, Antra and Antral belong to the elective courses. | Build after the core readers. |
| App | Computer Science, Informatics Practices, Psychology and Sociology are not in the app's stream subject lists. | Add them when their first chapter ships. |

Fine Art, Home Science, Physical Education and Biotechnology (42 chapters) are in the `extended` list with no starting
labs. They come last in Class 11, before Class 12 starts.

## 3. Order of work

A stream is useful to a child only when its main subjects are there, so the order moves across the streams instead of
finishing one stream before starting the next.

1. **Round 1, the main subject of each stream:** Physics, Accountancy, History.
2. **Round 2:** Chemistry, Economics (Statistics and Microeconomics), Political Science.
3. **Round 3:** Mathematics, Business Studies, Geography.
4. **Round 4, all streams:** Biology, English core readers, Hindi core readers.
5. **Round 5:** Computer Science, Informatics Practices, Psychology, Sociology, Sanskrit.
6. **Round 6:** elective readers, the chapters in §2 that need adding, then the `extended` books.

Class 12 repeats the same rounds after Class 11 is complete.

## 4. The rule for reusing a lab

A starting lab is kept only when all four answers are yes. Otherwise it is replaced, and a missing lab type is built.

1. Does the child do the thing this topic teaches, and not something near it?
2. Does the engine calculate the result from the real rule?
3. Does it need only what has been taught up to that point?
4. Is its level right for Class 11 or 12?

What this rule already shows for Physics:

| Topic | Starting lab | Decision |
| --- | --- | --- |
| 1.3 Significant figures | Vernier callipers | Keep for reading an instrument; add a lab for counting and rounding |
| 1.6 Dimensional analysis | A swinging pendulum | Not enough alone: it never touches dimensions. Build a dimension bench |
| 3.5 Resolution of vectors | A projectile | Replace: resolution needs a vector the child can turn |
| 5.2 Work-energy theorem | A block on a slope | Replace: work and kinetic energy must be shown side by side |
| 6.7 Torque and angular momentum | A wheelbarrow | Keep for torque; build a rotation lab for angular momentum |
| 9.4.1 Speed of efflux | Pressure with depth | Replace: no liquid leaves a hole in it |
| 11.5 First law | Gas law | Replace: heat, work and internal energy are never shown |

## 5. New lab engines Class 11 needs

Each is a general engine, configured by data, added to `labs/templates` and the catalogue so that any later syllabus
can use it. The list grows as each subject is audited.

| Engine | What the child does | First used |
| --- | --- | --- |
| `dimension` | Builds units and dimensions, tests an equation term by term, finds a formula's powers | Physics 1 |
| `sigfig` | Counts significant figures, rounds a result, sees the spread of an uncertain result | Physics 1 |
| `powers` | Travels along the powers of ten and compares two sizes | Physics 1 |
| vector bench | Turns, adds, resolves and multiplies vectors | Physics 3 |
| rotation bench | Changes mass distribution and torque, watches spin | Physics 6 |
| gravity well | Launches from a planet; escape speed and orbit energy | Physics 7 |
| fluid flow | Pipe, hole, wing and falling ball: Bernoulli, efflux, viscosity | Physics 9 |
| heat engine | Moves a gas round a P–V graph with heat, work and internal energy counted | Physics 11 |

## 6. What every chapter contains

The format is `reader/CONTRACT.md`; its checker refuses a chapter that misses any of it. In short: every NCERT section
and exercise idea; 6 to 9 topics; in each topic an animated diagram that shows every key term, a worked example with
one step left for the child, a lab where doing helps, a common mistake explained, and 8 check questions with a reason
for every option; then a 20-question chapter test in the CBSE mix. English and spoken Hindi throughout, with the
NCERT Hindi term kept for the board paper.

A chapter is finished when the lab checker, the reader checker and the browser test pass, every numerical answer has
been worked out a second time, and each diagram has been looked at on a phone width in both languages.

## 7. How chapters reach the app

Each subject folder in `reader/content/c11/` has a `book.json` that ties each chapter to the CBSE syllabus row.
Chapters are written in the inbox, checked, copied to `reader/content` and `labs/defs`, and indexed. One pull request
holds one to three chapters, and pull requests are opened without waiting for the previous one to be merged.
