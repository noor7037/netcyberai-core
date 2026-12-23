'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import type { MessageKey } from '@/lib/i18n';

// The inbox: what parents have written back (docs/25 slice 7f, C187) and the school's replies, one conversation per
// guardian's number. Staff answer in their own words only inside the 24 hours the parent's own message opened; after
// that the box is closed and says why. A parent who wrote STOP gets nothing more on WhatsApp until the office lifts
// it at their asking.
//
// C578 school f: on a laptop three panes side by side (the conversations, the open one with its reply box, and the
// parent and child); on a phone the list, then the conversation full screen with a way back. The parent's summary
// is the Parents screen's own detail (children and their classes), read in the same session.

type Thread = { thread_id: string; parent_id: string; guardian: string; children: string | null; phone_last4: string; last_inbound_at: string; unread: number; last_text: string | null; window_open: boolean; stopped: boolean };
type Message = { id: string; direction: 'in' | 'out'; at: string; text: string | null; template_name: string | null; status: string | null; by: string | null };
type Guardian = { guardian: { name: string; relation: string | null; phone_last4: string }; children: { student_id: string; name: string; class_name: string | null }[] };
const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';
const LINK = 'inline-flex min-h-[44px] items-center font-semibold text-sapphire underline';
const PANE = 'flex min-h-0 min-w-0 flex-col rounded-lg border border-slate/10 bg-white';
const REFUSALS = ['window_closed', 'stopped', 'pilot', 'text'];
const WINDOW_MS = 24 * 3600 * 1000;
const UUID = /^[0-9a-f-]{36}$/i;

