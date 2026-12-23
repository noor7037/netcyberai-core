# 49 — Ecosystem reconciliation, decision challenges and roadmap (2026-12-15)

Written by the build lead for Noor and the supervisor. It answers the founder brief
`NETCYBERAI_FINAL_PRODUCT_ARCHITECTURE_DECISION.md` (15 Dec 2026): what exists, where the brief is right or wrong
against the code, the strategy, and the order of work. Decision Log C621. Labels: **verified** (read in code, tests or
GitHub today), **reported** (from an earlier report, not rechecked), **inferred**, **unknown**.

## 1. Baseline (verified)

- `origin/main` = `8ab225b6` (merge of #506). Slices 0, 1, 2, 2B, 2C and 3 are merged: #498, #502, #500, #503, #505,
  #504, plus the migration-version fix #506.
- Open, stacked, base `main`, all mergeable: #507 (Daily Brain one-tap consent, C617; Gemini kept as a gate, C618),
  #508 (a browser opening `/api/mcp` lands on the connect guide), #509 (approval with the inline step-up, C619),
  #510 (SchoolingRoot Connect panel, C620), and this PR (public page, guide, AI-search entries, C621). #501 (growth kit
  docs) is separate.
- TEST Supabase `unodnyyfqhxrbusbkite`: the five staff-assistant and TopperRoot migrations applied; `mcp.enabled` and
  `mcp.drafts` on, `mcp.loopback` off (reported this week, from the session that applied them).
- Production Supabase: untouched. No staff-assistant migration is applied there, so **no real school can connect an
  assistant yet**. The cutover stays at the end (C103, docs/18 §0).

## 2. The brief against the code

| Brief section | State | Evidence |
|---|---|---|
| §3.1 MCP over the existing School Agent, no second agent | **verified** | `src/lib/mcp/tools.ts` calls `src/lib/agent/*` (catalogue, `checkPlan`, change requests); no agent framework in `package.json` |
| §3.2 one Streamable HTTP endpoint in the same Next.js runtime | **verified** | `src/app/api/mcp/route.ts`, stateless, plain MCP SDK |
| §3.3 tool contract | **verified, differs** | seven tools, not five (see D1) |
| §3.4 approval only inside the app | **verified** | engine never applies for the assistant channel; trigger keeps an assistant's request a ready draft (slice 2 migration) |
| §3.5 OAuth 2.1, PKCE, grant bridge, live checks | **verified** | `src/lib/mcp/oauth.ts`, `mcp_grants`; reuse of a code or refresh token ends the grant |
| §3.6 teachers subordinate to the principal | **verified** | slice 2B; switch off ends teacher grants; own-class filtering per route (`src/lib/mcp/teacher.ts`) |
| §3.7 parent MCP | **accepted, not built** | C615; Slice 4 |
| §3.8 Content Factory over MCP | **not built** | Slice 5 |
| §5.1 tutor context across turns | **verified** | `tutor.ts` history + running summary, `tutor-context.ts` |
| §5.2 `[CHILD]` placeholder, name on the phone | **verified** | slice 3 (C614) |
| §5.3 Daily Brain | **verified** (merged); one-tap consent in #507 | `src/lib/family/daily-brain.ts` |
| §5.4 evidence or refuse | **verified** | slice 0 (C610) |
| §6.2 `phone_hear` off by default | **verified** | `src/lib/contracts/family-modules.ts` `offByDefault: true` |
| §7 `family.lab_drafts` | **absent** | no migration names it (see D8) |
| §10.1 provider register | **verified** | `docs/family-app/AI_PROVIDERS.md` (terms, free use, data use, verdict per provider) |
| §11 five principal settings | **verified** | C616, #505 |
| §13 one-click connection | **verified** on TEST; #509 and #510 open | ConnectWizard, C619–C620 |
| Public website mentions assistants | **was absent**; added in this PR | no page under `src/app` outside the school app named MCP before C621 |

## 3. Market check: can we say "first"? (verified 2026-12-15)

No. Other school systems already let staff connect AI assistants:

- **Inkwelly**, an Indian school ERP: a hosted MCP server with OAuth, hundreds of tools, a separate write scope with a
  preview and confirm. Its own examples show students' names in answers.
