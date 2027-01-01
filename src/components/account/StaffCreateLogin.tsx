'use client';

import { useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { makePassword } from '@/lib/auth/usernames';
import type { MessageKey } from '@/lib/i18n';

// Staff → "They have no email" in the one "Add staff" form (founder, C564; one form, C691): the principal or school
// admin makes a colleague's sign-in on the spot, as the founder does in Control (SchoolPeoplePanel): a sign-in name
// (a username such as priya.sharma) and a password made here (or typed), beside the form's own name and role. The
// details are shown once, to copy or share; the password is never shown again.

export type SharedLogin = { name: string; role: string; signIn: string; password: string };
// Refusals said in the Control dialog's words; the rest in this page's own.
const LOGIN_BAD = ['name', 'role', 'sign_in', 'password', 'already_registered', 'email'];
const OWN_BAD = ['taken', 'service_key'];

export const newPassword = () => {
  const bytes = new Uint8Array(64);
  crypto.getRandomValues(bytes);
  return makePassword(bytes);
};

export type NewLoginForm = { role: string; name: string; signIn: string; password: string };

// Makes the login through the school's route; a refusal comes back as the key of its words.
export async function createLogin(form: NewLoginForm): Promise<{ ok: true; shared: SharedLogin } | { ok: false; key: MessageKey }> {
  const res = await fetch('/api/app/staff/logins', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) }).catch(() => null);
  const got = (await res?.json().catch(() => null)) as (SharedLogin & { code?: string }) | null;
  if (res?.ok && got) return { ok: true, shared: { name: got.name, role: got.role, signIn: got.signIn, password: got.password } };
  const code = got?.code;
  return { ok: false, key: (code && OWN_BAD.includes(code) ? `staff.logins.bad.${code}` : code && LOGIN_BAD.includes(code) ? `login.bad.${code}` : 'staff.logins.bad') as MessageKey };
}

// The two boxes a person with no email needs, in place of the email box.
export function NoEmailFields({ signIn, password, onChange }: { signIn: string; password: string; onChange: (patch: Partial<Pick<NewLoginForm, 'signIn' | 'password'>>) => void }) {
  const { t } = useWords();
  return (
    <div data-staff-create-login className="flex flex-col gap-3">
      <Input
        id="staff-login-sign-in"
        label={t('login.field.signIn')}
        helperText={t('c691.staff.signIn.hint')}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        maxLength={254}
        value={signIn}
        onChange={(e) => onChange({ signIn: e.target.value })}
        required
      />
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <Input id="staff-login-password" label={t('login.field.password')} autoComplete="new-password" spellCheck={false} maxLength={72} value={password} onChange={(e) => onChange({ password: e.target.value })} required />
        </div>
        <Button type="button" variant="outline" onClick={() => onChange({ password: newPassword() })}>
          {t('login.newPassword')}
        </Button>
      </div>
    </div>
  );
}

export function SharedLoginBox({ shared }: { shared: SharedLogin }) {
  const { t } = useWords();
  const [copied, setCopied] = useState<SharedLogin | null>(null);
  const shareText = [
    `${t('login.share.name')}: ${shared.name}`,
    `${t('login.share.role')}: ${t(`role.${shared.role}` as MessageKey)}`,
    `${t('login.share.address')}: ${typeof window === 'undefined' ? '' : window.location.origin}/login`,
    `${t('login.share.signIn')}: ${shared.signIn}`,
    `${t('login.share.password')}: ${shared.password}`,
  ].join('\n');
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  return (
    <div data-staff-login-shared role="status" className="flex flex-col gap-2 rounded-lg border-2 border-emerald-text bg-white p-4 text-sm text-slate">
      <p className="font-bold text-emerald-text">{t('login.shared.title')}</p>
      <pre className="whitespace-pre-wrap break-all rounded-md bg-off-white p-3 font-mono text-sm">{shareText}</pre>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={() => void navigator.clipboard?.writeText(shareText).then(() => setCopied(shared))}>
          {t(copied === shared ? 'login.copied' : 'login.copy')}
        </Button>
        {canShare && (
          <Button type="button" variant="outline" onClick={() => void navigator.share({ text: shareText }).catch(() => undefined)}>
            {t('staff.logins.share')}
          </Button>
        )}
        <span className="text-slate/70">{t('login.shared.once')}</span>
      </div>
    </div>
  );
}
