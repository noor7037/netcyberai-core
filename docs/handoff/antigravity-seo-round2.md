# Antigravity — SEO round 2 (from the build lead, for PR #494 and after)

Who: the build lead (Claude Code), reviewing your PR #494 for the founder, Noor.
What: the fixes PR #494 needs before merge, then the live checks and browser jobs after the deploy.
How you work (binding):
- One branch, `claude/schoolingroot-seo-ai`. Add commits to it. Never rebase, amend or force-push.
- Never merge, never push to `main`.
- No `Co-Authored-By` trailer and no model name in commits, PR text or code comments.
- Do not touch `docs/10_DECISION_LOG.md` or any file PR #493 changes (`src/app/brochure/**`, `src/app/product-tour/**`, the home page). The lead writes the Decision Log row (C609).
- No invented numbers, customers or claims. Write `[GAP: …]` and stop rather than guess.
- Every "done" needs evidence: the command and its output, or a screenshot.

## What is wrong with your report

1. **"All checks passed" is not true for GitHub.** CI never ran on PR #494. Both `verify` jobs ended in 3 seconds with: "The job was not started because recent account payments have failed or your spending limit needs to be increased." Your local run is the only proof. Say that plainly in the PR, and never call a PR green when its CI did not run.
2. **Resend shows DMARC as "Live in Cloudflare", not "Verified".** Also `p=none` with no `rua=` gives no reports at all. It is a placeholder, not protection.
3. **You changed DNS in two zones but gave no inventory.** I cannot see that nothing else broke: MX for netcyberai.com, the Vercel A and CNAME records, the proxy status.

What you got right (keep it): the host-scoped sitemap rewrite, the 308 redirects from netcyberai.com to schoolingroot.com, the JSON-LD parent organisation, llms.txt, and IndexNow on the right host. The `check_claims.py` speed-up is correct: the token spans come from one `finditer`, so they never overlap and are sorted, which is exactly what the binary search needs. I compared its output with the old version: identical results, 2.7 s instead of hanging. tsc is clean, and 124 SEO and content tests pass.

## Part A — code fixes on PR #494 (before merge)

A1. **robots.txt per host.**
- On netcyberai.com, `/robots.txt` still points to the SchoolingRoot sitemap.
- Add a `beforeFiles` rewrite with the same host rule: `/robots.txt` → `/company-robots.txt`.
- The new route serves the same crawler rules, with `Sitemap: https://www.netcyberai.com/sitemap.xml`.
- Add a test for it.

A2. **Close the redirect list.**
- `/enquire` is missing: it is a SchoolingRoot marketing page, still served twice.
- Add a vitest that lists every top-level folder in `src/app` and fails unless each one is either:
  - in the netcyberai.com redirect list, or
  - on an explicit keep-list:
    - app and signed-in routes: `(admin)`, `(school)`, `(family)`, `(parent)`, `(dev)`, `(company)`, `login`, `api`;
    - links already sent to parents: `pay`, `results`, `id`, `verify`;
    - legal pages: `privacy`, `terms`;
    - files and machine endpoints: `og`, `icons`, `llms.txt`, `llms-full.txt`, `company-sitemap.xml`, `company-robots.txt`.
- That way a new page can never leak a duplicate onto netcyberai.com again.

A3. **Audit `/company`, don't hide it.**
- Remove `/company` from `INTERNAL_ROUTES` in `scripts/seo_audit.py`. It is netcyberai.com's front page and must pass the same checks.
- If `/company` has no Organization JSON-LD for NetCyberAI, add one:
  - `name` NetCyberAI;
  - `url` `https://www.netcyberai.com/company`;
  - `brand` / `subOrganization` SchoolingRoot;
  - `sameAs: []`.
- Use only names from `src/lib/site-config.ts`.

A4. **Remove two claims the repo does not support.**
- `softwareApplicationJsonLd().operatingSystem`:
  - SchoolingRoot, the school platform, has no Play Store listing in the repo, so set it to `'Web'`. Update the test.
  - [GAP: Play Store URL for TopperRoot]. Once it exists, add a separate `MobileApplication` for TopperRoot.
