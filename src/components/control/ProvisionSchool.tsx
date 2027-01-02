'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import type { MessageKey } from '@/lib/i18n';
import {
  MAX_SECTIONS,
  PROVISION_GRADES,
  boardsForState,
  inClosedPart,
  parseTeacherList,
  provisionClassNames,
  provisionDefaults,
  sectionLetters,
  type ProvisionSession,
  type ProvisionTeacher,
} from '@/lib/onboarding/provision-input';

// Control → Onboarding → Provision a school (W6-E, C230-AU; Decision Log C399, C692, C721). Five boxes and one button: the
// school's name, its state, its board, the principal's name and email. The rest already has an answer and waits in one closed part.
// The button first runs the whole provisioning and undoes it (the check); only when nothing is wrong is the same
// request saved. Problems are shown next to their box. A name that matches a school offers to add to that school.

type Board = { boardId: string; name: string };
type State = { code: string; name: string };
type Problem = { field: string; code: string; line?: number; options?: string[] };
type RowError = { row: number; errors: string[] };
type Invite = { invitationId: string | null; displayName: string; role: 'principal' | 'teacher'; status: 'queued' | 'already_invited'; className: string | null; sendStatus?: string | null; setting?: string | null };
type Result = {
  schoolId: string;
  schoolName: string;
  newSchool: boolean;
  plan: { name: string; modules: number } | null;
  session: { label: string };
  classes: { created: number; alreadyThere: number };
  syllabus: { classesMapped: number; units: number; classesWithoutCatalog: number };
  invitations: Invite[];
  students: { imported: number; alreadyImported: boolean; onRecordGuardians: number };
  guardians: { created: number; linked: number };
};
type Answer =
  | { kind: 'idle' }
  | { kind: 'busy'; saving: boolean }
  | { kind: 'problems'; problems: Problem[] }
  | { kind: 'students'; errors: RowError[] }
  | { kind: 'exists'; schoolId: string; schoolName: string }
  | { kind: 'error'; key: MessageKey }
  | { kind: 'done'; result: Result };

const CARD = 'rounded-2xl border border-slate/10 bg-white p-4 shadow-sm md:p-6';
const CHIP = 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-3 text-sm font-semibold motion-safe:transition motion-safe:duration-150 motion-safe:active:scale-95';
const CHIP_ON = 'border-sapphire bg-sapphire text-off-white';
const CHIP_OFF = 'border-slate/20 bg-white text-slate hover:border-sapphire';
const BUTTON = 'inline-flex min-h-[44px] items-center justify-center rounded-xl px-5 text-sm font-semibold motion-safe:transition motion-safe:duration-150 motion-safe:hover:-translate-y-0.5 motion-safe:active:scale-95 disabled:cursor-not-allowed disabled:opacity-60';
const PRIMARY = `${BUTTON} bg-sapphire text-off-white`;
const QUIET = `${BUTTON} border border-slate/20 bg-white text-slate hover:border-sapphire`;
const SUB = 'mb-2 text-sm font-semibold text-slate';
const EMPTY_TEACHER: ProvisionTeacher = { name: '', email: '', className: '' };

function Stat({ value, children }: { value: number | string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-1 rounded-xl bg-slate/5 p-3">
      <span className="text-2xl font-bold tabular-nums text-slate">{value}</span>
      <span className="text-sm text-slate">{children}</span>
    </li>
  );
}

// The problem of a box that is not an Input or a Select (a row of chips), said under it.
function Wrong({ children }: { children?: string }) {
  return children ? (
    <p role="alert" tabIndex={-1} className="mt-2 text-sm font-semibold text-red-800" data-provision-wrong>
      {children}
    </p>
  ) : null;
}

