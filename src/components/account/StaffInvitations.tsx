'use client';

import { InfoTip } from '@/components/app-ui/InfoTip';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { explainError } from '@/lib/errors/catalogue';
import { useWords } from '@/components/app-shell/Words';
import type { MessageKey } from '@/lib/i18n';
import { DANGER, STAFF_LOGINS_CHANGED } from './StaffAccounts';
import { createLogin, newPassword, NoEmailFields, SharedLoginBox, type SharedLogin } from './StaffCreateLogin';

// Add staff, one form (C691): name, role, email. With an email it is the invitation of C98: the invitee gets an email
// to set a password. "They have no email" makes the login on the spot instead (C564, StaffCreateLogin). No parent or
// student accounts. The invitations sent are listed below.
// C564: an invitation not sent yet (or stopped for support) can be withdrawn, after a plain in-page "are you sure".
type Invitation = {
  invitation_id: string;
  email: string;
  display_name: string;
  role: string;
  status: 'pending' | 'sent' | 'accepted' | 'revoked' | 'needs_founder';
  sends: number;
  last_sent_at: string | null;
};

const ROLE_LABELS: Record<string, string> = {
  school_admin: 'School admin',
  teacher: 'Teacher',
  accountant: 'Accountant',
  academic_coordinator: 'Academic coordinator',
  principal: 'Principal',
};
const STATUS_LABELS: Record<Invitation['status'], string> = {
  pending: 'Sending…',
  sent: 'Invite sent',
  accepted: 'Signed in',
  revoked: 'Withdrawn',
  needs_founder: 'This email already has a SchoolingRoot account. Contact SchoolingRoot support to add it to your school.',
};
const ERRORS: Record<string, MessageKey> = {
  already_invited: 'c691.staff.err.invited',
  role_not_allowed: 'c691.staff.err.role',
};

