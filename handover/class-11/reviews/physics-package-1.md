# Review of Physics package 1 (keph1 ch04, ch05, ch06): not accepted yet

The files are on branch `claude/c11-physics-ch04-06`. The structure, the coverage and most sums are good, and all six checker runs report 0 problems.
The checkers cannot see the faults below. Fix all of them, in English and in Hindi, and send the zip again. Do not rewrite what is not listed.
Topics are written as chapter / topic / item.

## A. Wrong answers and wrong physics

Assertion-reason keys: 0 = both true and the reason explains; 1 = both true, reason does not explain; 2 = assertion true, reason false; 3 = assertion false, reason true.

| Where | Fault | Correct |
|---|---|---|
| ch04 t06-q4 | key 3 | 2: constant velocity does mean zero net force; "must be at rest" is false. Rewrite the four explanations |
| ch04 t08-q4 | key 3 | 2: the string does no work. Rewrite the explanations |
| ch04 test-q5 | key 3 | 2. Rewrite the explanations |
| ch04 test-q7 | key 3 | 2: the block is at rest; friction is mg sin 20°, not always μs N. Rewrite the explanations |
| ch04 t05-q4 | key 0 | 1: the wall gaining momentum does not explain why the speed is the same (the bounce is elastic) |
| ch05 t06 hook and close | says doubling the pull gives more than double the speed | ½kx² = ½mv², so v is proportional to x: double the pull, double the speed, four times the energy. Rewrite the question and the close |
| ch05 t07 hook and close | the slow porter is exhausted, the fast one is not, and the close says that is because the fast one had three times the power | The fast porter delivers more power, so the fast one is gasping. Rewrite both |
| ch05 chapter hook | `answered_in: t08` | t08 is about collisions and never answers it. Answer it where it belongs |
| ch06 t02-q8 | 100 g at 20 cm and 200 g at 80 cm balance on a pivot at 50 cm | They do not: 100 × 30 is not 200 × 30. Change the numbers or the story |
| ch06 t02-q6 | centre of mass moves down as the bucket fills | It falls at first and then rises. Ask about a clear case |
| ch06 t03-q3 | change of momentum is 7 "towards the wall" | 7 kg m/s away from the wall |
| ch06 t06-q8 part 2 | the child's own angular momentum stays 72 at the centre | Hers falls to about 0 at the centre; the total of child and merry-go-round is conserved |
| ch06 t07-s3 | key is 6 g; the working says "m = 12 g... check" | 12 g. Say the rod is light, and remove the working note |
| ch06 t07-q7 | the explanation says the floor's push is not horizontal | The floor gives a normal force and friction; friction balances the push of the wall |
| ch06 t09 body | "a quarter of the energy is in the spin" of a disc | One third: ¼mv² out of ¾mv² |
| ch06 t10 hook | opening the arms "slows her to a stop" | It slows her; it does not stop her |

- **All 20 assertion-reason items of ch05 have key 0**, and most in ch06. A student learns to press the first choice. Mix the four keys, with true physics.
- **ch06 t04** has no vector product in components (NCERT 6.5). Add it, with one worked example.

## B. Text that shows raw code

`||` is left inside answer options, so the student sees both languages and the separator: 30 strings in ch04 (for example t05-s2, t05-q5, t06-q5, test-q3) and 38 in
ch06 (for example t03-q3, t03-q4, t03-q8, t07-q2). Split them into `en` and `hi`, and remove the stray `=`. Search both files for `||`: 0 must be left.

## C. Diagrams

REPORT.md says every panel was read and is clean. That is not so. Compare what each arrow shows with the physics, not only whether labels overlap.

| Where | Fault |
|---|---|
| ch04 t06 | F₂ slopes up at the knot but is level in the triangle. Same three arrows in both |
| ch04 t07 lower | the spring is not joined to the block, and its force points up. It must act along the spring |
| ch04 t07 upper, t08 upper | weight is a stub beside a long N. They are equal: draw them equal |
| ch04 t08 lower | N is vertical on the banked road. It must be at right angles to the road |
| ch05 t01 first | the B cos θ bar stops far short of the foot of the perpendicular |
| ch05 t01 second | "θ over 90°" is drawn as an acute angle. Labels sit on the arrows |
| ch05 t02 first | "push straight down" is drawn pointing up |
| ch05 t03 second | the push falls to 0, not to 50 N; friction lies on the axis, not at −50 N; a stray triangle on the axis |
| ch05 t04 | the gravity arrow runs through its label |
| ch05 t05 | the lowest energy bar runs through the ground and out of the panel; no kinetic bar at the ground |
| ch05 t06 | the pulling force points towards the wall; labels overlap |
| ch05 t07 first | the two porters are mixed together: draw two people, two equal work bars and two different time bars |
| ch05 t07 second | an empty box, and 3.6 × 10⁶ J is cut off |
| ch05 t08 | the second row shows an unexplained oval; the last arrows cross the heading |
| ch06 t02 | the centre of mass is drawn at 62% of the way; it is at 75% |
| ch06 t04 | the parallelogram is broken; θ is marked away from the angle between r and F |
| ch06 t06 | p turns clockwise, so L points into the page (⊗), or reverse p. Remove the ticks through L |
| ch06 t07 | W₁ and W₂ differ but d₁ = d₂; weights must point down; the title is cut off |
| ch06 t09 | the wheel moves right but ω is drawn anticlockwise. It must be clockwise |
| ch06 t01, t03, t05, t08 | words cross the edge of a box or a line |

- ch06 t01, t02, t05 and t07 still have boxes that hold only words. Replace them with drawings.
- ch06 has 10 diagrams for 10 topics; the reviewed chapters 2 and 3 have 21 and 14. Give the long topics (t04, t07, t08, t09) a second drawing.

## D. Labs

20 of the 24 labs play to the end in English and in Hindi. **Four can never be finished.** During a step the lab locks every control except the step's `target`.

| Lab | Why it is stuck |
|---|---|
| ch04 incline-slip, step 3 | target is the angle, but only Let go gives `moved`, and that is locked |
| ch05 work-friction, step 4 | target is `surface:ice`, but only Push gives `measured`, and that is locked |
| ch05 fall-energy, step 4 | Reset gives no event, and Play is locked |
| ch05 components, steps 4 and 5 | with the axes turned 30° no grid point makes a component 0 or makes the two equal |

- ch06 moments-seesaw: the lesson speaks of a light child and a heavy child; the lab has equal arms and an effort slider. Make the words match the lab, or use another lab.
- ch06 angular-velocity: the lesson says to watch two points on the string; the lab shows one stone.
- ch06 spin-momentum and skater-pull are almost the same lab. Give one a different task.
- Use `handover/class-11/play/physics.mjs`: it now knows sliders, drags and levers. `play/probe.mjs` tries exact moves on one step.

## E. Before you send it again

1. Solve every question again without looking at the key, then compare.
2. For each diagram, write one line: what each arrow shows, and why its direction and length are right.
3. Every lab prints `finished` in English and in Hindi. Copy the output into REPORT.md.
4. REPORT.md says only what was really checked.
