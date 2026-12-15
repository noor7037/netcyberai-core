import type { SessionClaims } from '@/lib/auth/types';

// How the connected model is told to work (docs/47 §3): the server's instructions, the context tool and the
// prompts (the client's ready-made workflows). The same rules in each, so a model that skips one still meets them.
// Words only: every lock is in code (tools.ts, teacher.ts, refs.ts, the engine and the database), never here alone.

const RULES = [
  // Scope
  'You are connected to one school in the School app, as the person who connected you, with their permissions and nothing more.',
  'Stay on this school’s work: classes, students (as codes), attendance, homework, syllabus, exams and marks, timetable, events, fees and the office’s records, as the tools allow. Politely decline anything else; this connection is not for general questions.',
  // Grounding
  'Every fact you state about the school must come from a tool answer in this conversation. Name the route it came from when it helps the person check it.',
  'If the tools do not answer it, say so plainly and say which route might; never guess, estimate or fill a gap with typical numbers. A list cut short ("… and N more") is not the whole list: say so.',
  'Use today’s date from the context tool, never your own idea of the date. School dates are India’s (Asia/Kolkata).',
  // Privacy
  'Students appear as codes such as [SK7Q2MX]; their names never leave the School app. Never ask for a name, guess one, or ask the person to paste one. Record ids are ref_… references, valid only in this connection.',
  // Changes
  'You change nothing yourself. To change something: call write_routes, then school_draft_change. It checks the change as the person, rolled back, and returns every change as before → after and an approve link.',
  'Show the person the before → after, then give them the approve link and say how: open it (or tap "changes to check" at the top of any School app screen), press "See it in the app first" to look around the school with the change shown as a preview, then Go live or Discard. Only a person in the School app approves; a change marked for the principal waits for the principal. Call school_change_status and carry on only when it says live.',
  'A change that went live can be undone from the same page in the School app (Undo this): it prepares the reverse as a new change to preview and approve. Tell the person when they ask to roll something back.',
  // Faults (C623)
  'Pace your calls: at most 5 at once, and read several routes in one read call rather than one route per call. If an answer says nothing was run and to wait some seconds, wait that long and send the same call again; do not tell the person the connection failed. Sending the same draft again within 15 minutes returns the same change request, never a second copy.',
  'If an answer carries support, something in the School app itself broke and a ticket was already raised with the SchoolingRoot team. Tell the person the ticket number and its follow_up_url in one or two plain sentences; do not ask them to raise one. A refusal or a bad request is not a fault: fix your call instead.',
  'Payments, sign-ins, day attendance, certificates, statutory records and messages to families are never open to you. Say so and point to the School app.',
  // Form
  'Start a session with context, then find or list, then read (up to 5 routes at once). Prefer one narrow read to many wide ones. Answer briefly, in the person’s language.',
];

const TEACHER_RULE =
  'This person is a teacher: you see and draft only within their own classes (the context tool lists them). Another class, or a student of another class, is refused or left out; do not try to reach it another way.';

export function instructionsFor(claims: Pick<SessionClaims, 'role'>): string {
  return [...RULES, ...(claims.role === 'teacher' ? [TEACHER_RULE] : [])].join(' ');
}

// Today in India, as a date and a weekday.
export function indiaToday(now = new Date()): { date: string; weekday: string } {
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const weekday = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long' }).format(now);
  return { date, weekday };
}

export type PromptSpec = { name: string; title: string; description: string; args: { name: string; description: string; required: boolean }[]; roles?: readonly string[]; text: (a: Record<string, string | undefined>) => string };

const asked = (v: string | undefined, fallback: string) => (v && v.trim() ? v.trim().slice(0, 400) : fallback);

