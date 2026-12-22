# Merge notes, held by the C08 map/integration task

Things decided during the build that must be applied, or deliberately not applied, at merge.

## 1. Index regeneration (labs/index.json) - once, from the merged tree

Order: regenerate, then assert all five. If (a) or (d) fails, the tree is wrong, not the index.

- (a) the id set in the new index equals the id set in the defs, both directions, and the counts match;
- (b) no duplicate lab ids;
- (c) every lab id referenced by a reader `lab` step exists in the defs;
- (d) every lab's template exists in `labs/templates` (the index silently skips a lab whose template file is absent);
- (e) c08 only: every reader `lab` step's id is assigned in that chapter's def to the topic the step sits in - the reader topic's `ncert` section, or a section above or below it in the same numbering.

On the committed tree at e10febb9 the index and the defs are identical both ways (5,599 labs), 0 duplicates, and all 1,335 distinct lab ids referenced by the 336 reader files resolve. So any difference at merge is new.

(e) is the check that catches a def edited after its reader was built, which is exactly what the fix pack does when it removes borrowed lab ids from topic arrays. Run it on c08 only: book-wide it flags 34 pre-existing steps in c01, c03, c07 and c10 that this build did not cause (see §4).


Why it cannot be skipped: `labs/engine.js` line 90 fetches `index.json` and resolves the lab id from it, so a lab that exists in a def but not in the index has no entry for the player to load. The reader embeds `labs/index.html?embed=1#<lab id>`, so the child sees a lab step that cannot open. Run on the merged tree at 67 of 83 chapters: **5,599 entries before, 5,622 after**, 386 c08 labs in defs and 386 in the index, the gap closed to zero in both directions (no lab in the index that is not in a def), and every c08 entry carrying a topic title. `node labs/scripts/check.mjs labs/defs/c08` stayed at 0 files with problems across it.

It has to be run again after the last chapter lands, so the shipped index covers the finished book. No lane runs it: a lane regenerating it in its own tree writes a partial catalogue, which is exactly what the stale `index.json` and `search.json` files in these tarballs are.

## 2. reachprobe: one rule for the merge

