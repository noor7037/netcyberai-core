# Antigravity — round 7: the growth kit (so the founder's part takes minutes, not days)

From the build lead, for Antigravity. The technical search, email and analytics work is finished (PRs #494, #495 and
#497 merged and live). Traffic now depends on four founder inputs: social profiles, a Google Business Profile, the
first YouTube demo and a pilot school. This round prepares everything around them, so the founder only signs up,
presses record or uploads. Rules from rounds 3–6 still bind: MCP first, no keys, no personal addresses or phone
numbers, no one-time codes, no home page changes, nothing visitors see changes, and no banners, pop-ups or trackers.
**No invented numbers, ratings, reviews, school names or testimonials anywhere** (the product is pre-launch).

Deliverables go in ONE Google Drive folder, "SchoolingRoot growth kit" (founder's Drive, already signed in), plus ONE
PR on `claude/growth-kit-1` for the text files only (`docs/growth/`). No images or video in git.

## K1 — YouTube demo #1 kit (most important)

Topic: one job, start to finish, in the demo school: **a teacher marks attendance and the parent gets the message**.
Use only the demo school (`/product-tour` and the demo data); never a real school or child.

1. `docs/growth/yt-01-script.md`: a 2–3 minute script, **Hindi first** (spoken Hindi, Devanagari) with an English
   version. The first 15 seconds show the result (the parent's message), then the steps. No speed or time claims
   unless you timed them on screen yourself and say so.
2. A silent 1080p screen recording of exactly those steps (Playwright video or the browser's recorder), the MP4 in
   Drive. If you cannot record video, 10–15 numbered 1920×1080 screenshots in step order instead.
3. Captions: `yt-01-hi.srt` and `yt-01-en.srt` timed to the recording (Drive).
4. `docs/growth/yt-01-upload.md`: the title (under 60 characters, Hindi + English), the description (first two lines
   say what it shows and link `https://www.schoolingroot.com/`), chapters, 5 tags, and a 1280×720 thumbnail (Drive) in
   the brand colours with at most 4 words.
5. Three Shorts cut plans (start/end times and an on-screen line each) in the same file.

The founder records his voice over the video (or approves it silent with captions) and uploads.

## K2 — social profile kit

1. Check whether the handle `schoolingroot` is free on YouTube, Instagram, X, LinkedIn (company page URL) and Facebook.
   Report free/taken; do not create any account or reserve anything.
2. `docs/growth/profiles.md`: per platform, the display name "SchoolingRoot", a bio in English and Hindi within that
   platform's character limit, the website link, and the category to pick.
3. Avatar and banner images at each platform's exact size, made from the existing brand assets in `public/` and the
   wordmark colours (Drive). Check AA contrast on any text.

## K3 — directory listings (pre-launch, honest)

1. For SoftwareSuggest, Techjockey, Capterra and G2: the vendor sign-up URL, the fields each asks for, and the answers
   ready to paste (`docs/growth/directories.md`), using `contact@schoolingroot.com` as the email.
2. Submit only where no phone OTP or payment is needed, and mark the product pre-launch where the form allows. Report
   which are submitted, which wait for a verification email to `contact@`, and which need the founder's phone.
3. Never add a rating, review, customer count or price that is not on `/pricing`.

## K4 — the ten buyer questions (research only, no pages)

`docs/growth/buyer-questions.md`: the ten searches an Indian principal or school owner types before buying school
software, from Google and Bing autocomplete and "People also ask" (India, English and Hindi). For each: the exact
query, which existing page or blog post on schoolingroot.com answers it (there are 27 posts), or "gap". No volume
numbers unless a tool shows them, and name the tool. The lead decides which gaps become pages.

## Gate and report

PR: `check_claims`, `check_brand`, `check_ui_strings` clean (docs only, so no build). Report in at most 15 lines: the
K1–K4 status, the Drive folder link, the PR link, the handle check table, what waits on the founder and why.
