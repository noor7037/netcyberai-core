'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '@/components/app-shell/LangContext';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { GuardianFamilyApp } from './GuardianFamilyApp';
import { SummaryStrip } from '@/components/students/SummaryStrip';
import type { ParentReach } from '@/lib/parents/reach';
import { TabRow } from '@/components/students/TabRow';
import { explainError } from '@/lib/errors/catalogue';
import type { MessageKey } from '@/lib/i18n';

// Parents (docs/25 slice 7j, C192): find a guardian, then see everything about them on one screen: their children,
// what they have agreed to, their number and its state, and data requests. The office changes consent and the
// language of messages here; a teacher reads, for guardians of their own classes.

type Row = { parent_id: string; name: string; relation: string | null; phone_last4: string; children: { student_id: string; name: string; class_name: string | null }[] };
const PURPOSES = ['core_records', 'operational_communication', 'daily_pulse', 'recognition', 'weekly_brief', 'at_risk'] as const;
type Purpose = (typeof PURPOSES)[number];
type Detail = {
  guardian: { parent_id: string; name: string; relation: string | null; phone: string | null; phone_last4: string; email: string | null; preferred_language: 'en' | 'hi' | null; message_language: 'en' | 'hi' };
  phone: { usable: boolean; stopped: boolean; stopped_at: string | null; last_message: { status: string; at: string } | null; wrote_at: string | null; unread: number };
  children: { student_id: string; name: string; class_name: string | null; verification: string; consent: Record<Purpose, boolean> }[];
  requests: { request_id: string; child: string; type: string; status: string; created_at: string }[] | null;
  mayEdit: boolean;
};
const STATES = ['queued', 'uncertain', 'sent', 'delivered', 'read', 'failed', 'withdrawn'];
// The tabs of one guardian (C578): the children and their consent first; the Family app and the data requests when the person may see them.
type GuardianTab = 'children' | 'familyApp' | 'requests';
const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';

