# 50 — The child's learning side: audit, coverage, design and slice plan

**Who / for whom / what:** the build lead (Claude Code), for the founder's reviewer and Noor. This document answers the
reviewer's brief on TopperRoot, the content library and MCP. It contains the audit, the coverage report, where we
disagree, the storage design and the slice plan. **How to work:** the agreed rules in the brief are not reopened.
This is a document, not a PR. No code changes until slice 2 is agreed. It was read against `main` at 8eaf0450
(PRs up to #520) and the TEST database (`unodnyyfqhxrbusbkite`) on 2026-12-15. Production was not read.

> **Correction, 2026-12-16 (build lead).** This audit missed the chapter reader. Since 9 November, `main` has served a
> library of its own: **13 books, 189 chapters** (Classes 1, 2, 3 and 10) in English and Hindi, as files in
> `reader/content/` with labs from `labs/defs/`, approved by the PR that merges them (C491) and read by signed-in
> families only. Class 10 Science chapter 9 is there in full: 9 topics, 8 check items each, a 20-item chapter test.
> So the library is **not** empty, and its format is the reader's (`reader/CONTRACT.md`). The founder agreed on
> 2026-12-16: **no new library table** (no `content.lessons`), one format, and a **library link** instead (§1a). The
> uncommitted lesson-format-v2 files and "topic packs" on the founder's machine predate the reader and are not brought
> in (kept in a backup). Sections 0, 1.2, 3.1, 4 and 5 below are corrected in place; the storage zones are in
> `docs/53_CONTENT_STORAGE_PLAN.md`.

---

## 0. In one paragraph (for Noor)

The app can already teach from a checked library, and it already keeps every AI-made answer for review. **The library
is the chapter reader's books** (189 chapters, Classes 1, 2, 3 and 10; see the correction above). What was missing is the
link from that library to the rest of the app: the server did not know a child's answers in the reader, and the coach
could not count reader topics as approved (§1a). For topics outside those books, on TEST 0 cards are checked. Since Slice 0 (C610), a child who asks
about a topic that has no checked lesson and no book text gets "no lesson yet". **We also do not record that the child
asked**, so we cannot tell which topics to make first. The first job is therefore to count what children ask for
(names and words are never kept), then fill the library topic by topic, with a person approving each one. MCP is not in
TopperRoot because it was built only for school staff. The parent version is agreed (C615) but not built.

---

## 1. Audit: the reviewer's reading, checked

### 1.1 "Exists": confirmed, with corrections

| Reviewer's claim | Finding | Evidence |
|---|---|---|
| `content.chapter_contents` with versions, the guard trigger, reviewer and publisher required | **Right.** It also enforces one published version per chapter, and that a reviewed version is published exactly as reviewed. | `supabase/migrations/20261027211132_s3_content_studio.sql:47-118` |
| 28 block types | **29** (`board` … `worked_example`, including `model_3d`, `slider`, `fraction_model`, `mind_map`, `chapter_test`). | `src/lib/family/blocks.ts` |
| 3D path | **Right**, and more than a viewer: a model catalog drawn from Sketchfab, NASA, Smithsonian 3D and Poly Pizza, with the source kept per model. `public/models` is 2.1 MB. | `src/lib/family/models/catalog.ts`, `src/lib/family/visuals/model-*.ts`, `src/components/family/blocks/Model3dPic.tsx` |
| Animated SVGs | **Right**: 15 animations, 68 KB in all. | `public/anim/index.json` |
| `content.image_picks` with a licence | **Right.** 5 rows on TEST. | `20261030120131_w9_c_image_picks.sql` |
| Tutor, memory, voice, Slice 0, staff MCP and its connect screens | **Right.** | `src/lib/family/resolver.ts`, `voice-out.ts`, `src/components/mcp/*` |
| **Missed: the library-first path already exists.** | `content.responses` is a topic-level card store keyed by board, class, subject, topic key, language and style. It already records provenance (`provider`, `model`, `prompt_version`, `schema_version`, `prepared_by`), a status of `ai_made` or `checked` (with `checked_by` and `checked_at`), and an `asks` counter. The resolver serves a checked card before any model is called. Every complete AI answer is saved as `ai_made` for Control's queue, most-asked first. | `resolver.ts:178-200` (`libraryEvents`), `resolver.ts:928-940`, `content.count_waiting_ask` (Slice 0) |
| **Missed: 2,438 approved simulations with licences** | PhET 1,646, OLabs 675, VLabs 67, NASA Eyes 50, each mapped to class, subject, chapter and topic. | `content.curated_topic_sims`, `20261116150000_curated_topic_sims.sql` |
| **Missed: the chapter reader is the library** (corrected 2026-12-16) | `reader/content/` holds 13 books, 189 chapters, approved by PR (C491); `labs/` is committed. The founder's machine still holds older, uncommitted work (lesson format v2: `lesson.ts`, `lessons.mjs`, 3 topics of chapter 9; and "topic packs"), on a branch from before 9 November. It is superseded by the reader and not brought in. | `reader/CONTRACT.md`, `reader/content/books.json`, C491 |

### 1.2 "Not found": confirmed, with corrections

| Reviewer's claim | Finding |
|---|---|
| No term, misconception or activity banks; no `content/diagrams` | **Right.** `misconception` appears only in prompts and tutor context, not as data. |
| No provenance on a version | **Half right.** `chapter_contents` has none. `content.responses` has provider, model and prompt version, but **no input hash** and no record of the sources used. |
| No stored validation results; no history of review decisions | **Right.** Only the last `checked_by` and `checked_at` survive. |
| No rule that the reviewer differs from the author | **Right.** Today the founder prepares (C313) and checks, so the rule would block every review. It needs the logged override the reviewer suggested. |
| No asset registry beyond images | **Right in the database.** The 3D catalog and the animations are registries in code (with sources). They are not rows, so they have no review status. |
| No audio narration | **Partly wrong.** The phone already speaks approved text (`voice-out.ts`), so no stored audio is needed. Quality of the Hindi voice on low-cost phones is not measured. |
| No drag-and-drop | **Right** for lessons. It exists only in Draw. |
| No parent MCP; no `family.lab_drafts` | **Right.** The parent MCP is Slice 4 (C615). Lab drafts wait on GAP 1. |
| No misconception tags | **Right.** |
| **Missed: no record of unmet demand** | Since Slice 0, a topic with no checked card and no book text is refused before any model call. No `ai_made` row is made, so the ask is counted nowhere. **All 28 waiting cards on TEST have `asks = 0`.** "Rank by how often children ask" cannot be done today. |
| **Missed: stores overlap** | `reader/content` (the library, live), `content.responses` (topic cards, live), `content.chapter_contents` (owner and studio chapters, 0 rows). No `content.lessons` is added (§3.1). |

### 1.3 Open decisions, checked

- **GAP 1, retention of a child's private drafts:** still open (`docs/49` line 138). Nothing in this plan stores
  child-made drafts, so it does not block slices 1 to 5.
- **NCERT rights:** E11 is right: CC BY-NC-ND, so no commercial reuse and no adaptation. 12 §2 and §7 already require
  every word of a lesson to be our own, with only chapter and topic titles following the official list. That lowers the
  risk. **Each library version must record its sources and its rights basis** (slice 3). The founder's lawyer has since
  advised, verbally, that building the product and mapping the syllabus raises no legal issue (C632); that advice does
  not cover copying textbook wording, so nothing is copied.
- **Photos on the school assistant (`src/lib/agent/photos.ts`):** confirmed. Photos are not stored or logged, but a
  photo reaches the model as it is. **Same-name students (`src/lib/mcp/refs.ts:48`):** confirmed. The token is a keyed
  hash of the *name*, so two "Aman Kumar" in one school read as one `[S…]`, and an assistant could merge their records
  in a draft. Fix: key the token on the student id. Both are scheduled as slice 7.

---

## 2. Coverage report (TEST, 2026-12-15)

To re-run: `scripts/content/coverage.sql` (read only).

| Measure | Count |
|---|---|
| Published syllabi (board × class × subject) | 107 (CBSE 67, Classes 1–12; CISCE 40, Classes 9–12) |
| Chapters in those syllabi | 1,286 |
| Topics in those syllabi | 2,357 |
| Syllabi with chapters but **no topics** | 48 (CBSE 34, CISCE 14), mostly languages and Classes 11–12 |
| Syllabi with **no chapters** | 5 (CBSE 11 and 12 Chemistry and Hindi, CISCE 12 Chemistry) |
| **Topics with a checked card** | **0** |
| AI-made cards waiting for review | 28, all CBSE Class 6 Science (14 topics), Workers AI Llama 4 Scout |
| Published chapters (`chapter_contents`) | **0** |
| Approved simulations | 2,438 |
| Video picks / image picks | 74 / 5 |
| Recorded asks | **0**: demand is not captured (§1.2) |

**What a child sees today, on TEST:** the syllabus, simulations, videos, the tutor grounded in their own book or an
attached file, and "no lesson yet" for every other topic question. Ranking by demand must wait for slice 2's counter.
Until then, the work order is the one the founder already chose: Class 10 Science (12 §10.2). (Corrected: the reader
already serves Class 10 Science chapters 1–13, and these counts are of the database only.)

### 1a. The library link (2026-12-16)

What joins the reader's books to the rest of the Family app, with no new table:
- A reader topic is keyed `<chapter key>.<topic id>` (`u.c10.science.jesc1.ch09.t01`), a key `family.attempts`,
  `family.topic_progress` and `family.revisits` already accept.
- A finished topic check in the reader is posted to the app (`checked`, numbers only), and `POST /api/family/book/check`
  scores it **from the chapter file** and keeps each answer as a checked answer: progress, mastery and returns move as
  for every other checked answer (`src/lib/family/reader-library.ts`).
- The coach (docs/51 C1) counts every topic of the child's books as approved content, sees a weak reader topic as
  weak, and takes "the book's next topic" from the reader's order.
- A reader topic's check items are approved items: the wrap-up (docs/51 C3) draws from them.

Known gaps: progress pages list topics by catalog title, so reader topics do not appear there yet; the CBSE catalog has
no chapters for Class 10 Science "Natural Phenomena" and "Electricity", so chapters 9–11 have no catalog link
(`book.json`); written answers stay on the phone.

---

## 3. Design: storage and how a lesson is put together

### 3.1 One library, not three

| Store | Role from now |
|---|---|
| **`reader/content`** (corrected 2026-12-16) | **The library.** One JSON file per chapter in the reader's format (`reader/CONTRACT.md`), English and Hindi, approved by the PR that merges it (C491). Moves out of the repository only on the trigger in docs/53. |
| ~~`content.lessons`, `content.lesson_items`~~ | **Not built** (founder, 2026-12-16): they would be a second store beside the reader. |
| `content.responses` | **The factory's inbox.** AI-made cards, as today. A reviewer promotes one into a lesson draft and it is never served directly again. Cards already checked are served until their topic has a published lesson. |
| `content.chapter_contents` | **Owner content only:** a parent's upload and school studio chapters. A database check makes a row with `owner_account_id` or `source = 'parent_upload'` impossible to copy into `content.lessons` (the reviewer's point). |
| `content.syllabus_versions`, `chapters`, `topics` | Board and school syllabi. A mapping table links their topic keys to universal keys (12 §8 phase 5). One lesson serves CBSE, CISCE and state boards. |