export function StaffInvitations({ roles }: { roles: string[] }) {
  const { t, lang } = useWords();
  const [withdrawing, setWithdrawing] = useState<string | null>(null);
  const [invitations, setInvitations] = useState<Invitation[] | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState(() => (roles.includes('teacher') ? 'teacher' : (roles[0] ?? '')));
  const [noEmail, setNoEmail] = useState(false);
  const [login, setLogin] = useState(() => ({ signIn: '', password: newPassword() }));
  const [shared, setShared] = useState<SharedLogin | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/app/staff/invitations').catch(() => null);
    if (!res?.ok) return;
    const data = await res.json();
    setInvitations(data.invitations);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function add(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    setShared(null);
    try {
      if (noEmail) {
        const made = await createLogin({ role, name, ...login });
        if (!made.ok) return setMessage({ ok: false, text: t(made.key) });
        setShared(made.shared);
        setName('');
        setLogin({ signIn: '', password: newPassword() });
        window.dispatchEvent(new Event(STAFF_LOGINS_CHANGED));
      } else {
        const res = await fetch('/api/app/staff/invitations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ displayName: name, email, role }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return setMessage({ ok: false, text: ERRORS[data.error] ? t(ERRORS[data.error]) : explainError(data, t('staff.logins.bad'), lang, res.status) });
        setMessage({ ok: true, text: t('c691.staff.sent', { email }) });
        setName('');
        setEmail('');
      }
      // An invitation waiting for the same email is withdrawn by a login made for it, so the list is read again.
      await load();
    } catch {
      setMessage({ ok: false, text: t('c691.staff.err.reach') });
    } finally {
      setBusy(false);
    }
  }

  async function resend(id: string) {
    setBusy(true);
    await fetch(`/api/app/staff/invitations/${id}/resend`, { method: 'POST' }).catch(() => null);
    setBusy(false);
    setMessage({ ok: true, text: 'Invitation sent again.' });
    await load();
  }

  async function withdraw(id: string) {
    setBusy(true);
    const res = await fetch(`/api/app/staff/invitations/${id}`, { method: 'DELETE' }).catch(() => null);
    setBusy(false);
    setWithdrawing(null);
    setMessage(res?.ok ? { ok: true, text: t('staff.logins.withdrawn') } : { ok: false, text: t('staff.logins.bad') });
    await load();
  }

  if (!roles.length) return null;

  return (
    <Card className="flex w-full max-w-2xl flex-col gap-4" data-staff-add>
      <div className="flex flex-wrap items-center gap-x-1">
        <h2 id="staff-add-h" className="text-base font-bold text-slate">{t('c691.staff.title')}</h2>
        <InfoTip>{t(noEmail ? 'staff.logins.hint' : 'c691.staff.how')}</InfoTip>
      </div>
      <form onSubmit={add} className="flex flex-col gap-3" aria-labelledby="staff-add-h">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input id="invite-name" label={t('login.field.name')} autoComplete="off" required maxLength={noEmail ? 80 : 200} value={name} onChange={(e) => setName(e.target.value)} />
          <Select id="invite-role" label={t('login.field.role')} required value={role} onChange={(e) => setRole(e.target.value)}>
            {roles.map((r) => (
              <option key={r} value={r}>
                {t(`role.${r}` as MessageKey)}
              </option>
            ))}
          </Select>
        </div>
        {noEmail ? (
          <NoEmailFields signIn={login.signIn} password={login.password} onChange={(patch) => setLogin({ ...login, ...patch })} />
        ) : (
          <Input id="invite-email" label={t('c691.staff.email')} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        )}
        <Checkbox id="staff-no-email" label={t('c691.staff.noEmail')} checked={noEmail} onChange={(e) => { setNoEmail(e.target.checked); setMessage(null); }} />
        <Button type="submit" data-staff-add-submit disabled={busy || !role} className="w-full sm:w-auto sm:self-start">
          {t('c691.staff.add')}
        </Button>
      </form>
      {shared && <SharedLoginBox shared={shared} />}
      {message && (
        <p role={message.ok ? 'status' : 'alert'} className={`text-sm font-medium ${message.ok ? 'text-emerald-text' : 'text-red-800'}`}>
          {message.text}
        </p>
      )}
      {invitations !== null && invitations.length > 0 && (
        <ul className="flex flex-col gap-2">
          {invitations.map((i) => (
            <li key={i.invitation_id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate/10 p-3 text-sm">
              <span className="text-slate">
                <strong>{i.display_name}</strong> · {ROLE_LABELS[i.role] ?? i.role} · {i.email}
                <span className="block text-slate/70">{STATUS_LABELS[i.status]}</span>
              </span>
              <span className="flex flex-wrap gap-2">
                {(i.status === 'sent' || i.status === 'pending') && (
                  <Button type="button" variant="outline" disabled={busy} onClick={() => resend(i.invitation_id)}>
                    Resend
                  </Button>
                )}
                {(i.status === 'pending' || i.status === 'needs_founder') && withdrawing !== i.invitation_id && (
                  <Button type="button" variant="outline" disabled={busy} data-invite-withdraw onClick={() => setWithdrawing(i.invitation_id)}>
                    {t('staff.logins.withdraw')}
                  </Button>
                )}
              </span>
              {withdrawing === i.invitation_id && (
                <div role="group" aria-label={t('staff.logins.withdraw')} className="flex w-full flex-col gap-2 rounded-md border-2 border-red-800 p-3">
                  <p className="text-sm font-medium text-slate">{t('staff.logins.withdraw.ask', { name: i.display_name })}</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={busy} data-invite-withdraw-confirm onClick={() => withdraw(i.invitation_id)} className={DANGER}>
                      {t('staff.logins.withdraw')}
                    </button>
                    <Button type="button" variant="outline" disabled={busy} onClick={() => setWithdrawing(null)}>
                      {t('staff.logins.cancel')}
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
