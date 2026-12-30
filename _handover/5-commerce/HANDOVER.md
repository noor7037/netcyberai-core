# Class 12 commerce pack: Business Studies, Economics, Informatics Practices, Computer Science and Accountancy

Reader chapters for the Class 12 commerce stream, plus the book spine that makes them list, plus the
instrument changes the build needed. Base: `netcyberai-core` main `749238b4`.

## What is in the pack

| subject | chapters listed | with reader content |
| --- | --- | --- |
| accountancy | 14 | 14 |
| biology | 13 | 13 |
| business_studies | 11 | 11 |
| chemistry | 10 | 10 |
| computer_science | 13 | 13 |
| economics | 11 | 11 |
| english | 14 | 14 |
| geography | 21 | 21 |
| hindi | 27 | 24 |
| history | 12 | 12 |
| informatics_practices | 7 | 7 |
| mathematics | 13 | 13 |
| physics | 14 | 14 |
| political_science | 15 | 15 |
| psychology | 7 | 7 |
| sanskrit | 21 | 10 |
| sociology | 15 | 15 |

Class 12 lists 238 chapters: 224 authored and 14 not yet authored, of which 31 are the elective books - Kaleidoscope 8, Shashwati 11, Antra 3, Antral 9 - held pending Noor's decision.

Nothing generated is in this pack. `books.json`, every `index.json` and `search.json`, `labs/index.json`
and the packed copies under `packed/` are written by scripts, and two packs cut against the same base
would overwrite each other's book list. The pack ends with the regeneration, in this order.

## This pack changes four scripts and one stylesheet

The content does not behave without them, so they are not optional - but they are also the only
reason this drop is not purely additive, and that is worth knowing before it is applied.

- `reader/scripts/check.mjs` - adds the term-aware Hindi exemption for Classes 9-12: a bookish word
  inside a term the chapter declares is not counted as an advisory. Applies to the spoken-word list
  only; a banned-list word still fires wherever it stands.
- `reader/scripts/books-lib.mjs` - makes a chapter whose syllabus is defined in sections resolve, so
  it lists instead of vanishing. Without it 19 Class 12 chapters are invisible in the app.
- `reader/scripts/check_books.mjs` - accepts the section suffix on a chapter file, so the checker
  agrees with the book builder about what a chapter is.
- `reader/reader.css` - adds two font families after the generic so the Unicode subscripts and
  superscripts the science and maths labels use have a glyph. One line, additive, and it engages only
  where the fonts the reader already names have no glyph.

If another session has touched any of these four on the target branch, stop and settle which version
wins before applying. A copy-over would revert its work silently.

## A reader fix you can drop: the subject name in the breadcrumb

`reader/reader.js` is the fifth file this pack touches, and unlike the other four it is not needed for the
chapters to work. It is separable: drop it and every chapter still renders.

What it fixes. The chip at the top of every chapter page reads "Class 12 · Accountancy · Chapter 2". The
subject name comes from a hard-coded map inside `reader.js`, which carried only seven subject ids -
english, hindi, mathematics, sanskrit, science, social_science and evs. Any subject not in that map falls
back to the raw id with its first letter capitalised. For the Class 12 subjects this build adds, that put
`Computer_science`, `Business_studies`, `Informatics_practices` and `Political_science` on screen in
English, underscore and all, and in Hindi it put the same raw English id inside an otherwise Hindi chip.

The fix adds the thirteen missing ids, each with an English and a Hindi name. The Hindi names are taken
from the subject's own usage in the chapters where the chapters use one - accountancy is लेखांकन because
that is the word the accountancy chapters use 52 times, not लेखाशास्त्र, which they never write.

What happens if it is dropped: the chapters are unaffected, and thirteen subjects show a raw id, four of
them with an underscore, at the top of every page.

## Chapters in the pack, topic and item counts

| subject | chapter | topics | topic items |
| --- | --- | --- | --- |
| physics | 1 | 14 | 112 |
| physics | 2 | 14 | 112 |
| physics | 3 | 13 | 104 |
| physics | 4 | 10 | 80 |
| physics | 5 | 6 | 48 |
| physics | 6 | 8 | 64 |
| physics | 7 | 8 | 64 |
| physics | 8 | 4 | 32 |
| physics | 9 | 7 | 56 |
| physics | 10 | 7 | 56 |
| physics | 11 | 8 | 64 |
| physics | 12 | 6 | 48 |
| physics | 13 | 7 | 56 |
| physics | 14 | 7 | 56 |
| chemistry | 1 | 7 | 56 |
| chemistry | 2 | 8 | 64 |
| chemistry | 3 | 5 | 40 |
| chemistry | 4 | 7 | 56 |
| chemistry | 5 | 7 | 56 |
| chemistry | 6 | 8 | 64 |
| chemistry | 7 | 6 | 48 |
| chemistry | 8 | 10 | 80 |
| chemistry | 9 | 10 | 80 |
| chemistry | 10 | 6 | 48 |
| mathematics | 1 | 4 | 32 |
| mathematics | 2 | 3 | 24 |
| mathematics | 3 | 7 | 56 |
| mathematics | 4 | 6 | 48 |
| mathematics | 5 | 7 | 56 |
| mathematics | 6 | 4 | 32 |
| mathematics | 7 | 10 | 80 |
| mathematics | 8 | 2 | 16 |
| mathematics | 9 | 6 | 48 |
| mathematics | 10 | 10 | 80 |
| mathematics | 11 | 8 | 64 |
| mathematics | 12 | 4 | 32 |
| mathematics | 13 | 8 | 64 |
| biology | 1 | 7 | 56 |
| biology | 2 | 7 | 56 |
| biology | 3 | 5 | 40 |
| biology | 4 | 7 | 56 |
| biology | 5 | 11 | 88 |
| biology | 6 | 9 | 72 |
| biology | 7 | 7 | 56 |
| biology | 8 | 6 | 48 |
| biology | 9 | 6 | 48 |
| biology | 10 | 5 | 40 |
| biology | 11 | 4 | 32 |
| biology | 12 | 5 | 40 |
| biology | 13 | 6 | 48 |

