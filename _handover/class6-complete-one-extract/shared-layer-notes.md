# Shared lab layer: notes for the next author (18 Dec 2026)

1. **BANNED_HI matches substrings, not words.** `आवश्यकता` contains `आवश्यक` and `गतिविधियों` contains `गतिविधि`, so both are reported as hits on the shorter word. They are different words. Do not swap `आवश्यकता` -> `ज़रूरीता` or `गतिविधियों` -> `कामों` mechanically; recast the sentence. `spokenHits()` tests a Devanagari word boundary; `BANNED_HI` does not.

2. **The phone fit budget.** At 370x700 the stage is 334.5px tall and the guide panel owns the bottom 233.6px of the window; at 370x421 the stage is 167px and the guide 122px. The guide is `aside#guide`, `position: static`, `z-index: auto`, a flow sibling 12px below the stage, not an overlay. Its height is its own text up to 40% of the player, so the stage band shrinks as the guide's text grows. A lab whose primary control sits below the stage band makes a child scroll to find it.

3. **Tall content scrolls, it is not clipped.** `styles.css:215` gives `#stage` `overflow-y: auto`, and `styles.css:220` gives every direct `div` child of `#stage` its own `overflow-y: auto`, so a template root that is a div scrolls even when the template sets `overflow: hidden`. The rule keys on a **direct div child**: a template whose root is not a div falls outside it. 210 of 231 templates assign their root as `root.innerHTML = '<div...`.

4. **The word gate.** `labs/scripts/check.mjs` pass three matches string literals **per line**, not across the whole file. The whole-file regex desynced on any apostrophe that was not a string delimiter and then reported nothing: it was showing 3 problems while 52 sat in the templates.