export function ParentsView({ reach = null }: { reach?: ParentReach | null } = {}) {
  const { t, lang } = useT();
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<Detail | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [tab, setTab] = useState<GuardianTab>('children');
  const detailRef = useRef<HTMLElement | null>(null);

  const load = useCallback(async (search: string) => {
    const res = await fetch(`/api/app/guardians?q=${encodeURIComponent(search)}`).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    setFailed(!body);
    if (body) setRows(body.guardians);
  }, []);
  useEffect(() => {
    const wait = setTimeout(() => void load(q), q ? 300 : 0);
    return () => clearTimeout(wait);
  }, [load, q]);

  const show = useCallback(async (parentId: string) => {
    const res = await fetch(`/api/app/guardians/${parentId}`).catch(() => null);
    const body = res?.ok ? await res.json().catch(() => null) : null;
    if (body) setOpen(body);
    else setNote({ ok: false, text: t('par.failedOne') });
  }, [t]);

  // A link from a conversation in Communication opens that guardian directly.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('guardian');
    if (id && /^[0-9a-f-]{36}$/i.test(id)) void show(id);
    const wanted = new URLSearchParams(window.location.search).get('tab');
    if (wanted === 'children' || wanted === 'familyApp' || wanted === 'requests') setTab(wanted);
  }, [show]);
  // On a phone the detail opens under the list: bring it into view when a guardian is chosen.
  const openId = open?.guardian.parent_id;
  useEffect(() => {
    if (openId && window.matchMedia('(max-width: 1023px)').matches) detailRef.current?.scrollIntoView({ block: 'start' });
  }, [openId]);
  const pickTab = (id: string) => {
    setTab(id as GuardianTab);
    const q = new URLSearchParams(window.location.search);
    q.set('tab', id);
    window.history.replaceState(null, '', `${window.location.pathname}?${q.toString()}`);
  };

  const change = async (url: string, method: 'POST' | 'PATCH', payload: unknown, done: MessageKey) => {
    if (!open) return;
    setBusy(true);
    setNote(null);
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setNote({ ok: false, text: explainError(res ? await res.json().catch(() => null) : null, t('par.notSaved'), lang, res?.status) });
    setNote({ ok: true, text: t(done) });
    await show(open.guardian.parent_id);
  };

  if (failed) return <p role="alert" className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t('par.failed')}</p>;
  const when = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
  const g = open?.guardian;
  const tabs = open ? ([['children', 'c578g.pa.tab.children'], ...(open.mayEdit ? [['familyApp', 'c578g.pa.tab.familyApp']] : []), ...(open.requests ? [['requests', 'c578g.pa.tab.requests']] : [])] as [GuardianTab, MessageKey][]) : [];
  const current = tabs.some(([id]) => id === tab) ? tab : 'children';
  const linked = rows ? rows.filter((r) => r.children.length > 0).length : null;
  const stripItems = [
    { id: 'listed', label: t(q ? 'c578g.pa.strip.matching' : 'c578g.pa.strip.listed'), value: rows ? rows.length : null, note: rows && rows.length === 50 ? t('c578g.pa.strip.firstFifty') : undefined },
    { id: 'linked', label: t('c578g.pa.strip.linked'), value: linked },
    { id: 'unlinked', label: t('c578g.pa.strip.unlinked'), value: linked === null || !rows ? null : rows.length - linked, attention: linked !== null && rows !== null && rows.length - linked > 0 },
    // The whole school's reach (C578), worked out on the server for the principal and the school admin only.
    ...(reach
      ? [
          { id: 'guardians', label: t('c578g.pa.reach.guardians'), value: reach.guardians },
          { id: 'noApp', label: t('c578g.pa.reach.noApp'), value: reach.noFamilyApp, attention: reach.noFamilyApp > 0 },
          { id: 'noConsent', label: t('c578g.pa.reach.noConsent'), value: reach.noMessageConsent, attention: reach.noMessageConsent > 0 },
          { id: 'stopped', label: t('c578g.pa.reach.stopped'), value: reach.whatsappStopped, attention: reach.whatsappStopped > 0 },
        ]
      : []),
  ];

  return (
    <div lang={lang} data-parents className="flex flex-col gap-4">
      <SummaryStrip label={t('c578g.pa.strip')} items={stripItems} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
        <section className="flex min-w-0 flex-col gap-3 rounded-lg border border-slate/10 bg-white p-4 lg:sticky lg:top-4">
          <Input id="parents-search" label={t('par.search')} maxLength={80} value={q} onChange={(e) => setQ(e.target.value)} />
          {rows && rows.length === 0 && <p data-parents-empty className="rounded-md bg-off-white px-3 py-2 text-sm text-slate">{t(q ? 'par.noneFound' : 'par.none')}</p>}
          <ul className="flex flex-col gap-2 lg:max-h-[calc(100vh-16rem)] lg:overflow-y-auto">
            {(rows ?? []).map((r) => (
              <li key={r.parent_id}>
                <button type="button" data-guardian aria-pressed={g?.parent_id === r.parent_id} className={`flex min-h-[44px] w-full flex-col items-start rounded-md border px-3 py-2 text-left text-sm ${g?.parent_id === r.parent_id ? 'border-midnight bg-royal/10' : 'border-slate/10'}`} onClick={() => void show(r.parent_id)}>
                  <span className="font-bold text-slate">{r.name}</span>
                  <span className="text-slate/70">{r.children.length ? r.children.map((c) => (c.class_name ? `${c.name} (${c.class_name})` : c.name)).join(', ') : t('par.noChild')}</span>
                </button>
              </li>
            ))}
          </ul>
          {rows && rows.length === 50 && <p className="text-xs text-slate/70">{t('par.firstFifty')}</p>}
        </section>

        <section ref={detailRef} data-guardian-open={g ? '' : undefined} className="flex min-w-0 flex-col gap-4 rounded-lg border border-slate/10 bg-white p-4 text-sm text-slate">
          {note && <p role="status" data-parents-note className={`rounded-md px-3 py-2 font-semibold ${note.ok ? 'bg-off-white text-slate' : 'border border-red-800/30 text-red-800'}`}>{note.text}</p>}
          {!open || !g ? (
            <p className="rounded-md bg-off-white px-3 py-2">{t('par.choose')}</p>
          ) : (
            <>
              <div>
                <h2 className="text-base font-bold">{g.name}</h2>
                <p className="text-slate/70">{[g.relation, g.phone ?? t('par.numberEnds', { last4: g.phone_last4 }), g.email].filter(Boolean).join(' · ')}</p>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <div data-guardian-phone className="flex flex-col gap-1 rounded-md border border-slate/10 p-3">
                  <h3 className="font-bold">{t('par.phone.title')}</h3>
                  <p className="font-semibold">{t(!open.phone.usable ? 'par.phone.notUsable' : open.phone.stopped ? 'par.phone.stopped' : 'par.phone.ok')}</p>
                  {open.phone.last_message && (
                    <p className="text-slate/70">{t('par.phone.last', { state: t(`msg.state.${open.phone.last_message.status.startsWith('blocked_') ? 'held' : STATES.includes(open.phone.last_message.status) ? open.phone.last_message.status : 'sent'}` as MessageKey), when: when.format(new Date(open.phone.last_message.at)) })}</p>
                  )}
                  <p className="text-slate/70">{open.phone.wrote_at ? t('par.phone.wrote', { when: when.format(new Date(open.phone.wrote_at)) }) : t('par.phone.neverWrote')}</p>
                  {open.phone.wrote_at && <a className="inline-flex min-h-[44px] items-center font-semibold text-sapphire underline" href="/app/communication">{t('par.phone.openThread')}</a>}
                </div>

                <div className="flex flex-col gap-2 rounded-md border border-slate/10 p-3">
                  <h3 className="font-bold">{t('par.lang.title')}</h3>
                  <p data-guardian-language={g.message_language}>{t(g.message_language === 'hi' ? 'par.lang.goesHi' : 'par.lang.goesEn')}</p>
                  {open.mayEdit && (
                    <div className="flex flex-wrap items-center gap-x-1">
                      <div className="w-full sm:max-w-xs">
                        <Select id="guardian-language" label={t('par.lang.choose')} disabled={busy} value={g.preferred_language ?? ''} onChange={(e) => void change(`/api/app/guardians/${g.parent_id}`, 'PATCH', { preferred_language: e.target.value }, 'par.lang.saved')}>
                          <option value="">{t('par.lang.school')}</option>
                          <option value="en">English</option>
                          <option value="hi">हिन्दी</option>
                        </Select>
                      </div>
                      <InfoTip>{t('par.lang.hindiHeld')}</InfoTip>
                    </div>
                  )}
                </div>
              </div>

              {tabs.length > 1 && <TabRow label={t('c578g.pa.tabs')} items={tabs.map(([id, key]) => ({ id, label: t(key), href: `?tab=${id}` }))} current={current} onSelect={pickTab} />}

              {current === 'children' && (
                <div className="flex flex-col gap-3">
                  <h3 className="font-bold">{t('par.children.title')}</h3>
                  {open.children.length === 0 && <p className="rounded-md bg-off-white px-3 py-2">{t('par.noChild')}</p>}
                  <div className="grid gap-3 xl:grid-cols-2">
                    {open.children.map((c) => (
                      <div key={c.student_id} data-guardian-child className="flex flex-col gap-2 rounded-md border border-slate/10 p-3">
                        <p>
                          <a className="inline-flex min-h-[44px] items-center font-bold text-sapphire underline" href={`/app/students/${c.student_id}`}>{c.name}</a>
                          {c.class_name ? ` · ${c.class_name}` : ''}
                        </p>
                        {c.verification !== 'active' && <p className="font-semibold">{t('par.notVerified')}</p>}
                        <ul className="flex flex-col gap-2">
                          {PURPOSES.map((p) => (
                            <li key={p} data-consent={p} data-granted={c.consent[p] ? 'yes' : 'no'} className="flex flex-wrap items-center justify-between gap-2">
                              <span className="flex flex-wrap items-center gap-2">
                                <Badge variant={c.consent[p] ? 'success' : 'neutral'}>{t(c.consent[p] ? 'par.consent.yes' : 'par.consent.no')}</Badge>
                                {t(`par.purpose.${p}` as MessageKey)}
                              </span>
                              {open.mayEdit && (c.consent[p] || c.verification === 'active') && (
                                <button type="button" data-consent-change disabled={busy} className={TAP} onClick={() => void change(`/api/app/students/${c.student_id}/consent`, 'POST', { purpose: p, granted: !c.consent[p], parentId: g.parent_id }, 'par.consent.saved')}>
                                  {t(c.consent[p] ? 'par.consent.withdraw' : 'par.consent.grant')}
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-slate/70">{t('par.consent.how')}</p>
                </div>
              )}

              {current === 'familyApp' && open.mayEdit && <GuardianFamilyApp key={g.parent_id} parentId={g.parent_id} />}

              {current === 'requests' && open.requests && (
                <div data-guardian-requests className="flex flex-col gap-2">
                  <h3 className="font-bold">{t('par.requests.title')}</h3>
                  {open.requests.length === 0 ? (
                    <p className="rounded-md bg-off-white px-3 py-2">{t('par.requests.none')}</p>
                  ) : (
                    <ul className="flex flex-col gap-1">
                      {open.requests.map((r) => (
                        <li key={r.request_id}>{t('par.requests.row', { type: t(`par.requests.type.${r.type}` as MessageKey), child: r.child, status: t(`par.requests.status.${r.status}` as MessageKey), when: when.format(new Date(r.created_at)) })}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
