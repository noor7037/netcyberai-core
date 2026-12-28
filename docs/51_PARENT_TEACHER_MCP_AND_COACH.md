# 51 — Parent and teacher assistants (MCP), and the learning coach

**Who / for whom / what:** the build lead (Claude Code), for Noor and his reviewer. This is the plan for brief parts B
(MCP for parents and teachers) and C (a proactive coach in the child's tutor): the order, where I disagree, what data
exists, and the first slice. **How to work:** one PR per slice. The library (docs/50) and MCP work are never bundled.
Database, auth and personal-data slices get `/code-review` (medium) and `/security-review`. Migrations go to TEST
only. Read against `main` at 8eaf0450 and TEST on 2026-12-16.

---

## 1. Facts that shape the plan

1. **TeacherRoot is a role in the school app, not a separate app** (C601: same installed app and manifest, chosen by
   role). **The teacher MCP is already built** (C613): read plus drafts, strictly within the teacher's own classes,
   proved by a test that runs every teacher route against a second class. What remains for teachers is breadth (§4)
   and C550 (§5).
2. **The staff catalog is generated, not hand-written:** `scripts/gen_agent_catalog.py` writes
   `src/lib/agent/catalog.generated.ts` from the school-app routes, with a deny list and its reasons (C546, C550). The
   parent catalog will be generated the same way from `src/app/api/family/**` (92 routes: 31 GET, 69 POST, 4 PATCH,
   1 PUT, 10 DELETE).
3. **Families have no authenticator.** A family account signs in with an emailed code. The parent area is guarded by a
   six-digit parent PIN (scrypt and pepper, back-off after 5 tries, reset by email). C615 said "with the authenticator";
   see §3.2.
4. **Voice and chat do not share the child's context today.** The Daily Brain (C614) reaches the chat tutor
   (`resolver.ts` `withBrain`) but not the voice call (`call.ts`). That is a real gap, and coach slice C1 fixes it.
5. **The end-of-session quiz is written by AI and shown to the child unreviewed** (`src/lib/family/quiz.ts`, W16-B1:
   the model writes items from the session, the block checker accepts them, the child plays them). This conflicts with
   the agreed rule "nothing a model writes reaches a child until a person approves the exact version". See §3.6.
6. **The library has no approved content yet** (docs/50 §2: 0 checked topics). A coach that may suggest only topics
   with approved content will have little to suggest until library slices 3–4 land. This sets the order.

---

## 2. Order, and why

| # | Slice | Why here |
|---|---|---|
| A | C632 rewritten (in #522) | Done, 2026-12-16. |
| **P1** | **Parent connection (read).** Family OAuth grant kind, the parent card, consent, a separate MCP endpoint, and the child snapshot. | The founder's headline. Independent of the library. Security-critical, so it goes first while the reviewer is engaged. |
| C1 | **Coach core.** One context pack for chat *and* voice, and a next-step picker in code. No UI. | Fixes voice/chat parity now. Pure, testable code, and everything in C2–C4 builds on it. |
| L3 | Library migration (docs/50 slice 3) | The coach and the wrap-up need approved content to pick from. |
| P2 | **Parent catalog (read)**, generated from family GET routes | Breadth for parents, following the app. |
| L4 | First chapter end to end (Class 10 Science chapter 9) | Gives the coach real content. |
| P3 | **Parent drafts:** create, update, delete and clear as drafts approved with one tap; undo | The write side. It needs the draft table and approval screen, so it comes after the read side is proven. |
| C2 | **Coach offers** in chat and voice, with caps, the parent's switch, and "your parent suggested" | Needs C1, and content from L4. |
| C3 | **Wrap-up** from approved items only (with the §3.6 change) | Needs L4's items. |
| T1 | **Teacher breadth audit and C550 alternative** | Mostly built; needs the founder's decision in §5. |
| C4 | English link; teacher focus topics for a class | After C2. |

**Why P1 before the library migration (L3):** P1 does not need content, and a parent can use it on day one: the
child's plan, progress and school day already exist. L3 waits on nothing either, but its value shows only in L4. The
two touch different tables, so they never collide.

---

## 3. Where I disagree, and why

1. **The coach's words come from templates, not a model.** The brief has the picker in code and the model phrasing
   the offer. I would use fixed, reviewed sentences in Hindi and English with slots (the topic title, the reason), and
   no model call:
   - instant on a low-cost phone, at no cost;
   - nothing to safety-check;
   - voice and chat say exactly the same thing, which is testable;
   - the wording can be reviewed once and never drifts.

   A model phrase can come later if templates feel flat, through the cleared provider and the safety check.
2. **Parent consent step: the parent PIN, not an authenticator.** Families have no authenticator (§1.3). Adding one
   for every parent adds friction and support load. The PIN already guards consents and account deletion. Consent will
   need a signed-in family session **and** the PIN entered fresh on the consent screen (not a remembered parent
   session), plus a confirmation email after each new connection. This changes C615's wording, so it needs the
   founder's yes.
3. **Soft deletes with an undo window: only where a route already supports undo.** Adding soft delete to every family
   table is a large migration across many slices. The real guard is that **no delete or clear runs without the
   parent's one-tap approval in the app**, on a preview of exactly what goes. Where a delete cannot be undone, the
   preview says so plainly.
4. **The parent catalog denies more than school routes do.** These are never offered:
   - The child's AI routes (understand, tutor, voice, prepare, check, word-help, quiz making). They spend the child's
     daily AI budget, and a parent's assistant should not talk to the child's tutor.
   - Sign-in, PIN, link codes, child-phone pairing and Focus Lock devices (account security).
   - Consent and account deletion. Erasure is started only as a request the parent finishes in the app with a fresh PIN
     (brief B3).
   - Push subscriptions; file uploads and downloads.

   Each reason is written in the generator, as C550 does for school routes.
5. **One child per grant stays (C615).** A parent with two children connects twice. Brief B7 says "a parent sees only
   their own children"; one child per grant is narrower, and it limits what one leaked token exposes.
6. **The AI-written session quiz (§1.5) should stop being served to children** until its items come from the
   approved library (C3). Until then, the end of a session offers only the revisit card the app already schedules. This
   removes a visible feature, so it is the founder's decision. My recommendation is yes, in slice C1.
7. **"Weak topic" means our own data, never a label.** Weak means low recent correctness in `family.topic_progress` and
   `family.attempts`, or the school's weak subject (Daily Brain). The child never sees "weak". Templates say "let's make
   this one stronger".
8. **An independent security test before launch** is agreed. It needs a paid tester, which is a founder action (§7).

---

## 4. Teachers

- The teacher grant (C613) already covers the teacher's role within their own classes, read and draft.
- T1 runs the generator's list against every route a teacher can call in the app and reports any gap. A gap is opened
  only if it is not on the C550 or C612 closed lists.
- Teacher focus topics for a class (brief C6) come in C4, as a draft the teacher approves.

## 5. C550: a proposal for the founder

C550 keeps "marking a day's attendance" and "marking answer sheets" closed to assistants, because they are the
teacher's own record of what happened. **Proposal (attendance only):**
- The assistant may prepare the day's sheet as a draft, with a reason for every absent mark.
- The teacher opens it in the app, sees the **whole roster** (not just the changes), and confirms with one tap.
- Every confirmation is logged as the teacher's own act.
- A sheet left unconfirmed by the end of the day is discarded.
- Answer-sheet marking stays closed.

Risk: a teacher approves without looking. The full-roster screen and the per-absence reason make that harder, but not
impossible. **Founder decides. Until then, C550 stays closed.**

---

## 6. Part C: what data exists

| Brief item | Exists? | Where |
|---|---|---|
| Class, board, language, band | Yes | `family.children`, `children.ts` |
| Today's chapter and topic | Yes, per request | resolver `line`; Study page scope |
| Recent practice results | Yes | `family.attempts` (per item, correct, hint used, day) |
| Weak topics | Derivable | `family.topic_progress` (answered, correct, mastered on); a weakness rule is new code (C1) |
| What the school taught or assigned | Yes, with consent | Daily Brain `SchoolStudyBrain` (today's topics, topics missed while absent, last week's, weak subject) |
| Parent focus list | **Yes, already** | `family.study_priorities` (up to 5: subject, topic, skill), C614 |
| Teacher focus list | **No** | new, C4 |
| English level | Yes | `family.english_enrolments` (track, placed unit, weekly goal) |
| Upcoming tests or homework | Partly | school homework and exams via the school link; family `chapter_tests`; due revisits in `family.revisits` |
| Spaced revision | Yes | `family.revisits` (step, due on) |
| Home plan | Yes | `family.home_plans`, `plan_days` |
| Offer caps per session and day | **No** | new: a small counter per child and day (C2) |
| Coach on/off, "tell the child" | **No** | two keys in `family.child_settings.settings` (no migration) |
| Approved content per topic | Partly | checked `content.responses` (0 today); `content.lessons` after L3 |

The model always sees `[CHILD]` and codes, never a name (Daily Brain rules, name-token.ts).

---

## 7. Founder decisions needed

1. **Parent consent by PIN instead of an authenticator** (§3.2). Recommended: yes.
2. **Stop serving the AI-written session quiz** until it uses approved items (§3.6). Recommended: yes.
3. **C550 attendance proposal** (§5). No recommendation: it is a judgement about teachers.
4. **Coach wording from reviewed templates, not a model** (§3.1). Recommended: yes.
5. **An independent security test** before parent MCP launches in production: a paid tester, chosen by the founder.

---

## 8. Slice P1: parent connection (read). Files and tests

| Part | Files |
|---|---|
| Migration | `family.mcp_grants` (account, child, client, scope `read`, 30-day expiry, revocation), `family.mcp_auth_codes`, `family.mcp_refresh_tokens`. RLS forced; the server role only; nothing for `family_app`. |
| OAuth | `src/lib/mcp/oauth.ts` gains an audience (`school` or `family`) chosen by the RFC 8707 `resource`. A family token's audience is `/api/family/mcp`, so it is refused on `/api/mcp`, and the reverse. |
| Consent | `src/app/family/oauth/authorize/page.tsx` and `src/app/api/family/oauth/consent/route.ts`: a signed-in family, a fresh PIN, one child chosen, the "your assistant may keep this conversation" notice in Hindi and English, and a confirmation email. |
| Endpoint | `src/app/api/family/mcp/route.ts`, `src/lib/mcp/family-server.ts` (the child's reads in `src/lib/family/assistant-read.ts`, inside the Family module's boundary): the same rate limits (per account), `mcp_family_calls` audit rows, and tools `context` (class, board, language, `[CHILD]`) and `child_snapshot` (plan, progress, revisits due, school day if consented; no names, no dates of birth). |
| Card | `/family/parent`: "Connect an AI assistant" with `ConnectWizard`, the list of connections, one-tap disconnect, and sample prompts. |
| Tests | `test/mcp/family.test.ts` (11 cases on the real routes and the harness database), plus the grant and RLS guards. Pictures: `docs/screenshots/p1-parent-mcp`. |

**Acceptance:**
- A family token is refused at `/api/mcp`, and a school token at `/api/family/mcp`.
- Consent fails without a fresh PIN, and fails for a child of another account.
- A grant reads only its own child.
- No first name appears in any tool answer (a test scans every answer for the child's name).
- Grants end at 30 days. A disconnect ends the grant at once.
- Rate limits and audit rows match staff behaviour.
- Screenshots of the card and consent at 390 and 1440 px.

---

## 9. The child's books (C666). What the connection could and could not do

| Need | Before | Now |
|---|---|---|
| Who the child is: class, board, language | `context` | same |
| The school's own book and its chapters | Missing | `syllabus` |
| Coming exam days, the school's chapter list | Missing | `syllabus`, with the parent's yes to `school_link` |
| Learning objectives, a lesson in full | Missing | `chapter` |
| Questions by kind (multiple choice, short, long, case, assertion and reason) | Missing | `questions`, without answers |
| Checked answers with reasons, model answers with marking points | Missing | `answers` |
| Progress in a chapter | Overall only | `chapter_progress`, and book topics have titles in `child_snapshot` |
| Saving practice done in the outside assistant | Missing | Still missing, by decision: the connection reads only |

**Files:** `src/lib/family/assistant-curriculum.ts` (the reads), `src/lib/mcp/family-server.ts` (the tools), the packed
chapters for the route in `next.config.js`. **Tests:** `test/mcp/family-curriculum.test.ts`.

**Gap in the content:** the books of Classes 1 to 5 have multiple-choice questions only; short questions start at Class 6
and long ones at Class 9.
