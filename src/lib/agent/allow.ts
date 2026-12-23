// The only fields of a school record the agent's model may be sent. A field that is not here is left out, so a column
// added later stays hidden until someone adds it here on purpose. Names are in snake_case; camelCase is read as the same.
// Record ids have their own list (ALLOWED_IDS): a listed id travels only as a request-scoped reference (redact.ts), and
// an id column nobody listed is hidden like any other unknown field.

export type Context = 'student' | 'staff' | 'academic' | 'attendance' | 'fees' | 'communication' | 'other';

const set = (s: string) => s.trim().split(/\s+/);
const COMMON = set(`status kind type date day month count total title label position state source ok active is_active
  created_at published published_at board_id from_date to_date start_date end_date due_date summary items rows results data
  students classes sections subjects staff teachers exams sessions periods entries lines attendance fees notices
  homework enquiries defaulters timetable child children changes added removed
  class_name section_name subject_name teacher_name staff_name exam_name head_name class_teacher_name section grade`);

const BY_CONTEXT: Record<Context, string[]> = {
  student: set(`name display_name student_name first_name last_name full_name child_name guardian_name parent_name father mother relation stage next_step next_follow_up`),
  staff: set(`name display_name designation role employment_type joining_date`),
  academic: set(`name display_name subject exam_type term component score marks max_marks percentage rank chapter chapter_no topic units weekday period class_level due done checked not_done unchecked taught student_count`),
  attendance: set(`name present absent late leave marked mark for_date leave_code locked percentage`),
  fees: set(`name amount_minor net_minor paid_minor due_minor balance_minor paid period_key is_late_fee is_mandatory due`),
  communication: set(`reached delivered read held in_app on_its_way to_send sent_today sent_week replied waiting answered`),
  other: set(`name`),
};

export const ALLOWED: Record<Context, ReadonlySet<string>> = Object.fromEntries(
  Object.entries(BY_CONTEXT).map(([c, keys]) => [c, new Set([...COMMON, ...keys])])
) as unknown as Record<Context, ReadonlySet<string>>;

const COMMON_IDS = set(`id student_id class_id class_ids section_id session_id subject_id user_id`);
const IDS_BY_CONTEXT: Record<Context, string[]> = {
  student: set(`enquiry_id parent_id guardian_id owner_id`),
  staff: set(`teacher_id teacher_user_id class_teacher_id leave_id request_id`),
  academic: set(`exam_id paper_id unit_id book_id homework_id target_id teacher_id teacher_user_id class_teacher_id version_id proposal_id`),
  attendance: set(`attendance_id request_id`),
  fees: set(`fee_id head_id receipt_id concession_id request_id`),
  communication: set(`notice_id`),
  other: [],
};
export const ALLOWED_IDS: Record<Context, ReadonlySet<string>> = Object.fromEntries(
  Object.entries(IDS_BY_CONTEXT).map(([c, keys]) => [c, new Set([...COMMON_IDS, ...keys])])
) as unknown as Record<Context, ReadonlySet<string>>;

// A catalog module, a nested key or a table name decides which list applies below it.
export function contextOf(word: string, otherwise: Context = 'other'): Context {
  const w = word.toLowerCase();
  if (/attendance|present|absent/.test(w)) return 'attendance';
  if (/student|child|ward|enquir|admission|guardian|parent|famil|sibling|candidate|defaulter/.test(w)) return 'student';
  if (/staff|teacher|payroll|^hr$|^leaves?$/.test(w)) return 'staff';
  if (/fee|concession|invoice/.test(w)) return 'fees';
  if (/class|section|subject|exam|academic|timetable|homework|syllabus|session|term/.test(w)) return 'academic';
  if (/communication|notice|message|inbox/.test(w)) return 'communication';
  return otherwise;
}