| subject | chapters | topics | topic items |
| --- | --- | --- | --- |
| physics | 14 | 119 | 952 |
| chemistry | 10 | 74 | 592 |
| mathematics | 13 | 79 | 632 |
| biology | 13 | 85 | 680 |
| **total** | **50** | **357** | **2856** |

## Apply it

```
node labs/scripts/index.mjs
node reader/scripts/index.mjs
node scripts/pack_content.mjs
node reader/scripts/check_books.mjs
node reader/scripts/check.mjs reader/content/c12
```

Five commands, this order, and the third is the one that is easy to drop.

1. `labs/scripts/index.mjs` registers any amended lab.
2. `reader/scripts/index.mjs` writes `books.json`, every `index.json` and every `search.json` for the
   tree that is actually there.
3. `scripts/pack_content.mjs` writes the packed copies under `packed/`. It exists because
   `next.config.js` now ships only the packed copies and leaves the plain JSON out, so a content
   delta that is not packed never reaches the deployed reader. Skip it and the chapters are in the
   repository and missing from the app.
4. `reader/scripts/check_books.mjs` must print `books: ok (...)`.
5. `reader/scripts/check.mjs reader/content/c12` must report no problems; its last line is the last
   chapter it checked.

## Def amendments

Applied:

| subject | chapter | topic | lab | reason |
| --- | --- | --- | --- | --- |
| physics | leph1 ch01 | 1.9 | `c12-physics-leph1-ch01-flux-angle` | Flux depends on the tilt of the surface; a cos curve of flux against angle shows the mechanism the def had marked as why_no_lab. |
| physics | leph1 ch01 | 1.11 | `c12-physics-leph1-ch01-dipole-torque` | Torque on a dipole varies as sin of the angle; a sin curve of torque against angle shows the mechanism the def had marked as why_no_lab. |
| physics | leph1 ch04 | 4.8 | `c12-physics-leph1-ch04-parallel-force` | Force per metre against current in the second wire, with separation as the slider: it shows the 1/d law as a number the reader can read off, which the diagram cannot. |
| physics | leph1 ch05 | 5.2.3 | `c12-physics-leph1-ch05-dipole-torque-angle` | tau = mB sin theta with both zero points and the maximum at 90 degrees, which a static diagram cannot show as the angle moves. |

Declined, examined and recorded:

| subject | chapter | topic | reason |
| --- | --- | --- | --- |
| chemistry | lech2 ch07 | 7.3 | A sorting exercise over pre-drawn structures re-reads a diagram the chapter already draws. It tests nothing a mechanism would; the diagram already carries it. |
| chemistry | lech2 ch07 | 7.5 | A sorting exercise over uses is a reading task, not a mechanism. A lab here would decorate the page, not teach anything the diagram cannot. |
| chemistry | lech2 ch08 | 8.8 | The dimer and the solubility trend are already drawn and counted in the chapter's own diagrams; the only bench test would be a boiling-point comparison the diagram already states. |

Rule: a lane may amend a def in its own subject only, where the def marks a topic `why_no_lab` and a
lab is genuinely possible. No lowering the checker's cap, no invented lab for a topic with no
mechanism. Standard: a lab must do something the diagram cannot.

## The rules this pack was built to

Everything below is reference: the standard every lane was held to, the defects that standard was
written to catch, and the commands that catch them. None of it is optional reading for whoever
maintains this next, and none of it repeats the pack's own numbers, which are above.

## A green result you cannot point at evidence for is not a green result

Four gates in this build returned green because they never ran. Each one is a different mechanism and
the same defect: the instrument reported the absence of complaints, and the absence of complaints was
read as a pass. They are listed together because the fix is one habit, not four patches, and because
the next person will meet a fifth shape of it that is not on this list.

**1. The English slot holding Hindi.** A chapter whose `en` slot carries the Hindi passes `check.mjs`,
passes the measure pass, renders, and opens in the reader. Every gate is green and the app shows Hindi
twice. Nothing in the structure of the file is wrong, so no structural check can see it. It was found
by reading a rendered page in English and noticing the page was not in English.

This is now the most repeated defect in the build - five instances, and every gate green on all five.
English shipped with it first. Chemistry's strings came the same way, drafted in English and retrofitted.
Then sanskrit: three of its four later chapters arrived with Hindi drafted into both slots, 49 pairs in
ch08, 31 in ch09 and 9 in ch10, and the lane caught it with an audit rather than with the checker. Say
it plainly to whoever builds Class 11 or the electives: the gate does not catch a language slot holding
the wrong language, so a chapter is not done until something has looked at both slots. A count of green
verdicts is not that look.

**2. A non-string in a diagram's `texts` map.** `v.en.toLowerCase()` at check.mjs line 439 throws on a
number - a year in a timeline, a figure in a chart - and the checker then prints no verdict at all and
exits non-zero. A run that prints nothing reads exactly like a run that had nothing to report. The
defence is to count the verdict lines and compare them to the chapter count; a missing line is a
failure, not a silence.

**3. A file list gating only its first file.** `check.mjs a.json b.json c.json` gates `a.json`, prints
one verdict, exits 0. A lane that gated with a list and read the one ": ok" certified one chapter and
assumed thirteen. A shell glob is worse: it pulls in `book.json` and the indexes, the checker dies on
the first of them, and again prints nothing. Pass the directory, and assert the verdict count equals
the chapter count.

