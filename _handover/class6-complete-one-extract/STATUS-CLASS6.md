# Class 6 - final status, 18 Dec 2026, 3:50pm IST

## What is done

**84 of 84 chapter readers, 420 topics, every one passing `node reader/scripts/check.mjs` in one merged tree.**

| Subject | Chapters | Notes |
|---|---|---|
| Mathematics | 10 | ch03 rebuilt from a stub today; ch09's stale lab reference removed |
| Sanskrit | 16 | closed earlier, patch 65cd4563 |
| Social science | 14 | closed earlier, patch 23eb0e3b; ch03 built today |
| Hindi | 16 | closed today; ch01-ch06 rebuilt after a data loss, ch07-x16 written today |
| English | 16 | closed today; ch07-ch16 written today, ch15 last |
| Science | 12 | closed today, patch c06-science-full |

All six books are registered in `reader/content/books.json` and list their full chapter counts with content, so every chapter opens in the reader.

## The delivered handover

`/downloads/handover/final/class6-complete.zip`, sha256 `f4607f61c9a8802fe5215aa8a768f66696498d8b3a590c26ac7024de1545fe55`, 7.5 MB, 447 files, sent to Noor on Telegram at 5:28pm.

**Verified standalone**: extracted onto a fresh e10febb9 plus the v41 layer, `node reader/scripts/index.mjs` run once, then the checker over all six subjects - 84 of 84 ok, and six Class 6 books registered in books.json listing 84 chapters. So the zip is the deliverable, not a copy of one.

It contains `labs/defs/c06` (84 defs), `reader/content/c06` (84 readers, a book.json per subject, index.json and search.json), `reader/scripts/check.mjs`, `reader/scripts/lang-allowlist.json`, `scripts/hindi-words.mjs`, the v41 templates and reader.js, `optional/books.json`, `README.md` and `MANIFEST.sha256` over every file.

## The earlier pack

## The earlier pack

`/downloads/handover/final/c06-class6-pack.zip`, sha256 `8fd3f5538e5257e334104191ae8842a200f60fc6b877b65c89e343d7b5aaeb51`, 7.4 MB.
Its README states the apply order. The two things that matter: apply `0001-reader-topic-count-follows-def.patch` (or take the check.mjs in the pack, which already carries it), and run `node reader/scripts/index.mjs` after the content lands, because that is what registers the books.

## What is verified, and how

- The reader checker, book-wide: 84 of 84 ok.
- The books open: a rendered screenshot of english ch15 in the merged tree at 420x700 shows the title, hook and outcomes correctly, in both languages.
- Labs are tappable: reachprobe at 420x700 and 370x421 on science ch12, hindi ch01 and english ch15 - 0 unreachable. A lab page was screenshotted and read (maths ch03 notice-board), showing a real predict step with three tappable options.
- Diagrams: every chapter's diagrams were rendered at 360 and read back in both languages by the lane that wrote the chapter. That pass found real faults in almost every chapter - clipped labels, collided labels, empty panels, a table printing one word in all four cells, arrows pointing the wrong way.

## What is NOT verified

1. **The book-wide reach sweep.** Reachprobe has been run on samples, not on all 84 chapters. ch14 in english had one unreachable control at 420x700 that no other gate saw, so this class is real and a full sweep is owed.
2. **The grid click and readeropen gates** were run per chapter by the lanes that built them, at build time, not re-run book-wide on this tree.
3. **The `--3way` cleanliness of every lane patch** on a single base. The pack is the merged result and it passes; the individual patches were applied selectively where they conflicted with the shared layer.

## Named open items, so they are not lost

- **ch11-poet-tools** (english) was never driven. Its step list is in the english close-out note.
- **ch11-panels** (english) stalls at step 4 because the panel runs on speech and a headless driver has no voices. Real-player-only, not broken.
- **ch10-diary** (english) drove 10 of 11 steps, stopping at the chip-then-slot writing step.
- **The data template's chip row** is unmeasured at the small viewport. Cosmetic unless a chip is unreachable at 360px.
- **The measure band's t02 "water" label** sits over the dots. Cosmetic, parked deliberately.
- **A sort lab with 8 cards in 2 bins overflows the stage at 420x700** and the stage does not scroll to the last card. A shared-template fault. Worked around in the two labs that hit it (english ch14 cut to 6 cards, ch15 built at 6).

## Defects found today that no existing gate catches

Worth adding to the drive protocol:

- **A reader can reference a lab id that does not exist in its def.** The checker catches it only when the def is the patched one; with a stale def the chapter looks fine. maths ch09 shipped this way.
- **The base checker's 4-to-10 topic floor is wrong for Class 6**, where a chapter legitimately has 2 or 3. Fifteen chapters failed on it until the patch went in.
- **A stub chapter passes nothing but also fails loudly** - maths ch03 and hindi ch03 were both 12-topic title lists with zero items. Worth a "is this file a stub" check at the top of the pipeline.
- **A lane's chapter files are not the whole delivery.** English and science both failed in the merge on lab ids that lived only in their defs. A full tree patch is the only artefact that carries defs, word list and content together.

## The data loss, and what it cost

At 13:41 a lane was closed with five chapters of hindi existing only in its tree. ch01, ch02, ch04, ch05 and ch06 were destroyed and rebuilt. ch03 survived as a loose file and turned out to be a stub, so it was rebuilt too. From 13:47 every lane delivered each chapter as a file at its boundary, and nothing has been lost since.

## Class 5

Separate, and not part of this. The def package is secured as `c05-defs-package.zip` (sha `c01975b3`), 49 of 73 labs driven, tangram the one named open lab. One question is still unanswered: where the package was applied, if anywhere. On observed main there are no Class 5 changes and `reader/content/c05` does not exist, so the four Class 5 books open to nothing.
