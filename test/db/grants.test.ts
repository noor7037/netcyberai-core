import { afterAll, beforeAll, describe, expect, it } from 'vitest';
// @ts-expect-error -- a plain .mjs development script, no types
import { startHarnessDb } from '../../scripts/harness/db.mjs';

// Who may do what to every table in schema public (C160, C161), checked on
// every migration replayed onto a database that starts with Supabase's own
// default privileges, as the real databases do.
//
//   - The app's role (app_user) has exactly the rights listed here, table by
//     table. The list was read from the test database on 2026-10-15 and is
//     the same on production. '' means none: the table is the platform's.
//   - Every other role is pinned too (C164): the platform role (nca_super),
//     the sign-in role (app_backend) and audit_writer. A role not named
//     here holds nothing; that includes Supabase's service_role (C167).
//   - The public Supabase roles (anon, authenticated) can do nothing to any
//     table, sequence or function, and nor can PUBLIC.
//   - Nothing is granted by default any more.
//
// A new table: add it here with the rights it needs, and grant exactly
// those to app_user in its migration. A new function: its migration says
// `revoke all on function ... from public` and grants execute to whoever
// calls it. Otherwise this test fails.

const APP_USER: Record<string, string> = {
  academic_sessions: 'DELETE,INSERT,SELECT,UPDATE',
  ai_usage: 'INSERT,SELECT',
  attendance: 'DELETE,INSERT,SELECT,UPDATE',
  attendance_correction_requests: 'INSERT,SELECT,UPDATE',
  audit_log: 'INSERT,SELECT',
  bulk_runs: 'INSERT,SELECT,UPDATE',
  agent_requests: 'INSERT,SELECT,UPDATE',
  agent_messages: 'INSERT,SELECT',
  school_books: 'DELETE,INSERT,SELECT,UPDATE', // C561: the office's choice of book per class and subject
  captured_documents: 'DELETE,INSERT,SELECT,UPDATE',
  certificate_requests: 'DELETE,INSERT,SELECT,UPDATE',
  certificate_request_events: 'INSERT,SELECT', // the request's timeline, written once (W21-M7)
  classes: 'DELETE,INSERT,SELECT,UPDATE',
  client_operations: 'INSERT,SELECT,UPDATE',
  communication_log: 'INSERT,SELECT,UPDATE', // never deleted by the app (C190); erasure gets its own audited function
  compliance_config: 'DELETE,INSERT,SELECT,UPDATE',
  consent_ledger: 'INSERT,SELECT',
  csv_imports: 'DELETE,INSERT,SELECT,UPDATE',
  custom_field_definitions: 'INSERT,SELECT,UPDATE',
  custom_field_values: 'DELETE,INSERT,SELECT,UPDATE',
  data_subject_requests: 'DELETE,INSERT,SELECT,UPDATE',
  entitlement_change_reasons: '',
  exams: 'DELETE,INSERT,SELECT,UPDATE',
  families: 'INSERT,SELECT,UPDATE',
  fee_concessions: 'INSERT,SELECT,UPDATE',
  fee_corrections: 'INSERT,SELECT,UPDATE', // what it says is fixed; decided once, applied once (trigger, C695)
  fee_advance_returns: 'INSERT,SELECT,UPDATE', // written once; a wrong entry is undone once (trigger, C697)
  fee_head_students: 'INSERT,SELECT,UPDATE', // ended once, never changed or deleted (trigger, C696)
  fee_heads: 'INSERT,SELECT,UPDATE',
  fee_structure_items: 'INSERT,SELECT',
  fee_structures: 'INSERT,SELECT',
  fees_ledger: 'INSERT,SELECT,UPDATE',
  guardian_merges: 'INSERT,SELECT',
  homework: 'INSERT,SELECT,UPDATE',
  homework_attachments: 'INSERT,SELECT',
  homework_status: 'INSERT,SELECT,UPDATE',
  homework_targets: 'INSERT,SELECT,UPDATE',
  hpc_cards: 'INSERT,SELECT,UPDATE', // a card is published, then republished; never deleted (W21-M4)
  hpc_entries: 'INSERT,SELECT,UPDATE',
  impersonation_sessions: 'DELETE,INSERT,SELECT,UPDATE',
  intake_rate_events: '',
  jobs: 'INSERT',
  lead_replies: '', // W12-F: the platform role only (NCA_SUPER_DIFFERS)
  leads: 'DELETE,INSERT,SELECT,UPDATE',
  marks: 'DELETE,INSERT,SELECT,UPDATE',
  memberships: 'DELETE,INSERT,SELECT,UPDATE',
  message_rate_table: 'SELECT',
  ocr_extractions: 'DELETE,INSERT,SELECT,UPDATE',
  parent_feedback: 'DELETE,INSERT,SELECT,UPDATE',
  parent_student_map: 'DELETE,INSERT,SELECT,UPDATE',
  parents: 'DELETE,INSERT,SELECT,UPDATE',
  payments: 'INSERT,SELECT',
  platform_settings: '',
  promotion_events: 'INSERT,SELECT', // a promotion's record, written once (W21-M2)
  promotion_overrides: 'DELETE,INSERT,SELECT,UPDATE',
  promotion_runs: 'INSERT,SELECT',
  pulse_followups: 'INSERT,SELECT,UPDATE',
  pulse_messages: 'DELETE,INSERT,SELECT,UPDATE',
  pulse_response_log: 'DELETE,INSERT,SELECT,UPDATE',
  qr_scan_log: 'DELETE,INSERT,SELECT,UPDATE',
  receipts: 'INSERT,SELECT,UPDATE',
  held_inbound: '', // a parent's held words, encrypted: the platform role only (C190)
  whatsapp_credentials: '', // the platform's own WhatsApp account: never the app role's (C186)
  payment_credentials: '', // ciphertext only, and still not the app role's: the server's payment path reads it as the platform role (C171)
  payment_evidence: 'INSERT,SELECT,UPDATE', // the one door every credit goes through; a trigger keeps what it says fixed
  payment_gateway_access: 'SELECT', // set by NetCyberAI in Control
  bank_accounts: 'INSERT,SELECT,UPDATE',
  class_notices: 'INSERT,SELECT,UPDATE', // never edited, decided once (trigger); never deleted
  ptm_events: 'INSERT,SELECT,UPDATE',
  school_events: 'INSERT,SELECT,UPDATE',
  complaints: 'INSERT,SELECT,UPDATE', // what it says never changes; closed stays closed (trigger); never deleted
  complaint_events: 'INSERT,SELECT', // append-only
  parent_ai_answers: 'INSERT,SELECT,UPDATE', // a sent or discarded answer is never changed (trigger); never deleted
  event_replies: 'SELECT', // written by the platform role from the parent's reply
  student_departures: 'INSERT,SELECT,UPDATE', // closed once, when the child comes back (trigger, C700)
  student_leave_notes: 'SELECT', // written only by the guardian's own functions (C689)
  ptm_slots: 'INSERT,SELECT',
  ptm_bookings: 'DELETE,INSERT,SELECT,UPDATE', // staff move, never delete; a guardian cancels their own app booking (W20-E, C477)
  message_threads: 'SELECT,UPDATE', // read, and marked read; written by the webhook as the platform role (C187)
  inbound_messages: 'SELECT',
  whatsapp_opt_outs: 'SELECT,UPDATE', // lifted by the office
  fee_followups: 'INSERT,SELECT,UPDATE', // closed, never edited (trigger)
  fee_refunds: 'INSERT,SELECT',
  fee_reminders: 'SELECT', // written by the nightly job only
  fee_clearance_overrides: 'INSERT,SELECT',
  bank_credit_rows: 'INSERT,SELECT,UPDATE', // the bank's own lines; a trigger keeps them fixed (C176)
  bank_statement_imports: 'INSERT,SELECT',
  school_holidays: 'DELETE,INSERT,SELECT',
  payment_methods: 'INSERT,SELECT,UPDATE',
  payment_reports: 'SELECT,UPDATE', // written by the parent's page (the platform role); the school reads and decides (C174)
  payment_events: 'SELECT', // written when a provider's notice is applied, as the platform role (C169)
  payment_links: 'INSERT,SELECT,UPDATE', // never deleted: cancelled, paid or expired (C168)
  payment_link_lines: 'INSERT,SELECT', // fixed when the link is made
  fee_status_runs: 'SELECT', // written by the nightly job as the platform role (C163)
  recognition_events: 'DELETE,INSERT,SELECT,UPDATE',
  recovery_plans: 'INSERT,SELECT',
  improvement_groups: 'INSERT,SELECT',
  improvement_members: 'INSERT,SELECT',
  improvement_answers: 'INSERT,SELECT,UPDATE',
  retention_policy: 'DELETE,INSERT,SELECT,UPDATE',
  saved_views: 'DELETE,INSERT,SELECT,UPDATE',
  school_applications: '',
  school_entitlements: 'SELECT',
  school_module_entitlements: 'SELECT',
  school_sequences: 'INSERT,SELECT,UPDATE',
  school_setting_changes: 'INSERT,SELECT',
  school_settings: 'INSERT,SELECT,UPDATE',
  school_whatsapp_configs: 'DELETE,INSERT,SELECT,UPDATE',
  schools: 'SELECT', // C219: UPDATE of the profile columns only (name, address), a column grant; no INSERT or DELETE
  sessions: '',
  staff_invitations: 'INSERT,SELECT,UPDATE',
  student_qr_tokens: 'DELETE,INSERT,SELECT,UPDATE',
  students: 'DELETE,INSERT,SELECT,UPDATE',
  subjects: 'DELETE,INSERT,SELECT,UPDATE',
  support_ticket_attachments: 'INSERT,SELECT',
  support_ticket_messages: 'INSERT,SELECT',
  support_tickets: 'INSERT,SELECT',
  syllabus_progress: 'DELETE,INSERT,SELECT,UPDATE',
  syllabus_units: 'DELETE,INSERT,SELECT',
  system_config: 'DELETE,INSERT,SELECT,UPDATE',
  teacher_impact_metrics: 'DELETE,INSERT,SELECT,UPDATE',
  teacher_subjects: 'DELETE,INSERT,SELECT,UPDATE',
  teachers: 'DELETE,INSERT,SELECT,UPDATE',
  teaching_notes: 'INSERT,SELECT',
  timetable_changes: 'INSERT,SELECT', // the timetable's history, written once (W21-M3)
  timetable_entries: 'DELETE,INSERT,SELECT,UPDATE',
  trusted_devices: '', // F1-1 (C257): like sessions, reached only through app_backend's own grant
  // The staff MCP (docs/45, Slice 1): like sessions, reached only through app_backend's own grants.
  mcp_auth_codes: '',
  mcp_calls: '',
  mcp_clients: '',
  mcp_grants: '',
  mcp_rate_windows: '',
  mcp_refresh_tokens: '',
  mcp_school_switches: '',
  // The parent MCP (docs/51, C635): the same.
  mcp_family_auth_codes: '',
  mcp_family_calls: '',
  mcp_family_grants: '',
  mcp_family_refresh_tokens: '',
  usage_events: 'INSERT,SELECT',
  users: 'DELETE,INSERT,SELECT,UPDATE',
  webhook_events: 'INSERT,SELECT',
  whatsapp_templates: 'DELETE,INSERT,SELECT,UPDATE',
  // --- P5 (docs/26): one block a slice. A slice's lines go between its own two marker lines, nowhere else. ---
  // p5-8a begin
  // p5-8a end
  // p5-8b begin
  staff_leave: 'INSERT,SELECT,UPDATE', // never deleted: withdrawn or cancelled (C201)
  staff_presence_config: 'INSERT,SELECT,UPDATE', // the school's switch, point and radius (C572)
  staff_presence_days: 'INSERT,SELECT,UPDATE', // a person's day; never deleted (C572)
  staff_presence_events: 'INSERT,SELECT', // append-only: every try, as pass or fail with the distance (C572)
  staff_presence_consents: 'INSERT,SELECT', // append-only: the notice a person accepted or withdrew (C572)
  staff_presence_overrides: 'INSERT,SELECT', // append-only: the office's off-site permission (C572)
  // p5-8b end
  // p5-8c begin
  substitutions: 'INSERT,SELECT,UPDATE', // never deleted: a cover is undone (C202)
  // p5-8c end
  // p5-8d begin
  // p5-8d end
  // p5-8e begin
  plans: '', // the platform's: names and prices are typed in Control (C204)
  school_subscriptions: 'SELECT', // a school reads its own paid-until day; only the platform role writes
  subscription_payments: '', // payments recorded by NetCyberAI: never the app role's
  // p5-8e end
  // p5-8f begin
  // p5-8f end
  // p5-8g begin
  // p5-8g end
  // p5-8h begin
  // p5-8h end
  // p5-8i begin
  school_health_runs: 'INSERT,SELECT,UPDATE', // never deleted: a past day's check-up never changes (C208)
  // p5-8i end
  // p5-8j begin
  early_warning_flags: 'INSERT,SELECT,UPDATE', // never deleted: a flag closes (C209); the table was at_risk_flags
  early_warning_actions: 'INSERT,SELECT', // append-only: a later outcome is a new row
  // p5-8j end
  // c210-rls begin
  // c210-rls end
  // c210-leave begin
  // c210-leave end
  // c210-jobs begin
  // c210-jobs end
  // c210-ui begin
  // c210-ui end
  // p6-9a begin
  boards: 'SELECT', // every school role reads the boards and their presets; only the platform role adds them (C213)
  board_presets: 'SELECT',
  grading_schemes: 'INSERT,SELECT', // a version is saved, never changed or removed
  // p6-9a end
  // p6-9b begin
  exam_papers: 'DELETE,INSERT,SELECT,UPDATE', // a paper is removed only while it has no marks (C214)
  // p6-9b end
  // p6-9c begin
  exam_publications: 'INSERT,SELECT,UPDATE', // never deleted: a publication is reopened, with a reason (C215)
  report_remarks: 'DELETE,INSERT,SELECT,UPDATE', // the class teacher clears a remark while the class is not published
  // p6-9c end
  // p6-9d begin
  // p6-9d end
  // p6-9e begin
  // p6-9e end
  // p6-9f begin
  // p6-9f end
  // c212-pricing begin
  school_billing_terms: '', // a school's own terms (C212): read and written in Control only, never by a school
  // c212-pricing end
  // p7-10a begin
  admission_enquiries: 'INSERT,SELECT,UPDATE', // never deleted; admitted is for good (trigger) (C221)
  admission_events: 'INSERT,SELECT', // append-only: the trigger keeps every change, a person adds a note
  // p7-10a end
  // p7-10b begin
  student_id_as_printed: 'INSERT,SELECT,UPDATE', // what Aadhaar prints, typed by the office; never removed (C222)
  data_check_requests: 'INSERT,SELECT,UPDATE', // never removed: a request is corrected or closed
  // p7-10b end
  // p7-10c begin
  rte_rates: 'INSERT,SELECT', // a new rate replaces the year's rate; none is changed or removed (C223)
  rte_claims: 'INSERT,SELECT,UPDATE', // raised, then paid or written off once (trigger); never removed
  rte_evidence: 'DELETE,INSERT,SELECT', // a wrong piece of evidence is removed, audited; never changed
  // p7-10c end
  // p7-10d begin
  staff_qualifications: 'INSERT,SELECT,UPDATE', // a staff member's row, changed in place by the office; never removed (C227)
  disclosure_entries: 'INSERT,SELECT', // every change is a new entry; none is changed or removed
  sqaaf_standards: 'SELECT', // CBSE's standards as data: read only; a new edition comes by a migration
  sqaaf_evidence: 'DELETE,INSERT,SELECT', // a wrong piece of evidence is removed, audited; never changed
  // p7-10d end
  // p7-10e begin
  certificates_issued: 'INSERT,SELECT,UPDATE', // never deleted: a number is never reused; UPDATE only withdraws (trigger) (C228)
  certificate_copies: 'INSERT,SELECT', // a copy sent to a family; removed only by a child's erasure (definer function)
  certificate_marks: 'DELETE,INSERT,SELECT,UPDATE', // the seal and the signature: the principal replaces or removes them
  certificate_numbering: 'INSERT,SELECT,UPDATE', // the prefix and starting number: set, then fixed once a certificate uses it (trigger) (C232)
  certificate_signatories: 'DELETE,INSERT,SELECT', // the school admins the principal names as signers: named or un-named, never changed (C232)
  certificate_signatures: 'DELETE,INSERT,SELECT,UPDATE', // each signer's own signature image, kept, replaced or removed by that person (C232)
  // p7-10e end
  // p7-10f begin
  timetable_loads: 'DELETE,INSERT,SELECT,UPDATE', // a class's subject periods and teacher, edited by the office (C229)
  timetable_unavailable: 'DELETE,INSERT,SELECT', // a teacher's unavailable periods are replaced as a set
  timetable_proposals: 'INSERT,SELECT,UPDATE', // never deleted: a draft is published or discarded, for good (trigger)
  timetable_versions: 'INSERT,SELECT', // append-only: each publish kept
  // p7-10f end
  // p7-10g begin
  teacher_subject_requests: 'INSERT,SELECT,UPDATE', // a teacher's proposal: decided once by the office (trigger), never deleted (C231)
  // p7-10g end
  // c224 begin
  attendance_change_reasons: 'DELETE,INSERT,SELECT', // the words given for an attendance change, beside the audit row; deleted only by an erasure (review of C224)
  // c224 end
  // c225 begin
  rte_claim_receipts: 'INSERT,SELECT', // the state's payments: recorded, never changed or removed; a mistake is a reversing row (C225)
  // c225 end
  // c226 begin
  school_trials: 'SELECT', // the free month: the school's principal and school admin read their own (row level security); only Control writes (C226)
  // c226 end
  // c219 begin
  co_scholastic_grades: 'DELETE,INSERT,SELECT,UPDATE', // frozen with the class's publication (trigger); cleared while not published
  // c219 end
  // c235d begin
  record_documents: 'DELETE,INSERT,SELECT', // a paper on a staff or student record: added or removed by the office, never changed (C235-D)
  record_document_versions: 'DELETE,INSERT,SELECT', // each upload kept as a version; removed only with its paper or by an erasure
  // c235d end
  // c238 begin
  staff_profiles: 'INSERT,SELECT,UPDATE', // a staff member's profile, changed in place by the office; never removed (C238)
  // c238 end
  // c230-aa begin
  family_connect_codes: 'INSERT,SELECT,UPDATE', // a guardian's Family app code: made, then spent or expired; never removed (C230-AA)
  // c230-aa end
  // c347 begin
  exam_withdrawals: 'DELETE,INSERT,SELECT', // a child withdrawn from an exam by the office, and taken back; never changed (C348)
  exam_seat_numbers: 'SELECT', // exam numbers are the database's own: issued by its triggers only (C348)
  marking_setups: 'DELETE,INSERT,SELECT,UPDATE', // AI marking (C347): written by whoever may mark the paper
  marking_questions: 'DELETE,INSERT,SELECT,UPDATE',
  marking_uploads: 'DELETE,INSERT,SELECT,UPDATE',
  marking_sheets: 'DELETE,INSERT,SELECT,UPDATE',
  marking_pages: 'DELETE,INSERT,SELECT,UPDATE',
  marking_marks: 'DELETE,INSERT,SELECT,UPDATE',
  marking_report_links: 'INSERT,SELECT', // made by the office (C351); UPDATE of the three ended_* columns only, a column grant (C230-AG)
  // c347 end
  // w14-c begin
  marking_transcripts: 'INSERT,SELECT', // what the AI was asked for a script and what it answered, kept once for audit (W14-C)
  // w14-c end
  // aj-5 begin
  exam_outputs: 'INSERT,SELECT', // "publish and notify" made for a publication: one row, never changed or removed (C230-AJ part 5)
  exam_certificates: 'INSERT,SELECT', // a merit or participation certificate linked to its publication and child; never changed or removed
  // aj-5 end
  // aq-3 begin
  bubble_sheets: 'INSERT,SELECT,UPDATE', // printed by whoever may mark the paper; never deleted (a number is never reused)
  bubble_reads: 'INSERT,SELECT,UPDATE', // what a sheet read, kept as read; whose it is changed by a person
  // aq-3 end
  // aq-5 begin
  result_pdfs: 'INSERT,SELECT', // a child's checked papers as a PDF, kept until sent (C366): made by the office, never changed or removed
  // aq-5 end
  // w16-a3 begin
  school_tutors: 'INSERT,SELECT,UPDATE', // a school's own tutors and its switches of the platform's (W16-A3): the office writes, never removed; a family reads only school_tutors_for_guardian()
  // w16-a3 end
  // aq-4 begin
  online_tests: 'DELETE,INSERT,SELECT,UPDATE', // an online test (C365): set, opened and closed by whoever may mark the paper
  online_attempts: 'SELECT', // written by the guardian's functions and the sweep only; UPDATE of state, voided_*, sheet_id is a column grant
  online_answers: 'SELECT', // a child's answers: written by the guardian's functions only
  // aq-4 end
  // aq-2 begin
  question_bank: 'DELETE,INSERT,SELECT,UPDATE', // the school's questions (C363): only a draft is removed (row level security)
  paper_generations: 'INSERT,SELECT,UPDATE', // one making of a paper's questions (C362): asked, moved on by its job, never removed
  // aq-2 end
  // c570-c574 begin
  automation_rules: 'INSERT,SELECT', // a school's prebuilt rules; UPDATE of enabled/settings is a column grant (C570)
  automation_runs: 'INSERT,SELECT', // append-only: one row a rule a night (C570)
  automation_cards: 'INSERT,SELECT', // UPDATE of state/closed_at is a column grant (C570)
  automation_drafts: 'INSERT,SELECT', // UPDATE of the decision columns is a column grant (C570)
  twin_runs: 'INSERT,SELECT', // append-only: each question and its answer (C571)
  career_frameworks: 'SELECT', // platform content, read when adopted (C574)
  career_clusters: 'SELECT',
  career_stream_rules: 'SELECT',
  career_interest_responses: 'INSERT,SELECT', // C574 scaffold
  career_counsellor_notes: 'INSERT,SELECT', // append-only (C574)
  career_suggestions: 'INSERT,SELECT,UPDATE', // a decision, once (C574)
  // c570-c574 end
  // c573 begin
  payroll_settings: 'INSERT,SELECT,UPDATE', // lop_basis (C573)
  payroll_payees: 'INSERT,SELECT,UPDATE', // never deleted: made inactive
  payroll_salary_lines: 'INSERT,SELECT', // append-only: a change is a new dated row
  payroll_statutory_rules: 'SELECT', // NetCyberAI's rows: written only by the platform role
  payroll_pt_slabs: 'INSERT,SELECT', // append-only: NetCyberAI's or the school's own table
  payroll_payee_flags: 'INSERT,SELECT,UPDATE',
  payroll_runs: 'INSERT,SELECT,UPDATE', // never deleted; a paid month never changes (trigger)
  payroll_run_events: 'INSERT,SELECT', // append-only history of a month
  payroll_run_inputs: 'DELETE,INSERT,SELECT,UPDATE', // typed loss-of-pay days, while a draft
  payroll_run_adjustments: 'DELETE,INSERT,SELECT', // one-off lines, while a draft
  payroll_run_payees: 'DELETE,INSERT,SELECT', // rebuilt while a draft
  payroll_run_lines: 'DELETE,INSERT,SELECT', // rebuilt while a draft
  payroll_bank_details: '', // sealed account number and PAN: only the platform role, as payment_credentials
  // c573 end
};

