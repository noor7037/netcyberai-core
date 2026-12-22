# Class 6 - complete handover, one extract

This bundle is self-contained: the v41 shared layer and the whole of Class 6, all subjects, every file.

## Apply

1. Check out the base commit **e10febb9**.
2. Extract this zip over the tree root. Nothing else is needed - the v41 layer is inside it.
3. Run `node reader/scripts/index.mjs` from the tree root.

Step 3 registers the six books in `reader/content/books.json` and regenerates each subject's `index.json` and `search.json`. Both are already generated inside this bundle, so if you would rather not run the generator, `optional/books.json` is the full registry from the tree this was cut from - 29 books, the base 23 plus the six Class 6 ones. Take it only if your registry is the same base; otherwise run the generator.

## What is in it

    labs/defs/c06/          6 subjects, 84 chapter defs - the lab assignments every reader references
    reader/content/c06/     6 subjects, 84 chapter readers, a book.json per subject, plus index.json and search.json
    labs/                   the v41 engine, library, templates, catalogue and lab scripts
    reader/                 the v41 reader plus check.mjs and lang-allowlist.json
    scripts/                hindi-words.mjs - check.mjs imports it, it is in neither the base nor v41
    optional/books.json     the full book registry from the cut tree
    MANIFEST.sha256         every file, so you can verify the extract

## Counts

| Subject | Chapters | Topics |
|---|---|---|
| Mathematics | 10 | 62 |
| Sanskrit | 16 | 74 |
| Social science | 14 | 60 |
| Hindi | 16 | 66 |
| English | 16 | 79 |
| Science | 12 | 79 |
| **Total** | **84** | **420** |

All 84 pass `node reader/scripts/check.mjs reader/content/c06/<subject>`.

## The checker rule that matters

The base `reader/scripts/check.mjs` enforces a 4-to-10 topic floor. Class 6 chapters legitimately have 2 or 3 where the def does, so the `check.mjs` here carries the fix from `0001-reader-topic-count-follows-def.patch`: the topic count follows the def. Without it, fifteen chapters fail for no reason.

## Verified

This exact bundle was extracted onto a bare e10febb9 - no layer applied first - and then `node reader/scripts/index.mjs` was run: 84 of 84 chapters pass the checker and six Class 6 books register in books.json listing 84 chapters.

Also verified separately: english ch15 rendered at 420x700 in both languages; the reach probe at 420x700 and 370x421 over science ch12, hindi ch01 and english ch15, 0 unreachable; a lab page screenshotted and read, showing a real predict step with three tappable options.

## Not verified

- The reach probe has been run on samples, not all 84 chapters at both phone sizes.
- The grid click and readeropen gates were run per chapter at build time, not re-run book-wide on this tree.
- Named open items, the four defect classes found today, and a data loss and its cost are in `STATUS-CLASS6.md`.
