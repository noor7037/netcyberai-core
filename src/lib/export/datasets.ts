import type { MessageKey } from '@/lib/i18n';

// The "Download data" registry (C567): every kind of school data the principal and the school admin can take away as a
// CSV, in one table. A new dataset is one entry here and its labels in the message files; the route, the screen, the
// audit row and the tests read this list and nothing else.
//
//   - `from` is the table (and joins) with fixed aliases; every query adds the school's own condition itself, so a dataset
//     cannot forget the tenant. The rows are read in the caller's own tenant transaction (row level security stays in
//     force on top).
//   - `date` is the day column the date range cuts on (`day`: a date expression; `span`: a leave that overlaps the
//     range). A dataset with none (classes, subjects) is a list of what is there now, and ignores the range.
//   - Filters are typed: `uuid` (a class, a subject), or `enum` (one of the listed values). The value is always a
//     bound parameter; the SQL text is only ever what is written here.
//   - Never a secret, a password hash, a token, an Aadhaar number, a payment gateway id or an uploaded file's address.
//     A guardian's or an applicant's phone number is in the file only because these datasets are for the principal and
//     the school admin alone (`mayDownloadData`).

export const DATA_EXPORT_ROLES = ['principal', 'school_admin'] as const;
export const mayDownloadData = (role: string): boolean => (DATA_EXPORT_ROLES as readonly string[]).includes(role);

export const DATASET_IDS = [
  'students', 'guardians', 'staff', 'classes', 'subjects', 'attendance', 'homework', 'marks', 'fees', 'payments',
  'admissions', 'leave', 'presence', 'complaints', 'tickets', 'events',
] as const;
export type DatasetId = (typeof DATASET_IDS)[number];

export type ColumnDef = { key: string; label: MessageKey; sql: string };
export type FilterDef =
  | { key: string; label: MessageKey; kind: 'uuid'; source: 'classes' | 'subjects'; sql: (p: string) => string }
  | { key: string; label: MessageKey; kind: 'enum'; values: readonly string[]; sql: (p: string) => string };
export type DateDef = { kind: 'day'; sql: string } | { kind: 'span'; from: string; to: string };

export type DatasetDef = {
  id: DatasetId;
  label: MessageKey;
  school: string; // the alias.column that holds the school
  from: string;
  date: DateDef | null;
  columns: readonly ColumnDef[];
  filters: readonly FilterDef[];
  orderBy: string;
};

const ist = (ts: string) => `to_char(${ts} at time zone 'Asia/Kolkata', 'YYYY-MM-DD HH24:MI')`;
const istDay = (ts: string) => `(${ts} at time zone 'Asia/Kolkata')::date`;
const istDayText = (ts: string) => `${istDay(ts)}::text`;
const rupees = (paise: string) => `(${paise} / 100.0)::numeric(14,2)::text`;

const STUDENT_STATUSES = ['pending_consent', 'active', 'inactive', 'transferred'] as const;
const GENDERS = ['not_given', 'female', 'male', 'transgender'] as const;
const STAFF_ROLES = ['principal', 'school_admin', 'teacher', 'accountant', 'academic_coordinator'] as const;
const classFilter = (col: string): FilterDef => ({ key: 'class_id', label: 'xport.col.class', kind: 'uuid', source: 'classes', sql: (p) => `${col} = ${p}::uuid` });
const subjectFilter = (col: string): FilterDef => ({ key: 'subject_id', label: 'dx.col.subject', kind: 'uuid', source: 'subjects', sql: (p) => `${col} = ${p}::uuid` });
const enumFilter = (key: string, label: MessageKey, col: string, values: readonly string[]): FilterDef => ({ key, label, kind: 'enum', values, sql: (p) => `(${col})::text = ${p}` });

// A student (and their class) reached from alias `x`'s student_id.
const withStudent = (x: string) => `join students s on s.school_id = ${x}.school_id and s.student_id = ${x}.student_id
         left join classes c on c.school_id = s.school_id and c.class_id = s.class_id`;
