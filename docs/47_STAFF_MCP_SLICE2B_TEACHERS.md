# 47 · Staff MCP Slice 2B: teachers' assistants, and how the model is told to work

Decision Log C613. Builds on docs/45 (Slice 1, read) and docs/46 (Slice 2, drafts). The migration
`20261214153630_slice2b_teacher_mcp.sql` is applied to TEST (2026-12-14), not to production.

## 1. The principal's switch

- **Off by default.** In *Account → Connected assistants*, only the principal sees "Let teachers connect".
  - Turning it on asks for the authenticator.
  - Turning it off needs none, and ends every teacher's grant at its next call, because `mcp_grant_live()` checks the
    switch on every call.
- **The office admin cannot turn it on.** The founder asked for this to be "principal-controlled".
- **A teacher connects like the principal does:** with the authenticator, a fresh step-up, and never while someone is
  impersonating them.
- **A teacher sees their own connected assistants** on the account page and can disconnect them.

## 2. Only the teacher's own classes

"Own classes" means `teacher_own_class_ids()`: the classes the teacher teaches a subject in, or is class teacher of.
That is the same rule the database already uses for teachers.

A teacher's assistant is limited more narrowly than the School app itself, which shows a teacher some whole-school
lists. Three locks apply, in `src/lib/mcp/teacher.ts`:

1. **Routes.** Only the routes in `TEACHER_READS` (33) and `TEACHER_WRITES` (13), chosen one by one.
   - Never open to a teacher's assistant: guardians and contacts, fees, admissions, messages to families, complaints,
     compliance, settings, setup, staff records, reports, exam numbers, report cards and the tell-parents screen.
2. **What is asked.** Any class, section, student or teacher named in a step must be the teacher's own. This covers a
   path value, a filter or a field, including nested ones such as a list of marks.
   - It may not be carried over from an earlier step (`$N`).
3. **What comes back.** Before redaction, these are dropped from every answer:
   - any row carrying another class's `class_id` or `classId`;
   - any row carrying another class's student, as `student_id` or `studentId`;
   - any row in a list of classes or students that has a bare `id` belonging to another class.

### Audit: each route run as a teacher, with a second class in the school

Columns:
- **On its own:** what the route returns before the MCP filter.
- **Through the MCP:** what the teacher's assistant actually receives. This column is the check in
  `test/mcp/teacher.test.ts`.

| Route | On its own | Through the MCP |
|---|---|---|
| `classes` | every class of the school | own classes only |
| `subjects/assignments` | every class, to choose from | own classes only |
| `timetable` | whole-school choices | own classes only |
| `attendance`, `attendance/chronic`, `students`, `students/:studentId`, `students/data-check`, `learning-genome`, `learning-genome/:studentId`, `exams`, `exams/hpc/:classId`, `exams/progress/:studentId`, `homework`, `followups`, `recovery`, `pulse-drafts`, `ptm`, `events`, `early-warning`, `curriculum-gap`, `subjects`, `staff/leave`, `tickets`, `syllabus`, `syllabus/coverage`, `syllabus/library` | the database already limits them to own classes | unchanged |
| `exams/:examId/classes/:classId`, `exams/papers/:paperId`, `exams/papers/:paperId/insights`, `homework/:homeworkId/sections`, `homework/targets/:targetId`, `tickets/:ticketId` | keyed by a record id | covered by lock 2 for the class and by lock 3 for the rows |

### Writes and approval

- A teacher's draft is approved by the teacher in the School app, the same as their own changes there.
- A paper's marks (tier 2) wait for the principal.
- Day attendance, payments, sign-ins, certificates, statutory records and messages to families remain closed to every
  assistant (docs/46 §3).

## 3. How the connected model is told to work

These rules are words for the model. They are written as the server's instructions, the `context` tool and the
prompts, so that a model which skips one still meets the others. Every lock that matters is in code, not in these
words.

- **Instructions, sent with every connection:**
  - Scope: this school's work only; decline general questions.
  - Grounding: every fact must come from a tool answer, naming its route where that helps. If the tools do not answer,
    say so; never guess or fill a gap. A list cut short is not the whole list.
  - Dates: use the date from the `context` tool, in India's time zone.
  - Privacy: student codes only; never ask for a name or guess one.
  - Changes: follow the change protocol.
  - A teacher's assistant gets one more rule: their own classes only.
- **`context` tool, called first:**
  - today and the weekday in India;
  - the role the assistant works for;
  - the modules it may read, and whether it may draft;
  - for a teacher, their own classes, as references with class names;
  - what is never open.
- **Prompts** (the client's ready-made workflows; Claude shows them in its menu):
  - `school_question`
  - `prepare_change`
  - `class_day`
  - `principal_week` (principal, office admin and academic coordinator only)

  Each spells out the steps, so the model works the same way every time.
- **Tool titles:** every tool has a short title, shown in the client's list of tools.

## 4. Module settings for principal drafts: approved (founder, 2026-12-14, C616)

The founder approved the five forms marked **Open** below. `PUT settings/:moduleId` is open to a principal's assistant for those five only; every other form, and every other role's assistant, is refused. The code has **13** typed settings forms, in
`src/lib/frameworks/settings-schemas.ts`. The "14" in the earlier count included a type name.

| Form | Fields | Recommendation |
|---|---|---|
| timetable | periods per day, most periods in a row | **Open** |
| recovery | homework missed threshold, window | **Open** |
| early-warning | attendance and marks thresholds, window | **Open** |
| learning-genome | trend, spread and homework thresholds | **Open** |
| admissions | days before an enquiry counts as gone quiet | **Open** |
| setup | accent colour, parents' language, working days | Closed: working days change attendance and fee arithmetic; the parents' language changes messages to families |
| attendance | correction window | Closed (C550, day attendance) |
| staff | start time, late and absent minutes | Closed: staff presence and payroll |
| fees | due day, receipts, late fee, sibling discount | Closed: money |
| exams | AI marking, families see scripts, children see results | Closed: what families see, and marking |
| documents | certificate merit rules | Closed: certificates |
| compliance | expiry window | Closed: statutory records |
| students | family code format, ID card template | Closed: identity documents |

How it works:
- `write_routes` shows the route to a principal's assistant only, with the five forms it may name;
- the draft runs the real settings route in the rolled-back check, so every field is checked against its schema, the person's own permission and the module being on;
- each draft goes to the principal (tier 2), and nothing is saved until the principal approves it in the School app.
