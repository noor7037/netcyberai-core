# Moving the live site to its own production database

Written 1 January 2027 by the build lead, for the founder and the supervisor. A plan only: nothing here has been run,
bought or changed. It brings `docs/family-app/pilot/P1_CUTOVER_RUNBOOK.md` (C302) and `docs/18_PRODUCTION_CUTOVER.md`
up to date. Where they differ, this page wins. It starts only on the founder's "go".

## 1. Why, and when

The live site runs on the test database. It sits on a free plan with no backups, among 26 schools that, by their
names, are all demo or test schools. No real child's data may go in there.

**Trigger:** a school says yes. **Deadline:** the move is finished and checked at least a week before the first child
is added. Until then it costs money and gives nothing.

## 2. What is decided already, and what this plan changes

Kept from C302: a **new, clean** project in Mumbai (`ap-south-1`), built from the repository's migrations. The old
`netcyberai-prod` is not repaired: it stopped at 146 migrations on 21 October; the test database has 331.

| Change | Why |
|---|---|
| The new project goes in its **own paid organisation**. The test database stays in the free one. | A plan covers a whole organisation. Upgrading the present one would bill all three projects (about $45 a month). A separate one bills only production (about $25). |
| Migrations go in with the Supabase command-line tool, not one by one through the assistant. | 328 files, about 2 MB. The tool also keeps each file's own version number. |
| `APP_SESSION_SECRET` and the four credential keys in Vercel **stay as they are**. | The new database has no sessions or saved codes to protect from the old secret, and a new secret is one more thing to get wrong. |
| The saved AI provider keys are copied **still sealed**, not typed again. | They are locked with `AI_CREDENTIALS_KEY`, which does not change, and bound to the provider name only (`src/lib/ai/credentials.ts`). |

## 3. What goes across

| Goes across | Does not |
|---|---|
| Syllabus, chapters, topics, careers, English course, tech course, checked videos and simulations, tutors, checked answers | All 26 schools, their students, staff, marks and fees |
| AI routes and settings, feature switches, app versions, plans, message templates, retention rules | The 26 sign-ins, 7 family accounts and 6 children (all test) |
| The sealed AI keys | Stored files (56), caches, logs, usage counts, job history |
| The 6 website enquiries and their 2 replies, once the founder says which are real | The 5 staff invitations |

Re-created, not copied: the scheduled-jobs secret, the WhatsApp tokens, the founder's own account, the Google Play
reviewer's account, and the `live-relay` function.

## 4. The stages

### Stage A. Preparation (build lead; no cost, live site untouched)

1. Explain the three extra rows in the test database's migration history (331 rows, about 328 files).
2. Replay every migration into a throwaway local database and compare it with the test database using
   `scripts/catalog_snapshot.sql`. Fix any difference with a new migration.
3. Write the copy script: a fixed list of tables, parents first, a row count and fingerprint for each, and a refusal
   to touch any table that holds people. Practise it locally.
4. Update `scripts/cutover/readiness.sql`: 25 scheduled jobs, 3 private buckets, roles, and zero people.
5. Write the after-switch check as one script, and the founder's one-page sheet.

**Done when** the whole build and copy runs twice from nothing with the same result.

### Stage B. Build the new project (starts the cost; live site still untouched)

1. Founder: create the paid organisation and sign the command-line tool in, once. Build lead states the exact price
   first and waits for a yes.
2. Build lead: create the project, apply migrations, copy the content, deploy `live-relay`, compare fingerprints,
   run the security advisor.
3. Email sign-in settings: site addresses for both websites, templates (`docs/15_EMAIL_TEMPLATES.md`), six-digit code,
   one-hour expiry, two-step sign-in, leaked-password protection. Build lead does all that the tool allows.
4. Founder: type the secrets in §5.
5. **Restore drill:** restore a daily backup into a throwaway project and check it. The `app_backend` password is not
   kept in daily backups and must be set again after any restore; the drill proves that step. The throwaway project
   costs a little while it exists; the price is stated first and it is deleted after the founder's yes.

**Done when** readiness, fingerprints and the drill all pass.

### Stage C. The switch (about 10 minutes without sign-in, on a quiet evening)

1. Note the current deployment and freeze merges.
2. In Vercel, split the shared entries. `DATABASE_URL` is one entry for production, preview and development today;
   the Supabase address and public key are shared by production and preview. Preview and development keep the test
   values; production gets its own.
3. **Check every value's shape before redeploying**: present, the right project, transaction pooler on port 6543, user
   `app_backend.<new ref>`. This is what failed on 7 October, when sign-in was down for 58 minutes.
4. Redeploy, then run the check script: public pages, school sign-in, family sign-up with an emailed code, one tutor
   answer, a live call, a file upload and download, a scheduled job, a WhatsApp test message, zero demo schools.

**Going back:** restore the old values and redeploy. Safe only until the first real person signs up. After that,
problems are fixed forward. If a check fails and is not understood within 15 minutes, go back.

### Stage D. Afterwards

- Demos, previews and tests use the test database. Every migration goes to test first, then production.
- A separate nightly copy of uploaded files, before the first real upload: database backups do not include them.
- After two quiet weeks, the founder decides whether to delete the old `netcyberai-prod`. Its one sign-in and two
  enquiries are checked first.

## 5. What only the founder can do

| Step | Why nobody else can |
|---|---|
| Create the paid organisation and enter the card | Payment |
| Approve the command-line tool's sign-in, once | It is the founder's account |
| Choose the `app_backend` password; type the database address and service key into Vercel | Secrets; the build lead must never see them |
| Type the email-sending key and the two WhatsApp tokens | Same reason |
| Sign up as the first platform admin with two-step sign-in, and say "go" | Founder's identity and decision |

**Never set a new `app_backend` password on the test project.** The live site signs in with it until the switch.

## 6. Cost

| Item | Per month | When |
|---|---|---|
| Supabase Pro, one project, daily backups kept 7 days | about $25 | Stage B |
| Point-in-time recovery: go back to any minute, not just last night | about $100, plus a larger server (about $5 more after credit) | Not now. Reconsider when a school's fees or daily attendance depend on it |
| Vercel Pro | about $20 a seat | Before a school pays: the free plan is understood to be for non-commercial use. Confirm on Vercel's own page |

Prices read on 1 January 2027, before tax. They are checked again before anything is bought.

With daily backups only, a disaster can lose up to a day of entries. That is acceptable for a 20-child pilot, and the
school should be told.

## 7. Risks

| Risk | Guard |
|---|---|
| A wrong value in Vercel takes sign-in down | Shape check before redeploying; go back within 15 minutes |
| Demo data reaches production | Fixed table list; the script refuses tables that hold people; readiness must show zero |
| A preview build writes to production | Entries split in the same sitting; a preview is checked to be on test |
| People lose access | Test accounts, connected assistants and installed phones must sign in again. No real users exist today |
| The free test database pauses when idle for a week | Its daily use should prevent it; it can be resumed for a year |

## 8. Not yet verified

- That the command-line tool can apply migrations and push sign-in settings without a database password. Stage A finds out.
- That the assistant's Supabase connection can see a second organisation. If not, the founder approves it once.
- That all six enquiries are safe to copy: some may be tests.