**4. `REPORT []` from a page that never loaded.** The diagram renderer prints `REPORT []` both when a
layout is clean and when Chrome never loaded the page. With no static server on port 8099, Chrome shows
an error page, there is nothing to measure, and an empty report is indistinguishable from a perfect
one. The accountancy lane caught it only because it went looking for the PNGs and found none. With the
server up the report became real and immediately found two genuine layout defects in a two-column
diagram that the empty report had already declared clean.

**The rule.** A gate is green only when it can show the evidence it produced, and the evidence has to
be something that would have been different had the gate found a fault. For the instruments in this
pack that means, concretely, at closeout:

- `check.mjs`: the number of verdict lines equals the number of chapter files, and every line is `ok`.
  Not one line, not an empty run.
- Diagram measurement: one PNG on disk for every diagram the chapter claims, produced by a run against
  a live server, and someone looked at each one. The report alone is not the evidence; the image is.
- `en_audit.py`: zero flags over a pair count that equals the pair count of the files gated.
- Labs: every referenced lab id resolves in the committed def (see "Two checks that are commands, not
  warnings" below).

**The closeout question to put to every lane.** Not "did the diagrams measure clean" but "which image
did you look at, for each diagram you say you measured". A lane that cannot name the file has not
looked. The lanes that shipped did attach real rendered pages to their reports, so the shipped packs
are not affected by item 4; the question goes in because the next lane will not know to ask it.

**The count to compare against.** `diagram_count.py` in this build counts the `svg` strings each
chapter file carries, per subject, so a lane has a number to hold its PNG folder against rather than
a feeling that it measured everything. As this pack stands, 204 chapter files claim 1,265 diagrams:

| subject | chapters | diagrams | subject | chapters | diagrams |
| --- | --- | --- | --- | --- | --- |
| physics | 14 | 216 | geography | 21 | 98 |
| biology | 13 | 85 | history | 12 | 86 |
| computer_science | 13 | 86 | political_science | 15 | 86 |
| mathematics | 13 | 79 | sociology | 15 | 58 |
| business_studies | 11 | 79 | english | 14 | 59 |
| economics | 11 | 79 | hindi | 24 | 60 |
| chemistry | 10 | 74 | informatics_practices | 7 | 54 |
| accountancy | 4 | 34 | psychology | 7 | 32 |

A subject's PNG count that comes back at zero, or at a fraction of its column, is the signature of a
render pass that never reached a page.

The general form, for whatever gate the next person builds: a check that can fail silently is worse
than no check, because it spends the trust a check is supposed to earn. Before trusting any green
result in this build, ask what it printed, how many times it printed it, and what file it left behind.


## A count that is plausible and wrong

The computer science lane reported 83 diagrams and 166 PNGs for thirteen chapters. The files it sent
contain 86. The cause: its PNG count came from a glob that also matched the stitched `combo_en.png`
where one existed, and it subtracted one per chapter to correct for it. Three chapters - ch01, ch02,
ch03 - have no combo file, so in those the subtraction removed a real diagram instead of a stitched
one. Diagram steps equal PNG files in every chapter now.

This is worth a section of its own because the error is invisible in the way that matters. 83 and 166
are internally consistent, the arithmetic that produced them is sound, and nothing about the number
looks wrong. A wrong number that looks right is worse in a handover than a number that looks wrong,
because nobody rechecks it. The 86 came from counting the `svg` strings in the chapter files directly
(`diagram_count.py`), which is the thing being counted rather than a proxy for it.

The general rule, alongside the one in the section above: count the thing itself, and know which files
your glob pulled in. A derived or stitched artefact in the same folder as the artefacts you mean will
join the count silently, and a correction applied per chapter rather than per matching file turns one
error into two.

**The same trap in a smaller size: one string, two places.** A unique-string count is not a count of
edits. When the sanskrit lane fixed a Hindi sentence in ch10's `en` slot, the same sentence stood in two
places - the topic pool and the test - so two copies changed while the unique count moved by exactly one.
Its ch07 fix moved the count by one for one edit, and its ch10 fix moved it by one for two. A reviewer
comparing before and after counts would have called ch10 a miss. Inspect the file, or diff it, rather
than counting the strings you think changed.

What the lane did next is the part to copy: when its number did not reconcile, it went and looked at the
three chapters it had miscounted rather than re-adding them. It built one image per chapter with the
English strip beside the Hindi strip at native 360 px and read all three - seven diagrams in ch01,
eight in ch02, seven in ch03 - and reports every label inside its box, arrows pointing down, the Hindi
carrying the same line count as the English, nothing clipped. So the handover figure is 86 diagrams and
172 PNGs, and every one of the 86 has been seen in both languages. That is the third lane today to find
a real defect by going back to look when a number did not add up.

## A process finding from the chemistry lane, for the other lanes at closeout

The chemistry lane drafted its explanations and option whys in English first and then had to
retrofit Hindi into about 450 strings, which cost it four turns. Its own rule, written after the
fact: every string bilingual in the first draft. Physics and biology will hit the same wall if they
have not already. This is not a scolding, it is the cheapest four turns in the build.

Biology then showed the other half of it: its ch07 started at 13 advisories instead of 44 because
the first draft was written with the Hindi standard already in force, rather than cleaned afterwards.
The cheap fix is the one applied before the draft, not after it.

Mathematics then showed what a defensible advisory looks like, and what a substitution would have
destroyed. Its fixed terms were left alone, phrase by phrase: सरल रेखा in ch05 twice and ch09 once,
सरल रेखाओं in ch06, सरल वक्र in ch08 twice - आसान would turn a straight line into an easy line and a
simple curve into an easy curve. Also kept: किग्रा as a unit symbol in four chapters, द्वारा inside
two ch07 topic titles, and अधिक inside अधिक कोण, obtuse angle, in ch10 and ch11, where ज़्यादा कोण
would be wrong.

The counts are the evidence the standard was applied rather than asserted. Chemistry's per-chapter
bookish-Hindi advisories fell from 20 and 21 to 0 and 13. Mathematics' final counts, chapter by
chapter: 0, 0, 0, 0, 3, 1, 0, 1, 1, 4, 4, 0, 0 - fourteen in the whole book, from a first pass that
ran to 170. Fifteen printed-term advisories remain, in ch01, ch09, ch10, ch12 and ch13.

## The label rule pushes prose toward the technical, on purpose

The checker's key-term rule is a substring test on diagram labels: a term passes only if its exact
word appears in a card. That is why some labels read more technical than the prose around them -
"A selectable marker flags the host", "Gel electrophoresis slows each fragment". Biology ch09 met
the conflict and changed the labels rather than weakening the terms, which is the right trade. The
note should say plainly that the rule pushes label prose toward the technical and that the push was
accepted deliberately, so nobody later reads it as clumsy writing.

## When a term will not fit: change the diagram, never the term

Sanctioned resolution, worked by biology ch06 t07: the label had to carry "Hardy-Weinberg
equilibrium" and the term would not fit the card it was in, so the diagram changed - two cards
became three and the term became a card head instead of being squeezed into a sentence. No lane ever
shortens a term to make it fit; the picture moves instead.

Biology ch08 stated the rule for the harder case: the term survives, and if the Hindi word for it is
too long for the box, the diagram changes shape rather than the word. The term is kept on the English
side only where the Hindi itself does not fit, and the box grows.

## The collision rule, in a form a lane can implement

Mathematics built the first instrument in this build that sees a class of fault we had been catching
by eye. The method, worth copying:

1. Bucket every label by rounded y, so each table row is one bucket. Widen the bucket to 6 px: physics
   had two labels at y=40 and y=42 that ran into each other, and exact-y bucketing missed them.
2. Sort each bucket by x.
3. Estimate rendered width as 0.52 em per character, times 1.05 for Devanagari, at the cell's font size.
4. Compute each label's right edge from its text-anchor.
5. Flag the row when a label's right edge passes the next label's left edge minus 3 px.
6. Run it per language, because the class is shared and the two strings differ in length.

That catches what a page-bounds check cannot: both labels inside the 360 px frame while the left one
has run into the column beside it. The same pass does the viewBox bounds test, so one script reports
both off-the-page and colliding-with-the-next-column.

Three limits of the method, found by using it:

- It only compares label against label. A curve can run straight through a label and the tool stays
  silent, because it never looks at a path. Biology ch11's growth curve passed through "Logistic
  growth" in both languages and the instrument saw nothing. The method covers text, not geometry,
  and no lane should read a clean run as covering the drawing.
- A 165 px half-width column cannot hold a Hindi label of any useful length. Biology rebuilt its
  life-history diagram from two half-width columns to three full-width cards after the overlap pass
  found eleven hits its eye had passed. 165 px is not a column, it is a squeeze.
- It measures every label at 13 px, the body size, so a title set larger is under-measured. Biology
  ch12 carried a 15 px bold title of about forty characters that ran off the page while the tool
  reported the frame clean; the render showed it and the title was shortened. Where a cell is not
  body text, pass its real font size and weight to the width estimate, or the number means nothing.

Three limits, all three found by rendering the diagram at 360 px in both languages and looking at it.
The instrument is a filter that removes most of the work, not a proof that the page is right: looking
is still the check of record, not the fallback for when the tool is unavailable.

And one class has no instrument of its own, though three lanes measure it three ways. Multi-column
collapse - a diagram that becomes a single-column list of sentences: physics and biology report it
UNCHECKED, having reached the gap independently; mathematics checks it crudely, flagging a diagram
whose rows each carry one label and then reading the title to tell a collapsed table from a
legitimate stacked-box flow, and it found four genuinely collapsed tables in ch01, ch02 and ch03 and
rebuilt them as two-column. The honest summary is that this class is caught by instrument plus
judgement, not by either alone, and it is not a zero.

## The kit's bar helper was defective, and no chapter in this pack uses it

Biology hit the fault in ch13, replaced the chart by hand and reported it as a shared-defect
question. Two faults in the kit's `svg.bars`:

- the y-axis arrow was drawn from y=34 down to the baseline, so it pointed at the floor;
- the value label above each bar was centred with no clamp, so a label wider than the column pitch
  ran under the neighbouring bar.

Checked across the pack instead of assumed: of 386 diagrams in the 46 chapters with content, two
draw columns, and neither comes from the template. `svg.bars` output has a signature - `rx="3"` bar
rects, one axis line from x=36 to x=340 at y=250, one at x=60 from y=34 to y=256 - and no diagram in
the pack matches it. The two hand-drawn column charts, biology ch13 and mathematics ch08, both point
their axes the right way (horizontal to the right, vertical upward), and their labels clear the
frame in both languages by browser bounding box, not by estimate.

No chapter is affected. The helper is fixed in the lane kit: the arrow runs bottom to top, the value
label is clamped to the frame, and the docstring says plainly that no clamp fixes a label wider than
its slot - shorten the label or rebuild the chart. Any lane that had used it before this pack would
have shipped a down-pointing axis.

## What rendering catches that the checker cannot (eleven classes, all seen tonight)

1. A label that runs past the frame (mathematics ch08, physics ch01 and ch08, biology ch01 one
   label, biology ch02 sixteen).
2. A label crossed by an axis or colliding with a curve (mathematics ch08, chemistry ch02).
3. A figure captioned "thin strips" that drew no strips (mathematics ch08).
4. A caption that claims a line the drawing does not contain: chemistry ch03 promised a straight
   zero-order line and a halving curve and drew only one, so caption and alt now describe what is
   drawn.
5. ASCII placeholders where the symbol belongs: physics ch03 rendered "rho", "sigma" and "alpha"
   as words in the diagram instead of ρ, σ, α.
6. A word printed twice in one label: biology ch05 had "प्रतिकृति प्रतिकृति", which reads as a typo to
   a child and passes every structural rule.
7. A figure that is structurally perfect and contains no picture, or the wrong picture: physics ch06
   t03 and t08 drew their curves in data coordinates instead of SVG pixels and rendered as empty axes
   with labels floating; physics ch07 drew a sine sampled at thirteen points, which rendered as a
   triangle wave and would have taught that alternating current is triangular. check.mjs saw a
   well-formed SVG in all three cases, correctly labelled. A figure can be well formed, correctly
   labelled and still draw the wrong thing, and only the shape of the curve catches it.
8. Filler cells standing in for content: mathematics grid tables carried cells reading "step 1" and
   "step 5" where a value belonged.
9. A left-hand label running into the second column of a table at 360 px.
10. A multi-column diagram collapsed into a single-column list of sentences, which stops being a
    diagram and becomes prose in a box.
11. A build helper that does not walk the thing it formats. Physics ch11 found two of these, both in
    the same family as an earlier one that printed the literal string "en" into every option: the
    Hindi fallback pass was not walking diagram text, so a panel gloss carrying only Greek symbols
    slipped past the no-Devanagari rule; and faded-item "why" lines written as plain tuples came out
    as the literal string "en". Both are coerced at build now.

12. A character that is right in the data, right in the checker and absent from the font the page
    names. The labels set subscripts and superscripts as Unicode - U+2080-209C and U+2070-207F - and
    the reader's stack names Segoe UI, Roboto and Noto Sans Devanagari, none of which is guaranteed
    to carry them. Physics saw R₀ print as "R," on one device and only by looking at the render.
    Where they live, measured over the whole pack: chemistry none, biology none, mathematics 1,494,
    physics 4,052 - and only 115 of those 5,546 are in diagram labels (mathematics ch02, ch03, ch04,
    ch07; physics ch01, ch02, ch04, ch07, ch09, ch11, ch12, ch13). Rendered at 13 px and 15 px bold in
    both the body stack and Mukta they print correctly wherever the fallback carries them, so the
    defect is a property of the device, not of the file. No instrument reads the font.

The pattern under 11 is worth naming, because it is the class the instruments keep missing: an
instrument only checks what it walks, and every helper that formats text is a place where a whole
class of strings can bypass a rule in silence. When a lane writes a helper that renders strings, the
check has to walk that helper's output too, not only the chapter data it was given.

Ten entries, eight kinds once the three caption-and-drawing disagreements (items 3, 4 and 7) are
counted as one kind. None of the ten was visible to any checker in the build.

Two notes on the list itself. A label ending at exactly 360 of a 360-wide frame counts as off the
frame - on the edge is off the edge - and the physics instrument was right to call it. And one fault
this build found without a human looking: physics ch09's build helper mixed plain and wrapped pairs
in one options list, so the wrapper unpacked the dict keys and every option text became the literal
string "en". check.mjs caught it as filler text. That is the checker earning its keep, and it is the
one class in this list the instruments found on their own.

The pattern in all five: the checker reads structure, not meaning. It cannot tell that prose and
picture disagree, or that a symbol is spelled out.

One more from the gate rather than the eye: a chapter test can come up one item short and still
look right, because the marks still add up to the total. Chemistry ch04 was at 19 items. Count the
items, not just the marks.

And one class that belongs with the list above rather than with the eye: a render pass that measured
nothing. The first section of this document covers it - `REPORT []` means clean and also means the
page never loaded - so treat a measurement as evidence only alongside the PNG it produced.

## Sanctioned fallback when a key term has no diagram label

A "Terms to hold on to" panel on the topic, listing the terms with their Hindi, is the accepted
way to keep a term reachable on a Hindi page when no diagram carries it. Physics ch02 uses it on
12 topics. Lanes should use this panel rather than inventing their own device, and rather than
forcing a term into a diagram where it does not belong.

## Measured label widths at 360 px (use these before rendering, do not guess)

Stricter set, from the physics lane, adopted as the pack standard:

- flow steps: 46 characters (English)
- titles: 38 characters
- compare bullets: 22 characters
- a plotted label on either axis: refused, place it off the axis

And the character count is a first filter, not a proof: two physics ch05 diagram titles passed the
length guard and still ran off the frame at 360 px. A title inside the limit can still be outside
the picture, and only the render tells you.

Corroborating set, from the biology lane, measured with PIL at 13 px:

- English: safe under about 44 characters
- Devanagari: safe under about 38 characters

Both lanes agree where they overlap. Where they differ, the physics numbers are the stricter and
are the ones to build to.

The character count is unreliable in both directions, and that is settled now rather than argued. The
physics lane stopped estimating: it renders every diagram with its real strings and asks the browser
for each text element's bounding box, then flags a label whose right edge passes 358, whose left edge
is inside 2, or whose box overlaps its neighbour by more than 3 px - both languages, every diagram,
all ten of its chapters. Nothing flagged. Its first attempt at a stricter estimate (title at 15 px
bold, 0.58 em per character) produced fourteen failures and every one was a false positive that the
browser measured well inside the frame. The rule for any lane that follows this pack: estimate to
find suspects, browser bounding box to decide. A lane holding only the estimate has neither a proof
nor a safe filter.

One more limit, from the biology lane: its measure.py measures Hindi with DejaVu, which carries no
Devanagari, so its Hindi widths are advisory only - it reports 337 to 365 px for labels that render
well inside the card. For Hindi the check is the overlap pass's factor plus the crop, not measure.py.

## Hindi advisories - settled, nothing owed by Noor

Every chapter ships as written except chemistry ch01-ch08, which were rewritten after the checker
flagged bookish words. Final state of the chemistry book, by chapter and by word:

| chapter | advisories | words kept |
| --- | --- | --- |
| ch01-ch04 | 0 | तथा, कठिन and प्रयोगशाला were rewritten as prose |
| ch05 | 13 | अधिक 12 (excess sense), सरल 1 (simple molecule) |
| ch06 | 9 | द्वारा 6, अधिक 3, स्वयं 1 |
| ch07 | 11 | नेत्र 9, अधिक 2 |
| ch08 | 1 | द्वारा 1 |
| ch09 | 6 | अधिक 6 |
| ch10 | 2 | सरल 2 |

Every remaining word is a correct term-sense use, recorded rather than rewritten. No contextual
exemption was built in the checker for any of them.

Biology, same rule, by chapter - the lane's own before-and-after counts:

| chapter | advisories before | after |
| --- | --- | --- |
| ch01 | 4 | 1 |
| ch02 | 6 | 0 |
| ch03 | 6 | 1 |
| ch04 | 5 | 0 |
| ch05 | 44 | 9 |
| ch06 | 42 | 41 |
| ch07 | 13 | 13 |
| ch08 | 20 | 20 |
| ch09, ch10, ch11, ch12, ch13 | 0, 2, 0, 2, 0 | unchanged |

What survives is not debt: भोजन as the correct noun for food, सरल in the simple-form sense, द्वारा as
the passive marker, अधिक in its technical sense, and स्वयं inside स्वयं-निषेचन, the declared term for
selfing.

The lane corrected itself in the same report, and the correction belongs in the record rather than
the tidier claim: it had said ch06-ch13 needed no backfill, which was true only for ch09 and
ch11-ch13. ch06, ch07 and ch08 predated the word rulings. The delivered ch07 and ch08 turn out to
carry none of तथा, केवल, प्रायः, आरंभिक, कठिन or समाप्त, so nothing is owed there; the claim was
wrong when it was made, the measurement is what stands.

One word needed the app rather than a lane to settle it. The reader's own interface calls the
interactive lab widget लैब - `reader/reader.js`, `lab: { en: 'Lab', hi: 'लैब' }`, the button reads
'लैब खोलो', and the completion line reads 'लैब पूरी हुई' - so लैब stays wherever it names that widget,
and जाँच is the word for a real laboratory or a test. That is why about sixty लैब remain in biology
by design, and why chemistry's जाँच and biology's जाँच now agree.

The standard behind all of this is not "get the count to zero". It is: leave the uses that carry
meaning and rewrite the rest. Physics ch12 is the clearest example in the pack - केवल appeared 46
times, and the answer was five सिर्फ़ and forty-one sentences rewritten or with the word dropped,
because forty-six सिर्फ़ would have been a tic wearing a fix's clothes. A lane that trades one
repeated word for another repeated word has not fixed anything; it has moved the tell.

The line that makes the number honest across all three subjects: every advisory that survives in
this pack has a sentence beside it saying why the word is correct there, and no contextual
exemption was built in the checker for any of them.

## The two word lists, and what each one does

The checker carries two lists and they behave differently, which is the thing most often got wrong
when the standard is passed between lanes.

- `SPOKEN_HI` - bookish words with a spoken form (तथा, कठिन, केवल, द्वारा, आरंभ, and so on). At Classes
  9-12 a hit prints the bracket "bookish Hindi words to clean" and the chapter still gates `: ok`.
  द्वारा is on this list, not the other one.
- `BANNED_HI` - 25 words the founder ruled out outright (प्रयोगशाला, प्रायः, स्वयं, गतिविधि, किग्रा and
  the rest). At Classes 1-8 a hit is a failure: `bad()`, and the chapter cannot print `: ok`. At
  Classes 9-12 it is counted in a separate bracket, "printed-term advisories", and the chapter still
  gates - which is why economics could show 17 of them and pass.

So at Class 12 neither list blocks a gate; both are advisories, reported separately. The difference
that matters for a lane is editorial, not mechanical: a spoken-list word can be kept where rewriting
it would damage the lesson, with the reason written beside it, while a banned-list word is one the
founder ruled out and is rewritten wherever it stands.

An editorial note to carry forward rather than a rule: 20 द्वारा sit in shipped chapters as recorded
advisories - biology 9 (ch01, ch03, ch05 five times, ch06, ch07), chemistry 7 (lech2 ch06 six times,
ch08), mathematics 2 (lemh2 ch07), physics 2 (leph1 ch06, leph2 ch11). द्वारा is not a wrong word; it
is a passive marker that reads worse than an active sentence. It is counted here so nobody finds it
later and wonders whether it was missed, and it is not worth reopening three delivered packs for.

Two examples of that judgement, both from the sanskrit lane: तथा kept inside a sandhi example, where
rewriting it would destroy the thing being taught; द्वारा rewritten to "ईश्वर की ओर से", because in
that sentence it was the passive marker standing in for plain Hindi. Both are the right calls and
neither needed the checker to make them.

## The Hindi standard, in the words of the lane that stated it best

History's note, kept verbatim because it says in three clauses what the rest of this section takes
pages to explain: किग्रा and unit symbols and technical अधिक kept as recorded advisories with their
reasons, everything else rewritten in the sentence, no contextual exemption built into the checker, no
repeated word swapped for a synonym.

That is the whole standard. A word survives because it carries meaning, and it carries its reason in
writing beside it; everything else is rewritten where it stands rather than exempted, and a word is
never traded for its synonym just to move a count.

## A CSV row is a line, not a list of fields

Restoring 19 catalog rows that a merge had dropped, the first attempt rebuilt each row by joining its
parsed fields. That stripped the quoting from one geography title that contains commas -
"Classification of Urban Settlement (On the basis of population, Occupational Structure and
Administrative Set up)" - and left a malformed row that still looked like a restoration. It showed up
as a remaining removal in the re-diff, which is the only reason it was caught.

