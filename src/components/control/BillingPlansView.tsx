'use client';

import { useCallback, useState } from 'react';
import { useWords } from '@/components/app-shell/Words';
import { InfoTip } from '@/components/app-ui/InfoTip';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { Input } from '@/components/ui/Input';
import { Radio } from '@/components/ui/Radio';
import type { BillingOverview } from '@/lib/control/billing';
import { proposeYearMinor } from '@/lib/control/billing-amount';
import type { ModuleId } from '@/lib/contracts/modules';
import { minorToRupees, rupeesToMinor } from '@/lib/fees/money';
import type { PlanFeature } from '@/lib/frameworks/plans';
import type { MessageKey } from '@/lib/i18n';
import { BillingSchools } from './BillingSchools';
import { BillingTrials } from './BillingTrials';

// Control → Billing & Plans (docs/26 slice 8e, C204; per enrolled student, C212). The plans, typed here and kept in the
// database (no name and no price is written in code): a price a month and a price a year per enrolled student (the
// yearly one is filled in as ten months, two free, and can be changed), the parts of modules a plan gives, and the
// WhatsApp messages included per student. Which plan a new school gets; and below, every school by plan and state,
// with its amount due. Each change is one person's tap, sent to the Control API, which checks the session and
// writes the audit row.

type Plan = BillingOverview['plans'][number];
type Draft = {
  editing: string | null;
  planId: string;
  idTyped: boolean;
  name: string;
  priceMonth: string;
  priceYear: string;
  yearTyped: boolean; // the yearly price was typed by hand: it is no longer filled in from the monthly one
  graceDays: string;
  allWorking: boolean;
  moduleIds: ModuleId[];
  features: PlanFeature[];
  messages: string;
  limits: Record<string, string>;
};
const ERRORS = [
  'plan_id', 'name', 'price', 'prices', 'period', 'grace_days', 'modules', 'limits', 'features', 'messages', 'id_taken', 'name_taken', 'not_found', 'is_default', 'retired', 'test_only',
  'no_plan', 'amount', 'paid_on', 'covers_until', 'reference', 'note', 'corrects', 'reason', 'plan',
  'billing_period', 'kind', 'module', 'percent', 'minimum', 'starts_on', 'ends_on', 'term',
  'trial_used', 'billed', 'no_trial', 'trial_over', 'trial_ends_on', // the free month (C226)
];
const TAP = 'min-h-[44px] rounded-md border border-slate/20 px-4 text-sm font-semibold text-slate disabled:opacity-60';
const PRIMARY = 'min-h-[44px] rounded-md bg-sapphire px-5 text-sm font-semibold text-white disabled:opacity-60';
const rupees = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const limitId = (moduleId: string, key: string) => `${moduleId}.${key}`;
// The typed name in lower case with dashes: a suggestion for the short id, which the person can change before saving.
const suggestId = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
// The yearly price filled in from the monthly one, while the person has not typed a yearly price of their own.
const proposedYear = (month: string) => {
  const minor = rupeesToMinor(month);
  return minor === null ? '' : minorToRupees(proposeYearMinor(minor));
};