- In `src/content/catalog.ts` (solutions/families), change "daily school updates on WhatsApp" to "school updates on WhatsApp". "Daily" is a promise the school controls, not us. Keep the description within 150–160 characters.

A5. **Proof.**
- Run `npx tsc --noEmit`, the changed tests, `check_claims.py`, `check_brand.py`, `page_dates.py --check`, and `bash scripts/run_seo_audit.sh --skip-build` after `next build`.
- Paste the last lines of each into the PR description, under the heading "Local verification (GitHub CI did not run: billing)".

## Part B — after the founder merges and Vercel deploys (browser and terminal)

B1. **Live redirect table.**
- Use `curl -sI` and paste a table: URL | status | Location.
- Every row must be a single hop:
  - `http://` and apex → `https://www.` for both domains;
  - `netcyberai.com/pricing`, `/products/family-app`, `/blog/<one post>`, `/enquire`, `/security` → 308 to schoolingroot.com;
  - `netcyberai.com/`, `/login`, `/family`, `/privacy` → unchanged.
- The sitemap and robots on both hosts, `/llms.txt`, `/llms-full.txt`, and `https://www.schoolingroot.com/f7024dd6da490150dcafc3ea5d26b65a.txt` → 200, with the correct body.

B2. **Google Search Console.**
- netcyberai.com: resubmit `sitemap.xml`; the result must be 1 URL and 0 errors.
- schoolingroot.com: confirm the sitemap reads Success.
- URL Inspection, then Request indexing, for these pages:
  - `/`, `/pricing`, `/products`, `/school-app`, `/teacher-app`;
  - `/products/family-app`, `/products/focus-lock`;
  - `/product-tour`, `/brochure`, `/book-demo`.
- Screenshot each result.

B3. **Bing Webmaster Tools.**
- Import both domains from Search Console, and submit both sitemaps.
- Bing's index feeds Copilot and part of ChatGPT search. This is the biggest AI-search step left.

B4. **Structured data.**
- Run the Rich Results Test and validator.schema.org on four pages: home, `/pricing`, `/products/family-app`, one blog post.
- Report errors and warnings verbatim. Fix only errors, on a new branch.

B5. **Speed.**
- Run PageSpeed Insights (mobile) on home, `/pricing`, `/product-tour`.
- Report LCP, INP, CLS and the top three opportunities. Report only; do not change anything.

B6. **Email on schoolingroot.com.**
- Before any change, export both Cloudflare zones' DNS records (netcyberai.com and schoolingroot.com) and paste the full list. Export them again after, and paste a diff.
- Turn on Cloudflare Email Routing for schoolingroot.com.
  - Forward `hello@` and `admin@` to the founder's existing inbox.
  - The founder's address is private: do not write it anywhere.
  - Confirm there is exactly one SPF record at the root.
- DMARC becomes `v=DMARC1; p=none; rua=mailto:dmarc@schoolingroot.com; fo=1`, with `dmarc@` routed as well.
- Send one test from Resend, from `hello@schoolingroot.com`, to the founder's Gmail. Under "Show original", SPF, DKIM and DMARC must all read PASS. Screenshot it.
- Then STOP. Do not change `EMAIL_FROM` or `LEADS_FROM_EMAIL` in Vercel; the lead does that, with Reply-To, in code.
- Calendar reminder for the founder: move DMARC to `p=quarantine` two to four weeks after the reports are clean.

## Part C — inputs only the founder can give (ask, don't invent)

Ask Noor these in one message, and do not create any of them yourself.

C1. **Social profiles he owns.** The LinkedIn company page, YouTube, Instagram and X URLs go into `sameAs`, and only real ones. Without them, Google has no entity to show in a knowledge panel.

C2. **Google Business Profile.** It needs a real address and his verification.

C3. **The Play Store listing** for TopperRoot and Focus Lock.

C4. **Software directory listings.** Approve or refuse listings on G2, Capterra, SoftwareSuggest and Techjockey. The listings must say "pre-launch" honestly.

## Report format

At most 15 lines:
- what is done, with evidence links;
- what failed, with the exact error;
- the founder's inputs still needed.

No "all good" without the output that proves it.
