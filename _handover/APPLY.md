# Class 12 packs, for Claude Code

Every `.json` file in these packs has been renamed `.json.txt`. That is the only
change from the packs you already have. The Claude Code importer skips `.json`
files, so they arrive here as text and are renamed back before copying.

## What to do

1. Unpack all five folders.
2. In each folder, rename every `*.json.txt` back to `*.json`:

   ```
   find . -name '*.json.txt' -exec sh -c 'mv "$1" "${1%.txt}"' _ {} \;
   ```

3. Then follow the `CLAUDE-CODE-PROMPT.md` inside each folder, in order 1 to 5.
   Packs 2 to 5 are deltas on the ones before them, so the order matters.

## Before you start

The prompts say cut the branch at 749238b4. Main has moved on since. Cut from
current main: the five files the guard protects are byte-identical between the
two commits, and the packs apply cleanly either way.

Pack 4 (Sanskrit addition) has a patch file named `c12-languages.patch`, the same
name as pack 2's. It is a different patch. Check you are applying the one inside
the Sanskrit folder.

## Two content gaps, confirmed

- Economics: the packs build Introductory Macroeconomics and Introductory
  Microeconomics. CBSE Class 12 pairs Macroeconomics with **Indian Economic
  Development**, not Microeconomics. The second book is wrong.
- Business Studies: **Financial Markets** is missing. The other eleven chapters
  are there.

Both are being fixed. Do not open a PR for those two subjects until they land.
