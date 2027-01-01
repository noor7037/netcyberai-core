'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AppCard } from '@/components/app-ui/Card';
import { DataList, type DataColumn } from '@/components/app-ui/DataList';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { ErrorState, Skeleton } from '@/components/app-ui/States';
import { StatusPill } from '@/components/app-ui/StatusPill';
import type { StatusTone } from '@/components/app-ui/tones';
import { useWords } from '@/components/app-shell/Words';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { Switch } from '@/components/ui/Switch';
import { lastGraceDay } from '@/lib/control/grace-day';
import { moduleOffSentenceFrom } from '@/lib/i18n/module-off-words';
import {
  accessModeLabel,
  describeEntitlementChange,
  isAlwaysOn,
  type AccessMode,
  type EntitlementHistoryEntry,
  type PlanSummary,
  type SchoolEntitlements,
} from '@/lib/contracts/entitlements';
import { AI_MARKING_PAGES_LIMIT, STANDARD_AI_MARKING_PAGES } from '@/lib/contracts/marking';
import { MODULE_GROUPS, MODULE_REGISTRY, type ModuleDefinition } from '@/lib/contracts/modules';

// Control → a school → Modules & access (C123): apply a plan, switch a
// module on or off, set the access mode (with a grace end date), each with
// a required reason, and see who changed what and when (from the audit
// log). Everything goes through the entitlements API, which checks the
// founder's session and writes the audit row; this screen only asks.

// planLimits: the plan's own limits per module (W15-D), shown beside the limits in the school's own rows.
export type EntitlementsData = {
  entitlements: SchoolEntitlements;
  plans: PlanSummary[];
  history: EntitlementHistoryEntry[];
  planLimits?: Partial<Record<string, Readonly<Record<string, number>>>>;
};
export type EntitlementsApi = { load(): Promise<EntitlementsData>; change(body: Record<string, unknown>): Promise<void> };

export function entitlementsApi(schoolId: string): EntitlementsApi {
  const url = `/api/control/schools/${schoolId}/entitlements`;
  return {
    async load() {
      const r = await fetch(`${url}?history=1`, { cache: 'no-store' });
      if (!r.ok) throw new Error('Could not load this school’s modules.');
      const body = await r.json();
      return { entitlements: body.entitlements, plans: body.plans ?? [], history: body.history ?? [], planLimits: body.planLimits ?? {} };
    },
    async change(payload) {
      const r = await fetch(url, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error ?? 'The change was not saved.');
    },
  };
}

const ACCESS_MODES: AccessMode[] = ['full', 'grace', 'read_only', 'suspended'];
const ACCESS_TONE: Record<AccessMode, StatusTone> = { full: 'success', grace: 'warning', read_only: 'alert', suspended: 'alert' };
const ACCESS_HELP: Record<AccessMode, string> = {
  full: 'Everything the school has switched on works.',
  grace: 'Everything works until the end date, then the school becomes read only by itself.',
  read_only: 'People can view and export, but not change anything.',
  suspended: 'Only Help Center and Raise Ticket stay open.',
};
const button = 'min-h-[44px] rounded-md bg-sapphire px-4 text-sm font-semibold text-white disabled:opacity-60';
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
// The last day of a grace period, from the instant it ends: India's day, whatever zone the browser is in, and the
// same day Billing & Plans and the school's own screen name (lastGraceDay).
const graceDay = (endsAt: string) => new Date(`${lastGraceDay(endsAt)}T00:00:00Z`).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: 'UTC' });
const validReason = (r: string) => r.trim().length >= 3 && r.trim().length <= 500;
const pages = (n: number) => n.toLocaleString('en-IN');

function Reason({ value, onChange, id }: { value: string; onChange: (v: string) => void; id: string }) {
  return <Input id={id} label="Reason (only you can read it; the school never sees it)" value={value} onChange={(e) => onChange(e.target.value)} maxLength={500} required />;
}

