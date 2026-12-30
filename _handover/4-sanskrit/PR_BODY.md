# Class 12 languages stream: Sanskrit added to a subject already merged

Adds ten Sanskrit reader chapters - lhsk1 ch01 to ch10 of the 21 the book lists - to the Sanskrit book
that is already in the languages pack. It is a delta on a merged subject, not a new subject: no English
or Hindi chapter is touched, no book is re-registered, and the four instrument files here are
byte-identical to the ones already applied.

- No generated file is included. `books.json`, `index.json`, `search.json` and `labs/index.json` are
  regenerated after applying, in the order at the end of this body, so this pack is order-independent
  against any other pack cut from the same base.
- 10 chapters, 10 explicit `: ok` verdicts, one invocation per file, 0 without a verdict. 20 lab
  references, all resolving in the committed defs. 30 diagrams, each rendered in both languages and
  looked at, one PNG per diagram per language.
- Sanskrit is taught in Devanagari, so a Sanskrit term or a quoted verse standing in the `en` slot is
  correct and the raw Devanagari-in-`en` count is not the test for this subject. `HANDOVER.md` gives the
  test that does discriminate.
- ch03 keeps six "Hindi statement - English translation" slots on purpose: the `en` slot carries the
  quoted statement and its English gloss, so English is present and the reader can read it, and
  stripping the quotation would remove the thing the item asks the student to analyse. That is the
  chapter's quoting convention, not a defect.
- The eleven तथा inside ch04's declared सन्धि examples are kept deliberately: they are the sandhi being
  taught, and rewriting them would destroy the example.
- Every `en` slot in these ten chapters was swept twice for Devanagari with no Latin letter: once with a
  short list of Hindi function words, then with a widened list after the short one missed a sentence
  reading "नफ़रत करता था, इसलिए". Both sweeps now return zero for the subject. An `en` slot holding Hindi
  is the defect the gate cannot see, and it is the most repeated defect in the build.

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
