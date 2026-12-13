# Antigravity — round 6 (fix PR #496 before merge)

From the build lead, for Antigravity. Round 5 said "G4 — do NOT install Google Analytics". You built it anyway (PR
#496). If the founder keeps GA4, it goes live **only behind visitor consent**. The code quality of #496 is good
(public pages only, sanitised URLs, no personal data in events); what it lacks is consent and an honest privacy page.
Fix both **in PR #496 itself**. An instruction you disagree with is challenged in the report, never silently skipped.

## Why

`/privacy` promises "no third-party analytics or advertising cookies". GA4 sets cookies and sends IP addresses to
Google, which counts as personal data under India's DPDP Act. Merging #496 as it stands makes the public promise
false on a site parents and schools read.

## H1 — consent first (Google Consent Mode v2)

1. Before any GA call: `gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',
   ad_personalization:'denied'})`. **Do not load `gtag/js` at all until the visitor accepts** (stricter than
   cookieless pings; nothing reaches Google before consent).
2. A small banner on public pages only (never on the excluded paths): one sentence, "Accept" and "No thanks" buttons of
   equal size and weight, English and Hindi through the message files, AA contrast, 44 px targets, usable at 360 px,
   and it must not cover the main call to action on the home page.
3. On "Accept": `analytics_storage:'granted'` only (ads stay denied), then load GA. On "No thanks": nothing loads.
   Save the choice in a first-party cookie for 6 months; a "Cookie settings" link in the footer reopens the banner.
4. `allow_google_signals:false`, `allow_ad_personalization_signals:false`. Remove the dead `anonymize_ip` (GA4
   ignores it).
5. Tests: no GA script or request before consent; none after "No thanks"; none on every excluded path even after
   "Accept"; the choice persists; the banner never renders on the excluded paths.

## H2 — the privacy page, in the same PR

Replace the "no third-party analytics" lines on `/privacy` with the truth: Google Analytics on public pages, only if
the visitor accepts; never in the school, family or student apps; no advertising use; how to change the choice.
Plain words, English and Hindi where the page has Hindi. Update the page's date with `page_dates.py --write`.

## H3 — Vercel and consoles

1. Change both `NEXT_PUBLIC_GA_*` variables from All Environments to **Production only**, so previews do not send data.
2. In both GA4 properties, turn off Google signals and ads personalisation; leave the data retention you set.
3. The Search Console link for netcyberai.com: report which property it is linked to now; do not unlink anything.

## H4 — console-only setup (no code; do after H1–H3)

1. **AI traffic channel:** in both properties add a custom channel group "AI assistants" (referrer matches
   chatgpt.com, chat.openai.com, perplexity.ai, gemini.google.com, copilot.microsoft.com, claude.ai, meta.ai), placed
   above Referral.
2. **Enquiry funnel** (Explore, SchoolingRoot): landing page → `/pricing` or a product page → `/enquire` →
   `generate_lead`. Save it as a shared exploration. Also one Path exploration ending at `generate_lead`.
3. **Search Console link** for netcyberai.com: verify the URL-prefix property `https://www.netcyberai.com/` through
   the Cloudflare MCP (DNS) and link it. Do not unlink the existing one.
4. **Internal traffic:** define a filter for the founder's and team's visits by the `traffic_type=internal` parameter
   (no IP addresses written in the report), set to Testing first, then Active.
5. **BigQuery export:** do NOT turn on now (the lead decides when there is traffic worth it).

## H5 — do NOT build or turn on (permanent unless the lead reopens it)

- GA4, Firebase or any analytics inside the school, teacher, family/student or Focus Lock apps, or the Android app.
  India's DPDP Act forbids tracking or behavioural monitoring of children and targeted ads directed at them.
- User-ID or any signed-in identifier sent to Google; Google signals; demographics; ads personalisation.
- Consent Mode "advanced" (it sends pings before consent).
- Google Ads remarketing audiences or predictive audiences (a separate "ads" consent and a lead decision first).
- Session replay or heatmaps (Microsoft Clarity, Hotjar) and A/B testing tools: not now (no traffic to learn from;
  replay would record what staff type into free tools).

## Gate before you report

`tsc`, the FULL `npx vitest run` (report Linux/CI results, not your Mac's), `check_claims`, `check_brand`,
`check_contrast`, `check_ui_strings`, `check_family_budget`, `next build`, and screenshots of the banner at 390 and 1440.
GitHub CI green on the new head. Report in at most 15 lines; no keys, no personal addresses, no one-time codes.
