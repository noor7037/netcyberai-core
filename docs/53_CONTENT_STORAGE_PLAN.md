# 53 — Content storage plan: four zones

**Who / for whom / what:** the build lead (Claude Code), for Noor and the supervisor, 2026-12-16. Where each kind of
content lives, when large media moves to Cloudflare R2, and the trigger for moving published content out of the
repository. **How to work:** the founder's four zones (his message of 2026-12-16) and "no new library table"
(docs/50 §1a) are the frame; where I disagree, it says so in §5. Measured on `main` at the library-link branch.

---

## 1. In short (for Noor)

| Zone | What it holds | Where | Who can see it |
|---|---|---|---|
| **1. Vault** | Private sources (textbook PDFs, scans, their extracted text) and offline copies of the work | Google Drive, a folder only the founder owns | The founder |
| **2. Proposal inbox** | Drafts waiting for a person: chapters, images, AI-made tutor cards | Draft pull requests (chapters, images); `content.responses` with status not `checked` (tutor cards) | The team; never children |
| **3. Published library** | What children read: the chapter reader's books, labs and their pictures | `reader/content/`, `labs/` in the repository, approved by merging the PR (C491) | Signed-in families |
| **4. Delivery** | The same files, sent to the phone | Today: the app on Vercel (`/family/learn/...`). Later: R2 for large media (§3) | Signed-in families |

Nothing moves between zones without a person: a source becomes a draft by someone's work, a draft becomes published
by a merged PR, and published becomes delivered by the deploy.

## 2. What is where today (measured)

| Thing | Size | Zone |
|---|---|---|
| Chapter files (`reader/content`, 189 chapters, JSON) | 34 MB | 3 |
| Lab definitions (`labs/defs`) | 47 MB | 3 |
| Lab pictures (`labs/assets`) | 32 MB | 3 |
| Lab templates and index | 9 MB | 3 |
| The reader pages' server bundle (all of the above) | **about 122 MB** of Vercel's 250 MB limit per function | 4 |
| Repository history (`.git`) | 456 MB | — |
| Downloaded textbook PDFs and their text (`labs/.work`, on the founder's machine) | 4.7 GB | 1 (not yet moved; backed up on 2026-12-16) |

Child data (accounts, answers, progress, chats) is not content and is in none of these zones: it stays in the database
only, under its own rules.

## 3. Cloudflare R2: only when large media arrives

R2 is added the first time any of these is about to be published:
- a video or an audio file of any size;
- a single picture or model over 5 MB;
- a new class's lab pictures that would push the bundle past the trigger in §4.

Until then, no R2 account, bucket or code. When it arrives:
- The file is still proposed and approved in a PR. The PR carries the file's SHA-256 and size in the chapter or lab
  JSON; the deploy uploads the approved bytes to R2. A file in R2 whose hash is not in a merged JSON is never served.
- **Private bucket.** The phone gets a link that expires within minutes, made by the app after it checks the family's
  session (or a Worker doing the same check). No public bucket: the books are for signed-in families, and NCERT's
  licence (CC BY-NC-ND) does not allow us to republish openly.

## 4. The trigger for moving published content out of the repository

Published chapters and labs leave the repository when **any one** of these is true:

1. **The reader's server bundle passes 175 MB** (70% of Vercel's 250 MB limit; today about 122 MB). This is the one
   most likely to come first: about one full book of chapters and its labs adds 10–20 MB, so roughly three to five
   more books.
2. **The repository history passes 2 GB** (today 456 MB).
3. **Content PRs pass 10 a day for a week**: each is a deploy, and Vercel's 100 deploys a day are shared with code.
4. **Someone who does not use GitHub must publish.** Then approval moves to Control (reviewer ≠ author, two people),
   which is a decision for Noor, not an automatic step.

What "out of the repository" means: the same JSON files, built and checked from the repository, are uploaded to R2 at
deploy, and the app reads them from there. Triggers 1–3 change only where the files sit; **approval stays a merged PR**
and no library table is added. Only trigger 4 changes how content is approved.

## 5. Where I disagree

1. **Drive is the vault for sources, not for backups of the product.** Database backups stay with the database
   provider (Supabase's own backups), because they hold children's data and a Drive folder is one Google login with no
   audit and a share link away from public. Drive holds only sources and copies of our own work. Nothing in the build
   or the app reads from Drive.
2. **The proposal inbox is not a Drive folder.** A folder has no review state: an AI draft there looks the same as an
   approved one, and nothing stops an author approving their own. A draft PR (chapters, images) and `content.responses`
   (tutor cards, already with status and reviewer) have both. Image candidates under review can be listed in the PR.
3. **R2 is private, not a public CDN** (§3), and its files are pinned by hash to an approved PR. A public bucket would
   be simpler but would republish the books openly.
4. **The binding limit is Vercel's function size, not the repository.** Git copes with far more than we have; the reader
   bundle does not. That is why trigger 1 is first, and why moving out of the repository means R2 behind the same PR
   approval, not a database table.

## 6. Founder actions

None now. When the first trigger is near, the build lead says so and asks for one thing only: a Cloudflare account
with R2 turned on (a card on file; R2 has no charge for data sent out). Moving `labs/.work` (4.7 GB) into the Drive
vault is a copy the build lead can do once Noor names the Drive folder.
