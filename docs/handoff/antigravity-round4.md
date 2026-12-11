# Antigravity — round 4 (after PR #494 merged)

From the build lead, for Antigravity. PR #494 is merged on `main` (`e8a16beb`, GitHub CI green). This round finishes
the email switch, proves the live site, then ships Part T of `docs/handoff/antigravity-round3.md` as ONE PR.

## Binding rules (unchanged, plus three lessons)

1. Use the connected MCPs first (Vercel, Cloudflare, Resend, Search Console); use the browser only where no MCP has
   the operation.
2. Never show, paste or log an API key. Never write the founder's personal email address anywhere.
3. No dashboard tasks for the founder. One PR, on `claude/schoolingroot-growth-1`, from the latest `main`. Never merge
   and never push to `main`.
4. **New: never exempt a whole file or folder from a gate to pass one word.** Fix the word.
5. **New: run the FULL `npx vitest run` before you report green.** Your 18-file subsets in round 3 missed two failures
   that blocked #494.
6. **New: do not touch the home page.** `src/components/home/Hero.tsx`, `Ecosystem.tsx`, `BrandWordmark.tsx` and the
   `.nca-card-bleed` cards were set by the founder (C609). Part T must not change them.

## S1 — finish the email switch (do first)

1. Confirm the round-3 sign-in code arrived from the old sender. If it did not, stop and report.
2. Set `NOREPLY_FROM_EMAIL` = `SchoolingRoot <noreply@schoolingroot.com>` in Vercel Production (MCP), then redeploy.
3. Send a sign-in code again. Pass = it arrives from `noreply@schoolingroot.com`, Reply-To `contact@schoolingroot.com`,
   not in spam, and the code works.
4. If it fails: remove the variable, redeploy, and report the Resend error. Do not try other senders.
5. Only after step 3 passes: revoke the old netcyberai-only Resend key. Do not change the Supabase SMTP sender; ask
   the lead first.

## S2 — live checks (report the results, change nothing unless a check fails)

- B1: a `curl -sI` table for both domains: apex and http go to `https://www.` in one hop; netcyberai.com marketing
  pages 308 to schoolingroot.com; `/`, `/login`, `/family` and `/privacy` on netcyberai.com unchanged; each host
  serves its own sitemap and robots; `llms.txt`, `llms-full.txt` and the IndexNow key file return 200.
- B2: Search Console: resubmit both sitemaps (netcyberai.com expects 1 URL, 0 errors); request indexing for the 10 key
  schoolingroot.com pages.
- B3: Bing Webmaster: import both properties from Search Console, submit the sitemaps, send one IndexNow ping.
- B4: Rich Results Test and validator.schema.org on `/`, `/school-app`, `/pricing` and netcyberai.com `/company`:
  0 errors.
- B5: PageSpeed (mobile) on `/`, `/pricing` and `/school-app`: report the scores and the top 3 issues only.

## T — the ONE follow-up PR (spec: round 3, Part T)

T1 `appJsonLd` per app page · T2 the two-sentence definition line · T3 `/compare/school-day` · T4 `videoJsonLd` +
`<VideoEmbed>` (click to load; no video URL yet, so ship it unused, with a test) · T5 the email footer line.
Respect round 3's "Do NOT build" list.

Before opening the PR, all must pass: `npx tsc --noEmit`, the FULL `npx vitest run`, `check_claims`, `check_brand`,
`check_contrast`, `page_dates --check` (skip only the shallow-clone date error), `next build`, and screenshots at 390
and 1440 of each changed page. GitHub CI now runs; it is the merge gate.

## Report (at most 15 lines)

S1 pass/fail with the sender seen · the B1 table · B2–B5 one line each · the PR link and what it changes · what is
blocked and why. No keys, no personal addresses.
