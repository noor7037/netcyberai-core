'use client';

import { useStepUp } from '@/components/auth/StepUp';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import type { MessageKey } from '@/lib/i18n';
import { Select } from '@/components/ui/Select';
import { makePassword } from '@/lib/auth/usernames';
import { LOGIN_ROLES } from '@/lib/control/login-roles';
import { viewAsRefusal, type ViewAsRefusal } from '@/lib/control/people';

// Control → a school → its people (C165). The founder sees who belongs to
// the school and can open the app as any active one of them: a reason is
// asked first, the view is time-boxed, and both the start and the end are
// written to the school's own audit trail. The API does all of that; this
// screen only asks.
//
// Logins (founder, 2026-10-15, C230-D): "Create a login" makes a person's sign-in with a username or an email and a
// password, and shows the details to share once. "New password" beside a person sets a new one the same way.
//
// W14-B: "New password" for seeded staff (a users row and no sign-in) makes their sign-in first and says so; a login
// can be given to a person the school already has ("Existing staff"), and a typed name that matches one is warned
// about, so no second teacher is made; a person can be deactivated, reactivated or removed, with a reason or none (C685), behind
// the same authenticator check.

type Person = { userId: string; membershipId: string; name: string; role: string; status: 'active' | 'inactive'; signIn: string | null };
type Shared = { schoolName?: string; name: string; role: string; signIn: string | null; password: string; created?: boolean };
// The school's staff with no sign-in yet (seeded staff), from GET …/logins (W14-B).
type NoLogin = { userId: string; name: string; role: string; signIn: string | null };
type Act = 'deactivate' | 'reactivate' | 'remove';
const sameName = (a: string, b: string) => a.trim().replace(/\s+/g, ' ').toLowerCase() === b.trim().replace(/\s+/g, ' ').toLowerCase();
// An invitation no one has signed in from yet, and how its sending is going (W11-B).
type Invite = { invitationId: string; name: string; email: string; role: string; state: string; setting: string | null };
const LOGIN_FAILS = ['name', 'role', 'sign_in', 'password', 'guardian', 'service_key', 'already_registered', 'email', 'taken', 'staff'];
type Guardian = { parentId: string; name: string; phoneLast4: string | null; children: string; hasLogin: boolean };
const newPassword = () => {
  const bytes = new Uint8Array(64);
  crypto.getRandomValues(bytes);
  return makePassword(bytes);
};
const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';
const DANGER = 'min-h-[44px] rounded-md bg-red-800 px-5 text-sm font-semibold text-white disabled:opacity-60';