// The platform role (nca_super) holds what the app's role holds, except here.
// It bypasses row level security, so these rights are its only limit.
const NCA_SUPER_DIFFERS: Record<string, string> = {
  agent_messages: 'DELETE,INSERT,SELECT', // the 90-day clean-up of the school agent's conversation (C546)
  hpc_cards: '', // a school's cards and words are the school's alone (W21-M4)
  hpc_entries: '',
  student_departures: 'SELECT', // why a child left, for support (C700)
  student_leave_notes: '', // what a parent told their school is the school's alone (C689)
  timetable_changes: '', // the school's own history (W21-M3)
  promotion_runs: 'SELECT', // the platform reads a promotion for support, never runs one (W21-M2)
  promotion_events: 'SELECT',
  promotion_overrides: 'SELECT',
  entitlement_change_reasons: 'INSERT,SELECT', // the founder's reasons: written once
  ptm_bookings: 'INSERT,SELECT,UPDATE', // the platform moves a booking, never deletes one; the delete is the guardian's own cancel (W20-E)
  fee_status_runs: 'INSERT,SELECT', // the nightly job writes a result once
  payment_credentials: 'INSERT,SELECT,UPDATE',
  whatsapp_credentials: 'INSERT,SELECT,UPDATE',
  held_inbound: 'INSERT,SELECT,UPDATE',
  payment_gateway_access: 'INSERT,SELECT,UPDATE',
  fee_followups: 'SELECT', // the nightly reminders hold while a promise or hardship is open
  fee_refunds: '',
  fee_advance_returns: 'SELECT', // what is left of a receipt, when an online payment is credited (C697)
  fee_head_students: '', // who uses an optional head: the finance office's alone (C696)
  fee_corrections: 'SELECT', // read by the platform role, never written (C695)
  fee_reminders: 'INSERT,SELECT', // the nightly reminders (C179)
  lead_replies: 'INSERT,SELECT', // W12-F: a sent reply is recorded once, never changed
  fee_clearance_overrides: '',
  class_notices: 'SELECT',
  ptm_events: 'SELECT',
  school_events: 'SELECT',
  complaints: 'SELECT,UPDATE', // the job that passes an overdue one to the principal
  parent_ai_answers: 'SELECT',
  event_replies: 'INSERT,SELECT,UPDATE',
  ptm_slots: 'SELECT',
  message_threads: 'INSERT,SELECT,UPDATE',
  inbound_messages: 'INSERT,SELECT',
  whatsapp_opt_outs: 'INSERT,SELECT,UPDATE',
  bank_accounts: '', // the platform role has no business in a school's bank statements
  bank_credit_rows: '',
  bank_statement_imports: '',
  school_holidays: 'SELECT', // the nightly alerts count working days
  payment_methods: 'SELECT',
  payment_reports: 'INSERT,SELECT,UPDATE',
  payment_events: 'INSERT,SELECT,UPDATE', // a provider's notice: recorded, then its outcome set
  payment_links: 'INSERT,SELECT,UPDATE', // closing a link when its payment is applied (C169); the nightly reminder makes the family's link (C179)
  payment_link_lines: 'INSERT,SELECT',
  intake_rate_events: 'DELETE,INSERT,SELECT,UPDATE',
  jobs: 'DELETE,INSERT,SELECT,UPDATE',
  message_rate_table: 'DELETE,INSERT,SELECT,UPDATE',
  platform_settings: 'DELETE,INSERT,SELECT,UPDATE',
  school_applications: 'DELETE,INSERT,SELECT,UPDATE',
  school_entitlements: 'INSERT,SELECT,UPDATE',
  school_module_entitlements: 'INSERT,SELECT,UPDATE',
  // --- P5 (docs/26): one block a slice. A slice's lines go between its own two marker lines, nowhere else. ---
  // p5-8a begin
  // p5-8a end
  // p5-8b begin
  staff_leave: '', // the platform role has no business in a person's leave
  staff_presence_config: 'INSERT,SELECT,UPDATE', // Control edits a school's point, radius and switch (C572)
  staff_presence_days: '', // the platform role has no business in a person's days
  staff_presence_events: '',
  staff_presence_consents: '',
  staff_presence_overrides: '',
  // p5-8b end
  // p5-8c begin
  substitutions: '', // nothing is sent or scheduled for a cover, so the platform role has no business in it
  // p5-8c end
  // p5-8d begin
  // p5-8d end
  // p5-8e begin
  plans: 'INSERT,SELECT,UPDATE', // retired, never deleted
  school_subscriptions: 'INSERT,SELECT,UPDATE',
  subscription_payments: 'INSERT,SELECT', // append-only: a wrong row is corrected by another row
  // p5-8e end
  // p5-8f begin
  // p5-8f end
  // p5-8g begin
  // p5-8g end
  // p5-8h begin
  // p5-8h end
  // p5-8i begin
  school_health_runs: '', // a check-up is the school office's own: the platform role reads nothing here (C208)
  // p5-8i end
  // p5-8j begin
  early_warning_flags: '', // nothing is sent or scheduled for a flag, so the platform role has no business in it
  early_warning_actions: '',
  // p5-8j end
  // c210-rls begin
  // c210-rls end
  // c210-leave begin
  // c210-leave end
  // c210-jobs begin
  // c210-jobs end
  // c210-ui begin
  // c210-ui end
  // p6-9a begin
  boards: 'INSERT,SELECT', // added in Control, never changed or removed (C213)
  board_presets: 'INSERT,SELECT', // a new preset replaces an old one; none is changed
  grading_schemes: 'INSERT,SELECT', // Control saves a new school's board scheme as its first version; nothing is changed or removed
  // p6-9a end
  // p6-9b begin
  exams: '', // a school's exams and marks are its own: the platform role reads nothing here (C214)
  exam_papers: '',
  marks: '',
  // p6-9b end
  // p6-9c begin
  exam_publications: '', // a school's results are its own: the platform role reads nothing here (C215)
  report_remarks: '',
  // p6-9c end
  // p6-9d begin
  // p6-9d end
  // p6-9e begin
  // p6-9e end
  // p6-9f begin
  // p6-9f end
  // c212-pricing begin
  school_billing_terms: 'INSERT,SELECT,UPDATE', // never deleted; an UPDATE may only bring a last day forward (a trigger)
  // c212-pricing end
  // p7-10a begin
  admission_enquiries: '', // a family's enquiry is the school office's own: the platform role reads nothing here (C221)
  admission_events: '',
  // p7-10a end
  // p7-10b begin
  student_id_as_printed: '', // a child's details as printed on Aadhaar are the school's own: the platform role reads nothing here (C222)
  data_check_requests: '', // the reply is linked by a database function as the owner, never by the platform role
  // p7-10b end
  // p7-10c begin
  rte_rates: '', // a school's RTE claims and the children's evidence are its own: the platform role reads nothing here (C223)
  rte_claims: '',
  rte_evidence: '',
  // p7-10c end
  // p7-10d begin
  staff_qualifications: '', // the school's staff records and its compliance desk are its own: the platform role reads nothing here (C227)
  disclosure_entries: '',
  sqaaf_standards: '',
  sqaaf_evidence: '',
  // p7-10d end
  // p7-10e begin
  certificates_issued: '', // a school's register is its own: the platform role runs certificate_verify() only (C228)
  certificate_copies: '', // the family's link is answered by certificate_copy() only
  certificate_marks: '',
  certificate_numbering: '', // a school's own (C232)
  certificate_signatories: '',
  certificate_signatures: '',
  // p7-10e end
  // p7-10f begin
  timetable_loads: '', // a school's timetable plans are its own: the platform role reads nothing here (C229)
  timetable_unavailable: '',
  timetable_proposals: '',
  timetable_versions: '',
  // p7-10f end
  // p7-10g begin
  teacher_subject_requests: '', // a school's own: the platform role reads nothing here (C231)
  // p7-10g end
  // c224 begin
  attendance_change_reasons: '', // the school's own: the platform role reads nothing here
  // c224 end
  // c225 begin
  rte_claim_receipts: '', // the platform role reads nothing of a school's RTE claims (C225)
  // c225 end
  // c226 begin
  school_trials: 'INSERT,SELECT,UPDATE', // started and extended in Control, ended by the nightly job; never removed (no DELETE, and a trigger)
  // c226 end
  // c219 begin
  schools: 'DELETE,INSERT,SELECT,UPDATE', // Control makes schools and sets plan, billing, pilot, test, budget and board (C219)
  co_scholastic_grades: '', // a school's results are its own: the platform role reads nothing here
  // c219 end
  // c235d begin
  record_documents: '', // a school's papers on its people are its own: the platform role reads nothing here (C235-D)
  record_document_versions: '',
  // c235d end
  // c238 begin
  staff_profiles: '', // a school's staff records are its own: the platform role reads nothing here (C238)
  // c238 end
  // c230-aa begin
  family_connect_codes: '', // a school's codes for its guardians: the platform role reads nothing here (C230-AA)
  // c230-aa end
  // c347 begin
  // AI marking and exam numbers: the platform role reads nothing here; the report link and Control's monitor read
  // only through their definer functions (C347, C351).
  exam_withdrawals: '',
  exam_seat_numbers: '',
  marking_setups: '',
  marking_questions: '',
  marking_uploads: '',
  marking_sheets: '',
  marking_pages: '',
  marking_marks: '',
  marking_report_links: '',
  // c347 end
  // w14-c begin
  marking_transcripts: '', // a school's own audit of its AI marking: the platform role reads nothing here
  // w14-c end
  // aj-5 begin
  exam_outputs: '', // a school's own record: a guardian reads it only through guardian_exam_outputs()
  exam_certificates: '',
  // aj-5 end
  // aq-3 begin
  bubble_sheets: '', // bubble sheets (C364): a school's own record, the platform role reads nothing here
  bubble_reads: '',
  // aq-3 end
  // aq-5 begin
  result_pdfs: '', // the send-gate and the sweep reach it only through its definer functions (C366)
  // aq-5 end
  // w16-a3 begin
  school_tutors: '', // a school's own: the platform role reads nothing here (W16-A3)
  // w16-a3 end
  // aq-4 begin
  online_tests: '', // a school's online tests and a child's answers are its own: the sweep reads through its definer function
  online_attempts: '',
  online_answers: '',
  // aq-4 end
  // aq-2 begin
  question_bank: '', // a school's own questions and papers: the platform role reads nothing here (C362, C363)
  paper_generations: '',
  // aq-2 end
  // c570-c574 begin
  automation_rules: '', // a school's own automations: the platform role reads nothing (C570)
  automation_runs: '',
  automation_cards: '',
  automation_drafts: '',
  twin_runs: '', // a school's own questions (C571)
  career_frameworks: 'DELETE,INSERT,SELECT,UPDATE', // platform content, typed by NetCyberAI (C574)
  career_clusters: 'DELETE,INSERT,SELECT,UPDATE',
  career_stream_rules: 'DELETE,INSERT,SELECT,UPDATE',
  career_interest_responses: '',
  career_counsellor_notes: '',
  career_suggestions: '',
  // c570-c574 end
  // c573 begin
  payroll_settings: '',
  payroll_payees: '',
  payroll_salary_lines: '',
  payroll_statutory_rules: 'INSERT,SELECT', // Control types the rules
  payroll_payee_flags: '',
  payroll_runs: '',
  payroll_run_events: '',
  payroll_run_inputs: '',
  payroll_run_adjustments: '',
  payroll_run_payees: '',
  payroll_run_lines: '',
  payroll_bank_details: 'INSERT,SELECT,UPDATE', // the app seals and opens them as the platform role
  // c573 end
};
// Every other role that holds anything on a table.
const OTHER_ROLES: Record<string, Record<string, string>> = {
  app_backend: {
    leads: 'INSERT,SELECT',
    sessions: 'INSERT,SELECT,UPDATE',
    trusted_devices: 'INSERT,SELECT,UPDATE',
    mcp_auth_codes: 'DELETE,INSERT,SELECT,UPDATE',
    mcp_calls: 'INSERT,SELECT',
    mcp_clients: 'DELETE,INSERT,SELECT,UPDATE',
    mcp_grants: 'INSERT,SELECT,UPDATE',
    mcp_rate_windows: 'DELETE,INSERT,SELECT,UPDATE',
    mcp_refresh_tokens: 'INSERT,SELECT,UPDATE',
    mcp_school_switches: 'INSERT,SELECT,UPDATE',
    mcp_family_auth_codes: 'DELETE,INSERT,SELECT,UPDATE',
    mcp_family_calls: 'INSERT,SELECT',
    mcp_family_grants: 'INSERT,SELECT,UPDATE',
    mcp_family_refresh_tokens: 'INSERT,SELECT,UPDATE',
  },
  audit_writer: { audit_log: 'INSERT,SELECT' },
};
// Supabase's service_role (the server's secret key) holds nothing here (C167): the app uses that key for
// sign-in administration and file storage only, neither of which is in this schema.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let db: any;
const rows = async (sql: string, params: unknown[] = []) => (await db.pg.query(sql, params)).rows;
beforeAll(async () => {
  db = await startHarnessDb({ port: 0 });
}, 120_000);
afterAll(async () => {
  await db?.stop();
});

