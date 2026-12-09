# Antigravity — round 3 (build lead review of PR #494 at `115ff0cd`)

Who: the build lead (Claude Code), reviewing your round-2 work for the founder, Noor.
What: make PR #494 safe to merge as ONE PR, then the post-deploy jobs.
How you work (binding, in addition to round 2):
- GitHub CI is off by the founder's decision. Do not mention billing.
- Local verification is the gate. The founder merges by himself.
- **Never write the founder's personal email address anywhere:** reports, PR text, commits, screenshots you post. Your last report printed it. Write "the founder's inbox".
- Never ask the founder for a dashboard task you can do yourself in the browser (founder workload rule).
- **Tools: MCP first, browser second.** Use every service connected to you through MCP (Vercel, Cloudflare, GitHub, Supabase, Resend and the rest) through its MCP tools, because they are faster and leave exact output to paste as proof. Use the browser only where no MCP tool covers the job (Search Console, Bing Webmaster, Google Workspace admin, PageSpeed, Rich Results Test), or to show something visually.
- One PR: everything before merge goes on `claude/schoolingroot-seo-ai`, as new commits only. No rebase, amend, force-push or new branch.

## Verdict on round 2

**Done right (keep):**
- the per-host `robots.txt`;
- the `/enquire` redirect, and the folder guard test;
- the `/company` audit, with NetCyberAI's Organization JSON-LD;
- `operatingSystem: 'Web'`, and the word "daily" removed;
- `reply_to` in the sender;
- the OTP expiry text matches the real 10 minutes;
- `escapeHtml` in the templates;
- the company share card, whose wording matches the page.

**Wrong:**

1. **You made merging PR #494 break sign-in.**
   - `noReplyFromAddress()` falls back to a hard-coded `noreply@schoolingroot.com`, and `sign-in.ts` and `email-handler.ts` now always pass that `from`.
   - With today's Vercel key (sending limited to netcyberai.com), every family sign-in code, PIN reset, application code and notification would fail the moment it deploys.
   - A merge must never depend on a manual dashboard step done first.
   - Round 2 said: "Then STOP. Do not change `EMAIL_FROM`…". You changed the sender anyway.
2. **Scope.** Sign-in and messaging code rode inside an SEO PR without a security review. That is allowed in one PR only if the change is inert on merge (R1) and the lead reviews it (R7).
3. **Not needed:** a `noreply@netcyberai.com` alias.
   - Bounces go to Resend's return path (`send.schoolingroot.com`), not to the From mailbox.
   - Human replies go to the Reply-To (`contact@`).
   - Drop that request to the founder.
4. **Round-2 evidence still missing:**
   - the DNS inventory before and after, for both zones;
   - DMARC `rua=`;
   - proof that `contact@` and `admin@schoolingroot.com` RECEIVE mail. You proved sending only, yet the site now shows `contact@` on every page.
5. **Hard-coded English and Hindi** OTP sentences in `src/lib/family/sign-in.ts`. Every user-facing string lives in `src/lib/i18n/messages/en.ts` and `hi.ts`.

## Part R — fixes on PR #494 (before merge)

R1. **Make the email change inert on merge.**
- `noReplyFromAddress()` returns, in order:
  1. `NOREPLY_FROM_EMAIL` if set;
  2. else `EMAIL_FROM` if set;
  3. else undefined, so the sender's own `from` is used.
- `contactFromAddress()`: `EMAIL_FROM`, then undefined.
- Never a hard-coded address as a live fallback.
- Result: merging changes no sender until `NOREPLY_FROM_EMAIL` is set in Vercel.
- Tests:
  - with neither variable set, the `from` is the env sender;
  - with `NOREPLY_FROM_EMAIL` set, it is used;
  - Reply-To is always `contactEmail`.

R2. **Move every OTP sentence into i18n.**
- Add keys under `fam.email.signIn.*` and `fam.email.pinReset.*` (intro, ignore) in `en.ts` and `hi.ts`, and call `t()` in `sign-in.ts`.
- Run `check_brand.py` and `check_claims.py` again.

R3. **Prove the mailboxes receive.**
- From an outside address, send one email each to `contact@` and `admin@schoolingroot.com`.
- Screenshot them arriving: subject and time only, no personal address visible.
- If either does not arrive, revert `contactEmail` to `admin@netcyberai.com` in `site-config.ts` and say so.

R4. **DNS evidence.**
- Paste the full record list for both zones, before and after your changes. If you have no "before", say so plainly.
- Add `rua=mailto:dmarc@schoolingroot.com` to DMARC, and route `dmarc@`.

R5. **PR description.**
- One section per commit: what changed and why.
- The "Local verification" block, run again on the final commit: tsc, the changed tests, `check_claims`, `check_brand`, `page_dates --check`, `check_contrast`, `next build`, the SEO audit.
- A "Behaviour on merge" line: "No email sender changes until NOREPLY_FROM_EMAIL is set."

