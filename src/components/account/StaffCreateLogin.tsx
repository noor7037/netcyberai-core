'use client';

import { useState, type FormEvent } from 'react';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { useWords } from '@/components/app-shell/Words';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { makePassword } from '@/lib/auth/usernames';
import type { MessageKey } from '@/lib/i18n';
import { STAFF_LOGINS_CHANGED } from './StaffAccounts';

// Staff → "Create a login" (founder, C564), beside "Invite staff": the principal or school admin makes a colleague's
// sign-in on the spot, as the founder does in Control (SchoolPeoplePanel): a role, a name, a sign-in name (a username
// such as priya.sharma, or an email) and a password made here (or typed). The details are shown once, to copy or
// share; the password is never shown again. The roles offered are the ones the server lets this person give.

type Shared = { name: string; role: string; signIn: string; password: string };
// Refusals said in the Control dialog's words; the rest in this page's own.
const LOGIN_BAD = ['name', 'role', 'sign_in', 'password', 'already_registered', 'email'];
const OWN_BAD = ['taken', 'service_key'];

const newPassword = () => {
  const bytes = new Uint8Array(64);
  crypto.getRandomValues(bytes);
  return makePassword(bytes);
};

export function StaffCreateLogin({ roles }: { roles: string[] }) {
  const { t } = useWords();
  const [form, setForm] = useState(() => ({ role: roles.includes('teacher') ? 'teacher' : (roles[0] ?? ''), name: '', signIn: '', password: newPassword() }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shared, setShared] = useState<Shared | null>(null);
  const [copied, setCopied] = useState(false);

  if (!roles.length) return null;

  async function create(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await fetch('/api/app/staff/logins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }).catch(() => null);
    const got = (await res?.json().catch(() => null)) as (Shared & { code?: string }) | null;
    setBusy(false);
    if (res?.ok && got) {
      setShared({ name: got.name, role: got.role, signIn: got.signIn, password: got.password });
      setCopied(false);
      setForm({ role: form.role, name: '', signIn: '', password: newPassword() });
      window.dispatchEvent(new Event(STAFF_LOGINS_CHANGED));
      return;
    }
    const code = got?.code;
    setShared(null);
    setError(code && OWN_BAD.includes(code) ? t(`staff.logins.bad.${code}` as MessageKey) : code && LOGIN_BAD.includes(code) ? t(`login.bad.${code}` as MessageKey) : t('staff.logins.bad'));
  }

  const shareText = shared
    ? [
        `${t('login.share.name')}: ${shared.name}`,
        `${t('login.share.role')}: ${t(`role.${shared.role}` as MessageKey)}`,
        `${t('login.share.address')}: ${typeof window === 'undefined' ? '' : window.location.origin}/login`,
        `${t('login.share.signIn')}: ${shared.signIn}`,
        `${t('login.share.password')}: ${shared.password}`,
      ].join('\n')
    : '';
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <Card className="flex w-full flex-col gap-4" data-staff-create-login>
      <div className="flex flex-wrap items-center gap-x-1">
        <h2 className="text-base font-bold text-slate">{t('login.create.title')}</h2>
        <InfoTip>{t('staff.logins.hint')}</InfoTip>
      </div>
      <form onSubmit={create} className="flex flex-col gap-3">
        <Select id="staff-login-role" label={t('login.field.role')} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} required>
          {roles.map((r) => (
            <option key={r} value={r}>
              {t(`role.${r}` as MessageKey)}
            </option>
          ))}
        </Select>
        <Input id="staff-login-name" label={t('login.field.name')} autoComplete="off" maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <Input
          id="staff-login-sign-in"
          label={t('login.field.signIn')}
          helperText={t('login.field.signIn.hint')}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          value={form.signIn}
          onChange={(e) => setForm({ ...form, signIn: e.target.value })}
          required
        />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1">
            <Input id="staff-login-password" label={t('login.field.password')} autoComplete="new-password" spellCheck={false} maxLength={72} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </div>
          <Button type="button" variant="outline" onClick={() => setForm({ ...form, password: newPassword() })}>
            {t('login.newPassword')}
          </Button>
        </div>
        <Button type="submit" data-staff-create-login-submit disabled={busy || !form.role || !form.name.trim() || !form.signIn.trim() || !form.password} className="w-full sm:w-auto sm:self-start">
          {t('login.create')}
        </Button>
        {error && (
          <p role="alert" className="text-sm font-medium text-red-800">
            {error}
          </p>
        )}
      </form>
      {shared && (
        <div data-staff-login-shared role="status" className="flex flex-col gap-2 rounded-lg border-2 border-emerald-text bg-white p-4 text-sm text-slate">
          <p className="font-bold text-emerald-text">{t('login.shared.title')}</p>
          <pre className="whitespace-pre-wrap break-all rounded-md bg-off-white p-3 font-mono text-sm">{shareText}</pre>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="outline" onClick={() => void navigator.clipboard?.writeText(shareText).then(() => setCopied(true))}>
              {t(copied ? 'login.copied' : 'login.copy')}
            </Button>
            {canShare && (
              <Button type="button" variant="outline" onClick={() => void navigator.share({ text: shareText }).catch(() => undefined)}>
                {t('staff.logins.share')}
              </Button>
            )}
            <span className="text-slate/70">{t('login.shared.once')}</span>
          </div>
        </div>
      )}
    </Card>
  );
}