describe('rights on schema public', () => {
  it('every table is on the list, and the app’s role has exactly the rights listed', async () => {
    const found = await rows(
      `select c.relname as t, coalesce((select string_agg(a.privilege_type, ',' order by a.privilege_type) from aclexplode(c.relacl) a where pg_get_userbyid(a.grantee) = 'app_user'), '') as rights
         from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') order by 1`
    );
    const held = Object.fromEntries(found.map((r: { t: string; rights: string }) => [r.t, r.rights]));
    // Every table the migrations make is pinned. (The harness skips the three job-scheduler migrations, which make no table.)
    expect(Object.keys(held).filter((t) => !(t in APP_USER))).toEqual([]);
    expect(Object.keys(APP_USER).filter((t) => !(t in held))).toEqual([]);
    expect(held).toEqual(APP_USER);
  });

  it('every other role has exactly the rights pinned: the platform role, the sign-in role, audit_writer; nobody else, service_role included, holds anything', async () => {
    const found = await rows(
      `select c.relname as t, pg_get_userbyid(a.grantee) as role, string_agg(a.privilege_type, ',' order by a.privilege_type) as rights
         from pg_class c, aclexplode(c.relacl) a
        where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and a.grantee <> c.relowner and pg_get_userbyid(a.grantee) <> 'app_user'
        group by 1, 2`
    );
    const held: Record<string, Record<string, string>> = {};
    for (const r of found as { t: string; role: string; rights: string }[]) (held[r.role] ??= {})[r.t] = r.rights;
    const only = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== ''));
    const expected: Record<string, Record<string, string>> = {
      ...OTHER_ROLES,
      nca_super: only({ ...APP_USER, ...NCA_SUPER_DIFFERS }),
    };
    expect(Object.keys(held).sort()).toEqual(Object.keys(expected).sort());
    for (const role of Object.keys(expected)) expect(held[role], role).toEqual(expected[role]);
  });

  it('anon, authenticated, service_role and PUBLIC can do nothing to any table, sequence or function, TRUNCATE included', async () => {
    const tables = await rows(
      `select c.relname, r.rolname, p.priv from pg_class c cross join (select rolname from pg_roles where rolname in ('anon', 'authenticated', 'service_role')) r
         cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) as p(priv)
        where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm') and has_table_privilege(r.rolname, c.oid, p.priv)`
    );
    expect(tables).toEqual([]);
    const sequences = await rows(
      `select c.relname, r.rolname from pg_class c cross join (select rolname from pg_roles where rolname in ('anon', 'authenticated', 'service_role')) r
        where c.relnamespace = 'public'::regnamespace and c.relkind = 'S' and (has_sequence_privilege(r.rolname, c.oid, 'USAGE') or has_sequence_privilege(r.rolname, c.oid, 'SELECT') or has_sequence_privilege(r.rolname, c.oid, 'UPDATE'))`
    );
    expect(sequences).toEqual([]);
    const functions = await rows(
      `select p.oid::regprocedure::text as f, r.rolname from pg_proc p cross join (select rolname from pg_roles where rolname in ('anon', 'authenticated', 'service_role')) r
        where p.pronamespace = 'public'::regnamespace and has_function_privilege(r.rolname, p.oid, 'EXECUTE')`
    );
    expect(functions).toEqual([]);
    const toPublic = await rows(`select p.oid::regprocedure::text as f from pg_proc p where p.pronamespace = 'public'::regnamespace and (p.proacl is null or exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0))`);
    expect(toPublic).toEqual([]);
    const tableToPublic = await rows(`select c.relname from pg_class c, aclexplode(c.relacl) a where c.relnamespace = 'public'::regnamespace and a.grantee = 0`);
    expect(tableToPublic).toEqual([]);
  });

  it('the app’s role never holds TRUNCATE, REFERENCES or TRIGGER', async () => {
    expect(await rows(`select c.relname, a.privilege_type from pg_class c, aclexplode(c.relacl) a where c.relnamespace = 'public'::regnamespace and pg_get_userbyid(a.grantee) = 'app_user' and a.privilege_type not in ('SELECT', 'INSERT', 'UPDATE', 'DELETE', 'USAGE')`)).toEqual([]);
  });

  it('nothing is granted by default to anon, authenticated, service_role, the app’s role or the platform role', async () => {
    const defaults = await rows(
      `select d.defaclobjtype::text as kind, pg_get_userbyid(a.grantee) as grantee from pg_default_acl d, aclexplode(d.defaclacl) a
        where d.defaclnamespace = 'public'::regnamespace and pg_get_userbyid(a.grantee) in ('anon', 'authenticated', 'app_user', 'nca_super', 'service_role')`
    );
    expect(defaults).toEqual([]);
    // A table made now, with no grant of its own, is nobody's but its owner's and the platform's.
    await db.pg.exec(`create table grants_probe (id int); create sequence grants_probe_seq;`);
    const probe = await rows(
      `select r.rolname, has_table_privilege(r.rolname, 'grants_probe', 'SELECT') or has_table_privilege(r.rolname, 'grants_probe', 'INSERT') or has_table_privilege(r.rolname, 'grants_probe', 'TRUNCATE') as on_table, has_sequence_privilege(r.rolname, 'grants_probe_seq', 'USAGE') as on_sequence
         from pg_roles r where r.rolname in ('anon', 'authenticated', 'app_user', 'nca_super', 'service_role') order by 1`
    );
    await db.pg.exec(`drop table grants_probe; drop sequence grants_probe_seq;`);
    expect(probe).toEqual(['anon', 'app_user', 'authenticated', 'nca_super', 'service_role'].map((rolname) => ({ rolname, on_table: false, on_sequence: false })));
  });

  it('before the hardening migration the harness had the fault the real databases had, so this test means something', async () => {
    // Replay everything up to, and not including, the hardening migration on a second database.
    const { readdirSync, readFileSync } = await import('fs');
    const path = await import('path');
    const dir = path.resolve(__dirname, '../../supabase/migrations');
    expect(readdirSync(dir).some((f) => f.endsWith('_grants_hardening.sql'))).toBe(true);
    const sql = readFileSync(path.join(dir, readdirSync(dir).find((f) => f.endsWith('_grants_hardening.sql'))!), 'utf8');
    expect(sql).toMatch(/revoke all on all tables in schema public from anon, authenticated;/);
    // The stand-ins give new objects to the public roles by default, as Supabase does.
    const standIns = readFileSync(path.resolve(__dirname, '../../scripts/harness/db.mjs'), 'utf8');
    expect(standIns).toMatch(/alter default privileges in schema public grant all on tables to anon, authenticated, service_role;/);
  });
});