R6. **Report to the lead, not the founder:** "R1–R5 done, commit `<sha>`". The lead then runs one security review of `sender.ts`, `sign-in.ts`, `email-handler.ts` and `templates.ts` (R7), and tells the founder when to merge.

## Part S — after merge and deploy (you do these yourself)

S1. **Switch email to SchoolingRoot safely.**
- In Resend, create a new Sending-access key for both domains.
- Put it in Vercel (`netcyberai-core`, Production) as `RESEND_API_KEY`, and redeploy.
- Never paste the key into chat, PR, logs or screenshots.
- Test a family sign-in code to a test inbox: it must arrive from the OLD sender.
- Then set `NOREPLY_FROM_EMAIL=SchoolingRoot <noreply@schoolingroot.com>`, redeploy, and test again: it must arrive from noreply, with Reply-To `contact@`.
- If anything fails, remove `NOREPLY_FROM_EMAIL` at once. That is the rollback.
- Revoke the old key only after both tests pass.
- Ask the lead before changing the Supabase SMTP sender (school staff sign-in).

S2. **Round 2's live checks.**
- B1: the redirect table.
- B2: Search Console.
- B3: Bing Webmaster.
- B4: structured data.
- B5: PageSpeed.

Fixes found there go into ONE follow-up PR, not one per item.

## Part T — the ONE follow-up PR after merge (branch `claude/schoolingroot-growth-1`)

These are real gaps in the codebase today (checked by the lead). Build them in one PR, with local verification as in R5.

T1. **One structured-data identity per app.**
- Only the home and pricing pages carry `SoftwareApplication`, and only for SchoolingRoot.
- Add a typed helper `appJsonLd(app)` in `src/lib/seo.ts`, and render it on the four app pages:
  - `/school-app` → SchoolingRoot;
  - `/teacher-app` → TeacherRoot;
  - `/products/family-app` → TopperRoot;
  - `/products/focus-lock` → Focus Lock.
- Each one has:
  - `name` from `site-config`;
  - `applicationCategory` `EducationalApplication`;
  - `operatingSystem` exactly as the repo supports it;
  - `publisher` SchoolingRoot;
  - `creator` NetCyberAI;
  - `isPartOf` / `isRelatedTo` the other three apps.
- No `aggregateRating`, no `review`, and no `offers` where the repo has no price.
- Test: each page's JSON-LD names its own app, and no rating fields exist anywhere.

T2. **A definition line on top of the app pages.**
- At the top of each of the four app pages, add a two-sentence "what it is, who it is for" answer. AI answers lift exactly these.
- The text comes from the existing `heroLead` and catalogue copy: no new claims.
- `seo_audit.py`'s answer-block check must pass on all four.

T3. **One honest comparison page: `/compare/school-day`.**
- An HTML table: how a school runs today (paper register, WhatsApp groups, Excel marks, a separate fee book) against the SchoolingRoot way, row by row: attendance, homework, marks, report cards, fees, parent updates.
- No competitor names, and no numbers unless the repo already cites them.
- Add it to the sitemap and `llms.txt`, and give it its own share card.

T4. **Video structure, ready for when videos exist.**
- Add a `videoJsonLd({ youtubeId, name, description, uploadDate, duration })` helper and a `<VideoEmbed>` component (`youtube-nocookie.com`, click to load, no autoplay).
- Do not ship any video until the founder gives a real public YouTube URL: [GAP: first YouTube video URL]. Ship the helper and the component with a test only.

T5. **Make people search the brand.**
- In the email footer (`wrap()` in `templates.ts`), add one plain line: "Search SchoolingRoot on Google".
- Do not touch WhatsApp templates: Meta must re-approve every change.
- Do not touch the brochure (PR #493).

## Do NOT build these (advice from another AI that is wrong for us)

- **FAQPage schema for search results.** Since August 2023, Google shows FAQ rich results only for authoritative government and health sites. Keep the existing FAQ markup, but add no more expecting a search result.
- **An invented statistic**, such as "Why 80% of school ERPs fail teachers". It breaks `check_claims`, and it breaks trust.
- **QR codes on flyers.** QR labels are out of scope by the founder's decision. Print the URL and "Search SchoolingRoot" instead.
- **"Autocomplete appears when users stay 30+ seconds", and "Chrome clickstream" claims.** Neither is published by Google. Autocomplete comes from real searches, so the only lever is people actually searching the name (T5, and the founder's demos).
- **Putting both domains in one `sameAs`.** NetCyberAI and SchoolingRoot are different entities: they stay linked by `parentOrganization` / `brand` (done). `sameAs` holds only real social profiles of the same entity.
- **Any keyword stuffing, AI pages at scale, bought links or engagement pods.**

## Report format

At most 15 lines:
- done, with evidence;
- failed, with the exact error;
- needs the founder (only what nobody else can do).

No personal addresses, no keys.