export function SchoolEntitlementsPanel({
  api,
  initial,
  initialDialog,
}: {
  api: EntitlementsApi;
  initial?: EntitlementsData;
  // Render tests only: the switch dialog open for a module, with an error.
  initialDialog?: { moduleId: string; error?: string };
}) {
  const { lang, t, words } = useWords();
  const [data, setData] = useState<EntitlementsData | null>(initial ?? null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialDialog?.error ?? null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<AccessMode>(initial?.entitlements.accessMode ?? 'full');
  const [graceDate, setGraceDate] = useState('');
  const [accessReason, setAccessReason] = useState('');
  const [planId, setPlanId] = useState('');
  const [planReason, setPlanReason] = useState('');
  const [toggle, setToggle] = useState<ModuleDefinition | null>(MODULE_REGISTRY.find((m) => m.id === initialDialog?.moduleId) ?? null);
  const [toggleReason, setToggleReason] = useState('');
  // The Exams row's AI marking page limit (W15-D): what is typed, why, and whether the last error belongs to it.
  const [aiPages, setAiPages] = useState('');
  const [aiReason, setAiReason] = useState('');
  const [aiBox, setAiBox] = useState(false);

  const load = useCallback(() => {
    setLoadError(null);
    api
      .load()
      .then((d) => {
        setData(d);
        setMode(d.entitlements.accessMode);
      })
      .catch((e: Error) => setLoadError(e.message));
  }, [api]);
  useEffect(() => {
    if (!initial) load();
  }, [initial, load]);

  // One change at a time; on success the screen reloads the server's truth.
  async function change(body: Record<string, unknown>, done: () => void, inAiBlock = false) {
    setBusy(true);
    setError(null);
    setAiBox(inAiBlock);
    try {
      await api.change(body);
      done();
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The change was not saved.');
    } finally {
      setBusy(false);
    }
  }

  if (loadError) return <ErrorState message={loadError} onRetry={load} />;
  if (!data) return <Skeleton lines={6} />;

  const { entitlements: ent, plans, history, planLimits } = data;
  const isOn = (m: ModuleDefinition) => isAlwaysOn(m.id) || ent.modules[m.id]?.enabled === true;
  const onCount = MODULE_REGISTRY.filter(isOn).length;
  const label = (id: string) => MODULE_REGISTRY.find((m) => m.id === id)?.label ?? id;
  const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const plan = plans.find((p) => p.planId === planId);

  const setAccess = (e: FormEvent) => {
    e.preventDefault();
    // The grace period runs to the end of that day, India time.
    change({ accessMode: mode, ...(mode === 'grace' ? { graceEndsAt: `${graceDate}T23:59:59+05:30` } : {}), reason: accessReason.trim() }, () => setAccessReason(''));
  };
  const applyPlan = (e: FormEvent) => {
    e.preventDefault();
    change({ applyPlan: planId, reason: planReason.trim() }, () => setPlanReason(''));
  };

  // Shown on the page, or inside the switch dialog while it is open (a
  // modal dialog covers the page, so an error behind it would not be seen).
  const errorBox = (
    <p role="alert" className="rounded-md border border-coral/40 bg-coral/10 p-3 text-sm text-slate">
      {error}
    </p>
  );
  // The Exams row's block: the plan's monthly page limit, the school's own, and the two ways to change it. Marking reads the
  // school's row (the effective limit), so a number set here is the one that counts; the plan's is kept beside it.
  const aiBlock = (m: ModuleDefinition) => {
    const e = ent.modules[m.id];
    const planValue = planLimits?.[m.id]?.[AI_MARKING_PAGES_LIMIT];
    const own = e?.limits?.[AI_MARKING_PAGES_LIMIT];
    const typed = Number(aiPages);
    const validPages = aiPages.trim() !== '' && /^\d+$/.test(aiPages.trim()) && Number.isSafeInteger(typed);
    const byHand = typeof own === 'number' && own !== planValue;
    const base = { moduleId: m.id, enabled: true, reason: aiReason.trim() };
    return (
      <div className="mt-2 flex basis-full flex-col gap-2 rounded-lg border border-slate/10 p-3" data-ai-pages-limit>
        <div className="flex flex-wrap items-center gap-x-1">
          <p className="text-sm font-semibold text-slate">{t('school.aiPages.title')}</p>
          <InfoTip label={t('school.aiPages.title')}>{t('school.aiPages.help')}</InfoTip>
        </div>
        <p className="text-xs text-slate/70">{typeof planValue === 'number' ? t('school.aiPages.plan', { n: pages(planValue) }) : t('school.aiPages.planNone', { n: pages(STANDARD_AI_MARKING_PAGES) })}</p>
        <p className="text-sm text-slate">
          {typeof own !== 'number' ? t('school.aiPages.none', { n: pages(STANDARD_AI_MARKING_PAGES) }) : t(byHand ? 'school.aiPages.byHand' : 'school.aiPages.fromPlan', { n: pages(own) })}
        </p>
        <form
          className="flex flex-col gap-3"
          onSubmit={(ev) => {
            ev.preventDefault();
            change({ ...base, limits: { ...(e?.limits ?? {}), [AI_MARKING_PAGES_LIMIT]: typed } }, () => {
              setAiPages('');
              setAiReason('');
            }, true);
          }}
        >
          <Input id="ai-pages-input" type="number" inputMode="numeric" min={0} step={1} label={t('school.aiPages.input')} value={aiPages} onChange={(ev) => setAiPages(ev.target.value)} error={aiPages.trim() !== '' && !validPages ? t('school.aiPages.invalid') : undefined} />
          <Reason id="ai-pages-reason" value={aiReason} onChange={setAiReason} />
          {error && aiBox && errorBox}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy || !validPages || !validReason(aiReason)} className={button}>
              {t('school.aiPages.set')}
            </button>
            <button
              type="button"
              disabled={busy || !validReason(aiReason) || !e || (e.source === 'plan' && own === planValue)}
              className="min-h-[44px] rounded-md border border-sapphire px-4 text-sm font-semibold text-sapphire disabled:opacity-60"
              onClick={() =>
                change({ ...base, clearLimit: AI_MARKING_PAGES_LIMIT }, () => {
                  setAiPages('');
                  setAiReason('');
                }, true)
              }
            >
              {t('school.aiPages.usePlan')}
            </button>
          </div>
        </form>
      </div>
    );
  };
  const closeToggle = () => {
    setToggle(null);
    setError(null);
  };

  const columns: DataColumn<EntitlementHistoryEntry>[] = [
    { key: 'what', header: 'What changed', primary: true, render: (h) => describeEntitlementChange(h, label) },
    { key: 'who', header: 'Who', render: (h) => h.actorName ?? 'SchoolingRoot (automatic)' },
    { key: 'when', header: 'When', render: (h) => when(h.at) },
    { key: 'why', header: 'Reason', render: (h) => h.reason ?? '—' },
  ];

  return (
    <div className="flex flex-col gap-4">
      {error && !toggle && !aiBox && errorBox}

      <AppCard title="Plan and access" tone="sapphire" description={`${onCount} of ${MODULE_REGISTRY.length} modules are on for this school.`}>
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate">
          <StatusPill tone="info">Plan: {ent.plan}</StatusPill>
          <StatusPill tone={ACCESS_TONE[ent.accessMode]}>{accessModeLabel(ent.accessMode)}</StatusPill>
          {ent.graceEndsAt && <span>{new Date(ent.graceEndsAt) > new Date() ? `Grace ends ${graceDay(ent.graceEndsAt)}` : `Grace ended ${graceDay(ent.graceEndsAt)}`}</span>}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form onSubmit={setAccess} className="flex flex-col gap-3 rounded-lg border border-slate/10 p-3">
            <div className="flex flex-wrap items-start gap-x-1">
              <div className="min-w-0 flex-1">
                <Select id="access-mode" label="Access mode" value={mode} onChange={(e) => setMode(e.target.value as AccessMode)}>
                  {ACCESS_MODES.map((m) => (
                    <option key={m} value={m}>
                      {accessModeLabel(m)}
                    </option>
                  ))}
                </Select>
              </div>
              <InfoTip className="mt-1">{ACCESS_HELP[mode]}</InfoTip>
            </div>
            {mode === 'grace' && <Input id="grace-date" type="date" label="Grace ends on (end of that day)" required min={tomorrow} value={graceDate} onChange={(e) => setGraceDate(e.target.value)} />}
            <Reason id="access-reason" value={accessReason} onChange={setAccessReason} />
            <button type="submit" disabled={busy || !validReason(accessReason) || (mode === 'grace' && !graceDate)} className={`${button} self-start`}>
              Set access
            </button>
          </form>

          <form onSubmit={applyPlan} className="flex flex-col gap-3 rounded-lg border border-slate/10 p-3">
            <div className="flex flex-wrap items-start gap-x-1">
              <div className="min-w-0 flex-1">
                <Select id="plan" label="Apply a plan" value={planId} onChange={(e) => setPlanId(e.target.value)} required>
                  <option value="">Choose…</option>
                  {plans.map((p) => (
                    <option key={p.planId} value={p.planId}>
                      {p.label}
                    </option>
                  ))}
                </Select>
              </div>
              <InfoTip className="mt-1">
                {plan ? `Gives exactly these ${plan.moduleIds.length} modules: ${plan.moduleIds.map(label).join(', ')}. A module an earlier plan gave and this one does not is switched off. ` : ''}
                Modules you switched by hand keep your choice.
              </InfoTip>
            </div>
            <Reason id="plan-reason" value={planReason} onChange={setPlanReason} />
            <button type="submit" disabled={busy || !planId || !validReason(planReason)} className={`${button} self-start`}>
              Apply plan
            </button>
          </form>
        </div>
      </AppCard>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {[...MODULE_GROUPS]
          .sort((a, b) => a.order - b.order)
          .map((g) => (
            <AppCard key={g.id} title={g.label} tone={g.tone[0]}>
              <ul className="flex flex-col divide-y divide-slate/10">
                {MODULE_REGISTRY.filter((m) => m.group === g.id).map((m) => {
                  const e = ent.modules[m.id];
                  const on = isOn(m);
                  const always = isAlwaysOn(m.id);
                  return (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-1">
                          <p className="text-sm font-semibold text-slate">{m.label}</p>
                          {/* What "off" changes for the school's people, in one sentence (docs/19 rule 7), behind the ⓘ. */}
                          <InfoTip label={m.label}>
                            <p lang={lang} data-module-off={m.id}>
                              {!always && <span className="font-semibold">{t('modules.whenOff')} </span>}
                              {moduleOffSentenceFrom(words, m)}
                            </p>
                          </InfoTip>
                        </div>
                        <p className="text-xs text-slate/70">
                          {always ? 'Always on for every school' : !e ? 'Not switched on' : e.source === 'founder_override' ? 'Set by hand' : e.source === 'trial' ? 'Trial' : e.source === 'complimentary' ? t('billing.source.complimentary') : e.enabled ? 'From the plan' : 'Off in the plan'}
                        </p>
                      </div>
                      {always ? (
                        <StatusPill tone="success">On</StatusPill>
                      ) : (
                        <Switch
                          id={`module-switch-${m.id}`}
                          label={on ? 'On' : 'Off'}
                          checked={on}
                          disabled={busy}
                          aria-label={`Switch ${on ? 'off' : 'on'} ${m.label}`}
                          onChange={() => {
                            setToggleReason('');
                            setError(null);
                            setAiBox(false);
                            setToggle(m);
                          }}
                        />
                      )}
                      {m.id === 'exams' && on && aiBlock(m)}
                    </li>
                  );
                })}
              </ul>
            </AppCard>
          ))}
      </div>

      <AppCard title="History" description="Every change to this school’s plan, modules and access, from the audit log.">
        <DataList
          caption="Entitlement changes"
          columns={columns}
          rows={history}
          rowKey={(h) => h.id}
          empty={{ title: 'No changes yet', whatToDo: 'Changes you make above appear here with your name, the time and the reason.' }}
        />
      </AppCard>

      <Modal open={!!toggle} onClose={closeToggle} title={toggle ? `Switch ${isOn(toggle) ? 'off' : 'on'} ${toggle.label}?` : ''}>
        {toggle && (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              change({ moduleId: toggle.id, enabled: !isOn(toggle), reason: toggleReason.trim() }, () => setToggle(null));
            }}
          >
            <p className="text-sm text-slate/70">
              {isOn(toggle) ? 'People at this school will stop seeing this module in their menu.' : 'People whose role may use this module will see it in their menu.'}
            </p>
            {isOn(toggle) && (
              <p lang={lang} className="rounded-md bg-tangerine/10 px-3 py-2 text-sm text-slate">
                {moduleOffSentenceFrom(words, toggle)}
              </p>
            )}
            <Reason id="toggle-reason" value={toggleReason} onChange={setToggleReason} />
            {error && errorBox}
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={busy || !validReason(toggleReason)} className={button}>
                {busy ? 'Saving…' : `Switch ${isOn(toggle) ? 'off' : 'on'}`}
              </button>
              <button type="button" onClick={closeToggle} className="min-h-[44px] px-4 text-sm font-semibold text-slate">
                {t('billing.form.cancel')}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

// The panel on the real API, for the school page (a server page cannot
// pass functions, so the client is built here, once per school).
export function SchoolEntitlements({ schoolId }: { schoolId: string }) {
  const api = useMemo(() => entitlementsApi(schoolId), [schoolId]);
  return <SchoolEntitlementsPanel api={api} />;
}