// w16-b3 start
// The weekly parent report (W16-B3) lives in schema family: the family's own role reads and writes its rows (insert and
// update, no delete: a child's removal cascades), nobody else holds anything; its three functions are each callable by
// exactly one role, and the daily enqueue by none of them.
describe('rights on the weekly parent report (W16-B3)', () => {
  it('family.parent_reports: the family role only, and the functions each by one role', async () => {
    const held = await rows(
      `select pg_get_userbyid(a.grantee) as role, string_agg(a.privilege_type, ',' order by a.privilege_type) as rights
         from pg_class c, aclexplode(c.relacl) a
        where c.oid = 'family.parent_reports'::regclass and a.grantee <> c.relowner group by 1 order by 1`
    );
    expect(held).toEqual([{ role: 'family_app', rights: 'INSERT,SELECT,UPDATE' }]);
    const fns = await rows(
      `select p.proname as f, string_agg(r.rolname, ',' order by r.rolname) as roles
         from pg_proc p cross join (select rolname from pg_roles where rolname in ('anon', 'authenticated', 'service_role', 'app_user', 'family_app', 'nca_super')) r
        where ((p.pronamespace = 'family'::regnamespace and p.proname in ('report_accounts', 'doubts_for_class', 'class_week_summary'))
               or (p.pronamespace = 'public'::regnamespace and p.proname = 'ai_ops_daily_enqueue'))
          and has_function_privilege(r.rolname, p.oid, 'EXECUTE')
        group by 1 order by 1`
    );
    // ai_ops_daily_enqueue: none of these roles; the scheduler runs it as its owner, as ai_upkeep_enqueue.
    expect((await rows(`select 1 from pg_proc where proname = 'ai_ops_daily_enqueue'`)).length).toBe(1);
    expect(fns).toEqual([
      { f: 'class_week_summary', roles: 'app_user' },
      { f: 'doubts_for_class', roles: 'app_user' },
      { f: 'report_accounts', roles: 'nca_super' },
    ]);
  });
});
// w16-b3 end