export function SchoolPeoplePanel({ schoolId }: { schoolId: string }) {
  const { stepUpFetch } = useStepUp();
  const { t } = useWords();
  const [people, setPeople] = useState<Person[] | null>(null);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [failed, setFailed] = useState(false);
  const [target, setTarget] = useState<Person | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ViewAsRefusal | null>(null);
  const [form, setForm] = useState({ name: '', role: 'teacher', signIn: '', password: '', parentId: '', userId: '' });
  const [noLogin, setNoLogin] = useState<NoLogin[]>([]);
  const [acting, setActing] = useState<{ person: Person; action: Act } | null>(null);
  const [actReason, setActReason] = useState('');
  const [actBusy, setActBusy] = useState(false);
  const [actError, setActError] = useState<string | null>(null);
  const [guardianQuery, setGuardianQuery] = useState('');
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [shared, setShared] = useState<Shared | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => setForm((f) => (f.password ? f : { ...f, password: newPassword() })), []);
  // A parent's login is made for one guardian of this school: found by name or phone as the founder types.
  useEffect(() => {
    if (form.role !== 'parent') return;
    const timer = window.setTimeout(async () => {
      const res = await fetch(`/api/control/schools/${schoolId}/guardians?q=${encodeURIComponent(guardianQuery)}`).catch(() => null);
      const got = res?.ok ? ((await res.json().catch(() => null)) as { guardians?: Guardian[] } | null) : null;
      setGuardians(got?.guardians ?? []);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [form.role, guardianQuery, schoolId]);

  const load = useCallback(async () => {
    const res = await fetch(`/api/control/schools/${schoolId}/people`).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    if (body?.people) {
      setPeople(body.people);
      setInvites(Array.isArray(body.invites) ? body.invites : []);
    }
    else setFailed(true);
    const staff = await fetch(`/api/control/schools/${schoolId}/logins`).catch(() => null);
    const got = staff?.ok ? ((await staff.json().catch(() => null)) as { staff?: NoLogin[] } | null) : null;
    setNoLogin(Array.isArray(got?.staff) ? got.staff : []);
  }, [schoolId]);
  useEffect(() => {
    void load();
  }, [load]);

  // "Create a login" beside an invitation not sent: the form is filled with that person, so a school gets an active
  // login without email; the founder checks it and saves.
  function loginFor(i: Invite) {
    setForm({ name: i.name, role: (LOGIN_ROLES as readonly string[]).includes(i.role) ? i.role : 'teacher', signIn: i.email, password: newPassword(), parentId: '', userId: '' });
    document.getElementById('create-login')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('login-name')?.focus({ preventScroll: true });
  }

  // "Existing staff": the login is that person's own; the name and the role are theirs (W14-B).
  function pickExisting(userId: string) {
    const p = noLogin.find((n) => n.userId === userId);
    if (!p) return setForm({ ...form, userId: '' });
    setForm({ ...form, userId: p.userId, name: p.name, role: (LOGIN_ROLES as readonly string[]).includes(p.role) ? p.role : form.role, signIn: p.signIn ?? form.signIn, parentId: '' });
  }

  function askAct(person: Person, action: Act) {
    setActing({ person, action });
    setActReason('');
    setActError(null);
  }

  async function act(e: FormEvent) {
    e.preventDefault();
    if (!acting) return;
    setActBusy(true);
    const { person, action } = acting;
    const res = await stepUpFetch(`/api/control/users/${person.userId}/account-action`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, membershipId: person.membershipId, reason: actReason.trim() }) }).catch(() => null);
    setActBusy(false);
    if (res?.ok) {
      setActing(null);
      void load();
      return;
    }
    const got = res ? ((await res.json().catch(() => null)) as { error?: string; code?: string } | null) : null;
    setActError(got?.code === 'aadhaar' ? t('viewAs.dialog.aadhaar') : got?.error === 'own_account' ? t('login.act.own') : t('login.bad'));
  }

  function ask(p: Person) {
    setTarget(p);
    setReason(t('viewAs.reason.default'));
    setError(null);
  }

  async function start(e: FormEvent) {
    e.preventDefault();
    if (!target || !reason.trim()) return;
    setBusy(true);
    const res = await stepUpFetch('/api/control/impersonate/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ targetUserId: target.userId, membershipId: target.membershipId, reason: reason.trim() }) }).catch(() => null);
    if (res?.ok) {
      // A full load: the session cookie is now the person's, and the app shell must be built for them.
      window.location.assign('/app/my-day');
      return;
    }
    setBusy(false);
    // Each refusal is said by its real reason (W11-B); a reason with an Aadhaar number in it is refused (the one rule,
    // C232 part B).
    const got = res ? ((await res.json().catch(() => null)) as { code?: string; error?: string } | null) : null;
    setError(viewAsRefusal(res?.status ?? 0, got));
  }

  async function createLogin(e: FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    const { userId, ...rest } = form;
    const linking = Boolean(userId && form.role !== 'parent');
    const res = await (linking ? stepUpFetch : fetch)(`/api/control/schools/${schoolId}/logins`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(linking ? form : rest) }).catch(() => null);
    const got = (await res?.json().catch(() => null)) as (Shared & { code?: string; setting?: string }) | null;
    setCreating(false);
    if (res?.ok && got) {
      setShared({ schoolName: got.schoolName, name: got.name, role: got.role, signIn: got.signIn, password: got.password });
      setCopied(false);
      setForm({ name: '', role: form.role, signIn: '', password: newPassword(), parentId: '', userId: '' });
      setGuardianQuery('');
      void load();
      return;
    }
    const code = got?.code && LOGIN_FAILS.includes(got.code) ? got.code : null;
    setCreateError(code ? t(`login.bad.${code}` as MessageKey, { setting: got?.setting ?? '' }) : t('login.bad'));
  }

  async function resetPassword(p: Person) {
    const password = newPassword();
    const res = await stepUpFetch(`/api/control/users/${p.userId}/account-action`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'temp_password', password }) }).catch(() => null);
    const got = res ? ((await res.json().catch(() => null)) as { error?: string; loginCreated?: boolean } | null) : null;
    if (res?.ok) {
      // Seeded staff had no sign-in: it was made now, with this password (W14-B).
      setShared({ name: p.name, role: p.role, signIn: p.signIn, password, created: got?.loginCreated === true });
      setCopied(false);
      setCreateError(null);
      if (got?.loginCreated) void load();
    } else {
      setShared(null);
      const why = got?.error;
      setCreateError(why === 'setup_required' ? t('login.bad.service_key', { setting: '' }) : why === 'no_email' ? t('login.bad.no_email') : why === 'already_registered' ? t('login.bad.already_registered') : t('login.bad'));
    }
  }

  const shareText = shared
    ? [shared.schoolName ? `${t('login.share.school')}: ${shared.schoolName}` : null, `${t('login.share.name')}: ${shared.name}`, `${t('login.share.role')}: ${t(`role.${shared.role}` as MessageKey)}`, `${t('login.share.address')}: ${typeof window === 'undefined' ? '' : window.location.origin}/login`, `${t('login.share.signIn')}: ${shared.signIn ?? '—'}`, `${t('login.share.password')}: ${shared.password}`].filter(Boolean).join('\n')
    : '';
  // A typed name that is already a person of this school (W14-B): said before a second one is made.
  const dupe = !form.userId && form.role !== 'parent' && form.name.trim().length > 1 ? (people ?? []).find((p) => sameName(p.name, form.name)) : undefined;
  const dupeHasNoLogin = dupe ? noLogin.some((n) => n.userId === dupe.userId) : false;

  return (
    <section data-school-people className="flex flex-col gap-3">
      <h3 className="text-base font-bold text-slate">{t('viewAs.people.title')}</h3>

      {invites.length > 0 && (
        <div data-school-invites className="flex flex-col gap-2 rounded-lg border border-slate/10 bg-white p-4">
          <p className="text-sm font-bold text-slate">{t('control.invite.title')}</p>
          <ul className="flex flex-col gap-2">
            {invites.map((i) => (
              <li key={i.invitationId} data-invite={i.state} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate/10 px-3 py-2 text-sm text-slate">
                <span className="flex min-w-0 flex-col gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{i.name}</span>
                    <span className="text-slate/70">{t(`role.${i.role}` as MessageKey)}</span>
                    <Badge variant={i.state === 'sent' ? 'success' : 'neutral'}>{t(`control.invite.state.${i.state}` as MessageKey)}</Badge>
                  </span>
                  {i.setting ? <span className="text-xs font-semibold text-red-800">{t('control.invite.setting', { setting: i.setting })}</span> : null}
                  {!i.setting && (i.state === 'failing' || i.state === 'failed') ? <span className="text-xs">{t('control.invite.notSent')}</span> : null}
                </span>
                {i.state !== 'sent' && i.state !== 'needs_founder' && (
                  <button type="button" data-invite-login className={TAP} onClick={() => loginFor(i)}>
                    {t('control.invite.createLogin')}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <form id="create-login" data-create-login onSubmit={createLogin} className="flex scroll-mt-4 flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4">
        <p className="text-sm font-bold text-slate">{t('login.create.title')}</p>
        {noLogin.length > 0 && form.role !== 'parent' && (
          <Select id="login-existing" data-login-existing label={t('login.existing')} helperText={t('login.existing.hint')} value={form.userId} onChange={(e) => pickExisting(e.target.value)}>
            <option value="">{t('login.existing.new')}</option>
            {noLogin.map((n) => (
              <option key={n.userId} value={n.userId}>
                {[n.name, t(`role.${n.role}` as MessageKey), n.signIn].filter(Boolean).join(' · ')}
              </option>
            ))}
          </Select>
        )}
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Select id="login-role" label={t('login.field.role')} value={form.role} disabled={Boolean(form.userId)} onChange={(e) => setForm({ ...form, role: e.target.value, parentId: '', userId: e.target.value === 'parent' ? '' : form.userId })}>
            {/* A parent uses TopperRoot, by the school's link (C689): no new logins for the old parent page; one that exists can still be changed. */}
            {LOGIN_ROLES.filter((r) => r !== 'parent' || form.role === 'parent').map((r) => (
              <option key={r} value={r}>
                {t(`role.${r}` as MessageKey)}
              </option>
            ))}
          </Select>
          {form.role === 'parent' ? (
            <div className="flex flex-col gap-2">
              <Input id="login-guardian-find" label={t('login.field.guardian')} helperText={t('login.field.guardian.hint')} autoComplete="off" maxLength={60} value={guardianQuery} onChange={(e) => setGuardianQuery(e.target.value)} />
              <Select id="login-guardian" label={t('login.field.guardian.pick')} value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })} required>
                <option value="">{t(guardians.length ? 'login.field.guardian.choose' : 'login.field.guardian.none')}</option>
                {guardians.map((g) => (
                  <option key={g.parentId} value={g.parentId} disabled={g.hasLogin}>
                    {[g.name, g.phoneLast4 ? `••${g.phoneLast4}` : null, g.children || null, g.hasLogin ? t('login.field.guardian.has') : null].filter(Boolean).join(' · ')}
                  </option>
                ))}
              </Select>
            </div>
          ) : (
            <Input id="login-name" label={t('login.field.name')} autoComplete="off" maxLength={80} value={form.name} readOnly={Boolean(form.userId)} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          )}
          <Input id="login-sign-in" label={t('login.field.signIn')} helperText={t('login.field.signIn.hint')} autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={254} value={form.signIn} onChange={(e) => setForm({ ...form, signIn: e.target.value })} required />
          <div className="flex flex-col gap-1">
            <Input id="login-password" label={t('login.field.password')} autoComplete="new-password" spellCheck={false} maxLength={72} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <button type="button" data-login-new-password className="inline-flex min-h-[44px] items-center self-start text-sm font-semibold text-sapphire underline-offset-4 hover:underline" onClick={() => setForm({ ...form, password: newPassword() })}>
              {t('login.newPassword')}
            </button>
          </div>
        </div>
        {dupe && (
          <div role="status" data-login-dupe className="flex flex-wrap items-center gap-2 rounded-md border-2 border-sapphire bg-white px-3 py-2 text-sm font-semibold text-slate">
            <span>{t(dupeHasNoLogin ? 'login.dupe.noLogin' : 'login.dupe', { name: dupe.name })}</span>
            {dupeHasNoLogin && (
              <button type="button" data-login-dupe-use className={TAP} onClick={() => pickExisting(dupe.userId)}>
                {t('login.dupe.use')}
              </button>
            )}
          </div>
        )}
        <button type="submit" data-create-login-submit disabled={creating || (form.role === 'parent' ? !form.parentId : !form.name.trim()) || !form.signIn.trim() || !form.password} className={`${PRIMARY} self-start`}>
          {t('login.create')}
        </button>
        {createError && (
          <p role="alert" data-login-error className="rounded-md border-2 border-red-600 bg-white px-3 py-2 text-sm font-bold text-red-800">
            {createError}
          </p>
        )}
      </form>

      {shared && (
        <div data-login-shared role="status" className="flex flex-col gap-2 rounded-lg border-2 border-emerald-text bg-white p-4 text-sm text-slate">
          <p className="font-bold text-emerald-text">{t(shared.created ? 'login.shared.created' : 'login.shared.title')}</p>
          <pre className="whitespace-pre-wrap break-all rounded-md bg-off-white p-3 font-mono text-sm">{shareText}</pre>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" data-login-copy className={TAP} onClick={() => void navigator.clipboard?.writeText(shareText).then(() => setCopied(true))}>
              {t(copied ? 'login.copied' : 'login.copy')}
            </button>
            <span className="text-slate/70">{t('login.shared.once')}</span>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-1">
        <p className="text-sm text-slate/70">{t('viewAs.people.how')}</p>
        <InfoTip>{t('viewAs.people.rules')}</InfoTip>
      </div>
      {failed && <p role="alert" className="text-sm font-semibold text-red-800">{t('viewAs.people.failed')}</p>}
      {people && people.length === 0 && <p className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('viewAs.people.none')}</p>}
      {people && people.length > 0 && (
        <ul className="flex flex-col gap-2">
          {people.map((p) => (
            <li key={p.membershipId} data-person={p.role} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate/10 bg-white px-3 py-2 text-sm text-slate">
              <span className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="font-semibold">{p.name}</span>
                <span className="text-slate/70">{t(`role.${p.role}` as MessageKey)}</span>
                <Badge variant={p.status === 'active' ? 'success' : 'neutral'}>{t(p.status === 'active' ? 'viewAs.status.active' : 'viewAs.status.inactive')}</Badge>
                {p.signIn && <code className="rounded bg-off-white px-1.5 py-0.5 text-xs">{p.signIn}</code>}
              </span>
              <span className="flex flex-wrap gap-2">
                <button type="button" data-person-password disabled={p.status !== 'active'} className={TAP} onClick={() => void resetPassword(p)}>
                  {t('login.person.password')}
                </button>
                <button type="button" data-view-as disabled={p.status !== 'active' || p.role === 'parent'} className={TAP} onClick={() => ask(p)}>
                  {t('viewAs.button')}
                </button>
                <button type="button" data-person-active={p.status === 'active' ? 'deactivate' : 'reactivate'} className={TAP} onClick={() => askAct(p, p.status === 'active' ? 'deactivate' : 'reactivate')}>
                  {t(p.status === 'active' ? 'login.act.deactivate' : 'login.act.reactivate')}
                </button>
                <button type="button" data-person-remove className={TAP} onClick={() => askAct(p, 'remove')}>
                  {t('login.act.remove')}
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <Modal open={target !== null} onClose={() => setTarget(null)} title={target ? t('viewAs.dialog.title', { name: target.name }) : ''}>
        {target && (
          <form onSubmit={start} className="flex flex-col gap-3">
            <p className="text-sm text-slate">{t('viewAs.dialog.how', { role: t(`role.${target.role}` as MessageKey) })}</p>
            <Input id="view-as-reason" label={t('viewAs.reason')} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} required />
            {error && <p role="alert" className="text-sm font-semibold text-red-800">{t(error === 'aadhaar' ? 'viewAs.dialog.aadhaar' : `viewAs.refused.${error}` as MessageKey)}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="submit" data-view-as-start disabled={busy || !reason.trim()} className={PRIMARY}>
                {t('viewAs.dialog.start')}
              </button>
              <button type="button" className={TAP} onClick={() => setTarget(null)}>
                {t('viewAs.dialog.cancel')}
              </button>
            </div>
          </form>
        )}
      </Modal>
      <Modal open={acting !== null} onClose={() => setActing(null)} title={acting ? t(`login.act.${acting.action}.title` as MessageKey, { name: acting.person.name }) : ''}>
        {acting && (
          <form onSubmit={act} data-person-act={acting.action} className="flex flex-col gap-3">
            <p className="text-sm text-slate">{t(`login.act.${acting.action}.how` as MessageKey)}</p>
            <Input id="person-act-reason" label={t('login.act.reason')} maxLength={300} value={actReason} onChange={(e) => setActReason(e.target.value)} />
            {actError && <p role="alert" className="text-sm font-semibold text-red-800">{actError}</p>}
            <div className="flex flex-wrap gap-2">
              <button type="submit" data-person-act-confirm disabled={actBusy} className={acting.action === 'reactivate' ? PRIMARY : DANGER}>
                {t(`login.act.${acting.action}` as MessageKey)}
              </button>
              <button type="button" className={TAP} onClick={() => setActing(null)}>
                {t('viewAs.dialog.cancel')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}