Restore a CSV row by taking the original line verbatim and putting it back where it was. Anything that
round-trips a line through a parser will eventually rewrite something, and a diff that still shows a
removal after a "restore" is the signal.

## Two checks that are commands, not warnings

Both of these find faults no gate sees. Run them before a pack closes, and run them on every subject,
not on the one that raised them.

**1. Every lab a chapter references must resolve in the committed def.** A merged or local def is a
derived artefact and must never be the thing a gate reads. The check: for each chapter file, take
every `steps[].lab` id and confirm it appears in the def the checker reads for that chapter - the plain
`u...chNN.json` where it exists, otherwise the union of that chapter's `.sN` section defs. `merge_defs.py`
in this build does the merge; the ids must be in the sections before it can carry them. English's first
tar failed exactly here: its chapters referenced `-paragraph`, `-images`, `-words` and `-stillness` labs
that existed in the lane's `/tmp` merge and in no committed def.

**One caveat that is not a content defect.** Headless screenshots of the reader show two tofu boxes in
the reader's own banner and in the chapter-test heading. That Chrome has no emoji font; the boxes
appear on pre-existing chapters too, including ones shipped months ago. Nothing in the pack causes it
and nothing in it can fix it.

**1b. One invocation per file, or one directory - never a list.** `check.mjs` gates only the first
argument when it is given a list of files: `node reader/scripts/check.mjs a.json b.json c.json` prints
one verdict line, for `a.json`, and exits 0. A lane that gated with a file list and read one ": ok" as
a batch pass certified one chapter and assumed the rest. A shell glob is worse, because the glob pulls
in `book.json`, `index.json` and `search.json`; the checker dies on the first of those and prints no
verdict at all, which reads as "nothing reported". A directory argument does iterate and prints one
verdict line per chapter. So: pass the directory, and assert that the verdict count equals the chapter
count. A single ok line is not a batch pass.