**Rejected:** (a) `chapter_contents` as the library: it works per chapter, while children ask per topic, and reuse
across boards needs topic keys. (b) `content.responses` as the library: it is keyed by board, style and prompt
version, so the same topic would be stored many times, and it holds model output, not reviewed lessons. (c) Files in
git as the served library: git is fine for authoring, but serving would then need a deploy for every approval, and
review would happen outside Control.

### 3.2 The recipe

**Agreed with the reviewer, with one simplification:** the topic lesson *is* the recipe. Its steps are an ordered list.
Each step is either our text (with checks) or a reference to a registered piece:

`{piece: 'interactive', key: 'ray-through-glass', params: {...}}` · `{piece: 'sim', id}` · `{piece: 'asset', id}` ·
`{piece: 'lab', id}` · `{piece: 'anim', key}`

A chapter file lists its topic keys in order. Our components draw everything, and a key that is not registered fails
validation. No model output runs as code.

### 3.3 Assets

- **Registry:** `content.assets` with content hash (sha-256), kind (`image`, `glb`, `svg`, `anim`, `audio`), licence,
  source URL, author or generator, dimensions, byte size, alt text in English and Hindi, review status and reviewer.
  The existing 3D catalog, animations and `image_picks` are copied in once.
- **Bytes:** in **Supabase Storage**, which the project already uses for the `documents` bucket, under a public
  `library` bucket whose paths are content hashes (immutable, cached forever). Only published assets are referenced.
