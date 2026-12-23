# 43 — Control panel design audit (2026-12-07, C575)

Written by the build lead for the founder and the supervisor. Scope: the founder's Control panel only
(`src/app/(admin)/control`, 22 areas). Method: every area opened on the screenshot harness's local database at
1440, 768 and 390 px, with console errors, sideways scroll, text under 12 px and tap targets under 40 px measured
by script; then the code read against `19_EASE_AND_COLOUR_STANDARD.md`.

## What is already right (kept)

- Every area uses the one shared page layout (`ModulePage`: banner, one primary action, search, filters, body).
- No console errors on any of the 69 screens; no sideways scroll at 390 px; exactly one page heading each.
- The palette, contrast rules and motion rules (`design-tokens.ts`, `tones.ts`, docs/19) are sound. **No new palette
  is introduced.** This pass applies the existing standard where Control had drifted from it.

## Findings, most serious first

| # | Area | Problem | Why it matters |
|---|------|---------|----------------|
| 1 | Menu (all areas) | 21 links in one flat list under one "Control" heading; 7 of them sit below the fold at 900 px. | The founder has to read the whole list to find anything; nothing says how the areas relate. |
| 2 | Menu + banners | A different colour per link (11 colours), and an area's menu colour differs from its own page banner in 9 areas (WhatsApp: emerald menu, cyan page; Audit logs: amber vs emerald; Analytics: grape vs azure…). | docs/19 §3.2 says colour marks the *group*. Here it carries no meaning and contradicts itself. |
| 3 | Menu | Duplicate icons: three areas share `chat`, two share `admissions`, `users` and `operations`. | docs/19 §3.2 requires one distinct icon per area. |
| 4 | Banners | The eyebrow above every title says "CONTROL", on every page. | It repeats the app name and does not answer "where am I". |
| 5 | Language | Schools, Users, Onboarding, Support tickets and Account keep English titles when Hindi is chosen. | The language switch looks broken on those pages. |
| 6 | AI | One page is 17,800 px tall on desktop and 31,700 px on a phone: every feature card shows its full editor (three service pickers, Save, Roll back, paid route, Try it, settings, versions) at once. | The founder cannot see which features are on and what each uses without scrolling ~35 phone screens. |
| 7 | Small targets | The script flagged 20 px checkboxes and 28 px switches, but each sits inside a 44 px label, so the tap target is met. One real fault: on Family app a checkbox shrank to 13 px wide when its label wrapped. | A squashed checkbox reads as broken. |
| 8 | Menu | On Support tickets the menu marked **Dashboard** as the open page: Support linked to `/control/support`, which only redirects, so the closest match was `/control`. With groups it also opened the wrong group. | "Where am I?" got the wrong answer. |

## Direction (one, recorded)

**The Control menu is grouped, and colour means the group.** Five groups, named in plain words, each with one tone
from the docs/19 group map; every link gets its own icon on its group's tile; the page banner takes the same tone and
names the group in its eyebrow. One table (`src/lib/nav/control-sections.ts`) is the single source for menu and banner,
so they cannot drift again.

| Group | Tone | Areas |
|-------|------|-------|
| Overview | royal (platform, dashboards) | Dashboard, Monitoring, Analytics |
| Schools and people | azure | Schools, Onboarding, Leads, Users, Support |
| Learning and AI | grape (learning, AI) | Content, Boards and grading, AI, Family app, Apps |
| Messages | cyan (communication) | Messaging and cost, Message templates, WhatsApp account |
| Platform | emerald (records, compliance) | Billing and plans, Integrations, Compliance, Audit logs, System settings |

As in the school app, the group holding the open page starts expanded and the others fold; search still finds any area.

## What was done (all verified on the harness, 1440/768/390)

| # | Change |
|---|--------|
| 1–4 | Five menu groups from `control-sections.ts`; tile and banner take the group's tone; 21 distinct icons; the eyebrow names the group. Tests: every area is placed once, icons are distinct, banner tone = menu tone. |
| 5 | Schools, Users, Onboarding, School applications, Support tickets, a ticket and Account read their words from the message files (English and Hindi); the Schools table shows the stage in words ("Live") instead of `go_live`. 5 files and 24 strings left the hard-coded strings allowlist. |
| 6 | Each AI feature card shows its state and "Now: <service · model>"; the editor (pickers, Save, Roll back, paid route, Try it, switch, versions) opens from one "Change" row, by keyboard too. AI page: 17,810 → 11,802 px on desktop, 31,660 → 20,212 px on a phone. |
| 7 | Control checkboxes no longer shrink (`shrink-0`). |
| 8 | Support links straight to `/control/tickets` (the old address still redirects). |
| 10 | Third pass, the rest of the critique: Onboarding's "Provision a school" moves to the banner button and "Data in" / "Contacted" read as words; Users puts "Founder tools" beside "Email reset code" (its panel still opens full width); Integrations names each service ("OpenAI", id below); System Settings leads with the meaning, key below; Audit Logs reads the action as words, shortens ids and clips the change preview (full values in Open); Templates titles each template in words; Messaging & Cost folds its definitions behind "What each column means"; the Apps tile gets its icon; the Boards add form lines up. |
| 9 | Second pass, after a critique of every screen: the Dashboard schools list moves up under "Needs your attention" and shows the stage in words ("Live", "Data in") and "Test school"; Schools gets a "Start onboarding a school" button on its banner and its table in a card; Billing shows the plans two to a row with the price in bold and "Add a plan" at the top. |

## Left for later (not in this pass)

- The AI page is still long (11,800 px) because of its other panels (prices, latency, ledger, Quality Lab link). A
  second step would give the page in-page tabs; that is a structure change for its own slice.
- The bodies of Schools detail and School application detail still carry English strings (they stay on the allowlist).

## Console pass (C576)

- One shared kit, `src/components/control/console/Console.tsx`: tabs as links, stat strip, panels, decision list, bar list, heatmap.
- The dashboard opens on "Decide today" (faults, then what to watch), with Learning, Schools, Pipeline and Platform tabs.
- All 22 areas carry a stat strip whose numbers link to the tab where they are acted on. Areas whose working surface is one client view (AI lab, content sub-pages, audit trail) keep one page under the strip.
- Privacy line: Control reads attendance, homework, lessons, fees and usage only. Marks, exams and Early Warning flags are not granted to `nca_super`.

