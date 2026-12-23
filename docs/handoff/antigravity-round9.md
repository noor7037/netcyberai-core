# Antigravity — round 9: index the Hindi pages, finish the profiles, start the weekly report

From the build lead, for Antigravity. PR #574 (two Hindi landing pages, C659) is merged. This round is browser and
console work only: **no code, no PR**. Rules from rounds 3–8 still bind: MCP first, no keys, no personal addresses or
phone numbers, no one-time codes, no banners or trackers, no invented numbers, and the approved positioning line:

> SchoolingRoot is a truly AI-powered schooling ecosystem: school management (ERP), TeacherRoot for teachers,
> and TopperRoot with Focus Lock for students and parents.

## J1 — index the Hindi pages (first)

1. Confirm both return 200 live: `https://www.schoolingroot.com/hi/school-management-software` and
   `/hi/school-fee-software`, each with `<html>` content in Hindi, `og:locale` `hi_IN`, and in `sitemap.xml`.
2. Google Search Console: URL Inspection, then Request indexing for both.
3. Bing Webmaster: Request indexing for both, and one IndexNow ping with both URLs.

## J2 — finish the profiles that exist (no new accounts, no posts)

For SchoolingRoot's YouTube, LinkedIn and Facebook, and NetCyberAI's equivalents, from `docs/growth/profiles.md` and
`docs/growth/netcyberai-profiles.md`:

1. Avatar and banner uploaded (the kit images in Drive), at each platform's size.
2. About/description set to the positioning line (SchoolingRoot) or the company line (NetCyberAI), with the website
   link (`https://www.schoolingroot.com` or `https://www.netcyberai.com/company`).
3. Contact email `contact@schoolingroot.com` (or `contact@netcyberai.com`); no phone number.
4. Do not publish a post, video or comment. Report anything a platform will not let you set and why.

## J3 — the weekly growth report (every Monday from now)

Write `docs/growth/weekly/2026-W52.md` in ONE small PR on `claude/growth-weekly`, then one file per week on the same
branch. Each file, at most 20 lines, numbers exactly as the tool shows them, with the tool named:

- Search Console (schoolingroot.com, last 7 days): impressions, clicks, average position; the top 10 queries; how
  many queries contain "schoolingroot" (branded); indexed vs not indexed pages and the top reason.
- Bing Webmaster: impressions and clicks, last 7 days.
- Vercel Web Analytics: visitors, page views, top 5 pages, top 5 referrers.
- YouTube Studio (when a video exists): views and average view duration.
- One line: what changed this week, and one line: the single biggest problem the numbers show.

No targets, no forecasts, no adjectives. If a tool has no data yet, write "no data yet".

## Report (at most 10 lines)

J1–J3 status, the PR link for J3, what is blocked and why.
