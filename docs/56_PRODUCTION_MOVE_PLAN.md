# Moving the live site to its own production database

Written 1 January 2027 by the build lead, for the founder and the supervisor. **Stage A is done** (2 January 2027,
C723): the whole move was rehearsed twice on one computer, with the same result. Nothing has been bought, and the live
site has not been touched. The founder's own page is `docs/57_PRODUCTION_MOVE_FOUNDER_SHEET.md`. This plan brings `docs/family-app/pilot/P1_CUTOVER_RUNBOOK.md` (C302) and `docs/18_PRODUCTION_CUTOVER.md`
up to date. Where they differ, this page wins. It starts only on the founder's "go".

## 1. Why, and when

The live site runs on the test database. It sits on a free plan with no backups, among 26 schools that, by their
names, are all demo or test schools. No real child's data may go in there.

**Trigger:** a school says yes. **Deadline:** the move is finished and checked at least a week before the first child
is added. Until then it costs money and gives nothing.

## 2. What is decided already, and what this plan changes

Kept from C302: a **new, clean** project in Mumbai (`ap-south-1`), built from the repository's migrations. The old
`netcyberai-prod` is not repaired: it stopped at 146 migrations on 21 October; the repository has 343.

| Change | Why |
|---|---|
| The new project goes in its **own paid organisation**. The test database stays in the free one. | A plan covers a whole organisation. Upgrading the present one would bill all three projects (about $45 a month). A separate one bills only production (about $25). |
| Migrations go in with the Supabase command-line tool, not one by one through the assistant. | 343 files, about 2 MB. The tool also keeps each file's own version number. |
| `APP_SESSION_SECRET` and the four credential keys in Vercel **stay as they are**. | The new database has no sessions or saved codes to protect from the old secret, and a new secret is one more thing to get wrong. |
| The saved AI provider keys and the WhatsApp account are copied **still sealed**, not typed again. | They are locked with `AI_CREDENTIALS_KEY` and `MESSAGING_CREDENTIALS_KEY`, which do not change, and bound to the provider's name and the phone number, not to a database (`src/lib/ai/credentials.ts`, `src/lib/whatsapp/credentials.ts`). |

## 3. What goes across

| Goes across | Does not |
|---|---|
| Syllabus, chapters, topics, careers, English course, tech course, checked videos and simulations, tutors, answers checked by a person (none yet: the 28 stored ones are unchecked and stay) | All 26 schools, their students, staff, marks and fees |
| AI routes and settings, feature switches, app versions, plans, message templates | The 26 sign-ins, 7 family accounts and 6 children (all test) |
| The sealed AI keys and the sealed WhatsApp account | Stored files (56), caches, logs, usage counts, job history |
| The 6 website enquiries and their 2 replies, once the founder says which are real | The 5 staff invitations |

The exact list, table by table, is `scripts/cutover/tables.json`: 51 tables and 10,286 rows on 2 January. Every table
that belongs to no single school is in it, either to copy or to leave with the reason, and a test fails when a new table
is in neither. How long records are kept is each school's own setting, so it is made with the school, not copied.

Re-created, not copied: the scheduled-jobs secret, the founder's own account, the Google Play
reviewer's account, and the `live-relay` function.

## 4. The stages

### Stage A. Preparation (done 2 January 2027; no cost, live site untouched)

| Step | Result |
|---|---|
| 1. The extra rows in the test database's history | Harmless. Two made and removed one table on 17 September to test a connection. Four others are early changes recorded under other names than their files, and three files are not recorded by name: 346 rows for 343 files. |
| 2. Replay every migration from nothing and compare | **Equal to the test database**: 373 tables, views and counters, 3,801 columns, 1,255 access rules, 392 functions, 4,363 permissions, 25 scheduled jobs. Four functions there lack the comments their files have; nothing else differs. The comparison used to read one of the app's four areas only; it now reads all four. |
| 3. The copy script | `scripts/cutover/copy_content.py`. All rows go in together or not at all, and every table is compared afterwards by fingerprint. It refuses a database that already holds a school, a sign-in or a family, and any row that points at a person or a school. |
| 4. The readiness check | `scripts/cutover/readiness.sql`: 28 questions, whatever is not ready first. |
| 5. The after-switch check and the founder's page | `scripts/cutover/check_move.py`, `docs/57_PRODUCTION_MOVE_FOUNDER_SHEET.md`. |

The rehearsal used the real content, read from the test database, and made-up sealed keys: the real ones were not read.
It also ran over a stand-in for Supabase's web address, the way it will run on the day.

What it found that would have gone wrong on the day:
- The command-line tool refuses to ask a project anything until it has been linked to it. The script now does that.
- Three copied tables number their own rows. Without moving their counters, the first change to an AI route would fail.
- Jobs pile up in the new database before the switch and would all run at once after it. `jobs_clock.sql` clears them.
- A school created today gets no rules for how long records are kept: only the two oldest schools have them. Fixed on
  its own (C724).

To rehearse again: `python3 scripts/cutover/practice.py --work DIR`.

### Stage B. Build the new project (starts the cost; live site still untouched)

1. Founder: create the paid organisation and sign the command-line tool in, once. Build lead states the exact price
   first and waits for a yes.
2. Build lead: create the project, then `supabase db push`, `copy_content.py`, `jobs_clock.sql` and
   `check_move.py before`, which must say 0 wrong. Deploy `live-relay` and run the security advisor.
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
4. Run `jobs_clock.sql` once more, redeploy, then run `check_move.py after` while the founder tries each thing. It reads
   from the new database itself that the live site is connected to it, and waits until each of these has happened
   there: two-step sign-in, a family sign-up with an emailed code, a child, a tutor answer, a live call, a stored file, a
   passed WhatsApp connection test, a scheduled job. No demo school may exist. The first WhatsApp message itself can
   only go out once the first school exists, and is checked then.
5. Last, once every check has passed and the switch is staying: on the test database, delete the two scheduled-job
   secrets, so its clock stops calling the live site (which refuses it anyway), and switch the WhatsApp account off, so
   no demo school can send from the real number.

**Going back:** restore the old values and redeploy. If step 5 was already done, first run `jobs_clock.sql` on the test
database, which makes the two secrets again, and afterwards switch WhatsApp on again in Control. Safe only until the first real person signs up. After that,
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
| Type the email-sending key | Same reason |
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

## 8. Settled by the rehearsal, and still open

- **Settled:** the command-line tool applies migrations, asks questions and pushes sign-in settings with the founder's
  approved sign-in alone. No database password is needed or seen.
- **Open:** whether the assistant's Supabase connection can see a second organisation. If not, the founder approves it
  once.
- **Open:** which of the six enquiries are real. Until the founder says, none is copied.
- **Only provable on the real project:** emailed codes, live calls, file storage and WhatsApp. Stage C checks each one.
