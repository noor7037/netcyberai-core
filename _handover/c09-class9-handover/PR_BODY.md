## Class 9: register the six books

Class 9 does not appear in the Family app. Every other class that appears has a `book.json` in each of its subject
folders under `reader/content/c<NN>/`; Class 9 had six subject folders with 46 readers and no `book.json` in any of
them. `reader/scripts/index.mjs` builds the registry from `book.json` (`bookFolders` in `reader/scripts/books-lib.mjs`
only counts a folder that holds `book.json` or a chapter file, and `buildAll` skips a folder without one), so
`books.json` listed 23 books and none of them was Class 9.

**What this changes**

- 6 new `book.json`, one per Class 9 subject: `ncert.iebe1` (English, parts `grammar`), `ncert.ihga1` (Hindi, parts
  `vyakaran`), `ncert.iemh1` (Mathematics, parts `iemh2`), `ncert.ihsh1` (Sanskrit, parts `isanskritr21`), `ncert.iesc1`
  (Science) and `ncert.iest1` (Social Science, parts `iest2`).
- Nothing outside `reader/content/c09/` and `labs/defs/c09/`.

**Base:** `e10febb9` (main). 97 files: 6 new `book.json`, 46 new readers, 45 definitions that differ from the base.

**Coverage**

| Subject | Book | Chapters | With a reader |
|---|---|---|---|
| English | `ncert.iebe1` | 23 | 16 |
| Hindi | `ncert.ihga1` | 16 | 6 |
| Mathematics | `ncert.iemh1` | 14 | 9 |
| Sanskrit | `ncert.ihsh1` | 21 | 3 |
| Science | `ncert.iesc1` | 13 | 6 |
| Social Science | `ncert.iest1` | 15 | 6 |

102 chapters, 46 with a reader. `books.json` goes from 23 books to 29.

The books list the whole syllabus. `booksFromRegistry` in `src/lib/contracts/reader-books.ts` keeps only chapters with a
reader file, so the app lists 102 and opens 46. None of the six books sets `"list": "built"`, which is what would hide
the 56 chapters that have no reader yet.

**Catalog mapping**

Each `book.json` maps its chapters to the CBSE 2026-27 catalog chapters they teach, so a chapter carries both the reader
and the catalog's row. English, Hindi and Social Science take their chapter list from
`data/catalog/cbse-2026-27-classes-9-10-languages-social-science.csv`; Mathematics and Science from
`data/catalog/cbse-2026-27-maths-science.csv`; Sanskrit has no catalog entry and so no `catalog` block, the same as
Class 7 Sanskrit.

Unmapped, because the two lists do not line up:

- Mathematics: the catalog has *Lines and Angles* and *Triangles*, which have no Class 9 definition; the book has
  *The World of Algorithms*, which the catalog does not list.
- Hindi: the catalog has *अर्थ की दृष्टि से वाक्य-भेद* and *अलंकार*, which have no definition; the book has two
  *साथ-साथ पढ़ें* reading pieces, which the catalog does not list.
- Science: the book opens with *Exploration: Entering the World of Secondary Science*, which the catalog does not list.
- Social Science: the catalog has *India and the World-I* and *Authority*, which have no definition; the book has
  *Governance and Public Policy*, which the catalog does not list.

**Checks**

`node reader/scripts/index.mjs` regenerates `index.json`, `search.json` and `books.json`; run it before committing or the
books do not register. `node reader/scripts/check_books.mjs` reports 8 problems, all of them pre-existing lab ids that
`u.c09.mathematics.iemh1.ch02.json` and `u.c09.science.iesc1.ch11.json` use and their definition files do not declare.
That is content work, not book registration, and is left for a separate change.

**Reviewing:** start with `reader/content/c09/english/book.json`; all six share the shape.