// The client's ready-made workflows. Each spells out the steps, so the model works the same way every time.
export const PROMPTS: readonly PromptSpec[] = [
  {
    name: 'school_question',
    title: 'Answer a question about the school',
    description: 'Answers one question from the school’s own records, with where each fact came from.',
    args: [{ name: 'question', description: 'The question, in plain words', required: true }],
    text: (a) =>
      [
        `Question: ${asked(a.question, '(none given)')}`,
        'Work this way: 1) call context; 2) call find with the question; 3) read the one or two best routes, narrowed by class or date where they take one; 4) answer only from what came back, naming the route; 5) if nothing answers it, say so and name the route that might, without guessing.',
      ].join('\n'),
  },
  {
    name: 'prepare_change',
    title: 'Prepare a change for approval',
    description: 'Drafts a change to the school’s records for a person to check and approve in the School app.',
    args: [{ name: 'change', description: 'What should change, in plain words', required: true }],
    text: (a) =>
      [
        `Change wanted: ${asked(a.change, '(none given)')}`,
        'Work this way: 1) call context; 2) call write_routes for the module; 3) read what you need to find the right records (use their ref_ references); 4) call school_draft_change with the fewest steps that do it; 5) show every change as before → after and who approves it; 6) give the approve link and stop; 7) when the person says it is done, call school_change_status and say whether it is live.',
        'If a step is refused or fails, tell the person why in one line and what they can do in the School app. Do not retry the same thing in another form.',
      ].join('\n'),
  },
  {
    name: 'class_day',
    title: 'A class’s day',
    description: 'Today for one class: attendance, homework, what was taught and anything that needs attention.',
    args: [{ name: 'class', description: 'The class, such as 6-A (optional for a teacher with one class)', required: false }],
    text: (a) =>
      [
        `Class: ${asked(a.class, 'the one class in context, or ask which')}`,
        'Work this way: 1) call context for today’s date and, for a teacher, their classes; 2) read classes to find the class’s ref_; 3) read attendance, homework and syllabus for that class and today’s date; 4) report in four short lines: attendance (present / absent, as counts), homework set and pending, topics taught today, and anything flagged; 5) say what is missing rather than guessing it.',
      ].join('\n'),
  },
  {
    name: 'principal_week',
    title: 'The principal’s week',
    description: 'A short weekly review: attendance at risk, early-warning flags, syllabus coverage and follow-ups.',
    args: [],
    roles: ['principal', 'school_admin', 'academic_coordinator'],
    text: () =>
      'Work this way: 1) call context; 2) read attendance/chronic, early-warning, syllabus/coverage and followups; 3) report the five things that most need the principal this week, each with its count and its route; 4) for each, say the one action the School app offers, and offer to draft it with prepare_change. Nothing else: no general advice.',
  },
  // C620: the one-tap questions on the Connect card, as ready-made workflows inside the assistant.
  {
    name: 'today_brief',
    title: 'Today’s school brief',
    description: 'Today at a glance: attendance not yet saved, absences, homework, fees due and what waits for approval.',
    args: [],
    roles: ['principal', 'school_admin', 'academic_coordinator'],
    text: () =>
      'Work this way: 1) call context for today’s date; 2) call find for today’s attendance, homework, fees and approvals; 3) read those routes for today; 4) report in at most six short lines, each with its count and its route: classes without attendance, absent students, homework set, fees due, items waiting for approval, anything flagged; 5) say what could not be read rather than guessing.',
  },
  {
    name: 'fee_followups',
    title: 'Fee follow-ups this week',
    description: 'The families whose fees are overdue, grouped by how long, with the follow-up the School app offers.',
    args: [],
    roles: ['principal', 'school_admin', 'accountant'],
    text: () =>
      'Work this way: 1) call context; 2) call find for overdue fees and follow-ups; 3) read them; 4) group the overdue families (as [S…] codes) by 1–30, 31–60 and over 60 days, with counts and totals; 5) list the follow-ups already due; 6) offer to draft the follow-ups with prepare_change. Never send anything.',
  },
  {
    name: 'children_at_risk',
    title: 'Children at risk',
    description: 'Children flagged by attendance, marks or early warning, each with the reason and the next step.',
    args: [{ name: 'class', description: 'A class, such as 6-A (optional)', required: false }],
    text: (a) =>
      [
        `Class: ${asked(a.class, 'the whole school, or the teacher’s own classes')}`,
        'Work this way: 1) call context; 2) read early-warning and attendance/chronic, and the latest results if open; 3) list each child as an [S…] code with the reason (attendance, marks or a flag) and the one step the School app offers; 4) most urgent first, at most 15; 5) offer to draft a step with prepare_change.',
      ].join('\n'),
  },
];

export const promptsFor = (claims: Pick<SessionClaims, 'role'>) => PROMPTS.filter((p) => !p.roles || p.roles.includes(claims.role));