The same checker can also die silently on a non-string in a diagram's `texts` map - `v.en.toLowerCase()`
at line 439 throws a TypeError on a number, a year in a timeline or a figure in a chart, and then
prints no verdict and exits non-zero. Same symptom, same defence: count the verdicts, do not read the
absence of complaints as a pass.

**2. An English slot must be English.** A chapter whose `en` slot holds the Hindi passes every gate -
`check.mjs` ok, the measure pass ok, the diagrams render, the reader opens - and the app shows Hindi
twice. `en_audit.py` in this build scans every `{en, hi}` pair and flags: Devanagari inside an `en`
slot; an `en` slot identical to its `hi` slot *and* containing Devanagari; a doubled pipe or a pipe
standing between spaces (the packed English-then-Hindi variant). Identical Latin text is not flagged on
purpose - formulae, set notation, currency amounts and acronyms like LAN read the same twice and are
correct. Absolute-value notation (`|x|`, `|a||b|`) is not flagged either; a naive pipe test produces 260
false positives in mathematics alone.

**The one subject where that rule has to be read differently: sanskrit.** Sanskrit is taught in
Devanagari, so a Sanskrit term legitimately stands in Devanagari in both slots - उपनिषद् (upanishad) in
`en`, उपनिषद् in `hi` - and a quoted verse or a sandhi equation is identical in both by design. Run the
raw Devanagari-in-`en` test over sanskrit ch01-ch06 and it flags 309, 310, 359, 311, 379 and 397 of
roughly 690 pairs per chapter; every one sampled is a term or a quotation, not a defect. The test that
does discriminate is narrower: `en` identical to `hi`, longer than 40 characters, and containing no
Latin letter at all. Over those six chapters it returns exactly one hit, a board equation
(वेद + उपनिषत् = वेदोपनिषत् (गुण)) that is meant to read the same in both. A lane that reports sanskrit
clean on the raw count has not understood the rule, and a reviewer who reads sanskrit's 300 flags as a
failure will reject the cleanest subject in the build. Record the exception; do not relax the rule for
the languages that need it.

