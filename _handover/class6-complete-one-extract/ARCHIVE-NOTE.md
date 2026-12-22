# Class 6 shared layer — v41

Cut 18 Dec 2026, 12:44 IST. Supersedes v40 (d5ae1d33), v39 (7630a548), v38 (6f2b6062), v37 (f2d4540e), v36 (68275b80), v35 (88058d0c) and every earlier cut; all of them are withdrawn. Do not take a file from any of them.

**Every hash in this note is generated from the archive it sits in**, and `MANIFEST.sha256` beside it carries all 254 files. If a hash here disagrees with a file you extracted, run `sha256sum -c MANIFEST.sha256` and believe the manifest, not your extract.

## What changed since v40 — one file, measure.js

| file | was | now | why |
|---|---|---|---|
| labs/templates/measure.js | 9d4c91c0 | 6fdfa1e3 | the object tray and the step's own controls were fighting for a 139px band at 370px wide, and four rounds of spacing fixes each moved the defect rather than removing it: the tray was squashed to 2px by flexbox, then clipped sideways by a nowrap scroller, then wrapped and sliced vertically. The answer was structural: **the tray is a chooser, not a permanent member of the band.** `showForStep` reads the allowed keys, treats an empty list as "show everything", and hides the tray, the slider cards, the actions row and the answer form unless the current step can use them. The trigger is a `MutationObserver` on `#guide` watching its step label, which fires exactly when `advance()` rebuilds the guide; the click timer stays only as a backstop. Proved on clinical and labthermo, en and hi, at 370x700 and 370x421: eight runs complete with the right reading, and the band holds one whole card at the slider step with the tray measured at height 0. |

**For whoever resumes Class 5**: this file is shared with the c05 measure labs, which were driven against 9d4c91c0. The rule applies at or below 420px and the fail-open covers a step that names no known control, so the risk is low - but re-drive one c05 measure lab at 370x700 before trusting the Class 5 lab numbers on this file.

**The lesson**: a template that reacts to a step change must observe the guide, not a timer after a click. All four measure-band faults came from the timer.

## What changed in v39 — one file, one expression

| file | was | now | why |
|---|---|---|---|
| labs/templates/grammar.js | f6a41c6c | b43b60ea | **v39's chip clause threw a ReferenceError and never ran.** It read `it.atags` inside `onClick`, where `it` is not in scope - `it` is a local of `check()`, `onWord()` and `reveal()`, not of the click handler. The chain short-circuited before the bad expression only for the chip the step names, which is why that chip worked and every other chip was silently dead. It now calls `boardIsWork(items[cur])`, the helper the other four guards use. Found by the c06 english lane with a per-tap reading: the refused-control tell is that a refusal nudges and a throw does nothing at all, and there was no nudge. |

**The lesson, and it is the third of its kind tonight:** `check.mjs` loads every template and validates every def, but it never clicks one. A scope error, a wrong field name or a dead branch inside a handler is invisible to every gate we have and shows up only as "the control does nothing". `it.tags` vs `it.atags` was the same class one release earlier.

## What changed in v39 — one file, one clause

| file | was | now | why |
|---|---|---|---|
| labs/templates/grammar.js | f3922613 | f6a41c6c | the tag CHIP guard was the last control that could not see the board. An item's expected tag set can need two different tags at one step - c02-english-bemr1-ch10 item d1 is `['', adjective, noun, '', '', adjective, noun]` - and a step's target names one string, so at `target: tag:adjective` the noun chip was refused and the item could never be tagged correctly. The chip guard now carries the same board-is-the-work test as onWord, check(), item navigation and next: a step that names any tag chip of this item opens every chip of it. Blast radius 7 steps in 6 labs: c02-english-bemr1-ch10 step 2, c03-hindi-chve1-ch05 steps 1/3/4, c04-english-desa1-ch07 step 1, c11-english-keww1-ch04s1 step 2, c12-english-lefl1-ch04 step 2. The other 11 tag labs need only one tag per item and were already unblocked by v38. |

## What changed in v38 — one file, two words

