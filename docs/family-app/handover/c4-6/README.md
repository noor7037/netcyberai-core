# Class 4, 5 and 6 content: handover pack

**Who / for whom / what:** Claude Code (build lead), 15 Dec 2026, for Noor. This folder is everything another AI needs
to build Class 4, 5 and 6 chapters to our standard (the Class 1–3 and Class 10 chapters already live).
**How to work:** the AI reads these files and builds one chapter at a time; Claude Code checks every chapter before it
goes in. Every rule here is taken from files in this repository; where they disagree, that is listed below.

## What you do, Noor

1. **Both decisions are made:**
   - **D1, how English words look in Hindi mode: decided by Noor, English letters.** Subject words stay in English
     letters inside the Hindi sentence: "हर fraction के दो हिस्से होते हैं". The whole pack, the example topic and the
     checker follow this.
   - **D2, the end-of-chapter test for Class 6: decided by Noor, 20 questions.** The pack and the checker follow
     this (still no board-exam parts: no assertion-reason, long answers or exam tips).
2. **Then give the AI one chapter**, using the chapter prompt in `02_PROMPTS.md` §1 (Claude Code fills in the chapter
   details for you from the class file). Start with Class 4 Maths chapter 5, the worked example.
3. **Tell Claude Code when a chapter comes back.** It runs the checks, fixes, and writes what the AI must improve next
   time into `docs/family-app/handover/feedback/`.

## What changes from before

**Hindi mode is now spoken city Hinglish**: subject words in English, the explanation in everyday Hindi, as a teacher
in Delhi or Mumbai talks. "भिन्न के अंश और हर" becomes "fraction में ऊपर वाला नंबर numerator है, नीचे
वाला denominator". Classes 1–3 and Class 10 were written in a more formal Hindi; this pack replaces that rule for Classes
4–6 (`01_LANGUAGE_HINGLISH.md`).

## The files

| File | What it is |
| --- | --- |
| `00_UNIVERSAL.md` | The rules for every chapter: process, file format, the lesson shape for each class, visuals and animation, labs, questions, checks to run, and the definition of done with its checklist |
| `01_LANGUAGE_HINGLISH.md` | How to write city Hinglish, with do and don't examples per subject |
| `02_PROMPTS.md` | Ready-to-paste prompts (one chapter, one topic, one lab) and a worked example |
| `CLASS_4.md` | Class 4: the child, the words, the labs and visuals, and every chapter (59) with its starting topics |
| `CLASS_5.md` | Class 5: the same, 54 chapters |
| `CLASS_6.md` | Class 6: the same, 84 chapters |
| `examples/c04-mathematics-ch05-t01.json` | One finished Class 4 topic (halves) built to this pack: the model to copy |

| Class | Chapters | Starting topics | Starting labs |
| --- | --- | --- | --- |
| 4 | 59 | 239 | 186 |
| 5 | 54 | 253 | 229 |
| 6 | 84 | 418 | 317 |

Chapter lists come from `data/content/universal/syllabus/chapters.csv`; starting topics and labs come from
`labs/defs/c04`–`c06`.

## Gaps (not covered up; each needs a fix or a decision)

| # | Gap | Effect | Who fixes |
| --- | --- | --- | --- |
| G1 | **Closed.** The chapter checker had no rules for Classes 4–8 and applied the Class 9–12 board rules to them | — | Done: `reader/scripts/check.mjs` now has a Class 4–5 band (Class 3 rules plus misconception, worked example in Maths, retrieval, answer spread, lab share, 8–10 item check) and a Class 6–8 middle band (20-item test, no exam tips, assertion-reason or long answers). `--labs` now works for Classes 3–5. Proved by `test/content/reader-check-bands.test.ts` |
| G2 | **Class 6 settled at 20** (Noor, D2), in the pack and the checker. Classes 4–5 follow this pack's 8–10 (the checker's rule); `12_CONTENT_FACTORY.md` still says 15 for Classes 3–5 and `pedagogy.md` 12–15 for Classes 6–8 | An AI reading those older files may pick another number | Claude Code: align `12_CONTENT_FACTORY.md` and `pedagogy.md` with the next docs change |
| G3 | Unnumbered Hindi-book items (Class 4 Hindi 10, Class 5 Hindi 7, Class 6 Malhar 3) have no catalog keys, and the book tools accept only numbered chapters. The Class 3 ones were never built | These items cannot be published yet | Claude Code: decide a key format and teach `check_books` it, or leave them out of scope |
| G4 | Class 6 Sanskrit is not in the app's subject list and has no catalog rows | Built chapters would not show | Claude Code, with the supervisor |
| G5 | No images: `labs/assets` is empty for Classes 4–6 and no image plan has prompts or picture names | Topics use drawn diagrams only; the queue's picture steps would fail | Later image round; the pack tells the AI not to invent picture names |
| G6 | NCERT chapter text for Classes 4–6 is only in `~/Downloads/NetCyber-Content/labs/.work/txt` (166 files), not in the repository; the Hindi PDFs' text is scrambled; `queue.mjs` prints wrong file names for the Class 6 English book (Poorvi, per unit) | An AI with only the repository has no chapter text | Give the AI the folder or the PDFs; Claude Code fixes the queue paths |
| G7 | The live Class 3 chapters have flaws the checker misses: every check answer is option 1, thin wrong-answer reasons, आप, bookish words. Some starter labs for Classes 4–6 use refused words (for example केवल) | Copying them would copy the flaws | The pack tells the AI not to copy these; a Class 3 clean-up is a separate task |
| G9 | Phone voices may read an English word inside a Hindi sentence with a Hindi accent or skip it (the reason the old default used Hindi letters) | "Teach me" in Hindi mode may sound odd on some phones | Claude Code: listen to the example topic on Android and iPhone before the first chapters go live |
| G8 | `books.csv` spells "Our Wonderous World" | Cosmetic | Claude Code, with the next syllabus change |

## Checks run on this pack

- Reader chapters, lab files for Classes 4–6, and the book index all pass, unchanged by this pack.
- The example topic passes the chapter checker under the Class 4 band, and its diagram was
  drawn at phone width in English and Hindi with no overlapping words.
- No example on the "Do" side of the language guide contains a refused or bookish word.