Both of the above are instances of the class described in the first section of this document: a gate is
only green when it can show the evidence it produced. The lab check shows it as a list of ids and a
def; the en audit shows it as a pair count and a zero.

## The checker this pack ships, and the one rule people get wrong

The canonical `reader/scripts/check.mjs` for this pack has sha256
`df039701abdd802dca675c7c3d1e0887fc62b20cc82ba0c98276b099a4c95a68`. Every lane gates against that
file, not against a local copy: a clean result that only one machine can reproduce is not a clean
result.

And gate it from where it lives. `check.mjs` derives the repository root from its own path - `READER =
dirname(script)/..`, `ROOT = READER/..` - so a copy run from `/tmp` resolves lab defs against `/labs`
and reports `no labs/defs file` for every chapter. I made exactly that mistake verifying a lane's claim
and got thirteen false failures from a copy at `/tmp`; the same file placed inside `reader/scripts/`
passed thirteen of thirteen. If a checker's results look catastrophic and uniform, check where the file
is standing before believing it.

What it adds over the committed main is the term-aware exemption for Classes 9-12: a bookish word
inside a term the chapter declares - its title, a topic title or short name, or one of its key terms -
is not counted as an advisory.

The rule people get wrong: the exemption applies to the spoken-word list only. A word on the banned
list is flagged wherever it stands, including inside a declared term and inside a topic title.
गतिविधि is the one that catches people out - it is the ordinary Hindi word for "activity", it appears
in topic titles by design, and the checker still counts it. Anyone who reads "declared terms are
exempt" as covering both lists will report a clean subject that is not clean.

