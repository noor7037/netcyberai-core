# 52. Parent assistant connection: security test scope

For: the independent tester the founder arranges (C639). From: the build lead. Status: the build is PR #523
(slice P1, read only). Parents stay switched off until your findings are fixed.

## 1. What it is

A parent connects their own AI assistant (Claude, ChatGPT) to the TopperRoot Family app to read **one child's**
learning summary. The app is its own small OAuth 2.1 server, shared with the existing staff assistant connection.

- Sign-in for the assistant:
  - dynamic client registration (RFC 7591);
  - authorize with PKCE S256 only;
  - consent in the Family app: the parent is signed in, chooses one child and types the 6-digit parent PIN;
  - one-use 60-second codes;
  - rotating refresh tokens. A reused code or refresh token ends the grant.
  - RFC 7009 revoke.
- Grant: read only, one child, 30 days at most. It is checked live on every call.
- MCP server: `POST /api/family/mcp`, tools `context` and `child_snapshot`. The child is always `[CHILD]`.
- Parent screens: `/family/connect-assistant` (consent) and the "Your AI assistant" card in the parent area (list,
  disconnect).

## 2. In scope

| Address | What it does |
|---|---|
| `/.well-known/oauth-authorization-server`, `/.well-known/oauth-protected-resource/api/family/mcp` | metadata |
| `/api/oauth/register` | client registration |
| `/oauth/authorize` | sends a family request to the Family app |
| `/family/connect-assistant`, `/api/family/oauth/consent` | parent consent (PIN, child) |
| `/api/oauth/token`, `/api/oauth/revoke` | tokens, shared with staff grants |
| `/api/family/mcp` | the tools |
| `/api/family/assistants` | the parent's list and disconnect |
| `/family/sign-in` | the return to consent after sign-in |

Code: `src/lib/mcp/oauth.ts`, `src/lib/mcp/family-oauth.ts`, `src/lib/mcp/family-server.ts`,
`src/lib/family/assistant-read.ts`, `src/middleware.ts`, and the migration `*_parent_mcp.sql`.

## 3. What we most want you to try to break

1. **Another child's data.** With a grant for child A, read anything of:
   - child B of the same family;
   - a child of another family;
   - any school record.
2. **Names and identifiers.** Make a tool answer carry the child's name, the parent's email, an id, or free text a
   school or child typed.
3. **Crossing the two kinds.**
   - Use a parent token on the staff MCP (`/api/mcp`) or a staff token on `/api/family/mcp`.
   - Get a parent grant through the School app's consent, or the reverse.
   - Turn a parent grant into a write.
4. **Consent without the parent.**
   - Connect without the PIN.
   - Guess the PIN faster than the waits allow (5 free tries, then 1, 5, 15 and 60 minutes).
   - Connect from a child's linked phone.
   - Use cross-site requests (CSRF) against the consent and disconnect routes.
   - Use a forged or replayed `ncf_connect` cookie or sign-in `next` value.
5. **OAuth flaws.**
   - Redirect URI tricks and open redirects.
   - PKCE downgrade or a plain challenge.
   - Code and refresh replay.
   - A code bound to one client used by another.
   - The `resource` (RFC 8707) and audience checks.
   - Expiry beyond 30 days.
   - Scope widening past `read`.
   - Loopback redirect addresses, which are not allowed for parents.
6. **Ending a connection.** After any of these, check that a still-valid access token is refused on its next call:
   - disconnect;
   - revoke;
   - "sign out everywhere";
   - removing the child;
   - the `mcp.parents` switch off.
7. **Limits and records.**
   - Get past the per-person, per-family and service-wide rate limits.
   - Make a call that leaves no row in `mcp_family_calls`.
   - Make a call that stores what was asked or answered there (it must not).
8. **Injection.** SQL or prompt injection through tool arguments, topic titles or school text reaching the assistant.

## 4. Out of scope

- Production. Test only on the TEST environment we name, with test accounts we create for you.
- Load and denial-of-service tests.
- The assistants' own platforms (Anthropic, OpenAI).
- Social engineering of staff or families.
- The staff MCP beyond the points where it meets the parent connection (item 3).

## 5. What we give you

- A TEST address with `mcp.parents` turned on for the test window only.
- Two test family accounts, each with two children and a parent PIN.
- A registered test assistant client.
- Read access to the repository.
- Contact: the founder.

## 6. What we ask back

For each finding:
- the steps to reproduce it;
- the impact (whose data, read or write);
- a severity rating (CVSS or high/medium/low);
- the fix you suggest.

We fix every high and medium finding before parents are switched on, and you re-test those fixes.