export function ProvisionSchool({ boards, states, initialSession }: { boards: Board[]; states: State[]; initialSession: ProvisionSession }) {
  const { t, has } = useWords();
  const router = useRouter();
  const [form, setForm] = useState(() => provisionDefaults(boards, initialSession));
  const [teacherPaste, setTeacherPaste] = useState('');
  const [answer, setAnswer] = useState<Answer>({ kind: 'idle' });
  // After "add to the existing school", every later press is for that school, until the name is changed.
  const [existing, setExisting] = useState<{ schoolId: string; schoolName: string } | null>(null);
  const [more, setMore] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  const change = (patch: Partial<typeof form>) => setForm((now) => ({ ...now, ...patch }));
  const { grades, sections, session, principal, teachers } = form;
  const classCount = provisionClassNames(grades, sections).length;
  const boardName = boards.find((b) => b.boardId === form.boardId)?.name ?? t('control.provision.school.boardChoose');
  const nearBoards = boardsForState(boards, form.stateCode);
  const boardOption = (b: Board) => (
    <option key={b.boardId} value={b.boardId}>
      {b.name}
    </option>
  );
  const studentRows = form.studentsCsv.split(/\r?\n/).filter((l) => l.trim()).length - 1;
  const busy = answer.kind === 'busy';

  const setTeacher = (i: number, patch: Partial<ProvisionTeacher>) => change({ teachers: teachers.map((row, j) => (j === i ? { ...row, ...patch } : row)) });
  const removeTeacher = (i: number) => {
    // The problems name rows by number, so they are dropped when the numbers move.
    if (answer.kind === 'problems') setAnswer({ kind: 'idle' });
    change({ teachers: teachers.length === 1 ? [{ ...EMPTY_TEACHER }] : teachers.filter((_, j) => j !== i) });
  };
  const addFromPaste = () => {
    const rows = parseTeacherList(teacherPaste);
    if (rows.length === 0) return;
    change({ teachers: [...teachers.filter((r) => r.name || r.email || r.className), ...rows] });
    setTeacherPaste('');
  };
  const readFile = async (file: File | undefined) => {
    if (file) change({ studentsCsv: await file.text() });
  };

  // One request, sent twice: checked, then saved. What was typed after the press does not go in between the two.
  async function save(addTo: string | null) {
    const body = { ...form, existingSchoolId: addTo };
    for (const dryRun of [true, false]) {
      setAnswer({ kind: 'busy', saving: !dryRun });
      const res = await fetch('/api/control/onboarding/provision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, dryRun }),
      }).catch(() => null);
      const data = res ? await res.json().catch(() => ({})) : {};
      if (res?.ok && data.result) {
        if (dryRun) continue;
        // A school made: the pages this browser already holds (the dashboard, the schools list) are read again (W11-B).
        router.refresh();
        return setAnswer({ kind: 'done', result: data.result });
      }
      if (res?.status === 400 && Array.isArray(data.problems)) {
        if ((data.problems as Problem[]).some((p) => inClosedPart(p.field))) setMore(true);
        return setAnswer({ kind: 'problems', problems: data.problems });
      }
      if (data.reason === 'school_exists') return setAnswer({ kind: 'exists', schoolId: data.schoolId, schoolName: data.schoolName });
      if (data.reason === 'students') {
        setMore(true);
        return setAnswer({ kind: 'students', errors: data.errors ?? [] });
      }
      const key = `control.provision.error.${data.reason ?? 'other'}`;
      return setAnswer({ kind: 'error', key: has(key) ? key : 'control.provision.error.other' });
    }
  }

  // On a phone the wrong box may be far above the button: go to it.
  useEffect(() => {
    if (answer.kind !== 'problems' && answer.kind !== 'students') return;
    const first = root.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-provision-wrong]');
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: 'center' });
  }, [answer]);

  const problems = answer.kind === 'problems' ? answer.problems : [];
  const problemText = (p: Problem) => {
    const key = p.field === 'teacher' || p.field === 'students' ? `control.provision.problem.${p.field}.${p.code}` : `control.provision.problem.${p.field}`;
    // The class names a teacher's class could be, as they are typed.
    const options = (p.options ?? []).join(', ');
    return has(key) ? t(key, { line: p.line ?? '', options }) : t('control.provision.error.other');
  };
  const wrong = (field: string, line?: number, codes?: string[]) => {
    const p = problems.find((x) => x.field === field && x.line === line && (!codes || codes.includes(x.code)));
    return p ? problemText(p) : undefined;
  };
  const inviteWord = (status: string) => {
    const key = `control.provision.invite.${status}`;
    return has(key) ? t(key) : status;
  };

  if (answer.kind === 'done') {
    return (
      <section className={CARD} aria-live="polite" data-provision-review>
        <Outcome result={answer.result} inviteWord={inviteWord} />
      </section>
    );
  }

  const required = t('control.provision.required');
  return (
    <div ref={root} className={`${CARD} flex flex-col gap-4`} data-provision-form>
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          id="provision-name"
          label={t('control.provision.school.name')}
          required
          requiredText={required}
          value={form.schoolName}
          onChange={(e) => {
            // Another name is another school: neither the earlier choice nor its offer stands.
            setExisting(null);
            if (answer.kind === 'exists') setAnswer({ kind: 'idle' });
            change({ schoolName: e.target.value });
          }}
          error={wrong('school_name')}
          autoComplete="organization"
        />
        <Select id="provision-state" label={t('control.provision.school.state')} required requiredText={required} value={form.stateCode} onChange={(e) => change({ stateCode: e.target.value })} error={wrong('state')}>
          <option value="">{t('control.provision.school.stateChoose')}</option>
          {states.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name}
            </option>
          ))}
        </Select>
        <Select id="provision-board" label={t('control.provision.school.board')} required requiredText={required} value={form.boardId} onChange={(e) => change({ boardId: e.target.value })} error={wrong('board')}>
          <option value="">{t('control.provision.school.boardChoose')}</option>
          <optgroup label={t('c721.board.near')}>{nearBoards.first.map(boardOption)}</optgroup>
          <optgroup label={t('c721.board.rest')}>{nearBoards.rest.map(boardOption)}</optgroup>
        </Select>
        <Input id="provision-principal-name" label={t('control.provision.people.principalName')} required requiredText={required} value={principal.name} onChange={(e) => change({ principal: { ...principal, name: e.target.value } })} error={wrong('principal_name')} />
        <Input id="provision-principal-email" type="email" label={t('control.provision.people.principalEmail')} required requiredText={required} value={principal.email} onChange={(e) => change({ principal: { ...principal, email: e.target.value } })} error={wrong('principal_email')} />
      </div>
      <p className="text-sm tabular-nums text-slate" data-provision-class-count>
        {t('c692.will', { classes: classCount, board: boardName, session: session.label })}
      </p>

      <details open={more} onToggle={(e) => setMore(e.currentTarget.open)} className="rounded-xl border border-slate/15" data-provision-more>
        <summary className="flex min-h-[44px] cursor-pointer items-center px-4 py-2 text-sm font-semibold text-sapphire">{t('c692.more')}</summary>
        <div className="flex flex-col gap-5 border-t border-slate/10 p-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Input id="provision-city" label={t('control.provision.school.city')} value={form.city} onChange={(e) => change({ city: e.target.value })} autoComplete="address-level2" />
          </div>

          <fieldset>
            <legend className={SUB}>{t('control.provision.school.grades')}</legend>
            <div className="flex flex-wrap gap-2">
              {PROVISION_GRADES.map((g) => (
                <button key={g} type="button" aria-pressed={grades.includes(g)} onClick={() => change({ grades: grades.includes(g) ? grades.filter((x) => x !== g) : [...grades, g] })} className={`${CHIP} ${grades.includes(g) ? CHIP_ON : CHIP_OFF}`}>
                  {g}
                </button>
              ))}
              <button type="button" onClick={() => change({ grades: grades.length === PROVISION_GRADES.length ? [] : [...PROVISION_GRADES] })} className={`${CHIP} ${CHIP_OFF}`}>
                {grades.length === PROVISION_GRADES.length ? t('control.provision.school.gradesNone') : t('control.provision.school.gradesAll')}
              </button>
            </div>
            <Wrong>{wrong('grades')}</Wrong>
          </fieldset>

          <fieldset>
            <legend className={SUB}>{t('control.provision.school.sections')}</legend>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: MAX_SECTIONS }, (_, i) => i + 1).map((n) => (
                <button key={n} type="button" aria-pressed={sections === n} onClick={() => change({ sections: n })} className={`${CHIP} ${sections === n ? CHIP_ON : CHIP_OFF}`}>
                  {sectionLetters(n).join(' ')}
                </button>
              ))}
            </div>
            <Wrong>{wrong('sections')}</Wrong>
          </fieldset>

          <fieldset>
            <legend className={SUB}>{t('control.provision.school.session')}</legend>
            <div className="grid gap-4 md:grid-cols-3">
              <Input id="provision-session" label={t('control.provision.school.sessionLabel')} value={session.label} onChange={(e) => change({ session: { ...session, label: e.target.value } })} error={wrong('session')} />
              <Input id="provision-start" type="date" floating={false} label={t('control.provision.school.sessionStart')} value={session.startDate} onChange={(e) => change({ session: { ...session, startDate: e.target.value } })} />
              <Input id="provision-end" type="date" floating={false} label={t('control.provision.school.sessionEnd')} value={session.endDate} onChange={(e) => change({ session: { ...session, endDate: e.target.value } })} />
            </div>
          </fieldset>

          <div>
            <h3 className={SUB}>{t('control.provision.people.teachers')}</h3>
            <ul className="flex flex-col gap-3">
              {teachers.map((row, i) => (
                <li key={i} className="grid items-start gap-2 md:grid-cols-[1fr_1fr_10rem_auto]" data-provision-teacher={i + 1}>
                  <Input id={`provision-teacher-${i}-name`} label={t('control.provision.people.teacherName')} value={row.name} onChange={(e) => setTeacher(i, { name: e.target.value })} error={wrong('teacher', i + 1, ['name'])} />
                  <Input id={`provision-teacher-${i}-email`} type="email" label={t('control.provision.people.teacherEmail')} value={row.email} onChange={(e) => setTeacher(i, { email: e.target.value })} error={wrong('teacher', i + 1, ['email', 'email_twice'])} />
                  <Input id={`provision-teacher-${i}-class`} label={t('control.provision.people.teacherClass')} value={row.className} onChange={(e) => setTeacher(i, { className: e.target.value })} error={wrong('teacher', i + 1, ['class', 'class_which', 'role'])} />
                  <button type="button" onClick={() => removeTeacher(i)} className={QUIET} aria-label={t('control.provision.people.teacherRemove', { n: i + 1 })}>
                    <span aria-hidden>×</span>
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" onClick={() => change({ teachers: [...teachers, { ...EMPTY_TEACHER }] })} className={`${QUIET} mt-3`}>
              {t('control.provision.people.teacherAdd')}
            </button>
            <div className="mt-3 flex flex-col gap-2">
              <Textarea id="provision-teacher-paste" rows={3} label={t('control.provision.people.teacherPaste')} value={teacherPaste} onChange={(e) => setTeacherPaste(e.target.value)} />
              <button type="button" onClick={addFromPaste} disabled={!teacherPaste.trim()} className={`${QUIET} self-start`}>
                {t('control.provision.people.teacherPasteAdd')}
              </button>
            </div>
            <Wrong>{wrong('teacher', undefined)}</Wrong>
          </div>

          <div>
            <h3 className={SUB}>{t('control.provision.people.students')}</h3>
            <p className="mb-2 text-sm text-slate">{t('control.provision.people.studentsLead')}</p>
            <Textarea id="provision-students" rows={5} label={t('control.provision.people.studentsList')} value={form.studentsCsv} onChange={(e) => change({ studentsCsv: e.target.value })} error={wrong('students')} className="font-mono text-sm" />
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <label className={`${QUIET} cursor-pointer`}>
                {t('control.provision.people.studentsFile')}
                <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => void readFile(e.target.files?.[0])} />
              </label>
              {studentRows > 0 ? <span className="text-sm tabular-nums text-slate">{t('control.provision.people.studentsRows', { n: studentRows })}</span> : null}
            </div>
            {answer.kind === 'students' ? (
              <div role="alert" tabIndex={-1} className="mt-3 rounded-xl bg-coral/10 p-4 text-sm text-slate" data-provision-wrong>
                <p className="font-semibold">{t('control.provision.students.rows')}</p>
                <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
                  {answer.errors.map((e) => (
                    <li key={e.row}>{t('control.provision.students.row', { row: e.row, errors: e.errors.join('; ') })}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </details>

      <div className="flex flex-col gap-3" aria-live="polite">
        {existing ? <p className="text-sm font-semibold text-slate">{t('control.provision.result.existingSchool', { name: existing.schoolName })}</p> : null}
        <button type="button" onClick={() => void save(existing?.schoolId ?? null)} disabled={busy} className={`${PRIMARY} self-stretch md:self-start`} data-provision-go>
          {answer.kind !== 'busy' ? t('c692.make') : answer.saving ? t('c692.saving') : t('control.provision.review.checking')}
        </button>
        {problems.length > 0 ? <p className="text-sm font-semibold text-red-800">{t('c692.fix')}</p> : null}
        {answer.kind === 'error' ? (
          <p role="alert" className="rounded-xl bg-coral/10 p-4 text-sm text-slate">
            {t(answer.key)}
          </p>
        ) : null}
        {answer.kind === 'exists' ? (
          <div role="alert" className="flex flex-col gap-3 rounded-xl bg-amber/10 p-4 text-sm text-slate" data-provision-exists>
            <p className="font-semibold">{t('control.provision.exists.title', { name: answer.schoolName })}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={PRIMARY}
                onClick={() => {
                  setExisting({ schoolId: answer.schoolId, schoolName: answer.schoolName });
                  void save(answer.schoolId);
                }}
              >
                {t('control.provision.exists.add')}
              </button>
              <button type="button" className={QUIET} onClick={() => setAnswer({ kind: 'idle' })}>
                {t('control.provision.exists.rename')}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Outcome({ result: r, inviteWord }: { result: Result; inviteWord: (s: string) => string }) {
  const { t } = useWords();
  return (
    <div className="flex flex-col gap-4" data-provision-result="done">
      <h2 className="text-base font-bold text-slate">{t('control.provision.review.done')}</h2>
      <p className="text-sm text-slate">
        {r.newSchool ? t('control.provision.result.newSchool', { name: r.schoolName }) : t('control.provision.result.existingSchool', { name: r.schoolName })}
        {' · '}
        {r.plan ? t('control.provision.result.plan', { plan: r.plan.name, n: r.plan.modules }) : t('control.provision.result.planKept')}
        {' · '}
        {t('control.provision.result.session', { label: r.session.label })}
      </p>
      <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat value={r.classes.created}>{t('control.provision.result.classes', { made: r.classes.created, there: r.classes.alreadyThere })}</Stat>
        <Stat value={r.syllabus.units}>{t('control.provision.result.syllabus', { units: r.syllabus.units, classes: r.syllabus.classesMapped })}</Stat>
        <Stat value={r.invitations.length}>{t('control.provision.result.invites', { n: r.invitations.length })}</Stat>
        <Stat value={r.students.imported}>{r.students.alreadyImported ? t('control.provision.result.studentsBefore') : t('control.provision.result.students', { n: r.students.imported })}</Stat>
      </ul>
      <ul className="flex flex-col gap-1 text-sm text-slate">
        {r.syllabus.classesWithoutCatalog > 0 ? <li>{t('control.provision.result.syllabusNone', { n: r.syllabus.classesWithoutCatalog })}</li> : null}
        {r.guardians.created > 0 ? <li>{t('control.provision.result.guardians', { made: r.guardians.created, links: r.guardians.linked })}</li> : null}
        {r.students.onRecordGuardians > 0 ? <li>{t('control.provision.result.onRecord', { n: r.students.onRecordGuardians })}</li> : null}
      </ul>
      <ul className="flex flex-col divide-y divide-slate/10 rounded-xl border border-slate/10" data-provision-invites>
        {r.invitations.map((i, k) => (
          <li key={k} className="flex flex-wrap items-center gap-2 p-3 text-sm text-slate">
            <span className="font-semibold">{i.displayName}</span>
            <span>{i.role === 'principal' ? t('role.principal') : t('role.teacher')}</span>
            <span className="ml-auto rounded-full bg-slate/5 px-3 py-1 text-xs font-semibold">{inviteWord(i.status === 'already_invited' ? 'already' : (i.sendStatus ?? 'queued'))}</span>
            {i.setting ? <span className="w-full text-xs font-semibold text-red-800">{t('control.invite.setting', { setting: i.setting })}</span> : null}
            {(i.sendStatus === 'failing' || i.sendStatus === 'failed') && !i.setting ? (
              <span className="w-full text-xs">
                {t('control.invite.notSent')}{' '}
                <Link href={`/control/schools/${r.schoolId}?tab=people&sub=logins#create-login`} className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline">
                  {t('control.invite.createLogin')}
                </Link>
              </span>
            ) : null}
            {i.className ? <span className="w-full text-xs">{t('control.provision.invite.classNote', { name: i.className })}</span> : null}
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap gap-2">
          <Link href={`/control/schools/${r.schoolId}`} className={PRIMARY}>
            {t('control.provision.done.open')}
          </Link>
          <a href="/control/onboarding/provision" className={QUIET}>
            {t('control.provision.done.another')}
          </a>
        </div>
        <p className="text-sm text-slate">{t('control.provision.done.viewAs')}</p>
      </div>
    </div>
  );
}