## Where the catalog rows live, so nobody looks in the wrong file

A lane that greps the science file for a humanities subject reports a missing catalog entry that does
not exist. It has happened once. `data/catalog/` holds one CSV per board, stage and subject group, and
the Class 12 rows for this build are split across two of them:

- `cbse-2026-27-classes-11-12-science-maths.csv` (275 rows): biology, chemistry, computer_science,
  informatics_practices, mathematics, physics.
- `cbse-2026-27-classes-11-12-commerce-humanities-languages.csv` (896 rows): accountancy,
  business_studies, economics, english, geography, hindi, history, political_science, psychology,
  sanskrit, sociology.

The other files in the folder belong to other classes and boards and carry no Class 12 CBSE rows:
`cbse-2026-27-maths-science.csv`, `cbse-2026-27-classes-9-10-languages-social-science.csv`,
`cbse-2026-27-class-10-hindi-b-skill-subjects.csv`, the three `ncert-2026-27-classes-1-8` files, and the
two `cisce-2026-27-*` files. A subject's book.json maps chapter numbers to catalog keys, so the test is
not "is the subject in this file" but "does every key the book.json references resolve": sociology
references 15 and all 15 resolve, all in the commerce-humanities-languages file.

## The image briefs are briefs, not figures

**The scope fact, in one sentence.** These chapters ship with their diagrams and without the illustrated figures their defs commission: 248 Class 12 def files ask for 1,274 images and `labs/assets` holds none for Class 12, so every figure slot in this drop is a commission for a later stage, not a missing file.