const STUDENT_COLS: readonly ColumnDef[] = [
  { key: 'student', label: 'dx.col.student', sql: 's.name' },
  { key: 'admission_no', label: 'xport.col.admissionNo', sql: 's.admission_no' },
  { key: 'class', label: 'xport.col.class', sql: 'c.name' },
];
const ACCOUNT_STATE = `case when m.is_active and u.is_active then 'active' else 'off' end`;

export const DATASETS: readonly DatasetDef[] = [
  {
    id: 'students', label: 'dx.set.students', school: 's.school_id',
    from: `students s left join classes c on c.school_id = s.school_id and c.class_id = s.class_id`,
    date: { kind: 'day', sql: istDay('s.created_at') },
    columns: [
      { key: 'name', label: 'xport.col.name', sql: 's.name' },
      { key: 'admission_no', label: 'xport.col.admissionNo', sql: 's.admission_no' },
      { key: 'class', label: 'xport.col.class', sql: 'c.name' },
      { key: 'roll_no', label: 'xport.col.rollNo', sql: 's.roll_no' },
      { key: 'dob', label: 'xport.col.dob', sql: 's.dob::text' },
      { key: 'gender', label: 'xport.col.gender', sql: 's.gender::text' },
      { key: 'status', label: 'xport.col.status', sql: 's.status::text' },
      { key: 'recorded_on', label: 'dx.col.recordedOn', sql: istDayText('s.created_at') },
      { key: 'left_on', label: 'dx.col.leftOn', sql: 's.left_on::text' },
      { key: 'rte', label: 'dx.col.rte', sql: `case when s.rte_admission then 'yes' else 'no' end` },
    ],
    filters: [classFilter('s.class_id'), enumFilter('status', 'xport.col.status', 's.status', STUDENT_STATUSES), enumFilter('gender', 'xport.col.gender', 's.gender', GENDERS)],
    orderBy: 's.name, s.student_id',
  },
  {
    id: 'guardians', label: 'dx.set.guardians', school: 'p.school_id',
    from: `parents p
         left join parent_student_map m on m.school_id = p.school_id and m.parent_id = p.parent_id
         left join students s on s.school_id = m.school_id and s.student_id = m.student_id
         left join classes c on c.school_id = s.school_id and c.class_id = s.class_id`,
    date: { kind: 'day', sql: istDay('p.created_at') },
    columns: [
      { key: 'guardian', label: 'dx.col.guardian', sql: 'p.name' },
      { key: 'relation', label: 'dx.col.relation', sql: 'p.relation' },
      { key: 'mobile', label: 'xport.col.mobile', sql: 'p.phone' },
      { key: 'email', label: 'xport.col.email', sql: 'p.email' },
      ...STUDENT_COLS,
      { key: 'recorded_on', label: 'dx.col.recordedOn', sql: istDayText('p.created_at') },
    ],
    filters: [classFilter('s.class_id')],
    orderBy: 'p.name, p.parent_id, s.name',
  },
  {
    id: 'staff', label: 'dx.set.staff', school: 'm.school_id',
    from: `memberships m
         join users u on u.user_id = m.user_id
         left join staff_profiles sp on sp.school_id = m.school_id and sp.user_id = m.user_id`,
    date: { kind: 'day', sql: istDay('m.created_at') },
    columns: [
      { key: 'name', label: 'xport.col.name', sql: 'u.display_name' },
      { key: 'staff_code', label: 'sprof.staffCode', sql: 'sp.staff_code' },
      { key: 'designation', label: 'sprof.designation', sql: 'sp.designation' },
      { key: 'role', label: 'xport.col.role', sql: 'm.role::text' },
      { key: 'email', label: 'xport.col.email', sql: 'u.email' },
      { key: 'mobile', label: 'xport.col.mobile', sql: 'u.phone' },
      { key: 'account', label: 'xport.col.account', sql: ACCOUNT_STATE },
      { key: 'since', label: 'xport.col.since', sql: istDayText('m.created_at') },
    ],
    filters: [enumFilter('role', 'xport.col.role', 'm.role', STAFF_ROLES), enumFilter('account', 'xport.col.account', ACCOUNT_STATE, ['active', 'off'])],
    orderBy: 'm.role, u.display_name, m.user_id',
  },
  {
    id: 'classes', label: 'dx.set.classes', school: 'c.school_id',
    from: `classes c left join users u on u.school_id = c.school_id and u.user_id = c.class_teacher_id`,
    date: null,
    columns: [
      { key: 'class', label: 'xport.col.class', sql: 'c.name' },
      { key: 'grade', label: 'xport.col.grade', sql: 'c.grade' },
      { key: 'section', label: 'xport.col.section', sql: 'c.section' },
      { key: 'class_teacher', label: 'xport.col.classTeacher', sql: 'u.display_name' },
      { key: 'students', label: 'xport.col.students', sql: `(select count(*)::int from students s where s.school_id = c.school_id and s.class_id = c.class_id and s.status in ('active', 'pending_consent'))::text` },
    ],
    filters: [],
    orderBy: 'c.name, c.class_id',
  },
  {
    id: 'subjects', label: 'dx.set.subjects', school: 'b.school_id',
    from: `subjects b`,
    date: null,
    columns: [
      { key: 'subject', label: 'dx.col.subject', sql: 'b.name' },
      { key: 'classes', label: 'dx.col.classesCount', sql: `(select count(distinct ts.class_id)::int from teacher_subjects ts where ts.school_id = b.school_id and ts.subject_id = b.subject_id)::text` },
      { key: 'teachers', label: 'dx.col.teachersCount', sql: `(select count(distinct ts.teacher_id)::int from teacher_subjects ts where ts.school_id = b.school_id and ts.subject_id = b.subject_id)::text` },
    ],
    filters: [],
    orderBy: 'b.name, b.subject_id',
  },
  {
    id: 'attendance', label: 'dx.set.attendance', school: 'a.school_id',
    from: `attendance a ${withStudent('a')}`,
    date: { kind: 'day', sql: 'a.date' },
    columns: [
      { key: 'date', label: 'dx.col.date', sql: 'a.date::text' },
      ...STUDENT_COLS,
      { key: 'status', label: 'xport.col.status', sql: 'a.status' },
      { key: 'leave_code', label: 'dx.col.leaveCode', sql: 'a.leave_code' },
    ],
    filters: [classFilter('a.class_id'), enumFilter('status', 'xport.col.status', 'a.status', ['present', 'absent', 'late'])],
    orderBy: 'a.date, c.name, s.name, a.attendance_id',
  },
  {
    id: 'homework', label: 'dx.set.homework', school: 't.school_id',
    from: `homework_targets t
         join homework h on h.school_id = t.school_id and h.homework_id = t.homework_id
         join subjects b on b.school_id = h.school_id and b.subject_id = h.subject_id
         join classes c on c.school_id = t.school_id and c.class_id = t.class_id
         left join users u on u.school_id = h.school_id and u.user_id = h.created_by`,
    date: { kind: 'day', sql: 't.due_date' },
    columns: [
      { key: 'class', label: 'xport.col.class', sql: 'c.name' },
      { key: 'subject', label: 'dx.col.subject', sql: 'b.name' },
      { key: 'title', label: 'dx.col.title', sql: 't.title' },
      { key: 'set_by', label: 'dx.col.setBy', sql: 'u.display_name' },
      { key: 'assigned_on', label: 'dx.col.assignedOn', sql: istDayText('t.assigned_at') },
      { key: 'due', label: 'dx.col.dueDate', sql: 't.due_date::text' },
      { key: 'done', label: 'dx.col.doneCount', sql: `(select count(*) filter (where hs.done)::int from homework_status hs where hs.school_id = t.school_id and hs.target_id = t.target_id)::text` },
      { key: 'checked', label: 'dx.col.checkedCount', sql: `(select count(*)::int from homework_status hs where hs.school_id = t.school_id and hs.target_id = t.target_id)::text` },
    ],
    filters: [classFilter('t.class_id'), subjectFilter('h.subject_id')],
    orderBy: 't.due_date, c.name, t.target_id',
  },
  {
    id: 'marks', label: 'dx.set.marks', school: 'mk.school_id',
    from: `marks mk
         join exams e on e.school_id = mk.school_id and e.exam_id = mk.exam_id
         ${withStudent('mk')}
         join subjects b on b.school_id = mk.school_id and b.subject_id = mk.subject_id`,
    date: { kind: 'day', sql: `coalesce(e.date, ${istDay('mk.created_at')})` },
    columns: [
      { key: 'exam', label: 'dx.col.exam', sql: 'e.name' },
      { key: 'exam_type', label: 'dx.col.examType', sql: 'e.exam_type' },
      { key: 'exam_date', label: 'dx.col.examDate', sql: `coalesce(e.date, ${istDay('mk.created_at')})::text` },
      ...STUDENT_COLS,
      { key: 'subject', label: 'dx.col.subject', sql: 'b.name' },
      { key: 'score', label: 'dx.col.score', sql: 'mk.score::text' },
      { key: 'max_score', label: 'dx.col.maxScore', sql: 'mk.max_score::text' },
      { key: 'percent', label: 'dx.col.percent', sql: `case when mk.max_score > 0 then round(mk.score * 100.0 / mk.max_score, 1)::text end` },
    ],
    // The school's own exam types are its own keys (Settings), so the value is checked for shape, not for a list.
    filters: [classFilter('s.class_id'), subjectFilter('mk.subject_id'), enumFilter('exam_type', 'dx.col.examType', 'e.exam_type', [])],
    orderBy: `coalesce(e.date, ${istDay('mk.created_at')}), e.name, c.name, s.name, b.name, mk.mark_id`,
  },
  {
    id: 'fees', label: 'dx.set.fees', school: 'f.school_id',
    from: `fees_ledger f ${withStudent('f')}
         left join fee_heads h on h.school_id = f.school_id and h.head_id = f.head_id`,
    date: { kind: 'day', sql: 'f.due_date' },
    columns: [
      ...STUDENT_COLS,
      { key: 'head', label: 'dx.col.feeHead', sql: 'h.name' },
      { key: 'period', label: 'dx.col.period', sql: 'f.period_key' },
      { key: 'due', label: 'dx.col.dueDate', sql: 'f.due_date::text' },
      { key: 'amount', label: 'dx.col.amount', sql: rupees('f.amount_minor') },
      { key: 'currency', label: 'dx.col.currency', sql: 'f.currency' },
      { key: 'concession', label: 'dx.col.concession', sql: rupees('f.concession_minor') },
      { key: 'paid', label: 'dx.col.paid', sql: rupees(`coalesce((select sum(p.amount_minor) from payments p where p.school_id = f.school_id and p.fee_id = f.fee_id), 0)`) },
      { key: 'status', label: 'xport.col.status', sql: 'f.status::text' },
    ],
    filters: [classFilter('s.class_id'), enumFilter('status', 'xport.col.status', 'f.status', ['pending', 'partial', 'paid', 'overdue', 'waived'])],
    orderBy: 'f.due_date, c.name, s.name, f.fee_id',
  },
  {
    id: 'payments', label: 'dx.set.payments', school: 'p.school_id',
    from: `payments p
         join fees_ledger f on f.school_id = p.school_id and f.fee_id = p.fee_id
         ${withStudent('f')}
         left join fee_heads h on h.school_id = f.school_id and h.head_id = f.head_id`,
    date: { kind: 'day', sql: istDay('p.received_at') },
    columns: [
      { key: 'received', label: 'dx.col.receivedAt', sql: ist('p.received_at') },
      ...STUDENT_COLS,
      { key: 'head', label: 'dx.col.feeHead', sql: 'h.name' },
      { key: 'amount', label: 'dx.col.amount', sql: rupees('p.amount_minor') },
      { key: 'currency', label: 'dx.col.currency', sql: 'f.currency' },
      { key: 'method', label: 'dx.col.method', sql: 'p.method' },
      { key: 'reconciled', label: 'dx.col.reconciled', sql: `case when p.reconciled then 'yes' else 'no' end` },
    ],
    filters: [classFilter('s.class_id'), enumFilter('method', 'dx.col.method', 'p.method', ['cash', 'upi', 'card', 'netbanking', 'cheque', 'adjustment'])],
    orderBy: 'p.received_at, p.payment_id',
  },
  {
    id: 'admissions', label: 'dx.set.admissions', school: 'q.school_id',
    from: `admission_enquiries q
         left join classes c on c.school_id = q.school_id and c.class_id = q.class_id
         left join users u on u.school_id = q.school_id and u.user_id = q.owner_id`,
    date: { kind: 'day', sql: istDay('q.created_at') },
    columns: [
      { key: 'enquired_on', label: 'dx.col.enquiredOn', sql: istDayText('q.created_at') },
      { key: 'child', label: 'dx.col.child', sql: 'q.child_name' },
      { key: 'guardian', label: 'dx.col.guardian', sql: 'q.guardian_name' },
      { key: 'mobile', label: 'xport.col.mobile', sql: 'q.phone' },
      { key: 'class', label: 'dx.col.classSought', sql: 'c.name' },
      { key: 'source', label: 'dx.col.source', sql: 'q.source' },
      { key: 'stage', label: 'dx.col.stage', sql: 'q.stage' },
      { key: 'follow_up', label: 'dx.col.followUp', sql: 'q.next_follow_up::text' },
      { key: 'owner', label: 'dx.col.owner', sql: 'u.display_name' },
      { key: 'closed_reason', label: 'dx.col.closedReason', sql: 'q.closed_reason' },
    ],
    filters: [
      classFilter('q.class_id'),
      enumFilter('stage', 'dx.col.stage', 'q.stage', ['enquiry', 'visit_booked', 'visited', 'form_taken', 'form_submitted', 'admitted', 'not_joining']),
      enumFilter('source', 'dx.col.source', 'q.source', ['walk_in', 'phone_call', 'whatsapp', 'website', 'referral', 'newspaper', 'other']),
    ],
    orderBy: 'q.created_at, q.enquiry_id',
  },
  {
    id: 'leave', label: 'dx.set.leave', school: 'l.school_id',
    from: `staff_leave l left join users u on u.school_id = l.school_id and u.user_id = l.user_id`,
    date: { kind: 'span', from: 'l.from_date', to: 'l.to_date' },
    columns: [
      { key: 'name', label: 'xport.col.name', sql: 'u.display_name' },
      { key: 'kind', label: 'dx.col.leaveKind', sql: 'l.kind' },
      { key: 'from', label: 'dx.col.fromDate', sql: 'l.from_date::text' },
      { key: 'to', label: 'dx.col.toDate', sql: 'l.to_date::text' },
      { key: 'days', label: 'dx.col.days', sql: '(l.to_date - l.from_date + 1)::text' },
      { key: 'status', label: 'xport.col.status', sql: 'l.status' },
      { key: 'asked_on', label: 'dx.col.askedOn', sql: istDayText('l.asked_at') },
    ],
    filters: [enumFilter('status', 'xport.col.status', 'l.status', ['waiting', 'approved', 'refused', 'withdrawn']), enumFilter('kind', 'dx.col.leaveKind', 'l.kind', ['casual', 'sick', 'other'])],
    orderBy: 'l.from_date, u.display_name, l.leave_id',
  },
  {
    // C572: the days staff presence keeps (present, late, absent, on leave), with the times. Never a person's place:
    // only the day, the status, the times of the first check-in and last check-out and where the mark came from.
    id: 'presence', label: 'dx.set.presence', school: 'd.school_id',
    from: `staff_presence_days d left join users u on u.school_id = d.school_id and u.user_id = d.user_id`,
    date: { kind: 'day', sql: 'd.on_date' },
    columns: [
      { key: 'name', label: 'xport.col.name', sql: 'u.display_name' },
      { key: 'date', label: 'dx.col.date', sql: 'd.on_date::text' },
      { key: 'status', label: 'xport.col.status', sql: 'd.status' },
      { key: 'first_in', label: 'dx.col.firstIn', sql: `to_char(d.first_in_at at time zone 'Asia/Kolkata', 'HH24:MI')` },
      { key: 'last_out', label: 'dx.col.lastOut', sql: `to_char(d.last_out_at at time zone 'Asia/Kolkata', 'HH24:MI')` },
      { key: 'source', label: 'dx.col.source', sql: 'd.source' },
    ],
    filters: [enumFilter('status', 'xport.col.status', 'd.status', ['present', 'late', 'absent', 'on_leave'])],
    orderBy: 'd.on_date, u.display_name, d.user_id',
  },
  {
    id: 'complaints', label: 'dx.set.complaints', school: 'k.school_id',
    from: `complaints k
         left join students s on s.school_id = k.school_id and s.student_id = k.student_id
         left join users u on u.school_id = k.school_id and u.user_id = k.owner_id`,
    date: { kind: 'day', sql: istDay('k.created_at') },
    columns: [
      { key: 'raised_on', label: 'dx.col.raisedOn', sql: istDayText('k.created_at') },
      { key: 'source', label: 'dx.col.source', sql: 'k.source' },
      { key: 'student', label: 'dx.col.student', sql: 's.name' },
      { key: 'summary', label: 'dx.col.summary', sql: 'k.summary' },
      { key: 'owner', label: 'dx.col.owner', sql: 'u.display_name' },
      { key: 'status', label: 'xport.col.status', sql: 'k.status' },
      { key: 'due', label: 'dx.col.dueDate', sql: istDayText('k.due_at') },
      { key: 'escalated', label: 'dx.col.escalatedOn', sql: istDayText('k.escalated_at') },
      { key: 'closed_on', label: 'dx.col.closedOn', sql: istDayText('k.closed_at') },
      { key: 'closing_note', label: 'dx.col.closingNote', sql: 'k.closing_note' },
    ],
    filters: [enumFilter('status', 'xport.col.status', 'k.status', ['open', 'closed']), enumFilter('source', 'dx.col.source', 'k.source', ['thread', 'office', 'family'])],
    orderBy: 'k.created_at, k.complaint_id',
  },
  {
    id: 'tickets', label: 'dx.set.tickets', school: 'x.school_id',
    from: `support_tickets x left join users u on u.school_id = x.school_id and u.user_id = x.raised_by`,
    date: { kind: 'day', sql: istDay('x.created_at') },
    columns: [
      { key: 'raised_on', label: 'dx.col.raisedOn', sql: istDayText('x.created_at') },
      { key: 'raised_by', label: 'dx.col.raisedBy', sql: 'u.display_name' },
      { key: 'category', label: 'dx.col.category', sql: 'x.category' },
      { key: 'module', label: 'dx.col.module', sql: 'x.module_id' },
      { key: 'subject', label: 'dx.col.subject', sql: 'x.subject' },
      { key: 'status', label: 'xport.col.status', sql: 'x.status' },
      { key: 'resolved_on', label: 'dx.col.resolvedOn', sql: istDayText('x.resolved_at') },
    ],
    filters: [
      enumFilter('status', 'xport.col.status', 'x.status', ['open', 'in_progress', 'waiting_on_school', 'resolved', 'closed']),
      enumFilter('category', 'dx.col.category', 'x.category', ['not_working', 'how_to', 'data_correction', 'sign_in', 'billing', 'other']),
    ],
    orderBy: 'x.created_at, x.ticket_id',
  },
  {
    id: 'events', label: 'dx.set.events', school: 'v.school_id',
    from: `school_events v`,
    date: { kind: 'day', sql: 'v.held_on' },
    columns: [
      { key: 'held_on', label: 'dx.col.heldOn', sql: 'v.held_on::text' },
      { key: 'starts_at', label: 'dx.col.startsAt', sql: `to_char(v.starts_at, 'HH24:MI')` },
      { key: 'title', label: 'dx.col.title', sql: 'v.title' },
      { key: 'details', label: 'dx.col.details', sql: 'v.details' },
      { key: 'status', label: 'xport.col.status', sql: 'v.status' },
      { key: 'classes', label: 'dx.col.classesCount', sql: 'cardinality(v.class_ids)::text' },
    ],
    filters: [enumFilter('status', 'xport.col.status', 'v.status', ['draft', 'invited', 'cancelled'])],
    orderBy: 'v.held_on, v.starts_at, v.event_id',
  },
];

