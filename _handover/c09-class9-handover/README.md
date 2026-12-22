# Class 9 — handover folder

This is the Class 9 content for `netcyberai-core`, packaged to apply on top of **main at `e10febb9`**.

The previous Class 9 folder did not make Class 9 appear in the app. The reason was simple: `reader/scripts/index.mjs`
only registers a book when its folder holds a `book.json`, and none of the six `reader/content/c09/<subject>/` folders
had one. The 93 chapter definitions and 47 readers were there, but nothing tied them to a book, so `books.json` held 23
books and not one of them was Class 9.

This folder adds the six missing `book.json` files, and nothing else changes in what was already built.

## What is in here

| Path | What it is |
|---|---|
| `files/` | The complete Class 9 tree at its exact repo paths: 154 files. 102 chapter definitions, 46 chapter readers, 6 `book.json`. |
| `0001-c09-class9.patch` | The same change as a git patch against `e10febb9`: 97 files, being the 6 new `book.json`, the 46 readers and the 45 definitions that differ from the base. The other 57 files in `files/` are identical to `e10febb9` and are not in the patch. |
| `MANIFEST.json` | Every file in `files/` with its sha256 and size, plus the six books and their counts. |
| `HANDOVER.md` | How to apply it. Read this one. |
| `PR_BODY.md` | Title and body for the pull request. |
| `CLAUDE-CODE-PROMPT.md` | Paste-ready prompt if you are handing this to Claude Code. |
| `STATUS.md` | Every chapter of every Class 9 book, with its catalog mapping and whether it has a reader. |

## The six books

| Subject | Book id | Chapters | With a reader | Catalog file |
|---|---|---|---|---|
| English | `ncert.iebe1` (parts: `grammar`) | 23 | 16 | `data/catalog/cbse-2026-27-classes-9-10-languages-social-science.csv` |
| Hindi | `ncert.ihga1` (parts: `vyakaran`) | 16 | 6 | `data/catalog/cbse-2026-27-classes-9-10-languages-social-science.csv` |
| Mathematics | `ncert.iemh1` (parts: `iemh2`) | 14 | 9 | `data/catalog/cbse-2026-27-maths-science.csv` |
| Sanskrit | `ncert.ihsh1` (parts: `isanskritr21`) | 21 | 3 | none (no CBSE catalog covers Class 9 Sanskrit) |
| Science | `ncert.iesc1` | 13 | 6 | `data/catalog/cbse-2026-27-maths-science.csv` |
| Social Science | `ncert.iest1` (parts: `iest2`) | 15 | 6 | `data/catalog/cbse-2026-27-classes-9-10-languages-social-science.csv` |

102 chapters in total, 46 with a reader.

The `data/catalog/hindi-sources/cbse-2026-27-classes-9-12.csv` file was read as well, but it is a Hindi title
reference for the catalog keys, not a chapter list, so no book takes its chapter list from it.

## The honest state

**The book lists 102 chapters. The app opens 46 of them.**

That is not a bug and not a missing step. `src/lib/contracts/reader-books.ts` (`booksFromRegistry`) filters a book's
chapters down to those with a reader file before the Family app ever sees them, so a child is never offered a chapter
that does not exist. The index in `reader/content/c09/<subject>/index.json` still carries all 102, which is what
`STATUS.md` and the Study page's catalog rows read.

A Class 9 book that listed only the 46 built chapters would look like a syllabus with holes in it. Listing all 102
means the syllabus is visible and the 56 chapters without a reader are the next piece of work.

None of the six books sets `"list": "built"`. That key is what tells `buildBook` to drop the chapters that have no
reader file (every Class 7 book uses it); leaving it out is what keeps the whole syllabus listed.

## Two corrections to the earlier Class 9 folder

- `reader/content/c09/mathematics/u.c09.mathematics.iemh1.ch12.json` was a byte-identical copy of
  `u.c09.mathematics.iemh2.ch12.json`, and there is no `u.c09.mathematics.iemh1.ch12` definition for it to belong to.
  `check_books.mjs` rejects it on two counts (its `chapter_key` does not match its file name, and it has no definition
  file). It is not in this folder, so there are 46 readers across 46 chapters, not 47 across 45.
- The earlier folder left out three definitions that exist in `e10febb9` and are unchanged by this work:
  `u.c09.mathematics.iemh2.ch12`, `u.c09.science.iesc1.ch08` and `u.c09.social_science.iest1.ch01`. Applying that
  folder still produced them (neither route deletes anything), but `files/` did not show them, so its own file count
  was 99 instead of 102. All 102 definitions are in `files/` here.

## Known problems, not fixed here

`node reader/scripts/check_books.mjs` reports 8 problems, all of them lab ids that a reader uses and its definition
file does not declare:

- `reader/content/c09/mathematics/u.c09.mathematics.iemh1.ch02.json` uses six labs
  (`...-terms`, `...-linear-rule`, `...-step-pattern`, `...-growth-decay`, `...-table-rule`, `...-line-graph`) and the
  definition declares five different ones (`...-linear-sort`, `...-matchstick`, `...-decay`, `...-situations`,
  `...-line-sliders`). The reader and the definition were written against different versions of the chapter.
- `reader/content/c09/science/u.c09.science.iesc1.ch11.json` uses `...-meiosis` and `...-vegetative`, which its
  definition does not declare. The other six labs it uses are fine.

Fixing either one means changing the chapter's labs, which is content work, not packaging work. It is left as it is
and reported, rather than papered over.

Everything else about the six books checks out: every `book.json` has a valid id, every catalog key is a real CBSE
Class 9 chapter of that subject, no catalog key is used twice, and every reader file is named for its book and has a
matching definition.

## Base commit

`e10febb9` is main. Both routes were run against it and produce byte-identical trees.
