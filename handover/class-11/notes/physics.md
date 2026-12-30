# Class 11 Physics (branch claude/c11-physics)

**Chapters done:** keph1 ch01 (example, by the lead), keph1 ch02.

**New templates (ch02)**
- `linemotion`: a line-motion bench: walk with an origin, trip averages, v0/a run, strobe fall, stopping distance.
- `slopearea`: chord to tangent on an x-t curve, and strips to exact area on a v-t curve.
- `eqpick`: find the unused letter, then choose the equation of motion.
- `reflex`: catch a falling metre stick, reaction time from t = sqrt(2d/g).

**CBSE 2026-27 gaps, ch02:** none found. The syllabus asks for the calculus treatment; it is in 2.2, 2.3.2 and 2.4.
Relative velocity (2.5) is not named in the CBSE list and the book text has no section for it, but Exercise 2.14 needs it, so there is one topic.

**Labs dropped in ch02:** xt-slope, braking-vt, heavy-light-fall (replaced by the new benches). throw-up and trains-relative were rewritten.
**Image rows:** 2.3 (braking) now points to 2.4.3; both 2.4 rows (throw-up, heavy and light fall) to 2.4.2.

**Blocked chapters:** none.

**Doubts**
- `reflex` includes a few hundredths of a second of screen delay, so the measured time is a little long.
- Eight or nine topics a chapter gives a long chapter; tell me if ch03 on should be shorter.
- Phone player: `html.embed #stage > div { height: 100% }` squeezes any template whose root is a flex column, so its drawing goes nearly flat.
  Fixed in the four new templates with `.root > * { flex: 0 0 auto; }`. `dimension` and `sigfig` use the same root layout: worth a look (not changed or tested here).

## ch03 Motion in a Plane: done (commit f1c409d6)
**New templates:** `vectorbench` (drag arrows: equal, add, resolve, balance; more modes later); `mechbench` (drawn mechanics scenes: twoballs, plane, launch, deltav, whirl, and galileo, impulse, lift, bank for ch04).
**CBSE:** scalar and vector product stand under this unit in the syllabus; the book teaches them in ch05 and ch06, so the lessons do too.
**Labs:** components, range-45 and whirl-release were rewritten. In the shared `motion` template, "let go of the string" cannot be done with reduced motion on (the stone is never "playing"), so the ch03 lab uses `mechbench` instead. Fault not fixed (not my template).
**Not checked:** /verify, tsc, full tests.