export const datasetById = (id: string): DatasetDef | null => DATASETS.find((d) => d.id === id) ?? null;

// ---- the date range ----------------------------------------------------------------------------------------------
export const DATA_RANGE_MAX_DAYS = 3660;
const isRealDay = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const at = Date.parse(`${v}T00:00:00Z`);
  return !Number.isNaN(at) && new Date(at).toISOString().slice(0, 10) === v;
};
export type DataRange = { from: string; to: string } | null;
// No `from` and no `to`: all days (null). Two real days in order, at most ten years apart: that range. Anything else: refused.
export function readDataRange(from: string | null, to: string | null): { ok: true; range: DataRange } | { ok: false } {
  if (from === null && to === null) return { ok: true, range: null };
  if (!isRealDay(from) || !isRealDay(to) || from > to) return { ok: false };
  const days = (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000 + 1;
  return days > DATA_RANGE_MAX_DAYS ? { ok: false } : { ok: true, range: { from, to } };
}

// ---- filters and the query -----------------------------------------------------------------------------------------
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// The filters asked for (key -> value). An unknown key, an empty value, a value that is not a uuid / not one of the
// listed values: refused, never ignored (an ignored filter would give more rows than asked for). A filter with no
// listed values (the school's own exam types) is checked for shape.
export function readFilters(ds: DatasetDef, asked: Record<string, string>): { ok: true; filters: Record<string, string> } | { ok: false; key: string } {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(asked)) {
    const f = ds.filters.find((x) => x.key === key);
    if (!f || value === '') return { ok: false, key };
    if (f.kind === 'uuid' && !UUID.test(value)) return { ok: false, key };
    if (f.kind === 'enum' && (f.values.length > 0 ? !f.values.includes(value) : !/^[a-z][a-z0-9_]{1,39}$/.test(value))) return { ok: false, key };
    out[key] = value;
  }
  return { ok: true, filters: out };
}

