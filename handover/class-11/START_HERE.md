# Class 11 handover: start here

**Who writes:** the lead session that built Class 11 so far. **For whom:** the AI that continues it. **What you deliver:** every
remaining Class 11 chapter as finished files in zip packages, which Noor (the founder) hands back to the lead. **How it reaches
the app:** the lead checks, repairs, pushes and opens the pull request. The supervisor merges.

Repository: `noor7037/netcyberai-core`. Branch: **`handover/class-11-start`**. Read from this branch only; `main` does not have
this work. GitHub is **read only** for you: no push, no branch, no pull request, no comment.

## 1. Where to begin

`CHAPTERS.md` (next to this file) lists all 336 chapters with their state and book file. **Do not rebuild anything marked DONE.**

1. **First package, small, so mistakes are caught early:** Physics `keph1.ch04`, `keph1.ch05`, `keph1.ch06`. Stop there, hand it over and wait
   for the lead's review.
2. After that, one subject at a time, from the top of `CHAPTERS.md` to the bottom, chapters in the listed order. One zip per subject
   (for English, Hindi and Geography, one zip per book).
3. In each subject, first do its NEEDS FIXING and DRAFT chapters, then TO BUILD.
   - A DRAFT passes the automatic checks. Read it in full against the book, apply section 4, improve it, and deliver it again.
   - NEEDS FIXING files are in `needs-fixing/`, in the same folder shape. The checker prints what is wrong. Known faults: Hindi
     `khar1.ch03.s1` has 19 of 20 test items, a wrong marks mix, key terms missing from diagrams, and two labs with wrong settings (one story
     loops for ever; one emotion word is not allowed). Geography `kegy2.ch04` has three empty explain steps, one worked example
     with under 2 steps, and key terms missing from diagrams.

**Two chapters are partly written: go on from there, do not start again.** In `started/`: Physics `keph1.ch04` (`c11-physics/ch04a.mjs`, `ch04b.mjs`:
topics 1 to 4 and their labs) and Chemistry `kech1.ch02` (`c11-chemistry/ch02a.mjs` to `ch02c.mjs`: topics 1 to 6; labs only in part a). They are written in the short
form of `skills/netcyber-content/scripts/author.mjs`; copy the folder to `content-inbox/` so the imports work. `ch03.mjs` and `ch01.mjs` beside them
show how the parts, the hook and the chapter test are joined into one chapter. Nobody has checked these parts. The delivered files are
still the two JSON files of section 3.

**Corrections still open in finished files (do them with that subject):**
- Political Science `keps2.ch02`, `ch03`, `ch04`: the text must say that one-third of Lok Sabha and state assembly seats for women **is law** (106th
  Amendment, 2023), in force after the census and delimitation. It must not be shown as only a proposal. Read the official text first.
- Templates already made for chapters not written yet; use them before making new ones: Chemistry ch02 `beamtube`, `hydrogenlines`,
  `matterwave`, `orbitalcloud`, `orbitalfill`, `photocell`; Mathematics `arcwrap`, `argand`, `flipline`, `unitpoint`; Physical Education ch03
  `flowbench`; History ch03 `mixunits`, `relaypost`, `seedleft`; Hindi ch03 `continuity`. Physics ch04: `mechbench` already has the modes
  galileo, impulse, lift and bank.

## 2. Read before writing (all on this branch)

1. `reader/CONTRACT.md` and `labs/CONTRACT.md`: the exact file formats. The checkers enforce them.
2. `docs/family-app/handover/LESSONS.md`: mistakes already made once.
3. `skills/netcyber-content/references/`: `pedagogy.md` (Class 11-12 band), `subject-playbooks.md`, `questions.md`, `diagrams.md`, `hindi.md`,
   `labs.md`, `review-rubric.md`. Open `lab-library.md` when choosing labs.
4. `docs/family-app/21_CLASS_11_12_CONTENT_PLAN.md`.
5. `handover/class-11/notes/<subject>.md`: templates, gaps, doubts and book mistakes for your subject.
6. **Two finished chapters as the depth standard:** `reader/content/c11/physics/u.c11.physics.keph1.ch01.json` with its labs file
   `labs/defs/c11/physics/u.c11.physics.keph1.ch01.json`, and the first DONE chapter of the subject you are building.

`references/class-11-12-brief.md` was written for the lead's own builders. Its content rules hold; its folder paths, branches,
commits and reports do not. **This file wins wherever they differ.**

## 3. What to hand back

One zip, the same folders as the repository, and nothing else in it:

```
reader/content/c11/<subject>/<key>.json     the lesson, one file per chapter
reader/content/c11/<subject>/book.json      only if you added a chapter's catalog link
labs/defs/c11/<subject>/<key>.json          that chapter's labs (replaces the outline file that is there now)
labs/templates/<id>.js                      only NEW lab templates you made
REPORT.md                                   see below
```

- File names are exactly the keys in `CHAPTERS.md`. Never invent a key. Whole files, never fragments or "rest unchanged".
- **Do not include** `labs/index.json`, `labs/catalogue.json`, `reader/content/books.json`, any `index.json` or `search.json`, app code, tests or book
  PDFs. The lead generates the first five.
- `REPORT.md`: chapters delivered; the book file read for each; the checker output for each, copied, or "not run"; new templates, one line
  each; what is missing, doubtful or not checked. Say plainly what failed. An honest gap costs minutes; a hidden one costs a day.

## 4. Quality rules (a chapter that breaks one comes back)

