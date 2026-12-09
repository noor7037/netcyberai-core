# How ranking actually works, and the SchoolingRoot growth system

From the build lead, for the founder and for Antigravity. Only what the platforms themselves have published or
open-sourced. Anything unverified is marked. No platform's full ranking code is public, so no one can "decode" an
algorithm exactly. What can be known is what each system is built to optimise, and that is enough to act on.

## 1. The one rule under every algorithm

Every feed and search engine is a prediction machine. It shows the item most likely to satisfy this person, judged
from how people behaved with similar items before. So:

- **You cannot rank without demand and behaviour.** A page nobody searches for, or a post nobody stops on, has no
  signal to rank on. Most digital products die here: they ship the product and skip distribution.
- **Every trick is a fight with a billion-dollar spam team.** Bought links, AI pages at scale, fake engagement and
  pods win for weeks and then lose for years. Google's spam policies name "scaled content abuse" and "link schemes"
  directly.
- **Trust compounds, and so does distrust.** A new domain starts with neither. Rankings come from earning it.

## 2. Platform by platform: what is optimised, and our lever

| Platform | What it optimises (published) | Our lever |
|---|---|---|
| **Google Search** | Pages that best answer the query's intent, from sources it trusts. Signals include links (PageRank still exists), people-first helpful content, experience and expertise (the Quality Rater Guidelines' E-E-A-T), freshness where it matters, and Core Web Vitals as a minor tiebreak. | One page per real question a principal searches ("school fee reminder WhatsApp", "school ERP Haryana", "CBSE report card software"). Real screenshots, a named author, the founder's experience. Links from Indian school associations, edtech press and directories. |
| **Google AI Overviews / Gemini** | Draws from pages that already rank and are clearly written. No special markup gets you in. | Ranking in normal Search is the entry ticket. Write short factual answers near the top of each page. |
| **Google autocomplete ("search suggestions")** | Predictions come from what people actually search. They cannot be bought, and manipulating them breaks Google's policy. | Make people type the name: the brochure, demos, WhatsApp messages, school visits and the YouTube channel all say "search SchoolingRoot". Branded searches create the suggestion. |
| **Knowledge panel / entity** | Google's Knowledge Graph needs one consistent entity: the same name, logo and links everywhere (site Organization schema, `sameAs`, Google Business Profile, Wikidata, major profiles). | Real profiles with the same name and logo, filled into `sameAs`, plus a Google Business Profile. Wikidata only once there is independent press about you (notability rules). |
| **Bing → Copilot, and ChatGPT search** | Bing's index feeds both. IndexNow pushes new pages to Bing at once. | Bing Webmaster import (S2/B3) and IndexNow on every deploy (done). |
| **ChatGPT / Claude / Perplexity answers** | They cite pages their search finds, and they "know" brands that many independent sources mention. `llms.txt` is a proposal with little confirmed use: low cost, low value. | Be mentioned elsewhere: directory listings, Quora and Reddit answers by the founder (honest and disclosed), guest articles, YouTube transcripts. Being mentioned by others is what AI search rewards. |
| **YouTube** | Viewer satisfaction: will this person click (thumbnail and title), will they keep watching (retention), and are they satisfied (surveys, likes, return visits). YouTube search also reads the title, description and spoken transcript. | Hindi and English demos of one job each ("attendance in 30 seconds", "a report card with no typing"). The first 30 seconds show the result. Chapters. Shorts cut from each long video. One series, on a steady schedule. |
| **Instagram / Facebook (Meta)** | Predicted engagement per person. Instagram's head says shares ("sends"), watch time and likes per reach lead for Reels. Reels reach non-followers. Recycled content with other apps' watermarks is demoted. | Original Reels: a teacher's real before-and-after, a parent reading the "आज ये पढ़ाया" message. Made to be forwarded to a principal on WhatsApp. |
| **X** | Its 2023 open-sourced recommender: replies, especially a reply the author answers, outweigh likes many times over. Negative feedback (mute, "not interested", report) is punished hardest. Paid accounts get a boost. It may have changed since (now Grok-based): treat it as a direction, not a formula. | Low priority for Indian school buyers. Use it for edtech press and investor visibility only: answer every reply. |
| **LinkedIn** | Reads relevance to the audience and early meaningful comments. Dwell time matters. (Mostly from LinkedIn statements; less is documented.) | The channel where chairmen, trustees and school-group directors actually are. The founder's personal posts beat a company page. |
| **WhatsApp** | No algorithm. Distribution is forwarding. | In India this is the real growth loop: every parent message the product sends is a branded touch, and every principal forwards what impresses them. |

## 3. Where startups fail (the post-mortem pattern)

1. **Building without distribution.** Months of product, zero audience, then "SEO will fix it". SEO takes 6–12
   months on a new domain.
2. **Being everywhere at once.** Five half-run channels do worse than two done well.
3. **Measuring activity, not demand.** Commits, pages, followers and "indexed URLs" mean nothing. Count impressions on
   buyer queries, branded searches, demo requests and pilots.
4. **Scaled AI content.** Hundreds of thin pages: the fastest way into a site-wide demotion.
5. **No proof.** Buyers, Google's raters and AI answers all look for evidence from third parties. One real school
   result outweighs every optimisation in this file.

## 4. The system for SchoolingRoot (90 days, pre-launch honest)

**Pick these channels:** Google Search (buyer intent), YouTube (proof by demo, Hindi first), LinkedIn (decision-makers),
WhatsApp (the loop). Instagram second. X last.

**The content engine, one source many outputs:** one real school workflow → one 4-minute YouTube demo → 3 Shorts/Reels →
one blog guide answering that search question (with the video embedded) → one LinkedIn post by the founder → one
WhatsApp-ready image for principals. One a week.

**Weeks 1–2 (foundation, mostly Antigravity):**
- PR #494 merged.
- Search Console and Bing verified, sitemaps submitted, indexing requested.
- Real profiles created by the founder, with one name and one logo: LinkedIn company, YouTube, Instagram, Google
  Business Profile. Their URLs go into `sameAs`.
- Listings on SoftwareSuggest, Techjockey, Capterra and G2, all honestly marked pre-launch.

**Weeks 3–8 (content and proof):**
- One engine cycle a week.
- Ten buyer-question pages (not a hundred), each with a real screen and a video.
- The first pilot school.

**Weeks 9–12 (authority):**
- The pilot's measured result becomes a case study, with the school's written permission.
- Pitch that case study to Indian edtech press and school associations for links and mentions.
- Ask the pilot principal for a Google review and a LinkedIn recommendation.

**Measure weekly (one sheet):**
- Search Console impressions and clicks on buyer queries;
- branded searches for "SchoolingRoot";
- YouTube average view duration;
- demo bookings;
- pilots.

Nothing else.

## 5. What no one can promise

A #1 spot for "school management software" against companies with ten years of links will not come in 90 days. A #1
spot for "SchoolingRoot" and for narrow questions ("school WhatsApp absent alert Hindi") is realistic within weeks of
indexing. Grow from the narrow questions outwards.