// `section` (the console's tabs, C576): 'plans' is the plan cards and their form, 'schools' every school by plan and state,
// 'trials' the free months. Left out, all three show one below the other as before.
export function BillingPlansView({ initial, section }: { initial: BillingOverview; section?: 'plans' | 'schools' | 'trials' }) {
  const { t, tCount, lang } = useWords();
  const [data, setData] = useState<BillingOverview>(initial);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const moduleLabel = (id: string) => t(`module.${id}` as MessageKey);

  const load = useCallback(async () => {
    const res = await fetch('/api/control/billing', { cache: 'no-store' }).catch(() => null);
    const got = res?.ok ? ((await res.json().catch(() => null)) as BillingOverview | null) : null;
    if (got) setData(got);
  }, []);

  // One change at a time; on success the screen reloads the server's truth. `done` is the line shown afterwards, or
  // a choice of line from what the server answered. The buttons stay off and the line waits until the reload is in
  // (C212: the list now carries each school's amount due, a slower read), so a tap made after the line appears is
  // never undone by the change before it closing its panel.
  const send = async (url: string, payload: unknown, done: MessageKey | ((answer: Record<string, unknown>) => MessageKey)): Promise<boolean> => {
    setBusy(true);
    setNote(null);
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => null);
    const got = res ? await res.json().catch(() => null) : null;
    if (!res?.ok) {
      setBusy(false);
      setNote({ ok: false, text: ERRORS.includes(got?.code) ? t(`billing.err.${got.code}` as MessageKey) : t('billing.err.other') });
      return false;
    }
    await load();
    setBusy(false);
    setNote({ ok: true, text: t(typeof done === 'function' ? done(typeof got === 'object' && got !== null ? got : {}) : done) });
    return true;
  };

  const startNew = () => setDraft({ editing: null, planId: '', idTyped: false, name: '', priceMonth: '', priceYear: '', yearTyped: false, graceDays: '', allWorking: true, moduleIds: [], features: [], messages: '', limits: {} });
  const startEdit = (p: Plan) =>
    setDraft({
      editing: p.planId,
      planId: p.planId,
      idTyped: true,
      name: p.name,
      priceMonth: p.priceMonthMinor === null ? '' : minorToRupees(p.priceMonthMinor),
      priceYear: p.priceYearMinor === null ? '' : minorToRupees(p.priceYearMinor),
      // A stored yearly price that is not ten months was chosen by hand: it is not refilled from the monthly one.
      yearTyped: p.priceMonthMinor !== null && p.priceYearMinor !== proposeYearMinor(p.priceMonthMinor),
      graceDays: String(p.graceDays),
      allWorking: p.allWorkingModules,
      moduleIds: p.allWorkingModules ? [] : [...p.moduleIds, ...p.waitingModuleIds],
      features: p.features,
      messages: p.messagesPerStudentMonth === null ? '' : String(p.messagesPerStudentMonth),
      limits: Object.fromEntries(Object.entries(p.limits).flatMap(([m, values]) => Object.entries(values ?? {}).map(([k, v]) => [limitId(m, k), String(v)]))),
    });
  const given = (d: Draft) => (d.allWorking ? data.workingModules : d.moduleIds);
  const save = async (d: Draft) => {
    const limits: Record<string, Record<string, number>> = {};
    for (const c of data.limitChoices) {
      const typed = (d.limits[limitId(c.moduleId, c.key)] ?? '').trim();
      if (typed !== '' && given(d).includes(c.moduleId)) (limits[c.moduleId] ??= {})[c.key] = Number(typed);
    }
    const body = {
      name: d.name,
      priceMonthRupees: d.priceMonth.trim(),
      priceYearRupees: d.priceYear.trim(),
      graceDays: d.graceDays.trim() === '' ? null : Number(d.graceDays),
      allWorkingModules: d.allWorking,
      moduleIds: d.allWorking ? [] : d.moduleIds,
      limits,
      features: d.features,
      messagesPerStudentMonth: d.messages.trim(),
    };
    const ok = d.editing ? await send(`/api/control/billing/plans/${d.editing}`, { action: 'edit', ...body }, 'billing.plan.saved') : await send('/api/control/billing', { planId: d.planId.trim(), ...body }, 'billing.plan.added');
    if (ok) setDraft(null);
  };

  return (
    <div lang={lang} className="flex flex-col gap-5 text-sm text-slate">
      {note && (
        <p role="status" data-billing-note className={`rounded-md px-3 py-2 font-semibold ${note.ok ? 'bg-off-white text-slate' : 'border border-red-800/30 text-red-800'}`}>
          {note.text}
        </p>
      )}

      {(!section || section === 'plans') && (
      <section data-billing-plans className="flex flex-col gap-3 rounded-xl border border-slate/15 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-x-1">
            <h2 className="text-lg font-bold">{t('billing.plans.title')}</h2>
            <InfoTip>{t('billing.plans.how')}</InfoTip>
          </div>
          {!draft && (
            <button type="button" data-billing-plan-add disabled={busy} className={PRIMARY} onClick={startNew}>
              {t('billing.plans.add')}
            </button>
          )}
        </div>
        {data.plans.length === 0 && <p className="rounded-md bg-off-white px-3 py-2">{t('billing.plans.none')}</p>}
        <ul className="grid gap-3 lg:grid-cols-2">
          {data.plans.map((p) => (
            <li key={p.planId} data-billing-plan={p.planId} className="flex flex-col gap-1 rounded-lg border border-slate/10 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg font-bold">{p.name}</p>
                {data.defaultPlanId === p.planId && <Badge variant="success">{t('billing.plan.default')}</Badge>}
                {p.retired && <Badge>{t('billing.plan.retired')}</Badge>}
                {p.testSchoolsOnly && <Badge data-billing-test-only>{t('billing.plan.testOnly')}</Badge>}
              </div>
              <p className="text-xs text-slate/70">{t('billing.plan.id', { id: p.planId })}</p>
              <p data-billing-price className="mt-1 text-base font-bold">
                {p.priceMonthMinor === null || p.priceYearMinor === null ? t('billing.price.none') : t('billing.pricing.perStudent', { month: rupees(p.priceMonthMinor), year: rupees(p.priceYearMinor) })}
              </p>
              <p>{tCount('billing.plan.grace', p.graceDays)}</p>
              {p.allWorkingModules ? (
                <p>{tCount('billing.plan.modules.all', p.moduleIds.length)}</p>
              ) : (
                <details className="break-words">
                  <summary className="flex min-h-[44px] cursor-pointer items-center font-semibold text-sapphire">{t('billing.plan.modules.summary', { count: p.moduleIds.length })}</summary>
                  <p>{t('billing.plan.modules.chosen', { modules: p.moduleIds.map(moduleLabel).join(', ') })}</p>
                </details>
              )}
              {p.waitingModuleIds.length > 0 && <p className="break-words text-slate/70">{t('billing.pricing.waiting', { modules: p.waitingModuleIds.map(moduleLabel).join(', ') })}</p>}
              {p.features.length > 0 && <p data-billing-features>{t('billing.pricing.featuresLine', { features: p.features.map((f) => t(`billing.feature.${f}` as MessageKey)).join('; ') })}</p>}
              <p data-billing-messages>{p.messagesPerStudentMonth === null ? t('billing.pricing.messagesNone') : t('billing.pricing.messages', { count: p.messagesPerStudentMonth.toLocaleString('en-IN') })}</p>
              {data.limitChoices.map((c) => {
                const value = p.limits[c.moduleId]?.[c.key];
                return value === undefined ? null : (
                  <p key={limitId(c.moduleId, c.key)}>
                    {t(`billing.limit.${c.moduleId}.${c.key}` as MessageKey)}: {value.toLocaleString('en-IN')}
                  </p>
                );
              })}
              <p className="text-slate/70">{tCount('billing.plan.schools', p.schools)}</p>
              <div className="mt-auto flex flex-wrap gap-2 pt-2">
                <button type="button" data-billing-plan-edit disabled={busy} className={TAP} onClick={() => startEdit(p)}>
                  {t('billing.plan.edit')}
                </button>
                {!p.retired && !p.testSchoolsOnly && data.defaultPlanId !== p.planId && (
                  <button type="button" disabled={busy} className={TAP} onClick={() => void send(`/api/control/billing/plans/${p.planId}`, { action: 'default' }, 'billing.plan.madeDefault')}>
                    {t('billing.plan.makeDefault')}
                  </button>
                )}
                <button type="button" data-billing-plan-retire disabled={busy} className={TAP} onClick={() => void send(`/api/control/billing/plans/${p.planId}`, { action: p.retired ? 'restore' : 'retire' }, p.retired ? 'billing.plan.restored' : 'billing.plan.retiredDone')}>
                  {t(p.retired ? 'billing.plan.restore' : 'billing.plan.retire')}
                </button>
              </div>
            </li>
          ))}
        </ul>
        {draft && (
          <form
            data-billing-plan-form
            className="flex flex-col gap-3 rounded-md border border-slate/10 bg-off-white p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void save(draft);
            }}
          >
            <div className="flex flex-wrap items-center gap-x-1">
              <h3 className="text-base font-bold">{draft.editing ? t('billing.form.editTitle', { name: draft.name }) : t('billing.form.newTitle')}</h3>
              <InfoTip tone="white">
                {!draft.editing && <p>{t('billing.form.idHelp')}</p>}
                <p>{t('billing.pricing.priceHelp')}</p>
                <p>{t('billing.pricing.yearProposed')}</p>
                <p>{t('billing.form.graceHelp', { max: data.maxGraceDays })}</p>
                <p>{t('billing.pricing.messagesHelp')}</p>
                <p>{t('billing.form.modulesHelp')}</p>
                <p>{t('billing.pricing.featuresHelp')}</p>
                <p>{t('billing.form.limitHelp')}</p>
              </InfoTip>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Input id="plan-name" label={t('billing.form.name')} maxLength={60} required value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value, planId: draft.idTyped ? draft.planId : suggestId(e.target.value) })} />
              {!draft.editing && <Input id="plan-id" label={t('billing.form.id')} maxLength={40} required value={draft.planId} onChange={(e) => setDraft({ ...draft, planId: e.target.value, idTyped: true })} />}
              <Input
                id="plan-price-month"
                inputMode="decimal"
                label={t('billing.pricing.monthLabel')}
                value={draft.priceMonth}
                onChange={(e) => setDraft({ ...draft, priceMonth: e.target.value, priceYear: draft.yearTyped ? draft.priceYear : proposedYear(e.target.value) })}
              />
              <Input
                id="plan-price-year"
                inputMode="decimal"
                label={t('billing.pricing.yearLabel')}
                value={draft.priceYear}
                onChange={(e) => setDraft({ ...draft, priceYear: e.target.value, yearTyped: e.target.value.trim() !== '' })}
              />
              <Input id="plan-grace" inputMode="numeric" label={t('billing.form.grace')} required value={draft.graceDays} onChange={(e) => setDraft({ ...draft, graceDays: e.target.value })} />
              <Input id="plan-messages" inputMode="numeric" label={t('billing.pricing.messagesLabel')} value={draft.messages} onChange={(e) => setDraft({ ...draft, messages: e.target.value })} />
            </div>

            <fieldset className="flex flex-col gap-1">
              <legend className="text-sm font-medium text-slate">{t('billing.form.modules')}</legend>
              <Radio id="plan-modules-all" name="plan-modules" label={tCount('billing.form.modulesAll', data.workingModules.length)} checked={draft.allWorking} onChange={() => setDraft({ ...draft, allWorking: true })} />
              <Radio id="plan-modules-chosen" name="plan-modules" data-billing-modules-chosen label={t('billing.form.modulesChosen')} checked={!draft.allWorking} onChange={() => setDraft({ ...draft, allWorking: false })} />
              {!draft.allWorking && (
                <div className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-3">
                  {data.allModules.map((m) => (
                    <Checkbox
                      key={m}
                      id={`plan-module-${m}`}
                      data-billing-module={m}
                      label={data.workingModules.includes(m) ? moduleLabel(m) : t('billing.pricing.notBuilt', { module: moduleLabel(m) })}
                      checked={draft.moduleIds.includes(m)}
                      onChange={(e) => setDraft({ ...draft, moduleIds: e.target.checked ? [...draft.moduleIds, m] : draft.moduleIds.filter((x) => x !== m) })}
                    />
                  ))}
                </div>
              )}
            </fieldset>

            <fieldset className="flex flex-col gap-1">
              <legend className="text-sm font-medium text-slate">{t('billing.pricing.features')}</legend>
              {data.features.map((f) => (
                <Checkbox
                  key={f}
                  id={`plan-feature-${f}`}
                  data-billing-feature={f}
                  label={t(`billing.feature.${f}` as MessageKey)}
                  checked={draft.features.includes(f)}
                  onChange={(e) => setDraft({ ...draft, features: e.target.checked ? [...draft.features, f] : draft.features.filter((x) => x !== f) })}
                />
              ))}
            </fieldset>

            {data.limitChoices.filter((c) => given(draft).includes(c.moduleId)).length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {data.limitChoices
                  .filter((c) => given(draft).includes(c.moduleId))
                  .map((c) => (
                    <Input
                      key={limitId(c.moduleId, c.key)}
                      id={`plan-limit-${c.moduleId}-${c.key}`}
                      inputMode="numeric"
                      label={t(`billing.limit.${c.moduleId}.${c.key}` as MessageKey)}
                      value={draft.limits[limitId(c.moduleId, c.key)] ?? ''}
                      onChange={(e) => setDraft({ ...draft, limits: { ...draft.limits, [limitId(c.moduleId, c.key)]: e.target.value } })}
                    />
                  ))}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button type="submit" data-billing-plan-save disabled={busy || !draft.name.trim() || !draft.planId.trim() || draft.graceDays.trim() === ''} className={PRIMARY}>
                {t('billing.form.save')}
              </button>
              <button type="button" disabled={busy} className={TAP} onClick={() => setDraft(null)}>
                {t('billing.form.cancel')}
              </button>
            </div>
          </form>
        )}
      </section>
      )}

      {(!section || section === 'trials') && <BillingTrials data={data} />}
      {(!section || section === 'schools') && <BillingSchools data={data} busy={busy} send={send} />}
    </div>
  );
}