**Source**
- Open the chapter's book file (last column of `CHAPTERS.md`) and read all of it first. **Never write a chapter from memory.** If you cannot
  open it, ask Noor for that one file by name, or skip the chapter and list it as blocked. Where the link is a book's front pages
  (`…ps.pdf`), find the chapter's own file on ncert.nic.in.
- Cover every section, activity and exercise theme. Compare with `data/catalog/cbse-2026-27-classes-11-12-*.csv` where rows exist.
- Teach in your own words. Copy no passage, poem or story from the book. No invented facts, quotations or claims about exams. Practice
  figures are labelled as practice figures.

**Lesson**
- 6 to 9 topics as a rule (4 to 10 allowed). Each: retrieve, hook with a close, explain, an animated diagram, a lab after the first explain, a
  worked example with a faded step, guided practice, a misconception, at least 3 key points, 8 check items. Chapter test: 20 items in
  the marks mix the checker asks for (about 50% competency, 20% plain MCQ, 30% written).
- Wrong options are mistakes real students make, of the same kind and length as the right answer. No jokes.
- Solve every question again from the start without looking at the key.

**Diagrams**
- At least half draw the real thing: an object, scene, cross-section, graph or document. Boxes with arrows: at most a third, only for a true
  flow or tree. Something meaningful moves. No text over lines, faces or edges. Look at each one in English and in Hindi.
- Never draw India's outline or borders by hand: use the library's map templates, or a plain scheme without an outline.

**Labs**
- Keep an existing lab only if it matches the topic's intent completely. Otherwise build a new one. The child changes something in a drawn
  scene or graph and sees a result that a stated rule works out. Not rows of buttons over text.
- At most a quarter of a chapter's labs are sorting, matching or ordering.
- New template: `labs/templates/<id>.js` with a `meta` block, like `labs/templates/dimension.js`; named for what it does; the id must not exist in
  `labs/templates/`. Never change an existing template. Add `.<root class> > * { flex: 0 0 auto; }` and check it at 390 px wide.
- Text such as `'en || hi'` inside a lab's `config` is not split for you: write `{ "en": …, "hi": … }`.

**Look and language**
- Only these colours: ink #1C1B1A, saffron #E8702A, deep #C2410C, teal #0F766E, plum #6D28D9, blush #B42318, sky #0369A1; tints #E4F3EA #FBF1D3
  #EFE9FB #FBE6E3 #E3EEF9; paper #FFFDF9; line #E7E1D6. No gradients. No QR, NFC or hardware ideas.
- Every text in English and Hindi. Hindi is spoken Hindi with the NCERT term, the English word in brackets the first time, and तुम throughout.
- No images and no paid services. Leave the image rows of the labs file, matched to your topic numbers.

## 5. Checks (Node 20; from the repository folder with your files copied in)

```
npm ci
node reader/scripts/check.mjs reader/content/c11/<subject>/<key>.json
node labs/scripts/check.mjs labs/defs/c11/<subject>/<key>.json
node labs/scripts/index.mjs && node reader/scripts/index.mjs && node reader/scripts/check_books.mjs
node reader/scripts/diagram-tool.mjs extract reader/content/c11/<subject>/<key>.json out
node reader/scripts/diagram-render.mjs out out-en.png en      (then hi; look at both pictures)
node labs/scripts/smoke.mjs <template id>                     (each new template)
node handover/class-11/play/<subject>.mjs labs/defs/c11/<subject>/<key>.json en <part of a lab id>    (then hi)
```

The last three need `npx playwright install chromium`. All must report 0 problems.

**Playing the labs.** `labs/scripts/play.mjs` plays only `dimension`, `sigfig` and `powers` and leaves out every other template. Do not use it. Each subject has
its own player in `play/`, written by that subject's builder. It knows the moves of that subject's templates; for a new template or mode, add
its moves in `moves()`: the presses, slider values or drag points that satisfy each step's `target` and `expect`. The arguments differ a little between
players, so read the top of the file. A lab passes when the player prints `finished`, in English and in Hindi. Opening on step 1 is
not a pass. Play one lab at a time where the player takes a lab name: all at once on a busy computer times out and looks like a fault.
Only the Physics player has been tried again from this folder. If you cannot run commands, say so in `REPORT.md`;
the lead then runs them, and the first package matters even more.

## 6. Subject notes that change the work

- **Economics:** Class 11 is Statistics (`kest1`) plus Introductory Microeconomics (`leec2`, 5 chapters). For `leec2` create both files with the
  keys in `CHAPTERS.md` and add `"leec2"` to `parts` in `book.json`; outlines to look at are the `leec2` files in `labs/defs/c12/economics/`. `keec1` (Indian Economic Development)
  is Class 12 in CBSE: last.
- **English and Hindi:** `ch01.s1`, `ch01.s2` are separate chapters. Give every lab in them its own name, since lab ids leave the section out.
- **Home Science, Physical Education, Fine Art, Biotechnology:** there is no outline labs file, so you create it.
- **Physical Education, Fine Art, Home Science, Biotechnology, Computer Science, Informatics Practices:** no `catalog` block in `book.json`.
- **Formative-only CBSE topics with no NCERT chapter** (Digestion and Absorption; s- and p-block; Gaseous State; Mathematical Induction; Minerals and
  Rocks), Boolean logic, and the Hindi book अभिव्यक्ति और माध्यम: not part of this work. The lead decides them later. Do not invent keys.

## Lessons from the reviews

Read every file in `reviews/` before you build another chapter. The faults listed there must not come back in any subject.
