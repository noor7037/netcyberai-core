# Universal instructions: build a NetCyberAI chapter for Class 4, 5 or 6

**Who / for whom / what:** written by Claude Code (build lead), 15 Dec 2026, for any outside AI that builds Family app
chapters for Classes 4, 5 and 6, and for Noor, who hands the work out. It sets the whole process, every rule and the
checks, so a writer can build a chapter to the Class 1–3 and Class 10 standard without asking anything.
**How to work:** this file applies to every class and every chapter. Read it in full, then the class file
(`CLASS_4.md`, `CLASS_5.md` or `CLASS_6.md`), then `01_LANGUAGE_HINGLISH.md`. Where this pack and
`reader/CONTRACT.md` disagree on the file format, the contract wins; where they disagree on language, the Hinglish
guide wins (it is the founder's newest rule). Every rule below names the repository file it comes from.

---

## 0. What you are building

One chapter = two files, written at their real paths in the repository:

| File | Path | Format |
| --- | --- | --- |
| The chapter (what the child reads, sees, hears and answers) | `reader/content/c0N/<subject_id>/<chapter key>.json` | `reader/CONTRACT.md` |
| The chapter's labs (guided simulations) | `labs/defs/c0N/<subject_id>/<chapter key>.json` | `labs/CONTRACT.md` §3 |

Plus, once per subject: `reader/content/c0N/<subject_id>/book.json`, and the regenerated index files (§10). Plus, only
when no lab template fits: a new template `labs/templates/<id>.js` and its entry in `labs/catalogue.json`.

The child learns alone on a parent's phone (360 px wide upwards), in English or Hindi, with the phone's voice reading
the lesson aloud. The chapter is **not a textbook**: every topic is taught by a picture that carries the whole idea, a
lab the child operates, and questions whose every option explains itself (`skills/netcyber-content/SKILL.md` §0,
founder feedback of 9 Nov 2026).

**The standard you match:**

- **Structure and band:** the Class 3 chapters in `reader/content/c03/` (the Preparatory reader, `reader/CONTRACT.md`
  "Preparatory reader: Class 3 (Classes 3–5)").
- **Depth and craft:** the Class 10 Science chapters in `reader/content/c10/science/` and the approved model topic
  `skills/netcyber-content/assets/example-topic.json` with `example-labs.json` (SKILL.md §0: "the reference standard is
  Class 10 Science").
- **The worked example** in `02_PROMPTS.md` §4 shows one real Class 3 topic, what in it meets the bar and what does not.

---

## 1. Read first, in this order

| # | File | Why |
| --- | --- | --- |
| 1 | This file | The process and the rules |
| 2 | `CLASS_4.md` / `CLASS_5.md` / `CLASS_6.md` | Your class: the child, the vocabulary, every chapter and its starting topics |
| 3 | `01_LANGUAGE_HINGLISH.md` | How every Hindi string is written (new rule, replaces "spoken Hindi" for these classes) |
| 4 | `reader/CONTRACT.md` | The exact chapter format. It overrides any format detail here |
| 5 | `labs/CONTRACT.md` | The exact lab format and the template contract |
| 6 | `docs/family-app/handover/LESSONS.md` | 45 mistakes earlier writers made. Repeating one is a failure |
| 7 | `docs/family-app/handover/feedback/` (every file) | Review notes from earlier batches |
| 8 | `skills/netcyber-content/references/` — `pedagogy.md`, `diagrams.md`, `questions.md`, `labs.md`, `subject-playbooks.md`, `research.md`, `review-rubric.md`, `lab-library.md` | The craft, one reference per phase |
| 9 | `skills/netcyber-content/assets/example-topic.json`, `example-labs.json` | The approved depth, voice and shape |
| 10 | `reader/content/c03/<your subject>/` (two chapters) | The nearest finished band |

Read the references when their phase comes (§3); do not load all of them at once.

---

## 2. Where everything lives: folders, names and IDs

| Thing | Where / pattern | Example |
| --- | --- | --- |
| Class folder | `c` + two digits | `c04`, `c05`, `c06` |
| Subject ids | `src/lib/family/subjects.ts` | `mathematics`, `evs`, `english`, `hindi`, `science`, `social_science`, `sanskrit` |
| The syllabus (the only chapter list) | `data/content/universal/syllabus/chapters.csv` (scope `core` in `books.csv`) | — |
| Chapter key (never change, never reuse) | `u.c<NN>.<subject_id>.<book code>.ch<nn>`; unnumbered items `.x<nn>` | `u.c04.mathematics.demm1.ch01` |
| Book codes | `books.csv`: Class 4 `demm1 deev1 desa1 dhve1`; Class 5 `eemm1 eeev1 eesa1 ehve1`; Class 6 `fegp1 fecu1 fees1 fepr1 fhml1 fsde1` | — |
| Chapter file name | exactly `<chapter key>.json` (checker) | `u.c05.evs.eeev1.ch03.json` |
| Topic id | `t01`, `t02` … (checker: `^t\d\d$`) | `t03` |
| Topic's NCERT section | `topic.ncert[0]` = the `n` of that topic in the chapter's `labs/defs` file (Class 3 checker: "lab topic does not match syllabus topic") | `"ncert": ["1.2"]` |
| Item id | unique in the chapter; use `c<NN>-<subject>-ch<nn>-q<nn>` for checks, `…-g<nn>` for guided, `test-q<nn>` for the chapter check | `c04-math-ch01-q07` |
| Lab id | `c<NN>-<subject_id>-<book code>-ch<nn>-<slug>` (`labs/CONTRACT.md` §3) | `c04-mathematics-demm1-ch01-angles` |
| Diagram CSS prefix | unique per diagram: `<chapter>t<NN>d<N>-` (`references/diagrams.md`, LESSONS 26) | `m4c1t2d1-` |
| Open-licence photo | `labs/assets/c0N/<subject>/PH-c0N-<subject>-chNN-<slug>.webp` + `.640.webp`, credit in words, row in `CREDITS.csv` (`CHATGPT_BRIEF.md` §5.2) | `PH-c05-evs-ch03-paddy-field.webp` |
| Founder images | only names that exist in `labs/assets/c0N/<subject>/`. **None exist yet for Classes 4–6**: do not name any `C04-…` image | — |
| NCERT text (read, never copy) | `labs/.work/txt/<book code><NN>.txt` in the `NetCyber-Content` workspace (not in git); else the PDF in `books.csv` | `demm101.txt` |

---

## 3. The process, step by step

Do the steps in order. Each ends with a gate; do not go on until it is true.

### Step 1 — Syllabus mapping

1. Your scope (a chapter, a subject or a class) comes **only** from `chapters.csv`. Print it:
   `node skills/netcyber-content/scripts/queue.mjs init --class 4 --subject mathematics` (or `--class 4` for all).
   Never invent, merge, rename or skip a chapter (SKILL.md §1a). The class file lists every row.
2. Open the chapter's existing lab file `labs/defs/c0N/<subject>/<key>.json`. Its `topics` (`n`, `title`) are the
   **starting topic split**, already cut from the NCERT section headings; its `labs` are starter labs; its `images` are
   image ideas. Keep the `n` values: your topics carry them in `ncert`.
3. Check the CBSE/NCERT curriculum of the session for anything dropped (`references/research.md`).

**Gate:** you have the chapter key, title, book code, the starting topics with their `n`, and the NCERT text open.

### Step 2 — Research the chapter

Read the NCERT chapter end to end. List every section, every activity and its real number, every "let us do / think /
try" box, every exercise theme, every new word. List the mistakes children of this class really make on it
(`references/questions.md` distractor bank, `references/subject-playbooks.md`). Activity numbers come from the text,
never from memory (LESSONS 2).

**Gate:** every NCERT section and activity is in your list.

### Step 3 — Plan the chapter (`PLAN.md`) and its words (`TERMS.md`)

Write the plan before any JSON:

- 3–10 topics (Classes 4–5) or 4–10 (Class 6), each one idea a child finishes in one sitting (§4). Start from the lab
  file's split; merge or split only with a reason, and keep each topic's `ncert` id.
- For every topic: the hook scene; the full-topic diagram(s) (what each shows, which key term sits where); the lab
  (existing lab, a better config of an existing template, or a new template) or the one-line reason for no lab; the
  worked example (where the band needs one); the misconception; the 8 check items by outcome and Bloom level.
- The chapter hook and the topic whose `close` answers it (`hook.answered_in`).
- The chapter check blueprint (§4, §7).
- `TERMS.md`: one line per concept — English term, the Hindi-mode word (`01_LANGUAGE_HINGLISH.md` §3), a one-line gloss
  in both languages. Every topic and every lab uses exactly these words (SKILL.md §3, LESSONS 15, 30).

**Gate:** every topic has a visual plan and a lab decision; every hook is answered somewhere.

### Step 4 — Labs (before topics, because topics point at lab ids)

Follow `references/labs.md` and `labs/CONTRACT.md` §3–§4:

1. Keep the starter labs that model the idea honestly, rewrite their words to your `TERMS.md` and the Hinglish guide
   (LESSONS 36: never leave a starter file unchanged), improve weak ones, add the missing ones.
2. A lab is **predict → do → explain → check → explore**, 5–10 steps. Every `do` step's `target` and `expect` must be
   declared by the template's `keys()` for your config (LESSONS 29, 38). Lab check items use `answer: <index>`,
   `why: {en, hi}`, `wrong: ["", {en, hi}, …]` (LESSONS 37).
3. No template fits? Build a general, reusable one (§6.3). Never leave a topic without the lab it needs (founder,
   11 Nov 2026).

**Gate:** `node labs/scripts/check.mjs labs/defs/c0N/<subject>/<key>.json` → 0 problems.

### Step 5 — Write the topics

One topic at a time, both languages together, in the band's step order (§4). Write the English below the class level
first (`references/pedagogy.md`: "assume the real child", many read 1–3 years below their class), then write the Hindi
fresh from the idea, never word by word (`01_LANGUAGE_HINGLISH.md`).

**Gate:** the topic passes the reader checker on its own (assemble the chapter and run §8).

### Step 6 — Visuals for every topic

Every topic has at least one `diagram` step that lets a child explain the **whole topic with the text covered**, with
every `terms[].en` shown as a label (the checker fails a topic otherwise). Rules in §5.

### Step 7 — Questions and the chapter check

8 check items per topic, the guided item, the faded "your turn" item (where used) and the chapter check, written to
§7. Solve every item twice yourself, on paper, before you write its key (LESSONS 41–44).

### Step 8 — Validate

Run every command in §8 and fix until each is clean. Read every line the checkers print.

### Step 9 — Self-review

Review the chapter against `references/review-rubric.md` and the QA checklist (§10) as a strict examiner: re-solve every
answer, read every Hindi sentence aloud in your head, look at every diagram at 360 px in both languages, play every lab
in guided mode.

### Step 10 — Hand off

One pull request per subject per class (for example `content/class-4-mathematics`), every chapter of that subject in
it, or one `.zip` of the changed files at their repository paths if you cannot open a PR (`CHATGPT_BRIEF.md` §0, §1).
The PR description: the chapter list with topics, labs (new templates named) and visuals; photos with licences; the
checker and smoke output pasted; an honest "Unsure" list. Never merge, never push to `main`, never run history-changing
git commands. Then continue with the next subject without waiting.

---

## 4. The band rules for Classes 4, 5 and 6

Sources: `reader/CONTRACT.md` (Preparatory section and §2–§4), `skills/netcyber-content/references/pedagogy.md`
(band table), `docs/family-app/12_CONTENT_FACTORY.md` (band table), `reader/scripts/check.mjs`.

> **The checker knows both bands.** `reader/scripts/check.mjs` runs Classes 4–5 through the Preparatory rules with this
> pack's additions, and Classes 6–8 through the topic rules with the middle-band test (gap G1, closed; proved by
> `test/content/reader-check-bands.test.ts`). Class 3 keeps its own rules. Everything in the "Required by the checker"
> row fails a chapter.

| | **Classes 4 and 5 (Preparatory)** | **Class 6 (Middle)** |
| --- | --- | --- |
| Profile | Class 3's Preparatory contract | Contract §2–§4 topic rules, with the 6–8 band's test and tone |
| Topics per chapter | 3–10 | 4–10 |
| Minutes per topic | 8–15 | 10–15 |
| Steps, in order | `hook` → `explain` → `diagram` (+ `figure` if a photo helps) → `worked` (Maths) → `lab` or `why_no_lab` → `guided` → `misconception` → `keypoints` (2–4) → `close` | `retrieve` (first) → `hook` → `explain` (`plain` then `board`) → `diagram`(s) → `figure` → `activity` (NCERT activities) → `worked` with `faded` → `lab` → `guided` → `misconception` → `keypoints` (3–6) → `close` |
| Required by the checker | hook, explain, diagram, guided, misconception, keypoints (2–4), close; lab (after explain) or `why_no_lab`; `worked` with `faded` in every Mathematics topic; `retrieve` first from topic 2 on; 8–15 minutes | retrieve (first), explain, worked (with faded), guided, misconception, keypoints (3–6), diagram; lab (after explain) or `why_no_lab`; 10–15 minutes |
| Required by this pack too (the checker cannot see it) | `worked` with `faded` in any EVS topic with a calculation | — |
| Never | `examtip`, `ar`, `short`, `long`, "exam", "board", marks talk | `examtip` (no board exam in Class 6), `ar`, `long` |
| Topic check | 8 `mcq`, draw 5, pass **3**, calm unlimited retry; 3–4 options (4 preferred) | 8 auto-marked (`mcq`, `case`), draw 5, pass **4**; `mcq` has exactly 4 options |
| Chapter check (`test`) | "Chapter Check", 8–10 `mcq` (checker), `pass: 0.6`, never called an exam | 20 items (decision D2), `pass: 0.7`: about 12 `mcq`, 3–4 `case` (2–3 parts), 3 `short` (2 marks), and 2 "thinking questions" (Bloom analyse or evaluate, as `mcq` or `case`). Still no `ar`, `long` or exam talk. The checker requires exactly 20, at least 2 `case`, at least 2 `short` and at least 1 thinking question |
| Bloom mix (rough) | 30 remember / 35 understand / 25 apply / 10 analyse | 20 / 30 / 25 / 20 analyse / 5 evaluate |
| Sentences | 8–12 words, one idea each | clear short paragraphs; every term defined where it first appears |
| Concrete → pictorial → abstract | CPA heavy: object or scene, then picture, then symbol | pictorial → symbolic; return to a picture for each new idea |
| Labs | predict → observe → explain | inquiry with scaffolds: question, plan, data, claim |
| Lab share | at most 30% of a chapter's topics without a lab (checker rule) | same |
| Answer position | no option index holds more than 35% of a chapter's answers | same (checker rule for both bands) |
| Diagram labels | `font-size` 13+ on a ~360 viewBox (the checker fails anything under 12 at phone width) | 13+ (the checker fails anything under 11 at phone width; a draft gets a warning) |
| Exam talk | none | none; a "thinking question" only |

Every band: no LaTeX, no web address, no greetings, names or screen notes (§9), bilingual everything, spoken Hindi words
checked by the checker for Classes 1–8 (a failure, not a warning).

---

## 5. Visuals: diagrams, animation, photos, colour

### 5.1 The full-topic diagram (every topic, at least one)

Format: a `diagram` step with one inline `<svg viewBox="0 0 360 H">` (H about 220–420), `texts`, `caption`, `alt`,
`notice` (`reader/CONTRACT.md` §3, `references/diagrams.md`).

- **Whole topic, cover-the-text test:** a child who sees only the diagram(s) can tell the whole topic: every key term
  labelled with its short meaning, every stage of a process drawn, cause beside effect, before beside after. Use two or
  three diagrams when one cannot carry it.
- **Not a box of words:** show the thing itself — the place-value blocks, the number line, the leaf with its veins, the
  map with its arrow (LESSONS 33).
- **Words only as labels:** every word is an empty `<text data-t="key" …/>` filled from `texts[key]` `{en, hi}`; a
  `<text>` may hold only digits, symbols or a formula directly (checker).
- **Size:** viewBox about 360 wide, labels 13+ (LESSONS 34), under 12 KB (checker limit 14,000 characters), short
  labels (≤ 4–5 words).
- **Forbidden inside the SVG:** `<script>`, `on…=` handlers, `<image>`, `<foreignObject>`, external `href` (checker).
- **Exactness:** compute coordinates; right angles are right, equal lengths equal, arrows the way things move, north
  arrow on maps, true colours (`references/diagrams.md` "Exactness by subject").

### 5.2 Motion (2D animation)

- CSS `@keyframes` inside the SVG's own `<style>`, gentle 2–4 s loops, on what really moves: a seed sprouting, water
  going round the cycle, a number-line hop, a shadow turning with the Sun (`references/diagrams.md`).
- **Prefix every class and keyframe name** with the diagram's own prefix; a shared name once blanked a whole chapter
  (C499, LESSONS 26).
- The reader turns motion off under reduced motion, so the still frame must tell the whole story too.
- Classes 1–3 were redrawn as friendly scenes with gentle motion (C527); Classes 4–5 keep that warmth with more real
  detail; Class 6 adds measurement and labels of parts.

### 5.3 Colour (locked)

The Family app lesson palette only (founder, 9 Nov 2026; `reader/CONTRACT.md` §3; `references/diagrams.md`):

| Role | Colour |
| --- | --- |
| Ink (lines, text) | `#1C1B1A`; muted `#4B5563`; line `#E7E1D6`; paper `#FFFDF9` |
| Action, rays, the thing that moves | saffron `#E8702A` (saffron-deep `#C2410C` for text) |
| Correct, current, healthy, progress | teal `#0F766E` |
| AI and special highlights | plum `#6D28D9` |
| Warning, wrong | blush/red `#B42318` |
| Water, sky | sky `#0369A1` |
| Tints for areas | `#E4F3EA` `#FBF1D3` `#EFE9FB` `#FBE6E3` `#E3EEF9` |
| Extra illustration colours for scenes (Classes 1–5, `CHATGPT_BRIEF.md` §5.1) | sunshine `#FFD23F`, leaf `#22C55E`, cyan `#02CFF9`, coral `#FF6B57` |

**No navy or dark-blue themes and no gradients** in diagrams, labs or pages. Never use colour as the only difference:
add a shape, pattern or label (`docs/family-app/13_IMAGE_GUIDE.md` §3.9).

### 5.4 Photos and images

- **Founder images:** none exist yet for Classes 4–6 (`labs/assets/` holds Class 10 only). The image ideas in
  `labs/defs/…` `images` and `data/content/universal/image-plans/All-classes-images.csv` are for later; do not name
  them in a `figure` or `hook.image`.
- **Open-licence photos** where the real thing matters (a real paddy field, a real compass): Wikimedia Commons (CC0,
  CC BY, CC BY-SA, public domain), Unsplash, Pexels, Pixabay, Indian government or NASA public-domain images. Never
  Google Images or random sites; never an identifiable child, a logo or brand packaging. WebP at 1280 px plus a 640 px
  copy, named `PH-…`, `"credit": "<author>, <source>, <licence>"` in words, the source address only in `CREDITS.csv`
  (`CHATGPT_BRIEF.md` §5.2; the checker refuses a `PH-` photo without a credit).
- Captions, `notice` and label pins describe only what the image really shows (LESSONS 27).

### 5.5 3D

There is no 3D file format in a chapter. 3D comes through lab templates only: `solids` (turn, unfold and fill solids;
canvas, three.js optional with a canvas fallback) and `sky` (Sun, Earth and Moon; three.js r128 with a 2D fallback)
(`references/lab-library.md`). In a diagram, draw solids in 2D with dashed hidden edges (`references/subject-playbooks.md`).
Never write 3D code or model files into content (`docs/family-app/12_CONTENT_FACTORY.md` §1: no AI-written 3D or code).

---

## 6. Labs, simulations and interactive elements

### 6.1 What counts as interactive in a chapter

| Element | Step / place | Interaction |
| --- | --- | --- |
| Lab (simulation) | `lab` step → a lab id in the chapter's `labs/defs` file | the child operates a template; guided steps; `done` marks the step |
| Guided question | `guided` | answer with a hint first |
| Faded worked example | `worked.faded.item` | the child supplies the one missing step |
| Retrieval question | `retrieve` | one quick question from an earlier topic or class |
| Topic check | `check` | 5 drawn from 8, gate, calm retry |
| Chapter check | `test` | end of chapter |
| Animated diagram | `diagram` | watch; motion off under reduced motion |
| Labelled photo | `figure.labels` | numbered pins with a bilingual legend |

### 6.2 Choosing a lab

1. Open `skills/netcyber-content/references/lab-library.md` (59 templates: config, targets, events). Pick the one that
   **computes** the idea honestly (`references/labs.md` §1).
2. Your class file names the templates that fit each subject.
3. A `lab` step comes **after** the explain step that names the idea (checker), with `before` (what to predict and
   watch) and `after` (what it showed), both bilingual.
4. `why_no_lab` only when doing adds nothing beyond the diagram, in one honest bilingual line; at most 30% of a
   chapter's topics. "A screen cannot replace a walk in your school" is honest; "time ran out" is not.
5. Never show an answer, a formula or a method before the topic that teaches it (LESSONS 5); describe only what the
   simulation really does (LESSONS 31).

### 6.3 Building a new template (only when none fits)

`labs/CONTRACT.md` §2 and `PROMPT_BUILD_CHAPTER.md` §2a: copy `skills/netcyber-content/assets/template-skeleton.js` to
a **new** file `labs/templates/<id>.js` (never edit an existing template); general and configurable (for example "tap
to count and hear", not "count these mangoes"); `NCA_T.register({ id, css, validate, keys, demo, mount })`; every
visible word through `api.t` in both languages; `data-key` on every control; 44 px targets; keyboard usable; Family
colours via the CSS variables; reduced motion respected; works at 360 px; no network, no storage, no personal data;
honest maths and science. Test: `node labs/scripts/check.mjs --templates-only` and `node labs/scripts/smoke.mjs <id>`,
then look at `labs/.smoke/<id>-390-hi.png`. Add its `labs/catalogue.json` entry and name it in the PR.

---

## 7. Assessments

### 7.1 Every item

Format: `reader/CONTRACT.md` §4. Common fields: `id`, `type`, `bloom` (`remember | understand | apply | analyse`, plus
`evaluate` for Class 6).

- **`mcq`:** `q` {en, hi}; `options` [{en, hi}]; `answer` index from 0; `why` [{en, hi}] — **one per option**.
- The right option's `why` says why it is right, naming the idea. Each wrong option's `why` names the thinking that
  leads there and corrects it ("This counts the corners, not the sides…"); never "Wrong", never about the child
  (`references/questions.md`).
- Distractors are real mistakes children of the class make, of similar length to the answer; no joke options, no "all
  of the above"; exactly one right option (LESSONS 42); numbers that can exist (LESSONS 43).
- Spread the right answer: no index above 35% across the chapter. (The Class 3 files put every answer at index 0; do not
  copy that.)
- A Hindi option never adds a word or bracket its English lacks (checker, LESSONS 21).
- **`case`** (Class 6): `stem` with a scene, a small table or a source snippet written by you; 2–3 MCQ `parts`.
- **`short`** (Class 6 chapter check only): `q`, `marks` 2, `model`, `rubric` with one point per mark.

### 7.2 The topic pool (8 items)

Cover all the topic's outcomes, not one fact eight times; mix Bloom levels by the band; none repeated from the guided or
faded item. The reader draws 5 at random and a retry draws a fresh 5, so each item must stand on its own.

### 7.3 The chapter check

Interleave topics; every topic appears; at least one item uses a picture or diagram idea, one a real-life Indian
situation, and (Maths, EVS/Science) one a calculation. Sizes and mix: §4.

---

## 8. Validation: the commands to run

Run from the repository root with Node 18+ (no install needed for the checkers). Read every line printed.

```
node labs/scripts/check.mjs labs/defs/c0N/<subject>/<chapter key>.json          # 0 problems
node labs/scripts/check.mjs --templates-only                                      # only if you built a template
node labs/scripts/smoke.mjs <new template id>                                     # only if you built a template
node reader/scripts/check.mjs reader/content/c0N/<subject>/<chapter key>.json     # "ok"
node reader/scripts/index.mjs && node labs/scripts/index.mjs                      # regenerate the indexes
node reader/scripts/check_books.mjs                                               # "books: ok"
SMOKE_BOOK=c0N/<subject> node reader/scripts/smoke.mjs <chapter number>           # every topic, 390/1280 px, EN/HI (needs Playwright; else write "smoke not run")
node skills/netcyber-content/scripts/digest.mjs reader/content/c0N/<subject>/<chapter key>.json   # read it top to bottom
```

`book.json` for a new subject folder: `{ "id": "ncert.<book code>", "boards": ["CBSE"], "catalog": { "board": "CBSE",
"chapters": { "<chapter number>": "<catalog key>" } } }`. The catalog keys are the chapter rows for that class and
subject in `data/catalog/ncert-2026-27-classes-1-5.csv` (Classes 4–5) or the two `ncert-2026-27-classes-6-8-*.csv`
files (Class 6); `check_books.mjs` fails on an unknown key. Add `"list": "built"` as the Class 3 books do, so only built
chapters show while the subject is in progress (`reader/scripts/books-lib.mjs`); Claude Code removes it when every
chapter is in. Class 4–5 Hindi has catalog keys only for numbered lessons; Class 6 English keys carry units
(`cbse.c6.english.u5.ch04`): copy them, never build them by pattern. Ask Claude Code if a key is missing.

The work queue (`queue.mjs next / done / status`) re-runs these gates; use it when you work inside the
`NetCyber-Content` workspace (`docs/family-app/handover/README.md`).

---

## 9. Never (safety, copyright, fairness, app rules)

1. **Never copy** NCERT sentences, figures, exercises or examples, or any guide, coaching site or app. Retell stories and
   poems in your own words; teach the skills around them (`references/research.md`, `subject-playbooks.md` Languages).
2. **No invented facts**, dates, statistics, quotes or people. Unsure → leave it out (LESSONS 1).
3. **No web address** anywhere: text, captions, credits, SVG (only the SVG namespace). Credits are words (C501).
4. **No greetings, child's name or screen notes** ("tap to zoom", "open the lab"). The reader adds the teacher's lines
   and the first name itself and never reads screen notes (`docs/family-app/17_PERSONAL_TEACHER_FRAMEWORK.md`).
5. **Safe:** never ask a child to do something dangerous for real (fire, mains electricity, chemicals, heights, sharp
   tools): show it in a lab or a picture with an adult-only note (`labs/CONTRACT.md` §3).
6. **Fair:** names from every region, any gender in any role, festivals of many faiths rotated, every skin tone and
   ability; no stereotype, no pity story, no brand, no caste, no party politics (`SKILL.md` §4.10, `CHATGPT_BRIEF.md` §5).
7. **No fear:** no exam pressure, ranking or shaming; a wrong answer gets "here is the idea again" (`references/pedagogy.md`).
8. **No code in content** other than the SVG of a diagram; no AI-written 3D.

---

## 10. Definition of done and the QA checklist

A chapter is **done** only when every box is ticked and the checker output is pasted in the PR.

**Machine gates**
- [ ] `labs/scripts/check.mjs` on the chapter's labs file: 0 problems.
- [ ] `reader/scripts/check.mjs` on the chapter file: ok, 0 problems.
- [ ] Indexes regenerated; `check_books.mjs`: ok.
- [ ] Smoke run: every topic opens at 390 and 1280 px in English and Hindi (or "smoke not run" said honestly).

**Coverage**
- [ ] Every NCERT section, activity and exercise theme of the chapter is taught somewhere.
- [ ] Every topic of the lab file's split is kept (or the merge/split is explained in the PR).
- [ ] Nothing above the class (later classes' ideas only as a short "for the curious" note).

**Every topic**
- [ ] The band's steps in order (§4); the hook is a real Indian scene; the `close` answers it.
- [ ] At least one full-topic diagram; every `terms[].en` appears in a diagram label; animated where something moves;
      readable at 360 px in both languages; unique CSS prefix.
- [ ] A lab after the idea is named, or an honest `why_no_lab`; ≤ 30% of topics without a lab.
- [ ] Worked example with every step and a faded "your turn" where the band needs it.
- [ ] One misconception that children of this class really hold.
- [ ] 8 check items, all outcomes covered, every option explained.

**Correctness**
- [ ] Every answer key solved twice from scratch; exactly one right option each.
- [ ] Every number, unit, label, arrow and map direction checked; units as symbols (cm, m, kg, L, mL, ₹) in both languages.
- [ ] Answer positions spread (≤ 35% per index).

**Language**
- [ ] English: 8–12-word sentences (Classes 4–5), terms defined in place (Class 6).
- [ ] Hindi: city Hinglish by `01_LANGUAGE_HINGLISH.md`; one word per concept, matching `TERMS.md` and the labs; तुम
      register; no bookish word; written fresh, read aloud in your head.

**Safety and fairness**
- [ ] No copied text; no invented fact; no web address; no names, greetings or screen notes; nothing unsafe; contexts
      and names varied.

---

## 11. Terms used in this pack

| Term | Meaning |
| --- | --- |
| Reader | the chapter player (`reader/index.html`, `reader.js`) inside the Family app's Study tab |
| Chapter file | one JSON file per chapter: `reader/content/c0N/<subject>/<key>.json` |
| Topic | one idea, one sitting; `topics[]` in the chapter file |
| Step | one screen-part of a topic (`hook`, `explain`, `diagram` …) |
| `T` | a text object `{ "en": "…", "hi": "…" }`; every visible text is one |
| Lab | a guided simulation: a template plus a config plus steps, in `labs/defs` |
| Template | the reusable lab program in `labs/templates/<id>.js` |
| Check / gate | the topic's 8-item pool; 5 drawn; passing opens the next topic |
| Chapter check / test | `test.items` at the chapter's end |
| Band | the age group whose rules apply (§4) |
| Starting topic split | the `topics` already in the chapter's `labs/defs` file |
| `why_no_lab` | the one-line, bilingual reason a topic has no lab |
| Faded example | the worked example again with one step hidden for the child to supply |
| Misconception | a wrong idea children really hold: `wrong`, `right`, `why` |
| Hinglish | the Hindi-mode language: Hindi sentences with English terms (`01_LANGUAGE_HINGLISH.md`) |
