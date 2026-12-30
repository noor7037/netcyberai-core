# Brief for one subject builder, Class 11 and 12

For each agent that builds one subject. You deliver finished chapters that the app can show as they are. The founder
holds us to account for full syllabus coverage and excellent quality: highly visual, animated, a lab in every topic that
can have one, English and Hindi. Noor does not want to repeat this, so nothing below is optional.

## Set up (once)
1. You are in your own git worktree. Confirm with `pwd` and stay in it. Then `git checkout -b claude/c11-<subject> claude/class-11-content`.
2. If `node_modules` is missing: `ln -s /Users/tec/Downloads/NetCyber-EduOps/.claude/worktrees/agent-a1d3772bb11b168ef/node_modules node_modules`.
3. Read, in this order: this file; `reader/CONTRACT.md`; `labs/CONTRACT.md`; `docs/family-app/handover/LESSONS.md`;
   `references/pedagogy.md` (Class 11-12 band), `subject-playbooks.md` (your subject) and `hindi.md` in
   `skills/netcyber-content/`; the example chapter `skills/netcyber-content/examples/c11-physics-ch01/` (its depth is the
   standard); `docs/family-app/21_CLASS_11_12_CONTENT_PLAN.md`. Read `lab-library.md` when you choose labs.
4. Book text: `/Users/tec/Downloads/NetCyber-Content/labs/.work/txt/<book code><NN>.txt` (read only). Your chapters are the
   files in `labs/defs/c11/<subject>/` and the rows of `data/content/universal/syllabus/chapters.csv`.

## Order and coverage
- Compare your list with the CBSE 2026-27 rows in `data/catalog/cbse-2026-27-classes-11-12-*.csv` (marked `in_review`) and
  the official CBSE document where you can open it. Build the CBSE chapters first, elective books after them.
- Cover every section, activity and exercise theme of each chapter. Skip nothing. A syllabus chapter that has no row in
  our list: write it in your notes with the evidence; do not invent a key.
- **Never write a chapter from memory.** If you cannot read its source, note it as blocked and go on to the next.
- Never reproduce passages, stories or poems from the books. Teach with your own words and your own short examples.
- No invented facts, figures, quotations or claims about what boards ask.

## Building a chapter
- Write a source in `content-inbox/c11-<subject>/` (git-ignored) with `scripts/author.mjs`, as the example does, and run it. It writes
  `reader/content/c11/<subject>/<key>.json` and `labs/defs/c11/<subject>/<key>.json`. Do not edit `author.mjs`; report a fault.
  When a chapter is split into parts (`ch01.s1`, `ch01.s2`), lab ids leave the part out, so give every lab slug its own name.
- 6 to 9 topics as a rule (4 to 10 allowed). Each: retrieve first, hook with a close, explain, at least one
  animated diagram, lab after the first explain, worked with a faded step, guided, misconception, at least 3 key points,
  8 check items. Chapter test: 20 items with the marks mix the checker asks for.
- `worked` fits every subject: a source analysed, a passage unpacked, a case decided, an entry posted.
- **Labs.** Keep an existing lab only if it matches the topic's exact intent completely: the child does the thing the topic
  teaches, the result comes from the real rule, nothing untaught is needed, and the level is Class 11. Otherwise build a
  new one. When no template fits, build a reusable template in `labs/templates/<id>.js` with a `meta` block, like
  `labs/templates/dimension.js`. Name it for what it does, so any syllabus can use it, and check that the id is free. Never
  change an existing template.
- Lesson colours only: ink #1C1B1A, saffron #E8702A, deep #C2410C, teal #0F766E, plum #6D28D9, blush #B42318, sky #0369A1;
  tints #E4F3EA #FBF1D3 #EFE9FB #FBE6E3 #E3EEF9; paper #FFFDF9; line #E7E1D6. No gradients. No QR, NFC or hardware ideas.
- Hindi: the NCERT Hindi term, with the English word in brackets the first time; spoken Hindi around it; तुम throughout.
- Do not make images. Leave the image rows in the labs file as they are, matched to your topic numbers.

## Checks for every chapter (fix until clean)
1. `node reader/scripts/check.mjs <chapter file>` and `node labs/scripts/check.mjs <labs file>`: 0 problems.
2. Diagrams in both languages: `node reader/scripts/diagram-tool.mjs extract <chapter file> <dir>`, then
   `WAIT=5000 bash skills/netcyber-content/scripts/slot.sh node reader/scripts/diagram-render.mjs <dir> out.png en` (and `hi`).
   Look at the pictures. Fix overlaps, cut-off words and wrong drawings.
3. New template: `bash skills/netcyber-content/scripts/slot.sh node labs/scripts/smoke.mjs <id>` and look at the screenshot.
4. New labs on your own templates: play each from the first step to the last, with its real settings. `labs/scripts/play.mjs`
   shows how; copy it to your inbox and add your moves. The guide locks every control except the step's target.
5. Solve every question again from scratch, without looking at the key. Check every number, date and name against the text.

Always run anything that opens a browser through `slot.sh`: about twenty builders share this computer. Never run
`ci_local.sh`, a build, `tsc` or the full tests. Put temporary files in your inbox folder.

## Saving
- Your subject's `reader/content/c11/<subject>/book.json` maps chapters to catalog keys and has `"list": "built"`; copy the shape from
  Physics. For numbering across several books, see `reader/scripts/books-lib.mjs`. Test with `node reader/scripts/index.mjs` and
  `node labs/scripts/index.mjs`, then `node reader/scripts/check_books.mjs`.
- Commit after every chapter, only these: your `reader/content/c11/<subject>/`, `labs/defs/c11/<subject>/`, your new files in
  `labs/templates/`. **Never commit** `labs/index.json`, `labs/catalogue.json`, `reader/content/books.json`, tests, docs or app
  code: the lead session makes those for all subjects.
- Commit messages: plain words, no `Co-Authored-By` line and no model name. Never push, open a pull request, merge,
  stash, or touch another worktree or the main checkout. No secrets anywhere.

## Reporting
Keep notes in `/Users/tec/Library/Application Support/Claude/side-session-notes/local_956e1ec4-3bf6-44f3-ab92-a9330cb37709/c11/<subject>.md`: chapters done, new templates (id, one line), gaps against CBSE, blocked
chapters, doubts. **Stop after your first finished chapter** and report in under 150 words: branch, commit, what the checks
printed, what you did not check, and doubts. The lead reviews it and tells you to go on; then carry on
chapter by chapter without stopping. If you run short of room, stop at a finished chapter and say which is next.
Report honestly: say what failed or was skipped.