export function buildDatasetQuery(ds: DatasetDef, schoolId: string, filters: Record<string, string>, range: DataRange): { text: string; values: string[] } {
  const values: string[] = [];
  const bind = (v: string) => {
    values.push(v);
    return `$${values.length}`;
  };
  const where = [`${ds.school} = ${bind(schoolId)}`];
  if (range && ds.date) {
    const a = `${bind(range.from)}::date`;
    const b = `${bind(range.to)}::date`;
    where.push(ds.date.kind === 'day' ? `${ds.date.sql} between ${a} and ${b}` : `${ds.date.from} <= ${b} and ${ds.date.to} >= ${a}`);
  }
  for (const f of ds.filters) {
    const v = filters[f.key];
    if (v !== undefined) where.push(f.sql(bind(v)));
  }
  // The staff list is this school's accounts only: never a platform admin, never a parent.
  if (ds.id === 'staff') where.push(`u.role <> 'super_admin' and m.role::text <> 'parent'`);
  // A guardian merged into another is the other one's row.
  if (ds.id === 'guardians') where.push('p.merged_into is null');
  const select = ds.columns.map((c, i) => `${c.sql} as c${i}`).join(', ');
  return { text: `select ${select} from ${ds.from} where ${where.join(' and ')} order by ${ds.orderBy}`, values };
}

// ---- what the screen is told ------------------------------------------------------------------------------------------
// The registry without its SQL: what the "Download data" screen draws its choices from.
export type DatasetInfo = {
  id: DatasetId;
  label: MessageKey;
  dated: boolean;
  filters: { key: string; label: MessageKey; kind: 'uuid' | 'enum'; source: 'classes' | 'subjects' | null; values: readonly string[] }[];
};
export function datasetCatalogue(): DatasetInfo[] {
  return DATASETS.map((d) => ({
    id: d.id,
    label: d.label,
    dated: d.date !== null,
    filters: d.filters.map((f) => ({ key: f.key, label: f.label, kind: f.kind, source: f.kind === 'uuid' ? f.source : null, values: f.kind === 'enum' ? f.values : [] })),
  }));
}