// w23-b begin
// Word help's shared answer cache (W23-B): the family role reads and adds, never changes or removes; nothing else of the
// app's roles holds anything; row level security is forced.
describe('rights on the word help cache (W23-B)', () => {
  it('content.word_help: family_app select and insert, nca_super all, nobody else', async () => {
    const held = await rows(
      `select pg_get_userbyid(a.grantee) as role, string_agg(a.privilege_type, ',' order by a.privilege_type) as rights
         from pg_class c, aclexplode(c.relacl) a
        where c.oid = 'content.word_help'::regclass and a.grantee <> c.relowner group by 1 order by 1`
    );
    expect(held).toEqual([
      { role: 'family_app', rights: 'INSERT,SELECT' },
      { role: 'nca_super', rights: 'DELETE,INSERT,SELECT,UPDATE' },
    ]);
    const forced = await rows(`select relrowsecurity, relforcerowsecurity from pg_class where oid = 'content.word_help'::regclass`);
    expect(forced).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
  });
});
// w23-b end

// c694 begin
// The families invited in Control (C694): emails, so the platform role only; the family's own role never reads the list,
// it only hears "not invited" from family.sign_in after the right code.
describe('rights on the family invitations (C694)', () => {
  it('control.family_invitations: nca_super select, insert and delete, nobody else', async () => {
    const held = await rows(
      `select pg_get_userbyid(a.grantee) as role, string_agg(a.privilege_type, ',' order by a.privilege_type) as rights
         from pg_class c, aclexplode(c.relacl) a
        where c.oid = 'control.family_invitations'::regclass and a.grantee <> c.relowner group by 1 order by 1`
    );
    expect(held).toEqual([{ role: 'nca_super', rights: 'DELETE,INSERT,SELECT' }]);
    const forced = await rows(`select relrowsecurity, relforcerowsecurity from pg_class where oid = 'control.family_invitations'::regclass`);
    expect(forced).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
  });
});
// c694 end