A target that exists but has nothing painted inside it is "not drawn yet", not unreachable. When picking a hit point, skip children with `fill="none"` or `pointer-events: none`; when a target is created by a guided step, run the steps to that point (or plot the chart's rows) before hit-testing.

Four alarms today were the probe, not the product:
- **sort tray**: the v41 tray is a deliberate horizontal scroller (`overflow-x: auto`, scroll-snap, fade, `overscroll-behavior-x`). Scrolling the tray to each card and hit-testing the overlap gives 0 unreachable cards of 664 across the 79 c08 sort labs at a 372 stage, and 0 of 412 across c06's 51. reachprobe hit-tests at the card's centre without scrolling the tray, so every deck wider than the strip reads as bucket 3.
- **data bars**: `bar:N` groups hold only a `fill="none"` focus rect until the lab plots a row (`show: 0` labs). Not hit-testable by SVG default, correctly, because no bar exists yet. Once plotted, the same group hit-tests.
- **data bars, unplotted**: see §5 - the confirming case, with the lane's screenshot.
- all of them share the same signature: inStage true, self false.
- **maths hegp2 ch05 mean lab, `bar:4`** (second worked example): the bar is a dashed placeholder with `fill="none"` until the Add button reveals it, so a probe that hit-tests without running the steps lands on the svg and calls it unreachable. Same reading as the sort tray and the unplotted data bars: a target with nothing painted inside is not drawn yet. Nothing was changed in the template or the def, and nothing should be.

Do not change reachprobe mid-build; the lanes depend on its current output. Apply this at merge.

## 3. Class 6 trims made against a non-defect

Class 6's english ch14 and ch15 were cut to 6 cards to dodge the sort overflow. The tray scrolls, so the trimming was not needed. Record it; do not undo it (the decks read fine at 6).

## 4. Pre-existing reader/def placement drift, for whoever owns c01/c03/c07/c10

34 lab steps sit on a topic their def assigns elsewhere, e.g. c07 maths ch03 t01 cites 3.1 but its lab belongs to 3.2; c01 english ch07 t03 cites 7.3 and its lab sits on another topic. Not c08, not caused by this build.
Two of the 34 are a different bug: c10 science ch07 t05 and t09 carry `ncert: ["en","hi"]` instead of section numbers - a data error in a shipped chapter.

Second pre-existing item, found while checking the hindi arrival: 25 places in the social_science defs where a topic's `labs` array lists a lab whose own `topic` field points at a different topic (hees1 ch05-ch07, hees2 ch01-ch08). All 25 are unchanged from e10febb9, so this build did not cause them. No functional effect found: `labs/scripts/index.mjs` builds the catalogue from each lab's own `topic`, and the reader placement rule in check.mjs does the same, so the extra array entry is inert. Worth knowing because a reader built on those topics will be checked against the lab's `topic` field, not the array.

Worked example, decided: hees2 4.4's array lists three labs while the labs' own `topic` fields put two of them on 4.2 and 4.3. The lane followed the labs' fields and moved nothing, which is correct: 4.2 has courts, 4.3 has civcrim and appeal, 4.4 has sc. Nobody should "fix" this by reassigning labs to match the arrays. The arrays are the wrong side.

## 5. The confirming case for rule 3 (closed, no defect)

`c08-science-hecu1-ch01-measure` plots its three bars through three `add-row` steps. At mount the `bar:N` groups hold only a `fill="none"` focus rect, so nothing is painted and nothing is hit-testable - which is correct, because no result has been plotted yet. The lane's own drive and screenshot show the bars painting as the steps advance (step 3 of 8, two bars drawn, readout "Hot oil: 8", button "Plot next row (2/3)"). So the lab works, the guided steps advance, and the probe's bucket-3 reading was rule 3 again.

My harness painted only the first bar because it clicked a re-rendered button by reference; that was my measurement, not the template. Recorded here so the next person does not reopen it: unplotted is not unreachable, and this lab is the case that proves it.

## 6. Lab Hindi vs reader Hindi (known, deliberate)

The reader checker holds a 25-word `BANNED_HI` list of bookish or wrong-register Hindi (`reader/scripts/check.mjs`, line 30) and every chapter file has to be clean against it. The labs contract has no such list and `labs/scripts/check.mjs` does not test for one, so lab text still carries a few of those words: 29 strings across 21 c08 defs (स्वयं 14, किग्रा 6, प्रायः 3, फाटक 3, प्रयोगशाला 2, गतिविधि 1). This is deliberate, not a defect. Swapping 29 strings in 21 defs late in the build risks a lab for a register nicety. The reader keeps everyday Hindi; lab text keeps a few formal words. Both checkers pass on that basis (labs: 83 defs, 460 topics, 368 labs, 0 problems).

Two consequences for anyone arriving later:
- The banned-word scan is part of the arrival checks, and it has to read the list from the repo's own `check.mjs`. Lane copies of that file went stale during this build and passed chapters the repo copy flags.
- Grep chapter files only (`u.*.json`). `index.json` and `search.json` carry copies of chapter text, so a scan that includes them double-counts.

## 7. Build-level defect: the v41 overlay ships a forked reader checker

The c6-shared-layer-v41 overlay replaces `reader/scripts/check.mjs` with a fork of the trunk copy, not an old copy of it: 82 insertions of its own, and no तश्तरी, किग्रा or रेफ़्रिजरेटर, because it branched before d9a8a48c (2026-11-09, "Class 10 Science feedback round 1 ... spoken Hindi ..."), the commit that added them. The fork also imports its word list from `scripts/hindi-words.mjs`, an untracked file holding 22 words, and that list itself is missing those three. It carries a `TECH_HI` exemption list the trunk does not have.

So a lane running the overlay's checker could not catch those words at all: the list lost them, not just the script. That explains every divergence found today, and it is a build defect, not a lane error. The fix belongs in the overlay, which should copy the checker from the base commit or stop carrying `reader/scripts/` at all.

The trunk's copy at e10febb9 is the gate, because that is what the merge and the product run. `scripts/hindi-words.mjs` does not exist in the tree; the trunk keeps its 25 words inline, in `check.mjs` line 30. Until the overlay is fixed, the instruction to a lane is:

    git show e10febb9:reader/scripts/check.mjs > reader/scripts/check.mjs

then re-run it over everything already shipped. Expect re-sends, mainly on the banned list (40 hits in 4 c08 chapter files when this was written) and the no-lab cap (science ch09, 4 of 9 topics without a lab against a limit of 3).

Consequences for the merge:
- The merge tree carries no overlay residue: `find` for check scripts returns only the committed `reader/scripts/check.mjs`, `reader/scripts/check_books.mjs`, `labs/scripts/check.mjs` and `scripts/sims/check_embeds.mjs`. Arrival checks run from the stricter side of the divergence.
- Any rule the fork has and the trunk lacks is surfaced to the C08 owner rather than silently enforced or dropped. The known fork-only pieces are the `scripts/hindi-words.mjs` import and the `TECH_HI` list; neither exists in the trunk.
- If the overlay swaps other scripts, any number a lane measured from them is stale the same way. Only the committed scripts are authoritative here.
- The banned-word scan stays an arrival check regardless, because a lane that forgets the swap will still ship into it.

## 8. The diagram-font gate, measured (Class 8)

Two lanes read the trunk floor differently (13 versus 12), so this was measured rather than argued. For a Class 8 chapter the rule is `reader/scripts/check.mjs` lines 387-392:

    const fonts = [...svg.matchAll(/font-size\s*[=:]\s*"?([\d.]+)/g)].map((m) => +m[1]).filter((v) => v >= 2);
    const vbw = +((svg.match(/viewBox\s*=\s*"[\d.\s-]*?([\d.]+)\s+[\d.]+\s*"/) || [])[1] || 360);
    const eff = fonts.length ? (Math.min(...fonts) * 360) / vbw : 99;
    if (eff < 11) soft(`... the smallest label is ... (keep the viewBox about 360 wide and labels 13+, never under 11)`);

The gate is `min(font-size) * 360 / viewBoxWidth < 11`. It is a ratio, not a raw font size, and the floor is 11. The "13+" in the message text is advice, not the comparison.

My own error, recorded so it is not repeated: I reported sanskrit ch07 as needing 13+, because I read that advice string instead of the comparison. Same class of mistake as the bar:0 harness reading in §5 - quoting a label instead of measuring the gate. Four chapters were nearly rebuilt for it. Read the comparison, not the message.

Measured on a copy of sanskrit ch01 with one diagram's font and viewBox altered:

| viewBox width | font-size | eff at phone width | verdict |
|---|---|---|---|
| 360 | 10 | 10.0 | fails |
| 360 | 11 | 11.0 | passes |
| 360 | 12 | 12.0 | passes |
| 400 | 12 | 10.8 | fails |
| 400 | 13 | 11.7 | passes |
| 300 | 10 | 12.0 | passes |

So 11s and 12s on a 360 viewBox pass at Class 8. The other two floors belong to other bands: Classes 1-2 hard-fail below 13 (line 127, message says "labels 15+") and Classes 3-5 hard-fail below 12 (line 265). Neither applies to Class 8, which is why a lane reading "12" and a lane reading "13" were both quoting a real rule from the wrong band.

Severity: `soft` is `DRAFT ? W.push : bad(m)` (line 349), so for a non-draft chapter every soft rule is a hard gate and exits non-zero. The label rule and the no-lab cap both block a Class 8 chapter.

What it settled: sanskrit ch03's 12 and ch04-ch06's 11 all pass, so the four-chapter rework that had been ordered was cancelled. Only ch07's 10 was real, and it is fixed and re-verified.

## 9. Steps that must be repeated after every re-sent tarball

A re-sent subject tarball ships its own `book.json` and overwrites the one in the tree, so two of the owner's rulings have to be re-applied after each extraction:

- `"list": "built"` on every c08 book.json (ruled for consistency with the shipped Class 7 pattern).
- science `book.json` carries its 13-entry `catalog` block, built from `data/catalog/ncert-2026-27-classes-6-8-maths-science.csv`. Class 8 science catalog ids have no unit segment (`cbse.c8.science.ch01`), unlike english and maths. Sanskrit has no catalog, matching Class 7 sanskrit.

The integration task keeps doing this itself rather than asking the lanes to ship it, since one line in the merge tree beats a rule eight lanes can forget. Check it after every extraction with `node reader/scripts/check_books.mjs`: it validates catalog keys against the CSV and names any book.json that lost its shape.

That step has now been missed once: the english tarball `098e623a` was extracted whole, its ch04 def restored, and its book.json left without `list: built`. The reader index then listed english as 15 chapters with 4 empty rows while only 11 had content. It was caught by comparing each book's chapter count in the index against the number of reader files in its directory, which is now part of the run: on class 8, all six books must equal their file counts. They do, at 68 chapters against 68 files.

So: after any extraction, whole or selective, re-check `list: built` and the catalog block, then compare index counts to file counts. The comparison is what catches the miss; the memory of having done it is not.

Also check that a subject tarball's defs are a superset of the tree's before extracting, because twice they were not:
- `c08-social_science-hees2` shipped an older hees1 ch02 def (4 labs) and would have removed `deccan` and `resist`, which that chapter's reader uses. Restored from the earlier delivery after confirming it was a strict superset.
- `c08-english-22892a26` shipped an older hepr1 ch04 def (3 labs) and would have removed `agreement`, which ch04's reader uses. The tree's ch04 def was saved before extraction and restored after.

Both were caught by comparing lab ids per chapter against the tarball's before unpacking, then running the reader checker afterwards. A full-subject tarball is not evidence that every file in it is the newest: it is one lane's snapshot, and parts it did not work on can be older than what the tree already holds.

## 10. Arrival checks, as they stand

Every re-sent tarball goes through these before it counts as placed:

1. Unpack in the order the owner gives. Where two tarballs for one subject overlap, the later one's defs win (science arrived that way, in two pieces, twice).
2. `node reader/scripts/check.mjs reader/content/c08/<subject>`: the trunk checker, one line per chapter, 0 problems each. This is the gate; the overlay's fork is not.
3. Structural: filename equals chapter_key, class 8, subject_id matches the folder, the file parses, no duplicate chapter keys, a def exists for every reader, and the reader's topic count equals the def's.
4. Placement, against the printed book rather than the def. A reader topic's `ncert` value must name a section the source PDF actually prints, and every printed section must be covered by at least one topic. Several topics may cite the same section when the def splits one printed section into several teaching topics; that is not a failure. The printed section list comes from `data/catalog/*.csv` (level=topic rows under the chapter's catalog key, which buildBook supplies), and that file was itself built from the PDFs with page citations.
   For labs: the lab must exist in the chapter's def, and either sit at the same position in the def's topic list as the reader topic, or fall in a section that topic cites. The def's own topic numbers are internal and are not evidence of what the book prints.
5. Banned words: the 25-word list from `check.mjs` line 30, walked over every string in the file. Chapter files only, since `index.json` and `search.json` carry copies of chapter text.
6. Combining marks: any string whose first character is a combining mark renders as a dotted circle on a phone. Scan for Mn or Mc in the Devanagari block, plus zero-width joiners and variation selectors. Exclude avagraha (U+093D) and other spacing letters, which stand on their own and are not this fault. The sanskrit lane found this class in ch04 and fixed two options; the scan found 15 more strings of the same kind in ch02 and ch04 that the fix did not reach.
7. Defs: `node labs/scripts/check.mjs labs/defs/c08`, plus lab-id subject prefix, every lab's topic number existing in its def, every topic's lab list resolving, and a duplicate-id count across all 83 defs.
8. `node reader/scripts/check_books.mjs`: book.json shape, catalog keys validated against `data/catalog/*.csv`, and the stale-generated list, which stays red until the index run.
9. Re-apply the two book.json rulings after every extraction (§9).

10. Length-outlier rate per chapter: the share of MCQs whose keyed answer is the unique shortest or the unique longest option, and the score of a naive always-shortest and always-longest strategy. Report both directions, never one (§11 explains why a shortest-only cap is gameable in the other direction).
11. Def internal consistency: every topic's `labs` entry must agree with that lab's own `topic` field, in both directions.
12. Orphan labs: a lab defined in a def but used by no reader topic step, per chapter.
13. Missing `ncert`: hindi reader topics carry no `ncert` at all (51 of 51), unlike every other subject. Where a chapter has none, the lab-to-topic check falls back to position (reader topic i against def topic i); where it has them, the section-number rule applies. check.mjs itself only compares when `ncert` is present, so a positional fallback is the only thing that binds hindi labs to topics.

Anything a check finds goes back to the lane with the file and the reason. The integration task does not edit chapter files.

## 11. Known property of the question bank: the keyed answer is the length outlier

A property of the bank's house style, not a fault in any lane's work. It is recorded here because it is a test-validity point and the user should hear it from us rather than discover it. The full worklist lives in `class8-parity.md` and `class8-parity-worklist.csv`.

Measured on the 48 c08 chapter files that had arrived, 2,846 MCQs, English option text. Scores are tie-resolved expected score, not keyed rank: a student who always picks a shortest option scores 1/k on an item when the keyed answer is among k options tied for shortest, and 0 otherwise; the chapter score is the mean over its items. Keyed rank inflates a chapter above what a student can exploit, so it is not used for the headline.

| strategy | average | chapters at or above the 0.7 pass mark |
|---|---|---|
| always pick the shortest option | 68% | 32 of 48 |
| always pick the longest option | 16% | 2 of 48 |
| pick whichever option stands out by length | 66% | 23 of 48 |
| best single direction per chapter (upper bound) | 80% | 34 of 48 |

Chance is 25%. Hindi options measure within a point of these.

The direction is what separates the subjects. English, social_science, mathematics and sanskrit leak almost entirely through short answers; science leaks the other way (its answers are the longest option); hindi is split down the middle, which is what a partly converted lane looks like. A rule that caps only the shortest-option rate can therefore be satisfied by writing the answer long, and science and hindi ch07-ch13 already do that. The measurement to use is the length-outlier rate, reported in both directions.

The mechanism is visible in the text: the answer is written bare while each distractor carries an explanation, which is also the source of the 579-item "answer bare, every distractor tagged" shape. Examples from english ch01: "He yawned" (9 characters) against distractors of 36-51; "Not shaken" (10) against 45-48.

No rule in the trunk checker or in `reader/CONTRACT.md` touches option length; the checker tests option count and the answer index, nothing else. The shortest-option cap, the 2- or 3-character break bar and the 1.3x parity rule are lane conventions, not trunk rules, which is why the trunk passes chapters a lane's rule would reject. Correcting option lengths is a separate pass across the bank; this build should not attempt it.

## 12. The three hindi reading-only chapters carry number 0

`u.c08.hindi.hhml1.x03`, `.x07` and `.x13` have `number: 0` in the chapter file. Everything else about them is fine (4 topics each, 32 topic items, 20 test items, 28 marks, checker clean).

Why it shows: the reader prints the chapter file's own `number` in the top bar and the hero chip (`reader/reader.js` lines 716, 720 and 935 all interpolate `ch.number`), so those three pages read "Chapter 0". The index is not affected: books-lib numbers reading-only chapters after the numbered ones in file order, so the shelf shows 11, 12 and 13, with a null catalog key, which is correct.

So it is not an app change. Every other reading-only chapter in the tree carries its book-level number: c04 hindi x01-x23 are 14-23, c07 hindi x05-x14 are 11-14. Class 8 is the only place at 0, which means Class 7 does not hide it, it sets it.

Done, by the integration task after the hindi lane closed: `number` set to 11, 12 and 13 in x03, x07 and x13, matching what `buildBook` computes for them (verified: index number equals file number for all 13 hindi chapters, and the header strings the app interpolates now read "Chapter 11", "Chapter 12", "Chapter 13" with the hero chip agreeing).

The catalog key stays null on all three, and that is the pattern rather than an outlier: class 7 hindi's reading-only chapters also carry null catalog keys (x05 number 11, x10 12, x13 13, x14 14, all null). No second fix needed.

## 13. Lab coverage across the 48 placed chapters

Counted from the reader files (what the child sees), not the defs: 270 topics, 197 with a lab step, 73 without, and every one of those 73 carries a `why_no_lab`.

| subject | chapters | all topics have a lab | topics | with a lab | without |
|---|---|---|---|---|---|
| english | 5 | 0 | 32 | 20 | 12 |
| hindi | 13 | 0 | 56 | 31 | 25 |
| mathematics | 10 | 8 | 62 | 59 | 3 |
| sanskrit | 8 | 0 | 34 | 20 | 14 |
| science | 9 | 1 | 70 | 53 | 17 |
| social_science | 3 | 2 | 16 | 14 | 2 |

So the fix pack's "zero topics without a lab" target is met in mathematics and partly in social_science, and is not being met in english, hindi, sanskrit or science: 73 of 270 topics (27%) have no lab. That is inside the contract's cap (at most 30% may go without, with a reason), which is why every chapter passes the checker, but it is not the target.

Decision (C08 owner): coverage stays where it is. A topic without a lab that states why is the right outcome, and forcing the count to zero would mean inventing an interactive for a topic with nothing to interact with. The number is low where the subject is lab-shaped (mathematics 59 of 62, social_science 14 of 16) and high where it is not, which is what it should look like. It is handed over with the number stated, not hidden, and it blocks nothing.

Fixed while in the files: hindi x07 and x13 each had a fourth topic carrying both a lab and a stale `why_no_lab` left over from the split. Both reasons are deleted; `reader.js` never read the field, so nothing the child saw changes.

## 14. Sanskrit hsde1 ch09: text sourced from a mirror, not NCERT

The chapter was built while ncert.nic.in was not answering, so its lane worked from a third-party mirror of the Deepakam chapter. The lane rebuilt every Sanskrit quotation from the printed verses and cross-checked them against the chapter's own पदच्छेद and अन्वय sections, because the mirror's text layer was mangling conjuncts badly enough to be unusable verbatim.

Two things to know:

- The file's own `sources` field still says `{"ncert": "hsde1"}`, so nothing in the tree records the mirror. This note is the only place that does. If the handover claims NCERT provenance for ch09, that claim is not accurate as the file stands.
- A re-read against `hsde109.pdf` is worth doing when NCERT is reachable. The chapter is not being held for it.

Parity: ch09 is the clean example. Zero 3-character breaks in both languages, expected scores 23% shortest and 26% longest in English (31% and 15% in Hindi), i.e. chance in both directions. Five hindi chapters also reach zero 3-character breaks (ch07, ch08, ch09, x03, x07), but their expected scores still lean (x07 is 16% short and 39% long), so ch09 is the better single example: it is the only chapter where both directions sit at chance.

## 15. fitcheck does not clear a diagram

Maths hegp2 ch04 needed four diagram repairs that only appeared when the lane read the sheets at 2x: a Hindi label running off the right edge, a caption colliding with another caption, a label wider than the box it sat in, and an eye label crossing a sight line. Every one of those passed fitcheck before the repair.

So fitcheck is a floor, not a clearance. A diagram is cleared when someone has looked at the rendered sheet at 2x in both languages, which is also what `reader/CONTRACT.md` asks for ("the chapter opens in the reader at 390 px and 1280 px in both languages"). This build's integration checks do not render diagrams at all: they check the font floor and the SVG's structure, nothing about collisions or overflow.

## 16. The `ncert` field: where it is meaningful, and what it does

Settled: the field only means something in the three subjects whose books print decimal section numbers — mathematics, science and social_science. Poorvi (english) prints nine named parts holding roman-numbered activity sets, Deepakam (sanskrit) prints verse and exercise numbers, Malhar (hindi) prints nothing of the kind. In those three subjects the field is being cleared rather than filled with invented numbers, and the trunk checker skips the comparison when it is absent, so an empty value is legal.

Nothing renders a topic's `ncert` value anywhere, so this is bookkeeping rather than a child-facing error:
- `reader/reader.js` line 594 is the only place the reader displays a `.ncert`, and that is an activity step's own number ("Activity 1.6"), a different field on a different step type.
- `reader/scripts/check.mjs` compares a topic's `ncert` to its def topic only in the Class 1-2 branch (line 101) and the Class 3-5 branch (line 223). The Class 6-8 block has no such rule: for Class 8 a lab step is only checked for existing in the def.
- `reader/scripts/diagram-tool.mjs` line 32 prints it for a developer. `index.json` and `search.json` each contain the string once, as the book id `ncert.<code>`.

Where sections do exist, the check is: every value must name a section the chapter prints, and every printed section must be covered by at least one topic. Several topics citing the same section is normal, because the def splits one printed section into several teaching topics.

Current sweep list, from the 22 placed chapters in those three subjects that have section data: maths hegp1 ch01 (prints 3, cites 1.1-1.8), hegp1 ch02 (prints 6, section 6 uncovered), hegp1 ch03 (prints 4, cites 3.1-3.6), hegp1 ch05 (prints 3, cites 5.1-5.7), science hecu1 ch02 (prints 5, section 5 uncovered). Maths hegp2 ch04 is the model chapter: two printed sections, five topics, four of them on 4.2.

The reference lives in `class8-printed-sections.md`, `class8-printed-sections.csv` and `class8-printed-sections-long.csv`, trimmed to the three subjects (42 chapters, 234 printed sections).

Withdrawal: an earlier version of this section and two of my reports said hegp2 ch01 should read 1.4-1.7 and hegp2 ch04 should read 4.3-4.5. Both were wrong: they compared the reader against the def's topic numbers instead of the printed book. hegp2 ch01 has since been restored to the printed numbering (1.1, 1.2, 1.3 and four topics on 1.3), which was its original state before a re-send invented the higher numbers.

Note on the field's state across sanskrit: hecu1's sibling case aside, sanskrit `hsde1` ch09 was re-sent with the `ncert` field absent, which is the settled rule, and it replaced the copy that carried values. ch01-ch08 still carry their old values and are not being rebuilt for it: nothing renders the field, so they are left as they are. If the parity pass ever rebuilds them through the same builder they will come out without it, and that is the only place it should happen. Do not read ch01-ch08 as inconsistent with ch09 for this.

## 17. Word-level Hindi edits need word boundaries

The hindi lane replaced अधिक with ज़्यादा as a plain substring and corrupted अधिकरण and अधिकारिता into nonsense across five files. Its parity gate caught it as an option-length change and it was fully repaired, but the lesson stands: a substring replace on Devanagari breaks compound words, because Hindi builds them by agglutination and the shorter word sits inside the longer one. Any find-and-replace on Hindi text needs word boundaries, or a check that the changed string still parses as words.

This is the same shape of error as a global rename in code without word boundaries, and it is invisible to every structural check in the tree: the file parses, the JSON is valid, the checker passes, and the sentence is wrong.

## 18. Builder lessons worth keeping

Two changes the social science hees1 lane made to its own builder, both of which generalise to every diagram and row builder in the book:

- `rowlist()` only ever emitted one sky note, so a two-line note silently lost its second line while every measurement still passed. A builder that drops content without failing is worse than one that crashes: the chapter reads as finished.
- `dgm()` now refuses a `texts` entry that has no matching element in the svg. That is the general form of the label-never-emitted fault seen on sanskrit ch07 and maths ch07 t06: a declared label with nothing drawn for it. It should be the standard for every diagram builder in the book, not just that lane's.

Also recorded: the NCERT fetch those lanes work from caps at 50,000 characters and cuts the end-of-chapter activity questions. Nothing placed so far depends on the cut part, but no lane should assume it holds the whole chapter, and a chapter built only from the fetch has never seen the activities at the end of the printed chapter.

## 19. Open Hindi wording question: hindi hhml1 ch08, "पुस्तक का जगह वाला निर्देश देखो।"

One sentence, in the worked step of the "Stage one scene" topic (`topics[4].steps[4].steps[0].hi`). The English it has to match is "Look for the book's own instruction about space."

Two problems in five words:

- पुस्तक is feminine, so का is wrong. The minimal fix is की, giving "पुस्तक की जगह वाला निर्देश देखो।" But that also reads as "the instruction that stands in place of the book", which is not what the English says, so the minimal fix is not obviously the right one.
- If the meaning is "the instruction the book itself gives about space", the clearer Hindi is something like "पुस्तक में जगह के बारे में दिया निर्देश देखो।" That is a rewrite rather than a gender fix.

Not changed, because the choice between those two changes the meaning and the chapter's lane is closed. A native read should settle it.

Also in the same step, the second line ends "बोल सकते है" where it needs "बोल सकते हैं" (missing anusvara). That one is unambiguous but sits in the same sentence pair, so it should be fixed with the wording decision rather than separately.

## 20. Open items at the time of writing (73 of 83 chapters placed)

Chapter content held or provisional:
- **social_science hees1 ch07** was cleared on the corrected file: reader ok, labs clean (the `portals` lab rebuilt on the house pattern, kinds do/predict/do/do/explain/check/explore), parity 22.9% shortest and 34.6% longest English, 15.4% and 32.0% Hindi on my measure (the lane reports 19.4/34.0 and 12.9/34.1). The 34.6 is 0.4 points under the bar, the thinnest margin in the tree, and is recorded rather than rounded away. hees1 closes at 7 of 7.
- **hindi hhml1 ch08** has the wording question in §19, unsettled.
- **sanskrit hsde1 ch10** is placed but has one figure off the line: pick-longest 35.2% against the 35% ceiling, with per-item breaks at zero. The lane reports 34.8% and is sending the corrected file with ch12; the copy in the tree still measures 35.2%, so ch10 stays open until the file lands rather than closing on the description.

Cleared since the list was first written: maths hegp2 ch07 (the t04 caption now reads "ACD = 33 sq cm" and the vertex label no longer touches it), english hepr1 ch12 (the empty collocations lab is now filled and the labs checker reports 0 problems for the chapter and for all fifteen english defs) and science hecu1 ch13 (the five sub-section lab pointers and the soil lab's missing check and explore steps are fixed; the science directory is 0 files with problems).

Chapter gaps, 16 of 83:
- english 5: ch06, ch07, ch13, ch14, ch15
- sanskrit 3: ch11, ch12, ch13
- science 2: ch06, ch07
- social_science 6: hees1 ch06, ch07 and hees2 ch05, ch06, ch07, ch08
- mathematics complete at 14 of 14
- hindi complete at 13 of 13

Bookkeeping findings that do not block anything:
- Printed-section sweep, current run: 7 failures across 38 judged chapters. maths hegp1 ch01 (prints 3, cites 4-8), hegp1 ch02 (section 6 uncovered), hegp1 ch03 (prints 4, cites 5 and 6), hegp1 ch05 (prints 3, cites 4-7); science hecu1 ch02 (section 5 uncovered), hecu1 ch07 (sections 3 and 4 uncovered, deliberate — see the hecu1 ch07 entry above); social_science hees1 ch04 (prints 8, cites 1-5, sections 6-8 uncovered).

**The `ncert` field was removed from six social science chapters.** Social science does print sections, so the field is meaningful there; the fault was that these six chapters carried values derived from the lane's own topic numbering rather than from the book's headings. hees1 ch07 cited 7.1 to 7.6 against a chapter whose catalogue rows name five printed sections with page numbers (Introduction p2, Factors of Production p4, Technology: An Enabler of Production p14, How are the Factors Connected? p16, Responsibilities towards Factors of Production p18), and its six topic titles are the lane's own breakdown, not the book's headings. A value that names a section the book does not print is worse than no value, because the next reader trusts it and goes looking for a section that does not exist. So hees1 ch06, hees1 ch07, hees2 ch01, hees2 ch02, hees2 ch03 and hees2 ch04 had the field deleted from every topic, one file at a time, with the reader checker re-run after each and all six passing. Nothing renders the field and the Class 8 checker ignores it, so the removal changes no output. A future pass can restore them from the catalogue rows already in `data/catalog/`, which carry titles and page numbers for every printed section. Five social science chapters still carry values and were left alone because their topic count equals their printed section count exactly (hees1 ch01 5/5, ch02 6/6, ch03 5/5, ch05 5/5, hees2 ch05 6/6, each citing 1..k once).
- Parity pass worklist: `class8-parity.md` and `class8-parity-worklist.csv`, regenerated as chapters land.

**"Reader ok" is not "def ok".** Science hecu1 ch13 arrived with six malformed labs and a clean reader report, and the lane had taken the reader's "0 images" line as evidence the def was clean — its own words. The reader checker never looks inside a def, so the two facts are separate and a lane that reports one has not reported the other. This is the second chapter tonight whose def was reported clean without the labs checker having been run, and the first where the broken steps were in a lab authored during this build rather than inherited.

**Read the option sets, not just the scores.** Printing every option set for one maths chapter caught five duplicate questions inside it, where a guided item and a check item asked the same thing. That is the third kind of fault reading catches and no counter here does: the first was Hindi grammar (§21), the second was a keyed answer that gives itself away by length (§11), and this one is repetition between two items that both pass every structural rule. A parity pass that only measures lengths will not see it.

**Generator drift, second and third cases.** `hegp1 ch07` cannot be regenerated from its generator under the current parity bar either, because it was patched in the reader JSON rather than rebuilt; it joins `h1c01.py` and `h1c03.py` on the parity-pass worklist. Three chapters now exist that their own builders cannot reproduce, all for the same reason: the builder's rules moved after the chapter was written.

**`m.py`'s `poly()` took only a points string.** Given a list of points it drew nothing, which is how the first sheet came back with empty triangles and an empty quadrilateral and every measurement still passed. It now accepts both. Any lane sharing that helper should know before drawing a polygon from tuples: a drawing helper that silently draws nothing is the same fault class as the rowlist that dropped a sky note (§18) and the dgm that never emitted a declared label.

**Two correct repairs for a long keyed answer.** Science ch06 brought its longest figure down from 39.1% by cutting the keyed answer on six items and leaving every distractor alone; social science ch05 did it by growing the distractors into phrases of the same weight. Both are right, and which one applies depends on what caused the leak: a keyed answer that is short and bare wants the others shortened to match, a keyed answer that is long wants it cut. Neither is "pad the answer", which fixes the measurement and not the question.

**A hook must be answered by the chapter close, not by the first topic.** Science ch06's lane first wrote a hook answered in topic 1, which the checker rejects: `hook.answered_in` has to name the topic carrying the close that answers the chapter. The naive fix is to put the chapter close in topic 1; the right one is to move the close to the end where it belongs and let topic 1 keep the original scene as its own hook. That is what the lane did, and it is the resolution to copy.

**A third correct repair: rewrite the whole option set.** Social science hees1 ch06 cleared 72 option-length violations by rewriting complete option sets rather than padding any single option. So there are three legitimate repairs, and which one is right depends on what caused the leak: cut a long keyed answer (science ch06), grow stub distractors into phrases (social science ch05), or rewrite the set when the whole set is lopsided (hees1 ch06). "Pad the answer" is not on the list: it fixes the measurement and leaves the question as gameable as it was.

**A diagram note must stand alone.** The same lane caught a note that ended on a fragment ("and Parliament can amend") and replaced it with a sentence that reads on its own. A note is read by a child who is not holding the rest of the paragraph, so a trailing fragment is a content fault, not a typo.

**Hindi hygiene refusals are converging into a fixed list.** Every lane is now replacing तथा, केवल and सहायता without being asked (hees1 ch06 found तथा twelve times), alongside the bookish words in §21. What began as a judgement call per string is becoming a substitution list, which is the right direction: it means the next chapter arrives closer to the register without a reader having to argue for each word.

**A def edit left in the sandbox is a chapter that fails at merge.** Two lanes reported this independently tonight: the lab or the corrected def exists on the lane's disk, the chapter file ships, and the def does not. The reader checker cannot see it, because it never looks inside a def, so the failure surfaces only when the merge runs the reader checker against the tree's def or the labs checker at all. Both times the fix was to ship the def. Anyone sending a chapter should send the def it depends on in the same message, even when the def did not change in that pass.

**Bracketed Hindi glosses: rewrite, do not delete.** English hepr1 ch07 had reported-speech options carrying bracketed Hindi glosses, which the reader rejects (a Hindi option may not carry a parenthetical the English does not). The lane rewrote them as "… यानी …" instead of deleting the gloss, which keeps the meaning for the child and passes the rule. Deleting would have passed it too and lost the explanation, so the rewrite is the repair to copy.

**fitcheck again, with six more.** ch07 needed six diagram labels moved off their box edges. That is the third chapter tonight where a sheet passed fitcheck and failed a 2x read (§15), so the count of times fitcheck alone has not been enough is now three for three.

**Science hecu1 ch07: the PDF's extra sections sit inside existing topics.** That chapter's printed source has sections the def does not carry as separate topics, and the lane placed them inside the topics that already exist rather than adding topics for them, on the ground that labs bind to topic numbers and re-splitting would cost two new labs for content already taught. Nothing in the source is left out, only placed. The judgement is recorded here because a later reader comparing the def's topic list against the printed sections will see a difference and needs to know it was deliberate.

**A new lab for the missing topic, not a reassignment.** Social science hees1 ch07 needed a lab for topic 7.6, and the lane authored one rather than moving 7.4's and 7.5's labs onto it, because those labs' own `topic` fields put them elsewhere and moving them would have left three topics without a lab. That is the third worked example of the array rule in §4: the labs' own fields win, and the answer to a missing lab is a new lab.

**स्वयं is both a banned word and SWAYAM's Hindi name.** The Hindi contract bans स्वयं as a calque, so the portal cannot be named in Devanagari at all, not even as a proper noun. The resolution is the one in the tree: the lab's Hindi calls it "पाठ्यक्रम पोर्टल", the reader's Hindi carries SWAYAM in Latin script. That is deliberate and must not be "fixed" by someone running the banned-word list, or a Devanagari pass, without reading the sentence. The same applies to any other proper noun that collides with a banned word.

**A word substitution needs a Devanagari lookahead.** Sanskrit hsde1 ch11's Hindi pass replaced कठिन with मुश्किल, which would also have hit कठिनम् inside a Sanskrit quotation. The lane guarded the substitution with a lookahead so a word is only replaced where it stands alone, not where it is the stem of a longer Devanagari word. This is the rule for every lane, not a habit of this one: a find-and-replace across two languages of the same script will corrupt quoted source text unless it is bounded on both sides.

**A substitution can be legal and still be a fault.** Two of ch11's substitutions produced grammatically valid Hindi that read badly, and the lane rewrote the sentences rather than leaving them; the example is "उत्तर सिर्फ़ है" becoming "उत्तर यही है". No counter measures this. Reading the sentence is the only way to find it, which is why a parity pass and a language pass are separate jobs.

**A chapter with no `ncert` values is not judged, and my own arrival script had to be corrected to say so.** After the six deletions the script reported every one of them as "printed section(s) covered by no topic", which is the opposite of the rule: a topic with no value is not judged, so a chapter with none is not judged either. The judgement block now skips a chapter whose topics carry no value, while the lab-binding half of the check still runs on it. The seven failures above are what the corrected script reports.

**Social science hees2 ch05, and the three faults its lane found by reading.** Its Hindi pattern pass over 1,108 strings found one real agreement fault, "अनुच्छेद 14 से 17 के समानता के अधिकार" for "की समानता का अधिकार"; reading the items after the substitution caught three more that the replace had damaged; and one diagram was clipping its last row at the default 250px viewBox until the height was raised to 276. The diagram fault is the fourth of that class here, and fitcheck does not see it: a viewBox shorter than the drawing cuts content off and every structural rule still passes. Section 5.1's repair is the clean version worth copying: four length edits, no key changes, and the agreement faults and two English typos fell out of the same pass because the lane was reading the sets rather than the counters.

**Ties, and what a parity number means.** hees2 ch05 measures 37.2% longest in Hindi on the fractional-tie method used throughout this document, but 25.0% when only a uniquely longest keyed answer counts. The gap is entirely ties: ten items where all four options are the same length, which is chance and not a leak, and ten where the keyed answer is one of two equal longest, which is a weaker but real signal. Both numbers should travel together. The fractional method is kept because it is the one used for every other chapter here, but a chapter flagged by it needs the tie breakdown before anyone edits an item.

**The banned-word scan only applies to Hindi prose.** Running it over whole files flagged प्रायः inside sanskrit hsde1 ch10, where it is the Sanskrit word for "generally" quoted inside a grammar explanation — "कालस्य प्रायः वर्तमानकालः" — and not the Hindi calque the list is aimed at. The tree's own checker scans only `hi` fields, which is why it did not fire. A scan that ignores which field and which subject a string belongs to will produce exactly this kind of false positive.

## 24. The parity method, fixed

One method, used for every chapter and for the book: **fractional-tie expected score**, over the topic check items and the test items together.

An item counts only if it has at least three options, an integer `answer` index, and text in every option in the language being measured. For each counted item the keyed answer scores 1/|shortest| if it sits in the shortest-length tie and 1/|longest| if it sits in the longest-length tie, so an item whose options are all the same length scores chance rather than counting as a leak. A chapter's score is the mean over its items; the book's score is the mean over all its items. The script is `/tmp/parity83.py`.

This is the method every per-chapter number in this document was measured with, so no earlier figure needs re-taking. Where a chapter sits over the bar, the tie breakdown travels with it: a 4-way tie is chance and not a leak, a 2-way tie is a weaker but real signal.

**The first whole-book run, over the 76 chapters placed, shows the bar has only ever been applied to one side.** English 55.4% shortest and 19.9% longest; Hindi 54.5% and 17.1%. 58 of the 76 chapters exceed 35% in at least one direction. By subject, shortest / longest:

| subject | chapters | over 35% | EN short/long | HI short/long |
|---|---|---|---|---|
| english | 12 | 9 | 75.8 / 8.3 | 75.0 / 6.1 |
| hindi | 13 | 13 | 56.7 / 20.4 | 55.3 / 23.2 |
| mathematics | 14 | 10 | 75.5 / 7.8 | 74.6 / 7.1 |
| sanskrit | 12 | 10 | 69.2 / 8.5 | 66.7 / 7.2 |
| science | 13 | 10 | 11.6 / 49.9 | 13.2 / 37.6 |
| social_science | 12 | 7 | 58.5 / 14.4 | 56.0 / 14.9 |

The longest side, which is what every lane was held to, is inside the bar in five of six subjects; science is the exception at 49.9%. The shortest side is where the book leaks: in seven English chapters the keyed answer is the shortest option 92-100% of the time, against distractors of 60-80 characters and keys of 6-21. English ch03 is the type case: the key is "Judgement" (9 characters) among "Knowing the answer before the…" (61), "Learning facts and informati…" (78) and "Remembering everything a tea…" (66). A student who picks the short option wins, which is the same give-away the longest side measures, in the other direction.

Whether the shortest side is part of the bar is a decision for the parent, not a measurement. If it is, this is a book-wide parity pass led by english and mathematics, not a chapter fix; if it is not, the book figure reports longest as the bar and shortest as diagnostic.

**Sanskrit hsde1 ch12, and the fourth repair style.** The lane's first draft failed on 135 breaks because its options were short unequal phrases and single words; the rebuild put a short gloss inside Sanskrit-term options ("शिक्षा, sounds") so the four lengths match. That is a fourth repair style alongside cutting the keyed answer, growing the distractors and rewriting the option set, and it is the one that works for a subject whose answers are technical terms. The pixel read also caught वृत्रसुरुः for वृत्रासुरः in the first card of t01, a one-akshara error no counter in this build can see. That is the second fault of the night found by reading the source language rather than the layout.

**The split, on that method, over the 76 chapters placed.** 18 chapters meet both directions; 58 do not, of which 39 fail the shortest side and 19 fail only the longest.

| group | chapters | shortest range | longest range | items | unique-shortest keys | unique-longest keys |
|---|---|---|---|---|---|---|
| meets both | 18 | 7.5-30.7 | 14.9-34.9 | 1,184 | 193 | 313 |
| fails | 58 | 1.4-100.0 | 0.0-75.3 | 3,816 | 2,345 | 656 |

The 18 that meet both: english ch06, ch07, ch12; mathematics hegp2 ch04-ch07; sanskrit ch09, ch11, ch12; science ch05, ch06, ch07; social_science hees1 ch04-ch07 and hees2 ch04.

The classification is by measurement, not by build order, because the tree records no build order. It lines up with the parent's list of post-rule chapters in four cases out of five: english ch12 (13.0/29.9), maths hegp2 ch04 (21.3/29.9), sanskrit ch09 (23.2/25.6) and social hees1 ch04 (16.2/24.6) all pass. Science hecu1 ch13 passes on English (20.4/27.5) and fails on Hindi longest at 38.4% against the lane's 34, so it sits in the fail group here.

The cost is therefore a number rather than a guess: 2,345 items across the 58 chapters carry a keyed answer that is the unique shortest option in at least one language, and 656 carry a unique longest one. That is the parity pass, item by item.

**English ch03, as the illustration.** The key is "Judgement", nine characters, among "Knowing the answer before the…" at 61, "Learning facts and informati…" at 78 and "Remembering everything a tea…" at 66. A student who always picks the short option wins every item in the chapter.

**English hepr1 ch13: the biggest rebalance in the book, and the placeholder fault.** Its first draft had the keyed answer longest in 62% of items; the parity round brought it to 32.4% on my measure (28.9% Hindi), with 10.3% and 12.2% on the shortest side. That is the largest single rebalance here after the maths lane's. The 18 remaining per-item breaks are bare-word items — spacesuit against smog and motel, sheepish against sluggish and vague — the family judged by ratio and chapter score rather than item by item.

A repair mid-run lost three items' whys to placeholder pairs when the options were rewritten. guard.py caught 24 placeholder pairs and the lane rewrote them by hand. Placeholders are a real failure mode of a bulk option rewrite and three lanes have now damaged items that way: the rewrite writes a temporary value to hold a position, the pass dies or moves on, and the temporary value ships. Any bulk rewrite needs the guard run and its output read before the file is called done.

Two foot lines sat outside the 360px viewBox and were shortened. That is the sixth chapter where a label or a line sat outside its frame while every numeric gate passed — the same class as the clipped last row and the diagram that never emitted a declared label.

**Social science hees2 ch06, and five items from its lane.** A Hindi agreement fault on read-back — "बूढ़ी होती समाज" for the masculine समाज, now "बूढ़ा होता समाज" — the fifth lane to find one by reading and the fifth that no counter saw. Its chapter hook pointed at 6.1 while the close sat on 6.6, which the checker refuses; it moved `answered_in` to 6.6 rather than moving the close, the same resolution the science lane reached independently, which makes it a rule: **when a hook and a close disagree, the close stays where the teaching put it and the hook moves.** A heading label was 365px inside a 348px box and crossed the viewBox edge, found by measuring. And it rebuilt four diagrams with extra rows because the checker requires every topic's key terms to appear on a diagram label; where a term would not fit it added a row rather than trimming the vocabulary. That direction is right: the term list is the teaching content and the diagram is the illustration, so the diagram grows.

Its consistency call is also right: where the prose rounded the 2021 age mix and the lab carried exact figures, the lab's numbers won, so the reader and the lab cannot contradict each other.

**hees2 ch06 carried an invented section number like the six before it.** Its topics cited 7.6 against a chapter the catalogue gives five printed sections, so the field was deleted from all six topics under the same rule and the reader checker re-run, ok. The sweep list is back to 7 failures across 39 judged chapters. The corrected ch06 then arrived built with no `ncert` key at all rather than an empty one, which is the better form of the strip: a rebuild from source cannot put the invented number back. If any of the six earlier chapters is rebuilt, it should come out that way too.

**hees2 ch06 cleared.** After its Hindi rebalance — 14 of 16 items fixed by lengthening a distractor or trimming a word from the key, no key moved — it measures 16.8% shortest / 30.3% longest English and 10.9% / 25.0% Hindi, unique-longest 18.8% and 14.1%. Inside the bar both directions, both languages. The lane reported 22.8% Hindi where I measure 25.0%; the difference is item set, not method — it counted 88 items, my method counts the 64 that have three or more options with text in both languages.

**A checker that fires on borrowed or quoted source text is worked around in the surrounding language, never by editing the quotation.** Two cases now make one rule. The social science portal is called SWAYAM, which the Hindi banned list forbids as स्वयं, so the Hindi prose names it in Latin script. Sanskrit hsde1 ch13 defines a vowel with the word स्वयं in it, and प्रायः appears in the same chapter; the Hindi string keeps the Sanskrit clause without it while the English string carries the full sentence. In both cases the source language and the quotation stay intact and the workaround lives in the prose around them. A lane that edits the quotation to satisfy a Hindi calque check has damaged the teaching content to please a checker.

**Sanskrit hsde1 ch13, and the closed subject.** Its first drafts mixed long phrases with single words and 29 option sets broke the band; the rewrite made each set a parallel set of one shape, with short glosses inside Sanskrit-term options so the lengths match — the same technique as ch12. A मूर्धा chip caption ran out of its chip into the sheet edge and was shortened, found by reading pixels. Sanskrit closes at 13 of 13, the fourth subject with nothing outstanding after hindi, maths and science.

**hsde1 ch13 measures 35.2% longest in English, a fifth of a point over the bar.** 20.7% shortest English and 16.5% / 34.2% Hindi, unique-longest 25.0%. The lane reports 33.2%. Like ch10, it is left open and reported as measured rather than rounded down; it is not worth a lane's time and the number should be the honest one.

**Two claims in lane reports withdrawn on inspection.** The sanskrit lane reported that its ch06 `-digital` lab was missing from `labs/index.json`; all four of that chapter's labs — tools, kta, shatr and digital — are present in the index built from the finished tree. And ch10's source-module damage is a lane-side matter only: the delivered JSON is complete, it is what the tree holds, and it is identical to what the lane restored.

**hsde1 ch10's JSON is the source of truth and its module is a reconstruction.** The lane rebuilt ch10 as one complete module from the delivered JSON after an old bad slice truncated its source files, and verified it matches. Running that builder rebalances answer positions on the way out — it rotated four items — so a rebuild will not reproduce the delivered file exactly, and the module's docstring now says so. That is the same status as the three chapters whose generators refuse on parity: the JSON in the tree is the reference, the builder is not.

**hees2 ch07 hit the bar by padding, and the repair left the Hindi half of it behind.** The corrected file replaced all 29 English pads and each replacement is a genuine wrong answer of the same shape — "Colour, size and shape too" became "Only the weather outside" against births, deaths and migration, and "A pilot does that too" became "A pilot flying a plane" against a demographer. But 13 Hindi distractors still end in भी where the English has no corresponding word, because the pad was translated rather than deleted: "Agra and Varanasi" beside "आगरा और वाराणसी भी", "A single large factory site" beside "एक बड़ा कारख़ाना भी". The Hindi is grammatically legal and reads wrong, which is the same fault the substitution rule names, and it is not doing length work either — in that question the keyed answer is the shortest option at 12 characters against 14, 16 and 18. The chapter is placed and still on the open list for those 13 strings.

**Detecting padding: compare the language pair, not the score.** The pad shows up as a disagreement between the two languages of the same option — the Hindi भी sits where the English has no "too" — and no score can see it, because the padded file and the repaired file both measure inside the bar. A word that reads as ordinary English is not padding: "Every five years now" against "Every ten years now" is a real contrast, and the lane was right to keep it.

The earlier note stands on the first padded file: Its parity is good — 14.1% shortest / 17.2% longest English, 25.1% / 22.5% Hindi on my measure, the lane reports 19.0 / 19.3 — but the repair that got it there was 29 distractor pads: a filler word added to the shortest wrong option so the four lengths match. Thirty-nine distractors in the placed file end in "too" or "भी", and the Hindi carries the pad where the English does not — "Agra and Varanasi" beside "आगरा और वाराणसी भी". That is padding: it wins a length contest without saying more, and a child reads a sentence built to a ruler.

The distinction to keep: **lengthening a distractor with a genuine wrong reason is repair; lengthening it with a conjunction is padding, and no counter can tell them apart.** Only reading the option can. This is the first case in the build where a lane reached the bar by padding rather than by writing, and the chapter stays on the open list until the pads are replaced with real clauses.

Its factual restraint is right: the chapter's opening bar chart has values and city labels that do not line up in the PDF text layer, so the reader carries only what the chapter states in words rather than invented per-city figures. An unreadable source is a reason to write less, not to interpolate.

**Repair and padding, side by side, with a worked example on each side.** These two sit together because they look the same in a score and are opposite in a book.

*Padding — hees2 ch07.* The bar was reached by adding a filler word to the shortest wrong option: "Busy metros and airports too", "The silk trade in 1727 too", and in Hindi भी where the English had nothing. It wins a length contest without saying more, a child reads a sentence built to a ruler, and the tell is that the two languages of the same option disagree. Parity looked good and the options were worse.

*Repair — english hepr1 ch14.* Its four numbers started at 55% shortest and 52% longest. The fix was to stop cutting the keyed answer down to the mean of three stubs and give every distractor a real clause instead; the pass ran in three batches and no item lost its reasoning. It now measures 15.0% shortest and 11.5% longest English, 25.1% and 21.6% Hindi, the best in the book, with no item reduced to a stub to get there. Parity looks good and the options are better.

Same bar, same counters, opposite outcome. The only way to tell them apart is to read the option, which is why every parity number in this document travels with a note on how it was reached.

**English hepr1 ch14 also fixed two of its own.** A foot line sat at 354px in a 340px box, and diagram alt text was a bare string in all five topics where the reader requires an object with `en` and `hi`. Both are the out-of-frame class already recorded: the numeric gates pass while the content sits outside its box or in the wrong shape.

**A lane that edits after a send must copy the rebuilt file to the delivery path.** hees2 ch07 was measured at 16:53, the lane's message listing the thirteen भी arrived at 16:53:18 after its send, and it then stripped them from its builders and rebuilt without copying the result to the delivery folder. The file in the tree and the file it described were two different files, and nothing in either looked wrong until the Hindi was counted. That is the third time tonight a lane has had a file in the tree that was not the file it described. "Unchanged since" is a claim about the delivery folder, not about the tree, and the only defence is to measure the file that ships.

**hees2 ch07's current file still has one item that is wrong in Hindi and in English.** The thirteen end-of-option pads are gone and the count of options ending in भी is zero, which is what the lane claimed. Four options still contain भी mid-sentence, and three of them are the same item, t02's "Who studies the features of populations?":

- English distractors: "A plumber does that", "A pilot flying a plane", "A weaver does that", against "A demographer does it".
- Hindi distractors: "प्लंबर भी पढ़ता है", "पायलट भी पढ़ता है", "बुनकर भी पढ़ता है", against "जनांकिकीविद पढ़ता है".

Two faults in one item. The Hindi भी turns a wrong answer into an assertion that a plumber does study population features — it says the distractor is true, which is worse than padding. And the English distractors are noun phrases that do not answer "who studies?", so one of them is not even a wrong answer to the question asked. The fourth भी, "झील भी सड़क बन जाती है" for "It turns the lake to a road", is ordinary Hindi and is not a fault.

The chapter was then rebuilt: the three distractors took the key's shape — "A plumber reads the pipes", "A weaver reads the cloth", "A pilot reads the air" against "A demographer does it", with the Hindi to match — so each is a wrong answer to "who studies populations?" rather than a claim that plumbers do. One भी remains, "झील भी सड़क बन जाती है" for "It turns the lake to a road", which is ordinary Hindi and correct. ch07 cleared at 14.8% shortest / 25.5% longest English and 23.6% / 22.3% Hindi; social science closes at 15 of 15.

**A pad at the end changes the length; a pad in the middle changes the meaning.** The lane's own account of why it missed the t02 item: it scanned for options ending in भी, so a mid-sentence भी was invisible. The scan has to be for the word anywhere, in both languages of every option.

**Three lanes solved a fault better than the instruction that named it.** The instruction is the floor, not the ceiling: ch07's distractors were given the key's shape rather than stripped of a word, the science lane placed a printed section inside an existing topic rather than adding a topic for it, and the sanskrit lane kept the source quotation intact and worked around it in the prose. When a lane reports a fix that goes further than the instruction and the file shows it, the fix is what gets recorded.

**The padding scan, as a rule.** Scan every option in both languages for the word anywhere, not at the end: a pad at the end changes the length, a pad in the middle changes the meaning. Match भी as a whole word, so भीतर and कभी do not fire, and match too, also and as well on word boundaries in English. Run it on the file that is in the tree, not on the file a lane says it sent. That is the check three lanes have now been caught by, and none of them could see the pad with an end-of-string scan.

**A lane corrected its own claim before the merge closed.** The social science lane had said ch08 had been through the भी scan when it had not; it ran the scan, found a real pad in t5 q6 — "छपी हुई किताबें भी थीं" written as a length fix — rebuilt the item as "छपी हुई किताबें, चित्र" with the other two options brought to the same length, and said so unprompted. ch08 now scans clean in both languages and measures 19.0% shortest / 16.9% longest English, 23.9% / 21.1% Hindi. A lane withdrawing a claim about its own work is worth as much as the fault it found.

## 25. The finished book

Class 8 is complete: 83 chapters across six subjects, each with its reader file and its lab def.

| subject | chapters |
|---|---|
| english (hepr1) | 15 |
| hindi (hhml1) | 13 |
| mathematics (hegp1) | 14 |
| sanskrit (hsde1) | 13 |
| science (hecu1) | 13 |
| social_science (hees1/hees2) | 15 |

**Final measurement, on the method fixed in §24, over all 83 chapters and 5,084 items in each language:**

- English: 51.86% shortest, 20.32% longest.
- Hindi: 51.30% shortest, 17.76% longest.
- 24 chapters meet both directions at or under 35%; 59 exceed it in at least one, of which 39 on the shortest side and 20 on the longest.

The passing group runs 23.9% to 34.9% on its worst of the four numbers; the failing group starts at 35.1% and reaches 100%. The longest side, which every lane was held to, is inside the bar book-wide; the shortest side is where the pre-rule chapters leak, and §24 carries the subject-by-subject split and the English ch03 example that shows what the leak looks like.

**Final state of the checks.** Labs: 83 defs, 481 topics, 388 labs, 523 image rows, 0 files with problems, and every lab in every def present in `labs/index.json` (5,624 entries on 76 templates). Reader: `books.json` 29 books and 419 chapters, of which 83 are Class 8; `check_books` ok; chapter counts equal reader-file counts in every subject (15, 13, 14, 13, 13, 15). No combining marks; no banned Hindi words in Hindi prose.

**Printed-section sweep at the finish:** 7 chapters, all listed in §16. They are a numbering defect, not a content one, and none of them blocks a reader.

**Open items carried forward:** sanskrit hsde1 ch10 and ch13 sit at 35.1% and 35.2% on the longest side, a fifth of a point over the bar, reported as measured rather than rounded; the 58 chapters on the shortest side are the parity pass, and §24 sizes it at 2,345 items whose key is the unique shortest option in at least one language.

**The package.** `c08-handover.tar.gz` holds this file, `labs/index.json`, all 83 defs, `reader/content/books.json` and the whole of `reader/content/c08` including each subject's `book.json`, `index.json` and `search.json`. It was verified by extracting into a clean directory and running the labs checker, the reader checker and the counts against the extracted copy: 83 chapters, 83 defs, 6 book files, 0 labs problems, 0 unparseable files, and every def lab present in the extracted index.

## 26. Twelve Hindi agreement fixes applied at the merge

The parent's agreement scan over the finished book found twelve strings where a postposition did not agree with the noun it governs. Eight of them were fixes that lanes had reported as done and quoted back, and which the tree did not contain: the delivery-path fault recorded in §23, in its worst form, because the corrected string existed in a message and never in a file. Four more no lane had seen, all in chapters whose lanes had closed. All twelve were applied in place, as text only, and the reader checker was re-run over all 83 chapters afterwards: 83 ok, none failing.

english hepr1 ch01 "किताब का पहेली" → "किताब की पहेली"; ch02 "Jones का तुक" → "Jones की तुक" and "किताब के माफ़ी" → "किताब की माफ़ी"; ch03 "ब्यौरे वाले किताब" → "ब्यौरे वाली किताब"; ch05 "लड़के के मदद" → "लड़के की मदद"; ch06 "एन डैश का किताब का नियम" → "एन डैश की किताब का नियम" and "हर काम का जगह" → "हर काम की जगह". maths hegp1 ch07 "दो राशियों की भाग से तुलना" → "दो राशियों के भाग से तुलना", three occurrences. maths hegp2 ch05 "बिना क्रम के सूची" → "बिना क्रम की सूची". social hees2 ch07 "2050 का दुनिया" → "2050 की दुनिया", both occurrences, the second of which also read "दुनिया अनुमान है" and now reads "दुनिया का अनुमान है". social hees2 ch08 "गणित की स्कूल" → "गणित के स्कूल". science hecu1 ch07 "छेद के रात भर में" → "छेद, रात भर में", where the comma replaces a postposition that governed nothing.

One flagged string was left alone deliberately: english hepr1 ch13 "स्टेशन के सुरक्षा नियम", where के governs नियम and the phrase is correct. The scan raised 91 strings in all; 54 of them are compounds and verbal nouns where the postposition governs a different word, which is why the list is a lead and not a work queue.

**The lesson, in the strongest form it has taken here.** A lane's report is not evidence that a file changed. Six of these had been reported fixed, with the corrected string quoted, and the file in the tree was the pre-fix copy the tarball carried. The only proof is the string in the file that ships, counted, after extraction.
