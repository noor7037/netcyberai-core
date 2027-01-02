'use client';

import { useRef, useState } from 'react';
import { useStepUp } from '@/components/auth/StepUp';
import { useWords } from '@/components/app-shell/Words';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import type { InvitationList } from '@/lib/control/family-invitations';

// Control → Family → Who can join (C694): the switch "only invited families", a box to paste emails, and the list.
// Nothing is sent from here: "Copy message" gives the founder words to send himself.
export function InviteFamiliesCard({ inviteOnly, initial, message }: { inviteOnly: boolean; initial: InvitationList; message: string }) {
  const { t, lang } = useWords();
  const { stepUpFetch } = useStepUp();
  const [on, setOn] = useState(inviteOnly);
  const [list, setList] = useState(initial);
  const [query, setQuery] = useState('');
  const [emails, setEmails] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string; notEmails?: string } | null>(null);
  const [removed, setRemoved] = useState<{ email: string; joined: boolean } | null>(null);
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  const asked = useRef(0);

  const post = async (body: Record<string, unknown>) => {
    const res = await stepUpFetch('/api/control/family', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    return { ok: Boolean(res?.ok), data: (await res?.json().catch(() => null)) as { added?: number; already?: number; notEmails?: string[]; joined?: boolean; error?: string } | null };
  };
  // The list as the server has it now; an older answer arriving late is dropped.
  const load = async (q: string, offset = 0) => {
    const mine = ++asked.current;
    const res = await stepUpFetch(`/api/control/family?${new URLSearchParams({ list: 'invitations', q, offset: String(offset) })}`).catch(() => null);
    const next = res?.ok ? ((await res.json().catch(() => null)) as InvitationList | null) : null;
    if (mine !== asked.current) return;
    if (!next) return setResult({ ok: false, text: t('control.family.join.loadFailed') });
    setList((was) => (offset ? { ...next, rows: [...was.rows, ...next.rows] } : next));
  };
  const toggle = async () => {
    setBusy(true);
    setResult(null);
    const r = await post({ action: 'invite_only', on: !on });
    setBusy(false);
    if (r.ok) setOn(!on);
    else setResult({ ok: false, text: t('control.family.join.failed') });
  };
  const add = async (text: string, fromBox: boolean) => {
    setBusy(true);
    setResult(null);
    const r = await post({ action: 'invite_add', emails: text });
    setBusy(false);
    if (!r.ok || !r.data) return setResult({ ok: false, text: t(r.data?.error === 'too_many' ? 'control.family.join.tooMany' : 'control.family.join.failed') });
    const notEmails = r.data.notEmails?.length ? r.data.notEmails.join(', ') : undefined;
    setResult({ ok: true, text: t('control.family.join.added', { added: r.data.added ?? 0, already: r.data.already ?? 0 }), notEmails });
    setRemoved(null);
    // The box keeps what was typed when something in it was not an email, so it can be put right.
    if (fromBox && !notEmails) setEmails('');
    await load(query);
  };
  const remove = async (email: string) => {
    setBusy(true);
    setResult(null);
    const r = await post({ action: 'invite_remove', email });
    setBusy(false);
    if (!r.ok) return setResult({ ok: false, text: t('control.family.join.failed') });
    setRemoved({ email, joined: r.data?.joined === true });
    await load(query);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied('yes');
    } catch {
      setCopied('no');
    }
  };
  const date = (iso: string) => new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }).format(new Date(iso));

  return (
    <section aria-labelledby="family-join" data-invite-only={on ? 'on' : 'off'} className="flex max-w-2xl min-w-0 flex-col gap-4 rounded-xl border border-slate/15 bg-white p-4">
      <h2 id="family-join" className="text-lg font-bold text-slate">
        {t('control.family.join.title')}
      </h2>
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-sm font-semibold text-slate">{on ? t('control.family.join.isOn') : t('control.family.join.isOff')}</p>
        <Button type="button" variant="outline" onClick={() => void toggle()} disabled={busy}>
          {on ? t('control.family.join.turnOff') : t('control.family.join.turnOn')}
        </Button>
      </div>
      <p className="text-sm text-slate/80">{t('control.family.join.parentNote')}</p>

      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          void add(emails, true);
        }}
      >
        <Textarea id="join-emails" label={t('control.family.join.emails')} helperText={t('control.family.join.emailsHelp')} rows={3} value={emails} onChange={(e) => setEmails(e.target.value)} />
        <div>
          <Button type="submit" disabled={busy || !emails.trim()}>
            {t('control.family.join.invite')}
          </Button>
        </div>
      </form>
      {result && (
        <div role="status" data-invite-result className="flex flex-col gap-1">
          <p className={`text-sm font-semibold ${result.ok ? 'text-emerald-text' : 'text-coral-deep'}`}>{result.text}</p>
          {result.notEmails && <p className="break-all text-sm font-semibold text-coral-deep">{t('control.family.join.notEmails', { list: result.notEmails })}</p>}
        </div>
      )}

      <div className="flex flex-col gap-2 border-t border-slate/15 pt-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="outline" onClick={() => void copy()}>
            {t('control.family.join.copy')}
          </Button>
          <p className="text-sm text-slate/80">{t('control.family.join.copyNote')}</p>
        </div>
        {copied && (
          <p role="status" className="text-sm font-semibold text-slate">
            {t(copied === 'yes' ? 'control.family.join.copied' : 'control.family.join.copyFailed')}
          </p>
        )}
        {copied === 'no' && <Textarea id="join-message" label={t('control.family.join.messageLabel')} rows={5} readOnly value={message} />}
      </div>

      <div className="flex flex-col gap-3 border-t border-slate/15 pt-3">
        <p className="text-sm font-bold text-slate">{t('control.family.join.counts', { invited: list.invited, joined: list.joined })}</p>
        {(list.invited > 20 || query) && (
          <Input
            id="join-search"
            type="search"
            label={t('control.family.join.search')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              void load(e.target.value);
            }}
          />
        )}
        {removed && (
          <div role="status" className="flex flex-col gap-1 rounded-md border border-slate/20 bg-off-white px-3 py-2">
            <div className="flex flex-wrap items-center gap-3">
              <p className="min-w-0 break-all text-sm font-semibold text-slate">{t('control.family.join.removed', { email: removed.email })}</p>
              <Button type="button" variant="outline" onClick={() => void add(removed.email, false)} disabled={busy}>
                {t('control.family.join.undo')}
              </Button>
            </div>
            {removed.joined && list.joined === 0 && <p className="text-sm text-slate/80">{t('control.family.join.accountStays')}</p>}
          </div>
        )}
        {list.rows.length === 0 ? (
          <p className="text-sm text-slate/80">{t(query ? 'control.family.join.none' : 'control.family.join.empty')}</p>
        ) : (
          <>
            {list.joined > 0 && <p className="text-sm text-slate/80">{t('control.family.join.accountStays')}</p>}
            <ul data-invitations className="divide-y divide-slate/10">
              {list.rows.map((r) => (
                <li key={r.email} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <p className="break-all text-sm font-semibold text-slate">{r.email}</p>
                    <p className={`text-sm ${r.joinedAt ? 'font-semibold text-emerald-text' : 'text-slate/80'}`}>
                      {r.joinedAt ? t('control.family.join.joined', { date: date(r.joinedAt) }) : t('control.family.join.invited', { date: date(r.invitedAt) })}
                    </p>
                  </div>
                  <button type="button" className="inline-flex min-h-[44px] shrink-0 items-center rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60" aria-label={t('control.family.join.removeFor', { email: r.email })} onClick={() => void remove(r.email)} disabled={busy}>
                    {t('control.family.join.remove')}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {list.rows.length < list.matching && (
          <div>
            <Button type="button" variant="outline" onClick={() => void load(query, list.rows.length)} disabled={busy}>
              {t('control.family.join.more')}
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
