# How to apply

Two ways. Use the patch, or copy the files. Both were run against a clean `e10febb9` checkout and give byte-identical
trees once `node reader/scripts/index.mjs` has run.

## Option A — the patch

From the repo root, on `main` at `e10febb9`:

```
git checkout -b feat/c09-books
git apply 0001-c09-class9.patch
node reader/scripts/index.mjs
node reader/scripts/check_books.mjs
git add -A
git commit -m "Class 9: register the six books"
git push -u origin feat/c09-books
```

## Option B — copy the files

Copy everything under `files/` into the repo root, preserving paths, then the same steps: `node
reader/scripts/index.mjs`, `node reader/scripts/check_books.mjs`, commit, push.

`files/` holds 154 files, of which 97 differ from `e10febb9`. Copying all 154 is safe: the 57 that are identical to the
base are copied over themselves and change nothing.

## `index.mjs` is not optional

It regenerates `reader/content/c09/<subject>/index.json`, `search.json` and `reader/content/books.json`. The app reads
only `books.json`, so a commit without it leaves Class 9 invisible exactly as it is now. It must run before the commit.

## What to expect when it runs

```
c9/english (ncert.iebe1; CBSE): 23 chapters, 16 with reader content
c9/hindi (ncert.ihga1; CBSE): 16 chapters, 6 with reader content
c9/mathematics (ncert.iemh1; CBSE): 14 chapters, 9 with reader content
c9/sanskrit (ncert.ihsh1; CBSE): 21 chapters, 3 with reader content
c9/science (ncert.iesc1; CBSE): 13 chapters, 6 with reader content
c9/social_science (ncert.iest1; CBSE): 15 chapters, 6 with reader content
books.json: 29 book(s)
```

23 books before, 29 after.

## The checker

`node reader/scripts/check_books.mjs` will report 8 problems, and they are expected. All 8 are lab ids used by a reader
and not declared by its definition file, in two chapters:

- `reader/content/c09/mathematics/u.c09.mathematics.iemh1.ch02.json`
- `reader/content/c09/science/u.c09.science.iesc1.ch11.json`

README.md lists them. They are content faults from the earlier Class 9 build, not book registration faults, and this
folder does not touch them. Do not edit content to silence them; report them and they get fixed separately.

`node reader/scripts/check.mjs` and `node labs/scripts/check.mjs` cover chapter content and labs. They are worth
running, but their output is not a pass/fail for this change.

## Before you merge

Open any Class 9 subject in the app. The book should list its whole syllabus: English 23 chapters, 16 of them openable;
Mathematics 14, 9 openable; and so on. If Class 9 is still missing, `index.mjs` did not run or `books.json` was not
committed.