export function ThreadsView({ open: openId }: { open?: string }) {
  const { t, lang } = useT();
  const toast = useToast();
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [mayLift, setMayLift] = useState(false);
  const [open, setOpen] = useState<{ thread: Thread; messages: Message[] } | null>(null);
  const [parent, setParent] = useState<Guardian | null>(null);
  const [text, setText] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [only, setOnly] = useState<'all' | 'unread'>('all');

  const load = useCallback(async () => {
    const res = await fetch('/api/app/communication/threads').catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    setThreads(body?.threads ?? []);
    setMayLift(body?.mayLift === true);
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const show = useCallback(async (threadId: string) => {
    const res = await fetch(`/api/app/communication/threads/${threadId}`).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    setOpen(body);
    setText('');
    setReason('');
    setParent(null);
    if (body?.thread?.parent_id) {
      const g = await fetch(`/api/app/guardians/${body.thread.parent_id}`).catch(() => null);
      setParent(g?.ok ? await g.json().catch(() => null) : null);
    }
  }, []);
  useEffect(() => {
    if (openId && UUID.test(openId)) void show(openId);
  }, [openId, show]);

  async function post(body: Record<string, unknown>, done: MessageKey) {
    if (!open) return;
    setBusy(true);
    const res = await fetch(`/api/app/communication/threads/${open.thread.thread_id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
    const answer = (await res?.json().catch(() => null)) ?? {};
    setBusy(false);
    if (!res?.ok) return toast.show(t(REFUSALS.includes(answer.code) ? (`thr.refused.${answer.code}` as MessageKey) : 'msg.failed'), 'danger');
    toast.show(t(done), 'success');
    await show(open.thread.thread_id);
    void load();
  }

  const shownThreads = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return (threads ?? []).filter((th) => (only === 'all' || th.unread > 0) && (!needle || `${th.guardian} ${th.children ?? ''}`.toLowerCase().includes(needle)));
  }, [threads, q, only]);

  if (threads === null) return null;
  const unread = threads.filter((th) => th.unread > 0).length;
  const when = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const th = open?.thread ?? null;
  const chip = (on: boolean) => `min-h-[44px] rounded-full border px-4 text-sm font-semibold ${on ? 'border-midnight bg-midnight text-white' : 'border-slate/20 text-slate'}`;

  // The parent and child: the guardian's relation and the number's last four digits, each child with the class, and
  // the three places a conversation leads to. `compact` is the phone's: a folded section under the name.
  const parentPanel = (compact: boolean) => {
    if (!th) return null;
    const body = (
      <div className="flex flex-col gap-2 text-sm text-slate">
        <p className="font-bold">{parent?.guardian.name ?? th.guardian}</p>
        <p className="text-slate/70">{[parent?.guardian.relation, t('c578f.thr.number', { last4: th.phone_last4 })].filter(Boolean).join(' · ')}</p>
        <h4 className="pt-1 text-xs font-bold uppercase tracking-wide text-slate/70">{t('c578f.thr.children')}</h4>
        {parent && parent.children.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {parent.children.map((c) => (
              <li key={c.student_id} className="rounded-md bg-off-white px-3 py-2">
                <span className="font-semibold">{c.name}</span>
                {c.class_name && <span className="text-slate/70"> · {c.class_name}</span>}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-md bg-off-white px-3 py-2">{th.children ?? t('c578f.thr.noChildren')}</p>
        )}
        <a data-thread-guardian={compact ? undefined : ''} className={LINK} href={`/app/parents?guardian=${th.parent_id}`}>{t('thr.seeGuardian')}</a>
        <a data-thread-complaint={compact ? undefined : ''} className={LINK} href={`/app/complaints?guardian=${th.parent_id}`}>{t('thr.complaint')}</a>
        <a data-thread-home-help={compact ? undefined : ''} className={LINK} href={`/app/parent-ai?guardian=${th.parent_id}`}>{t('thr.homeHelp')}</a>
      </div>
    );
    return compact ? (
      <details className="border-b border-slate/10 px-3 lg:hidden">
        <summary className="flex min-h-[44px] cursor-pointer items-center text-sm font-semibold text-sapphire">{t('c578f.thr.parentChild')}</summary>
        <div className="pb-3">{body}</div>
      </details>
    ) : (
      body
    );
  };

  return (
    <section lang={lang} data-threads className="grid gap-4 lg:h-[calc(100dvh-22rem)] lg:min-h-[34rem] lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)_15rem] xl:grid-cols-[22rem_minmax(0,1fr)_17rem]">
      {/* The conversations */}
      <div className={`${PANE} ${th ? 'hidden lg:flex' : 'flex'}`}>
        <div className="flex flex-col gap-2 border-b border-slate/10 p-3">
          <div className="flex flex-wrap items-center gap-x-1">
            <h2 className="text-base font-bold text-slate">{t('thr.title')}</h2>
            <InfoTip>{t('thr.how')}</InfoTip>
          </div>
          <Input id="thread-search" label={t('c578f.thr.search')} maxLength={80} value={q} onChange={(e) => setQ(e.target.value)} />
          <div role="group" aria-label={t('c578f.thr.filter')} className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={only === 'all'} className={chip(only === 'all')} onClick={() => setOnly('all')}>{t('c578f.thr.all', { count: threads.length })}</button>
            <button type="button" aria-pressed={only === 'unread'} className={chip(only === 'unread')} onClick={() => setOnly('unread')}>{t('c578f.thr.unread', { count: unread })}</button>
          </div>
        </div>
        {threads.length === 0 && <p data-threads-empty className="m-3 rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('thr.none')}</p>}
        {threads.length > 0 && shownThreads.length === 0 && <p className="m-3 rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('c578f.thr.noMatch')}</p>}
        <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2">
          {shownThreads.map((x) => (
            <li key={x.thread_id}>
              <button type="button" data-thread={x.thread_id} aria-expanded={th?.thread_id === x.thread_id} className={`flex min-h-[44px] w-full flex-col gap-0.5 rounded-md border p-3 text-left text-sm text-slate ${th?.thread_id === x.thread_id ? 'border-royal bg-royal/10' : 'border-slate/10 hover:bg-slate/5'}`} onClick={() => void show(x.thread_id)}>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{x.guardian}</span>
                  {x.unread > 0 && <Badge variant="warning">{t('thr.unread', { count: x.unread })}</Badge>}
                  {x.stopped && <Badge variant="danger">{t('thr.stopped')}</Badge>}
                </span>
                {x.children && <span className="text-slate/70">{t('thr.parentOf', { children: x.children })}</span>}
                <span className="line-clamp-2 text-slate/80">{x.last_text ?? ''}</span>
                <span className="text-xs text-slate/70">{when.format(new Date(x.last_inbound_at))}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* The open conversation */}
      <div className={`${PANE} ${th ? 'flex' : 'hidden lg:flex'}`}>
        {!open || !th ? (
          <div data-thread-none className="m-auto flex max-w-sm flex-col gap-2 p-6 text-center text-sm text-slate">
            <p className="text-base font-bold">{t('c578f.thr.pick')}</p>
            <p className="text-slate/70">{t('c578f.thr.pickHow')}</p>
          </div>
        ) : (
          <div data-thread-open className="flex min-h-0 flex-1 flex-col text-sm text-slate">
            <div className="flex flex-wrap items-center gap-x-3 border-b border-slate/10 px-3">
              <button type="button" data-thread-back className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline lg:hidden" onClick={() => { setOpen(null); setParent(null); }}>
                {t('c578f.thr.back')}
              </button>
              <h3 className="py-2 text-base font-bold">{t('thr.with', { guardian: th.guardian, last4: th.phone_last4 })}</h3>
            </div>
            {parentPanel(true)}
            <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3">
              {open.messages.map((m) => (
                <li key={m.id} data-thread-message={m.direction} className={`max-w-[85vw] rounded-lg px-3 py-2 sm:max-w-prose ${m.direction === 'in' ? 'self-start bg-off-white' : 'self-end border border-royal/30 bg-royal/10'}`}>
                  <p className="whitespace-pre-wrap break-words">{m.text ?? (m.template_name ? t('thr.template', { name: m.template_name }) : '')}</p>
                  <p className="text-xs text-slate/70">
                    {when.format(new Date(m.at))}
                    {m.direction === 'out' && m.status ? ` · ${t(`msg.state.${m.status.startsWith('blocked_') ? 'held' : m.status}` as MessageKey)}` : ''}
                    {m.by ? ` · ${m.by}` : ''}
                  </p>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate/10 p-3">
              {th.stopped ? (
                <div data-thread-stopped className="flex flex-col gap-2 rounded-md border border-slate/10 p-3">
                  <p className="font-semibold">{t('thr.stopped.how')}</p>
                  {mayLift && (
                    <div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-end">
                      <Input id="thread-lift-reason" label={t('thr.lift.reason')} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
                      <button type="button" data-thread-lift disabled={busy || !reason.trim()} className={TAP} onClick={() => void post({ action: 'lift', reason }, 'thr.lifted')}>
                        {t('thr.lift')}
                      </button>
                    </div>
                  )}
                </div>
              ) : th.window_open ? (
                <div className="flex flex-col gap-2">
                  <Textarea id="thread-reply" label={t('thr.reply.label')} rows={2} maxLength={1000} helperText={t('c578f.thr.until', { time: when.format(new Date(new Date(th.last_inbound_at).getTime() + WINDOW_MS)) })} value={text} onChange={(e) => setText(e.target.value)} />
                  <button type="button" data-thread-send disabled={busy || !text.trim()} className={`${PRIMARY} self-end`} onClick={() => void post({ action: 'reply', text }, 'thr.reply.sent')}>
                    {t('thr.reply.send')}
                  </button>
                </div>
              ) : (
                <p data-thread-closed className="rounded-md bg-off-white px-3 py-2 font-semibold">{t('thr.closed')}</p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* The parent and child (laptop) */}
      <aside aria-label={t('c578f.thr.parentChild')} className={`${PANE} hidden overflow-y-auto p-3 lg:flex`}>
        {th ? parentPanel(false) : <p className="text-sm text-slate/70">{t('c578f.thr.parentEmpty')}</p>}
      </aside>
    </section>
  );
}