A def's `images` array is a commission, not a manifest. Each entry carries `n`, `kind` (SCN for a
scene, DIA for a diagram), the topic it belongs to, a `use` line, what it `shows`, the `view`, what
should be `right` in it and what to `avoid`. No file on disk answers to any of them.

Across the Class 12 defs there are 248 files carrying 1,274 briefs - english 120, hindi 116, sanskrit
105, physics 85, accountancy 82, geography 82, biology 81, computer_science 81, political_science 76,
sociology 75, mathematics 74, chemistry 66, economics 64, history 63, business_studies 56,
informatics_practices 48. `labs/assets` holds 830 files and every one of them belongs to Class 10.

So when a lane reports that its def lists six figures and its extract has no assets directory, it has
found the state of the whole build rather than a fault of its own: the figures are a later stage, and
the briefs are what this drop was supposed to produce. Say that plainly in any review, so the next
person does not go looking for 1,274 missing PNGs or, worse, delete the briefs as dead references.

## What a diagram check has to promise

An empty measurement report is not a promise. The leca1 lane added the test that is: containment, every
label inside its own panel and every foot line inside the frame, measured per label against the box it
belongs to. The report says "nothing is wider than the page"; containment says "nothing has left the box
it sits in", and only the second one catches the defect a reader sees. Ask for it by name on every future
chapter, and ask for the image as well - a containment check can be green on a page that never loaded,
which is the first section of this document.

## Four known defects in the leca1 def, recorded once

The three lanes that built the computerised-accounting chapters all hit the same mismatches between the
def and the chapters, and all three placed their labs correctly instead of editing the def. Recorded here
once rather than per chapter, because the next person will meet them in the files:

| lab | pinned to | but listed at |
| --- | --- | --- |
| which-chart | 4.1 | 4.3 and 4.3.1 |
| double-bar | 4.3 | 4.3.1 |
| chart-steps | 4.2 | 4.2.4 |
| line-trend | - | no topic names it, so it is unused |
| payroll-parts | 3.1.1 | 3.1 and 3.1.1 |
| build-payroll | 3.1.2 | 3.1.3 |
| slm | 3.2.2 | 3.2 and 3.2.1 |

The rule the lanes followed, and the one to follow next time: a lane places labs per `topics[].labs` and
never re-points a def. The def is shared, a re-point silently moves another chapter's lab, and the gate
reads the def rather than the chapter, so the damage shows up somewhere else entirely.

## A screenshot of the error page is not a screenshot of the page

Headless Chrome in a container needs three things the reader check will silently do without: a unique
`--user-data-dir`, a `--virtual-time-budget` long enough for the chapter fetch, and a wait until the
local server answers. Miss any of them and the shot comes back as the reader's own "This could not load"
panel - a real page, a plausible image, 8 KB instead of 90. It happened on my first attempt and the only
reason I caught it was that the file was a tenth of the size of the lane's shot of the same page.

Two rules for anyone repeating this. Compare file sizes against a known-good shot before looking, and
look at the image rather than trusting that the command exited zero. The lane's own report of a render is
not the check; the image is.

And for the click-through the reader needs: the topic page reveals one step at a time behind a
`[data-continue]` button, so a plain screenshot never shows a diagram. A probe page served from the same
origin, clicking `[data-item]` options when Continue is disabled and then Continue until an `<svg>` wider
than 220 px is on screen, reaches the diagram in both languages. That is how the two diagram shots in this
drop were taken.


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
