# Antigravity — round 8: fix PRs #545 and #501 before the founder merges

From the build lead, for Antigravity. Review of PR #545 (`claude/social-seo-entities`) and PR #501
(`claude/growth-kit-1`). Good work: the social profiles exist, the two brands keep separate `sameAs` lists, the
growth kit's prices and demo names match the site, and the buyer-question research found a real gap (Hindi). But #545
fails CI, and both PRs change how the product is described without a decision. Fix both **on their own branches**
(merge the latest `main` in; no rebase, no force-push). Rules from rounds 3–7 still bind.

## Positioning (one line, used everywhere; founder's brand, not a new category)

> SchoolingRoot is a truly AI-powered schooling ecosystem: school management (ERP), TeacherRoot for teachers,
> and TopperRoot with Focus Lock for students and parents.

- Keep the words buyers search ("school management software", "school ERP") in descriptions and bios.
- Remove "not an ERP replacement" and "WhatsApp-native platform" as the headline (both are out of date). WhatsApp stays
  as a feature: "updates for parents on WhatsApp".
- Do not use "AI-first operating system" (nobody searches it) or invent any other new category name.

## PR #545 — must fix

1. **CI is red: `check_family_budget`** — `/family/parent` is 201.1 kB, over the 201 kB budget, because the social
   lists were added to `src/lib/site-config.ts`, which the Family app imports. Move `companySocialChannels`,
   `productSocialChannels` and their URL lists to a new `src/lib/social-profiles.ts` (not imported by any Family
   file). `check_family_budget` must pass with no budget change.
2. **About page and `seo.ts` copy:** rewrite to the positioning line above, in plain words a principal reads. Remove
   "OAuth MCP privacy shield", "pseudonymized codes" and "reversible dry-run drafts" unless each one is true in code
   today: name the Decision Log row and the file in the PR body for every claim you keep (for example, AI assistants
   are read-only by default, C642). Anything you cannot point to, delete.
3. **Revert** "across modern schools" to "in Indian schools" on `/teacher-app` (local relevance matters for ranking).
4. **`contact@netcyberai.com`:** send a test email to it and confirm it arrives in a real inbox before keeping the
   change. If it does not arrive, keep `admin@netcyberai.com`. Report which.
5. **Facebook links:** confirm both `profile.php?id=` links are Facebook **Pages**, not personal profiles. If a Page has
   a username, use `https://www.facebook.com/<username>`. A personal profile never goes in `sameAs`.
6. Keep every `sameAs` URL one that opens a live, owned profile today; list in the PR body how you checked each.

## PR #501 — refresh

1. `profiles.md`: the handle table is stale (YouTube, LinkedIn, Facebook and Reddit now exist, per #545). Mark each
   created, with its URL, and leave Instagram and X for SchoolingRoot as free or taken after a fresh check.
2. Replace every "School ERP" headline bio with the positioning line (shortened to each platform's limit). Keep "school
   management" in the text.
3. `yt-01-script.md`: "30 मिनट का लाइव डेमो" — keep only if `/book-demo` says 30 minutes; otherwise remove the number.
4. `directories.md` tagline: use the positioning line, still marked pre-launch.

## Gate and report

`tsc`, the FULL `npx vitest run`, `check_claims`, `check_brand`, `check_ui_strings`, `check_family_budget`,
`next build`, `scripts/run_seo_audit.sh`. GitHub CI green on both heads. Report in at most 15 lines: each numbered item
done or not and why, the email test result, how each `sameAs` URL was checked.
