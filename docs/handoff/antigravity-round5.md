# Antigravity — round 5 (after PR #495 merged)

From the build lead, for Antigravity. PR #495 is merged (`6a9584b0`). The founder is now signed in to Microsoft Bing,
Bing Webmaster Tools and Google Analytics in your browser. This round is browser and console work only: **no code, no
PR, no Vercel or DNS change** unless a step below says so. Rounds 3–4 rules still bind (MCP first, no keys, no personal
addresses, no home page changes).

## G1 — Bing Webmaster Tools (unblocked)

1. Add both sites by **Import from Google Search Console**: `https://www.schoolingroot.com/` and
   `https://www.netcyberai.com/`. If import is not offered, verify by the DNS CNAME/TXT method through the Cloudflare
   MCP. Do not use the meta tag (it needs a redeploy).
2. Submit the sitemaps: `https://www.schoolingroot.com/sitemap.xml` and `https://www.netcyberai.com/sitemap.xml`.
3. URL Inspection, then Request indexing for: `/`, `/school-app`, `/teacher-app`, `/products/family-app`,
   `/products/focus-lock`, `/pricing`, `/compare/school-day`, `/product-tour`.
4. Confirm IndexNow shows as received for schoolingroot.com.
5. Report: sites verified (yes/no), sitemap status and URL count, any errors in Site Scan or SEO Reports (top 5 only).

## G2 — Google Search Console follow-ups

1. URL Inspection, then Request indexing for `/compare/school-day` (new in #495) and `/product-tour` (failed in round 4).
2. Report the Page indexing summary for schoolingroot.com: indexed, not indexed and the top 3 reasons.

## G3 — the retries blocked in round 4

1. Rich Results Test on `/`, `/school-app`, `/products/family-app` and `/compare/school-day`. If reCAPTCHA appears,
   stop; do not try to get round it.
2. PageSpeed Insights, mobile, on `/`, `/pricing` and `/school-app`: the score, LCP, CLS, INP and the top 3 issues.
   Report only; change nothing.

## G4 — Google Analytics: do NOT install it

The public privacy page (`/privacy`) promises: "This website does not use third-party analytics or advertising
cookies". GA4 sets cookies and would make that promise false on a site that parents and schools read under India's
DPDP Act. So:

- Do **not** add a GA tag, Google Tag Manager, a GA measurement ID or any tracking script, and do not create a GA
  data stream for either domain.
- Search data comes from Search Console and Bing Webmaster instead (both are cookie-free for visitors).
- Site traffic, if the founder wants it, is a lead decision (a cookie-free option), not part of this round.

## Report (at most 15 lines)

G1 to G4, one or two lines each. List what is blocked and why. No keys, no personal addresses, no one-time codes.
