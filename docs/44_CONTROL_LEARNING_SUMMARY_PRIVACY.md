# 44 · A learning summary in Control: the privacy decision (draft)

Written by the build lead for the founder and the supervisor, 2026-12-07.
It asks for one decision: may NetCyberAI's own Control panel show how children are
doing in exams, and if so, in what form. Nothing here is built. The rules it must
respect are the Constitution §8 (children's data), C209 (Early Warning) and the
privacy line in C576.

## 1. In plain words, for Noor

- **Today:** Control sees attendance, homework, lessons taught, fees and app use. It
  cannot see marks, exam results or Early Warning flags. That is deliberate: a school's
  marks belong to the school, and our staff never needed them to run the platform.
- **What you asked for:** see early which schools have children falling behind, so we can
  reach out to help.
- **What I recommend:** yes, but only as **totals per class with no names**, only for
  schools that **switch it on**, and with **small classes hidden** so no child can be
  picked out. Early Warning flags stay out of Control.
- **What you would decide:** the four choices in §5. Then the supervisor approves, and
  it is built as one small database change plus one dashboard panel.
- **Not your task:** the legal check of the school agreement (§6) goes with the
  `/privacy` and `/terms` review that is already open.

## 2. Why this needs a decision, not just a build

1. **The school owns its children's marks; we hold them for the school.** Using them
   for our own purpose (spotting schools to support, or to sell to) is a new purpose.
   Children's data needs a clear purpose and the school's agreement for it (§8).
2. **Marks are more sensitive than attendance.** A child's score, seen by people
   outside the school, can label the child. A total for a class of 40 cannot; a
   total for a class of 3 almost can.
3. **Early Warning was built to stay with the school.** C209 lists flagged children
   only by class and name, "never by count or rate", and nothing is sent to a parent.
   Its purpose is a teacher acting on one child. A count of flags in our panel would
   turn it into a score for the school, which C209 chose against.

## 3. The options

| | What Control sees | For | Against |
|---|---|---|---|
| **A. Keep as is** | Attendance, homework, lessons; no marks | Nothing new to protect; already built (C576) | Learning shows only through attendance and homework; low marks are missed |
| **B. Class totals, schools opt in (recommended)** | Per school, class and subject, for each finished exam: number of children counted, average %, how many under 40 %. Classes under 10 children hidden | Shows where learning is weak without a single name; the school chooses | One small database change, a school setting and an agreement clause |
| **C. Child-level view** | Named children and their marks | Most detail | Rejected: our staff would see children's marks; breaks §8 and C209 |

## 4. How B would work (for the supervisor and the build)

- **One read, built like `marking_monitor()`:** a `security definer` function, say
  `control_learning_summary()`, granted only to `nca_super`. `nca_super` still gets no
  right on `marks`, `exams` or `early_warning_*`; the function is the only way in.
- **What it returns, per row:** school, class, subject, exam month, children counted,
  average % (rounded to whole numbers), children under 40 %. Never a student id, name,
  single score or exam name typed by the school.
- **What it leaves out:**
  - schools that have not switched it on;
  - test schools (`is_test_fixture`);
  - students who are not `active` (so no `pending_consent` child is ever counted);
  - any row with fewer than **10** children counted (shown as "too few to show");
  - exams not published for that class (no `exam_publications` row in force), so
    nothing is seen before the school has finished it.
- **The school's switch:** a school setting, "Share class totals with NetCyberAI to
  get support", off until the principal turns it on. It is shown on the school's
  Settings page with one sentence on what is shared. Turning it off stops the read
  at once.
- **A trail:** each read writes one audit row (who, which school, when), seen by the
  school on its own Compliance page, like the founder's "View as" (C165).
- **In Control:** one panel on the dashboard's Learning tab ("Weak subjects by
  class") and a line in "Decide today" when a class has more than a third of its
  children under 40 %. The link goes to the school's page, never to a child.
- **Tests:** the role-grant guards stay as they are (`nca_super` reads no mark); a
  new test proves a class of 9 returns nothing, a `pending_consent` child is never
  counted, and a school with the switch off returns no rows.

## 5. The choices for the founder

1. **Option:** A (keep as is) or B (class totals, opt in). Recommended: B.
2. **Smallest group shown:** 10 children (recommended), or another number of at least 5.
3. **The "low" line:** under 40 % (recommended, the usual pass mark), or the school's
   own pass mark from its grading scheme.
4. **Early Warning in Control:** stays out (recommended, C209), or a count per school,
   which would reverse part of C209.

## 6. What has to happen before it is switched on

- The supervisor records the decision in the Decision Log.
- The school agreement and `/privacy` say that, when the school switches it on,
  NetCyberAI sees class-level exam totals to offer support. This goes to the legal
  review already open for `/privacy` and `/terms`.
- The build: one migration (the function and the setting, through the usual test,
  check and production flow), one Settings switch, and one Control panel, in one PR
  under ~1,500 lines with `/code-review` and `/security-review`.
