'use client';

import { Checkbox } from '@/components/ui/Checkbox';
import { useWords } from '@/components/app-shell/Words';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { FounderAccountTools } from './FounderAccountTools';
import { TeachEmpty } from '@/components/app-ui/TeachEmpty';
import { useStepUp } from '@/components/auth/StepUp';
import type { MessageKey } from '@/lib/i18n';

// Account list with "send reset code" (C89). Used by principals and school
// admins for their own school (/app/staff, endpoint /api/app/users) and by
// super_admin for every account (/control/users, endpoint /api/control/users).
// A reset emails the person a one-time code; nobody but them ever sees or
// chooses their password.
//
// C564: on the school's own list (`manage`), the principal or school admin can also "Turn off login", "Turn on
// again" or "Delete login" for a colleague, after a plain in-page confirmation, behind the step-up check. Never for
// themselves, and a school admin never for a principal (the server says the same, and refuses the last principal).

// Sent by "Create a login" beside the list, so the list reads the accounts again.
export const STAFF_LOGINS_CHANGED = 'staff-logins-changed';
// The confirming button of a step that cannot be undone (as in Control's people panel).
export const DANGER = 'min-h-[44px] rounded-md bg-red-800 px-5 text-sm font-semibold text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal disabled:opacity-60';
type Manage = { currentUserId: string; actorRole: string };
type LoginAct = 'off' | 'on' | 'delete';
const ACT_BAD = ['own_account', 'not_allowed', 'last_principal', 'not_found', 'account_not_deleted'];

type Account = {
  userId: string;
  displayName: string;
  email: string | null;
  role: string;
  isActive: boolean;
  schools?: string;
};

const SEND_ERROR: Record<string, string> = {
  no_email: 'This account has no email, so no code can be sent.',
  not_found: 'That account is not in this school.',
  rate_limited: 'An email was sent to this address a moment ago. Wait a minute, then try again.',
  email_limit: 'The email service has reached its hourly limit. Try again later, or use Founder tools to create a link to share.',
  email_send_failed: 'The email service refused to send. Check the SMTP settings in Supabase, or use Founder tools to create a link to share.',
  forbidden: 'Only principals, school admins and platform admins can do this.',
};