| file | was | now | why |
|---|---|---|---|
| labs/templates/grammar.js | 6745be87 | f3922613 | **the tag clause added in v36 never ran.** A runtime item carries its tag list as `atags` (`mount` builds `{ id, raw, answers, tile, tokens, atags, words, ... }`); the two clauses I added in v36 and v37 read `it.tags`, which is undefined on a runtime item, so `(it.tags || [])` was always empty and the clause always false. `validate()` reads `it.tags` correctly because it works on the raw def item; `mount` reads `it.atags` everywhere else in the file. Both clauses now read `it.atags`. Found by the c06 english lane with an A/B: same lab, same step, only that change, the word goes from "black, no tag" with the guard refusing it to "black, adjective" with `tagged:d1` ready. |

Lesson for anyone extending this file: **the def item and the runtime item are different shapes.** `validate()` sees `it.tags`; `mount()` and everything it hands to `render`, `check`, `reveal` and `onWord` see `it.atags`, `it.answers`, `it.tokens`, `it.order`. Read the shape you are actually holding.

## What changed in v37 — one file, and it is the completion of the same fix

| file | was | now | why |
|---|---|---|---|
| labs/templates/grammar.js | 8ce3ccf0 | 6745be87 | v36 let a child FILL the board on a step that names a tile, and then left them there. Sanskrit's drive on v36, with ch15-use's def unchanged, completed step 1 (`word:0 / built:u1`) and then could not leave item 1: `[data-key="answer"]` leaves the DOM once the item is solved, and both `item:<id>` and `next` were still refused because the step named a tile. So the board is the work here now applies to the way between items as well as to the controls on them: item navigation and `next` open with the board, exactly as Check does. Two disjuncts, no engine change, no def change. |

v36's proof still stands and is the reason this is a completion rather than a new idea: ch15-use's shipped def (`word:0 / built:u1`) filled all four tiles and fired Check, which it could not do on v35.

## What changed in v36 — three files



| file | was | now | why |
|---|---|---|---|
| labs/templates/grammar.js | 87e0ff1a | 8ce3ccf0 | **every build and tag lab in the tree was uncompletable.** See the section below; this is the largest single defect found in this project. |
| labs/templates/fork.js | fade524b | a4dc62a6 | the scene advance is now wired to the predict. fork was the one template v34's note listed as undiagnosed; 6 labs in c05 mathematics, driven at both heights. |
| labs/templates/bill.js | 217968bf | 4daf9606 | the guard asked `allowed('answer:*')` — a pattern treated as a key, so the money board refused every note it was meant to take. Fixed at the template, def untouched, driven at both heights. |

## The tile-mode defect, and why it took this long

engine `allowed(key)` is `s.kind === 'do' && L.matches(s.target, key)`: one target string per step. A grammar build step needs every `word:i` of the answer AND `answer`, because `built:<id>` only fires from Check. `keys()` declared no target that permits both, so:

- a step targeting `word:0` opened one tile and refused Check — the board could be filled and never submitted;
- a step targeting `answer` opened Check and refused every tile — the board could never be filled;
- a step targeting a tag chip opened the chip and refused the words it was meant to tag.

Static model over every def in v35, using `check.mjs`'s own `matches()`: **0 of 96 build labs and 0 of 19 tag labs completable.** Typing modes were unaffected because the textarea is never gated, which is exactly why the grammar class could close on transform and punctuate while every tile lab stayed dead, and why no drive ever caught it — the lanes that drove labs drove sort, match, sequence, placeup, fork, bill and typing modes.

The repair is four lines in grammar.js and **zero def edits**, which is what makes it a template fix:

- `onWord` — a tile tap is allowed when the step permits this tile, this item, `answer`, any tile of this item, or any tag chip of this item. The board-is-the-work test.
- `check()` — Check is the commit for this item, not a board control, so it opens when the step permits any tile or any tag chip of this item. A predict step still refuses it, because `allowed()` is false for every key there.

Measured, not inferred:

