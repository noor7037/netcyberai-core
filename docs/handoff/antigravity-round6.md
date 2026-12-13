# Antigravity — round 6 (final): no banners, no cookies, cookie-free counting only

From the build lead, for Antigravity. **Founder decision (13 Dec):** visitors must never see a cookie banner, a consent
pop-up or any permission prompt; the site stays simple. Traffic comes first, deep analytics later. So Google
Analytics, which needs a consent banner under India's DPDP Act, does **not** go live. Round 5 said "do NOT install
Google Analytics" and PR #496 did it anyway: next time, challenge an instruction in your report instead of skipping it.
Rounds 3–5 rules still bind (MCP first, no keys, no personal addresses, no one-time codes, no home page changes).

## H1 — stand down Google Analytics (do first)

1. **Close PR #496 without merging** (state: closed; one comment: "Closed by founder decision: no cookie banner, so no
   GA4. Replaced by cookie-free Vercel Web Analytics."). Do not delete the branch.
2. **Delete** `NEXT_PUBLIC_GA_SCHOOLINGROOT_ID` and `NEXT_PUBLIC_GA_NETCYBERAI_ID` from Vercel (all environments).
3. Leave both GA4 properties as they are, with **no tag on any site**. Keep their Search Console links. Turn off
   Google signals in both. Nothing else in GA4.

## H2 — cookie-free visitor counts (ONE small PR on `claude/cookie-free-analytics`, from the latest `main`)

Vercel Web Analytics and Speed Insights set no cookies, store no personal data and need no banner.

1. Enable Web Analytics and Speed Insights on the Vercel project `netcyberai-core` (Vercel MCP; dashboard only if the
   MCP has no operation for it).
2. Add `@vercel/analytics` and `@vercel/speed-insights` (exact pinned versions). Render them from one small client
   component **only on public pages**: reuse the excluded-path list from #496's `src/lib/analytics/ga.ts`
   (`/app`, `/family`, `/parent`, `/control`, `/design-system`, `/tutor-graph`, `/login`, `/pay`, `/results`, `/id`,
   `/verify`, `/api`) and also drop those paths in `beforeSend`. Strip every query parameter except `utm_*`.
3. No custom events, no user IDs, no session replay, no heatmaps, no other script.
4. `/privacy`: keep "no third-party analytics or advertising cookies" (still true) and add one plain sentence, English
   and Hindi where the page has Hindi: "We count page visits without cookies and without identifying anyone, and never
   inside the school or family apps." Refresh its date with `page_dates.py --write`.
5. Tests: the component renders nothing on every excluded path; `beforeSend` drops them; query stripping works.
   `check_family_budget` must not grow.

Gate before opening the PR: `tsc`, the FULL `npx vitest run`, `check_claims`, `check_brand`, `check_ui_strings`,
`check_family_budget`, `next build`. GitHub CI green on the head.

## H3 — settings only, no code, nothing visitors see

1. **Search Console:** verify `https://www.netcyberai.com/` (URL-prefix, by DNS through the Cloudflare MCP) if it is
   not already verified.
2. **Bing Webmaster:** confirm both sites, both sitemaps and IndexNow (from round 5) are green.
3. **Google Business Profile:** do not create it; it needs the founder's address and phone. Report it as a founder
   input.

## Never (permanent unless the lead reopens it)

Any cookie banner, consent pop-up, notification prompt, push permission or chat widget; Google Analytics, Tag Manager,
Meta Pixel, Microsoft Clarity, Hotjar or any third-party tracker; any analytics inside the school, teacher,
family/student or Focus Lock apps or the Android app (DPDP: no tracking or behavioural monitoring of children).

## Report (at most 15 lines)

H1–H3 one or two lines each, the PR link, verification results, what is blocked and why.