function formatRole(role: string): string {
  return role
    .split('_')
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

export function StaffAccounts({
  endpoint,
  showSchools = false,
  founderTools = false,
  currentUserId,
  profileBase,
  manage,
}: {
  endpoint: string;
  showSchools?: boolean;
  founderTools?: boolean;
  // The signed-in founder: their own row hides "Remove authenticator" (C95).
  currentUserId?: string;
  // The school's staff list (C235-D): each member of staff's name opens their profile at `${profileBase}/${userId}`
  // (a parent's login, listed here for its reset code, has no staff profile).
  profileBase?: string;
  // The school's own list (C564): who is signed in and their role, for the login buttons each row may show.
  manage?: Manage;
}) {
  const { t } = useWords();
  const { stepUpFetch } = useStepUp();
  const [asking, setAsking] = useState<{ userId: string; act: LoginAct } | null>(null);
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [signOut, setSignOut] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<{ userId: string; ok: boolean; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch(endpoint);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoadError(res.status === 403 ? SEND_ERROR.forbidden : 'We could not load the accounts. Please refresh.');
        return;
      }
      setAccounts(data.accounts as Account[]);
    } catch {
      setLoadError('We could not reach the server. Check your connection and refresh.');
    }
  }, [endpoint]);

  useEffect(() => {
    load();
    const again = () => void load();
    window.addEventListener(STAFF_LOGINS_CHANGED, again);
    return () => window.removeEventListener(STAFF_LOGINS_CHANGED, again);
  }, [load]);

  async function actOn(a: Account, act: LoginAct) {
    setBusy(a.userId);
    setResult(null);
    const res = await stepUpFetch(`${endpoint}/${a.userId}`, {
      method: act === 'delete' ? 'DELETE' : 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      ...(act === 'delete' ? {} : { body: JSON.stringify({ active: act === 'on' }) }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(null);
    setAsking(null);
    if (res?.ok) {
      setResult({ userId: a.userId, ok: true, text: t(`staff.logins.done.${act}` as MessageKey) });
      await load();
      return;
    }
    // The step-up dialog was closed: nothing was done and nothing needs saying.
    if (data?.error === 'step_up_required') return;
    const why = ACT_BAD.includes(data?.error) ? (data.error as string) : null;
    setResult({ userId: a.userId, ok: false, text: t(why ? (`staff.logins.bad.${why}` as MessageKey) : 'staff.logins.bad') });
  }

  // Which login buttons a row shows: none for yourself, a parent's login, or (for a school admin) a principal.
  const canManage = (a: Account) => Boolean(manage) && a.userId !== manage?.currentUserId && a.role !== 'parent' && !(a.role === 'principal' && manage?.actorRole !== 'principal');

  async function sendReset(a: Account) {
    setBusy(a.userId);
    setResult(null);
    try {
      const res = await fetch(`${endpoint}/${a.userId}/send-reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ signOutEverywhere: signOut }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setResult({ userId: a.userId, ok: false, text: SEND_ERROR[data.error] ?? 'The code could not be sent. Please try again.' });
        return;
      }
      const signedOut = data.signedOutSessions > 0 ? ` Signed out of ${data.signedOutSessions} device(s).` : '';
      setResult({
        userId: a.userId,
        ok: true,
        text: `Reset code sent to ${a.email}. They open the login page, choose "Forgot password?" and enter it.${signedOut}`,
      });
    } catch {
      setResult({ userId: a.userId, ok: false, text: 'We could not reach the server. Please try again.' });
    } finally {
      setBusy(null);
    }
  }

  const q = query.trim().toLowerCase();
  const shown = (accounts ?? []).filter(
    (a) => !q || a.displayName.toLowerCase().includes(q) || (a.email ?? '').toLowerCase().includes(q) || a.role.includes(q)
  );

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-x-1">
          <h2 className="text-base font-bold text-slate">{t('staff.reset.title')}</h2>
          <InfoTip>
            Someone forgot their password, or is signing in for the first time? Send them a reset code. It goes to the
            email on their account; they set their own password on the login page. You never see it.
          </InfoTip>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Checkbox id="reset-sign-out" label="Also sign them out on every device" checked={signOut} onChange={(e) => setSignOut(e.target.checked)} />
          <label className="flex flex-col gap-1 text-sm text-slate sm:w-64">
            <span className="sr-only">Search accounts</span>
            <input
              type="search"
              placeholder="Search name, email or role"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-h-[44px] rounded-md border-2 border-slate/20 bg-white px-3 text-base text-slate focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sapphire"
            />
          </label>
        </div>
      </Card>

      {loadError && (
        <p role="alert" className="text-sm font-medium text-red-800">
          {loadError}
        </p>
      )}
      {!accounts && !loadError && <p className="text-sm text-slate/70">Loading accounts…</p>}
      {accounts && shown.length === 0 && query && <TeachEmpty id="staff-search" compact onAction={() => setQuery('')} />}

      <ul className="flex flex-col gap-3">
        {shown.map((a) => (
          <li key={a.userId}>
            <Card className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="min-w-0 sm:flex-1">
                <p className="font-semibold text-slate">
                  {profileBase && a.role !== 'parent' ? (
                    <Link href={`${profileBase}/${a.userId}`} data-staff-profile-link={a.userId} aria-label={t('sprof.open', { name: a.displayName })} className="inline-flex min-h-[44px] items-center text-sapphire underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-royal">
                      {a.displayName}
                    </Link>
                  ) : (
                    a.displayName
                  )}
                  {!a.isActive && <span className="ml-2 text-xs font-medium text-slate/70">(switched off)</span>}
                </p>
                <p className="break-all text-sm text-slate/70">{a.email ?? 'No email on file'}</p>
                <p className="text-sm text-slate/70">
                  {formatRole(a.role)}
                  {showSchools && a.schools ? ` · ${a.schools}` : ''}
                </p>
                {result?.userId === a.userId && (
                  <p role={result.ok ? 'status' : 'alert'} className={`mt-1 text-sm font-medium ${result.ok ? 'text-emerald-text' : 'text-red-800'}`}>
                    {result.text}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:order-2 sm:items-end">
                <Button type="button" variant="outline" disabled={!a.email || busy !== null} onClick={() => sendReset(a)}>
                  {busy === a.userId && !asking ? 'Sending…' : 'Email reset code'}
                </Button>
                {/* A deleted login (switched off, no email left) has nothing to turn on again. */}
                {canManage(a) && (a.isActive || a.email) && asking?.userId !== a.userId && (
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <Button type="button" variant="outline" data-login-act={a.isActive ? 'off' : 'on'} disabled={busy !== null} onClick={() => setAsking({ userId: a.userId, act: a.isActive ? 'off' : 'on' })}>
                      {t(a.isActive ? 'staff.logins.off' : 'staff.logins.on')}
                    </Button>
                    <Button type="button" variant="outline" data-login-act="delete" disabled={busy !== null} onClick={() => setAsking({ userId: a.userId, act: 'delete' })}>
                      {t('staff.logins.delete')}
                    </Button>
                  </div>
                )}
              </div>
              {asking?.userId === a.userId && (
                <div role="group" aria-label={t(`staff.logins.${asking.act}` as MessageKey)} data-login-confirm={asking.act} className="flex w-full flex-col gap-2 rounded-md border-2 border-red-800 p-3 sm:order-3 sm:basis-full">
                  <p className="text-sm font-medium text-slate">{t(`staff.logins.${asking.act}.ask` as MessageKey, { name: a.displayName })}</p>
                  <div className="flex flex-wrap gap-2">
                    {asking.act === 'on' ? (
                      <Button type="button" disabled={busy !== null} onClick={() => actOn(a, 'on')}>
                        {t('staff.logins.on')}
                      </Button>
                    ) : (
                      <button type="button" disabled={busy !== null} data-login-confirm-go onClick={() => actOn(a, asking.act)} className={DANGER}>
                        {t(`staff.logins.${asking.act}` as MessageKey)}
                      </button>
                    )}
                    <Button type="button" variant="outline" disabled={busy !== null} onClick={() => setAsking(null)}>
                      {t('staff.logins.cancel')}
                    </Button>
                  </div>
                </div>
              )}
              {founderTools && (
                // Closed, "Founder tools" sits beside "Email reset code"; open, its panel takes the full row below.
                <div className="w-full sm:order-1 sm:w-auto sm:has-[[data-founder-tools-open]]:order-3 sm:has-[[data-founder-tools-open]]:basis-full">
                  <FounderAccountTools userId={a.userId} name={a.displayName} isSelf={a.userId === currentUserId} />
                </div>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
