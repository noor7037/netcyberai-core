# Class 12 humanities stream: reader chapters for geography, history, political_science, psychology and sociology

Adds the Class 12 reader content for geography, history, political_science, psychology and sociology, the book.json files that make them list, three
script fixes and one stylesheet change.

- No generated file is included. `books.json`, `index.json`, `search.json` and `labs/index.json`
  are regenerated after applying, in that order, so this pack is order-independent against any other
  pack cut from the same base.
- Three script fixes and one stylesheet change: a chapter defined only in section defs now lists
  (`books-lib.mjs`); the book checker accepts the section suffix (`check_books.mjs`); `check.mjs`
  stops a bookish-Hindi advisory firing on a word inside a declared technical term; and
  `reader/reader.css` adds a font fallback for the Unicode subscripts and superscripts the science
  and maths labels use.
- Every chapter is machine-checked at 360 px and every diagram was rendered in both languages and
  looked at. What the checker cannot see, and the render can, is listed in `HANDOVER.md`.
- Hindi: every advisory that survives has a sentence saying why the word is correct there.

## Last thing: the regeneration, in order

```
node labs/scripts/index.mjs
node reader/scripts/index.mjs
node scripts/pack_content.mjs
node reader/scripts/check_books.mjs
node reader/scripts/check.mjs reader/content/c12
```

Nothing generated is in this pack. The first registers the amended labs; the second writes `books.json`,
every `index.json` and every `search.json` for the tree that is actually there; the third writes the
packed copies under `packed/`, and it is the step nobody should drop, because `next.config.js` ships
only the packed copies - a chapter that is not packed is in the repository and absent from the app;
the fourth must print `books: ok`; the fifth must report no problems. Do not copy a generated file
from anywhere, and do not reorder these five.
Run them in this order and in no other.