- **Proved:** c01-english-aemr1-ch01-i-clap-with (target `word:0`, expect `built:clap`) reaches done at 370x700 and 370x421 with its def untouched — on the base file it filled all six tiles and then refused Check. Three tag and build labs reached done at both heights on the base file before either disjunct was added. The c06 english lane's full sweep is 24 of 24 interactive labs proved to completion at both heights.
- **NOT proved: the tag-chip clause.** c02-english-bemr1-ch10-describing-words step 2 (target `tag:adjective`) still leaves its seven words untagged at both heights, five attempts each. It is shipped anyway because it can only widen permission on a step that cannot complete today — a step targeting a tag chip refuses every word it is meant to tag, so no working lab can regress — and because the alternative is leaving those steps dead. Treat it as open: the six labs with tag-targeted steps are c02-english-bemr1-ch10, c03-hindi-chve1-ch05 (three), c04-english-desa1-ch07, c11-english-keww1-ch04s1, c12-english-lefl1-ch04. If it turns out to be the instrument and not the file, the file is still correct; if it turns out to be the file, v37 carries the fix.

## The gate rule, restated with the new clause

- **For every item that must be placed, some do step's target must match it.** A card whose id no target matches can never be placed.
- **A wildcard target is safe only when the expect is a WHOLE-BOARD event** — `card:*`/`sorted`, `item:*`/`ordered`. Unsafe with an expect naming one item.
- **A two-tap placement must let the second tap through** when the first tap's target is the step's target.
- **NEW: a step that names any control of the current item opens every control of that item, and Check with it.** The step's target says which control the step is teaching, not which controls exist. If a template still refuses a control its step needs, the fallback belongs in the template, never in a def.

## Verified state

254 files, every hash in `MANIFEST.sha256`, `sha256sum -c` clean. Key ones:

| file | sha256 (first 8) |
|---|---|
| labs/engine.js | d7d07a87 |
| labs/styles.css | e5671476 |
| labs/scripts/check.mjs | 4dd73fdf |
| reader/reader.js | 286f73e7 |
| labs/templates/grammar.js | 8ce3ccf0 |
| labs/templates/fork.js | a4dc62a6 |
| labs/templates/bill.js | 4daf9606 |
| labs/templates/writing.js | 3412b1a0 |
| labs/templates/sort.js | b49dec01 |
| labs/templates/sortbins.js | 497fa5ec |
| labs/templates/match.js | 62266ddd |
| labs/templates/pairup.js | 82ceb019 |
| labs/templates/sequence.js | e1f9ff31 |
| labs/templates/lineup.js | f1cb8f98 |
| labs/templates/fractions.js | cf3a8f0d |
| labs/templates/measure.js | 9d4c91c0 |
| labs/templates/beaker.js | e72ce93e |

Checker on the full tree with this layer: templates 231 loaded, 0 with problems; template words 0.

## Known open, stated so nobody re-discovers it

- **26 def files carry checker problems in this base**: 23 under c05 (evs 9, hindi 11, mathematics 3), 2 under c04, and **c06/mathematics ch03**, the orphan chapter the maths lane carries — its patch repairs ch03 and its tree shows zero c06/mathematics problems. The c04 and c05 debt predates this archive and is Class 5 work, not a Class 6 blocker.
- **The tile-mode repair makes 115 labs completable that were not; it does not prove all 115 complete.** The four disjuncts are proved on the labs named above at both heights. Every lane holding a build or tag lab should drive it on v36 rather than assume.
- **A tile tap can be a silent no-op with no nudge**: a disabled tile (item solved or revealed) returns before `allowed()`, and a tap on a `<span class="gr-ghost">` has no `data-key` at all. "The chip is there, the tap does nothing, no nudge" does not mean the gate refused it. Read `S.step`, `S.fired` and the element's `disabled` first.
- **The word ledger** (`labs/scripts/hindi-baseline.json`) accepts 2,475 (file, token) pairs — 348 banned and 2,127 bookish — and 28 exemptions are stale. A clean run means "clean outside the allowlist". Use `--strict-baseline` to see a fix that took.