- **Skoolia**: "AI Connect" with revocable tokens made in settings; Enterprise plan only.
- **Nexatron**: a read-only MCP server for PowerSchool districts.
- **SchoolMaker** (online courses) and **SchoolMCP** (public school information) also exist.

Sources: [inkwelly.com/mcp](https://inkwelly.com/mcp),
[Inkwelly guide](https://inkwelly.com/en/learn/connect-chatgpt-claude-school-data-mcp),
[skoolia.com/features/ai-connect](https://skoolia.com/features/ai-connect),
[nexatron.io](https://nexatron.io/blog/powerschool-claude-chatgpt), [schoolmaker.com/mcp](https://schoolmaker.com/mcp),
[schoolmcp.net](https://www.schoolmcp.net/). Read from the vendors' own pages; not tested.

Positioning therefore names what we can show, not a rank:

1. **Children's names never reach the AI company.** Students go out as `[S…]` codes; contact and ID numbers are
   dropped (D1 in docs/45). None of the vendors above says this.
2. **Changes are approved inside SchoolingRoot**, after a rolled-back trial and a recheck at approval time, by a
   person with the right role. The model cannot approve.
3. **Teachers are off until the principal allows them**, then see their own classes only.
4. **One ecosystem:** what the school taught today reaches the child's TopperRoot tutor, with the parent's consent,
   and the tutor teaches from checked lessons or says it has none.

`src/content/honesty.test.ts` now fails the build on "world-first", "first of its kind", "India's first",
"market-leading", "the only school ERP" and similar wording anywhere on the public site.

## 3a. Competitor teardown (public pages read 2026-12-15; not tested)

| | Inkwelly (IN) | Eduphron (IN) | EduOpus (IN) | Skoolia | Nexatron | **SchoolingRoot** |
|---|---|---|---|---|---|---|
| Sign-in | OAuth, but the Claude flow also pastes an admin-issued key (pages conflict) | user JWT, no published model | not described | static token pasted in a config | OAuth 2.1, PKCE, DCR | **OAuth 2.1, PKCE, DCR; one grant per person; live role check every call** |
| Tools | 455 named tools (pages say 228 and 455) | "85+ operations", no list | one example | no list | 7 generic analytics tools | **7 tools over the generated catalogue; public list by area, built from code (C622)** |
| Writes | preview in chat, then "yes" in chat with a 5-minute pass; drafts and small edits save directly | dry-run in chat, then confirm | "dispatch" buttons, no approval described | not described | admin enables, preview, confirm | **assistant only drafts; rolled-back trial; approved inside SchoolingRoot by the right role; rechecked at approval** |
| Child names to the AI | sent (their examples show names) | not described | not described | sent, with a warning | redaction policies | **never: `[S…]` codes; contact and ID numbers dropped** |
| Teachers | per-key module choice | classroom ops | assigned divisions | own classes | own sections | **off until the principal allows; own classes; switch off ends grants** |
| Parents | none | blog mentions own child | none | none | none | **designed (C615), Slice 4** |
| School-visible log | Call History with a summary of each question | claimed, not shown | none | "sessions logged" | hash-chained audit | **Activity: kind, area, rows, refused, who, when; never the question (C622)** |
| Limits | "per connection", no figures | none | none | none | not stated | **published: 25 rows, ~24 KB a call, per-grant rate limits** |
| Pricing | Premium ₹199/student/year | Enterprise only | ₹0 founding offer, MCP not named | Enterprise only | sales | not priced yet (pre-launch) |
| Claims | "Safe by design. Not by promise." | none | "World's first MCP-powered school OS" (no evidence) | none | SOC 2, ISO 27001 | no first claim (honesty test) |

What they have that we do not yet: per-connection **pause, end date and module choice** at consent (Inkwelly);
a **Claude directory listing** (Nexatron, SchoolMaker); **group rollups** across schools (Inkwelly); third-party
certifications (Nexatron). The first three are on the roadmap below; certification needs a budget decision.

## 4. Decision challenges (the brief §0 asks for each)

| # | The brief says | Evidence | What I recommend | Trade-off | Proof |
|---|---|---|---|---|---|
| D1 | §3.3: five tools `school_find_action`, `school_read`, `school_draft_change`, `school_change_status`, `school_list_changes` | `server.ts` registers `context`, `list`, `find`, `read`, `write_routes`, `school_draft_change`, `school_change_status` | Keep the seven. `context` (who am I, which school) and `write_routes` (what may be drafted) are read-only and cut wrong first calls; renaming would break grants already made on TEST | Two more tool names in the client | `test/mcp/server.test.ts` |
| D2 | §13.1: connect from "Control Panel → AI Integrations" | A grant belongs to one person, not the school (§3.5) | Keep it in **My account → AI assistants**; the school switches sit in the same panel for the office | None for the user; one place to look | C620 screenshots |
| D3 | §1.1, §3.2: Gemini as a client | Gemini's consumer app has no custom remote connector we could verify; the CLI loopback path stays off (`mcp.loopback`) | Show Gemini and Le Chat as "Coming soon"; recheck each release | Fewer logos with a Connect button | `ASSISTANTS` in `assistant-names.ts` |
| D4 | §11: principal reads through Claude "Now" | True on TEST only | The website says "built and running on test schools" until the production cutover | Less bold copy, no false claim | `llms.txt`, page FAQ |
| D5 | §1 vision: "world-class, first" (the founder's directive) | §3 above | No first claim; lead with the four facts in §3 | Honest, defensible in front of a trustee | honesty test |
| D6 | §7: build `family.lab_drafts` | No retention or deletion policy exists | Do not build until the founder sets retention (GAP 1) | Students cannot save their own labs yet | — |
| D7 | §3.8: Content Factory on the same endpoint | Staff and content scopes would share one OAuth audience | Same address, but a separate grant kind and tool set, as the teacher tools are separated today | One address for users; one more code path | design note before Slice 5 |

## 5. Strategy

SchoolingRoot is the school's system of record and approval engine; TopperRoot is the child's tutor; external
assistants are interchangeable windows onto both, for adults only. The defensible part is not the protocol, which any
vendor can add in weeks, but three things that take years and that the code already enforces:

1. **A trust architecture a principal can explain to a trustee:** codes, not names; one sign-in per person; approval in
   the app; switches that act on the next question.
2. **The school-to-home loop:** today's teaching, missed days and marks reach the child's tutor with consent, so the
   tutor is about this child's week, not a generic chatbot.
3. **A compounding checked library:** lessons, labs and cards that pass validators and a human reviewer are reused at no
   further AI cost; nothing a child or a model writes becomes shared content on its own.

Cost: an external assistant runs on the user's own plan, so staff questions cost SchoolingRoot hosting and database
time, not model tokens. Child-facing AI stays on the providers `AI_PROVIDERS.md` clears. No monthly figure is given:
it needs measured traffic.

## 6. Roadmap, in order

| # | Work | Owner | Gate |
|---|---|---|---|
| 1 | Merge #507 → #508 → #509 → #510 → #511 (this PR) | Founder says "merge" | CI green |
| 2 | Try it live on TEST with a real Claude or ChatGPT account, as Test-Principal | Founder (his own assistant login; I may not type passwords) | after 1 |
| 3 | Slice 4, parent MCP: one child per grant, 30 days, adult sign-in, read first (C615) | Build lead | terms agreed (C615) |
| 4 | Submit to the Claude and ChatGPT connector directories | Founder (company account, their forms) | after 2 and the cutover |
| 5 | Production cutover, including the five migrations, `MCP_JWT_SECRET`, every school's switch off by default | Supervisor schedules (C103) | before the first real school |
| 5a | Per-connection controls at consent: pause, an end date, and which parts of the school (Inkwelly has these) | Build lead | after 1 |
| 5b | Group rollups for a trust with several schools | Build lead | a real group asks |
| 6 | Slice 5, Content Factory over MCP: published sources in, typed blocks out, reviewer approves | Build lead | D7 design note |
| 7 | Private lab drafts | Build lead | GAP 1 decided |
| 8 | Realtime voice | Later | provider cleared, cost measured (§6.3) |

## 7. Gaps

1. `[GAP: Missing Information: retention and deletion period for a child's private learning drafts]`, founder.
2. Which ChatGPT plans allow a custom connector today: unknown; Claude's help centre lists custom connectors on its Free
   plan with a limit of one ([source](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp), checked 2026-12-15).
3. An end-to-end run with each real client on TEST: not done by me (needs the founder's own sign-in).
4. Canonical student app name: the code says TopperRoot (`studentAppName`); the brief's "StudentRoot" is not used.
