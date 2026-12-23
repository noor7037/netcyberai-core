# 46 · Staff MCP Slice 2 (drafted changes) and the TopperRoot 1-to-1 tutor plan

**Who / for whom:** the build lead, for the supervisor and Noor (founder brief of 2026-12-14). Slice 2 is built in
this PR, stacked on Slice 1 (docs/45). Slices 3 and 4 (TopperRoot) are planned here and built later, each in its own
PR. Decision Log: C612.

## 0. What the brief asked, and what changes

| Ask | Verdict |
|---|---|
| Assistants draft inserts, updates and safe deletes; a person approves in the School app; the assistant checks status and goes on | **Built (Slice 2).** Same engine as the in-app agent: rolled-back check, SHA-256 hash, approval only in the app. |
| Claude, ChatGPT and Gemini, free and paid | **Claude and ChatGPT built. Gemini CLI built behind a separate switch. Gemini web not built.** See §2. |
| Close statutory deletes, payment recording, C550 day attendance, Control | **Already closed:** none of them is in the agent catalog. Slice 2 also closes every route that sends a message, makes a login or token, or deletes a statutory record (§3). |
| `[CHILD]` name swap on the phone | **Agreed (Slice 3).** It matches D1. |
| "Student Daily Brain" from `misconception_tags` and `family.lab_drafts` | **Neither table exists.** Slice 3 builds the snapshot from tables that do exist (§5). |
| Parent-scoped MCP with the parent's own Pro assistant | **Agreed in principle, as Slice 4, with limits** (§6). A child's study data going to a consumer assistant needs care that a staff read does not. |

## 1. Slice 2 flow

1. The assistant calls `school_draft_change` with a title, a summary and 1 to 15 steps (catalog routes, ids as
   `ref_…`).
2. The server runs the steps as the person, in one transaction that is **always rolled back** (`checkPlan`,
   statement timeout 5 s). Nothing is kept, and no network call can leave that transaction (`agentTx`).
3. If every step worked and something would change, it saves a change request (`agent_requests`, status `ready`,
   channel `mcp`) with the diff hash.
4. The assistant gets back:
   - the exact before → after of every change, students as `[S…]` codes;
   - the approve link (`/app/ask/<request>`);
   - the request reference;
   - who must approve (tier 1: the person; tier 2: the principal).
5. A person opens the link in the School app, signed in, and approves. `goLive` runs the plan again and commits only
   if the hash still matches.
6. The assistant calls `school_change_status`, sees `live`, and carries on.

**Locks, in order:**
- The draft tool works only for a grant with the `draft` scope, while the platform's `mcp.drafts` switch is on (off
  by default), and only on routes open to assistants (§3).
- Only the draft check's transaction is read-write. Every other assistant transaction stays read only, as in Slice 1.
  The check always rolls back.
- The write guard refuses an assistant's write unless it runs inside that rolled-back draft check.
- The engine still refuses to make anything live for an assistant (`mayApprove`, `applyPlan`).
- Two triggers:
  - an assistant can save a change request only as `ready` and `mcp`;
  - an assistant can never make one live, discard it or undo it.

## 2. Clients (checked 2026-12-14)

- **Claude (Free, Pro, Max, Team, Enterprise):** `https://claude.ai/api/mcp/auth_callback`,
  `https://claude.com/api/mcp/auth_callback`. Reads and drafts both work.
- **ChatGPT:** the stable `https://chatgpt.com/connector_platform_oauth_redirect`. OpenAI gives this address only to
  servers that advertise `authorization_response_iss_parameter_supported` and return `iss`; ours do (Slice 1).
  - **Honest limit:** OpenAI's help centre says full MCP, including write actions, is a beta for Business,
    Enterprise and Edu plans. Third-party guides say Plus and Pro get read and fetch only. So on ChatGPT Pro the read
    tools work and the draft tool may not be offered. We cannot change that.
  - The read tools carry `readOnlyHint: true`. The draft tool does not, because it saves a request.
- **Gemini CLI:** a loopback callback, `http://localhost:<port>/oauth/callback` or `127.0.0.1`
  (RFC 8252 §7.3).
  - **Challenge:** a loopback address cannot prove which program is asking. Any program on the principal's
    computer could register under any name.
  - So loopback clients are refused unless the platform's `mcp.loopback` switch is on (off by default).
  - The consent page then says the name is not checked.
  - Every change still needs approval in the School app.
- **Gemini web or app (custom MCP):** no stable callback address is published, and public reports show its OAuth
  flow failing. Not built until Google documents one.

## 3. Routes an assistant may draft

All catalog write routes except:
- **anything that sends or reaches people:** message retry, tell-parents, staff invitations and resends, staff
  logins, recovery;
- **identity:** QR tokens, guardian verification, certificates, exam outputs;
- **statutory records:** compliance disclosure, qualifications, retention and Form 6;
- **files:** the master sheet;
- **removing a guardian from a student.**

Payment recording, day attendance (C550) and Control were never in the catalog.

## 4. Size and risk

Database (two triggers, three columns, one switch), auth (a new scope) and the agent's write path: medium
`/code-review` plus `/security-review`. The TEST migration waits for Control prep, as Slices 0 and 1 do.

## 5. Slice 3 — TopperRoot daily snapshot (planned, not built)

- **The `[CHILD]` swap:**
  - The tutor's prompt tells the model to write `[CHILD]`.
  - The app replaces it with the child's first name on the phone, just before it shows or speaks the text.
    `@capacitor-community/text-to-speech` 6.1.0 is already installed.
  - The server never sends the name.
  - A server check refuses a model answer that contains the child's name or another student's name.
- **The snapshot, built from tables that exist:**
  - class, board and language (the child's profile);
  - today's topics from `syllabus_progress` (`topic`, `date`, `class_id`);
  - days absent from attendance, matched to the topics taught on those days;
  - pending homework;
  - published syllabus passages.
  - Weak topics come from quiz and exam marks by topic. `misconception_tags` does not exist; adding it is a separate
    decision.
- **Reuse:**
  - An answer a child got is kept in their own history to replay and hear again at no cost.
  - It enters the shared library only through the review gate of Slice 0. `family.lab_drafts` does not exist; the
    history uses the existing tutor chat tables.

## 6. Slice 4 — Parent MCP (planned, not built; needs the founder's yes on the limits)

- **Who can connect:** an adult parent with the authenticator connects their own assistant for their own child
  only.
- **Reads:** the Slice 3 snapshot, with no name, no school name and no dates of birth.
- **Writes:** drafts only — a revision plan, or a practice card. The deterministic checkers check each draft, and
  the parent approves it in the Family app before the child sees it.
- **Limits:**
  - one child per grant;
  - 30-day grants;
  - off by default for every school.
  - The consent page tells the parent that a consumer assistant may keep what it reads under its own terms.
- **Why the limits:** India's DPDP Act asks for verifiable parental consent before a child's data is processed. The
  parent's own connection is that consent, but what leaves stays at the minimum the lesson needs.