- **Rejected for now:** Cloudflare R2. It has no egress fees, but it would be a new store with new keys and new
  operations. The hash paths make a later move a change of base URL only; we move if Storage egress cost shows up.
- **Low-end phones:** SVG first, WebP up to 60 KB, GLB compressed with meshopt and kept under 1 MB, loaded on tap with a
  2D fallback. The offline packs carry text and SVG only.

### 3.4 Rich-media ranking

**Agreed with the reviewer's order.** Two notes:
- Tier 2 adds the 2,438 licensed simulations we already hold. They are the cheapest richness we have.
- Tier 5: narration is on-device voice reading approved text. We measure the Hindi voice on a low-cost phone before
  promising it.

**Authoring tools (candidates, authoring only, none in the child's app):** Remotion is source-available and needs a
paid company licence above a small team size, so it is **rejected** under "no paid licences". Blender (GPL; its output
is ours) and glTF-Transform (MIT, for compressing GLB) are **kept** for 3D. Lottie or any JS animation runtime is
**not needed**: our SVG animations already do this job with no runtime. Blender MCP: each build must have its licence
checked before use; until then, not used. Every licence is checked again in the slice that first uses the tool.

### 3.5 Answering the child: library first

As the reviewer drew it, with what exists marked:
1. Context from the server: exists (`children.ts`, Daily Brain C614).
2. Published lesson, else a checked card: the card path exists. The lesson path is slice 4.
3. Else answer only from book or published passages: exists (Slice 0).
4. Else refuse **and count the ask**: the refusal exists. **The count is slice 2.**
5. The factory makes the lesson, a person approves it, the next child gets it at once: slices 3–5.

### 3.6 MCP and TopperRoot

**Why it is not visible:**
- The OAuth bridge, grants and consent are built for school staff (`mcp_grants` keyed by school and person; consent
  only for the principal and office (D2), or teachers under C613).
- A family signs in with a separate identity (`family.accounts`, role `family_app`), which has no OAuth path.
- The connect screens are mounted only at `/app/account`.

So this is not a bug: the parent MCP is Slice 4 and has not been built.

**The child never sees MCP: agreed.** On "available by default for everyone, school-connected or not", my design is:
- **The parent card shows for every family account**, whether or not the child's school uses SchoolingRoot. It sits in
  `/family/parent`, reuses `ConnectWizard` and `ConsentCard`, and keeps every C615 limit: an adult parent with the
  authenticator, one child per grant, 30 days, `[CHILD]` in place of names, writes only as drafts the parent approves.
- **"By default" means the card is shown, not that a connection is made.** A connection always needs the parent's own
  consent (DPDP verifiable consent). The platform switch is on in TEST, and on in production after the first proof.
- **New, for families with no school link:** the parent's assistant may also read the published library for the
  child's class (`library_find`, `library_read`). This carries no personal data, and it gives non-school families real
  value. The library is **not** offered without sign-in, so it cannot be scraped and the moat is not given away.
- Content editors connect from Control → Content on their own grant kind (D7). That is slice 8, after the parent card.

---

## 4. Where I disagree with the reviewer, and why

1. **Library-first is mostly built.** Proof: `libraryEvents`, `content.responses` provenance, `count_waiting_ask`. The
   real gap is that the library is **empty**, not that the path is missing.
2. **Unmet demand must come first.** Since Slice 0 a refused ask is counted nowhere (all 28 rows have `asks = 0`), so a
   coverage report "ranked by how often children ask" cannot be produced until a counter exists.
3. **No new table** (corrected 2026-12-16). The library is the reader's files; the reviewer's hardening (provenance,
   sources, reviewer ≠ author) is applied to how a chapter PR is reviewed, until the docs/53 trigger moves the library.
4. **No banks before lessons.** A misconception key on each wrong option, from a small reviewed list, gives the tags
   the tutor needs (§5 of the brief). Term and activity banks come later, only if lessons show they repeat.
5. **Validation results as rows: agreed. Reviewer ≠ author: agreed, with a logged founder override** until a second
   reviewer exists (12 §10.3).
6. **"Licensed 3D pipeline not found"** is partly wrong: the catalog records sources and licences in code. What is
   missing is a database registry with review status (§3.3).
7. **Remotion fails "no paid licences"** for a growing company (§3.4).

Everything else in the brief (the five tiers, the never-from-the-phone context, no auto-publish, the moat in §8) I agree
with.

---

## 5. Slice plan

One PR per slice. Database slices get `/code-review` (medium) and `/security-review`. Migrations go to TEST only
(production cutover is deferred, docs/18 §0).

| # | Slice | Files | Tests | Done when |
|---|---|---|---|---|
| 1 | **This audit and coverage report** | `docs/50_…`, `scripts/content/coverage.sql` | the SQL runs on TEST | the reviewer agrees the design |
| 2 | **Unmet-demand counter** | migration: `content.topic_asks` (board, class, subject, topic key, language, day, count), with no child id, no words and no account; a security-definer increment granted to `family_app`; the resolver calls it on `noLesson`; `coverage.sql` reads it | a refusal adds 1; the row has no child columns (a column-list test); RLS: a family cannot read it; Control can | TEST shows asks per topic after a test child asks |
| 3 | ~~**Library migration**~~ (dropped 2026-12-16: the reader is the library) | `content.lessons`, `lesson_items`, `lesson_checks` (validation results as rows), `lesson_reviews` (every decision), `content.assets`; provenance (provider, model, prompt version, input sha-256, sources, rights basis); guard trigger; reviewer ≠ author unless an override row is logged; parent-upload never promotable | published never changes; draft and in_review unreadable by `family_app`; override is logged; promotion from `chapter_contents` with an owner fails | the migration applies on TEST with all guard tests passing |
| 4 | **One chapter end to end** (done as the library link, §1a, for chapter 9 already in the reader) | commit `lesson.ts` and `lessons.mjs` from the founder's machine, after review; import Class 10 Science chapter 9; Control → Content preview showing content, sources and check results together; the resolver reads published lessons first | import refuses a failing file; the preview lists checks; a child at 360 px gets the lesson and its check offline | the founder approves chapter 9 in Control and a test child sees it |
| 5 | **Interactive registry** | `src/components/family/interactive/` (uncommitted pieces), key + params schema, 2D fallback | an unknown key fails validation; reduced motion is respected | 3 pieces used in chapter 9 |
| 6 | **Parent MCP card (Slice 4, C615)** | family OAuth grant kind, `/family/parent` card, `snapshot` and `library_*` tools | one child per grant, 30-day expiry, `[CHILD]` only, no child words, drafts need the parent's approval | a parent connects Claude on TEST and reads the child's plan |
| 7 | **Two school-assistant fixes** | `refs.ts`: token keyed on the student id; `photos.ts`: blur faces before the model, or refuse photos with faces | two same-name students give two tokens; a photo with a face is not sent as it is | tests pass |
| 8 | **Content-editor MCP** (D7) | Control grant kind; `lesson_propose` writes drafts only | a proposal never publishes; a repeat is idempotent (input hash) | an editor's assistant files one draft |

Analytics and overlays later, only when a school asks.

---

## 6. Founder decisions (Noor, 2026-12-15)

1. **The four choices in 12 §10: agreed as recommended** (C631). First batch: Class 10 Science chapters 1 and 9.
2. **Legal (C632):** the founder's lawyer advised, verbally, that NetCyberAI may build an educational product and map
   the syllabus used across schools, with no legal issue. No slice waits on it. Our own wording and recorded sources
   remain ordinary practice; textbook wording is never copied.
3. **The MCP shape in §3.6: agreed** (C633).
4. **GAP 1 (retention)** stays open; nothing here needs it yet.

Slice 2 (unmet demand) is C634.
