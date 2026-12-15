# 45. Staff MCP, Slice 1: read only, and the OAuth bridge (plan, 2026-12-14)

Written by the build lead for the supervisor and Noor. It is the plan for Slice 1, checked against the live code before any
Slice 1 code is written. Rules that bind it: CLAUDE.md, docs/16 §3, C546 (the school agent), C550 (the closed routes), C610
(Slice 0). Branch `slice1-staff-mcp-read`, stacked on `slice0-safety-remediation`.

## 0. What Slice 1 delivers

A principal (or office admin) connects Claude (Free plan first: one custom connector) to their own school. Claude can then
**look things up** in the School app with that person's own permissions: never change anything, never approve anything,
never reach Control, never reach a C550 closed route. Five generic tools are designed now; Slice 1 ships the three read ones.

| Tool | Slice | Does |
|---|---|---|
| `list` | 1 | The modules and read routes this person may use (from `catalog.generated.ts`, filtered by role and the school's switches). No school data. |
| `find` | 1 | Which read routes answer a question (words matched against each route's `doc`). No school data. |
| `read` | 1 | Runs up to 5 catalog **GET** routes as the person, through the same redaction the in-app agent uses (allowlist, `[S#]`, references). |
| `status` | 1 | The person's own change requests and their state (read only). |
| `draft` | 2 | Puts a plan into a change request, checked and rolled back. Approval stays in the School app. |

There is no `approve` tool in any slice.

## 1. What the live code says (and where it differs from the brief)

1. **Staff sessions are ours, not Supabase's.** `src/lib/auth/supabase.ts`: Supabase Auth is only the password and MFA oracle.
   Its session is thrown away and the app signs its own (`jwt.ts`). Role and school come from `memberships`, and RLS reads the
   app's GUCs, not `auth.jwt()`.
   **So I recommend against Supabase's OAuth 2.1 server** and for a thin authorization server of our own (§2):
   - Supabase's server would need a live Supabase session in the browser, which the app does not keep.
   - Its tokens carry `auth.uid()`, not a membership, school or role.
   - It knows nothing of our MFA level or step-up.
   - It is switched on in the Supabase dashboard (a founder task, C103).

   Ours reuses the School app's sign-in, MFA and step-up as they are.
2. **Every route reads the session from a cookie** (`requireSession` → `sessionForRequest`). The in-app agent already calls
   routes in-process with the person's cookie (`call.ts callStep`). MCP does the same with a **delegation token that lives only
   inside the server process**: never sent to Claude and never set as a cookie on any browser (§3).
3. **The precedent for a live, revocable extra identity already exists:** impersonation. `withTenantContext` checks
   `impersonation_sessions` on every request (db.ts:159). An MCP grant is checked the same way, in the same place.
4. **Membership `is_active` is re-checked only at refresh** (refresh.ts:38, "a bounded, accepted 15-minute worst case").
   For MCP, a token Claude holds must die when the membership does, so the grant check joins `memberships` live.
5. **There is no distributed rate limiter** (no Redis or Upstash). The database is the one shared store; see §5 for what goes
   where.
6. **No MCP library is installed.** The current packages are `mcp-handler` 2.5.0 (peer: `next >=13`, `@modelcontextprotocol/server ^2`)
   and `@modelcontextprotocol/sdk` 1.32.2. The first commit is a spike on Next 14.2.35, Node runtime, stateless Streamable HTTP:
   - If `mcp-handler` 2 works, keep it.
   - If not, use the SDK's web-standard Streamable HTTP transport directly. It is about 40 lines more.
7. **The catalog already excludes tier 3 (C550 closed) routes** and every non-catalog route. `read` takes only catalog
   entries with `method: 'GET'` (112 today), and `callStep(..., allowWrite = false)` already refuses anything else.

## 2. OAuth 2.1 bridge (our own authorization server)

Endpoints, all in this app:
- `/.well-known/oauth-protected-resource`, pointing at the server below.
- `/.well-known/oauth-authorization-server`.
- `POST /api/oauth/register`: DCR, RFC 7591.
- `GET /oauth/authorize`: a page in the School app.
- `POST /api/oauth/token`.
- `POST /api/oauth/revoke`.

**Registration (DCR):**
- Public clients only. PKCE S256 is required.
- `redirect_uris` must be https and, in Slice 1, on an allowlist: Claude's connector callbacks on claude.ai and claude.com.
  Any other client is refused until a later slice opens it.
- A client never used within 24 h is deleted.
- Registrations are capped per IP per day (§5).

**Authorize:** the person signs in to the School app as today, with MFA where their role has it. A consent screen names:
- the client;
- the school, picked when the person has several;
- the role;
- "read only: Claude can look things up, never change or approve anything; student names are not shared" (see D1).

Consent requires a step-up done within the last 15 minutes (`requireStepUp`, already built). Only the roles in D2 may connect.

**Grant:** one row in `mcp_grants` with:
- `grant_id`, `user_id`, `membership_id`, `school_id`;
- `role` (as at consent), `client_id`;
- `scope = 'read'`, `audience`;
- `created_at`, `expires_at` (90 days), `last_used_at`, `revoked_at`, `revoked_by`.

**Tokens:**
- **Access:** a JWT, 15 minutes, `typ: 'mcp_access'`, `aud` the MCP resource URL, `gid` (the grant), `tv` (the
  token_version). It is signed with its own secret (`MCP_JWT_SECRET`), so it can never pass as a staff, family or step-up
  token, and none of those pass as it.
- **Refresh:** opaque, 30 days, stored only as a hash. Each use rotates it. Reusing an old one revokes the whole grant.
- **Authorization codes:** 60 seconds, single use, stored hashed, bound to the PKCE challenge.

**Every MCP request checks, live, in one query:**
- the grant is not revoked and not expired;
- the user's `token_version` equals `tv`, and the user is active;
- the membership is active and its role still equals the grant's role (a demoted principal's grant stops);
- the school is not paused;
- the global and per-school switches (§5) are on.

**Who can stop a grant:**
- the person, from "Connected assistants" in their account;
- the principal, for any grant of their school (in Settings);
- Control, for every grant at once with the global switch.

"Sign out everywhere" raises `token_version`, so it ends every grant's tokens too.

## 3. The delegation token, and why no ordinary session is minted

After the bearer check, the MCP route builds `SessionClaims` for the person, plus `mcp: { grantId, scope: 'read' }`. It signs a
**60-second** access token with one extra claim, `ch: 'mcp'`, and puts it in the cookie header of the in-process `NextRequest`
that `callStep` builds:
- It never leaves the process.
- It is never written to a response, a log or the database.
- `verifyAccessToken` returns `mcp` from `ch`.

No refresh token, no `sessions` row and no browser cookie is made for it.

That `mcp` mark on the claims is then enforced in four places. Each is enough alone, so one bug is not a breach:

| Layer | Rule |
|---|---|
| `withTenantContext` (db.ts) | If `claims.mcp`: the live grant check from §2; then `set transaction read only`, `statement_timeout = 5s`, `lock_timeout = 1s` and the GUC `app.channel = 'mcp'`. Postgres itself then refuses every write in Slice 1, whatever the route does. |
| `requireAppSession` / `guardWrite` | If `claims.mcp` and the method writes: 403. In Slice 2 it is allowed only while `agentTx.getStore()?.mode === 'check'`. |
| `engine.mayApprove` and `applyPlan` | Return false / throw for `claims.mcp`. Every approve, discard and undo route refuses an MCP principal before anything else. |
| Database | A trigger on the change-request table refuses a move to approved or live while `current_setting('app.channel', true) = 'mcp'`. |

On the brief's point 2, **AsyncLocalStorage alone is not enough.** `agentTx` describes the transaction, not who is asking. A
route reached any other way would have no store, and a missing store must never read as "allowed". So the identity rides in the
signed claims, and the store is only a second condition.

The `x-nca-agent` header is not trusted for anything. A test asserts that no route reads it for authorisation.

## 4. Data reaching Claude

The MCP client is a model, so the C546 and Slice 0 rules apply unchanged:
- Only allowlisted fields are sent (`allow.ts`), with `hidden_fields` counted.
- No contact details, ids or money accounts.
- Every string is scrubbed.

The new part is that an MCP conversation spans many tool calls, so tokens must stay stable across them without server memory:
- **Record references** are `ref_` plus the record id encrypted with a key derived from the grant (AES-SIV, deterministic).
  The same record reads the same within a grant. A reference from another grant fails to open.
- **Student names** follow D1. By default they become `[S…]` tokens built the same way, and Claude never sees a name.

**Caps per `read` call:**
- at most 5 routes;
- 25 rows per list, plus "… and N more";
- 400 characters per text field;
- a 24 KB response budget, cut at whole rows with a note.

Each call is logged in `mcp_calls`:
- grant, tool and route ids;
- status, rows, bytes and milliseconds;
- never the arguments or answers.

The principal can see "what Claude looked up" from that log.

## 5. Limits and switches

**Who is limited by what.** Claude's servers call us from a small set of Anthropic IP addresses on behalf of every school, so
**a per-IP limit on authenticated MCP traffic would throttle all schools together**. The plan is:
- **Before sign-in** (the DCR, authorize and token endpoints, and MCP requests without a valid bearer): by IP. Where the hosting
  plan allows it, a Vercel Firewall rate-limit rule handles this before our code runs. If it does not, a Postgres fixed window
  keyed by a hashed IP (registration: 10 per IP per day).
- **After sign-in (C629, C630):** only tool calls count. All layers are fixed windows in `mcp_rate_windows`, counted
  together in one statement per call (`toolCallOver` in `src/lib/mcp/rate.ts`):

  | Layer | Key | Limit | Env override |
  |---|---|---:|---|
  | Person burst | school + user, 5 s | 15 | `MCP_LIMIT_PERSON_BURST` |
  | Person minute | school + user | 120 | `MCP_LIMIT_PERSON_PER_MINUTE` |
  | Person day | school + user | 5,000 | `MCP_LIMIT_PERSON_PER_DAY` |
  | Person in flight | school + user, one row per running call, counted for 35 s | 5 | `MCP_LIMIT_PERSON_IN_FLIGHT` |
  | School minute | school | 300 | `MCP_LIMIT_SCHOOL_PER_MINUTE` |
  | Service minute | everything | 1,200 | `MCP_LIMIT_SERVICE_PER_MINUTE` |
  | Drafts | grant, day | 40 | — |
  | Fault tickets | grant, day | 3 | — |
  | Protocol steps (initialize, tool list, notifications) | grant, minute | 600 | — |

  - An override must be a whole number from 1 to 100,000, or it is ignored; deleting the variable restores the default.
  - Over a limit, a single call gets an ordinary tool answer: "Nothing was run … wait N seconds", plus `Retry-After`
    with the seconds left in that window. A batch gets HTTP 429 with the same header. A refused call is recorded in
    `mcp_calls` as `refused`, with no routes.
  - In flight: each running tool call holds its own row (a batch, one per call, all or none). Entry takes turns per
    person on a transaction lock (`pg_advisory_xact_lock`): count the person's rows younger than 35 s, and write this
    call's rows only if they fit. Calls arriving together on any number of instances are admitted until the limit,
    never past it. The rows are deleted in a `finally` that covers every path after entry, a thrown error included. A
    row left by a process that died stops counting after 35 s (longer than the route's 30 s).
  - A batch is counted call by call. The first call over a limit holds the whole batch back (HTTP 429) before any of it
    runs; the calls counted before it stay counted.
  - Fixed windows let up to twice a window's limit through across a window boundary (for example 15 just before and
    15 just after a 5-second edge). This is accepted: the in-flight limit of 5 bounds what one person puts on the
    database at once, and the service-wide minute bounds everyone. A token bucket would need a migration (state plus a
    timestamp per key) for little gain at today's volume (C630).
  - Writes: an assistant only drafts. A draft sent again (same grant, same `diff_hash`, still `ready`, within 15 minutes)
    returns the same request. Two identical drafts at once take turns on a transaction lock keyed on grant and change
    (`pg_advisory_xact_lock`), so the second finds the first; past `lock_timeout` (1 s) it fails with nothing saved.
    The server never retries anything itself; the guide tells the assistant to wait the given
    seconds, then send the same call again.

**Operations (C630).** Every MCP request writes one `mcp.request` log line: request id, school id, grant id, JSON-RPC
methods, tool names, status, ms, and `limited` and `wait` when held. It never carries arguments, answers, names or
tokens. Per-call figures are in `mcp_calls`:

```sql
-- calls per minute, refusals and latency, last hour
select date_trunc('minute', created_at) m, count(*) calls, count(*) filter (where outcome = 'refused') refused,
       percentile_cont(0.95) within group (order by ms) p95, percentile_cont(0.99) within group (order by ms) p99
from mcp_calls where created_at > now() - interval '1 hour' group by 1 order by 1 desc;
-- error rate per tool and route, last day
select tool, unnest(coalesce(nullif(routes, '{}'), array['-'])) route, count(*) n, count(*) filter (where outcome = 'failed') failed
from mcp_calls where created_at > now() - interval '1 day' group by 1, 2 order by failed desc, n desc;
```

**Alerts (proposed; no alerting service is wired yet; check daily with the queries above until one is):**
- refused more than 5% of tool calls over 15 minutes;
- p95 above 2 s, or p99 above 5 s, over 15 minutes;
- `failed` above 1% over an hour, or any `mcp.request` log line at status 500 or above;
- the service minute above 900 (75% of 1,200);
- Postgres connections above 45 of 60 (`select count(*) from pg_stat_activity`).

**Real-Postgres concurrency proofs.** `bash scripts/mcp_pg_concurrency.sh` makes a throwaway PostgreSQL cluster,
applies every migration, runs `test/mcp/pg-concurrency.test.ts` (four app module copies, each with its own pool of
10), then deletes the cluster. It proves: 20 simultaneous entries admit exactly 5 (20 rounds); 40 workers for 5 s
never run more than 5 at once; 10 identical saves at the same instant make one change request and all get its id
(20 rounds); 10 identical drafts through the route all succeed with one request. With either lock removed the same
tests fail (6 admitted, 22 running at once, 4 copies saved). Not part of CI, which has no PostgreSQL server.

**Staging load test plan (production is never load-tested without the founder's approval).**
1. Make a Supabase branch of TEST, which is real Postgres, and a Vercel preview deployment pointed at it, with its
   own `MCP_JWT_SECRET`. Use only the branch's seeded test school; no real school data.
2. Make three grants on the branch (two people in one school, one in another) and mint their access tokens with the
   preview's secret, from a script run by the lead.
3. From two or more machines at once, so several function instances serve the traffic, send `read GET classes` for 2
   minutes at each of 10, 30, 60, 120, 180 and 300 calls a minute. Record ok / held / failed, p50, p95 and p99
   latency, `pg_stat_activity` and the in-flight rows every 10 s.
4. Separately, send 10 identical drafts at once from two machines and check that one request was saved. Run the
   in-flight burst (20 calls at once for one person) and check that at most 5 ran together.
5. Pass: nothing failed outright, held only where a limit says so, p95 under 1 s at 120 a minute, connections under
   45. Delete the branch afterwards.

**Rollback.**
- To loosen or tighten one layer, set its `MCP_LIMIT_*` variable in Vercel and redeploy; delete it to go back.
- To undo C630 entirely, revert its commit; C629's per-grant 120 a minute comes back.
- No migration is involved: the layers reuse `mcp_rate_windows`.

**Switches, using what exists:**
- **Global:** `control.settings` key `mcp.enabled`. Anything but `on` reads as off, as testing mode does.
- **Per school:** an `app_flags` module for the School app, `mcp`, using the audience that already exists. Control can switch
  it for one school or all; the principal sees it in Settings.
- **Per grant:** `revoked_at`.

All three are read in the one live check of §2.

**Step caps:**
- `read`: 5 routes per call.
- The Slice 2 `draft` plan: 15 steps against the in-app 60. A longer job belongs in the School app, where a person watches
  it.

## 6. Tests that must pass before Slice 1 merges

1. A delegation token, a staff token, a family token and a step-up token are each refused everywhere the others are expected.
2. Revoking the grant, deactivating the membership, changing the role, signing out everywhere, pausing the school, or turning
   off either switch: the next MCP call is refused, with no wait for expiry.
3. An MCP principal sent to every non-GET catalog route, every approve, discard and undo route, and every Control route
   gets 401 or 403. Also, under `set transaction read only`, no row anywhere changed.
4. A GET route that writes as a side effect (for example, the ID-card scan log) fails cleanly under read-only, rather than
   writing.
5. Refresh-token reuse revokes the grant. An authorization code works once.
6. A reference from grant A does not open under grant B.
7. Output caps hold (25 rows, 24 KB). `mcp_calls` holds no argument or answer text.
8. The grant rate limits hold across two server instances (the Postgres window).
9. DCR refuses a non-allowlisted `redirect_uri` and a client without PKCE S256.

## 7. PRs (database and auth: about 1,500 lines each, stacked on Slice 0)

- **1a, the bridge:**
  - migration: `mcp_clients`, `mcp_auth_codes`, `mcp_grants`, `mcp_refresh_tokens`, `mcp_rate_windows`, `mcp_calls`, the
    trigger from §3, RLS, and registration in the guard tests;
  - the OAuth endpoints and the consent page;
  - "Connected assistants" with revoke;
  - the switches;
  - tests 1, 2, 5, 8 and 9.
- **1b, the server:**
  - the spike's library choice;
  - `/api/mcp` with `list`, `find`, `read` and `status`;
  - the delegation token and the four layers of §3;
  - the redaction for MCP (§4);
  - the caps and `mcp_calls`;
  - tests 3, 4, 6 and 7.

Each PR gets `/code-review` (medium) and `/security-review`. Migrations go to TEST only after review, one at a time.

## 8. Decisions needed

- **D1: student names to Claude.** Anthropic becomes a processor of the school's data. Default: names never leave (tokens),
  so "find Meera's attendance" works only when the person types the name, which they have already sent to Claude themselves.
  Allowing names needs a data processing agreement and a line in the school's notice. **Recommendation: tokens in Slice 1.**
- **D2: who may connect.** Default: principal and school_admin, with MFA and step-up. Teachers and accountants come in a
  later slice, after usage is seen.
- **D3: the hosting plan's firewall rate limits.** If the Vercel plan has none, the Postgres IP window is used. Nothing is
  needed from Noor either way.
- **D4: the MCP signing secret.** The build lead sets `MCP_JWT_SECRET` in Vercel for TEST through the connector. It is never
  printed or committed.

The Decision Log row is written when D1 and D2 are settled.
